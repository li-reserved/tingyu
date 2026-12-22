// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026 Deskland authors. See NOTICE and LICENSE.
// Adapted by Tingyu, 2026-12-21: animated terrain growth, isolated renderer, Mac timing, layout,
// responsive WebGL sizing, safe areas and additional landscape effects.
function createMeadowGL(cv,worldWidth,initialSeed) {
'use strict'
const TASKBAR=0, STEP=5, MORPH_MS=1220;
const WALL=true, PREVIEW=false;
let icons=[],seed=initialSeed,clockMS=0
const innerWidth=worldWidth,innerHeight=900
const rand=mulberry32(seed)
const P = {
  sigma: 72, warp: 40, edge: 10, cover: 0.3, flow: 1, grain: 1, quality: 2,   // quality 2：按屏幕的实际像素画（150% 缩放时不再放大发糊）
  debug: false, snap: true, cap30: true,
  showBoy: 1, showCat: 1, adaptive: 1,
};
function hash2(x, y, k = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed + k, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y, k = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, k), b = hash2(ix + 1, iy, k), c = hash2(ix, iy + 1, k), d = hash2(ix + 1, iy + 1, k);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function fbm(x, y, k = 0) {
  let a = 0.5, s = 0;
  for (let i = 0; i < 4; i++) { s += a * vnoise(x, y, k + i * 7); x = x * 2.03 + 17.1; y = y * 2.03 + 17.1; a *= 0.5; }
  return s;
}
function tileNoise(x, y, px, py, k) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const m = (v, p) => ((v % p) + p) % p;
  const x0 = m(ix, px), x1 = m(ix + 1, px), y0 = m(iy, py), y1 = m(iy + 1, py);
  const a = hash2(x0, y0, k), b = hash2(x1, y0, k), c = hash2(x0, y1, k), d = hash2(x1, y1, k);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
function tileFbm(u, v, periods, k) {
  let s = 0, w = 0.5, tw = 0;
  for (let i = 0; i < periods.length; i++) { s += w * tileNoise(u * periods[i], v * periods[i], periods[i], periods[i], k + i * 13); tw += w; w *= 0.5; }
  return s / tw;
}
function makeNoiseImage() {
  const S = 256, d = new Uint8Array(S * S * 4);
  const chans = [[8, 16, 32, 64], [8, 16, 32, 64], [8, 16, 32], [16, 32, 64, 128]];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = (y * S + x) * 4;
    for (let c = 0; c < 4; c++) {
      let n = tileFbm(u, v, chans[c], 100 + c * 50);
      d[i + c] = Math.min(Math.max((n - 0.5) * 1.9 + 0.5, 0), 1) * 255;
    }
  }
  return { S, d };
}

/* ======================================================================
   陆地场（CPU）：s = 到海岸的有符号距离（<0 陆地）
   ====================================================================== */
let W = innerWidth, H = innerHeight, Gw = 1, Gh = 1, NZ = null;
function buildNoise() {
  const N = Gw * Gh;
  NZ = { wx: new Float32Array(N), wy: new Float32Array(N) };
  for (let gy = 0; gy < Gh; gy++) for (let gx = 0; gx < Gw; gx++) {
    const i = gy * Gw + gx, x = gx * STEP, y = gy * STEP;
    NZ.wx[i] = fbm(x * 0.0028, y * 0.0028, 1) - 0.47;
    NZ.wy[i] = fbm(x * 0.0028, y * 0.0028, 2) - 0.47;
  }
}
let fieldMs = 0;
function computeField(rects) {
  const t0 = performance.now();
  const N = Gw * Gh, f1 = new Float32Array(N);
  // Also record the exact, unwarped widget/icon footprint. Even the smallest
  // radius and the most distorted shoreline must support the item's edges.
  const footprint = new Float32Array(N).fill(1e4);
  const sig = P.sigma, is1 = 1 / (sig * sig);
  const wa = P.warp * 2.2, wmax = wa * 0.5;
  for (const r of rects) {
    const R = 5.5 * sig + Math.max(r.hw, r.hh) * 0.5 + wmax;
    const gx0 = Math.max(0, Math.floor((r.cx - R) / STEP)), gx1 = Math.min(Gw - 1, Math.ceil((r.cx + R) / STEP));
    const gy0 = Math.max(0, Math.floor((r.cy - R) / STEP)), gy1 = Math.min(Gh - 1, Math.ceil((r.cy + R) / STEP));
    const chw = r.hw * 0.5, chh = r.hh * 0.5;
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
      const i = gy * Gw + gx;
      const x = gx * STEP, y = gy * STEP;
      const qx = x + NZ.wx[i] * wa, qy = y + NZ.wy[i] * wa;
      const u = Math.max(0,Math.abs(x-r.cx) - r.width/2 + 10);
      const v = Math.max(0,Math.abs(y-r.cy) - r.height/2 + 10);
      const keep = Math.sqrt(u*u+v*v) - 10 - 60;
      if (keep<footprint[i]) footprint[i]=keep;
      let dx = Math.abs(qx - r.cx) - chw, dy = Math.abs(qy - r.cy) - chh;
      if (dx < 0) dx = 0; if (dy < 0) dy = 0;
      f1[i] += Math.exp(-(dx * dx + dy * dy) * is1);
    }
  }
  // 下限 = 计算范围边缘处的贡献值：范围内外算出的"离岸距离"一致，深海不会出现方框状的接缝
  const c0 = Math.sqrt(-Math.log(0.35)), s = new Float32Array(N), fMin = Math.exp(-30);
  for (let i = 0; i < N; i++) {
    const g = Math.log(Math.max(f1[i], fMin));
    s[i] = sig * (Math.sqrt(Math.max(-g, 0)) - c0) - sig * 0.6 * Math.max(g, 0);
    const join = Math.max(0, 36-Math.abs(s[i]-footprint[i]));
    s[i] = Math.min(footprint[i],s[i])-join*join/144;
  }
  fieldMs = performance.now() - t0;
  return { s };
}
function sampleArr(a, x, y) {
  const fx = Math.min(Math.max(x / STEP, 0), Gw - 1.001), fy = Math.min(Math.max(y / STEP, 0), Gh - 1.001);
  const ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, i = iy * Gw + ix;
  return (a[i] * (1 - tx) + a[i + 1] * tx) * (1 - ty) + (a[i + Gw] * (1 - tx) + a[i + Gw + 1] * tx) * ty;
}

/* ======================================================================
   着色器
   ====================================================================== */
