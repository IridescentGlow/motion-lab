import { gsap, ScrollTrigger, smoothScroll, reducedMotion, crampedText } from "../../src/smooth.js";
import "../../src/visits.js";

// Contour lines for each panel's landscape, generated from a seed so every
// region gets its own hills but the page looks the same on every visit.
function random(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// One ridge shape per panel; each contour is that ridge shifted down and
// flattened a little more, so the lines nest like a real contour map.
function ridge(rand) {
  const heights = [];
  for (let x = -100; x <= 1700; x += 150) heights.push([x, rand() - 0.5]);
  return heights;
}

function contourPath(shape, rand, baseY, amplitude) {
  const points = shape.map(([x, h]) => [x, baseY + h * amplitude + (rand() - 0.5) * 14]);
  // Smooth the polyline by curving through the midpoints between points.
  let d = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const mx = (x + points[i + 1][0]) / 2;
    const my = (y + points[i + 1][1]) / 2;
    d += ` Q ${x} ${y} ${mx} ${my}`;
  }
  return d;
}

const ns = "http://www.w3.org/2000/svg";
for (const svg of document.querySelectorAll(".contour")) {
  const rand = random(Number(svg.parentElement.dataset.seed)); // a region's bag has the same hills
  const shape = ridge(rand);
  for (let i = 0; i < 14; i++) {
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", contourPath(shape, rand, 90 + i * 46, 260 - i * 14));
    svg.append(path);
  }
}

// The lab bar takes the ink of the region under it, so it stays readable on the sand panel too.
const colors = gsap.utils.toArray(".panel").map((p) => getComputedStyle(p).getPropertyValue("--fg"));
const bar = document.querySelector(".lab-bar");
const parts = bar.querySelectorAll(".lab-mark, .lab-title, .lab-ways a");
const barLine = (edge) => () => `${edge} ${bar.offsetHeight / 2}px`;
function ink(color, targets = parts) {
  for (const part of targets) {
    part.style.color = color;
    part.style.setProperty("--focus", color);
  }
}

// Whether the closing section has reached the bar, which region's ink each part of the bar has while
// the regions slide, and how to put the regions' ink back when the closing section scrolls away again.
let closed = false;
const showing = [];
let reink = () => ink(colors.at(-1));

