// A small CPU renderer for browsers that provide Canvas 2D without WebGL.
// The spine, projection and camera are shared with the GPU scene. Shade at
// the vertices, then interpolate light and add the fine ridges per pixel.
import { Vector3 } from "three/src/math/Vector3.js";
import type { Palette, Shape } from "@/lib/style-config";
import { createFlight, smooth, spine, type Layer } from "./glass-path";

const rows = 160, cols = 48, stride = cols + 1;
const tau = 2*Math.PI;
const circle = Array.from({ length: stride }, (_, i) => ({
  cos: Math.cos(tau*i/cols), sin: Math.sin(tau*i/cols),
}));
const flute = Float32Array.from({ length: 256 }, (_, i) =>
  .88 - .21*Math.cos(tau*i/256) - .09*Math.cos(2*tau*i/256));
// The studio lights all share a Gaussian falloff. Values beyond four
// widths contribute less than one level in an 8-bit channel.
const falloff = Float32Array.from({ length: 2049 }, (_, i) => Math.exp(-.693*(i/512)**2));
const shine = (x: number) => falloff[Math.min(2048, Math.round(Math.abs(x)*512))];

function geometry(shape: Shape) {
  const curve = spine(shape);
  return { shape, centers: curve.getSpacedPoints(rows), ...curve.computeFrenetFrames(rows,curve.closed) };
}

