import { starGoal } from "./kids.js";
import { starChime } from "./sound.js";

// Give the two colors a moment together, then leave the total visible until
// the next pickup or the end of this short celebration, whichever comes first.
const combineAt = 1.1;
const hideAt = 2.55;

// One five-frame, always filled from left to right. New stars arrive in mint
// so the two groups stay distinct until they merge into the gold total.
export function makeStarMeter(meter, icon) {
  const slots = meter.querySelector("#slots");
  const sum = meter.querySelector("#starSum");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const stars = Array.from({ length: starGoal }, () => {
    const slot = document.createElement("b");
    slot.innerHTML = icon + icon;
    slots.append(slot);
    return slot.lastElementChild;
  });
  let current, landed, settled;

  return function draw(pickup) {
    if (current !== pickup) {
      current = pickup;
      landed = pickup?.before ?? 0;
      settled = false;
      meter.setAttribute("aria-valuenow", landed);
      meter.classList.remove("turbo");
      sum.hidden = !pickup;
      sum.firstElementChild.textContent = landed || "";
      sum.lastElementChild.textContent = pickup ? "+" + pickup.add : "";
      sum.classList.remove("joined");
      sum.style.opacity = 1;
      for (const [i, star] of stars.entries()) {
        star.classList.remove("incoming");
        star.style.transform = "";
        star.style.display = i < landed ? "" : "none";
      }
    }
    if (!pickup || settled) return;
    const { age, before, total } = pickup;
    // Use race time for motion and notes so pausing freezes both.
    for (let i = before; i < total; i++) {
      const star = stars[i];
      const t = (age - 0.24 * (i - before)) / 0.32;
      if (t < 0) continue;
      star.style.display = "";
      star.classList.toggle("incoming", age < combineAt);
      if (t >= 1 && landed <= i) {
        landed = i + 1;
        meter.setAttribute("aria-valuenow", landed);
        starChime(landed);
      }
      if (reduced.matches) continue;
      const lift = Math.max(0, 1 - t);
      const bounce = t > 1 && t < 1.7 ? Math.sin(((t - 1) * Math.PI) / 0.7) : 0;
      star.style.transform = lift
        ? `translate(${(2.6 - i) * lift}em, ${lift * lift * 28}cqh) rotate(${lift * 52}deg) scale(${1 + lift * 0.25})`
        : bounce
          ? `scale(${1 + bounce * 0.26})`
          : "";
    }
    if (age >= combineAt) {
      if (!sum.classList.contains("joined")) {
        sum.firstElementChild.textContent = total;
        sum.lastElementChild.textContent = "";
        sum.classList.add("joined");
        meter.classList.toggle("turbo", total === starGoal);
      }
      sum.style.opacity = Math.min(1, Math.max(0, (hideAt - age) / 0.24));
    }
    if (age >= hideAt) {
      sum.hidden = true;
      if (total === starGoal) {
        for (const star of stars) star.style.display = "none";
        meter.classList.remove("turbo");
        meter.setAttribute("aria-valuenow", 0);
      }
      settled = true;
    }
  };
}
