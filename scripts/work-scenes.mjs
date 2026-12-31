import * as T from "three";
import { RoundedBoxGeometry as R } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createRibbon } from "../src/components/ribbon";
const width = 960,
  height = 816;
window.prepare = (id) => {
  if (id === "portfolio") {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { alpha: true, preserveDrawingBuffer: true, antialias: true });
    const model = createRibbon(gl);
    model.resize(width, height, 1);
    const surface = document.createElement("canvas");
    surface.width = width;
    surface.height = height;
    const ctx = surface.getContext("2d");
    const wash = ctx.createRadialGradient(665, 313, 10, 625, 330, 595);
    wash.addColorStop(0, "#27213f");
    wash.addColorStop(1, "#08080e");
    return (t) => {
      const a = 2 * Math.PI * t;
      model.draw(
        3 - 3 * Math.cos(a),
        0.58 - 0.46 * Math.cos(a),
        1.6 * Math.sin(a),
        0.8 * Math.cos(a),
        "prism",
        "ribbon",
      );
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(canvas, 0, 0);
      return surface;
    };
  }
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  const env = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.025).texture;
  const pi = Math.PI;
  const motions = [];
  const scene = new T.Scene();
  scene.environment = env;
  scene.environmentIntensity = 0.72;
  const g = new T.Group();
  scene.add(g);
  const mat = (color, metalness = 0.1, roughness = 0.35, more = {}) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, ...more });
  const flat = (color, opacity = 1) => new T.MeshBasicMaterial({ color, transparent: opacity < 1, opacity });
  const silver = mat(0xbac6d3, 0.92, 0.24),
    black = mat(0x171722, 0.35, 0.38),
    white = mat(0xf1eeee),
    blue = mat(0x183bf4, 0.45, 0.23),
    gold = mat(0xf48030, 0.58, 0.25);
  function obj(geometry, m, x, y, z, parent = g) {
    const a = new T.Mesh(geometry, m);
    a.position.set(x, y, z);
    a.castShadow = !m.transparent;
    a.receiveShadow = !m.transparent;
    parent.add(a);
    return a;
  }
  const box = (w, h, d, m, x, y, z, r = 0.03, parent) => obj(new R(w, h, d, 3, r), m, x, y, z, parent);
  const cyl = (r, h, m, x, y, z, top = r, parent) =>
    obj(new T.CylinderGeometry(top, r, h, 96), m, x, y, z, parent);
  const ring = (r, t, m, x, y, z) => obj(new T.TorusGeometry(r, t, 16, 100), m, x, y, z);
  const sphere = (r, m, x, y, z) => obj(new T.SphereGeometry(r, 32, 24), m, x, y, z);
  function light(col, int, x, y, z) {
    let a = new T.DirectionalLight(col, int);
    a.position.set(x, y, z);
    scene.add(a);
    return a;
  }
  const key = light(0xfff2e5, 2.55, -3, 7, 4);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.1, far: 28 });
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.00015;
  key.shadow.normalBias = 0.015;
  key.shadow.radius = 7;
  light(0xc9dfff, 2, 3, 2, -3);
  let H = 4,
    dir = [3, 5, 6],
    target = [0, 0, 0],
    base = -1.7,
    bg = 0xaa88de;
  if (id === "resume-tailor") {
    dir = [3, 7, 4.3];
    H = 4.35;
    base = -0.55;
    bg = 0x9575f0;
    const purple = mat(0x6738f3, 0.45, 0.22);
    for (let k = 2; k >= 0; k--)
      box(2.46, 0.076, 3.1, [white, purple, mat(0xded9ff)][k], 0, -0.17 * k, 0, 0.04).rotation.y = -0.105 * k;
    const ink = mat(0x25253f),
      muted = mat(0x9894ab);
    cyl(0.284, 0.03, purple, -0.7, 0.066, -0.98);
    sphere(0.078, white, -0.7, 0.09, -1.035).scale.y = 0.18;
    sphere(0.13, white, -0.7, 0.09, -0.869).scale.set(1, 0.1, 0.52);
    box(1.06, 0.04, 0.12, ink, 0.26, 0.066, -1.06);
    box(0.78, 0.025, 0.056, muted, 0.12, 0.066, -0.865);
    for (let k = 0; k < 2; k++) {
      let z = -0.475 + 0.9 * k;
      box(0.62, 0.03, 0.085, ink, -0.63, 0.058, z);
      for (let i = 0; i < 3; i++) {
        let w = [1.83, 1.73, 1.2][i];
        box(w, 0.026, 0.048, muted, w / 2 - 0.94, 0.06, z + 0.197 + i * 0.151);
      }
    }
    const highlight = box(
      1.99,
      0.032,
      0.145,
      mat(0x8856f7, 0.25, 0.2, { transparent: true, opacity: 0.57 }),
      -0.019,
      0.103,
      -0.285,
    );
    const spark = (x, y, z, r, m) => {
      const sh = new T.Shape();
      sh.moveTo(0, -r);
      for (let i = 0; i < 4; i++) {
        let a = (i * pi) / 2;
        sh.quadraticCurveTo(
          (Math.sin(a) + Math.cos(a)) * r * 0.16,
          (Math.sin(a) - Math.cos(a)) * r * 0.16,
          Math.cos(a) * r,
          Math.sin(a) * r,
        );
      }
      let a = obj(
        new T.ExtrudeGeometry(sh, { depth: 0.12, bevelSegments: 6, bevelSize: 0.045, bevelThickness: 0.04 }),
        m,
        x,
        y,
        z,
      );
      a.rotation.x = -pi / 2;
    };
    motions.push((t, a) => {
      const cycle = (1 - Math.cos(a)) / 2;
      g.children.slice(0, 2).forEach((page, i) => {
        page.rotation.y = -(2 - i) * (0.105 + 0.24 * cycle);
      });
      highlight.position.z = -0.285 + 0.9 * cycle;
      highlight.scale.x = 0.89 + 0.11 * Math.cos(6 * a);
      g.children.slice(-2).forEach((star, i) => {
        star.rotation.z = (i ? 1 : -1) * a;
        star.position.y = 0.32 + 0.14 * Math.sin(2 * a + i);
        star.scale.setScalar(0.87 + 0.18 * Math.cos(a * 3 + i));
      });
    });
    spark(1.05, 0.235, 0.47, 0.62, purple);
    spark(1.48, 0.24, -0.14, 0.19, mat(0xffc731, 0.58, 0.26));
  }
  if (id === "recycleme") {
    dir = [0, 1.6, 6];
    base = -2.02;
    H = 4.22;
    bg = 0x2eac81;
    const green = mat(0x0b9654, 0.64, 0.26);
    const shape = [
      [0, -1.48],
      [0.61, -1.48],
      [0.66, -1.45],
      [0.72, -1.32],
      [0.758, -1.25],
      [0.765, -1.2],
      [0.765, 1.12],
      [0.755, 1.19],
      [0.68, 1.33],
      [0.65, 1.385],
      [0.65, 1.42],
      [0, 1.42],
    ];
    obj(
      new T.LatheGeometry(
        shape.map((p) => new T.Vector2(...p)),
        144,
      ),
      green,
      0,
      0,
      0,
    );
    for (const y of [-1.47, 1.435]) ring(0.64, 0.038, silver, 0, y, 0).rotation.x = pi / 2;
    cyl(0.635, 0.026, silver, 0, 1.44, 0);
    ring(0.55, 0.015, black, 0, 1.453, 0).rotation.x = pi / 2;
    cyl(0.226, 0.021, black, 0, 1.465, 0.235).scale.z = 0.77;
    let tab = ring(0.134, 0.048, white, 0, 1.51, -0.065);
    tab.rotation.x = pi / 2;
    tab.scale.y = 1.65;
    cyl(0.066, 0.04, silver, 0, 1.51, 0.057);
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.canvas.width = 2048;
    ctx.canvas.height = 1024;
    ctx.fillStyle = "#ecffb3";
    ctx.font = "490px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("♻︎", 1024, 492);
    ctx.font = "bold 38px Helvetica";
    ctx.fillText("A L U M I N U M", 1024, 765);
    ctx.fillRect(0, 93, 2048, 5);
    ctx.fillRect(0, 919, 2048, 5);
    const t = new T.CanvasTexture(ctx.canvas);
    t.colorSpace = T.SRGBColorSpace;
    obj(
      new T.CylinderGeometry(0.766, 0.766, 2.35, 180, 1, true, pi),
      mat(0xffffff, 0.26, 0.36, { map: t, alphaTest: 0.5 }),
      0,
      0,
      0,
    ).castShadow = false;
    g.rotation.set(0.21, 0.08, -0.39);
    const beam = box(3.16, 0.014, 0.018, flat(0xddffcb), 0, 0, 1.34, 0.009, scene);
    const streak = box(3.16, 0.08, 0.018, flat(0xc5ffd2, 0.26), 0, 0, 1.34, 0.009, scene);
    motions.push((t, a) => {
      g.rotation.set(
        0.21 + 0.19 * Math.sin(a),
        0.08 + 2 * pi * (t - Math.sin(a) / (2 * pi)),
        -0.39 * Math.cos(a),
      );
      g.position.y = 0.102 * Math.sin(a * 2);
      beam.position.y = 0.95 * Math.sin(2 * a) + 0.28;
      streak.position.y = beam.position.y - 0.034;
    });
    const scan = flat(0xd5ffc7);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        box(0.38, 0.047, 0.05, scan, a * 1.5, b * 1.14, 1.3, 0.024, scene);
        box(0.047, 0.38, 0.05, scan, a * 1.665, b * 1.14 + 0.185, 1.3, 0.024, scene);
      }
  }
  if (id === "ros2") {
    H = 4.14;
    bg = 0x12162a;
    dir = [4, 4.7, 5.6];
    base = -0.64;
    target = [0, 0.16, 0];
    const tire = mat(0x12141a, 0.06, 0.58),
      chassis = mat(0xd5e1eb, 0.4, 0.29),
      ice = flat(0x4befff);
    for (let i = -10; i <= 10; i++) {
      box(0.008, 0.005, 20, mat(0x455173), i * 0.75, base + 0.01, 0);
      box(20, 0.005, 0.008, mat(0x455173), 0, base + 0.01, i * 0.75);
    }
    const grid = g.children.slice();
    box(1.39, 0.48, 2.55, chassis, 0, -0.07, 0, 0.1);
    box(1.56, 0.156, 2.77, black, 0, -0.25, 0, 0.055);
    box(1.42, 0.1, 2.41, gold, 0, 0.205, 0);
    for (const a of [-1, 1]) {
      box(0.38, 0.066, 0.04, ice, a * 0.414, -0.017, 1.283);
      for (const b of [-1, 1]) {
        const x = a * 0.866,
          z = b * 0.883;
        cyl(0.446, 0.36, tire, x, -0.166, z).rotation.z = pi / 2;
        cyl(0.25, 0.39, gold, x, -0.166, z).rotation.z = pi / 2;
        cyl(0.14, 0.425, black, x, -0.166, z).rotation.z = pi / 2;
        for (let i = 0; i < 30; i++) {
          let t = (i * pi) / 15;
          box(
            0.38,
            0.057,
            0.058,
            black,
            x,
            -0.166 + Math.cos(t) * 0.441,
            z + Math.sin(t) * 0.441,
            0.01,
          ).rotation.x = t;
        }
      }
    }
    box(0.88, 0.34, 0.57, black, 0, 0.386, 0.47, 0.078);
    for (const x of [-0.26, 0.26]) {
      cyl(0.118, 0.07, silver, x, 0.38, 0.757).rotation.x = pi / 2;
      sphere(0.095, blue, x, 0.379, 0.763);
    }
    cyl(0.416, 0.25, chassis, 0, 0.38, -0.437);
    cyl(0.358, 0.26, black, 0, 0.631, -0.437);
    cyl(0.367, 0.037, ice, 0, 0.609, -0.437);
    cyl(0.376, 0.08, gold, 0, 0.775, -0.437);
    const vehicle = new T.Group();
    vehicle.add(...g.children.slice(grid.length));
    g.add(vehicle);
    const tread = vehicle.children.filter(
      (o) => o.geometry.parameters?.width === 0.38 && o.geometry.parameters?.height === 0.057,
    );
    const cones = [];
    for (let i = 0; i < 4; i++) {
      const x = 0,
        z = 0;
      cones.push(g.children.length);
      box(0.534, 0.085, 0.535, black, x, -0.586, z);
      cyl(0.21, 0.637, gold, x, -0.24, z, 0.041);
      cyl(0.15, 0.108, white, x, -0.25, z, 0.12);
    }
    const rings = [];
    motions.push((t, a) => {
      grid.forEach((line, i) => {
        if (i % 2) line.position.z = (i - 21) * 0.375 + ((t * 16) % 1) * 0.75;
      });
      vehicle.position.x = 0.35 * Math.sin(a);
      vehicle.rotation.y = Math.atan((0.35 * Math.cos(a) * 2 * pi) / 12);
      tread.forEach((o, i) => {
        const u = ((i % 30) * pi) / 15 + 8.6 * pi * t;
        o.position.y = -0.166 + 0.441 * Math.cos(u);
        o.position.z = (Math.floor(i / 30) % 2 ? 1 : -1) * 0.883 + 0.441 * Math.sin(u);
        o.rotation.x = u;
      });
      cones.forEach((j, i) => {
        const z = ((12 * t + 3 * i + 1.5) % 12) - 6;
        for (const o of g.children.slice(j, j + 3)) {
          o.position.z = z;
          o.position.x = (i % 2 ? 1 : -1) * 1.92;
        }
      });
      rings.forEach((r, i) => {
        const u = (t * 5 + i / 3) % 1;
        r.scale.setScalar(0.68 + u * 0.9);
        r.material.opacity = 0.96 * Math.sin(pi * u);
        r.position.x = vehicle.position.x;
      });
    });
    for (let i = 0; i < 3; i++) {
      let r = ring(1.88 + i * 0.49, 0.008, flat(0x21d9fc, 0.83 - i * 0.18), 0, -0.62, 0);
      rings.push(r);
      r.rotation.x = pi / 2;
    }
  }
  if (id === "jpmorgan") {
    H = 4.84;
    dir = [4, 4.75, 5];
    bg = 0x082d89;
    base = -1.48;
    const bright = flat(0x99efff),
      dark = mat(0x041932, 0.53, 0.21);
    for (let i = 0; i < 3; i++) {
      const y = 0.63 - i * 0.664;
      box(2.89, 0.313, 2.89, [blue, dark, blue][i], 0, y, 0, 0.149);
      box(2.73, 0.045, 2.73, bright, 0, y - 0.158, 0);
      for (let k = 0; k < 3; k++) {
        sphere(0.039, bright, -1 + k * 0.14, y, 1.446);
      }
      for (let j = 0; j < 11; j++) box(0.05, 0.157, 0.057, silver, 1.458, y, 0.93 - j * 0.175);
    }
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        box(0.622, 0.121, 0.169, white, a * 0.824, 0.84, b * 0.22, 0.056).rotation.y = a * b * 0.72;
    box(0.193, 0.121, 1.646, white, 0, 0.84, 0, 0.056).rotation.y = -0.328;
    const layers = [0, 1, 2].map((i) => g.children.slice(i * 16, i * 16 + 16));
    const code = g.children.slice(48);
    const coords = new Map(g.children.map((o) => [o, o.position.clone()]));
    motions.push((t, a) => {
      layers.forEach((layer, i) => {
        const lift = (1 - Math.cos(a)) * 0.225 * (1 - i);
        const turn = (1 - i) * 0.34 * Math.sin(a);
        for (const o of i === 0 ? [...layer, ...code] : layer) {
          o.position.copy(coords.get(o)).applyAxisAngle(new T.Vector3(0, 1, 0), turn);
          o.position.y += lift;
          if (o.userData.initial == null) o.userData.initial = o.rotation.y;
          o.rotation.y = o.userData.initial + turn;
        }
        for (let k = 0; k < 3; k++) layer[k + 2].scale.setScalar(1 + 0.57 * Math.sin(3 * a - i - k));
      });
    });
    for (const a of [-1, 1])
      for (let j = 0; j < 13; j++) {
        const x = a * (1.66 + j * 0.276);
        box(0.014, 0.01, 12, flat(0x367cf9), x, base + 0.008, 0);
        box(12, 0.01, 0.014, flat(0x367cf9), 0, base + 0.008, x);
        for (const k of [-1, 1]) cyl(0.047, 0.036, bright, x, base + 0.014, k * (1.66 + ((j * 3) % 6) * 0.276));
      }
  }
  if (id === "configura") {
    H = 5.45;
    dir = [4.4, 4.25, 5.78];
    bg = 0xe38754;
    base = -0.78;
    target = [0, 0.41, 0];
    const stone = mat(0xe6dfd3, 0.01, 0.69),
      wood = mat(0xc18056, 0.05, 0.56),
      red = mat(0xc3451e, 0.09, 0.5),
      leaf = mat(0x1b6748, 0.15, 0.53);
    box(4, 0.25, 3.4, stone, 0, -0.43, 0);
    for (let k = 0; k < 13; k++) box(3.91, 0.035, 0.25, wood, 0, -0.294, -1.548 + k * 0.257, 0.012);
    box(0.136, 2.1, 3.42, stone, -1.923, 0.66, 0);
    box(4, 2.1, 0.13, stone, 0, 0.66, -1.64);
    for (let k = 0; k < 4; k++) {
      box(0.71, 1.263, 0.14, mat(0x8fbfd6, 0.5, 0.184), -0.735 + 0.75 * k, 0.932, -1.547);
      box(0.04, 1.26, 0.15, black, -1.1 + 0.75 * k, 0.932, -1.531);
    }
    for (let k = 0; k < 3; k++) box(0.097, 0.096, 2.46, wood, -1.797, 0.83 + k * 0.358, 0);
    for (let k = 0; k < 7; k++)
      box(0.174, 0.256, 0.117, [red, stone, black][k % 3], -1.779, 1.365, k * 0.145 - 0.5);
    const fixtures = g.children.length;
    box(2.215, 0.124, 0.961, stone, 0, 0.51, 0.03);
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) box(0.075, 0.814, 0.075, black, a * 0.918, 0.125, b * 0.284);
      const x = a * 0.542;
      box(0.657, 0.41, 0.05, black, x, 0.929, -0.15);
      box(0.587, 0.329, 0.03, mat(0x739abb), x, 0.929, -0.123);
      box(0.057, 0.232, 0.057, black, x, 0.682, -0.193);
      box(0.471, 0.033, 0.173, white, x, 0.596, 0.255);
      box(0.69, 0.181, 0.618, red, x, 0.166, 0.913, 0.082);
      box(0.68, 0.668, 0.155, red, x, 0.433, 1.178, 0.077).rotation.x = 0.145;
      cyl(0.054, 0.415, black, x, -0.082, 0.941);
      cyl(0.245, 0.035, black, x, -0.256, 0.929);
    }
    const desk = g.children.slice(fixtures).map((o) => [o, o.position.clone()]);
    motions.push((t, a) => {
      const lift = (1 - Math.cos(a)) * 0.17;
      desk.forEach(([o, initial], i) => {
        const index = (i - 1) % 10;
        if (i > 0 && index >= 6) {
          o.position.z = initial.z + 0.32 * (1 - Math.cos(2 * a)) * 0.5;
          o.position.x = initial.x * (1 + 0.25 * Math.sin(a) ** 2);
        } else if (i > 0 && index < 2) {
          o.scale.y = 1 + lift / 0.814;
          o.position.y = initial.y + lift / 2;
        } else o.position.y = initial.y + lift;
      });
    });
    cyl(0.232, 0.437, stone, 1.42, -0.046, -0.755, 0.304);
    for (let k = 0; k < 10; k++) {
      let a = (pi * k) / 5;
      let o = sphere(
        0.145,
        leaf,
        1.436 + Math.cos(a) * 0.197,
        0.422 + 0.127 * (k % 3),
        -0.758 + Math.sin(a) * 0.194,
      );
      o.scale.y = 3.32;
      o.rotation.set(0.63 * Math.sin(a), 0, -0.63 * Math.cos(a));
    }
  }
  box(100, 0.07, 100, mat(bg, 0, 0.85), 0, base - 0.035, 0, 0, scene);
  const c = new T.OrthographicCamera((-H * 10) / 17, (H * 10) / 17, H / 2, -H / 2, 0.1, 120);
  return (t) => {
    const a = t * 2 * pi;
    const angle = (id === "configura" ? 0.56 : id === "recycleme" ? 0 : 0.27) * Math.sin(a);
    c.position.set(...dir).applyAxisAngle(new T.Vector3(0, 1, 0), angle);
    c.position.y += id === "recycleme" ? 0 : 1.03 * (1 - Math.cos(a));
    c.zoom = 1 + 0.06 * Math.sin(a);
    c.updateProjectionMatrix();
    c.lookAt(...target);
    for (const motion of motions) motion(t, a);
    renderer.render(scene, c);
    return renderer.domElement;
  };
};
