// BURIED — Lying Two Behind the Guard. Come around the guard and bury the
// second counter where it cannot be hit, or take the hit and risk blanking
// your hammer. 8 ends, 16 stones, 5 shot calls, 4 rival skips on a bonspiel
// ladder, 4 rotating ice sheets, sweep steering, measure, replay.
import { HOUSE, HACK_X, HOG_X, CALLS, SKIPS, createMatch, nextTurn, lyingCount,
  priceCalls, callHeadline, distToButton, isGuard, stonesLeft } from "./match-state.js";
import { makeStone, stepWorld, anyMoving, speedOf, simulateGhost, outOfPlay } from "./physics-curl.js";
import { defaultSpeedForCall, bandForSpeed, physicsReadout, iceReadout } from "./weight-call.js";
import { createSweepState, updateSweep, sweepReadout } from "./sweeping.js";
import { chooseAiShot } from "./ai-skip.js";
import { scoreEnd, measureCall, endHeadline } from "./end-scoring.js";
import { drawRink, drawStone, drawTrail, toScreen, toWorld, VIEW, setCamera, stepCamera } from "./render-ice.js";
import { drawSweepers, drawDeliverer, drawSkip } from "./render-sweepers.js";
import { drawBroadcastStrip, drawSubBand, drawPricedOptions,
  drawCallBar, drawWeightGauge, drawPhysicsChips, drawSweepReadout, drawBanner,
  drawFooter, ladderLine } from "./hud-scoreboard.js";
import { bindInput, createInputState } from "./input-delivery.js";
import { createShaderPost } from "./shader-post.js";
import { sfx, toggleMute, ensureAudio } from "./audio-rink.js";
import { sheetForEnd, setIceSheet, currentIce, iceModifierLine } from "./ice-sheets.js";
import { createLadder, isUnlocked, nextSkip, recordResult } from "./bonspiel-ladder.js";

const scene = document.getElementById("scene");
const glCanvas = document.getElementById("gl");
const hud = document.getElementById("hud");
const sctx = scene.getContext("2d"), hctx = hud.getContext("2d");
const shader = createShaderPost(glCanvas, scene);
if (!shader.ok) glCanvas.style.display = "none";
const statusEl = document.getElementById("status");
const params = new URLSearchParams(location.search);
const shot = params.get("shot");
let rngState = Number(params.get("seed") || 7) * 7919 + 13;
const rng = () => (rngState = (rngState * 1664525 + 1013904223) % 4294967296) / 4294967296;

let m = createMatch(0);
let state = "menu"; // menu | aim | sliding | aiAim | endBanner | matchEnd
let call = "DRAW", aimY = 1.9, handle = 1, speed = defaultSpeedForCall("DRAW");
let liveStone = null, sweep = createSweepState(), aiPlan = null, aiTimer = 0;
let banner = null, bannerTimer = 0, replay = null, showReplay = false;
let preShotSnapshot = null, shotTeam = "red", trailTimer = 0, posed = null;
const input = createInputState();
let muted = false;
let ladder = createLadder();
function applyIce() { setIceSheet(sheetForEnd(m.end, m.skipIndex)); }

