import { gsap } from "gsap";

// The one load moment on this page: the title opens out from
// condensed and light to its set width and weight.
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  gsap.from(".title", {
    fontStretch: "75%",
    fontWeight: 300,
    opacity: 0,
    yPercent: 20,
    duration: 1.1,
    ease: "expo.out",
  });
}

// Each recording plays only while most of it is on screen, and the index
// marks its name. With reduced motion the recordings wait for a click.
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const links = new Map(
  [...document.querySelectorAll(".toc a")].map((a) => [a.hash.slice(1), a]),
);

if (reduce) {
  document.querySelectorAll(".clip video").forEach((v) => (v.controls = true));
}

const seen = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries) {
      const video = target.querySelector("video");
      if (isIntersecting) {
        links.forEach((a, id) => a.setAttribute("aria-current", String(id === target.id)));
        if (!reduce) video.play().catch(() => {});
      } else {
        video.pause();
      }
    }
  },
  { threshold: 0.55 },
);

document.querySelectorAll(".clip").forEach((clip) => seen.observe(clip));
