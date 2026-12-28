import { gsap, ScrollTrigger, smoothScroll, reducedMotion, crampedText } from "./smooth.js";
import { startHero } from "./hero.js";
import "./visits.js";

const root = document.documentElement;
const hero = document.querySelector(".hero");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

smoothScroll();

// Coming back from a demo, Chrome can restore this page a whole screen too high while the hero is
// pinned (seen after clicking a recording), so the page keeps its own place for Back and reload.
// ScrollTrigger re-applies its own copy of this setting after every refresh, so set it through ScrollTrigger.
// Where the browser blocks storage, restoring stays with the browser.
try {
  const place = Number(sessionStorage.getItem("lab-scroll"));
  ScrollTrigger.clearScrollMemory("manual");
  const arrival = performance.getEntriesByType("navigation")[0]?.type;
  if ((arrival === "back_forward" || arrival === "reload") && place > 0) window.scrollTo(0, place);
  window.addEventListener("pagehide", () => {
    try {
      sessionStorage.setItem("lab-scroll", String(Math.round(window.scrollY)));
    } catch {}
  });
} catch {}

// The hero: WebGL when it can, the HTML word when it can't, shouldn't move at all, has to take the
// system's colours (forced colours, such as Windows contrast themes, can't reach into a canvas), or
// has text so large that the hero is longer than a screen.
const forcedColors = window.matchMedia("(forced-colors: active)").matches;
if (!reducedMotion && !forcedColors && !crampedText) {
  startHero({ hero, canvas: hero.querySelector(".hero-canvas"), word: hero.querySelector(".hero-word") })
    .then((live) => {
      if (!live) return;
      // The hero stays put while the work slides up over it, and the three letters run together.
      ScrollTrigger.create({
        trigger: hero,
        start: "top top",
        end: "bottom top",
        pin: true,
        pinSpacing: false,
        scrub: true,
        onUpdate: (self) => live.setFuse(gsap.parseEase("power2.in")(Math.min(1, self.progress * 1.35))),
      });
    })
    .catch(() => hero.classList.remove("is-live"));
}

gsap.from([".site-head", ".hero-foot"], {
  opacity: 0,
  y: 12,
  duration: reducedMotion ? 0 : 1,
  delay: reducedMotion ? 0 : 0.9,
  ease: "power3.out",
  stagger: 0.1,
  clearProps: "transform",
});

// The header tucks away while you read down the page and comes back when you scroll up.
const head = document.querySelector(".site-head");
ScrollTrigger.create({
  start: 0,
  end: "max",
  onUpdate: (self) => head.classList.toggle("is-tucked", self.direction === 1 && self.scroll() > window.innerHeight * 0.9),
});

// The header reads in roast over the bone section and in bone everywhere else.
document.querySelectorAll("[data-theme]").forEach((section) => {
  ScrollTrigger.create({
    trigger: section,
    start: "top 2.5rem",
    end: "bottom 2.5rem",
    onToggle: (self) => self.isActive && root.setAttribute("data-head", section.dataset.theme),
  });
});

// The time in Addis, the same time on the Ethiopian clock, which counts twelve hours from dawn,
// and today's date on the Ethiopian calendar, which runs seven or eight years behind.
const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Addis_Ababa", hour: "numeric", minute: "2-digit", hourCycle: "h23" });
const calendar = new Intl.DateTimeFormat("en-GB-u-ca-ethiopic", { timeZone: "Africa/Addis_Ababa", day: "numeric", month: "long", year: "numeric" });
function tickClock() {
  const now = new Date();
  const parts = Object.fromEntries(clock.formatToParts(now).map((p) => [p.type, p.value]));
  const hour = Number(parts.hour);
  const ethiopian = (hour + 6) % 12 || 12;
  document.querySelector('[data-clock="addis"]').textContent = `${String(hour).padStart(2, "0")}:${parts.minute}`;
  document.querySelector('[data-clock="ethiopian"]').textContent = `${ethiopian}:${parts.minute}`;
  // Without the era, which some browsers write as "AM" and read like a time.
  const date = Object.fromEntries(calendar.formatToParts(now).map((p) => [p.type, p.value]));
  // Shown only where the browser knows the Ethiopian month names.
  if (date.month && !/^M?\d+$/.test(date.month)) {
    const day = document.querySelector('[data-date="ethiopian"]');
    day.textContent = `${Number(date.day)} ${date.month} ${date.year}`;
    day.parentElement.hidden = false;
  }
}
// Tick just after each minute turns, so the clocks never show the last minute for a few seconds,
// and catch up as soon as a hidden tab (whose timers run late) is looked at again.
(function onTheMinute() {
  tickClock();
  setTimeout(onTheMinute, 60000 - (Date.now() % 60000) + 50);
})();
document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && tickClock());