export function createSoftwareGlass(canvas: HTMLCanvasElement | OffscreenCanvas) {
  const context = canvas.getContext("2d", { alpha: true });
  if (!context) throw new Error("Canvas 2D unavailable");
  const ctx = context;
  const flight = createFlight();
  let width = 0, height = 0, frame: ImageData, depth: Float32Array;
  let portrait = false;
  let shadeX: Float32Array, shadeY: Float32Array;
  let mesh: ReturnType<typeof geometry>;
  const count = (rows+1)*stride;
  const positions = Array.from({ length: count }, () => new Vector3());
  const screenX = new Float32Array(count), screenY = new Float32Array(count);
  const visible = new Uint8Array(count);
  const invZ = new Float32Array(count), grooves = new Float32Array(count);
  const red = new Float32Array(count), green = new Float32Array(count);
  const blue = new Float32Array(count), alpha = new Float32Array(count);
  const tangent = new Vector3(), rib = new Vector3(), normal = new Vector3();

  function resize(w: number, h: number) {
    portrait = w <= 850;
    const scale = Math.min(1.25, Math.sqrt(560000/(w*h)));
    const nextW = Math.max(1,Math.round(w*scale)), nextH = Math.max(1,Math.round(h*scale));
    if (width === nextW && height === nextH) return;
    canvas.width = width = nextW;
    canvas.height = height = nextH;
    frame = ctx.createImageData(width,height);
    depth = new Float32Array(width*height);
    shadeX = new Float32Array(width);
    shadeY = new Float32Array(height);
  }

  // Paint the glass and the legibility gradients in the same pass. With
  // software compositing, several viewport-sized CSS layers cost more than
  // drawing the mesh itself on a high-density desktop display.
  function lighting(route: number, opacity: number, dark: boolean) {
    const chapter = Math.round(route);
    const rest = smooth(1-Math.abs(route-chapter)/.47);
    const side = chapter === 2 ? -1 : 1;
    const text = chapter === 1 || chapter === 3;
    for (let i = 0; i < width; i++) {
      const x = side < 0 ? 1-i/width : i/width;
      let light = .36+.64*smooth(x/.52);
      if (text) light = .68;
      else if (chapter !== 0) light = .08+.92*smooth((x-.42)/.35);
      else if (!dark) light = .08+.92*smooth((x-.28)/.34);
      shadeX[i] = opacity*(1-rest*(1-light));
    }
    for (let i = 0; i < height; i++) {
      const y = i/height;
      let light = (.18+.82*smooth(y/.22))*(1-.62*smooth((y-.8)/.2));
      if (portrait) {
        const mobile = chapter === 2 ? .2 : .12+.88*smooth((y-.25)/.54);
        light *= 1-rest*(1-mobile);
      }
      shadeY[i] = light;
    }
  }

  function project(layer: Layer, time: number) {
    const { centers, normals, binormals, shape } = mesh;
    const m = layer.rotation, t = time*.42;
    for (let row = 0; row <= rows; row++) {
      const s = row/rows;
      let centerX = centers[row].x, centerY = centers[row].y, centerZ = centers[row].z;
      let turn, radius, flatness;
      if (shape === "ribbon") {
        turn = 9*s + 1.95 + .63*Math.sin(17*s+t) + .43*Math.sin(9*s-t*.53) + layer.phase*.63;
        radius = .422 - .09*layer.aperture - .102*Math.exp(-(((s-.586)*22)**2)) + .032*Math.sin(21*s+t);
        flatness = .43;
        centerX += .063*Math.sin(14*s+t);
        centerY += .063*Math.cos(23*s+t);
        centerZ += .063*Math.cos(14*s-t);
      } else {
        turn = tau*s + .85*Math.sin(2*tau*s+t) + .36*t + layer.phase*.58;
        radius = (shape === "knot" ? .235 : .39) + .034*Math.sin(3*tau*s+t) - .04*layer.aperture;
        flatness = shape === "knot" ? .84 : .63;
      }
      const cos = radius*Math.cos(turn), sin = radius*Math.sin(turn);
      const n = normals[row], b = binormals[row];
      for (let col = 0; col <= cols; col++) {
        const i = row*stride+col;
        const u = cos*circle[col].cos - sin*flatness*circle[col].sin;
        const v = sin*circle[col].cos + cos*flatness*circle[col].sin;
        const x = centerX+n.x*u+b.x*v, y = centerY+n.y*u+b.y*v, z = centerZ+n.z*u+b.z*v;
        const p = positions[i].set(
          layer.x + layer.scale*(m[0]*x+m[3]*y+m[6]*z),
          layer.y + layer.scale*(m[1]*x+m[4]*y+m[7]*z),
          layer.z + layer.scale*(m[2]*x+m[5]*y+m[8]*z),
        );
        const q = p.z < -.015 ? -1/p.z : 0;
        invZ[i] = q;
        const f = q*layer.focal*height*.5;
        screenX[i] = width*.5 + p.x*f;
        screenY[i] = height*.5 - p.y*f;
        // A vertex needs lighting only when an adjacent triangle can
        // contribute pixels. Keep a one-cell margin around the viewport.
        visible[i] = (screenX[i]<0 ? 1 : screenX[i]>width ? 2 : 0) |
          (screenY[i]<0 ? 4 : screenY[i]>height ? 8 : 0);
        grooves[i] = q*col/cols*(shape === "knot" ? 64 : 112);
      }
    }
  }

  function shade(layer: Layer, time: number, palette: Palette) {
    const ribbon = mesh.shape === "ribbon";
    for (let row = 0; row <= rows; row++) {
      const s = row/rows, phase = time*.4 + layer.phase;
      const opacity = layer.fade*(ribbon ? smooth(s/.18)*smooth((1-s)/.17) : 1);
      const wave = .28*Math.sin(2*tau*s+phase);
      const before = row ? row-1 : ribbon ? 0 : rows-1;
      const after = row < rows ? row+1 : ribbon ? rows : 1;
      for (let col = 0; col <= cols; col++) {
        const i = row*stride+col, p = positions[i];
        if (!invZ[i]) continue;
        if (visible[i] && row && row < rows && col && col < cols &&
            (visible[i] & visible[i-1] & visible[i+1] & visible[i-stride] &
              visible[i+stride] & visible[i-stride+1] & visible[i+stride-1])) continue;
        tangent.subVectors(positions[after*stride+col], positions[before*stride+col]);
        rib.subVectors(positions[i+(col===cols ? 1-cols : 1)], positions[i+(col===0 ? cols-1 : -1)]);
        normal.crossVectors(tangent,rib).normalize();
        const length = 1/p.length();
        const dot = normal.dot(p)*length;
        const rx = p.x*length-2*dot*normal.x;
        const rz = p.z*length-2*dot*normal.z;
        const y = p.y*length-2*dot*normal.y-.32*rx+wave, x = rx+.24*rz;
        const edge = (1-Math.abs(dot))**2;
        const rim = .4*edge + .62*shine((edge-.72)/.11);
        const cool = shine((y+.46)/.24), warm = shine((y+.74)/.14);
        const violet = shine((x+.54)/.18)*smooth((rz+.6)/1.25);
        const shineY = shine((y-.48)/.11) + .4*shine((y-.67)/.055);
        const white = shineY + .76*shine((x-.78)/.1) + shine((x+.79)/.047);
        const base = .036+.26*shine((y-.2)/.38);
        let r = base + .16*cool + 1.21*warm + .56*violet + white + .59*rim;
        let g = base + .29*cool + .49*warm + .29*violet + white + .79*rim;
        let b = 1.6*base + .97*cool + .25*warm + .87*violet + 1.16*white + rim;
        const light = .24*r+.64*g+.12*b;
        if (palette === "silver") {
          r = light*.98; g = light; b = light*1.04;
        } else if (palette === "tide") {
          const ember = r*r;
          r = .33*light+.08*b+.36*ember;
          g = .97*light+.16*b+.12*ember;
          b = .80*light+.42*b+.03*ember;
        }
        const gain = 255*(.4+.49*smooth((p.z+5.1)/2.75));
        red[i] = gain*r; green[i] = gain*g; blue[i] = gain*b; alpha[i] = 255*opacity;
      }
    }
  }

  // Scan the visible spans only. Interpolating reciprocal depth keeps the
  // ridges attached to the surface even very close to the camera.
  function triangle(a: number, b: number, c: number) {
    if ((visible[a] & visible[b] & visible[c]) || !invZ[a] || !invZ[b] || !invZ[c]) return;
    const area = (screenX[b]-screenX[a])*(screenY[c]-screenY[a]) -
      (screenX[c]-screenX[a])*(screenY[b]-screenY[a]);
    if (area >= -.001) return;
    if (screenY[b] < screenY[a]) { const temp = a; a = b; b = temp; }
    if (screenY[c] < screenY[a]) { const temp = a; a = c; c = temp; }
    if (screenY[c] < screenY[b]) { const temp = b; b = c; c = temp; }
    const ax = screenX[a], bx = screenX[b], cx = screenX[c];
    const ay = screenY[a], by = screenY[b], cy = screenY[c];
    const first = Math.max(0,Math.ceil(ay)), last = Math.min(height,Math.ceil(cy));
    if (first >= last || Math.max(ax,bx,cx)<0 || Math.min(ax,bx,cx)>=width) return;
    const det = 1/((bx-ax)*(cy-ay)-(cx-ax)*(by-ay));
    const du = (cy-ay)*det, dv = (ay-by)*det;
    const dz = (invZ[b]-invZ[a])*du+(invZ[c]-invZ[a])*dv;
    const dg = (grooves[b]-grooves[a])*du+(grooves[c]-grooves[a])*dv;
    // Filter the flutes along both axes as the surface rotates. Horizontal
    // sampling alone made the highlights flicker during the camera bank.
    const lineA = grooves[a]/invZ[a];
    const dx = (dg - lineA*dz)/invZ[a];
    const dy = ((grooves[c]-lineA*invZ[c])*(bx-ax) -
      (grooves[b]-lineA*invZ[b])*(cx-ax))*det/invZ[a];
    const contrast = 1-smooth((Math.sqrt(dx*dx+dy*dy)-.12)/.4);
    const pixels = frame.data;
    for (let y = first; y < last; y++) {
      const x1 = ax+(cx-ax)*((y-ay)/(cy-ay));
      const x2 = y < by ? ax+(bx-ax)*((y-ay)/(by-ay)) : bx+(cx-bx)*((y-by)/(cy-by));
      const left = Math.max(0,Math.ceil(Math.min(x1,x2)));
      const right = Math.min(width,Math.ceil(Math.max(x1,x2)));
      let u = (left-ax)*du-(y-ay)*(cx-ax)*det;
      let v = (left-ax)*dv+(y-ay)*(bx-ax)*det;
      for (let x = left; x < right; x++, u+=du, v+=dv) {
        const index = y*width+x, w = 1-u-v;
        const z = invZ[a]*w+invZ[b]*u+invZ[c]*v;
        if (z <= depth[index]) continue;
        depth[index] = z;
        const line = (grooves[a]*w+grooves[b]*u+grooves[c]*v)/z;
        const gain = .88 + contrast*(flute[(line*256)&255]-.88);
        const k = index*4;
        pixels[k] = gain*(red[a]*w+red[b]*u+red[c]*v);
        pixels[k+1] = gain*(green[a]*w+green[b]*u+green[c]*v);
        pixels[k+2] = gain*(blue[a]*w+blue[b]*u+blue[c]*v);
        pixels[k+3] = (alpha[a]*w+alpha[b]*u+alpha[c]*v)*shadeX[x]*shadeY[y];
      }
    }
  }

  function draw(time: number, travel: number, x=0, y=0, palette: Palette="prism", shape: Shape="ribbon", opacity=1, dark=true) {
    if (mesh?.shape !== shape) mesh = geometry(shape);
    lighting(travel, opacity, dark);
    frame.data.fill(0);
    depth.fill(0);
    flight(width/height,time,travel,x,y,shape,layer => {
      project(layer,time);
      shade(layer,time,palette);
      for (let row = 0; row < rows; row++) {
        for (let i = row*stride; i < row*stride+cols; i++) {
          triangle(i,i+1,i+stride);
          triangle(i+stride,i+1,i+stride+1);
        }
      }
    });
    ctx.putImageData(frame,0,0);
  }
  return { renderer: "canvas", resize, draw, dispose() { ctx.clearRect(0,0,width,height); } };
}
