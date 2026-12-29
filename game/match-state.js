// BURIED match state: 8 ends, 16 stones an end, hammer, rival skip ladder.
// World units are stylised metres: hack at x=2, house centre x=24, sheet width y in [-4.3, 4.3].
export const HOUSE = { x: 24, y: 0, r12: 3.55, r8: 2.4, r4: 1.25, button: 0.4 };
export const STONE_R = 0.42;
export const HACK_X = 2, HOG_X = 11.5, BACK_X = 28.6, SIDE_Y = 4.3;
export const CALLS = ["DRAW", "GUARD", "FREEZE", "HIT", "PEEL"];
export const SKIPS = [
  { name: "MABEL QUILL", club: "Dawnwatch CC", skill: 0.55, nerve: "draws first, asks later", colour: "#f2c230" },
  { name: "TOMAS REED", club: "Harbourline", skill: 0.68, nerve: "guards the centre line", colour: "#f2c230" },
  { name: "INES VARGAS", club: "Solstice Rink", skill: 0.8, nerve: "freezes onto your counter", colour: "#f2c230" },
  { name: "OLD PIETR HALVORSEN", club: "North Board", skill: 0.92, nerve: "never blanks his hammer", colour: "#f2c230" },
];
export function createMatch(skipIndex = 0) {
  return {
    skipIndex, skip: SKIPS[skipIndex], end: 1, endsTotal: 8,
    score: { red: 0, yellow: 0 }, endsGrid: [], // {red,yellow,hammer}
    hammer: "yellow", stones: [], thrown: { red: 0, yellow: 0 },
    turn: "yellow", phase: "aim", message: "", lastShot: null,
    sweepStamina: 100, sweepBought: 0, winner: null, extraEnd: false,
  };
}
export function stonesLeft(m, team) { return 8 - m.thrown[team]; }
export function nextTurn(m) {
  // Non-hammer throws first, teams alternate; hammer throws the 16th stone.
  const total = m.thrown.red + m.thrown.yellow;
  if (total >= 16) return null;
  const first = m.hammer === "red" ? "yellow" : "red";
  return total % 2 === 0 ? first : (first === "red" ? "yellow" : "red");
}
export function distToButton(s) { return Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y); }
export function inHouse(s) { return distToButton(s) <= HOUSE.r12 + STONE_R; }
export function isGuard(s) { return s.x < HOUSE.x - HOUSE.r12 && s.x > HOG_X && Math.abs(s.y) < 1.5 && !inHouse(s); }
export function lyingCount(m) {
  const inPlay = m.stones.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
  if (!inPlay.length) return { team: null, count: 0, closest: null, second: null };
  const team = inPlay[0].team;
  let count = 0;
  for (const s of inPlay) { if (s.team !== team) break; count++; }
  return { team, count, closest: inPlay[0], second: inPlay[1] || null };
}
// Price every call before release: expected lying count + the risk in plain words.
export function priceCalls(m, team) {
  const lying = lyingCount(m);
  const mine = lying.team === team ? lying.count : 0;
  const theirs = lying.team && lying.team !== team ? lying.count : 0;
  const hammerMine = m.hammer === team;
  const lastStone = stonesLeft(m, team) === 1;
  const guardUp = m.stones.some((s) => s.team !== team && isGuard(s));
  return {
    DRAW: { gain: mine + 1, line: guardUp ? "come around the guard, bury it" : "die in the four-foot",
      risk: lastStone && hammerMine ? "rolls out = blank, hammer lost" : "heavy = through the house" },
    GUARD: { gain: mine, line: "cover the counter, dare the hit", risk: "short = hogged, stone removed" },
    FREEZE: { gain: mine + 1, line: "sit on their counter, steal the count", risk: "a touch heavy = promote theirs" },
    HIT: { gain: Math.max(0, mine), line: theirs ? `remove ${theirs} counting` : "clear the house open",
      risk: lastStone && hammerMine ? "rolls out = blank, hammer lost" : "miss = leave it open" },
    PEEL: { gain: mine, line: "peel the guard, both stones go", risk: "early peel = free-guard foul" },
  };
}
export function callHeadline(m, team, call) {
  const p = priceCalls(m, team)[call];
  const lying = lyingCount(m);
  if (call === "DRAW" && lying.team === team) return `DRAW: SCORE ${lying.count + 1} IF IT DIES IN THE FOUR-FOOT`;
  if (call === "DRAW" && lying.team && lying.team !== team) return `DRAW: STEAL ${lying.count + 1} IF IT DIES IN THE FOUR-FOOT`;
  if (call === "HIT" && m.hammer === team && stonesLeft(m, team) === 1) return "HIT: BLANK + HAMMER LOST IF IT ROLLS OUT";
  return `${call}: ${p.line.toUpperCase()}`;
}
