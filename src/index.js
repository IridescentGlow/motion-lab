import { gsap } from "gsap";

// The one load moment on this page: the headline lines open out from
// condensed and light to their set width and weight, one after another.
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  gsap.from(".headline .line", {
    fontStretch: "75%",
    fontWeight: 300,
    opacity: 0,
    yPercent: 30,
    duration: 1.1,
    stagger: 0.12,
    ease: "expo.out",
  });
}