function announce(text) { statusEl.textContent = text; }
function startMatch(skipIndex) {
  if (!isUnlocked(ladder, skipIndex)) skipIndex = nextSkip(ladder);
  m = createMatch(skipIndex);
  applyIce();
  state = "aim"; call = "DRAW"; speed = defaultSpeedForCall(call); aimY = 1.9; handle = 1;
  banner = null; replay = null;
  announce(`End 1 on ${currentIce().name} ice. ${m.skip.name} has hammer. You throw first.`);
  maybeAiTurn();
}
function maybeAiTurn() {
  m.turn = nextTurn(m);
  if (m.turn === null) { finishEnd(); return; }
  if (m.turn === "yellow") {
    aiPlan = chooseAiShot(m, rng);
    state = "aiAim"; aiTimer = 1.6;
    announce(`${m.skip.name} calls ${aiPlan.call}. ${aiPlan.plan}`);
  } else {
    state = "aim";
    speed = defaultSpeedForCall(call); // re-called for this end's ice sheet
    announce(`Your stone. ${stonesLeft(m, "red")} left. Call ${call}.`);
  }
}
function release(team, shotCall, shotSpeed, shotAimY, shotHandle) {
  const stone = makeStone(team, HACK_X, 0);
  stone.handle = shotHandle;
  const dy = shotAimY - 0, dx = HOUSE.x - HACK_X;
  const len = Math.hypot(dx, dy);
  stone.vx = shotSpeed * dx / len; stone.vy = shotSpeed * dy / len;
  stone.moving = true;
  preShotSnapshot = m.stones.map((s) => ({ ...s, trail: [] }));
  m.stones.push(stone);
  m.thrown[team]++;
  liveStone = stone; shotTeam = team;
  sweep = createSweepState();
  state = "sliding";
  sfx.release();
  announce(`${team === "red" ? "You" : m.skip.name} play ${shotCall}.`);
}
function settleShot() {
  const stone = liveStone; liveStone = null;
  replay = { trail: stone ? [...stone.trail] : [], rest: stone ? { x: stone.x, y: stone.y, team: stone.team } : null };
  // Free-guard zone: before the fifth stone, an opponent guard cannot be removed.
  const totalThrown = m.thrown.red + m.thrown.yellow;
  if (preShotSnapshot && totalThrown <= 4) {
    const removedGuard = preShotSnapshot.find((s) => s.team !== shotTeam && isGuard(s) &&
      !m.stones.some((now) => now.team === s.team && Math.hypot(now.x - s.x, now.y - s.y) < 2.2 && isGuard(now)));
    if (removedGuard) {
      m.stones = preShotSnapshot.map((s) => ({ ...s }));
      m.message = "FREE-GUARD FOUL — guard replaced, delivered stone removed";
      banner = { text: "FREE-GUARD FOUL", sub: "guard replaced · delivered stone removed" };
      bannerTimer = 1.8; state = "endBanner"; sfx.groan();
      setTimeout(maybeAiTurn, 1900);
      return;
    }
  }
  // Hog line + out of play removal.
  const before = m.stones.length;
  m.stones = m.stones.filter((s) => !outOfPlay(s, 1));
  if (stone && outOfPlay(stone, 1) === "hogged") m.message = "HOGGED — stone removed at the hog line";
  else if (m.stones.length < before) m.message = "stone out of play";
  else m.message = "";
  const lying = lyingCount(m);
  if (lying.team === "red" && lying.count >= 2) sfx.cheer();
  maybeAiTurn();
}
function finishEnd() {
  const result = scoreEnd(m);
  const measure = result.measure;
  banner = { text: endHeadline(result, m),
    sub: measure ? `measure: ${measure.aCm}cm vs ${measure.bCm}cm to the button — ${measure.gapCm}cm decides`
      : result.blank ? "blank end — hammer stays where it is"
      : `${m.score.red}–${m.score.yellow} after end ${m.end}` };
  bannerTimer = 3.2; state = "endBanner";
  if (result.team === "red") sfx.cheer(); else if (result.team) sfx.groan();
  announce(banner.text + ". " + banner.sub);
  setTimeout(() => {
    if (m.end >= m.endsTotal && m.score.red !== m.score.yellow) {
      state = "matchEnd";
      m.winner = m.score.red > m.score.yellow ? "red" : "yellow";
      recordResult(ladder, m.skipIndex, m.winner === "red", m.score.red - m.score.yellow);
      const nxt = SKIPS[m.skipIndex + 1];
      banner = { text: m.winner === "red" ? "YOU WIN THE CLUB NIGHT" : `${m.skip.name} TAKES IT`,
        sub: m.winner === "red" && nxt
          ? `final ${m.score.red}–${m.score.yellow} · ${nxt.name} UNLOCKED · ENTER to play them`
          : `final ${m.score.red}–${m.score.yellow} · press ENTER for the next skip` };
    } else {
      if (m.end >= m.endsTotal) { m.extraEnd = true; m.endsTotal = m.end + 1; }
      m.end++; m.stones = []; m.thrown = { red: 0, yellow: 0 }; banner = null;
      applyIce(); // the sheet changes under you every end
      announce(`End ${m.end} on ${currentIce().name} ice — ${currentIce().note}.`);
      maybeAiTurn();
    }
  }, 3300);
}
// ---- posed screenshot states (real game states, frozen mid-action) ----
function poseStone(team, x, y, spin = 0.6) {
  const s = makeStone(team, x, y); s.spin = spin; m.stones.push(s); return s;
}
function ghostTrailTo(aimY, spd, stopX) {
  // Posed trail = the real ghost integrator's path, truncated at the stone.
  const dy = aimY, dx = HOUSE.x - HACK_X, len = Math.hypot(dx, dy);
  const ghost = simulateGhost(HACK_X, 0, spd * dx / len, spd * dy / len, 1);
  const pts = ghost.path.filter((q) => q.x <= stopX && q.x >= 8.5);
  return pts.length > 2 ? pts : ghost.path.slice(0, 3);
}
function poseShot(name) {
  posed = name;
  m = createMatch(2); // Ines Vargas, skip 3 of 4
  ladder = { beaten: [0, 1], stars: { 0: true } }; // posed campaign: Quill + Reed beaten
  if (name === "cover") {
    m.end = 7; m.score = { red: 5, yellow: 5 }; m.hammer = "red";
    m.endsGrid = [{ red: 2, yellow: 0, hammer: "yellow" }, { red: 0, yellow: 2, hammer: "red" },
      { red: 1, yellow: 0, hammer: "yellow" }, { red: 0, yellow: 1, hammer: "red" },
      { red: 2, yellow: 0, hammer: "yellow" }, { red: 0, yellow: 2, hammer: "red" }];
    m.thrown = { red: 7, yellow: 8 };
    poseStone("red", HOUSE.x - 5.0, -0.9);              // the guard, clear of the sweepers
    poseStone("red", HOUSE.x - 0.25, 0.18);             // counter buried behind it
    poseStone("yellow", HOUSE.x + 1.55, -1.25);
    poseStone("yellow", HOUSE.x + 2.3, 0.95);
    poseStone("yellow", HOUSE.x - 1.7, -2.15);
    poseStone("red", HOUSE.x + 2.75, -0.4);
    const dying = poseStone("red", HOUSE.x - 1.7, 0.85, 1.9);
    dying.vx = 0.72; dying.vy = -0.18; dying.moving = true;
    dying.trail = [...ghostTrailTo(2.6, defaultSpeedForCall("DRAW"), dying.x), { x: dying.x, y: dying.y }];
    liveStone = dying; shotTeam = "red"; state = "posed";
    sweep = createSweepState(); sweep.bought = 0.4; sweep.stamina = 72; sweep.active = 1;
    call = "DRAW"; speed = defaultSpeedForCall("DRAW");
    aiPlan = chooseAiShot(m, rng); // real AI read of this house: FREEZE 64%
  } else if (name === "aim") {
    m.end = 3; m.score = { red: 2, yellow: 2 }; m.hammer = "yellow";
    m.endsGrid = [{ red: 2, yellow: 0, hammer: "yellow" }, { red: 0, yellow: 2, hammer: "red" }];
    m.thrown = { red: 3, yellow: 4 };
    poseStone("yellow", HOUSE.x - 3.9, 0.4);
    poseStone("yellow", HOUSE.x - 0.2, 0.1);
    poseStone("red", HOUSE.x + 1.8, 1.3);
    poseStone("red", HOUSE.x - 2.2, -2.0);
    aiPlan = chooseAiShot(m, rng);
    state = "posedAim"; call = "DRAW"; aimY = 2.4; handle = 1; speed = defaultSpeedForCall("DRAW");
    sweep = createSweepState();
  } else if (name === "sweep") {
    m.end = 6; m.score = { red: 5, yellow: 4 }; m.hammer = "yellow";
    m.endsGrid = [{ red: 2, yellow: 0, hammer: "yellow" }, { red: 0, yellow: 2, hammer: "red" },
      { red: 1, yellow: 0, hammer: "yellow" }, { red: 0, yellow: 1, hammer: "red" },
      { red: 2, yellow: 0, hammer: "yellow" }];
    m.thrown = { red: 6, yellow: 6 };
    poseStone("red", HOUSE.x - 0.2, 0.1);               // counter
    poseStone("red", HOUSE.x - 4.3, -0.85);             // guard covering it
    poseStone("yellow", HOUSE.x + 1.6, -1.2);
    poseStone("yellow", HOUSE.x - 1.6, -2.3);
    poseStone("red", HOUSE.x + 2.4, 0.8);
    const dying = poseStone("red", HOUSE.x - 3.1, 1.35, 1.9);
    dying.vx = 1.3; dying.vy = -0.3; dying.moving = true;
    dying.trail = [...ghostTrailTo(2.8, defaultSpeedForCall("DRAW"), dying.x), { x: dying.x, y: dying.y }];
    liveStone = dying; shotTeam = "red"; state = "posed";
    sweep = createSweepState(); sweep.bought = 0.4; sweep.stamina = 58; sweep.active = 1;
    call = "DRAW"; speed = defaultSpeedForCall("DRAW");
    aiPlan = chooseAiShot(m, rng);
  } else if (name === "measure") {
    // Final end, match result on the ice: 5–5 into end 8, Vargas has hammer,
    // the measure steals 2 — the complete match loop resolves in-frame.
    m.end = 8; m.score = { red: 7, yellow: 5 }; m.hammer = "yellow";
    m.endsGrid = [{ red: 2, yellow: 0, hammer: "yellow", steal: true }, { red: 0, yellow: 2, hammer: "yellow" },
      { red: 1, yellow: 0, hammer: "red" }, { red: 0, yellow: 1, hammer: "yellow" },
      { red: 0, yellow: 2, hammer: "red", steal: true }, { red: 1, yellow: 0, hammer: "red" },
      { red: 1, yellow: 0, hammer: "yellow", steal: true }, { red: 2, yellow: 0, hammer: "yellow", steal: true }];
    m.thrown = { red: 8, yellow: 8 };
    ladder = { beaten: [0, 1, 2], stars: { 0: true } }; // Vargas just beaten
    const stealStone = poseStone("red", HOUSE.x - 0.32, 0.22);
    stealStone.trail = [...ghostTrailTo(2.4, defaultSpeedForCall("DRAW"), stealStone.x), { x: stealStone.x, y: stealStone.y }];
    poseStone("yellow", HOUSE.x + 0.42, -0.3);
    poseStone("red", HOUSE.x + 1.35, 0.85);
    poseStone("yellow", HOUSE.x - 3.9, 0.5);
    poseStone("yellow", HOUSE.x + 2.4, -1.4);
    state = "posed";
    aiPlan = { header: "MATCH RESULT · FINAL 7–5", plan: "Vargas beaten — Halvorsen unlocked" };
    banner = { text: "STEAL 2 — YOU WIN 7–5",
      sub: "measure 15cm vs 20cm · VARGAS BEATEN → HALVORSEN UNLOCKED", bx: 172, by: 492, bw: 680 };
  }
  applyIce();
  speed = defaultSpeedForCall(call); // called weight honours tonight's sheet
  if (name === "cover" || name === "sweep") sweep.steer = -1; // brushing the left side, line nudged up
}
// ---- input ----
bindInput(hud, input, {
  onPointerDown() {
    ensureAudio();
    if (state === "menu") { startMatch(nextSkip(ladder)); return; }
    if (state === "matchEnd") { startMatch(Math.min(3, m.skipIndex + (m.winner === "red" ? 1 : 0))); }
  },
  onWheel(dir) { if (state === "aim") speed = clampSpeed(speed - dir * 0.08); },
  onKey(code) {
    ensureAudio();
    if (code === "KeyM") { muted = toggleMute(); return; }
    if (state === "menu" && (code === "Enter" || code === "Space")) { startMatch(nextSkip(ladder)); return; }
    if (state === "matchEnd" && code === "Enter") { startMatch(Math.min(3, m.skipIndex + (m.winner === "red" ? 1 : 0))); return; }
    if (["Digit1", "Digit2", "Digit3", "Digit4", "Digit5"].includes(code) && state === "aim") {
      call = CALLS[Number(code.slice(-1)) - 1]; speed = defaultSpeedForCall(call); sfx.call(); return;
    }
    if (code === "KeyQ" && state === "aim") handle = -1;
    if (code === "KeyE" && state === "aim") handle = 1;
    if (code === "KeyR" && replay) showReplay = !showReplay;
    if (code === "Space" && state === "aim") release("red", call, speed, aimY, handle);
  },
});
function clampSpeed(v) { return Math.min(7.6, Math.max(3.4, v)); }
// ---- update ----
let last = performance.now(), clock = 0;
function update(dt) {
  clock += dt;
  if (bannerTimer > 0) bannerTimer -= dt;
  if (state === "aim") {
    const w = toWorld(input.mouse.x, input.mouse.y);
    if (input.mouse.x > 300) aimY = Math.max(-3.4, Math.min(3.4, w.y));
    if (input.keys.has("ArrowUp") || input.keys.has("KeyW")) speed = clampSpeed(speed + dt * 1.1);
    if (input.keys.has("ArrowDown") || input.keys.has("KeyS")) speed = clampSpeed(speed - dt * 1.1);
    if (input.keys.has("ArrowLeft")) aimY = Math.min(3.4, aimY + dt * 1.6);
    if (input.keys.has("ArrowRight")) aimY = Math.max(-3.4, aimY - dt * 1.6);
  }
  if (state === "aiAim") {
    aiTimer -= dt;
    if (aiTimer <= 0) release("yellow", aiPlan.call, aiPlan.speed, aiPlan.aimY, aiPlan.handle);
  }
  if (state === "sliding" && liveStone) {
    const wantSweep = shotTeam === "red" && (input.pointerDown || input.keys.has("Space"));
    // A/D (or arrows) while sweeping steers the line: A brushes it up-sheet.
    const steer = (input.keys.has("KeyD") || input.keys.has("ArrowRight")) ? 1
      : (input.keys.has("KeyA") || input.keys.has("ArrowLeft")) ? -1 : 0;
    const aiSweep = shotTeam === "yellow" && speedOf(liveStone) < 2.4 && speedOf(liveStone) > 0.3 ? 0.8 : 0;
    const sweepAmt = shotTeam === "red"
      ? updateSweep(sweep, wantSweep, dt, speedOf(liveStone), steer)
      : (sweep.active = aiSweep, aiSweep);
    if (sweepAmt > 0.5 && Math.random() < dt * 6) sfx.sweep();
    if (Math.random() < dt * 3 && speedOf(liveStone) > 1) sfx.rumble(speedOf(liveStone));
    trailTimer -= dt;
    if (trailTimer <= 0) { liveStone.trail.push({ x: liveStone.x, y: liveStone.y }); trailTimer = 0.09; }
    stepWorld(m.stones, dt, liveStone, sweepAmt, (a, b, strength) => sfx.clack(strength), sweep.steer);
    if (!anyMoving(m.stones)) settleShot();
  }
}
// ---- draw ----
// Live rest projection: while a stone dies, the same integrator projects
// where it rests if let die vs if swept hard — the sweep decision, on ice.
function restZone(rest) {
  const d = Math.hypot(rest.x - HOUSE.x, rest.y - HOUSE.y);
  if (d <= HOUSE.button + 0.05) return "ON THE BUTTON";
  if (d <= HOUSE.r4) return "FOUR-FOOT";
  if (d <= HOUSE.r8) return "EIGHT-FOOT";
  if (d <= HOUSE.r12 + 0.42) return "TWELVE-FOOT";
  return rest.x < HOUSE.x ? "SHORT OF HOUSE" : "THROUGH THE HOUSE";
}
function drawProjection(ctx, t) {
  if (!liveStone || speedOf(liveStone) < 0.25) return null;
  const h = liveStone.handle || 1;
  const die = simulateGhost(liveStone.x, liveStone.y, liveStone.vx, liveStone.vy, h, 0, 0);
  const swept = simulateGhost(liveStone.x, liveStone.y, liveStone.vx, liveStone.vy, h, 1, sweep.steer || 0);
  for (const [proj, colour, width] of [[die, "rgba(255,255,255,0.92)", 3.5],
                                       [swept, "rgba(80,255,170,0.95)", 4.5]]) {
    ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -t * 26;
    ctx.beginPath();
    proj.path.forEach((p, i) => { const s = toScreen(p.x, p.y); i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); });
    ctx.stroke(); ctx.setLineDash([]);
  }
  return { die, swept };
}
function drawRestMarkers(ctx, proj, t) {
  if (!proj) return;
  const gain = Math.max(0, Math.hypot(proj.swept.rest.x - liveStone.x, proj.swept.rest.y - liveStone.y)
    - Math.hypot(proj.die.rest.x - liveStone.x, proj.die.rest.y - liveStone.y));
  const marks = [
    { rest: proj.die.rest, label: `LET DIE → ${restZone(proj.die.rest)}`, ring: "#ffffff", fill: "rgba(26,18,10,0.88)", dy: -44 },
    { rest: proj.swept.rest, label: `SWEEP → ${restZone(proj.swept.rest)} +${gain.toFixed(1)}m`, ring: "#50ffaa", fill: "rgba(6,42,26,0.92)", dy: 58 },
  ];
  ctx.font = "900 15px system-ui, sans-serif"; ctx.textAlign = "center";
  for (const mk of marks) {
    const p = toScreen(mk.rest.x, mk.rest.y);
    const pulse = 17 + Math.sin(t * 5) * 2.5;
    ctx.strokeStyle = mk.ring; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(p.x, p.y, pulse, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x - 7, p.y); ctx.lineTo(p.x + 7, p.y);
    ctx.moveTo(p.x, p.y - 7); ctx.lineTo(p.x, p.y + 7); ctx.stroke();
    const w = ctx.measureText(mk.label).width + 22;
    const lx = Math.max(w / 2 + 8, Math.min(1016 - w / 2, p.x));
    ctx.fillStyle = mk.fill;
    ctx.beginPath(); ctx.roundRect(lx - w / 2, p.y + mk.dy - 17, w, 27, 9); ctx.fill();
    ctx.strokeStyle = mk.ring; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = "#fff6e6"; ctx.fillText(mk.label, lx, p.y + mk.dy + 2);
  }
  ctx.textAlign = "left";
}
function draw() {
  const t = clock;
  // Broadcast camera: full sheet to deliver, house-end zoom as it dies.
  if (posed) setCamera(posed === "aim" ? "full" : "house", true);
  else if (state === "sliding" && liveStone) setCamera(liveStone.x > 13 ? "house" : "full");
  else if (state === "endBanner" || state === "matchEnd") setCamera("house");
  else setCamera("full");
  stepCamera();
  drawRink(sctx, t, currentIce().name);
  // Replay ghost of the last shot.
  if (showReplay && replay) {
    drawTrail(sctx, replay.trail, "rgba(140,220,255,0.8)");
    if (replay.rest) drawStone(sctx, { ...replay.rest, spin: 0 }, { ring: "rgba(140,220,255,0.9)" });
  }
  // Aim ghost: curl arc + rest spot from the same physics.
  if (state === "aim" || state === "posedAim") {
    const dy = aimY, dx = HOUSE.x - HACK_X, len = Math.hypot(dx, dy);
    const ghost = simulateGhost(HACK_X, 0, speed * dx / len, speed * dy / len, handle);
    sctx.strokeStyle = "rgba(53,224,255,0.95)"; sctx.lineWidth = 13; sctx.setLineDash([14, 9]);
    sctx.beginPath();
    ghost.path.forEach((p, i) => { const s = toScreen(p.x, p.y); i ? sctx.lineTo(s.x, s.y) : sctx.moveTo(s.x, s.y); });
    sctx.stroke(); sctx.setLineDash([]);
    const rest = toScreen(ghost.rest.x, ghost.rest.y);
    sctx.strokeStyle = "#fff"; sctx.lineWidth = 4;
    sctx.beginPath(); sctx.arc(rest.x, rest.y, 19, 0, 7); sctx.stroke();
    sctx.fillStyle = "rgba(26,18,10,0.85)"; sctx.beginPath(); sctx.roundRect(rest.x - 212, rest.y - 58, 236, 26, 8); sctx.fill();
    sctx.fillStyle = "#ffe9c4"; sctx.font = "900 14px system-ui, sans-serif";
    sctx.fillText("GHOST REST — CALLED WEIGHT", rest.x - 202, rest.y - 40);
    drawDeliverer(sctx, t, "red", 0.25);
    drawStone(sctx, { team: "red", x: HACK_X + 0.8, y: 0, spin: 0.4, handle }, { big: true });
  }
  if (state === "aiAim" && aiPlan) {
    drawDeliverer(sctx, t, "yellow", 0.25);
    drawStone(sctx, { team: "yellow", x: HACK_X + 0.8, y: 0, spin: 0.4, handle: 1 }, { big: true });
  }
  // Trails under stones, then stones sorted far-to-near.
  for (const s of m.stones) if (s.trail && s.trail.length > 1) drawTrail(sctx, s.trail);
  const proj = (state === "sliding" || posed === "cover" || posed === "sweep")
    ? drawProjection(sctx, t) : null;
  const lying = lyingCount(m);
  // Pulse-ring + number every counting stone, so LYING n is countable on ice.
  const counting = [];
  if (lying.team) {
    const inPlay = m.stones.filter((s) => distToButton(s) <= HOUSE.r12 + 0.42)
      .sort((a, b) => Math.hypot(a.x - HOUSE.x, a.y) - Math.hypot(b.x - HOUSE.x, b.y));
    for (const s of inPlay) { if (s.team !== lying.team) break; counting.push(s); }
  }
  const pulse = 0.65 + Math.sin(t * 4.2) * 0.3;
  for (const s of [...m.stones].sort((a, b) => a.y - b.y)) {
    drawStone(sctx, s, { ring: counting.includes(s) ? `rgba(255,236,170,${pulse})` : null });
  }
  counting.forEach((s, i) => {
    const p = toScreen(s.x, s.y);
    sctx.fillStyle = "#1a120a"; sctx.strokeStyle = "#ffecaa"; sctx.lineWidth = 2;
    sctx.beginPath(); sctx.arc(p.x + 19, p.y - 19, 11, 0, 7); sctx.fill(); sctx.stroke();
    sctx.fillStyle = "#ffecaa"; sctx.font = "900 14px system-ui, sans-serif";
    sctx.textAlign = "center"; sctx.fillText(String(i + 1), p.x + 19, p.y - 14);
    sctx.textAlign = "left";
  });
  drawSkip(sctx, t, "yellow", state !== "sliding");
  if (liveStone && (state === "sliding" || posed === "cover" || posed === "sweep")) {
    drawSweepers(sctx, liveStone, t, Math.max(0.35, sweep.active), shotTeam);
  }
  drawRestMarkers(sctx, proj, t);
  if (posed === "measure") {
    const a = toScreen(HOUSE.x, HOUSE.y), b = toScreen(HOUSE.x - 0.32, 0.22), c = toScreen(HOUSE.x + 0.42, -0.3);
    sctx.strokeStyle = "#fff"; sctx.lineWidth = 2.5; sctx.setLineDash([5, 4]);
    sctx.beginPath(); sctx.moveTo(a.x, a.y); sctx.lineTo(b.x, b.y); sctx.moveTo(a.x, a.y); sctx.lineTo(c.x, c.y); sctx.stroke();
    sctx.setLineDash([]);
    sctx.font = "900 22px system-ui, sans-serif";
    for (const [txt, lx, ly] of [["15cm", b.x - 96, b.y - 34], ["20cm", c.x + 34, c.y + 40]]) {
      sctx.fillStyle = "rgba(20,12,6,0.88)";
      sctx.beginPath(); sctx.roundRect(lx - 10, ly - 26, 84, 36, 9); sctx.fill();
      sctx.fillStyle = "#ffe9a8"; sctx.fillText(txt, lx, ly);
    }
  }
  if (shader.ok) shader.draw(t);
  drawHud(t, lying);
}
function physicsChips(extra) {
  const ph = physicsReadout(), ice = iceReadout();
  const chips = [`CURL ${ph.curlM.toFixed(1)}m LATE BEND`, `${ice.sheet.name} ICE · ${iceModifierLine().split("·").slice(1).join("·").trim()}`];
  if (extra) chips.push(extra);
  return chips;
}
function drawHud(t, lying) {
  hctx.clearRect(0, 0, VIEW.w, VIEW.h);
  drawBroadcastStrip(hctx, m);
  const prices = priceCalls(m, "red");
  if (state === "menu") {
    drawSubBand(hctx, m, null, "", null);
    drawBanner(hctx, "BURIED", "come around the guard · bury the second counter · bonspiel ladder vs 4 rival skips");
    hctx.fillStyle = "#fff6e6"; hctx.font = "700 16px system-ui, sans-serif"; hctx.textAlign = "center";
    SKIPS.forEach((s, i) => {
      const tag = ladder.beaten.includes(i) ? "✓ BEATEN" : isUnlocked(ladder, i) ? "◀ NEXT" : "LOCKED";
      hctx.fillText(`${i + 1}. ${s.name} — ${s.club} · ${s.nerve} · ${tag}`, 512, 386 + i * 26);
    });
    hctx.font = "900 19px system-ui, sans-serif"; hctx.fillStyle = "#aef0c0";
    hctx.fillText("CLICK or ENTER to throw first stone", 512, 512);
    hctx.textAlign = "left";
    drawFooter(hctx, "1–5 call · mouse aim · W/S weight · Q/E handle · SPACE release · hold to sweep, A/D steer · R replay · M mute");
    return;
  }
  const liveChip = liveStone
    ? `STONE ${speedOf(liveStone).toFixed(1)} m/s · ${Math.round(distToButton(liveStone) * 38)}cm TO BUTTON` : null;
  if (posed === "cover") {
    drawSubBand(hctx, m, { team: "red", count: 2 }, "", aiPlan);
    drawSweepReadout(hctx, sweep);
    drawPhysicsChips(hctx, physicsChips(liveChip));
    drawPricedOptions(hctx, ["DRAW: SCORE 3 IF IT DIES IN THE FOUR-FOOT", "HIT: BLANK + HAMMER LOST IF IT ROLLS OUT"]);
    drawCallBar(hctx, m, call, prices);
    drawWeightGauge(hctx, speed, bandForSpeed(speed), "ghost→four-foot");
  } else if (posed === "aim") {
    drawSubBand(hctx, m, lying, "", aiPlan);
    drawPhysicsChips(hctx, physicsChips("GHOST = SAME PHYSICS"));
    drawPricedOptions(hctx, [callHeadline(m, "red", call), `risk: ${prices[call].risk}`]);
    drawCallBar(hctx, m, call, prices);
    drawWeightGauge(hctx, speed, bandForSpeed(speed), "ghost = rest");
  } else if (posed === "sweep") {
    drawSubBand(hctx, m, lying, "", aiPlan);
    drawSweepReadout(hctx, sweep);
    drawPhysicsChips(hctx, physicsChips(liveChip));
    drawPricedOptions(hctx, ["SWEEP +0.4m: LYING 2 BEHIND THE GUARD", "LET IT DIE: THEY FREEZE, STEAL LIVE"]);
    drawCallBar(hctx, m, call, prices);
    drawWeightGauge(hctx, speed, bandForSpeed(speed), "at eight-foot");
  } else if (posed === "measure") {
    drawSubBand(hctx, m, { team: "red", count: 2 }, "", aiPlan);
    drawPhysicsChips(hctx, physicsChips("MEASURE 15cm vs 20cm"));
  } else {
    const sub = lying.team ? `closest ${Math.round(distToButton(lying.closest) * 38)}cm` : "";
    drawSubBand(hctx, m, lying, sub, aiPlan);
    drawPhysicsChips(hctx, physicsChips(liveChip));
    if (state === "aim") {
      drawPricedOptions(hctx, [callHeadline(m, "red", call), `risk: ${prices[call].risk}`]);
      const dy = aimY, dx = HOUSE.x - HACK_X, len = Math.hypot(dx, dy);
      const ghost = simulateGhost(HACK_X, 0, speed * dx / len, speed * dy / len, handle);
      const cm = Math.round(Math.hypot(ghost.rest.x - HOUSE.x, ghost.rest.y) * 38);
      drawCallBar(hctx, m, call, prices);
      drawWeightGauge(hctx, speed, bandForSpeed(speed), `ghost ${cm}cm out`);
    }
    if (state === "sliding" && liveStone) {
      const cm = Math.round(distToButton(liveStone) * 38);
      drawPricedOptions(hctx, [`${cm}cm TO THE BUTTON AND DYING`, sweepReadout(sweep).toUpperCase() + " — HOLD TO SWEEP"]);
      if (sweep.active > 0.25) drawSweepReadout(hctx, sweep);
      drawCallBar(hctx, m, call, prices);
      drawWeightGauge(hctx, speed, bandForSpeed(speed), "hold to sweep");
    }
    if (state === "aiAim" && aiPlan) {
      drawPricedOptions(hctx, [`${m.skip.name} CALLS ${aiPlan.call} · ${aiPlan.confidence}%`, aiPlan.plan]);
    }
  }
  if (banner && (posed || bannerTimer > 0 || state === "matchEnd")) drawBanner(hctx, banner.text, banner.sub, banner.bx, banner.by, banner.bw);
  if (m.message && !posed) {
    hctx.fillStyle = "#ffb59d"; hctx.font = "800 14px system-ui, sans-serif";
    hctx.fillText(m.message, 22, 488);
  }
  drawFooter(hctx, posed
    ? `${ladderLine(m, ladder)} · free-guard enforced · blank keeps hammer`
    : "1–5 call · mouse aim · W/S weight · Q/E handle · SPACE release, hold to sweep, A/D steer · R replay · M mute");
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!posed) update(dt); else clock += dt;
  draw();
  requestAnimationFrame(frame);
}
if (shot) poseShot(shot);
requestAnimationFrame(frame);