const VS = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FS = `#version 300 es
precision highp float;
uniform sampler2D uNoise, uFA, uFB;
uniform vec2 uRes, uGrid;
uniform float uScale, uSeed, uStep, uMix, uTime, uDebug, uEdge;
#ifdef MEADOW_ACTOR
uniform sampler2D uActor, uActorShadow;
uniform vec4 uActorRect;
#endif
#ifdef MEADOW_CAT
uniform sampler2D uCat;
uniform vec4 uCatRect;
uniform vec2 uCatShadow;
uniform float uCatTail;
#endif
uniform highp sampler2D uCirc;   // 云的圆（CPU 算好、按格子分好）：每格最多 CIRC_K 个，(x, y, 半径, 色调)，半径 0 = 没有了
uniform vec2 uCGrid;             // 格子数
uniform float uCellG;            // 格子大小（px）
out vec4 o;

// ---- 调色板 ----
const vec3 G_LIGHT = vec3(0.76, 0.83, 0.52), G_MID = vec3(0.62, 0.75, 0.42);  // 草地：浅的黄绿 / 绿（大块水彩晕染）
const vec3 G_DEEP = vec3(0.52, 0.68, 0.36);                                   // 草地里颜色深一点的几片
const vec3 INK = vec3(0.24, 0.38, 0.18);                                      // 画草的墨绿短线
const vec3 SHADOW = vec3(0.56, 0.66, 0.52);                                   // 云影：把草地压成深绿
const vec3 CLOUD_HI = vec3(1.0, 1.0, 0.99);                                   // 云：朝光外沿的亮白
const vec3 CLOUD_BODY = vec3(0.90, 0.93, 0.96), CLOUD_SH = vec3(0.80, 0.85, 0.90); // 云：主体 / 偏暗的圆（比大海主题少一些蓝；主体不能太白，白色的图标文字要看得清）
const vec2 LIGHT = vec2(-0.6, -0.8);                                          // 太阳在左上方
const vec2 SHADOW_OFF = vec2(115.0, 156.0);                                    // 云影落在右下方，离云远 → 云飘得高
const int CIRC_K = 36;

float hash2(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float ss(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
vec4 N(vec2 p, float scale) { return texture(uNoise, p / scale + uSeed * 0.013); }
float fieldS(sampler2D t, vec2 p) { return texture(t, (p / uStep + 0.5) / uGrid).r; }
float growingField(vec2 p) {
  float b = fieldS(uFB,p);
  if (uMix >= 1.0) return b;
  float a = fieldS(uFA,p), d = abs(b-a), v = 1.0-uMix;
  return b < a ? b+d*v/(1.0+d*uMix/23.0) : a+d*uMix/(1.0+d*v/74.0);
}
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }

// 到云的距离（<0 在云里）：图标周围云团的主体 + 自己格子里的圆（和天空主题同一套）
// front = true 时顺便找出盖住这个点、圆心最靠下（最前面）的那个圆：fc = (圆心 x, y, 半径, 色调)
float cloudDist(vec2 q, bool front, inout vec4 fc) {
  float sF = growingField(q);
  float d = sF - uEdge + 0.6 * 95.0;                                              // 主体：把圆之间的缝填上
  ivec2 cell = ivec2(floor(q / uCellG)) + 4;                                      // 格子比屏幕左、上多 4 格（右下方的云影要用到），右、下多 3 格
  if (cell.x < 0 || cell.y < 0 || float(cell.x) >= uCGrid.x || float(cell.y) >= uCGrid.y) return d;
  for (int k = 0; k < CIRC_K; k++) {
    vec4 c = texelFetch(uCirc, ivec2(cell.x * CIRC_K + k, cell.y), 0);
    if (c.z <= 0.0) break;
    float di = length(q - c.xy) - c.z;
    d = smin(d, di, 6.0);
    if (front && di < 0.0 && c.y > fc.y) fc = c;
  }
  return d;
}
float cloudDist(vec2 q) { vec4 fc = vec4(0.0, -1e9, 0.0, 0.0); return cloudDist(q, false, fc); }

// 到一段线的距离
float segD(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }

// 画草的短线：每个 12×6 的格子里最多一笔，方向跟着大片区域走（一片片平行的排线），疏密也跟着区域变（有的地方密、有的地方空）
// 只看自己的格子和上下两格（一笔不会伸出左右的格子）
float grassInk(vec2 p) {
  const vec2 G = vec2(12.0, 6.0);
  vec2 c0 = floor(p / G);
  float ink = 0.0;
  for (int j = -1; j <= 1; j++) {
    vec2 c = c0 + vec2(0.0, float(j));
    vec2 cp = (c + 0.5) * G;
    float h = hash2(c + 3.1);
    float dens = 0.75 * ss(0.42, 0.72, N(cp, 900.0).r) * ss(0.35, 0.6, N(cp + 50.0, 380.0).g) + 0.02;   // 一片片、一簇簇地画，中间留空
    if (h > dens) continue;
    float ang = (N(cp, 1400.0).g - 0.5) * 0.7 + (hash2(c + 7.7) - 0.5) * 0.3;    // 以接近水平为主，一片里的线大致平行
    float len = 2.5 + 3.0 * hash2(c + 1.9);                                      // 半长 2.5~5.5px
    vec2 ctr = cp + (vec2(hash2(c + 4.3), hash2(c + 5.9)) - 0.5) * vec2(2.0, 3.0);
    vec2 dir = vec2(cos(ang), sin(ang)) * len;
    float d = segD(p, ctr - dir, ctr + dir);
    ink = max(ink, (1.0 - ss(0.2, 0.9, d)) * (0.35 + 0.45 * hash2(c + 9.1)));
  }
  return ink;
}

#ifdef MEADOW_CAT
float catTailMask(vec2 uv) {
  return smoothstep(.635,.665,uv.x)*smoothstep(.715,.75,uv.y);
}
vec4 catColor(vec2 uv) {
  vec2 pivot=vec2(.68,.73),delta=uv-pivot;
  // 尾根固定，越靠尾尖摆幅越大；只变形尾巴，身体和四肢保持原位。
  float angle=-uCatTail*smoothstep(.025,.16,length(delta));
  float c=cos(angle),s=sin(angle);
  vec2 source=pivot+vec2(c*delta.x-s*delta.y,s*delta.x+c*delta.y);
  vec4 body=texture(uCat,uv),tail=texture(uCat,source);
  body.a*=1.-catTailMask(uv);tail.a*=catTailMask(source);
  float alpha=body.a+tail.a;
  return vec4((body.rgb*body.a+tail.rgb*tail.a)/max(alpha,.001),min(alpha,1.));
}
#endif

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uScale - gl_FragCoord.y) / uScale;

  // ---------- 草地：黄绿和绿的大块水彩晕染，几片颜色深一点，左上（向阳）稍亮；纸的颗粒 ----------
  float w1 = N(p, 1900.0).b, w2 = N(p + 311.0, 650.0).g;
  vec3 col = mix(G_MID, G_LIGHT, ss(0.3, 0.75, w1 * 0.7 + w2 * 0.3));
  col = mix(col, G_DEEP, ss(0.45, 0.85, N(p + 977.0, 1300.0).r) * 0.4);       // 阈值放宽：噪声放大很多倍，卡得太陡会出现台阶状的方块
  col *= 1.0 + 0.05 * (0.5 - (p.x + p.y) / (uRes.x + uRes.y));
  col *= 1.0 + (hash2(floor(p * (0.8 * max(uScale, 1.0)))) - 0.5) * 0.035;   // 颗粒按屏幕的实际像素取
  // 画草的墨绿短线
  col = mix(col, INK, grassInk(p) * 0.75);

#ifdef MEADOW_ACTOR
  // 人物、风筝和完整投影都先落在草地上，随后由同一层云影和白云覆盖。
  vec2 actorUV=(p-uActorRect.xy)/uActorRect.zw;
  actorUV.y=1.0-actorUV.y;
  float inActor=step(0.0,actorUV.x)*step(0.0,actorUV.y)*step(actorUV.x,1.0)*step(actorUV.y,1.0);
  vec4 actor=texture(uActor,actorUV);
  float actorShadow=texture(uActorShadow,actorUV).r*inActor;
  col=mix(col,col*SHADOW,actorShadow*0.85);
  col=mix(col,actor.rgb,actor.a*inActor);
#endif

#ifdef MEADOW_CAT
  // 只在猫所在的小矩形内启用这份着色器，猫与贴地阴影同样位于云层之下。
  vec2 catUV=(p-uCatRect.xy)/uCatRect.zw;
  vec2 catShadowUV=(p-uCatShadow-uCatRect.xy)/uCatRect.zw;
  vec4 cat=catColor(catUV);
  float catShadow=catColor(catShadowUV).a;
  float inCat=step(0.,catUV.x)*step(0.,catUV.y)*step(catUV.x,1.)*step(catUV.y,1.);
  float inShadow=step(0.,catShadowUV.x)*step(0.,catShadowUV.y)*step(catShadowUV.x,1.)*step(catShadowUV.y,1.);
  col=mix(col,col*SHADOW,catShadow*inShadow*.78);
  col=mix(col,cat.rgb,cat.a*inCat);
#endif

  // ---------- 云投在草地上的影子（右下方）：一整块深绿 ----------
  float sd = cloudDist(p - SHADOW_OFF);
  col = mix(col, col * SHADOW, ss(3.0, -3.0, sd) * 0.85);

  // ---------- 云：卡通画法（和大海主题一样）——一个个圆合起来，每个圆色调略有不同，
  //            只有朝光（左上）的外轮廓一道亮白，里面没有亮面；边缘干净 ----------
  vec4 fc = vec4(0.0, -1e9, 0.0, 0.0);
  float d = cloudDist(p, true, fc);
  if (d < 1.5) {
    // 往光那边走一小段就出云了 → 这里是朝光的外沿（离外轮廓超过 21px 的地方不用算）
    float hi = d > -21.0 ? ss(-1.0, 1.0, cloudDist(p + LIGHT * 20.0)) : 0.0;
    vec3 cc = fc.y > -1e8 ? mix(CLOUD_BODY, CLOUD_SH, fc.w * 0.6) : mix(CLOUD_BODY, CLOUD_SH, 0.45);
    cc = mix(cc, CLOUD_HI, hi);
    col = mix(col, cc, ss(1.0, -1.0, d));
  }
  if (uDebug > 0.5) col = mix(col, vec3(0.9, 0.15, 0.15), 1.0 - ss(0.0, 1.5, abs(d)));
  o = vec4(col, 1.0);
}`;

/* ======================================================================
   WebGL
   ====================================================================== */
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false})
if(!gl)throw new Error("No WebGL2")
function program(fs) {
  const mk = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); throw new Error(gl.getShaderInfoLog(s)); }
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, mk(gl.VERTEX_SHADER, VS));
  gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
  const U = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name.replace(/\[0\]$/, ''); U[nm] = gl.getUniformLocation(p, nm); }
  return { p, U };
}
const PR = program(FS);
let actorPR = null,catPR = null,catActorPR = null;
gl.bindVertexArray(gl.createVertexArray());

let noiseTex = null;
function buildNoiseTex() {
  const { S, d } = makeNoiseImage();
  noiseTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, noiseTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
}
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
function toHalf(v) {
  f32[0] = v; const x = u32[0];
  const sign = (x >>> 16) & 0x8000, e = ((x >>> 23) & 0xff) - 112, m = x & 0x7fffff;
  if (e <= 0) return sign;
  if (e >= 31) return sign | 0x7c00;
  return sign | (e << 10) | (m >>> 13);
}
// 两张陆地场纹理：from → to 之间插值
const ftex = [null, null];
let fromI = 0, toI = 0, morphT0 = -1e9, morphDur = MORPH_MS, FA = null, FB = null;
function allocField() {
  for (let i = 0; i < 2; i++) {
    if (ftex[i]) gl.deleteTexture(ftex[i]);
    ftex[i] = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, ftex[i]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, Gw, Gh, 0, gl.RED, gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
}
function uploadField(i, Fd) {
  const d = new Uint16Array(Gw * Gh);
  for (let k = 0; k < d.length; k++) d[k] = toHalf(Fd.s[k]);
  gl.bindTexture(gl.TEXTURE_2D, ftex[i]);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); // R16F 奇数宽度行也按紧凑数据上传
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, Gw, Gh, gl.RED, gl.HALF_FLOAT, d);
}

const iconRects = () => icons.map(ic => ({ width:ic.w, height:ic.h, cx: ic.x + ic.w / 2, cy: ic.y + ic.h / 2, hw: ic.widget?ic.w:ic.w / 2 - 4, hh: ic.widget?ic.h:ic.h / 2 - 2 }));
function commit(fromEmpty = false) {
  const nf = computeField(P.adaptive ? iconRects() : []);
  const target = 1 - toI;
  if (fromEmpty) { FA = computeField([]); uploadField(toI, FA); }
  else if (curMix < 1) { FA = { s: FA.s.map((v, i) => growingDistance(v, FB.s[i], curMix)) }; uploadField(toI, FA); }   // 上一次还没变完：从当前的样子接着变（从上一次的终点开始会跳一下）
  else FA = FB;
  FB = nf;
  uploadField(target, FB);
  fromI = toI; toI = target;
  morphT0 = fromEmpty ? null : clockMS;
  morphDur = P.duration * (fromEmpty ? 1000 : 720);
  curMix = 0;
}
function refresh() {
  FA = FB = computeField(P.adaptive ? iconRects() : []);
  uploadField(toI, FB);
  fromI = toI; morphT0 = -1e9; curMix = 1;
}

/* ======================================================================
   当前的场（图标挪动时在新旧两张之间过渡）
   ====================================================================== */
let curMix = 1;
const curS = (x, y) => {
  if (!FB) return 999;
  const b = sampleArr(FB.s,x,y);
  return curMix === 1 ? b : growingDistance(sampleArr(FA.s,x,y),b,curMix);
};

/* ======================================================================
   云的圆：每帧在 CPU 上算好所有的圆（几百个），按格子分好上传成一张小纹理，着色器只读自己格子里的几个
   - 图标周围的云团：固定的格子里各放一个圆（随机位置、随机大小），圆心要在云团里面，越靠云边圆越小
     → 边全是圆弧；圆的大小各自慢慢呼吸；图标挪动时跟着场平滑地长大 / 缩小
   - 天上的小云：一朵朵完整的云，由大小不一的圆组成（底下一排、上面堆几个，底部较平），整朵随风飘
   ====================================================================== */
