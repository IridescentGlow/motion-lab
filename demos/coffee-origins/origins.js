import { gsap, ScrollTrigger, smoothScroll, reducedMotion } from "../../src/smooth.js";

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
for (const panel of document.querySelectorAll(".panel")) {
  const rand = random(Number(panel.dataset.seed));
  const svg = panel.querySelector(".contour");
  const shape = ridge(rand);
  for (let i = 0; i < 14; i++) {
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", contourPath(shape, rand, 90 + i * 46, 260 - i * 14));
    svg.append(path);
  }
}

if (reducedMotion) {
  document.documentElement.classList.add("no-motion");
} else {
  smoothScroll();

  const track = document.querySelector(".track");
  const distance = () => track.scrollWidth - window.innerWidth;

  // The section pins for as long as it takes to slide the whole track past.
  const slide = gsap.to(track, {
    x: () => -distance(),
    ease: "none",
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

  for (const panel of gsap.utils.toArray(".panel")) {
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
      scrollTrigger: {
        containerAnimation: slide,
        trigger: panel,
        start: "left 85%",
        end: "left 15%",
        scrub: true,
      },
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
      scrollTrigger: {
        containerAnimation: slide,
        trigger: panel,
        start: "left 55%",
        toggleActions: "play none none reverse",
      },
    });
  }

  // The meter text follows the panel colours so it stays readable on the sand panel.
  const colors = gsap.utils.toArray(".panel").map((p) => getComputedStyle(p).getPropertyValue("--fg"));
  ScrollTrigger.create({
    trigger: ".origins",
    start: "top top",
    end: () => `+=${distance()}`,
    onUpdate: (self) => {
      const index = Math.min(colors.length - 1, Math.round(self.progress * (colors.length - 1)));
      document.querySelector(".meter").style.color = colors[index];
    },
  });
}
