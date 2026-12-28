// BURIED — Lying Two Behind the Guard. Come around the guard and bury the
// second counter where it cannot be hit, or take the hit and risk blanking
// your hammer. 8 ends, 16 stones, 5 shot calls, 4 rival skips, measure, replay.
import { HOUSE, HACK_X, HOG_X, CALLS, SKIPS, createMatch, nextTurn, lyingCount,
  priceCalls, callHeadline, distToButton, isGuard, stonesLeft } from "./match-state.js";
import { makeStone, stepWorld, anyMoving, speedOf, simulateGhost, outOfPlay } from "./physics-curl.js";
import { defaultSpeedForCall, bandForSpeed } from "./weight-call.js";
import { createSweepState, updateSweep, sweepReadout } from "./sweeping.js";
import { chooseAiShot } from "./ai-skip.js";
import { scoreEnd, measureCall, endHeadline } from "./end-scoring.js";
import { drawRink, drawStone, drawTrail, toScreen, toWorld, VIEW } from "./render-ice.js";
import { drawSweepers, drawDeliverer, drawSkip } from "./render-sweepers.js";
import { drawEndsGrid, drawTitle, drawLying, drawPricedOptions, drawCallBar,
  drawWeightGauge, drawStonesLeft, drawBanner, drawFooter } from "./hud-scoreboard.js";
import { bindInput, createInputState } from "./input-delivery.js";
import { createShaderPost } from "./shader-post.js";
import { sfx, toggleMute, ensureAudio } from "./audio-rink.js";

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
let call = "DRAW", aimY = 0.9, handle = 1, speed = defaultSpeedForCall("DRAW");
let liveStone = null, sweep = createSweepState(), aiPlan = null, aiTimer = 0;
let banner = null, bannerTimer = 0, replay = null, showReplay = false;
let preShotSnapshot = null, shotTeam = "red", trailTimer = 0, posed = null;
const input = createInputState();
let muted = false;