if (reducedMotion || crampedText) {
  document.documentElement.classList.add("is-stacked");
  // Without motion, or with text too large for a pinned screen, the regions are stacked, so they scroll
  // past the bar the usual way.
  gsap.utils.toArray(".panel").forEach((panel, i) => {
    ScrollTrigger.create({
      trigger: panel,
      start: barLine("top"),
      end: barLine("bottom"),
      onToggle: (self) => self.isActive && ink(colors[i]),
    });
  });
} else {
  const lenis = smoothScroll();

  const track = document.querySelector(".track");
  const distance = () => track.scrollWidth - window.innerWidth;

  // With motion the regions slide in sideways, so each part of the bar (the mark, the title, each link)
  // changes as a region's edge passes beneath it. The panels are a screen wide each, so the region under
  // a part follows from how far the track has slid. That is read from the track, which trails the scroll.
  let centres = [];
  ScrollTrigger.addEventListener("refresh", () => {
    centres = [...parts].map((part) => {
      const box = part.getBoundingClientRect();
      return box.left + box.width / 2;
    });
  });
  reink = () => {
    if (closed || !centres.length) return;
    const shift = -gsap.getProperty(track, "x");
    parts.forEach((part, i) => {
      const region = Math.min(colors.length - 1, Math.floor((shift + centres[i]) / window.innerWidth));
      if (region !== showing[i]) ink(colors[(showing[i] = region)], [part]);
    });
  };

  // The section pins for as long as it takes to slide the whole track past. onUpdate belongs here, not in
  // a later eventCallback(): ScrollTrigger chains the updates of every trigger that follows this slide
  // onto the same callback, so replacing it would leave the regions' text hidden.
  const slide = gsap.to(track, {
    x: () => -distance(),
    ease: "none",
    onUpdate: () => reink(),
    scrollTrigger: {
      trigger: ".origins",
      pin: true,
      scrub: 1,
      end: () => `+=${distance()}`,
      invalidateOnRefresh: true,
    },
  });

  gsap.to(".meter-fill", {
    scaleX: 1,
    ease: "none",
    scrollTrigger: {
      trigger: ".origins",
      start: "top top",
      end: () => `+=${distance()}`,
      scrub: true,
      invalidateOnRefresh: true,
    },
  });

  gsap.utils.toArray(".panel").forEach((panel, i) => {
    // The first region is already in place when the slide begins, so it arrives with the section, on the
    // way down the page. The others arrive from the side, so their triggers follow the slide.
    const arrives = (from, to) =>
      i === 0
        ? { trigger: ".origins", start: `top ${from}`, ...(to && { end: `top ${to}` }) }
        : { containerAnimation: slide, trigger: panel, start: `left ${from}`, ...(to && { end: `left ${to}` }) };

    const lines = panel.querySelectorAll(".contour path");
    for (const line of lines) {
      const length = line.getTotalLength();
      gsap.set(line, { strokeDasharray: length, strokeDashoffset: length });
    }

    // The hills draw themselves as the panel slides in...
    gsap.to(lines, {
      strokeDashoffset: 0,
      stagger: 0.04,
      ease: "none",
      scrollTrigger: { ...arrives("85%", "15%"), scrub: true },
    });

    // ...and drift slower than the text, which gives the panel its depth.
    gsap.fromTo(
      panel.querySelector(".contour"),
      { xPercent: -12 },
      {
        xPercent: 12,
        ease: "none",
        scrollTrigger: {
          containerAnimation: slide,
          trigger: panel,
          start: "left right",
          end: "right left",
          scrub: true,
        },
      },
    );

    gsap.from(panel.querySelectorAll(".reveal"), {
      yPercent: 40,
      opacity: 0,
      duration: 0.9,
      stagger: 0.1,
      ease: "power3.out",
      scrollTrigger: { ...arrives("55%"), toggleActions: "play none none reverse" },
    });
  });

  // The regions sit side by side in a pinned section, so the browser can't scroll to one by itself.
  // Each place on the slide has a matching place down the page, and links and the Tab key go there.
  const panels = gsap.utils.toArray(".panel");
  const placeOf = (i) => {
    const { start, end } = slide.scrollTrigger;
    return start + ((end - start) * i) / (panels.length - 1);
  };
  const ease = gsap.parseEase("power2.inOut");
  const goTo = (target, options) => {
    const region = panels.indexOf(target);
    const place = region < 0 ? target : Math.ceil(placeOf(region));
    lenis.scrollTo(place, { offset: region < 0 ? -window.innerHeight * 0.3 : 0, duration: 1.4, easing: ease, ...options });
  };

  document.querySelector("main").addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const target = document.querySelector(link.hash);
    event.preventDefault();
    history.replaceState(history.state, "", link.hash); // so the address can be shared
    goTo(target, {
      onComplete: () => {
        if (target.matches(".bag")) gsap.fromTo(target, { y: 0 }, { y: -14, duration: 0.3, ease: "power2.out", yoyo: true, repeat: 1 });
      },
    });
    target.focus({ preventScroll: true }); // the next Tab carries on from here
  });

  // Tabbing to a link in a region that is off to the side brings that region in.
  track.addEventListener("focusin", (event) => {
    if (event.target.matches("a:focus-visible")) goTo(event.target.closest(".panel"), { duration: 0.8 });
  });

  // An address that names a region or a bag opens there. A reload keeps the reader's own place.
  const named = document.getElementById(location.hash.slice(1));
  if (named?.matches(".panel, .bag") && performance.getEntriesByType("navigation")[0]?.type === "navigate") {
    window.addEventListener("load", () =>
      requestAnimationFrame(() => {
        lenis.resize(); // it measured the page before the pin made it longer
        goTo(named, { immediate: true, force: true });
      }),
    );
  }

  gsap.from(".bag", {
    yPercent: 25,
    opacity: 0,
    duration: 0.9,
    stagger: 0.1,
    ease: "power3.out",
    scrollTrigger: { trigger: ".shelf", start: "top 85%" },
  });

  // The meter text follows the panel colours so it stays readable on the sand panel, and the name of the
  // region on screen is marked.
  const meter = document.querySelector(".meter");
  const names = meter.querySelectorAll("a");
  const mark = (index) => {
    meter.style.color = colors[index];
    names.forEach((name, i) => (i === index ? name.setAttribute("aria-current", "true") : name.removeAttribute("aria-current")));
  };
  mark(0);
  ScrollTrigger.create({
    trigger: ".origins",
    start: "top top",
    end: () => `+=${distance()}`,
    onUpdate: (self) => {
      const index = Math.min(colors.length - 1, Math.round(self.progress * (colors.length - 1)));
      if (!names[index].hasAttribute("aria-current")) mark(index);
    },
  });
}

// Once the closing section reaches the bar, the page's own ink comes back. Made after the pinned
// section so that its start takes the pin's extra scroll into account.
ScrollTrigger.create({
  trigger: ".closing",
  start: barLine("top"),
  onEnter: () => {
    closed = true;
    showing.length = 0;
    ink("");
  },
  onLeaveBack: () => {
    closed = false;
    reink();
  },
});
