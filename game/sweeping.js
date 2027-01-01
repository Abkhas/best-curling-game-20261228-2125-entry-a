// Sweeping: two brushes warm the pebble — friction drops, line straightens,
// stamina is spent as metres you can still buy (SWEEP +0.4m readout).
export function createSweepState() { return { stamina: 100, bought: 0, active: 0, strokes: 0, steer: 0 }; }
export function updateSweep(state, wantSweep, dt, stoneSpeed, steer = 0) {
  const can = wantSweep && state.stamina > 0 && stoneSpeed > 0.12;
  state.steer = can ? steer : 0;
  state.active += ((can ? 1 : 0) - state.active) * Math.min(1, dt * 9);
  if (can) {
    state.stamina = Math.max(0, state.stamina - dt * 26);
    // Metres bought: friction saved integrated over the dying slide.
    state.bought += dt * stoneSpeed * 0.16;
    state.strokes += dt * 7;
  }
  return state.active;
}
export function sweepReadout(state) {
  return `SWEEP +${state.bought.toFixed(1)}m · brush ${Math.round(state.stamina)}% · steer A/D`;
}

// Brush economy: stamina as a 5-unit budget the player can count.
export const BRUSH_BUDGET = 5;
export function brushBudget(state) {
  const left = Math.max(0, Math.min(BRUSH_BUDGET, Math.ceil(state.stamina / (100 / BRUSH_BUDGET))));
  return { used: BRUSH_BUDGET - left, left };
}