const CELL_G = 48, CIRC_K = 36;
let circStats = null, circTex = null, circBuf = null, cgW = 0, cgH = 0;
const rnd1 = (x, y, k) => hash2(x, y, k);                  // 固定的随机数（和换种子一起变）
const skyClouds = [];
let flowT = 0;
function makeSkyCloud(x) {
  const rnd = rand, R = 95 * 1.2;                 // 轮廓大一些（云厚一些，才放得下大圆）；圆的大小还是按 95 算
  // 1) 大致的轮廓：底下一排大圆（中间大、两边小），上面再堆几个 → 底宽上窄的一团
  const n = 3 + Math.floor(rnd() * 3), w = R * (1.0 + n * 0.5);
  const body = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1) - 0.5, r = R * (0.6 - Math.abs(t) * 0.45 + rnd() * 0.12);
    body.push([t * w, -r * 0.55, r]);
  }
  for (let i = 0; i < n - 1; i++) {
    const t = n === 2 ? 0 : i / (n - 2) - 0.5, r = R * (0.55 + rnd() * 0.25);
    body.push([t * w * 0.6 + (rnd() - 0.5) * R * 0.4, -R * (0.5 + rnd() * 0.35), r]);
  }
  if (rnd() < 0.6) body.push([(rnd() - 0.5) * w * 0.3, -R * 1.05, R * (0.4 + rnd() * 0.15)]);
  // 离轮廓边多远（<0 在云里）
  const ciOf = (px, py) => { let d = 1e9; for (const [cx, cy, r] of body) d = Math.min(d, Math.hypot(px - cx, py - cy) - r); return d; };
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [cx, cy, r] of body) { x0 = Math.min(x0, cx - r); x1 = Math.max(x1, cx + r); y0 = Math.min(y0, cy - r); y1 = Math.max(y1, cy + r); }
  // 2) 和图标下方的云一样：每层一张格子、每格随机一个圆，圆心要在轮廓里，越靠边越小；
  //    小圆、很小的圆只长在靠边的一圈，而且要和比它大的圆叠住一截（不会有飘在外面的小点）
  const circles = [];
  const S = 0.62 / 1.2;                                     // 中圆的格子和原来一样大（59px）
  const layer = (G, size, band, bandFn, attach) => {
    for (let gy = Math.floor((y0 - G) / G); gy <= Math.ceil((y1 + G) / G); gy++) for (let gx = Math.floor((x0 - G) / G); gx <= Math.ceil((x1 + G) / G); gx++) {
      const px = (gx + 0.1 + rnd() * 0.8) * G, py = (gy + 0.1 + rnd() * 0.8) * G;
      const ci = ciOf(px, py);
      if (ci > 0 || ci < band) continue;
      let r = G * (size[0] + (size[1] - size[0]) * rnd()) * bandFn(ci);
      if (attach) {
        let att = 0;
        for (const [cx, cy, cr] of circles) att = Math.max(att, sstep(0.2 * r, 0.6 * r, cr + r - Math.hypot(cx - px, cy - py)));
        r *= att;
      }
      r *= sstep(5, 11, r);
      if (r > 0.5) circles.push([px, py, r, rnd()]);
    }
  };
  const Rm = R * S;
  // 大圆：只长在云厚的地方（圆心在轮廓里够深），云里就有几个大圆弧
  const Gb = 90;
  layer(Gb, [0.55, 0.85], -1e9, ci => sstep(-0.2 * Gb, -0.65 * Gb, ci), false);
  layer(Rm, [0.6, 0.95], -1e9, ci => sstep(-0.1 * Rm, -0.7 * Rm, ci), false);
  // 云的深处圆之间不能有缝：轮廓的大圆缩一点垫在底下
  for (const [cx, cy, r] of body) if (r > 0.75 * Rm) circles.push([cx, cy, r - 0.75 * Rm, rnd()]);
  layer(34 * 0.85, [0.5, 0.9], -1.0 * Rm, ci => sstep(-0.05 * Rm, -0.35 * Rm, ci) * (1 - sstep(-0.7 * Rm, -1.0 * Rm, ci)), true);
  layer(24 * 0.85, [0.45, 0.8], -0.6 * Rm, ci => sstep(0, -0.2 * Rm, ci) * (1 - sstep(-0.4 * Rm, -0.6 * Rm, ci)), true);
  const y = 80 + rnd() * (H - TASKBAR - 120);
  return { x, y, circles, v: 0.7 + rnd() * 0.6, grow: 0, hw: Math.max(-x0, x1) + 20 };
}
function stepSkyClouds(dt) {
  flowT += dt * P.flow;                                     // 云自己的时钟：流动速度越快，鼓包呼吸得也越快
  const want = Math.round(P.cover * 10);
  // 数量变少：多出来的慢慢缩小消失；变多：直接在画面里淡入（找一块别的小云不太挤的地方）
  const alive = skyClouds.filter(c => !c.dying);
  for (let i = want; i < alive.length; i++) alive[i].dying = true;
  for (let n = alive.length; n < want; n++) {
    let best = null, bestD = -1;
    for (let k = 0; k < 20; k++) {
      const c = makeSkyCloud(rand() * W);
      const dmin = Math.min(1e9, ...skyClouds.map(o => Math.hypot((o.x - c.x) / 1.6, o.y - c.y)));
      if (dmin > bestD) { bestD = dmin; best = c; }
    }
    skyClouds.push(best);
  }
  for (let i = skyClouds.length - 1; i >= 0; i--) {
    const c = skyClouds[i];
    c.x += P.flow * 10 * c.v * dt;                          // 流动速度 ×1 时约 10px/秒
    c.grow = c.dying ? c.grow - dt * 0.5 : Math.min(1, c.grow + dt / Math.max(.1,(P.duration||2)*.87));
    if (c.grow <= 0) { skyClouds.splice(i, 1); continue; }
    // 飘出画面：从上风那边画面外重新飘进来
    if (c.x - c.hw > W + 50) { const n = makeSkyCloud(-c.hw - 50); n.grow = 1; skyClouds[i] = n; }
  }
}
const sstep = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
let massList = null, massT = -1e9;
function buildMassCircles() {
  const list = [];
  // 图标周围的云团：三层圆（大 / 小 / 很小），每层是一张固定的格子，每格随机放一个圆。
  // 圆的基础大小只看圆心在云团里多深，图标不动就不变；显不显示也按基础大小决定，
  // 最后才乘上很轻（±4%）、很慢（一圈 50~70 秒）的"呼吸" → 圆的大小不会忽大忽小
  const R = 95;
  // big：大圆按格子存起来（用基础大小，不含呼吸），小圆要找得到挨着的大圆
  const big = new Map();
  const layer = (G, k0, size, band, isBig) => {
    if (!FB) return;
    for (let cy = -Math.ceil(2 * R / G); cy <= Math.ceil((H + 2 * R) / G); cy++) for (let cx = -Math.ceil(2 * R / G); cx <= Math.ceil((W + 2 * R) / G); cx++) {
      const ox = rnd1(cx, cy, k0), oy = rnd1(cx, cy, k0 + 1), rr = rnd1(cx, cy, k0 + 2), ph = rnd1(cx, cy, k0 + 3);
      const x = (cx + 0.1 + ox * 0.8) * G, y = (cy + 0.1 + oy * 0.8) * G;
      const ci = curS(x, y) - P.edge;                        // 圆心处离云团边多远（<0 在云团里）
      if (ci > 0 || ci < band[1] - 10) continue;
      let r = G * (size[0] + (size[1] - size[0]) * rr) * band[2](ci);
      // 要和云团连在一起：碰得到主体（主体边在 ci = -0.6R 处），或（小圆）和某个大圆叠住一截
      const gap = ci + 0.6 * R;
      let att = sstep(gap - 4, gap + 12, r);
      if (!isBig) {
        const bx = Math.floor(x / R), by = Math.floor(y / R);
        for (let j = by - 1; j <= by + 1; j++) for (let i = bx - 1; i <= bx + 1; i++) {
          const o = big.get(i + ',' + j);
          if (!o) continue;
          const ov = o[2] + r - Math.hypot(o[0] - x, o[1] - y);        // 叠住了多少
          att = Math.max(att, sstep(0.2 * r, 0.6 * r, ov));
        }
      }
      r *= att;
      r *= sstep(5, 11, r);                                   // 太小的圆慢慢缩没，不留小点
      if (r < 0.5) continue;
      if (isBig) big.set(cx + ',' + cy, [x, y, r]);
      list.push(x, y, r * (1 + 0.04 * Math.sin(flowT * (0.09 + 0.035 * ph) + ph * 6.283)), ph);
    }
  };
  // 大圆：圆心在云团里，越靠云边越小
  layer(R, 1, [0.55, 0.9], [0, -1e9, ci => sstep(-0.15 * R, -0.8 * R, ci)], true);
  // 小圆：靠云边的一圈（再往里会被大圆盖住，看不见）
  layer(34, 11, [0.5, 0.9], [0, -1.0 * R, ci => sstep(-0.05 * R, -0.3 * R, ci) * (1 - sstep(-0.7 * R, -1.0 * R, ci))], false);
  // 很小的圆：贴着云边一圈，让轮廓上的小鼓包更多
  layer(24, 21, [0.45, 0.8], [0, -0.6 * R, ci => sstep(0, -0.15 * R, ci) * (1 - sstep(-0.4 * R, -0.6 * R, ci))], false);
  return list;
}
// 云里的圆在动：每个圆绕着原来的位置慢慢转一个小圈（约 6~15px，大圆动得多一点，一圈 20~30 秒）。
// 相邻的圆大致朝同一个方向走（整团云在轻轻翻动），每个圆再带一点自己的小动作。只动位置、不动大小
const wobX = (x, y, r, ph) => (4.5 + 0.12 * r) * (0.85 * Math.sin(flowT * 0.24 + x * 0.011 + y * 0.004) + 0.3 * Math.sin(flowT * 0.3 + ph * 6.283));
const wobY = (x, y, r, ph) => (4.5 + 0.12 * r) * (0.65 * Math.sin(flowT * 0.2 + y * 0.013 - x * 0.006 + 1.7) + 0.25 * Math.cos(flowT * 0.28 + ph * 6.283));
function uploadCircles(t) {
  gl.activeTexture(gl.TEXTURE3);                            // 用第 3 号纹理单元，不要动到别的纹理
  const gw = Math.ceil(W / CELL_G) + 7, gh = Math.ceil(H / CELL_G) + 7;   // 左、上多 4 格（右下方的云影要用到画面外的云），右、下多 3 格
  if (!circTex || gw !== cgW || gh !== cgH) {
    cgW = gw; cgH = gh;
    if (circTex) gl.deleteTexture(circTex);
    circTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, circTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, gw * CIRC_K, gh);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    circBuf = new Float32Array(gw * CIRC_K * gh * 4);
  }
  // 图标周围云团的圆：只在图标挪动时（场在过渡）每帧重算，平时每 0.5 秒重算一次（呼吸很慢，看不出跳）
  const morphing = curMix < 1 || !massList || massList.W !== W || massList.H !== H;
  if (morphing || t - massT > 0.5) { massList = buildMassCircles(); massList.W = W; massList.H = H; massT = t; }
  const list = massList.slice();
  for (let i = 0; i < list.length; i += 4) {
    const x = list[i], y = list[i + 1], r = list[i + 2], ph = list[i + 3];
    list[i] = x + wobX(x, y, r, ph); list[i + 1] = y + wobY(x, y, r, ph);
  }
  // 天上的小云
  for (const c of skyClouds) {
    const g = c.grow * c.grow * (3 - 2 * c.grow);
    c.circles.forEach(([dx, dy, r, ph], i) => {
      const rb = r * g * (1 + 0.04 * Math.sin(flowT * (0.09 + 0.035 * ph) + ph * 6.283 + i));
      if (rb > 0.5) list.push(c.x + dx + wobX(dx, dy, r, ph), c.y + dy + wobY(dx, dy, r, ph), rb, ph);   // 天上的云：按云自己的坐标算，整朵飘的时候也在轻轻翻动
    });
  }
  // 分到格子里（圆盖到的每个格子都放一份；一个格子放不下就留大的）
  circBuf.fill(0);
  const cnt = new Uint8Array(gw * gh);
  const order = [];
  for (let i = 0; i < list.length; i += 4) order.push(i);
  order.sort((a, b) => list[b + 2] - list[a + 2]);
  for (const i of order) {
    const x = list[i], y = list[i + 1], r = list[i + 2] + 6;
    const x0 = Math.max(0, Math.floor((x - r) / CELL_G) + 4), x1 = Math.min(gw - 1, Math.floor((x + r) / CELL_G) + 4);
    const y0 = Math.max(0, Math.floor((y - r) / CELL_G) + 4), y1 = Math.min(gh - 1, Math.floor((y + r) / CELL_G) + 4);
    for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) {
      const ci = gy * gw + gx;
      const nx = Math.max((gx - 4) * CELL_G, Math.min(x, (gx - 3) * CELL_G)), ny = Math.max((gy - 4) * CELL_G, Math.min(y, (gy - 3) * CELL_G));
      if ((nx - x) * (nx - x) + (ny - y) * (ny - y) > r * r) continue;   // 圆碰不到这个格子
      if (cnt[ci] >= CIRC_K) continue;
      const o = ((gy * gw + gx) * CIRC_K + cnt[ci]++) * 4;
      circBuf[o] = x; circBuf[o + 1] = y; circBuf[o + 2] = list[i + 2]; circBuf[o + 3] = list[i + 3];
    }
  }
  circStats = { circles: list.length / 4, maxPerCell: Math.max(...cnt) };
  gl.bindTexture(gl.TEXTURE_2D, circTex);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gw * CIRC_K, gh, gl.RGBA, gl.FLOAT, circBuf);
}

