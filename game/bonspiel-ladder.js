// Bonspiel ladder: beat a skip to unlock the next. Progress persists in
// localStorage (stars for a win by 3+), so the four rival skips are a
// campaign with a locked final, not a menu list.
const KEY = "buried-bonspiel-ladder-v1";
export function createLadder() {
  let beaten = [], stars = {};
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
    beaten = Array.isArray(raw.beaten) ? raw.beaten.filter((i) => i >= 0 && i < 4) : [];
    stars = raw.stars && typeof raw.stars === "object" ? raw.stars : {};
  } catch { /* storage unavailable: ladder still works for the session */ }
  return { beaten, stars };
}
export function isUnlocked(ladder, skipIndex) {
  return skipIndex === 0 || ladder.beaten.includes(skipIndex - 1) || ladder.beaten.includes(skipIndex);
}
export function nextSkip(ladder) {
  for (let i = 0; i < 4; i++) if (!ladder.beaten.includes(i)) return i;
  return 3; // champion: replay Old Pietr
}
export function recordResult(ladder, skipIndex, won, margin) {
  if (!won) return ladder;
  if (!ladder.beaten.includes(skipIndex)) ladder.beaten.push(skipIndex);
  if (margin >= 3) ladder.stars[skipIndex] = true;
  try { localStorage.setItem(KEY, JSON.stringify(ladder)); } catch { /* session only */ }
  return ladder;
}
