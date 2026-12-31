import { CatmullRomCurve3 } from "three/src/extras/curves/CatmullRomCurve3.js";
import { Vector3 } from "three/src/math/Vector3.js";
import type { Shape } from "@/lib/style-config";

// Sweep a single cross section along the selected spine. Closed forms use
// periodic twists and matching normals on both sides of their seam.
export function spine(shape: Shape) {
  if (shape !== "ribbon") {
    const points = Array.from({ length: 96 }, (_, i) => {
      const a = i * Math.PI / 48;
      if (shape === "halo") return new Vector3(.87*Math.cos(a), .87*Math.sin(a), .14*Math.sin(2*a));
      const radius = .76 + .32*Math.cos(3*a);
      return new Vector3(radius*Math.cos(2*a), radius*Math.sin(2*a), .38*Math.sin(3*a));
    });
    return new CatmullRomCurve3(points, true);
  }
  return new CatmullRomCurve3([
    [-3.4, -.52, -.7], [-1.4, -1.28, -.36], [-.56, -1.03, .05],
    [.065, -.42, .5], [.49, .32, .57], [1.19, .48, .22],
    [1.34, -.32, -.15], [.72, -.61, -.58], [-.04, .08, -.6],
    [-.08, .88, -.38], [.39, 1.65, -.18], [2, 2.48, .2],
  ].map(([x,y,z]) => new Vector3(x,y,z)));
}

export const smooth = (v: number) => {
  const t = Math.max(0, Math.min(1,v));
  return t*t*(3-2*t);
};

// Column-major camera basis. Apply the same orbit to positions and normals
// so reflections travel over the surface as the viewing direction changes.
function orbit(m: Float32Array, yaw: number, pitch: number, roll: number) {
  const a = Math.cos(yaw), b = Math.sin(yaw);
  const c = Math.cos(pitch), d = Math.sin(pitch);
  const e = Math.cos(roll), f = Math.sin(roll);
  m[0] = e*a; m[1] = f*a; m[2] = -b;
  m[3] = e*b*d-f*c; m[4] = f*b*d+e*c; m[5] = a*d;
  m[6] = e*b*c+f*d; m[7] = f*b*c-e*d; m[8] = a*c;
}

const poses = [
  { x: .29, y: 0, roll: 0, scale: 1 },
  { x: -.59, y: .26, roll: -1.18, scale: 1.27 },
  { x: -.14, y: .02, roll: 2.84, scale: 1.04 },
  { x: .5, y: -.12, roll: 1.86, scale: 1.43 },
  { x: .51, y: .04, roll: -.52, scale: 1.09 },
];
const spacing = 4.9;
const distance = 3.3;

export interface Layer {
  rotation: Float32Array;
  x: number;
  y: number;
  z: number;
  scale: number;
  fade: number;
  aperture: number;
  phase: number;
  focal: number;
}

// Both renderers visit the same one or two visible objects on each frame.
export function createFlight() {
  const rotation = new Float32Array(9);
  return (aspect: number, time: number, travel: number, x: number, y: number,
    shape: Shape, visit: (layer: Layer) => void) => {
    const ribbon = shape === "ribbon";
    const portrait = aspect < .9;
    const size = portrait ? .68 : Math.min(1.26, Math.max(ribbon ? .8 : .65, aspect/1.65));
    const i = Math.min(Math.floor(travel), poses.length-2);
    const t = travel - i;
    const progress = smooth(t);
    const dive = Math.sin(progress * Math.PI);
    const advance = progress * spacing;
    const focal = distance - 1.94*dive;
    // Bank as we approach each opening, straighten through its center,
    // then sweep in from the far side of the next object.
    const direction = i%2 === 0 ? 1 : -1;
    const arc = Math.sin(2*Math.PI*progress);
    const roll = .58*dive*direction + .035*Math.sin(time*.29) + .038*x;
    const yaw = direction*(.70*arc + .32*dive) + .09*x;
    const pitch = -.39*dive + .24*arc - .07*y;
    for (let j = i; j <= i+1; j++) {
      const current = j === i;
      const pose = poses[j];
      const depth = distance - advance + (current ? 0 : spacing);
      if (depth < -1.35 || depth > 6.7) continue;
      const scale = size * pose.scale * (ribbon ? 1 : portrait ? .74 : .88);
      const entry = current ? smooth(progress/.59) : 1-smooth((progress-.63)/.37);
      const side = j === 1 || j === 2 ? -1 : 1;
      const anchorX = (ribbon ? pose.x : side*(portrait ? .22 : .62))*aspect + x*.05;
      const anchorY = (ribbon ? pose.y : .05) + (portrait ? (ribbon ? -.39 : -.65) : 0) - y*.055;
      const tilt = shape === "halo" ? .6 : shape === "knot" ? .24 : 0;
      orbit(rotation, yaw + tilt*(1-entry)*side, pitch - tilt*.6*(1-entry), pose.roll + roll);
      // The open ribbon's hole is off-center. Pivot around it during the pass.
      const pivot = ribbon ? scale*entry : 0;
      const dx = pivot*(.74*rotation[0]-.05*rotation[3]);
      const dy = pivot*(.74*rotation[1]-.05*rotation[4]);
      const dz = pivot*(.74*rotation[2]-.05*rotation[5]);
      visit({
        rotation, scale, focal,
        x: anchorX*(1-entry)-dx, y: anchorY*(1-entry)-dy, z: -depth-dz,
        phase: j+.18*dive, aperture: current ? dive : 0,
        fade: smooth((6.7-depth)/2.25)*smooth((depth+1.35)/.62),
      });
    }
  };
}
