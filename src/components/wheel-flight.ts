// Desktop wheel events have no reliable gesture-end event. Keep one target
// for the entire burst, including its momentum tail. The scene advances it
// once per animation frame, independently of the input device's sample rate.
export function createWheelFlight(panels: { top: number }[], request: () => void) {
  const html = document.documentElement;
  let height = 0, bottom = 0;
  let running = false, settling = false;
  let lastInput = -Infinity, lastFrame = 0, peak = 0;
  let step = 0;
  let position = 0, target = 0, velocity = 0, direction = 0, limit = 0;

  function cancel() {
    if (!running) return;
    running = false;
    velocity = 0;
    html.removeAttribute("data-wheel-flight");
  }

  function resize(viewport: number, maxScroll: number) {
    cancel();
    height = viewport;
    bottom = maxScroll;
  }

  // The interval between the top and bottom of an oversized chapter is a
  // reading area. Only its final screen leads into the next transition.
  function boundary(y: number, sign: number) {
    if (sign > 0) return panels.find(p => p.top > y + 1)?.top ?? bottom;
    for (let i = panels.length-1; i > 0; i--) {
      const edge = Math.max(panels[i-1].top, panels[i].top-height);
      if (edge < y-1) return edge;
    }
    return 0;
  }

  function landing(y: number) {
    for (let i = 1; i < panels.length; i++) {
      const end = panels[i].top;
      const start = Math.max(panels[i-1].top, end-height);
      if (y <= start || y >= end) continue;
      const threshold = Math.min(64, (end-start)*.1);
      if (direction > 0) return y-start >= threshold ? end : start;
      return end-y >= threshold ? start : end;
    }
    return y;
  }

  function wheel(event: WheelEvent) {
    if (!event.cancelable || event.defaultPrevented || event.ctrlKey || event.metaKey ||
        event.shiftKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX) ||
        document.querySelector("dialog[open]")) return;
    const unit = event.deltaMode === 1 ? 24 : event.deltaMode === 2 ? height : 1;
    const delta = event.deltaY * unit;
    const sign = Math.sign(delta);
    const magnitude = Math.abs(delta);
    const now = performance.now();
    if (!running) position = target = window.scrollY;
    if ((position <= 0 && sign < 0) || (position >= bottom && sign > 0)) return;
    event.preventDefault();

    // Tiny sign changes at the end of an inertial scroll aren't a reversal.
    const quiet = now-lastInput;
    if (running && sign !== direction && magnitude < 3 && quiet < 90) return;
    const newGesture = !running || sign !== direction || (quiet > 180 && magnitude >= 4);
    if (newGesture) {
      if (running && sign !== direction) target = position;
      limit = boundary(target, sign);
      direction = sign;
      peak = 0;
    }
    if (!running) {
      // Temporarily suspend CSS snapping so it can't undo individual steps.
      html.setAttribute("data-wheel-flight", "");
      running = true;
      lastFrame = now;
      step = 0;
    }
    target = direction > 0 ? Math.min(limit, target+delta) : Math.max(limit, target+delta);
    // A trackpad can emit small, shrinking deltas for hundreds of ms.
    // Start coasting while input tapers so we don't slow to a stop twice.
    peak = Math.max(peak, magnitude);
    const destination = landing(target);
    settling = magnitude < peak*.55 && (destination-target)*direction > 0;
    if (settling) target = destination;
    lastInput = now;
    request();
  }

  function advance(now: number) {
    if (!running) return false;
    if (!settling && now-lastInput >= 88) {
      target = landing(target);
      settling = true;
    }

    // Exact critically damped spring step. Limit the distance the spring can
    // see so even a very large flick glides through the middle of the loop.
    const elapsed = Math.max(0, Math.min((now-lastFrame)/1000, .04));
    step = step ? step + (elapsed-step)*.4 : elapsed;
    const dt = step;
    lastFrame = now;
    const omega = 22;
    // Perspective magnifies movement near the opening. Slow the camera
    // slightly there and let the spring handle the approach to rest.
    const phase = Math.min(1, Math.abs(position-limit)/height);
    const reach = height*(.18 - .065*Math.sin(Math.PI*phase)**2);
    const gap = Math.max(-reach, Math.min(reach, target-position));
    const decay = Math.exp(-omega*dt);
    const impulse = (velocity-omega*gap)*dt;
    position += gap + (impulse-gap)*decay;
    velocity = (velocity-omega*impulse)*decay;
    const done = settling && Math.abs(target-position) < .25 && Math.abs(velocity) < 5;
    if (done) position = target;
    window.scrollTo({ top: position, behavior: "instant" });
    if (done) cancel();
    else request();
    return true;
  }

  return { advance, wheel, cancel, resize };
}
