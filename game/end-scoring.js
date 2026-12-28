// End scoring: closest stone counts, measure call on a close second.
import { HOUSE, distToButton, inHouse, lyingCount } from "./match-state.js";
export function scoreEnd(m) {
  const lying = lyingCount(m);
  const result = { team: lying.team, points: lying.count, blank: !lying.team,
    steal: !!lying.team && lying.team !== m.hammer, measure: measureCall(m) };
  if (lying.team) m.score[lying.team] += lying.count;
  m.endsGrid.push({ red: lying.team === "red" ? lying.count : 0,
    yellow: lying.team === "yellow" ? lying.count : 0, hammer: m.hammer, steal: result.steal });
  // Hammer passes to the team that did not score; a blank keeps hammer.
  if (lying.team) m.hammer = lying.team === "red" ? "yellow" : "red";
  return result;
}
export function measureCall(m) {
  const inPlay = m.stones.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
  if (inPlay.length < 2) return null;
  const gap = distToButton(inPlay[1]) - distToButton(inPlay[0]);
  if (gap > 0.22) return null;
  return { a: inPlay[0], b: inPlay[1], gapCm: Math.max(1, Math.round(gap * 38)),
    aCm: Math.round(distToButton(inPlay[0]) * 38), bCm: Math.round(distToButton(inPlay[1]) * 38) };
}
export function endHeadline(result, m) {
  if (result.blank) return "BLANK END — hammer stays";
  const who = result.team === "red" ? "YOU" : m.skip.name.split(" ")[0];
  return `${result.steal ? "STEAL" : "SCORE"} ${result.points} — ${who}`;
}
export { HOUSE };
