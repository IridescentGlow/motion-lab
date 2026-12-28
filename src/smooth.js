import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Text set so large for the screen (a phone at 200%, say) that a scene pinned to one screen can't hold it.
// The same condition is in the stylesheets.
export const crampedText = window.matchMedia("(max-width: 19em), (max-height: 14em)").matches;

// Lenis smooth scroll driven by GSAP's ticker, so ScrollTrigger and Lenis
// read the same scroll position on the same frame. Skipped for reduced motion.
export function smoothScroll() {
  if (reducedMotion) return null;
  const lenis = new Lenis({ lerp: 0.1 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export { gsap, ScrollTrigger };
