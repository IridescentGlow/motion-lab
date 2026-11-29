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