// Each recording plays only while most of it is on screen. With reduced motion, or with Data Saver on
// (data is dear in a lot of places, Addis included), they wait for a click instead.
const frames = [...document.querySelectorAll(".piece-frame")];
const saveData = navigator.connection?.saveData === true;
if (reducedMotion || saveData) {
  frames.forEach((frame) => {
    frame.querySelector("video").controls = true;
    frame.removeAttribute("href");
  });
}
if (!reducedMotion && !saveData) {
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const video = target.querySelector("video");
        if (isIntersecting) video.play().catch(() => {});
        else video.pause();
      }
    },
    { threshold: 0.4 },
  );
  frames.forEach((frame) => seen.observe(frame));
}

// One reveal for every recording: the frame opens out from a narrower window as it comes up.
if (!reducedMotion) {
  frames.forEach((frame) => {
    gsap.fromTo(
      frame,
      { clipPath: "inset(14% 7% 14% 7%)" },
      { clipPath: "inset(0% 0% 0% 0%)", ease: "none", scrollTrigger: { trigger: frame, start: "top 98%", end: "top 40%", scrub: true } },
    );
    // The slow zoom would crop the video controls, so it only runs while the clips play themselves.
    if (saveData) return;
    gsap.fromTo(
      frame.querySelector("video"),
      { scale: 1.14 },
      { scale: 1, ease: "none", scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: true } },
    );
  });
}

// Over a recording the cursor becomes a yellow disc that says "Open" (only while the recordings are links).
if (finePointer && !reducedMotion && !saveData) {
  root.classList.add("has-cursor");
  const cursor = document.querySelector(".cursor");
  const x = gsap.quickTo(cursor, "x", { duration: 0.35, ease: "power3.out" });
  const y = gsap.quickTo(cursor, "y", { duration: 0.35, ease: "power3.out" });
  window.addEventListener("pointermove", (e) => {
    x(e.clientX);
    y(e.clientY);
  });
  frames.forEach((frame) => {
    frame.addEventListener("pointerenter", () => gsap.to(cursor, { scale: 1, duration: 0.45, ease: "back.out(1.6)" }));
    frame.addEventListener("pointerleave", () => gsap.to(cursor, { scale: 0, duration: 0.3, ease: "power2.in" }));
  });
}

// Copy the address, and say so.
const copy = document.querySelector(".copy");
const status = document.querySelector(".copy-status");
copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(copy.dataset.copy);
    status.textContent = "Copied.";
  } catch {
    status.textContent = "Couldn't copy it: select the address above instead.";
  }
  setTimeout(() => (status.textContent = ""), 2500);
});

// Page transitions: the recording you click grows into its demo, and coming back the demo shrinks
// into its place again. Only one element may carry the name at a time.
function nameFrame(url) {
  frames.forEach((f) => (f.style.viewTransitionName = ""));
  const match = url && frames.find((f) => f.href && new URL(f.href).pathname === new URL(url).pathname);
  if (match) match.style.viewTransitionName = "stage";
}
window.addEventListener("pageswap", (e) => {
  if (e.viewTransition && e.activation?.entry?.url) nameFrame(e.activation.entry.url);
});
window.addEventListener("pagereveal", (e) => {
  const from = window.navigation?.activation?.from?.url;
  if (e.viewTransition && from) {
    nameFrame(from);
    e.viewTransition.finished.finally(() => nameFrame(null));
  }
});