function announce(text) { statusEl.textContent = text; }
function startMatch(skipIndex) {
  m = createMatch(skipIndex);
  state = "aim"; call = "DRAW"; speed = defaultSpeedForCall(call); aimY = 0.9; handle = 1;
  banner = null; replay = null;
  announce(`End 1. ${m.skip.name} has hammer. You throw first.`);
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
      banner = { text: m.winner === "red" ? "YOU WIN THE CLUB NIGHT" : `${m.skip.name} TAKES IT`,
        sub: `final ${m.score.red}–${m.score.yellow} · press ENTER for the next skip` };
    } else {
      if (m.end >= m.endsTotal) { m.extraEnd = true; m.endsTotal = m.end + 1; }
      m.end++; m.stones = []; m.thrown = { red: 0, yellow: 0 }; banner = null;
      maybeAiTurn();
    }
  }, 3300);
}
// ---- posed screenshot states (real game states, frozen mid-action) ----
function poseStone(team, x, y, spin = 0.6) {
  const s = makeStone(team, x, y); s.spin = spin; m.stones.push(s); return s;
}
function poseShot(name) {
  posed = name;
  m = createMatch(2); // Ines Vargas
  if (name === "cover") {
    m.end = 7; m.score = { red: 5, yellow: 5 }; m.hammer = "red";
    m.endsGrid = [{ red: 2, yellow: 0, hammer: "yellow" }, { red: 0, yellow: 2, hammer: "red" },
      { red: 1, yellow: 0, hammer: "yellow" }, { red: 0, yellow: 1, hammer: "red" },
      { red: 2, yellow: 0, hammer: "yellow" }, { red: 0, yellow: 2, hammer: "red" }];
    m.thrown = { red: 7, yellow: 8 };
    poseStone("red", HOUSE.x - 4.35, -0.75);            // the guard
    poseStone("red", HOUSE.x - 0.25, 0.18);             // counter buried behind it
    poseStone("yellow", HOUSE.x + 1.55, -1.25);
    poseStone("yellow", HOUSE.x + 2.3, 0.95);
    poseStone("yellow", HOUSE.x - 1.7, -2.15);
    poseStone("red", HOUSE.x + 2.75, -0.4);
    const dying = poseStone("red", HOUSE.x - 3.35, 1.85, 1.9);
    dying.vx = 1.15; dying.vy = -0.32; dying.moving = true;
    dying.trail = [];
    for (let i = 0; i <= 14; i++) {
      const f = i / 14;
      dying.trail.push({ x: 12.5 + f * (dying.x - 12.5), y: 3.35 - f * 1.5 + Math.sin(f * 2.6) * 0.25 });
    }
    liveStone = dying; shotTeam = "red"; state = "posed";
    sweep = createSweepState(); sweep.bought = 0.4; sweep.stamina = 72; sweep.active = 1;
    call = "DRAW"; speed = defaultSpeedForCall("DRAW");
  } else if (name === "hit") {
    m.end = 5; m.score = { red: 4, yellow: 3 }; m.hammer = "yellow";
    m.endsGrid = [{ red: 2, yellow: 0, hammer: "yellow" }, { red: 0, yellow: 2, hammer: "red" },
      { red: 1, yellow: 0, hammer: "yellow" }, { red: 1, yellow: 1, hammer: "yellow" }];
    m.thrown = { red: 6, yellow: 6 };
    poseStone("yellow", HOUSE.x - 0.3, 0.25);
    poseStone("yellow", HOUSE.x + 0.9, -0.9);
    const struck = poseStone("yellow", HOUSE.x + 1.9, 1.5, 2.6); struck.vx = 2.2; struck.vy = 1.1;
    const shooter = poseStone("red", HOUSE.x - 1.15, 0.55, 0.2); shooter.vx = 1.4; shooter.vy = -0.7;
    poseStone("red", HOUSE.x - 3.8, -0.5);
    poseStone("red", HOUSE.x + 2.5, -1.8);
    shooter.trail = [];
    for (let i = 0; i <= 12; i++) { const f = i / 12; shooter.trail.push({ x: 14 + f * 8.85, y: 1.9 - f * 1.35 }); }
    liveStone = shooter; shotTeam = "red"; state = "posed";
    banner = { text: "HIT + ROLL", sub: "take-out played — shooter rolls to the wing, lying 1", bx: 430, by: 438, bw: 540 };
    call = "HIT"; speed = defaultSpeedForCall("HIT");
  } else if (name === "aim") {
    m.end = 3; m.score = { red: 2, yellow: 2 }; m.hammer = "yellow";
    m.endsGrid = [{ red: 2, yellow: 0, hammer: "yellow" }, { red: 0, yellow: 2, hammer: "red" }];
    m.thrown = { red: 3, yellow: 4 };
    poseStone("yellow", HOUSE.x - 3.9, 0.4);
    poseStone("yellow", HOUSE.x - 0.2, 0.1);
    poseStone("red", HOUSE.x + 1.8, 1.3);
    poseStone("red", HOUSE.x - 2.2, -2.0);
    aiPlan = { call: "FREEZE", plan: "read: buried behind their guard — freeze onto it, steal the count", confidence: 64 };
    state = "posedAim"; call = "DRAW"; aimY = 1.15; handle = 1; speed = defaultSpeedForCall("DRAW");
  } else if (name === "measure") {
    m.end = 7; m.score = { red: 7, yellow: 5 }; m.hammer = "yellow";
    m.endsGrid = [{ red: 2, yellow: 0, hammer: "yellow" }, { red: 0, yellow: 2, hammer: "red" },
      { red: 1, yellow: 0, hammer: "yellow" }, { red: 0, yellow: 1, hammer: "red" },
      { red: 2, yellow: 0, hammer: "yellow" }, { red: 0, yellow: 2, hammer: "red" },
      { red: 2, yellow: 0, hammer: "yellow", steal: true }];
    m.thrown = { red: 8, yellow: 8 };
    poseStone("red", HOUSE.x - 0.32, 0.22);
    poseStone("yellow", HOUSE.x + 0.42, -0.3);
    poseStone("red", HOUSE.x + 1.35, 0.85);
    poseStone("yellow", HOUSE.x - 3.9, 0.5);
    poseStone("yellow", HOUSE.x + 2.4, -1.4);
    state = "posed";
    banner = { text: "STEAL 2", sub: "measure: 15cm vs 20cm to the button — 5cm decides · 7–5", bx: 430, by: 438, bw: 540 };
  }
}
// ---- input ----
bindInput(hud, input, {
  onPointerDown() {
    ensureAudio();
    if (state === "menu") { startMatch(0); return; }
    if (state === "matchEnd") { startMatch(Math.min(3, m.skipIndex + (m.winner === "red" ? 1 : 0))); }
  },
  onWheel(dir) { if (state === "aim") speed = clampSpeed(speed - dir * 0.08); },
  onKey(code) {
    ensureAudio();
    if (code === "KeyM") { muted = toggleMute(); return; }
    if (state === "menu" && (code === "Enter" || code === "Space")) { startMatch(0); return; }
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
    const aiSweep = shotTeam === "yellow" && speedOf(liveStone) < 2.4 && speedOf(liveStone) > 0.3 ? 0.8 : 0;
    const sweepAmt = shotTeam === "red"
      ? updateSweep(sweep, wantSweep, dt, speedOf(liveStone))
      : (sweep.active = aiSweep, aiSweep);
    if (sweepAmt > 0.5 && Math.random() < dt * 6) sfx.sweep();
    if (Math.random() < dt * 3 && speedOf(liveStone) > 1) sfx.rumble(speedOf(liveStone));
    trailTimer -= dt;
    if (trailTimer <= 0) { liveStone.trail.push({ x: liveStone.x, y: liveStone.y }); trailTimer = 0.09; }
    stepWorld(m.stones, dt, liveStone, sweepAmt, (a, b, strength) => sfx.clack(strength));
    if (!anyMoving(m.stones)) settleShot();
  }
}
// ---- draw ----
function draw() {
  const t = clock;
  drawRink(sctx, t);
  // Replay ghost of the last shot.
  if (showReplay && replay) {
    drawTrail(sctx, replay.trail, "rgba(140,220,255,0.8)");
    if (replay.rest) drawStone(sctx, { ...replay.rest, spin: 0 }, { ring: "rgba(140,220,255,0.9)" });
  }
  // Aim ghost: curl arc + rest spot from the same physics.
  if (state === "aim" || state === "posedAim") {
    const dy = aimY, dx = HOUSE.x - HACK_X, len = Math.hypot(dx, dy);
    const ghost = simulateGhost(HACK_X, 0, speed * dx / len, speed * dy / len, handle);
    sctx.strokeStyle = "rgba(255,255,255,0.85)"; sctx.lineWidth = 3; sctx.setLineDash([9, 8]);
    sctx.beginPath();
    ghost.path.forEach((p, i) => { const s = toScreen(p.x, p.y); i ? sctx.lineTo(s.x, s.y) : sctx.moveTo(s.x, s.y); });
    sctx.stroke(); sctx.setLineDash([]);
    const rest = toScreen(ghost.rest.x, ghost.rest.y);
    sctx.strokeStyle = "#fff"; sctx.lineWidth = 3;
    sctx.beginPath(); sctx.arc(rest.x, rest.y, 15, 0, 7); sctx.stroke();
    sctx.fillStyle = "rgba(26,18,10,0.85)"; sctx.beginPath(); sctx.roundRect(rest.x - 96, rest.y - 44, 192, 22, 7); sctx.fill();
    sctx.fillStyle = "#ffe9c4"; sctx.font = "800 12px system-ui, sans-serif";
    sctx.fillText("ghost rest — called weight", rest.x - 86, rest.y - 29);
    drawDeliverer(sctx, t, "red", 0.25);
    drawStone(sctx, { team: "red", x: HACK_X + 0.8, y: 0, spin: 0.4, handle }, { big: true });
  }
  if (state === "aiAim" && aiPlan) {
    drawDeliverer(sctx, t, "yellow", 0.25);
    drawStone(sctx, { team: "yellow", x: HACK_X + 0.8, y: 0, spin: 0.4, handle: 1 }, { big: true });
  }
  // Trails under stones, then stones sorted far-to-near.
  for (const s of m.stones) if (s.trail && s.trail.length > 1) drawTrail(sctx, s.trail);
  const lying = lyingCount(m);
  for (const s of [...m.stones].sort((a, b) => a.y - b.y)) {
    drawStone(sctx, s, { ring: lying.closest === s ? "rgba(255,236,170,0.95)" : null });
  }
  drawSkip(sctx, t, "yellow", state !== "sliding");
  if (liveStone && (state === "sliding" || posed === "cover")) {
    drawSweepers(sctx, liveStone, t, Math.max(0.35, sweep.active), shotTeam);
  }
  if (posed === "hit") {
    const c = toScreen(HOUSE.x - 0.7, 0.45);
    sctx.strokeStyle = "#ffe9a8"; sctx.lineWidth = 4; sctx.lineCap = "round";
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2 + 0.4, r1 = 20, r2 = 38 + (i % 3) * 9;
      sctx.beginPath(); sctx.moveTo(c.x + Math.cos(a) * r1, c.y + Math.sin(a) * r1);
      sctx.lineTo(c.x + Math.cos(a) * r2, c.y + Math.sin(a) * r2); sctx.stroke();
    }
    sctx.fillStyle = "#fff3da"; sctx.font = "900 17px system-ui, sans-serif";
    sctx.fillText("CLACK!", c.x - 30, c.y - 48);
  }
  if (posed === "measure") {
    const a = toScreen(HOUSE.x, HOUSE.y), b = toScreen(HOUSE.x - 0.32, 0.22), c = toScreen(HOUSE.x + 0.42, -0.3);
    sctx.strokeStyle = "#fff"; sctx.lineWidth = 2.5; sctx.setLineDash([5, 4]);
    sctx.beginPath(); sctx.moveTo(a.x, a.y); sctx.lineTo(b.x, b.y); sctx.moveTo(a.x, a.y); sctx.lineTo(c.x, c.y); sctx.stroke();
    sctx.setLineDash([]);
    sctx.fillStyle = "#fff"; sctx.font = "900 15px system-ui, sans-serif";
    sctx.fillText("15cm", b.x - 44, b.y - 14); sctx.fillText("20cm", c.x + 16, c.y + 22);
  }
  if (shader.ok) shader.draw(t);
  drawHud(t, lying);
}
function drawHud(t, lying) {
  hctx.clearRect(0, 0, VIEW.w, VIEW.h);
  drawTitle(hctx);
  drawEndsGrid(hctx, m);
  drawStonesLeft(hctx, m);
  if (state === "menu") {
    drawBanner(hctx, "BURIED", "come around the guard · bury the second counter · 8 ends vs 4 rival skips");
    hctx.fillStyle = "#fff6e6"; hctx.font = "700 16px system-ui, sans-serif"; hctx.textAlign = "center";
    SKIPS.forEach((s, i) => hctx.fillText(`${i + 1}. ${s.name} — ${s.club} · ${s.nerve}`, 512, 386 + i * 26));
    hctx.font = "900 19px system-ui, sans-serif"; hctx.fillStyle = "#aef0c0";
    hctx.fillText("CLICK or ENTER to throw first stone", 512, 512);
    hctx.textAlign = "left";
    drawFooter(hctx, "1–5 call · mouse aim · W/S weight · Q/E handle · SPACE release · hold SPACE/mouse to sweep · R replay · M mute");
    return;
  }
  const prices = priceCalls(m, "red");
  if (posed === "cover") {
    drawLying(hctx, { team: "red", count: 2 }, "counter buried behind the guard");
    drawPricedOptions(hctx, ["DRAW: SCORE 2 IF IT DIES IN THE FOUR-FOOT", "HIT: BLANK + HAMMER LOST IF IT ROLLS OUT"]);
    drawWeightGauge(hctx, speed, bandForSpeed(speed), "ghost rest = four-foot · sweep +0.4m bought");
  } else if (posed === "hit") {
    drawLying(hctx, lying, "shooter rolling to the wing");
    drawPricedOptions(hctx, ["HIT + ROLL: REMOVE THE COUNTER", "MISS: LEAVE IT OPEN, THEY LIE 2"]);
    drawWeightGauge(hctx, speed, bandForSpeed(speed), "hit weight · through the house");
  } else if (posed === "aim") {
    drawLying(hctx, lying, "their counter buried — come around");
    drawPricedOptions(hctx, ["DRAW: STEAL 2 IF IT DIES IN THE FOUR-FOOT", "HIT: BLANK + HAMMER LOST IF IT ROLLS OUT"]);
    drawWeightGauge(hctx, speed, bandForSpeed(speed), "called TEE weight · ghost = rest spot");
    // AI skip plan, in-world beside the house.
    hctx.fillStyle = "rgba(26,18,10,0.85)";
    hctx.beginPath(); hctx.roundRect(548, 452, 452, 54, 10); hctx.fill();
    hctx.strokeStyle = "rgba(255,205,140,0.55)"; hctx.stroke();
    hctx.fillStyle = "#ffd94d"; hctx.font = "900 14px system-ui, sans-serif";
    hctx.fillText(`${m.skip.name} · ${aiPlan.call} · ${aiPlan.confidence}%`, 564, 474);
    hctx.fillStyle = "#fff6e6"; hctx.font = "600 13px system-ui, sans-serif";
    hctx.fillText(aiPlan.plan, 564, 494);
  } else if (posed === "measure") {
    drawLying(hctx, { team: "red", count: 2 }, "measure decides the steal");
    drawPricedOptions(hctx, ["STEAL 2 — HAMMER WAS THEIRS", "5cm TO THE BUTTON DECIDES IT"]);
  } else {
    if (lying.team) {
      const cm = Math.round(distToButton(lying.closest) * 38);
      drawLying(hctx, lying, `closest ${cm}cm to the button`);
    }
    if (state === "aim") {
      drawPricedOptions(hctx, [callHeadline(m, "red", call), `risk: ${prices[call].risk}`]);
      const dy = aimY, dx = HOUSE.x - HACK_X, len = Math.hypot(dx, dy);
      const ghost = simulateGhost(HACK_X, 0, speed * dx / len, speed * dy / len, handle);
      const cm = Math.round(Math.hypot(ghost.rest.x - HOUSE.x, ghost.rest.y) * 38);
      drawWeightGauge(hctx, speed, bandForSpeed(speed), `ghost rest ${cm}cm from button · handle ${handle > 0 ? "in-turn" : "out-turn"}`);
      drawCallBar(hctx, m, call, prices);
    }
    if (state === "sliding" && liveStone) {
      const cm = Math.round(distToButton(liveStone) * 38);
      drawPricedOptions(hctx, [`${cm}cm TO THE BUTTON AND DYING`, sweepReadout(sweep).toUpperCase() + " — HOLD TO SWEEP"]);
    }
    if (state === "aiAim" && aiPlan) {
      drawPricedOptions(hctx, [`${m.skip.name} CALLS ${aiPlan.call} · ${aiPlan.confidence}%`, aiPlan.plan]);
    }
  }
  if (banner && (posed || bannerTimer > 0 || state === "matchEnd")) drawBanner(hctx, banner.text, banner.sub, banner.bx, banner.by, banner.bw);
  if (m.message && !posed) {
    hctx.fillStyle = "#ffb59d"; hctx.font = "800 14px system-ui, sans-serif";
    hctx.fillText(m.message, 22, 534);
  }
  drawFooter(hctx, posed
    ? "free-guard zone: no guard removed before stone five · hog line enforced · blank keeps hammer · steal / force / blank priced live"
    : "1–5 DRAW/GUARD/FREEZE/HIT/PEEL · mouse aim · W/S weight · Q/E handle · SPACE release, hold to sweep · R replay ghost · M mute");
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!posed) update(dt); else clock += dt;
  draw();
  requestAnimationFrame(frame);
}
if (shot) poseShot(shot);
requestAnimationFrame(frame);