function mulberry32(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const T0=0;let lastT=0,frameN=0
const ripples=[]
function draw(now) {
  const measure = false, t0 = performance.now();
  // 隐藏男孩时只保留路线状态，小猫仍能独立显示并避开男孩再次出现的路线。
  const boy=typeof prepareMeadowBoy==='function'?prepareMeadowBoy(now,P.showBoy===1):null;
  const actor=P.showBoy===1?boy:null;
  const cat=P.showCat===1&&typeof prepareMeadowCat==='function'?prepareMeadowCat(boy,now):null;
  // 官网不加载人物脚本，沿用原来的草地着色器和开销。
  if(actor&&!actorPR)actorPR=program(FS.replace('#version 300 es','#version 300 es\n#define MEADOW_ACTOR'));
  // 两次绘制共享本帧云数据，不额外重算、上传云团。
  uploadCircles((now - T0) / 1000);
  const render=(renderer,withCat)=>{
    const { p, U } = renderer;
    gl.useProgram(p);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, noiseTex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ftex[fromI]);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, ftex[toI]);
    gl.uniform1i(U.uNoise, 0); gl.uniform1i(U.uFA, 1); gl.uniform1i(U.uFB, 2);
    gl.uniform2f(U.uRes, cv.width / cv._scale, cv.height / cv._scale);   // 和画布的实际像素对齐（innerWidth、innerHeight 是取整过的）
    gl.uniform2f(U.uGrid, Gw, Gh);
    gl.uniform1f(U.uScale, cv._scale);
    gl.uniform1f(U.uSeed, (seed % 997) * 0.37);
    gl.uniform1f(U.uStep, STEP);
    gl.uniform1f(U.uMix, curMix);
    gl.uniform1f(U.uTime, (now - T0) / 1000);
    gl.uniform1f(U.uDebug, P.debug ? 1 : 0);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, circTex); gl.uniform1i(U.uCirc, 3);
    gl.uniform2f(U.uCGrid, cgW, cgH); gl.uniform1f(U.uCellG, CELL_G);
    gl.uniform1f(U.uEdge, P.edge);
    if(actor){
      gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,actor.actor);gl.uniform1i(U.uActor,5);
      gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,actor.shadow);gl.uniform1i(U.uActorShadow,6);
      gl.uniform4f(U.uActorRect,...actor.rect);
    }
    if(withCat){
      gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,cat.texture);gl.uniform1i(U.uCat,8);
      gl.uniform4f(U.uCatRect,...cat.rect);gl.uniform2f(U.uCatShadow,...cat.shadow);
      gl.uniform1f(U.uCatTail,cat.tail);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  render(actor?actorPR:PR,false);
  if(cat){
    if(actor&&!catActorPR)catActorPR=program(FS.replace('#version 300 es','#version 300 es\n#define MEADOW_ACTOR\n#define MEADOW_CAT'));
    if(!actor&&!catPR)catPR=program(FS.replace('#version 300 es','#version 300 es\n#define MEADOW_CAT'));
    const k=cv._scale,[x,y,w,h]=cat.bounds;
    const left=Math.max(0,Math.floor(x*k)),top=Math.max(0,Math.floor(y*k));
    const right=Math.min(cv.width,Math.ceil((x+w)*k)),bottom=Math.min(cv.height,Math.ceil((y+h)*k));
    gl.enable(gl.SCISSOR_TEST);gl.scissor(left,cv.height-bottom,Math.max(0,right-left),Math.max(0,bottom-top));
    try{render(actor?catActorPR:catPR,true);}finally{gl.disable(gl.SCISSOR_TEST);}
  }

}


