/** Um único requestAnimationFrame para todo o site. */
type Tick = (time: number, dt: number) => void;
const subs = new Set<Tick>();
let last = 0;
let running = false;

function loop(time: number) {
  const dt = last ? Math.min(64, time - last) : 16;
  last = time;
  subs.forEach((fn) => fn(time, dt));
  if (subs.size) requestAnimationFrame(loop);
  else { running = false; last = 0; }
}

export function onTick(fn: Tick): () => void {
  subs.add(fn);
  if (!running) { running = true; requestAnimationFrame(loop); }
  return () => subs.delete(fn);
}
