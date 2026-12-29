// Acting characters: two BIG sweepers leaning into the brush beside the
// dying stone, the deliverer sliding from the hack, the skip calling line.
import { toScreen } from "./render-ice.js";
function figure(ctx, x, y, h, kit, lean, armA, legSpread, skin = "#e8b48c") {
  ctx.save(); ctx.translate(x, y); ctx.rotate(lean);
  ctx.lineCap = "round";
  // Legs (slider shoe + gripper), torso, head with cap.
  ctx.strokeStyle = "#26313d"; ctx.lineWidth = h * 0.11;
  ctx.beginPath(); ctx.moveTo(0, -h * 0.46); ctx.lineTo(-legSpread, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -h * 0.46); ctx.lineTo(legSpread * 0.8, -h * 0.04); ctx.stroke();
  ctx.strokeStyle = kit; ctx.lineWidth = h * 0.17;
  ctx.beginPath(); ctx.moveTo(0, -h * 0.44); ctx.lineTo(h * 0.1, -h * 0.78); ctx.stroke();
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(h * 0.14, -h * 0.88, h * 0.11, 0, 7); ctx.fill();
  ctx.fillStyle = kit; ctx.beginPath(); ctx.arc(h * 0.14, -h * 0.93, h * 0.115, Math.PI, 0); ctx.fill();
  ctx.fillRect(h * 0.14, -h * 0.95, h * 0.2, h * 0.045);
  // Arms reaching to the brush handle.
  ctx.strokeStyle = kit; ctx.lineWidth = h * 0.085;
  const hx = Math.cos(armA) * h * 0.52, hy = -h * 0.72 + Math.sin(armA) * h * 0.52;
  ctx.beginPath(); ctx.moveTo(h * 0.1, -h * 0.74); ctx.lineTo(hx, hy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(h * 0.08, -h * 0.7); ctx.lineTo(hx * 0.82, hy + h * 0.1); ctx.stroke();
  ctx.restore();
  return { handX: x + Math.cos(armA + lean) * h * 0.52, handY: y - h * 0.72 + Math.sin(armA + lean) * h * 0.52 };
}
export function drawSweepers(ctx, stone, t, intensity = 1, team = "red") {
  const p = toScreen(stone.x, stone.y);
  const kit = team === "red" ? "#c22e20" : "#d9a416";
  const stroke = Math.sin(t * 13) * 10 * intensity;
  // Both sweepers trail behind-left of the stone so the counter stays visible.
  for (const side of [-1, 1]) {
    const fx = p.x - 118 + side * 44 + stroke * side * 0.4, fy = p.y + 92 + (side > 0 ? 46 : 0);
    // Brush: shaft from hands to a head scrubbing the ice ahead of the stone.
    const headX = p.x + 24 + stroke, headY = p.y + side * 10;
    ctx.strokeStyle = "#5a3a1c"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(fx + (side < 0 ? 22 : -6), fy - 66); ctx.lineTo(headX, headY); ctx.stroke();
    ctx.fillStyle = "#e8dcc0"; ctx.save(); ctx.translate(headX, headY); ctx.rotate(0.5);
    ctx.fillRect(-13, -4, 26, 8); ctx.restore();
    // Ice spray kicked up by the brush head.
    for (let i = 0; i < 14; i++) {
      const ph = (t * 3.1 + i * 0.37 + (side > 0 ? 0.5 : 0)) % 1;
      ctx.fillStyle = `rgba(255,255,255,${0.75 * (1 - ph)})`;
      ctx.beginPath();
      ctx.arc(headX - 6 - ph * 34, headY + 4 - Math.sin(ph * 3.14) * 16 + (i % 3) * 4, 2.2 - ph, 0, 7);
      ctx.fill();
    }
    figure(ctx, fx, fy, 104, kit, 0.34 * side * 0.4 + 0.22, 0.95, 15);
    // Breath fog in the cold hall air.
    const bp = (t * 0.55 + (side > 0 ? 0.45 : 0)) % 1;
    ctx.fillStyle = `rgba(245,250,250,${0.34 * (1 - bp)})`;
    ctx.beginPath();
    ctx.ellipse(fx + 22 + bp * 20, fy - 92 - bp * 8, 7 + bp * 13, 4.5 + bp * 7, -0.2, 0, 7);
    ctx.fill();
  }
}
export function drawDeliverer(ctx, t, team = "red", slide = 0) {
  const p = toScreen(2 + slide * 3.2, 0);
  const kit = team === "red" ? "#c22e20" : "#d9a416";
  // Low lunge: trailing leg stretched back, stone hand forward.
  ctx.save(); ctx.translate(p.x - 52, p.y + 44); ctx.lineCap = "round";
  ctx.strokeStyle = "#26313d"; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(-46, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(20, -8); ctx.lineTo(20, 2); ctx.stroke();
  ctx.strokeStyle = kit; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(26, -48); ctx.stroke();
  ctx.fillStyle = "#e8b48c"; ctx.beginPath(); ctx.arc(34, -56, 10, 0, 7); ctx.fill();
  ctx.fillStyle = kit; ctx.beginPath(); ctx.arc(34, -60, 10.5, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = kit; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(24, -46); ctx.lineTo(48, -22 + Math.sin(t * 2) * 1.5); ctx.stroke();
  ctx.restore();
}
export function drawSkip(ctx, t, team = "yellow", pointing = true) {
  const p = toScreen(27.85, -2.75); // fully in frame, clear of the house
  const kit = team === "red" ? "#c22e20" : "#d9a416";
  figure(ctx, p.x, p.y + 40, 92, kit, -0.06, pointing ? 2.6 : 1.2, 13);
  // Broom held upright as the target.
  ctx.strokeStyle = "#5a3a1c"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(p.x - 30, p.y + 38); ctx.lineTo(p.x - 30, p.y - 34); ctx.stroke();
  ctx.fillStyle = "#e8dcc0"; ctx.fillRect(p.x - 42, p.y - 42, 24, 9);
}