// 原创草地男孩放风筝：透明人物贴图 + 实时风筝、线和尾带；只接入桌面草地及设置预览。
// 贴图只上传一次，人物与完整投影分别画入小纹理，再由草地合成到云层之下。
let meadowBoyScene = null;
const meadowBoyRunDuration=2,meadowBoyTurnDuration=.22;
function meadowBoyTripPose(elapsed,cycles=4,duration=meadowBoyRunDuration,trip={}) {
  const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  const turn=trip.enter?0:meadowBoyTurnDuration;
  const runEnd=turn+duration,turnBackAt=runEnd+.18;
  const strideLead=trip.enter?0:.07;
  if(elapsed<turn-strideLead){
    const t=Math.max(0,elapsed/turn);
    return {frame:t<.25?3:t<.68?0:3,back:t>=.25,progress:0,running:false,squeeze:1-.2*Math.sin(t*Math.PI),bob:0,done:false};
  }
  if(elapsed<runEnd){
    const runTime=elapsed-turn,stepTime=Math.max(0,runTime+strideLead),plantTime=trip.enter?0:.02;
    // 转身最后 70ms 就开始迈步，转完仅留 20ms 落脚；加速时间不随整段路程拉长。
    const moveTime=Math.max(0,runTime-plantTime),moveDuration=duration-plantTime;
    const accelerate=.16,decelerate=.22;
    const rampIntegral=(t,r)=>{
      if(t>=r)return t-r*.5;
      const u=Math.max(0,t/r);return r*(u*u*u-.5*u*u*u*u);
    };
    const progress=Math.max(0,Math.min(1,(rampIntegral(moveTime,accelerate)-
      rampIntegral(Math.max(0,moveTime-moveDuration+decelerate),decelerate))/
      (moveDuration-(accelerate+decelerate)*.5)));
    const lead=trip.enter?0:.18;
    const phase=(lead*ease(stepTime/.10)+(cycles-lead)*progress)*Math.PI*2;
    const gait=ease(stepTime/.07)*ease((duration-runTime)/.12);
    const squeeze=elapsed<turn?1-.2*Math.sin(elapsed/turn*Math.PI):1;
    return {frame:3,back:true,progress,running:true,squeeze,phase,gait,bob:-(1-Math.cos(phase*2))*.65*gait,done:false};
  }
  if(trip.exit)return {frame:3,back:true,progress:1,running:false,squeeze:1,bob:0,done:true};
  if(elapsed<turnBackAt)return {frame:3,back:true,progress:1,running:false,squeeze:1,bob:0,done:false};
  if(elapsed<turnBackAt+meadowBoyTurnDuration){
    const t=(elapsed-turnBackAt)/meadowBoyTurnDuration;
    return {frame:t<.32?3:0,back:t<.75,progress:1,running:false,squeeze:1-.2*Math.sin(t*Math.PI),bob:0,done:false};
  }
  return {frame:3,back:false,progress:1,running:false,squeeze:1,bob:0,done:true};
}
function meadowBoyRunningRig(activity) {
  const weight=activity.gait||0,phase=activity.phase||0,bob=activity.bob||0;
  const solve=(hip,knee,ankle,offset,front,back,lift,kick)=>{
    const u=((phase/(Math.PI*2)+offset)%1+1)%1;
    const swing=u>=.5,t=swing?(u-.5)*2:u*2;
    // 离地后先屈膝收后脚，再向前送腿；鞋尖随小腿转动，避免像原地抬腿走路。
    const recovery=Math.max(0,(t-.18)/.82);
    const step=swing?recovery*recovery*(3-2*recovery):t;
    const fold=swing?Math.pow(Math.sin(Math.PI*t),2):0;
    const a=swing?back:front,b=swing?front:back;
    const x=a[0]+(b[0]-a[0])*step+kick*fold,y=a[1]+(b[1]-a[1])*step;
    const height=swing?Math.min(fold*lift,Math.max(0,y-5))*weight:0;
    const foot=[ankle[0]+(hip[0]+x-ankle[0])*weight,ankle[1]+(hip[1]+y-ankle[1])*weight-bob];
    foot[1]-=height;
    const upper=Math.hypot(knee[0]-hip[0],knee[1]-hip[1]),lower=Math.hypot(ankle[0]-knee[0],ankle[1]-knee[1]);
    const dx=foot[0]-hip[0],dy=foot[1]-hip[1],raw=Math.hypot(dx,dy);
    const distance=Math.max(Math.abs(upper-lower)+.001,Math.min(upper+lower-.001,raw));
    const ux=dx/Math.max(raw,.001),uy=dy/Math.max(raw,.001);
    foot[0]=hip[0]+ux*distance;foot[1]=hip[1]+uy*distance;
    const along=(upper*upper-lower*lower+distance*distance)/(2*distance);
    const bend=Math.sqrt(Math.max(0,upper*upper-along*along));
    const joint=[hip[0]+ux*along-uy*bend,hip[1]+uy*along+ux*bend];
    return {hip,knee:joint,ankle:foot,angle:-fold*1.05*weight,contact:!swing,lift:height};
  };
  return {
    left:solve([-12,37],[-14,47],[-15,57],0,[-7.5,8.5],[1.4,19],19,9),
    right:solve([14,35],[18,44],[21,51],.5,[.5,7.2],[7,15.8],16,5),
    arm:-Math.sin(phase)*.42*weight,
    // 持线轮的右臂跟着步频小幅前后摆，和空着的左臂相反，仍保持抬起。
    reelArm:(Math.sin(phase)*.26+Math.sin(phase*2)*.035)*weight
  };
}
function meadowBoyGroundPose(activity,rig,pose) {
  let feet,soles;
  if(activity.running){
    const heel=(leg,offset)=>{
      const c=Math.cos(leg.angle),s=Math.sin(leg.angle);
      return [leg.ankle[0]+c*offset[0]-s*offset[1],leg.ankle[1]+s*offset[0]+c*offset[1]+activity.bob-10];
    };
    soles=[heel(rig.left,[-.52,15.94]),heel(rig.right,[-3.42,15.63])];
    feet=soles.map((p,i)=>[p[0],p[1]+(i?rig.right.lift:rig.left.lift)]);
  }else if(activity.back){
    const rest=activity.frame===0?[[-10.06,78.11],[23.76,72.66]]:[[-15.52,72.94],[17.58,66.63]];
    feet=rest.map(p=>[p[0]*activity.squeeze,p[1]+activity.bob-10]);soles=feet;
  }else{
    feet=[[-22.5*activity.squeeze,72.0],[37.8*activity.squeeze,63.3]];
    soles=feet.map((p,i)=>[p[0]+(i?1:-1)*pose.legs[i]*.24*activity.squeeze,p[1]-pose.legs[i]]);
  }
  // 通过两只鞋的地面位置定义投影基线，支撑脚与完整人影在同一点相接。
  // 跑步沿用斜背面站姿的地面倾角，避免抬起的鞋越过另一条腿时投影突然伸长。
  const dx=feet[1][0]-feet[0][0],spacing=Math.sign(dx||1)*Math.max(12,Math.abs(dx));
  const slope=activity.running?-.19:Math.max(-.8,Math.min(.5,(feet[1][1]-feet[0][1])/spacing));
  // 后脚收起时两只鞋可能在画面上重叠，仍以实际支撑脚固定投影，避免影子离地。
  const support=activity.running?soles[rig.left.contact?0:1]:null;
  const intercept=support?support[1]-slope*support[0]:(feet[0][1]+feet[1][1]-slope*(feet[0][0]+feet[1][0]))*.5;
  const contacts=feet.map((p,i)=>[p[0],p[1]-.5,activity.running?((i?rig.right:rig.left).contact?1:.22):1]);
  return {line:[slope,intercept],contacts,soles};
}
function meadowBoyRunDestination(from,s,width,height,taskbar) {
  const distance=Math.min(Math.max(165,(height-taskbar)*.27),315);
  // 接近上沿就继续跑出整个人物、风筝与投影，不在边缘停成半截。
  const exit=from.y-distance<116*s+24;
  const y=exit?-610*s-24:from.y-distance;
  // 保留向左斜上方的路线；窄屏接近左边时让路线变陡，避免从侧面消失。
  const x=Math.max(96*s+12,from.x-(from.y-y)*.65);
  return {x,y,exit};
}
function meadowBoyTugPose(age) {
  const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  if(age<0||age>=1.12)return {active:false,reach:0,pull:0};
  const reach=ease(age/.16)*(1-ease((age-.16)/.20));
  const pull=ease((age-.16)/.20)*(1-ease((age-.50)/.62));
  return {active:true,reach,pull};
}
function meadowBoyKiteReaction(reaction,dt,impulse) {
  // 手把线拉紧时给风筝一次冲量，弹性回复与阻尼使它摆过头后逐渐停稳。
  reaction.vx-=100*impulse;reaction.vy-=120*impulse;reaction.spin+=2.8*impulse;
  reaction.vx+=(-18*reaction.x-3.4*reaction.vx)*dt;
  reaction.vy+=(-22*reaction.y-4*reaction.vy)*dt;
  reaction.spin+=(-24*reaction.angle-3.8*reaction.spin)*dt;
  reaction.x+=reaction.vx*dt;reaction.y+=reaction.vy*dt;reaction.angle+=reaction.spin*dt;
}
function meadowBoyWavePull(time,tug) {
  if(tug.active)return 0;
  const wave=Math.max(0,Math.min(1,((time%9)-4)/.6));
  return Math.pow(Math.sin(Math.PI*wave),2);
}
function meadowBoyPose(time,tug={active:false,reach:0,pull:0}) {
  const pull=Math.pow(.5+.5*Math.sin(time*1.35),3);
  const shift=Math.sin(time*1.05);
  const body=[Math.sin(time*.85)*1.7-tug.pull*1.8,Math.sin(time*1.7)*.65-tug.pull*.8];
  const tugOffset=[tug.reach*4-tug.pull*12,tug.reach*3-tug.pull*8];
  // 保持头部朝向，不再左右镜像转头。
  const look=1;
  // 平时保持抬手姿势，每隔九秒快速挥动一次，约 0.6 秒内挥出再收回。
  const reel=-.18+(tug.active?-tug.pull*.22:meadowBoyWavePull(time,tug)*1.14);
  // 素材中右手在线轮下方握柄；端点和抬手部件共用肩关节、角度及拉线位移。
  const angle=reel+.18,c=Math.cos(angle),s=Math.sin(angle);
  const armPoint=(x,y)=>{
    const q=[-21.+c*(x+21.)-s*(y+9.)-tugOffset[0]*.35,
      -9.+s*(x+21.)+c*(y+9.)-tugOffset[1]*.35];
    const py=(q[1]+body[1]*78/170)/(1+body[1]/170);
    return [q[0]+body[0]*(78-py)/170,py];
  };
  const reelHand=armPoint(-49.,-45.5);
  return {
    head:0,
    look,
    nod:Math.sin(time*.9+.4)*1.5,
    reel,
    pull,
    tugOffset,
    body,
    legs:[Math.max(0,shift)*3.8,Math.max(0,-shift)*3.2],
    hand:reelHand.slice(),
    reelHand
  };
}
function drawMeadowBoy(now) {
  return prepareMeadowBoy(now);
}
function prepareMeadowBoy(now,visible=true) {
  if (!meadowBoyScene) meadowBoyScene = createMeadowBoyScene();
  return meadowBoyScene.draw(now,visible);
}
function createMeadowBoyScene() {
  const shader = program(`#version 300 es
precision highp float;
uniform sampler2D uCharacter, uRunSprite;
uniform vec2 uRes, uOffset, uKite, uBody, uLegs, uHand, uReelHand, uTug;
uniform vec4 uPose, uMotion;
uniform vec4 uLeftHipKnee, uRightHipKnee, uRig;
uniform vec2 uLeftAnkle, uRightAnkle, uFootAngles;
uniform vec2 uGround;
uniform vec3 uContactL, uContactR;
uniform vec3 uPlace;
uniform float uScale, uTime, uLook, uShadow, uRunWind, uTension, uKiteRock;
out vec4 o;
vec4 over(vec4 base, vec4 top) {
  float alpha=top.a+base.a*(1.-top.a);
  return vec4((top.rgb*top.a+base.rgb*base.a*(1.-top.a))/max(alpha,.001),alpha);
}
float segment(vec2 p, vec2 a, vec2 b) {
  vec2 v=b-a;return length(p-a-v*clamp(dot(p-a,v)/max(dot(v,v),.001),0.,1.));
}
vec2 turn(vec2 p,float angle) {
  float c=cos(angle),s=sin(angle);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);
}
vec2 bodySpace(vec2 p) {
  return p-uBody*clamp((78.-p.y)/170.,0.,1.);
}
float armMask(vec2 p) {
  float boundary=p.y < -30. ? -38.+(-p.y-30.)*.10 : min(-17.,-38.+(p.y+30.)*.78);
  return (1.-smoothstep(boundary-.45,boundary+.45,p.x))*(1.-smoothstep(0.,3.,p.y));
}
vec4 spriteColor(vec4 color,vec2 p) {
  color.a*=step(-76.,p.x)*step(-95.,p.y)*step(p.x,76.)*step(p.y,85.);
  return color;
}
vec2 spriteUV(vec2 p) {
  return clamp((p+vec2(76.,95.))/vec2(152.,180.),.002,.998);
}
vec2 personSource(vec2 p) {
  vec2 boy=bodySpace(p);
  vec2 rest=boy;
  // 站着交替提脚、挪重心；膝盖往上逐渐固定，裤腿不会被整体拉走。
  float lower=smoothstep(24.,48.,rest.y);
  float right=smoothstep(-4.,9.,rest.x);
  float lift=mix(uLegs.x,uLegs.y,right);
  boy.y+=lift*lower;
  boy.x-=(right*2.-1.)*lift*.24*lower;
  return boy;
}
float ribbon(vec2 p,float offset,float phase) {
  float t=clamp(p.y/108.,0.,1.);
  float gust=sin(t*5.6-uTime*4.8+phase)*uRunWind*9.+sin(t*6.-uTime*7.+phase)*abs(uKiteRock)*12.;
  float center=offset+50.*t+(12.*sin(t*4.8-uTime*1.15+phase)+gust)*t;
  float width=mix(3.4,1.6,t);
  return (1.-smoothstep(width,width+1.,abs(p.x-center)))*step(0.,p.y)*step(p.y,108.);
}
float kiteAngle() {
  return -.23+sin(uTime*.7)*.09+sin(uTime*4.8+.7)*uRunWind*.24+uKiteRock;
}
vec4 kiteColor(vec2 p,vec2 screen) {
  vec4 result=vec4(0.);
  float angle=kiteAngle();
  vec2 delta=p-uKite;
  vec2 q=vec2(cos(angle)*delta.x+sin(angle)*delta.y,-sin(angle)*delta.x+cos(angle)*delta.y);
  vec2 tail=q-vec2(2.,65.);
  result=over(result,vec4(.88,.65,.37,ribbon(tail,0.,0.)));
  result=over(result,vec4(.81,.39,.30,ribbon(tail,8.,.45)));
  result=over(result,vec4(.32,.55,.62,ribbon(tail,16.,.9)));
  float diamond=abs(q.x)/53.+abs(q.y)/70.;
  float coverage=1.-smoothstep(mix(.97,.94,uShadow),mix(1.025,1.07,uShadow),diamond);
  vec3 fabric=q.y<0.?(q.x<0.?vec3(.95,.77,.42):vec3(.88,.43,.33)):
    (q.x<0.?vec3(.94,.77,.44):vec3(.35,.57,.64));
  float grain=fract(sin(dot(floor(screen*1.7),vec2(12.9898,78.233)))*43758.5453);
  fabric*=.97+grain*.06;
  fabric=mix(fabric,vec3(.46,.40,.25),smoothstep(.93,1.0,diamond)*.78);
  float seams=1.-smoothstep(.35,.9,min(abs(q.x),abs(q.y)));
  fabric=mix(fabric,vec3(.98,.92,.71),seams*.65);
  return over(result,vec4(fabric,coverage));
}
vec4 standingBoy(vec2 p,float lod) {
  return spriteColor(textureLod(uRunSprite,(spriteUV(p)+vec2(1.))*.5,lod),p);
}
vec2 boneSource(vec2 p,vec2 sourceA,vec2 sourceB,vec2 posedA,vec2 posedB) {
  vec2 v=posedB-posedA,s=sourceB-sourceA;
  float lengthV=max(length(v),.001),lengthS=max(length(s),.001);
  vec2 axis=v/lengthV,normal=vec2(-axis.y,axis.x),sourceAxis=s/lengthS;
  return sourceA+s*(dot(p-posedA,axis)/lengthV)+vec2(-sourceAxis.y,sourceAxis.x)*dot(p-posedA,normal);
}
float rigMask(vec2 p,float side,float y0,float y1) {
  float xMask=mix(1.-smoothstep(-2.,1.,p.x),smoothstep(2.,5.,p.x),step(0.,side));
  return xMask*smoothstep(y0-.6,y0+.6,p.y)*(1.-smoothstep(y1-.6,y1+.6,p.y));
}
vec4 rigPiece(vec2 source,float side,float y0,float y1,float lod) {
  vec4 color=standingBoy(source,lod);color.a*=rigMask(source,side,y0,y1);return color;
}
vec4 rigJoint(vec2 p,vec2 center,vec3 color,float radius) {
  float d=length(p-center);
  vec4 edge=vec4(.26,.18,.12,1.-smoothstep(radius+.2,radius+.8,d));
  return over(edge,vec4(color,1.-smoothstep(radius-.6,radius,d)));
}
float runnerArmMask(vec2 p) {
  return (1.-smoothstep(-25.,-21.,p.x))*smoothstep(-8.,-3.,p.y)*(1.-smoothstep(29.,31.,p.y));
}
float runnerReelArmMask(vec2 p) {
  // 沿头发与线轮之间的透明缝拆开，摆臂不会带走头发边缘。
  float boundary=p.y < -50. ? 32. : p.y < -43. ? mix(31.,34.,(p.y+50.)/7.) :
    p.y < -34. ? mix(34.,28.,(p.y+43.)/9.) : mix(28.,23.,clamp((p.y+34.)/14.,0.,1.));
  return smoothstep(boundary-.5,boundary+.5,p.x)*(1.-smoothstep(2.,6.,p.y));
}
vec4 runningBoy(vec2 p,vec4 trunk,float lod) {
  vec2 lh=vec2(-12.,37.),lk=vec2(-14.,47.),la=vec2(-15.,57.);
  vec2 rh=vec2(14.,35.),rk=vec2(18.,44.),ra=vec2(21.,51.);
  vec2 leftThigh=boneSource(p,lh,lk,uLeftHipKnee.xy,uLeftHipKnee.zw);
  vec2 leftShin=boneSource(p,lk,la,uLeftHipKnee.zw,uLeftAnkle);
  vec2 leftFoot=la+turn(p-uLeftAnkle,-uFootAngles.x);
  vec2 rightThigh=boneSource(p,rh,rk,uRightHipKnee.xy,uRightHipKnee.zw);
  vec2 rightShin=boneSource(p,rk,ra,uRightHipKnee.zw,uRightAnkle);
  vec2 rightFoot=ra+turn(p-uRightAnkle,-uFootAngles.y);
  // 同一张站立图拆成髋、膝、踝和鞋，连续改变关节位置，避免换图导致比例跳动。
  vec4 left=rigJoint(p,uLeftHipKnee.zw,vec3(.98,.76,.47),3.5);
  left=over(left,rigJoint(p,uLeftAnkle,vec3(.97,.96,.88),2.8));
  left=over(left,rigPiece(leftThigh,-1.,35.5,49.,lod));
  left=over(left,rigPiece(leftShin,-1.,47.,58.5,lod));
  left=over(left,rigPiece(leftFoot,-1.,56.5,74.,lod));
  vec4 right=rigJoint(p,uRightHipKnee.zw,vec3(.98,.76,.47),3.5);
  right=over(right,rigJoint(p,uRightAnkle,vec3(.97,.96,.88),2.8));
  right=over(right,rigPiece(rightThigh,1.,34.5,46.,lod));
  right=over(right,rigPiece(rightShin,1.,44.,53.,lod));
  right=over(right,rigPiece(rightFoot,1.,51.5,68.,lod));
  float cut=max(rigMask(p,-1.,37.,86.),rigMask(p,1.,36.,86.));
  trunk.a*=(1.-cut)*(1.-runnerArmMask(p))*(1.-runnerReelArmMask(p));
  vec2 armSource=vec2(-23.,-5.)+turn(p-vec2(-23.,-5.),-uRig.y);
  vec4 arm=standingBoy(armSource,lod);arm.a*=runnerArmMask(armSource);
  // 围绕右肩转动整段手臂与线轮，和 JS 里的连线端点使用同一变换。
  vec2 reelPivot=vec2(22.,-7.);
  vec2 reelSource=reelPivot+turn(p-reelPivot,-uRig.z);
  vec4 reelArm=standingBoy(reelSource,lod);reelArm.a*=runnerReelArmMask(reelSource);
  vec4 legs=mix(over(left,right),over(right,left),step(uRightAnkle.y,uLeftAnkle.y));
  legs=over(legs,rigJoint(p,vec2(-23.,-5.),vec3(.87,.24,.18),4.5));
  legs=over(legs,rigJoint(p,reelPivot,vec3(.87,.24,.18),5.0));
  return over(over(over(legs,trunk),arm),reelArm);
}
vec4 characterColor(vec2 p) {
  p.x/=uMotion.z;
  vec2 boy=personSource(p),space=bodySpace(p);
  // 直接使用新男孩全身素材；右手本来就在画面左侧，不再镜像人物或拼旧身体。
  vec2 pivot=vec2(-21.,-9.);
  vec2 armSource=pivot+turn(space+uTug*.35-pivot,-(uPose.z+.18));
  float lod=uShadow*2.8;
  vec4 person=spriteColor(textureLod(uCharacter,spriteUV(boy),lod),boy);
  vec4 arm=spriteColor(textureLod(uCharacter,spriteUV(armSource),lod),armSource);
  person.a*=1.-armMask(boy);
  arm.a*=armMask(armSource);
  // 肩关节留在手臂后面，挥手和拉线时袖口不会断开。
  vec4 shoulder=rigJoint(space,pivot,vec3(.90,.22,.16),5.0);
  vec4 front=over(over(person,shoulder),arm);
  vec2 runPoint=p-vec2(0.,uMotion.w-10.);
  vec2 cell=vec2(mod(uMotion.x,2.),floor(uMotion.x*.5));
  vec4 back=spriteColor(textureLod(uRunSprite,(spriteUV(runPoint)+cell)*.5,lod),runPoint);
  back=mix(back,runningBoy(runPoint,back,lod),uRig.x);
  return mix(front,back,uMotion.y);
}
void main() {
  vec2 screen=uOffset+vec2(gl_FragCoord.x/uScale,uRes.y-gl_FragCoord.y/uScale);
  vec2 p=(screen-uPlace.xy)/uPlace.z;
  // 投影经过当前鞋底的地面位置，保持向右下的光向，不再使用固定的离地偏移。
  float sy=(p.y-uGround.x*p.x-uGround.y)/(uGround.x*.46-.64);
  vec2 projected=vec2(p.x+.46*sy,uGround.x*(p.x+.46*sy)+uGround.y+sy);
  vec2 personPoint=mix(p,projected,uShadow);
  vec4 person=characterColor(personPoint);
  // 风筝较高：整只风筝与三条尾带一起投影，方向和云影一致。
  vec4 kite=kiteColor(p-uShadow*vec2(98.,134.),screen);
  vec2 hand=uHand,attach=uKite+turn(vec2(-41.,-16.),kiteAngle());
  vec2 control=mix(hand,attach,.5)+vec2(-13.+sin(uTime*.8)*6.,18.)*(1.-uTension*.85);
  float line=1e5;vec2 previous=hand;
  for(int i=1;i<=6;i++) {
    float t=float(i)/6.;vec2 point=mix(mix(hand,control,t),mix(control,attach,t),t);
    line=min(line,segment(p,previous,point));previous=point;
  }
  // 线从高举的线轮伸出，经过人物前方时仍可见，避免看起来从头或脚处起线。
  vec4 result=over(kite,person);
  result=over(result,vec4(.94,.92,.77,(1.-smoothstep(.4,1.1,line))*.94));
  float contactL=(1.-smoothstep(.65,1.15,length((p-uContactL.xy)/vec2(7.,2.6))))*uContactL.z;
  float contactR=(1.-smoothstep(.65,1.15,length((p-uContactR.xy)/vec2(7.,2.6))))*uContactR.z;
  float silhouette=max(max(person.a,kite.a),max(contactL,contactR));
  o=mix(result,vec4(vec3(silhouette),1.),uShadow);
}`);
  const texture=gl.createTexture(),runTexture=gl.createTexture();
  const framebuffer=gl.createFramebuffer(),layers=[gl.createTexture(),gl.createTexture()];
  let targetWidth=0,targetHeight=0;
  let ready=0,position=null,target=null,signature='',lastCheck=-Infinity,previousTime=null,time=0;
  let trip=null,nextRunAt=7,kitePosition=null,lastScale=0,returnAt=null;
  let nextPullAt=2.2,pullStarted=-Infinity,lastLinePull=0;
  const kiteReaction={x:0,y:0,vx:0,vy:0,angle:0,spin:0};
  const startTrip=(from,to,s,flags={})=>{
    const distance=Math.hypot(to.x-from.x,to.y-from.y);
    const cycles=Math.max(2,Math.round(distance/(s*80)));
    return {start:time,from:{...from},to:{x:to.x,y:to.y},
      // 长路程增加迈步次数，保留清楚的收腿动作，不靠加快步频赶完。
      duration:Math.max(meadowBoyRunDuration,distance/55,cycles*.52),cycles,...flags};
  };
  function loadSprite(path,unit,targetTexture,size=384){
    const image=new Image();
    image.onload=()=>{
      const sprite=document.createElement('canvas');sprite.width=sprite.height=size;
      sprite.getContext('2d').drawImage(image,0,0,size,size);
      gl.activeTexture(unit);gl.bindTexture(gl.TEXTURE_2D,targetTexture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sprite);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      ready++;
    };
    image.onerror=()=>console.warn('草地放风筝人物素材加载失败：'+path);
    tingImage(image,path.split('/').pop());
  }
  loadSprite('open/assets/meadow-kite-boy-level-face.png',gl.TEXTURE4,texture);
  loadSprite('open/assets/meadow-kite-boy-diagonal-run.png',gl.TEXTURE7,runTexture,768);
  const choosePosition=(s)=>{
    let best=null,bestScore=Infinity;
    const candidates=[];
    if(position)candidates.push({...position});
    for(const fy of [.48,.38,.58,.28])for(const fx of [.50,.62,.38,.70,.28])candidates.push({x:W*fx,y:(H-TASKBAR)*fy});
    const preferred=position||{x:W*.5,y:(H-TASKBAR)*.48};
    for(const candidate of candidates){
      if(candidate.x-96*s<12||candidate.x+612*s>W-12||candidate.y-116*s<12||candidate.y+610*s>H-TASKBAR-12)continue;
      const score=Math.hypot(candidate.x-preferred.x,candidate.y-preferred.y)*.01;
      if(score<bestScore){best=candidate;bestScore=score;}
    }
    return best||{x:W*.48,y:(H-TASKBAR)*.40};
  };
  return {draw(now,visible=true){
    if(ready<2)return null;
    const dt=previousTime===null?0:Math.min(.05,Math.max(0,(now-previousTime)/1000));previousTime=now;time+=dt;
    const s=Math.max(.24,Math.min(1.25,W/1379,(H-TASKBAR)/1141))*.35;
    if(now-lastCheck>500){
      lastCheck=now;
      // 移动或增删图标不会打断人物跑步，仅在画面尺寸变化时重新定位。
      const next=[W,H,TASKBAR].join(',');
      if(signature!==next){
        signature=next;target=choosePosition(s);
        if(trip)trip={start:time-(meadowBoyTurnDuration+meadowBoyRunDuration),from:{...position},to:{...position},after:target};
        nextRunAt=time+7;
      }
    }
    if(returnAt!==null){
      if(time<returnAt)return null;
      // 在整个画面之外换到下方，重新跑入时人物、牵线和风筝一起连续出现。
      position={x:Math.max(96*s+12,Math.min(W*.70,W-612*s-12)),y:H+116*s+24};
      const y=(H-TASKBAR)*.70;
      const destination={x:Math.max(96*s+12,position.x-(position.y-y)*.65),y};
      target={...destination};trip=startTrip(position,destination,s,{enter:true});
      kitePosition=null;returnAt=null;pullStarted=-Infinity;lastLinePull=0;
      Object.keys(kiteReaction).forEach(key=>kiteReaction[key]=0);
    }
    if(!position)position={...target};
    if(!trip){
      const move=1-Math.exp(-dt*.7);position.x+=(target.x-position.x)*move;position.y+=(target.y-position.y)*move;
      if(time>=nextRunAt&&Math.hypot(position.x-target.x,position.y-target.y)<2){
        const destination=meadowBoyRunDestination(position,s,W,H,TASKBAR);
        trip=startTrip(position,destination,s,{exit:destination.exit});
        pullStarted=-Infinity;
      }
    }
    const activity=trip?meadowBoyTripPose(time-trip.start,trip.cycles,trip.duration,trip):meadowBoyTripPose(6);
    if(trip){
      position.x=trip.from.x+(trip.to.x-trip.from.x)*activity.progress;
      position.y=trip.from.y+(trip.to.y-trip.from.y)*activity.progress;
      if(activity.done){
        if(trip.exit){trip=null;returnAt=time+6;return null;}
        target=trip.after||{...position};trip=null;nextRunAt=time+18;nextPullAt=Math.max(nextPullAt,time+2.2);
      }
    }
    const waveTime=time%9;
    if(!trip&&!activity.back&&time>=nextPullAt&&nextRunAt-time>3.6&&(waveTime<2.8||waveTime>5)){
      pullStarted=time;nextPullAt=time+7.8;
    }
    const tug=meadowBoyTugPose(time-pullStarted);
    // 快速挥动持线手和专门拉线共用反馈，避免手先动、等下一次拉线才带动风筝。
    const linePull=activity.back?0:Math.max(tug.pull,meadowBoyWavePull(time,tug));
    meadowBoyKiteReaction(kiteReaction,dt,Math.max(0,linePull-lastLinePull));lastLinePull=linePull;
    // 跑动时平滑加强横向摆幅，起跑、停步后逐渐恢复平时的轻摆。
    const runWind=activity.running?Math.sin(Math.PI*activity.progress):0;
    const gust=(Math.sin(time*4.8)*60+Math.sin(time*7.1)*8)*runWind;
    const baseKx=215+Math.sin(time*.72)*21+Math.sin(time*1.23)*5+gust,baseKy=205+Math.sin(time*.49+.6)*10;
    const desiredKite={x:position.x+baseKx*s,y:position.y+baseKy*s};
    if(!kitePosition||lastScale!==s)kitePosition={...desiredKite};lastScale=s;
    const follow=1-Math.exp(-dt/0.23);
    kitePosition.x+=(desiredKite.x-kitePosition.x)*follow;kitePosition.y+=(desiredKite.y-kitePosition.y)*follow;
    // 拉紧的位移同帧传到风筝，绕开跟随位置的缓动；松手后保留弹性摆动。
    const kx=baseKx+Math.max(-30,Math.min(32,(kitePosition.x-desiredKite.x)/s))+kiteReaction.x-linePull*10;
    const ky=baseKy+Math.max(-30,Math.min(32,(kitePosition.y-desiredKite.y)/s))+kiteReaction.y-linePull*12;
    const kiteRock=kiteReaction.angle+linePull*.10;
    const pose=meadowBoyPose(time,tug);
    const rig=meadowBoyRunningRig(activity);
    const ground=meadowBoyGroundPose(activity,rig,pose);
    if(activity.back){
      // 斜背面各帧的握线手位置，连线随转身和跑步动作一起移动。
      const grip=[[44,-23],[37,-23],[49,-25],[37,-23]][activity.frame];
      const angle=activity.running?rig.reelArm:0,c=Math.cos(angle),sn=Math.sin(angle);
      pose.hand=[(22+c*(grip[0]-22)-sn*(grip[1]+7))*activity.squeeze,
        -7+sn*(grip[0]-22)+c*(grip[1]+7)-10+activity.bob];
      pose.reelHand=pose.hand.slice();
    }else{
      pose.hand[0]*=activity.squeeze;pose.reelHand[0]*=activity.squeeze;
    }
    const state={time,position:{...position},layout:signature,routeTarget:trip?trip.to:target,kite:{x:position.x+kx*s,y:position.y+ky*s},...activity,wind:runWind,runner:rig,ground,tug,linePull,kiteReaction:{...kiteReaction}};
    if(!visible)return {state};
    const k=cv._scale,left=Math.floor((position.x-96*s)*k)-1,top=Math.floor((position.y-116*s)*k)-1;
    const width=Math.ceil(708*s*k)+2,height=Math.ceil(726*s*k)+2;
    if(width!==targetWidth||height!==targetHeight){
      targetWidth=width;targetHeight=height;
      gl.activeTexture(gl.TEXTURE6);
      for(const layer of layers){
        gl.bindTexture(gl.TEXTURE_2D,layer);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);gl.viewport(0,0,width,height);
    gl.useProgram(shader.p);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,runTexture);gl.uniform1i(shader.U.uRunSprite,7);
    gl.uniform1i(shader.U.uCharacter,4);gl.uniform2f(shader.U.uRes,width/k,height/k);
    gl.uniform2f(shader.U.uOffset,left/k,top/k);
    gl.uniform3f(shader.U.uPlace,position.x,position.y,s);gl.uniform2f(shader.U.uKite,kx,ky);
    gl.uniform4f(shader.U.uPose,pose.head,pose.nod,pose.reel,pose.pull);
    gl.uniform4f(shader.U.uMotion,activity.frame,activity.back?1:0,activity.squeeze,activity.bob);
    gl.uniform4f(shader.U.uRig,activity.running?1:0,rig.arm,rig.reelArm,0);
    gl.uniform4f(shader.U.uLeftHipKnee,...rig.left.hip,...rig.left.knee);gl.uniform2f(shader.U.uLeftAnkle,...rig.left.ankle);
    gl.uniform4f(shader.U.uRightHipKnee,...rig.right.hip,...rig.right.knee);gl.uniform2f(shader.U.uRightAnkle,...rig.right.ankle);
    gl.uniform2f(shader.U.uFootAngles,rig.left.angle,rig.right.angle);
    gl.uniform2f(shader.U.uGround,...ground.line);gl.uniform3f(shader.U.uContactL,...ground.contacts[0]);gl.uniform3f(shader.U.uContactR,...ground.contacts[1]);
    gl.uniform2f(shader.U.uBody,...pose.body);gl.uniform2f(shader.U.uLegs,...pose.legs);gl.uniform2f(shader.U.uHand,...pose.hand);
    gl.uniform2f(shader.U.uTug,...pose.tugOffset);gl.uniform1f(shader.U.uTension,linePull);gl.uniform1f(shader.U.uKiteRock,kiteRock);
    gl.uniform2f(shader.U.uReelHand,...pose.reelHand);gl.uniform1f(shader.U.uLook,pose.look);
    gl.uniform1f(shader.U.uScale,k);gl.uniform1f(shader.U.uTime,time);gl.uniform1f(shader.U.uRunWind,runWind);
    const regions=[
      [[-70,25,185,230],[105,140,612,610]],
      [[-90,-110,116,90],[12,-35,205,260],[12,65,514,476]]
    ];
    try{
      for(let i=0;i<2;i++){
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,layers[i],0);
        gl.disable(gl.SCISSOR_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(shader.U.uShadow,i===0?1:0);
        gl.enable(gl.SCISSOR_TEST);
        // 空白处不执行人物着色器；重叠小块直接覆盖同一结果，不会叠深。
        for(const [x0,y0,x1,y1] of regions[i]){
          const l=Math.max(0,Math.floor((position.x+x0*s)*k)-left-2);
          const r=Math.min(width,Math.ceil((position.x+x1*s)*k)-left+2);
          const t=Math.max(0,Math.floor((position.y+y0*s)*k)-top-2);
          const b=Math.min(height,Math.ceil((position.y+y1*s)*k)-top+2);
          gl.scissor(l,height-b,Math.max(0,r-l),Math.max(0,b-t));
          gl.drawArrays(gl.TRIANGLES,0,3);
        }
      }
    }finally{
      gl.disable(gl.SCISSOR_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);
    }
    return {rect:[left/k,top/k,width/k,height/k],shadow:layers[0],actor:layers[1],state};
  }};
}


