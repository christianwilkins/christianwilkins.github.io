// Studio lighting adapted from Subframe Liquid Chrome (MIT).

/*
 * Copyright (c) 2026 Subframe
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import { createFlight, spine } from "./glass-path";
import { Vector3 } from "three/src/math/Vector3.js";
import type { Palette, Shape } from "@/lib/style-config";

function sweep(shape: Shape) {
  const path = spine(shape);
  const rows = shape === "halo" ? 144 : 260, cols = 48;
  const { normals, binormals } = path.computeFrenetFrames(rows, path.closed);
  const attributes = [path.getSpacedPoints(rows), normals, binormals];
  const vertices = new Float32Array((rows + 1) * (cols + 1) * 20);
  const indices = new Uint16Array(rows * cols * 6);
  const d = new Vector3();
  let index = 0;
  for (let row = 0; row <= rows; row++) {
    const offset = row * (cols + 1) * 20;
    attributes.forEach((values, k) => {
      values[row].toArray(vertices, offset + k*3);
      const a = row ? row - 1 : path.closed ? rows-1 : 0;
      const b = row < rows ? row+1 : path.closed ? 1 : rows;
      d.subVectors(values[b], values[a]).multiplyScalar(rows / (path.closed ? 2 : b-a)).toArray(vertices, offset + 9 + k*3);
    });
    for (let col = 0; col <= cols; col++) {
      const i = row * (cols+1) + col;
      if (col) vertices.copyWithin(i*20, offset, offset + 18);
      vertices[i*20+18] = col / cols;
      vertices[i*20+19] = row / rows;
      if (row < rows && col < cols) {
        const j = i + cols + 1;
        indices[index++] = i; indices[index++] = i+1; indices[index++] = j;
        indices[index++] = j; indices[index++] = i+1; indices[index++] = j+1;
      }
    }
  }
  return { vertices, indices };
}

const vertexShader = `#version 300 es
  in vec3 center, axis, side, dcenter, daxis, dside;
  in vec2 uv;
  uniform vec3 offset;
  uniform vec2 projection;
  uniform mat3 rotation;
  uniform float scale, aperture, form;
  uniform float time, travel;
  out vec3 worldPos;
  out vec2 coord;
  out vec3 rib, tangent;
  void main(){
    float s = uv.y;
    float t = time * .42;
    float turn = 9.*s + 1.95 + .63*sin(17.*s + t) + .43*sin(9.*s-t*.53) + travel*.63;
    float dt = 9. + .63*17.*cos(17.*s+t) + .43*9.*cos(9.*s-t*.53);
    float tau = 6.283185;
    if (form > .5) {
      turn = tau*s + .85*sin(2.*tau*s + t) + .36*t + travel*.58;
      dt = tau*(1.+1.7*cos(2.*tau*s + t));
    }
    vec3 wide = axis*cos(turn) + side*sin(turn);
    vec3 thin = side*cos(turn) - axis*sin(turn);
    float a = uv.x * 6.283185;
    // Taper the tight return bend to avoid folding the surface onto itself.
    float bend = (s-.586)*22.;
    float taper = .102*exp(-bend*bend);
    float r = .422 - .09*aperture - taper + .032*sin(21.*s + t);
    vec3 dw = daxis*cos(turn) + dside*sin(turn) + dt*thin;
    vec3 dh = dside*cos(turn) - daxis*sin(turn) - dt*wide;
    float dr = 44.*bend*taper + .032*21.*cos(21.*s+t);
    float flatness = .43;
    vec3 flutter = .063*vec3(sin(14.*s+t),cos(23.*s+t),cos(14.*s-t));
    vec3 drift = .063*vec3(14.*cos(14.*s+t), -23.*sin(23.*s+t), -14.*sin(14.*s-t));
    if (form > .5) {
      float pulse = 3.*tau*s + t;
      r = (form > 1.5 ? .235 : .39) + .034*sin(pulse) - .04*aperture;
      dr = .034*3.*tau*cos(pulse);
      flatness = form > 1.5 ? .84 : .63;
      flutter = vec3(0.);
      drift = vec3(0.);
    }
    vec3 surface = wide*cos(a) + thin*flatness*sin(a);
    tangent = rotation*(dcenter + r*(dw*cos(a) + dh*flatness*sin(a)) + dr*surface + drift);
    worldPos = rotation*(center + r*surface + flutter)*scale + offset;
    coord = vec2(uv.x,s);
    rib = rotation*(-wide*sin(a) + thin*flatness*cos(a));
    float depth = -worldPos.z;
    gl_Position = vec4(worldPos.xy*projection, depth*1.003-.036, depth);
  }
`;
const fragmentShader = `#version 300 es
  precision highp float;
  uniform float fade, finish, form;
  out vec4 frag;

  in vec3 worldPos;
  in vec2 coord;
  in vec3 rib, tangent;
  uniform float time, travel;
  float shine(float x, float width){ return exp2(-x*x/(width*width)); }
  vec3 studio(vec3 r, float s, float phase){
    float y = r.y - .32*r.x + .28*sin(12.56637*s + phase);
    float x = r.x + .24*r.z;
    vec3 col = vec3(.018,.02,.045);
    col += vec3(.25,.27,.46)*shine(y-.2,.38);
    col += vec3(.16,.28,.94)*shine(y+.46,.23);
    col += vec3(.97,.99,1.15)*shine(y-.48,.081);
    col += vec3(.43,.62,1.)*shine(y-.67,.04);
    col += vec3(.56,.29,.87)*shine(x+.54,.18)*smoothstep(-.6,.65,r.z);
    col += vec3(.74,.83,1.)*shine(x-.78,.1);
    col += vec3(1.,.49,.14)*shine(y+.76,.08);
    col += vec3(.73,.21,.15)*shine(y+.7,.15)*smoothstep(-.8,.75,x);
    col += vec3(.97,.93,.94)*shine(x+.79,.029);
    return col;
  }
  void main(){
    vec3 n = normalize(cross(tangent,rib));
    vec3 v = normalize(-worldPos);
    vec3 b = normalize(rib);
    float s = coord.y;
    float lines = coord.x*(form > 1.5 ? 64. : 112.);
    float aa = 1. - smoothstep(.15,.58,fwidth(lines));
    float wave = 6.283185*lines;
    float phase = .4*time + travel;
    float edge = pow(1.-abs(dot(n,v)),2.);
    // Smooth glass between the flutes. A second, displaced reflection
    // and a spectral rim bring light into the shadow side of each fold.
    float depth = smoothstep(-5.1,-2.35,worldPos.z);
    float flutes = aa*(.65+.35*smoothstep(.0,.8,abs(dot(n,v))));
    vec3 micro = normalize(n+b*(.078*flutes*sin(wave)));
    vec3 col = studio(reflect(-v,micro),s,phase);
    float bend = dot(refract(-v,n,.69), vec3(.56,.8,.38));
    vec3 film = .52+.48*cos(vec3(4.3,2.2,.0)+bend*8.+s*18.84956+phase);
    col *= .88 - flutes*(.15+.20*cos(wave)+.08*cos(2.*wave));
    col += (.04+.26*col)*flutes*shine(sin(wave*.5-.85),.19);
    col += (.03+.21*edge+.25*shine(bend+.65,.064))*film;
    col += vec3(.56,.77,1.) * (.38*edge+.72*shine(edge-.72,.065));
    col *= .4+.49*depth;
    float luma = dot(col,vec3(.24,.64,.12));
    if (finish > 1.5) col = luma*vec3(.98,1.,1.04);
    else if (finish > .5) col = mix(vec3(.01,.03,.06),vec3(.33,.97,.8),luma)
      + vec3(.08,.16,.42)*col.b + vec3(.36,.12,.03)*col.r*col.r;
    float visibility = form > .5 ? fade : fade*smoothstep(0.,.18,s)*(1.-smoothstep(.83,1.,s));
    frag=vec4(col*visibility,visibility);
  }
`;

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(message ?? "Ribbon shader failed");
  }
  return shader;
}

export function createRibbon(gl: WebGL2RenderingContext) {
  const canvas = gl.canvas;
  const program = gl.createProgram()!;
  for (const [type,source] of [[gl.VERTEX_SHADER,vertexShader],[gl.FRAGMENT_SHADER,fragmentShader]] as const) {
    const shader = compile(gl,type,source);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "Ribbon link failed");
  gl.useProgram(program);
  let selected: Shape | undefined;
  let count = 0;
  const flight = createFlight();
  const vertexBuffer = gl.createBuffer(), indexBuffer = gl.createBuffer();
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
  function select(shape: Shape) {
    const { vertices, indices } = sweep(shape);
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    count = indices.length;
    selected = shape;
  }
  ["center","axis","side","dcenter","daxis","dside","uv"].forEach((name,i) => {
    const loc = gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,i===6 ? 2 : 3,gl.FLOAT,false,80,i*12);
  });
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  const loc = (name: string) => gl.getUniformLocation(program,name);
  const u = { time:loc("time"), travel:loc("travel"), projection:loc("projection"),
    aperture:loc("aperture"), offset:loc("offset"), rotation:loc("rotation"), form:loc("form"), scale:loc("scale"), finish:loc("finish"), fade:loc("fade") };
  let aspect = 1;
  function resize(width: number, height: number, ratio = window.devicePixelRatio) {
    aspect = width / height;
    const density = Math.min(ratio, 2, Math.sqrt((aspect < .9 ? 1050000 : 1850000) / (width*height)));
    const w = Math.round(width*density), h = Math.round(height*density);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0,0,w,h);
  }

  function draw(time: number, travel: number, x=0, y=0, palette: Palette="prism", shape: Shape="ribbon", opacity=1) {
    if (selected !== shape) select(shape);
    gl.uniform1f(u.form,shape === "ribbon" ? 0 : shape === "halo" ? 1 : 2);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(u.time,time);
    gl.uniform1f(u.finish,palette==="tide" ? 1 : palette==="silver" ? 2 : 0);

    flight(aspect,time,travel,x,y,shape,layer => {
      gl.uniform2f(u.projection,layer.focal/aspect,layer.focal);
      gl.uniform3f(u.offset,layer.x,layer.y,layer.z);
      gl.uniform1f(u.travel,layer.phase);
      gl.uniformMatrix3fv(u.rotation,false,layer.rotation);
      gl.uniform1f(u.scale,layer.scale);
      gl.uniform1f(u.aperture,layer.aperture);
      gl.uniform1f(u.fade,layer.fade*opacity);
      gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
    });
  }
  return {
    renderer: "webgl2", resize, draw,
    dispose() {
      gl.deleteVertexArray(vao);
      gl.deleteBuffer(indexBuffer);
      gl.deleteBuffer(vertexBuffer);
      gl.deleteProgram(program);
    },
  };
}
