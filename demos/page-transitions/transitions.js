import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import "../../src/visits.js";

gsap.registerPlugin(Flip);

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const projects = {
  "entoto-library": {
    title: "Entoto Library",
    text: "A reading room for 120 people on the slope below Entoto. Ten timber fins shade the long glass wall from the afternoon sun, so the room stays bright without getting hot.",
    facts: { Year: "2024", Area: "1,400 m²", Status: "Open" },
  },
  "bole-courtyard-house": {
    title: "Bole Courtyard House",
    text: "Two rooms for a family of five, joined by a courtyard built around an old fig tree. Every window looks onto the tree, and none onto the street.",
    facts: { Year: "2025", Area: "310 m²", Status: "Lived in" },
  },
  "hawassa-pavilion": {
    title: "Hawassa Lake Pavilion",
    text: "A single roof on four columns at the edge of the lake, open on every side. Fishers mend nets under it in the morning; the town uses it for music at night.",
    facts: { Year: "2026", Area: "220 m²", Status: "Under construction" },
  },
};

const list = document.querySelector(".projects");
const detail = document.querySelector(".detail");
const slot = detail.querySelector(".detail-figure");
const title = detail.querySelector(".detail-title");
const text = detail.querySelector(".detail-text");
const facts = detail.querySelector(".detail-facts");
const duration = reducedMotion ? 0 : 0.85;
// Each open project names itself in the tab, the history list and to screen readers.
const pageTitle = document.title;

let current = null; // the open project's <li>, or null on the list

function fillDetail(slug) {
  const project = projects[slug];
  title.textContent = project.title;
  document.title = `${project.title} | ${pageTitle}`;
  text.textContent = project.text;
  facts.replaceChildren(
    ...Object.entries(project.facts).map(([term, value]) => {
      const row = document.createElement("div");
      row.innerHTML = `<dt>${term}</dt><dd>${value}</dd>`;
      return row;
    }),
  );
}

// Open: record where the drawing is, move it into the project page, then let
// Flip animate it from the old box to the new one so it appears to grow.
function open(slug, animate = true) {
  const item = list.querySelector(`[data-slug="${slug}"]`);
  if (!item || current === item) return;
  // Straight from one project to another (an edited address): the open drawing goes home first.
  if (current) current.querySelector(".card").prepend(slot.querySelector(".drawing"));
  const drawing = item.querySelector(".drawing");
  const state = Flip.getState(drawing);

  fillDetail(slug);
  // The tint lives on the card's <li>; carry it over so the drawing keeps its colour.
  detail.style.setProperty("--tint", getComputedStyle(item).getPropertyValue("--tint"));
  detail.hidden = false;
  slot.append(drawing);
  list.inert = true;
  document.body.style.overflow = "hidden";
  current = item;

  if (animate) {
    Flip.from(state, { duration, ease: "power3.inOut", absolute: true, zIndex: 30 });
    gsap.fromTo(detail, { backgroundColor: "rgb(228 230 225 / 0)" }, { backgroundColor: "rgb(228 230 225 / 1)", duration: duration * 0.5 });
    gsap.from(detail.querySelectorAll(".detail-body > *"), {
      y: 24,
      opacity: 0,
      stagger: 0.07,
      delay: duration * 0.45,
      duration: reducedMotion ? 0 : 0.6,
      ease: "power3.out",
    });
  }
  title.focus({ preventScroll: true });
}

// Close: the same move in reverse, back into the card it came from.
function close() {
  if (!current) return;
  const item = current;
  const drawing = slot.querySelector(".drawing");
  const state = Flip.getState(drawing);

  detail.hidden = true;
  document.title = pageTitle;
  item.querySelector(".card").prepend(drawing);
  list.inert = false;
  document.body.style.overflow = "";
  current = null;

  Flip.from(state, { duration, ease: "power3.inOut", absolute: true, zIndex: 30 });
  item.querySelector(".card").focus({ preventScroll: true });
}

// Each project has its own address (#slug), so back/forward and shared links work.
list.addEventListener("click", (event) => {
  const item = event.target.closest(".project");
  if (!item) return;
  history.pushState({ slug: item.dataset.slug }, "", `#${item.dataset.slug}`);
  open(item.dataset.slug);
});

function leave() {
  if (history.state?.slug) history.back();
  else {
    history.replaceState(null, "", location.pathname);
    close();
  }
}

detail.querySelector(".close").addEventListener("click", leave);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && current) leave();
});

window.addEventListener("popstate", () => {
  const slug = location.hash.slice(1);
  if (projects[slug]) open(slug);
  else close();
});

const initial = location.hash.slice(1);
if (projects[initial]) open(initial, false);