// 草地上的小黑猫：贴图只上传一次，位置随种子更换，始终为男孩的整轮路线留空。
let meadowCatScene=null;
function meadowCatSegmentDistance(p,a,b) {
  const dx=b.x-a.x,dy=b.y-a.y;
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));
  return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t);
}
function meadowCatRunLanes(state,width,height,taskbar) {
  const scale=Math.max(.24,Math.min(1.25,width/1379,(height-taskbar)/1141))*.35;
  const lanes=[];
  const add=(a,b)=>{lanes.push([{...a},{...b}]);return b;};
  const finish=from=>{
    for(let i=0;i<64;i++){
      const to=meadowBoyRunDestination(from,scale,width,height,taskbar);
      add(from,to);from=to;if(to.exit)break;
    }
  };
  // 包含正在进行的那一段，以及之后一直跑出上边缘的各段。
  const current=state.routeTarget?add(state.position,state.routeTarget):state.position;
  finish(current);
  // 下方返回后每轮走同一条路线，预留整轮，而非只避开男孩当前的位置。
  const bottom={x:Math.max(96*scale+12,Math.min(width*.70,width-612*scale-12)),y:height+116*scale+24};
  const y=(height-taskbar)*.70;
  const entry={x:Math.max(96*scale+12,bottom.x-(bottom.y-y)*.65),y};
  add(bottom,entry);finish(entry);
  return {lanes,scale};
}
function meadowCatChoosePlace(state,width,height,taskbar,sceneSeed,desktopIcons,cloudSize) {
  const {lanes,scale}=meadowCatRunLanes(state,width,height,taskbar);
  const size=Math.max(28,Math.min(90,Math.min(width/1379,(height-taskbar)/1141)*78))*.578;
  const radius=size*.58,pad=radius+12,clearance=radius+96*scale+14;
  if(width<=pad*2||height-taskbar<=pad*2)return null;
  let randomState=(sceneSeed|0)^0x71a43d25;
  const random=()=>{
    randomState=(randomState+0x6d2b79f5)|0;
    let v=Math.imul(randomState^randomState>>>15,1|randomState);
    v^=v+Math.imul(v^v>>>7,61|v);
    return ((v^v>>>14)>>>0)/4294967296;
  };
  let best=null,bestScore=Infinity;
  for(let i=0;i<337;i++){
    const x=i<256?random():((i-256)%9+.5)/9;
    const y=i<256?random():(Math.floor((i-256)/9)+.5)/9;
    const p={x:pad+x*(width-pad*2),y:pad+y*(height-taskbar-pad*2)};
    const routeDistance=Math.min(...lanes.map(([a,b])=>meadowCatSegmentDistance(p,a,b)));
    if(routeDistance<clearance)continue;
    let score=0;
    for(const icon of desktopIcons){
      const dx=Math.max(icon.x-p.x,0,p.x-icon.x-icon.w);
      const dy=Math.max(icon.y-p.y,0,p.y-icon.y-icon.h);
      score+=Math.max(0,radius+cloudSize+25-Math.hypot(dx,dy));
    }
    if(score<bestScore){best={...p,size,clearance,routeDistance,lanes};bestScore=score;}
    if(score===0)break;
  }
  return best;
}
function meadowCatTailAngle(time,sceneSeed) {
  const period=10+Math.abs(sceneSeed%4),age=(time+Math.abs(sceneSeed%1300)/1000)%period-3;
  if(age<0||age>=1.6)return 0;
  const t=age/1.6;
  // 大部分时间安静躺着，偶尔柔和地来回摆两下，起止都回到原姿势。
  return Math.sin(t*Math.PI*4)*Math.pow(Math.sin(t*Math.PI),2)*.34;
}
function prepareMeadowCat(boy,now=0) {
  if(!meadowCatScene)meadowCatScene=createMeadowCatScene();
  return meadowCatScene.prepare(boy,now);
}
function createMeadowCatScene() {
  const texture=gl.createTexture();let ready=false,layout='',signature='',routeState=null,place=null;
  let time=0,previousTime=null;
  const image=new Image();
  image.onload=()=>{
    const sprite=document.createElement('canvas');sprite.width=sprite.height=384;
    sprite.getContext('2d').drawImage(image,0,0,384,384);
    gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sprite);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);ready=true;
  };
  image.onerror=()=>console.warn('草地小猫素材加载失败');
  tingImage(image,'meadow-black-kitten.png');
  return {prepare(boy,now){
    if(previousTime!==null)time+=Math.max(0,Math.min(.05,(now-previousTime)/1000));
    previousTime=now;
    const nextLayout=[W,H,TASKBAR].join(',');
    if(layout!==nextLayout){layout=nextLayout;routeState=null;place=null;signature='';}
    if(boy&&boy.state.layout===layout)routeState=boy.state;
    if(!ready||!routeState)return null;
    const next=[layout,seed].join(',');
    if(next!==signature){
      signature=next;place=meadowCatChoosePlace(routeState,W,H,TASKBAR,seed,icons,P.sigma);
    }
    if(!place)return null;
    const size=place.size,rect=[place.x-size/2,place.y-size/2,size,size],shadow=[size*.045,size*.06];
    return {texture,rect,shadow,tail:meadowCatTailAngle(time,seed),bounds:[rect[0]-2,rect[1]-2,size+shadow[0]+4,size+shadow[1]+4],state:place};
  }};
}


