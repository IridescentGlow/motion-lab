import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import "../../src/visits.js";

gsap.registerPlugin(SplitText);

// Record grooves: thin rings between the label and the edge.
const grooves = document.querySelector(".grooves");
for (let r = 80; r < 192; r += 4) {
  const ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  ring.setAttribute("cx", 200);
  ring.setAttribute("cy", 200);
  ring.setAttribute("r", r);
  grooves.append(ring);
}

const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

if (!still) {
  // The record always turns; hovering speeds it up like a deck coming up to speed.
  const spin = gsap.to(".record", { rotation: 360, duration: 6, ease: "none", repeat: -1, transformOrigin: "50% 50%" });
  const wrap = document.querySelector(".record-wrap");
  wrap.addEventListener("pointerenter", () => gsap.to(spin, { timeScale: 4, duration: 0.8 }));
  wrap.addEventListener("pointerleave", () => gsap.to(spin, { timeScale: 1, duration: 1.2 }));
}

if (!still && finePointer) {
  document.documentElement.classList.add("has-cursor");

  // Cursor ring: quickTo reuses one tween per axis, so following the mouse costs almost nothing.
  const cursor = document.querySelector(".cursor");
  const label = cursor.querySelector(".cursor-label");
  const cursorX = gsap.quickTo(cursor, "x", { duration: 0.35, ease: "power3.out" });
  const cursorY = gsap.quickTo(cursor, "y", { duration: 0.35, ease: "power3.out" });

  for (const target of document.querySelectorAll("[data-cursor]")) {
    target.addEventListener("pointerenter", () => {
      label.textContent = target.dataset.cursor;
      cursor.classList.add("is-big");
    });
    target.addEventListener("pointerleave", () => cursor.classList.remove("is-big"));
  }

  // Letters within reach lean toward the pointer, more the closer they are.
  const chars = SplitText.create(".headline .line", { type: "words, chars", charsClass: "char", aria: "none" }).chars;
  const pulls = chars.map((char) => ({
    char,
    x: gsap.quickTo(char, "x", { duration: 0.5, ease: "power3.out" }),
    y: gsap.quickTo(char, "y", { duration: 0.5, ease: "power3.out" }),
  }));
  const reach = 160;

  // Buttons follow the pointer a little inside their own area; their text follows a little more.
  const magnets = [...document.querySelectorAll(".magnet")].map((el) => ({
    el,
    x: gsap.quickTo(el, "x", { duration: 0.4, ease: "power3.out" }),
    y: gsap.quickTo(el, "y", { duration: 0.4, ease: "power3.out" }),
    tx: gsap.quickTo(el.firstElementChild, "x", { duration: 0.4, ease: "power3.out" }),
    ty: gsap.quickTo(el.firstElementChild, "y", { duration: 0.4, ease: "power3.out" }),
  }));

  // The record tilts toward the pointer.
  const tiltX = gsap.quickTo(".record-wrap", "rotationX", { duration: 0.6, ease: "power3.out" });
  const tiltY = gsap.quickTo(".record-wrap", "rotationY", { duration: 0.6, ease: "power3.out" });

  let pointer = null;
  window.addEventListener("pointermove", (event) => {
    cursorX(event.clientX);
    cursorY(event.clientY);
    pointer = event;
  });

  // Layout reads happen once per frame, not once per mouse event.
  gsap.ticker.add(() => {
    if (!pointer) return;
    const { clientX: px, clientY: py } = pointer;
    pointer = null;

    for (const pull of pulls) {
      const box = pull.char.getBoundingClientRect();
      const dx = px - (box.left + box.width / 2);
      const dy = py - (box.top + box.height / 2);
      const distance = Math.hypot(dx, dy);
      const strength = distance < reach ? (1 - distance / reach) * 0.25 : 0;
      pull.x(dx * strength);
      pull.y(dy * strength);
    }

    for (const magnet of magnets) {
      const box = magnet.el.getBoundingClientRect();
      const dx = px - (box.left + box.width / 2);
      const dy = py - (box.top + box.height / 2);
      const inside = Math.abs(dx) < box.width * 0.8 && Math.abs(dy) < box.height * 1.4;
      magnet.x(inside ? dx * 0.3 : 0);
      magnet.y(inside ? dy * 0.3 : 0);
      magnet.tx(inside ? dx * 0.12 : 0);
      magnet.ty(inside ? dy * 0.12 : 0);
    }

    const record = document.querySelector(".record-wrap").getBoundingClientRect();
    tiltY(((px - (record.left + record.width / 2)) / window.innerWidth) * 30);
    tiltX(-((py - (record.top + record.height / 2)) / window.innerHeight) * 30);
  });

  // When the pointer leaves the window, everything that was leaning toward it settles back.
  document.documentElement.addEventListener("pointerleave", () => {
    gsap.to(".cursor", { opacity: 0, duration: 0.2 });
    pointer = null;
    for (const pull of pulls) {
      pull.x(0);
      pull.y(0);
    }
    for (const magnet of magnets) {
      magnet.x(0);
      magnet.y(0);
      magnet.tx(0);
      magnet.ty(0);
    }
    tiltX(0);
    tiltY(0);
  });
  document.documentElement.addEventListener("pointerenter", () => {
    gsap.to(".cursor", { opacity: 1, duration: 0.2 });
  });
}
