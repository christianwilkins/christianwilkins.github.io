import { createSoftwareGlass } from "./software-glass";
import type { RenderRequest } from "./glass-worker";

const surface = new OffscreenCanvas(1, 1);
const glass = createSoftwareGlass(surface);
self.onmessage = ({ data }: MessageEvent<RenderRequest>) => {
  glass.resize(data.width, data.height);
  glass.draw(...data.args);
  const image = surface.transferToImageBitmap();
  self.postMessage(image, { transfer: [image] });
};
