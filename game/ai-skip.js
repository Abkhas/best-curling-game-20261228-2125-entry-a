// Rival skip AI: reads the house, calls guard/draw/freeze/hit/peel by
// hammer, score and ends left. The plan is shown in-world, one line.
import { HOUSE, STONE_R, isGuard, lyingCount, stonesLeft } from "./match-state.js";
import { speedForStopX, physicsReadout } from "./weight-call.js";
function gauss(rng) { return (rng() + rng() + rng() - 1.5) / 1.5; }
export function chooseAiShot(m, rng = Math.random) {
  const team = "yellow", skill = m.skip.skill;
  const lying = lyingCount(m);
  const myGuards = m.stones.filter((s) => s.team === team && isGuard(s));
  const theirGuards = m.stones.filter((s) => s.team === "red" && isGuard(s));
  const redInHouse = m.stones.filter((s) => s.team === "red" && Math.hypot(s.x - HOUSE.x, s.y) < HOUSE.r12 + STONE_R);
  const thrownTotal = m.thrown.red + m.thrown.yellow;
  const hammerMine = m.hammer === team, last = stonesLeft(m, team) === 1;
  const behind = m.score.yellow < m.score.red, late = m.end >= 7;
  let call, target, plan, confidence;
  if (lying.team === "red" && lying.count >= 2 && !theirGuards.length && thrownTotal >= 4) {
    call = "HIT"; target = { x: lying.closest.x, y: lying.closest.y };
    plan = `read: red lying ${lying.count} open — hit and roll to the wing`; confidence = 72;
  } else if (lying.team === "yellow" && !myGuards.length && thrownTotal < 12) {
    call = "GUARD"; target = { x: HOUSE.x - HOUSE.r12 - 1.1, y: lying.closest.y * 0.7 };
    plan = `read: we lie ${lying.count} — guard the counter, dare the peel`; confidence = 78;
  } else if (lying.team === "red" && theirGuards.length && skill > 0.6) {
    call = "FREEZE"; target = { x: lying.closest.x - STONE_R * 1.7, y: lying.closest.y };
    plan = "read: buried behind their guard — freeze onto it, steal the count"; confidence = 64;
  } else if (theirGuards.length && thrownTotal >= 5 && lying.team !== "yellow") {
    call = "PEEL"; target = { x: theirGuards[0].x, y: theirGuards[0].y };
    plan = "read: guard is hiding the house — peel it, open the four-foot"; confidence = 70;
  } else if (last && hammerMine && lying.team === "yellow") {
    call = "DRAW"; target = { x: HOUSE.x - 0.3, y: 0.4 };
    plan = `read: hammer in hand, lying ${lying.count} — draw for one more, never blank`; confidence = 84;
  } else {
    call = "DRAW"; target = { x: HOUSE.x - 0.5, y: (rng() - 0.5) * 1.2 };
    plan = behind && late ? "read: behind late — draw buried, force the mistake"
      : "read: house open — draw to the four-foot, build the end"; confidence = 68;
  }
  // Aim point offset against curl; error shrinks with skip skill.
  const err = (1 - skill) * 0.85;
  const aimY = target.y + physicsReadout().curlM * 0.82 + gauss(rng) * err; // aim wide against tonight's measured curl
  const stopX = call === "HIT" ? 30.5 : call === "PEEL" ? 34 : target.x + gauss(rng) * err * 1.6;
  return { call, plan, confidence, target, aimY, handle: 1,
    speed: speedForStopX(Math.max(17, stopX)), redInHouse: redInHouse.length };
}