let initial=true,signature='';
cv._scale=cv.height/H;
Gw=Math.ceil(W/STEP)+2; Gh=Math.ceil(H/STEP)+2;
buildNoise();allocField();buildNoiseTex();
function update(S,settle=false){
 let o=S.o
 icons=S.zones.map(z=>({x:z.x-z.w/2,y:z.y-z.h/2,w:z.w,h:z.h,widget:z.kind==='widget'}))
 P.sigma=o.radius
 P.adaptive=o.anchor!==0
 Object.assign(P,{cover:o.cover*.01,flow:o.wind*.01,showBoy:o.kite?1:0,showCat:o.cat})
 let sig=JSON.stringify([icons,P.sigma,P.warp,P.headland,P.adaptive])
 P.duration=growthSeconds(o)
 if(S.intro)signature=''
 const start=S.intro&&P.adaptive&&icons.length
 if(sig!==signature){
   if(settle||!P.duration||(!signature&&!start))refresh()
   else commit(!signature)
   signature=sig
 }else if((settle||!P.duration)&&curMix<1)refresh()
 massList=null;stepSkyClouds(.01)
 if(initial||S.intro||settle||!P.duration)for(const cloud of skyClouds)cloud.grow=S.intro?0:1;
}
function tick(seconds){
 clockMS=seconds*1000
 const dt=lastT?Math.min(.095,Math.max(0,(clockMS-lastT)/1000)):.032
 lastT=clockMS
 if(morphT0===null)morphT0=clockMS
 curMix=growthEase((clockMS-morphT0)/morphDur)
 stepSkyClouds(dt)
 draw(clockMS);initial=false
}
return {tick,update,distance:curS,target:(x,y)=>sampleArr(FB.s,x,y),get progress(){return curMix},gl,cv,dispose(){gl.getExtension('WEBGL_lose_context')?.loseContext()}}
}
