// Four named ice sheets rotate end by end. Each sheet is a real physics
// modifier — friction and curl multipliers the integrator, the ghost and
// the AI's called weight all honour — not a label. Glazed ice runs keen
// and bends late; heavy frost kills the stone early and straightens it.
export const ICE_SHEETS = [
  { name: "DAWN KEEN", friction: 0.94, curl: 1.05, note: "fresh pebble, true line" },
  { name: "GLAZED", friction: 0.86, curl: 1.18, note: "slick glaze, late bend" },
  { name: "HEAVY FROST", friction: 1.14, curl: 0.88, note: "frost drag, dies early" },
  { name: "ROUGH PEBBLE", friction: 1.06, curl: 1.22, note: "big pebble, big curl" },
];
let current = ICE_SHEETS[0];
export function sheetForEnd(end, skipIndex = 0) {
  return ICE_SHEETS[(end + skipIndex) % ICE_SHEETS.length];
}
export function setIceSheet(sheet) { current = sheet; return current; }
export function currentIce() { return current; }
export function iceModifierLine(sheet = current) {
  const f = Math.round((sheet.friction - 1) * 100);
  const c = Math.round((sheet.curl - 1) * 100);
  const sign = (v) => (v > 0 ? `+${v}%` : `${v}%`);
  return `${sheet.name} · ${sign(f)} FRICTION · ${sign(c)} CURL`;
}
