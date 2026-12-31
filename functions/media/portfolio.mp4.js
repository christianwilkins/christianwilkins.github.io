// Pages may return the entire static MP4 even for a browser's byte-range
// request. Serve single ranges for native seeking, only on this file.
export async function onRequest({ request, next }) {
  const asset = await next();
  if (asset.status !== 200 || asset.headers.has("content-encoding")) return asset;

  const headers = new Headers(asset.headers);
  headers.set("Accept-Ranges", "bytes");
  const range = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get("range") || "");
  const validator = request.headers.get("if-range");
  if (request.method !== "GET" || !range || !(range[1] || range[2]) ||
      (validator && validator !== headers.get("etag"))) {
    return new Response(asset.body, { headers });
  }

  // Local Pages can serve the file chunked without a Content-Length.
  const file = asset.headers.has("content-length") ? null : await asset.blob();
  const size = file ? file.size : Number(asset.headers.get("content-length"));
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
  if (start > end) {
    headers.set("Content-Range", "bytes */" + size);
    headers.delete("Content-Length");
    return new Response(null, { status: 416, headers });
  }
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  if (file) return new Response(file.slice(start, end + 1), { status: 206, headers });
  if (start === 0 && end === size - 1) {
    return new Response(asset.body, { status: 206, headers });
  }

  // Keep only one chunk in memory, even when seeking close to the end.
  const { readable, writable } = new FixedLengthStream(end - start + 1);
  const writer = writable.getWriter();
  async function streamRange() {
    let offset = 0;
    for await (const chunk of asset.body) {
      const limit = offset + chunk.byteLength;
      if (limit > start) {
        await writer.write(chunk.subarray(Math.max(0, start - offset), end + 1 - offset));
      }
      if (limit > end) break;
      offset = limit;
    }
    await writer.close();
  }
  streamRange().catch(error => writer.abort(error));
  return new Response(readable, { status: 206, headers });
}
