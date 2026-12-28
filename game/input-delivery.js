// Keyboard + mouse delivery input: aim, weight, handle, release, sweep.
export function bindInput(el, state, hooks) {
  const pos = (e) => {
    const r = el.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (el.width / r.width), y: (e.clientY - r.top) * (el.height / r.height) };
  };
  el.addEventListener("pointermove", (e) => { state.mouse = pos(e); });
  el.addEventListener("pointerdown", (e) => { state.mouse = pos(e); state.pointerDown = true; hooks.onPointerDown?.(); });
  window.addEventListener("pointerup", () => { state.pointerDown = false; });
  window.addEventListener("keydown", (e) => {
    if (e.repeat) { state.keys.add(e.code); return; }
    state.keys.add(e.code);
    hooks.onKey?.(e.code, e);
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
  });
  window.addEventListener("keyup", (e) => state.keys.delete(e.code));
  el.addEventListener("wheel", (e) => { hooks.onWheel?.(Math.sign(e.deltaY)); e.preventDefault(); }, { passive: false });
}
export function createInputState() {
  return { mouse: { x: 512, y: 320 }, pointerDown: false, keys: new Set() };
}
