import { inject } from "@vercel/analytics";

// Counts page visits with Vercel Web Analytics, which sets no cookies.
// Local builds have no analytics endpoint, so they skip it.
// To leave your own visits out, run this once in the console on the live site:
//   localStorage.setItem("va-disable", "1")
function ownVisit() {
  try {
    return Boolean(localStorage.getItem("va-disable"));
  } catch {
    return false;
  }
}

if (import.meta.env.PROD && location.hostname !== "localhost") {
  inject({ beforeSend: (event) => (ownVisit() ? null : event) });
}
