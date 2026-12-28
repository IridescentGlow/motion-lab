import { SplitText } from "gsap/SplitText";
import { gsap, ScrollTrigger, smoothScroll, reducedMotion } from "../../src/smooth.js";
import "../../src/visits.js";

gsap.registerPlugin(SplitText);

// SplitText's "auto" mode names the split element with aria-label, which screen readers ignore on a
// plain span, while the letters inside are hidden. So hide the split letters entirely and put an
// unsplit, visually hidden copy of the words next to them for assistive tech.
function splitForMotion(el) {
  const copy = document.createElement("span");
  copy.className = "visually-hidden";
  copy.textContent = el.textContent.trim();
  el.after(copy);
  return SplitText.create(el, { type: "words, chars", charsClass: "char", aria: "hidden" });
}

if (!reducedMotion) {
  smoothScroll();

  // SplitText wraps each letter for animation and keeps each word unbreakable on narrow screens.
  document.fonts.ready.then(() => {
    const titleChars = gsap.utils.toArray(".title-line").flatMap((line) => splitForMotion(line).chars);

    // On load the title opens from narrow and light to full width and weight.
    gsap.from(titleChars, {
      "--wd": 75,
      "--wt": 200,
      yPercent: 20,
      opacity: 0,
      duration: 1.2,
      stagger: { each: 0.035, from: "random" },
      ease: "expo.out",
    });

    // Scrolling away squeezes the title in a wave and slides the lines apart.
    const lines = gsap.utils.toArray(".title-line");
    lines.forEach((line, i) => {
      const chars = line.querySelectorAll(".char");
      gsap
        .timeline({
          scrollTrigger: { trigger: ".poster", start: "top top", end: "bottom top", scrub: 0.6 },
        })
        .to(chars, { "--wd": 75, "--wt": 300, stagger: { each: 0.05, from: "center" }, ease: "none" }, 0)
        .to(line, { xPercent: i % 2 ? 18 : -18, ease: "none" }, 0);
    });

    // Each act's name is thickest as it crosses the middle of the screen.
    for (const name of document.querySelectorAll(".act-name")) {
      const chars = splitForMotion(name).chars;
      gsap.set(chars, { "--wd": 75, "--wt": 200 });
      gsap
        .timeline({
          scrollTrigger: { trigger: name, start: "top bottom", end: "bottom top", scrub: 0.4 },
        })
        .to(chars, { "--wd": 100, "--wt": 800, stagger: 0.02, ease: "sine.out", duration: 1 })
        .to(chars, { "--wd": 75, "--wt": 200, stagger: 0.02, ease: "sine.in", duration: 1 });
    }

    ScrollTrigger.refresh();
  });

  // The ticker drifts on its own and leans into the scroll: faster scrolling skews it harder.
  const row = document.querySelector(".ticker-row");
  const drift = gsap.to(row, { xPercent: -33.333, duration: 18, ease: "none", repeat: -1 });
  const skew = gsap.quickTo(row, "skewX", { duration: 0.4, ease: "power3.out" });
  ScrollTrigger.create({
    onUpdate: (self) => {
      const velocity = self.getVelocity();
      skew(gsap.utils.clamp(-14, 14, velocity / -180));
      drift.timeScale(1 + Math.min(4, Math.abs(velocity) / 600));
    },
  });
  ScrollTrigger.addEventListener("scrollEnd", () => {
    skew(0);
    gsap.to(drift, { timeScale: 1, duration: 0.6 });
  });
}
