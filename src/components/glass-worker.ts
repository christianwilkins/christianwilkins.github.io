// The worker rasterizes the same mesh at its original sample density.
// Present on the page's animation frame so a worker completion cannot
// trigger a second full-window composite between two scroll updates.
import type { createSoftwareGlass } from "./software-glass";

type Glass = ReturnType<typeof createSoftwareGlass>;
export type RenderRequest = {
  width: number;
  height: number;
  args: Parameters<Glass["draw"]>;
};

export function createGlassWorker(el: HTMLCanvasElement, ready: () => void, fail: () => void): Glass {
  const context = el.getContext("2d", { alpha: false });
  if (!context) throw new Error("Canvas 2D unavailable");
  const ctx = context;
  const worker = new Worker(new URL("./glass.worker.ts", import.meta.url), { type: "module" });
  let width = 0, height = 0, busy = false, started = false;
  let queued: RenderRequest | undefined;
  let image: ImageBitmap | undefined;
  let frame = 0, paper = "", finish = "";

  function send(request: RenderRequest) {
    busy = true;
    worker.postMessage(request);
  }

  function present() {
    frame = 0;
    if (!image) return;
    // A 1:1 backing store avoids filtering the whole translucent layer at
    // every paint. Bound the presentation buffer on large Retina displays.
    const density = Math.min(devicePixelRatio, Math.sqrt(4200000 / (width*height)));
    const w = Math.max(image.width, Math.round(width*density));
    const h = Math.max(image.height, Math.round(height*density));
    if (el.width !== w) el.width = w;
    if (el.height !== h) el.height = h;
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(image, 0, 0, w, h);
    image.close();
    image = undefined;
    if (!started) {
      started = true;
      ready();
    }
  }

  worker.onmessage = ({ data }: MessageEvent<ImageBitmap>) => {
    image?.close();
    image = data;
    if (!frame) frame = requestAnimationFrame(present);
    busy = false;
    if (queued) {
      send(queued);
      queued = undefined;
    }
  };
  worker.onerror = event => {
    event.preventDefault();
    worker.terminate();
    fail();
  };
  return {
    renderer: "canvas",
    resize(w, h) { width = w; height = h; },
    draw(...args) {
      const key = String(args[4]) + args[7];
      if (finish !== key) {
        paper = getComputedStyle(document.body).backgroundColor;
        finish = key;
      }
      const request = { width, height, args };
      if (busy) queued = request;
      else send(request);
    },
    dispose() {
      cancelAnimationFrame(frame);
      image?.close();
      worker.terminate();
    },
  };
}
