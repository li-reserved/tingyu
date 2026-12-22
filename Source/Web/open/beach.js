// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026 Deskland authors. See NOTICE and LICENSE.
// Adapted by Tingyu, 2026-12-21: animated terrain growth, isolated renderer, Mac timing, layout,
// responsive WebGL sizing, safe areas and additional landscape effects.
function createBeachGL(cv,worldWidth,initialSeed) {
'use strict'
const TASKBAR=0, STEP=5, MORPH_MS=1220;
const WALL=true, PREVIEW=false;
let icons=[],seed=initialSeed,clockMS=0
const innerWidth=worldWidth,innerHeight=900
const rand=mulberry32(seed)
const P = {
  sigma: 85, warp: 34, shallow: 260, shoal: 110,
  speed: 22, runup: 120, wave: 1.6, spacing: 70, waves: 1, grain: 1, quality: 2,   // quality 2：按屏幕的实际像素画（150% 缩放时不再放大发糊）
  kayaks: 2, birds: 3, palms: 4, debug: false, snap: true, cap30: true,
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
      const keep = Math.sqrt(u*u+v*v) - 10 - 13;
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
  for(let j=0;j<Gh;j++)for(let i=0;i<Gw;i++){
   let idx=j*Gw+i, x=i*STEP, d=j*STEP-P.headland-P.warp*(NZ.wy[idx]*2.1+1.32*Math.cos(x*.005+seed)+.6*Math.sin(x*.012+seed*2.3))
   let gap=Math.max(0,112-Math.abs(s[idx]-d))
   s[idx]=Math.min(s[idx],d)-gap*gap/448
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
uniform float uLagoon, uReef, uFoam;
uniform float uScale, uSeed, uStep, uMix, uTime, uSpeed, uRunup, uShallow, uShoal, uGrain, uDebug, uWave, uSigma, uSpacing, uWaves;
uniform float uKayN;
uniform vec4 uKay[4];          // x, y, 朝向, 划桨相位
uniform vec4 uRip[6];
uniform float uBirdN;
uniform vec4 uBird[8];         // x, y, 朝向, 翅膀展开程度
out vec4 o;

// ---- 调色板（sRGB）----
// 海：近岸 → 远处
const vec3 SEA0 = vec3(0.74, 0.93, 0.87), SEA1 = vec3(0.47, 0.87, 0.84), SEA2 = vec3(0.17, 0.76, 0.81);
const vec3 SEA3 = vec3(0.03, 0.66, 0.79), SEA4 = vec3(0.00, 0.56, 0.73);
// 沙：干 → 最湿（淡紫灰）
const vec3 SAND0 = vec3(0.97, 0.93, 0.88), SAND1 = vec3(0.91, 0.85, 0.84), SAND2 = vec3(0.82, 0.76, 0.79), SAND3 = vec3(0.71, 0.67, 0.75);
const vec3 FOAM = vec3(0.98, 0.99, 0.98);
// 湿沙：被水泡过的沙子，比干沙深一点、偏黄（岸边那一圈都往这个颜色靠）
const vec3 WETSAND = vec3(0.93, 0.86, 0.72);

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// 颗粒和反光点用的随机数（Dave Hoskins 的 hash12）：对整数格子坐标也足够"乱"，不会排成行列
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

vec3 seaRamp(float v) {
  v = clamp(v, 0.0, 1.0) * 4.0;
  if (v < 1.0) return mix(SEA0, SEA1, v);
  if (v < 2.0) return mix(SEA1, SEA2, v - 1.0);
  if (v < 3.0) return mix(SEA2, SEA3, v - 2.0);
  return mix(SEA3, SEA4, v - 3.0);
}
vec3 sandRamp(float v) {
  v = clamp(v, 0.0, 1.0) * 3.0;
  if (v < 1.0) return mix(SAND0, SAND1, v);
  if (v < 2.0) return mix(SAND1, SAND2, v - 1.0);
  return mix(SAND2, SAND3, v - 2.0);
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
// Worley（细胞）噪声：x = F1，y = F2。F2 - F1 很小的地方是细胞边界 → 用来画光网、碎沫网
vec2 worley(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y)), c = i + g;
    vec2 r = g + vec2(hash(c + uSeed), hash(c + uSeed + 17.3)) * 0.8 + 0.1 - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return vec2(sqrt(d1), sqrt(d2));
}
// 皮划艇船身：两头尖的梭形，返回有符号距离（<0 在船内）
float hullSD(vec2 q) {
  float L = 22.0, Wd = 5.4;
  float t = clamp(q.x / L, -1.0, 1.0);
  float w = Wd * (1.0 - t * t);
  return max(abs(q.y) - w, abs(q.x) - L);
}
float segSD(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
// 桨：一根细杆 + 两头红色桨叶
vec2 paddleSD(vec2 q, float ph) {
  float a = 1.5708 + sin(ph) * 0.55;
  vec2 dir = vec2(cos(a), sin(a)) , c = vec2(0.5, 0.0);
  float shaft = segSD(q, c - dir * 13.0, c + dir * 13.0) - 0.7;
  vec2 b1 = q - (c + dir * 13.5), b2 = q - (c - dir * 13.5);
  mat2 r = rot(-a);
  vec2 l1 = r * b1, l2 = r * b2;
  float blade = min(length(l1 / vec2(3.6, 1.6)) - 1.0, length(l2 / vec2(3.6, 1.6)) - 1.0) * 1.6;
  return vec2(shaft, blade);
}
// 海鸥（俯视，x 朝前）：返回 (身子, 翅膀, 翅膀上的位置 0 根 → 1 尖)；span = 翅膀展开程度，扇动时变短
vec3 gullSD(vec2 q, float span) {
  float body = (length((q - vec2(0.8, 0.0)) / vec2(6.2, 1.9)) - 1.0) * 1.9;
  float tail = max(abs(q.y) - 1.4 - (-q.x - 4.0) * 0.25, max(-q.x - 8.5, q.x + 4.0));
  float y = abs(q.y), reach = 15.0 * span;
  float u = clamp((y - 1.0) / reach, 0.0, 1.0);
  float lead = 1.0 + 1.3 * sin(u * 3.14159) - 4.0 * u * u;     // 前缘：中段微微前凸，翅尖向后掠
  float chord = mix(4.4, 1.3, u);
  float wing = max(max(q.x - lead, lead - chord - q.x), y - reach - 1.0);
  return vec3(min(body, tail), wing, u);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uScale - gl_FragCoord.y) / uScale;
  float t = uTime;
  // 喷绘颗粒：约 1.3px 的随机点（静止，像印刷纸面上的颗粒）
  vec2 gp = floor(p * (0.78 * max(uScale, 1.0)));   // 按屏幕的实际像素取颗粒（高分屏上不会变成一块块的小方块）
  // 用 hash2：旧 hash 对整数坐标每几十像素循环一次，最亮的颗粒会排成一格格的点阵
  // 不能取到 0：step(0.0, 0.0) = 1，没有水雾的海面上会留下固定不动的白点
  float g1 = max(hash2(gp + 0.5), 1e-4), g2 = max(hash2(gp + 7.3), 1e-4);
  float gAmt = uGrain;

  float s0 = growingField(p);
  float s = s0 + (N(p, 700.0).r - 0.5) * 10.0;

  // 浪的时钟：沿岸只有大尺度的先后差异，一长段海岸整齐地涌上来
  float wv = uWave;                                // 浪的大小：放大线宽、水雾
  float lam = uSpacing;                            // 浪的间距（px）
  // 沿岸的先后差异要很平缓：用最粗的一层噪声、放大尺度。原来 r 通道带 37px 的细节，
  // 沿岸走一百来像素浪的节奏就差四分之一拍，新浪的侧边从岸线陡直地立起来，两拍交界处白边戛然而止（像个缺口）
  float along = N(p, 4200.0).b * 1.2;
  float u = t * uSpeed / lam + along;             // 每 1.0 = 一道浪
  float fu = fract(u), cyc = floor(u);

  // 浪的能量：只有开阔海面才起浪。往陆地、往海各探一段：
  // 陆地太窄（探到对面的水）或水域太小（探不到深水）→ 浪减弱到平静
  vec2 gr = vec2(dFdx(s0), -dFdy(s0));
  vec2 nrm = length(gr) > 1e-4 ? normalize(gr) : vec2(0.0, 1.0);
  float sIn = growingField(p - nrm * 45.0);
  float sOut = growingField(p + nrm * 70.0);
  float energy = mix(ss(2.0, -18.0, sIn), 1.0, ss(15.0, 40.0, s)) * ss(25.0, 70.0, sOut);
  // 沙滩上（冲上来的薄水、湿沙带）用"岸线处"的能量：沿法线回到岸线上再往两边探。
  // 不能按像素自己的位置探——越往岸上离开阔水面越远、能量越小，薄水冲多远就取决于像素自己在哪，
  // 岸线一拐弯探的方向变得快，前沿就出现台阶和缺口
  // sW：薄水层用的"离岸距离"。往岸上走，岸线急拐弯处的等距线会收成尖角（湿痕、水膜前沿出现楔形），
  // 所以用周围 10px 的平均值把尖角磨圆；贴着水边时仍用原值，水膜和岸线对得上
  float shoreE = 0.0, sW = s;
  if (s < 4.0 && s > -uSigma * 0.78 - 12.0) {         // 只有薄水冲得到的那一条沙滩需要（再往里的干沙不用算）
    // 法线也用前后左右的差来算：dFdx 在场纹理每个 5px 格子边上会跳，拐角处探的位置跟着跳
    #define SF(q) growingField(q)
    float fR = SF(p + vec2(10.0, 0.0)), fL = SF(p - vec2(10.0, 0.0)), fD = SF(p + vec2(0.0, 10.0)), fU = SF(p - vec2(0.0, 10.0));
    vec2 g10 = vec2(fR - fL, fD - fU);
    vec2 n10 = length(g10) > 1e-3 ? normalize(g10) : nrm;
    vec2 sp = p - n10 * s0;
    float eIn = SF(sp - n10 * 45.0), eOut = SF(sp + n10 * 70.0);
    shoreE = ss(2.0, -18.0, eIn) * ss(25.0, 70.0, eOut);
    sW = mix(s, (fR + fL + fD + fU) * 0.25 + (s - s0), ss(-2.0, -16.0, s));
  }

  vec3 col;
  if (s > 2.0) {
    // ---------- 海 ----------
    float depth = pow(clamp(max(s - uShoal * 0.45, 0.0) / (uShallow * 1.3), 0.0, 1.0), 0.62);
    col = seaRamp(depth + (g1 - 0.5) * 0.09 * gAmt);                               // 颗粒渐变

    // 斑驳光斑：扭曲后的噪声取阈值，边缘用颗粒打散；越近岸越密；缓慢流动
    vec2 drift = vec2(t * 2.2, t * 0.9);
    // 海面不画纹理：只有极淡、缓慢流动的大块明暗；深海零星闪烁的阳光反光点
    float deepK = ss(uShallow * 0.35, uShallow * 1.1, s);
    col *= 1.0 + (N(p + drift * 4.0, 1600.0).r - 0.5) * 0.07 * ss(0.0, uShoal + 40.0, s);
    // 阳光反光点：两层大小不同、互相旋转错开的格子，每格随机放一个点（位置、大小、闪烁节奏都随机），
    // 再按大尺度噪声成片聚集 → 看不出格子
    float glitter = ss(0.32, 0.72, N(p + drift * 3.0, 520.0).g) * deepK;
    float spark = 0.0;
    for (int L = 0; L < 2; L++) {
      float fl = float(L), cs = L == 0 ? 23.0 : 37.0;
      mat2 R = rot(L == 0 ? 0.62 : -1.13);
      vec2 q = R * p / cs + fl * 17.3;
      vec2 cell = floor(q), f = fract(q);
      vec2 seedc = cell + fl * 51.7 + uSeed * 0.1;
      if (hash2(seedc) > (L == 0 ? 0.11 : 0.16) * glitter) continue;
      vec2 c = 0.15 + 0.7 * vec2(hash2(seedc + 1.3), hash2(seedc + 2.9));
      float life = fract(t * (0.3 + 0.35 * hash2(seedc + 8.1)) + hash2(seedc + 5.7));
      float tw = ss(0.0, 0.1, life) * (1.0 - ss(0.2, 0.45, life));
      float r = 0.7 + 0.9 * hash2(seedc + 3.3);
      spark = max(spark, (1.0 - ss(r * 0.5, r * 1.5, length((f - c) * cs))) * tw);
    }
    col = mix(col, vec3(0.95, 1.0, 1.0), spark * 0.85);

    // 透明浅滩：水浅到能看见沙底，越往外越被青绿色盖住（过渡同样用颗粒喷出来）
    float shoal = uShoal;
    float k = clamp(ss(shoal * 0.15, shoal * 1.25, s) + (g2 - 0.5) * 0.16 * gAmt, 0.0, 1.0);
    if (k < 1.0) {
      vec3 bed = mix(vec3(0.97, 0.91, 0.79), vec3(0.88, 0.90, 0.77), ss(0.0, shoal, s));
      vec3 tint = mix(vec3(0.93, 0.99, 0.96), vec3(0.62, 0.92, 0.88), ss(0.0, shoal * 0.9, s));
      col = mix(bed * tint, col, k);
    }
    // 贴岸的一段水底是湿沙：从岸线处的湿沙色慢慢过渡到浅滩的沙底色，和沙滩那边接得上，水里没有一道边
    col = mix(col, mix(sandRamp((g1 - 0.5) * 0.1 * gAmt), WETSAND, 0.6), 1.0 - ss(2.0, 38.0, s));

    // 皮划艇的影子（清澈的水，影子落在海底）
    if(uLagoon>.5) {
      // Refracted reef bed. Long waves bend short ripples into crossing filaments.
      vec2 w = vec2(N(p+drift*4.,480.).r,N(p-drift*2.1,353.).g)-.5;
      vec2 q = p + 9.*w + vec2(2.3*sin(t*1.3+p.y*.062),1.6*cos(t+p.x*.074));
      float shelf = ss(.28,.69,N(q,2870.).r*.68+N(q,1280.).b*.32)*ss(55.,235.,s);
      float coral = ss(.26,.73,.45*N(q,590.).a+.3*N(q,190.).r+.25*N(q,78.).g);
      float reef = shelf*(.38+.72*coral)*uReef;
      col = mix(col, vec3(.012,.755,.715), ss(12.,310.,s)*.57);
      col = mix(col,vec3(.008,.227,.27)+vec3(.12,.19,.14)*coral, clamp(reef*.88,0.,.91));
      vec2 wave = q*.105+sin(q.yx*.036+t*.42)*.99+sin(q*.057-t*.34)*.45;
      float ribbon=abs(sin(wave.x+t*.58)+cos(wave.y-t*.64)+.48*sin(wave.x+wave.y+t*.83));
      col+=vec3(.37,.79,.63)*pow(max(.0,1.-ribbon),8.)*(.019+.058*coral)*ss(0.,80.,s);
      col+=vec3(.17,.22,.125)*N(q+drift*5.,670.).r*ss(8.,135.,s)*.42;
    }
    float shadow = 0.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uKayN) break;
      vec4 k = uKay[i];
      vec2 q2 = rot(-k.z) * (p - k.xy - vec2(8.0, 13.0));
      float sd = hullSD(q2);
      vec2 pd = paddleSD(q2, k.w);
      shadow = max(shadow, ss(1.6, -1.6, min(sd, min(pd.x, pd.y))));
    }
    col = mix(col, col * vec3(0.62, 0.78, 0.84), shadow * 0.7);

    // 涟漪：细白圈
    float rip = 0.0;
    for (int i = 0; i < 6; i++) {
      vec4 r = uRip[i];
      if (r.w <= 0.0) continue;
      float dist = length(p - r.xy), rad = r.z * 80.0;
      rip = max(rip, (1.0 - ss(0.8, 2.0, abs(dist - rad))) * exp(-r.z * 1.4) * r.w);
      rip = max(rip, (1.0 - ss(0.6, 1.6, abs(dist - rad * 0.6))) * exp(-r.z * 1.8) * r.w * 0.6);
    }
    col = mix(col, FOAM, step(g2, rip * 0.95));

    // ---------- 海里的浪 ----------
    float dd = s - 2.0;
    // 远一点的浪线：向岸推进，到岸的那一刻正好推出一层薄水
    float ph = (s + t * uSpeed) / lam + along;
    float fr = fract(ph);
    float dpx = min(fr, 1.0 - fr) * lam;
    // 浪从远处推进到岸边：离岸约 1.35 个浪距处淡淡出现，越近越实（海里平时只有一道浪线）；一直推到水边才消失（不提前淡出，
    // 否则浪线没到岸就没了，到岸那一下的水雾像是凭空冒出来的）
    float vis = (1.0 - ss(lam * 0.45, lam * 1.35, s)) * ss(0.0, 4.0, dd) * energy;
    // 靠近岸开始破碎：浪线变粗、更白，身后的颗粒水雾更多
    float brk = 1.0 - ss(8.0, 55.0, s);
    float cw = wv * (1.0 + 0.8 * brk);
    float crest = (1.0 - ss(0.7 * cw, 1.9 * cw, dpx)) * vis * (0.55 + 0.4 * brk);
    float crestSpray = exp(-fr * lam / (7.0 * cw)) * vis * (0.25 + 0.4 * brk);        // 浪线后方的颗粒水雾
    // 浪到岸的那一刻再轻轻迸一下水雾（只是推上来的浪的延续，不是主角）
    float burst = exp(-fu * 4.5) * ss(0.0, 0.04, fu);
    float spray = exp(-dd / (6.0 * wv)) * burst * energy * 0.45;
    float foam = uFoam * max(crest, step(g2, max(spray, crestSpray)));
    col = mix(col, FOAM, foam);
  } else {
    // ---------- 沙滩（干沙 + 靠水的一窄条常湿带）----------
    float wet = ss(-7.0 - 3.0 * shoreE, 1.0, s) * 0.2;
    col = mix(sandRamp((g1 - 0.5) * 0.1 * gAmt), WETSAND, wet * 3.0);
    col *= 1.0 - 0.03 * ss(0.4, 0.8, N(p, 900.0).r) * (1.0 - wet);               // 干沙上极轻的大块明暗
  }

  // ---------- 一层层冲上沙滩的薄水 ----------
  // 同时有 3 层：各自推进 → 停住 → 回落，最高点各不相同；前沿一道颗粒白边，退去后留下慢慢消失的湿痕
  // 冲得再高也不淹到图标：图标边缘大约在 s ≈ -离岸距离 处，留出余量
  // ×0.25：开阔岸边冲浪幅度 120 时约冲上 30px，和原来（按像素位置探能量时实际达到的）一样
  float reachBase = uFoam * min(uRunup * 0.25 * shoreE * (0.85 + 0.3 * N(p, 900.0).g), uSigma * 0.78);
  // 薄水、湿痕不在岸线处一刀切：往海里再延伸一段、慢慢淡出（开阔岸边才有，小水塘里没有浪）
  float wk = (1.0 - ss(2.0, 38.0, s)) * mix(1.0, energy, ss(2.0, 10.0, s));
  if ((s < 4.0 && reachBase > 0.5) || (s >= 4.0 && wk > 0.01)) {
    const vec3 FILM = WETSAND, MARK = WETSAND * 0.97;
    float onSand = step(s, 4.0);                                                  // 前沿白边只画在沙滩上
    // 薄水退去时留下的网状碎沫（跟着回流的水往海里漂）
    vec2 wl = worley((p - nrm * fu * 8.0) / 7.0);
    float laceNet = (1.0 - ss(0.03, 0.1, wl.y - wl.x)) * ss(0.4, 0.62, N(p + vec2(t * 2.0, 0.0), 120.0).g);
    float wetMem = 0.0, filmA = 0.0;
    vec4 layers[3];
    for (int j = 0; j < 3; j++) {
      float a = fu + float(j);                                                    // 这一层的"年龄"（单位：一道浪的周期）
      float amp = reachBase * (0.5 + 0.5 * hash(vec2(cyc - float(j), 3.7)));
      float front = a < 0.45 ? mix(3.0, -amp, 1.0 - pow(1.0 - a / 0.45, 2.2))    // 推进：先快后慢
                             : mix(-amp, 3.0, ss(0.45, 1.4, a));                  // 回落
      float reached = ss(-amp - 4.0, -amp + 12.0, sW);                         // 边缘很软：不留一道线
      wetMem = max(wetMem, reached * (1.0 - ss(0.45, 2.8, a)) * ss(0.2, 0.45, a));
      float alpha = a < 0.45 ? 0.42 : 0.42 * (1.0 - ss(0.45, 1.4, a));
      // 回落的水边会越退越薄、没有清楚的边：上沿逐渐羽化，和后面冲上来的浪交叉时不会出现一个硬角（缺口）
      float feather = 1.0 + 16.0 * ss(0.45, 1.1, a);
      filmA = max(filmA, ss(front - 1.0, front + feather, sW) * alpha * 1.6);
      layers[j].w = feather;
      layers[j].xyz = vec3(front, a, amp);
    }
    // 湿痕：水到过的地方沙子更深一点（偏黄的湿沙色），只是淡淡一层
    col = mix(col, MARK, wetMem * 0.18 * wk);
    // 冲上来的薄水：几层重叠的地方只算最厚的那层（一层层相乘会越叠越暗）。
    // 被水盖住的沙子变成偏黄的湿沙色（一部分相乘、保留下面沙子的颗粒；一部分直接往湿沙色靠）。
    // 不能乘青绿：偏粉的沙子乘上青绿会互相抵消成灰色，岸边一圈发暗
    col = mix(col, mix(col * vec3(0.98, 0.96, 0.90), FILM, 0.6), filmA * wk);
    // 由老到新画薄水层的碎沫和白边
    for (int j = 2; j >= 0; j--) {
      float front = layers[j].x, a = layers[j].y, amp = layers[j].z;
      float cov = ss(front - 1.0, front + layers[j].w, sW);
      float lace = laceNet * cov * ss(0.4, 0.6, a) * (1.0 - ss(0.7, 1.4, a)) * wk;
      col = mix(col, FOAM, lace * 0.75);
      float edgeK = a < 0.45 ? 1.0 : 1.0 - ss(0.45, 1.05, a);
      float d = sW - front;
      float lineE = (1.0 - ss(0.8 * wv, 1.9 * wv, abs(d - 0.9 * wv))) * edgeK * onSand;    // 前沿白边
      float sprayE = exp(-max(d, 0.0) / (5.0 * wv)) * cov * edgeK * 0.5 * onSand;         // 白边身后的颗粒水雾
      col = mix(col, FOAM, max(lineE * 0.95, step(g1, sprayE)));
    }
  }

  // ---------- 皮划艇 ----------
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uKayN) break;
    vec4 k = uKay[i];
    vec2 q = rot(-k.z) * (p - k.xy);
    if (dot(q, q) > 900.0) continue;
    float sd = hullSD(q);
    vec2 pd = paddleSD(q, k.w);
    // 桨在船下面的部分先画
    vec3 kc = col;
    float a = 0.0;
    float mh = ss(0.7, -0.7, sd);
    if (mh > 0.0) {
      float tt = clamp(q.x / 22.0, -1.0, 1.0);
      float wd = 5.4 * (1.0 - tt * tt);
      vec3 hull = mix(vec3(0.99, 0.84, 0.16), vec3(1.0, 0.93, 0.45), 1.0 - ss(0.2, 0.7, abs(q.y) / max(wd, 0.5)));
      hull = mix(hull, vec3(0.90, 0.64, 0.10), ss(0.78, 1.0, abs(q.y) / max(wd, 0.5)));
      // 甲板上的白色小圆点（舱口盖）
      hull = mix(hull, vec3(0.97, 0.96, 0.9), 1.0 - ss(1.0, 1.6, length(q - vec2(13.0, 0.0))));
      hull = mix(hull, vec3(0.97, 0.96, 0.9), 1.0 - ss(1.0, 1.6, length(q - vec2(-12.0, 0.0))));
      // 座舱
      hull = mix(hull, vec3(0.30, 0.24, 0.20), 1.0 - ss(0.0, 0.6, length((q - vec2(-1.0, 0.0)) / vec2(6.0, 2.8)) - 1.0));
      kc = mix(kc, hull, mh); a = max(a, mh);
    }
    // 人：橙色救生衣 + 深色头
    float body = ss(0.5, -0.5, length(q - vec2(-1.5, 0.0)) - 3.3);
    kc = mix(kc, vec3(0.96, 0.55, 0.18), body);
    float head = ss(0.5, -0.5, length(q - vec2(0.2, 0.0)) - 2.0);
    kc = mix(kc, vec3(0.22, 0.17, 0.16), head);
    // 桨
    float sh = ss(0.5, -0.5, pd.x), bl = ss(0.5, -0.5, pd.y);
    kc = mix(kc, vec3(0.28, 0.24, 0.26), sh);
    kc = mix(kc, vec3(0.90, 0.28, 0.22), bl);
    col = kc;
  }

  // ---------- 海鸟：白身子、浅灰翅膀、黑翅尖的海鸥，飞得高，影子落得远 ----------
  for (int i = 0; i < 8; i++) {
    if (float(i) >= uBirdN) break;
    vec4 b = uBird[i];
    vec2 d0 = p - b.xy, d1 = d0 - vec2(34.0, 55.0);
    if (dot(d1, d1) < 400.0) {
      vec3 g = gullSD(rot(-b.z) * d1, b.w);
      col = mix(col, col * vec3(0.70, 0.74, 0.84), ss(1.8, -1.8, min(g.x, g.y)) * 0.28);
    }
    if (dot(d0, d0) < 400.0) {
      vec3 g = gullSD(rot(-b.z) * d0, b.w);
      vec3 wingC = mix(vec3(0.80, 0.84, 0.88), vec3(0.20, 0.22, 0.26), ss(0.72, 0.8, g.z));
      col = mix(col, wingC, ss(0.6, -0.6, g.y));
      col = mix(col, vec3(0.99, 0.99, 0.98), ss(0.6, -0.6, g.x));
      col = mix(col, vec3(0.98, 0.78, 0.22), ss(0.5, -0.5, length(rot(-b.z) * d0 - vec2(7.2, 0.0)) - 0.9));   // 黄嘴
    }
  }

  if (uDebug > 0.5) col = mix(col, vec3(0.9, 0.15, 0.15), 1.0 - ss(0.0, 1.5, abs(s0)));
  // 印刷感：整体再叠一层极轻的颗粒
  col *= 1.0 + (g2 - 0.5) * 0.035 * gAmt;
  o = vec4(col, 1.0);
}`;

/* ======================================================================
   WebGL
   ====================================================================== */
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false})
if(!gl)throw new Error("No WebGL2")
function program(fs, vs = VS) {
  const mk = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); throw new Error(gl.getShaderInfoLog(s)); }
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, mk(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
  const U = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name.replace(/\[0\]$/, ''); U[nm] = gl.getUniformLocation(p, nm); }
  return { p, U };
}
const BEACH_PALM_STYLES = [
  {file: 'beach-coconut-palm-v2.png', foot: [.454, .98], crown: [9, -84], radius: 80},
  {file: 'beach-coconut-palm-curved.png', foot: [.470, .98], crown: [18, -80], radius: 84, faceSea: true},
  {file: 'beach-coconut-palm-airy.png', foot: [.415, .98], crown: [27, -82], radius: 84},
  {file: 'beach-coconut-palm-windswept.png', foot: [.25, .98], crown: [40, -78], radius: 78, width: 148, height: 138},
  {file: 'beach-coconut-palm-arch.png', foot: [.84, .98], crown: [-45, -65], radius: 70, width: 128, height: 119, size: 1.35, faceSea: true}
];
const beachPalmImages = BEACH_PALM_STYLES.map(style => {
  const image = new Image();tingImage(image,style.file);return image;
});
let beachPalmsScene = null;

const BEACH_PALM_VS = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec4 uPalm;
uniform float uPalmMirror;
uniform float uTime;
out vec2 palmUV;
void main() {
  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  vec2 local = corner * vec2(224.0, 256.0) - vec2(112.0, 162.0);
  local.x *= uPalmMirror;
  float a = sin(uTime * .65 + uPalm.w * 2.0) * .008;
  local = mat2(cos(a), sin(a), -sin(a), cos(a)) * local;
  vec2 p = uPalm.xy + local * uPalm.z;
  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
  palmUV = vec2((corner.x + uPalm.w) / ${BEACH_PALM_STYLES.length}.0, corner.y);
}`;
const BEACH_PALM_FS = `
uniform sampler2D uPalmAtlas;
uniform float uPalmOpacity;
in vec2 palmUV;
void main() {
  vec4 tree = texture(uPalmAtlas, palmUV);
  if (tree.a < .002) discard;
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uScale - gl_FragCoord.y) / uScale;
  // 飞鸟始终从树冠上方经过。
  for (int i = 0; i < 8; i++) {
    if (float(i) >= uBirdN) break;
    vec4 b = uBird[i];vec2 q = rot(-b.z) * (p - b.xy);
    if (dot(q, q) < 400.0) {vec3 bird = gullSD(q, b.w);if (min(bird.x, bird.y) < .6) discard;}
  }
  float alpha = tree.a * uPalmOpacity;
  o = vec4(tree.rgb * alpha, alpha);
}`;


const PR = program(FS);
const palmPR = program(FS.slice(0, FS.indexOf('void main() {')) + BEACH_PALM_FS, BEACH_PALM_VS);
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
  // R16F 每像素 2 字节；奇数网格宽度时每行不是 4 的倍数，按实际紧凑数据上传。
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, Gw, Gh, gl.RED, gl.HALF_FLOAT, d);
}

const iconRects = () => icons.map(ic => ({ width:ic.w, height:ic.h, cx: ic.x + ic.w / 2, cy: ic.y + ic.h / 2, hw: ic.widget?ic.w:ic.w / 2 - 4, hh: ic.widget?ic.h:ic.h / 2 - 2 }));
let oceanArrival=false;
function commit(fromEmpty = false) {
  oceanArrival=fromEmpty && P.headland>-1000;
  const nf = computeField(P.adaptive ? iconRects() : []);
  const target = 1 - toI;
  if (fromEmpty) {
    // Start offshore even when the final scene has a mainland.
    FA = {s:nf.s.map(d=>Math.max(560,d))};
    uploadField(toI, FA);
  }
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
   皮划艇：在深水里慢慢划，提前避开陆地和其他船
   ====================================================================== */
const kayaks = [];
let curMix = 1;
const curS = (x, y) => {
  if (!FB) return 999;
  const b = sampleArr(FB.s,x,y);
  return curMix === 1 ? b : growingDistance(sampleArr(FA.s,x,y),b,curMix);
};
function spawnKayak() {
  for (let t = 0; t < 400; t++) {
    const x = 60 + rand() * (W - 120), y = 60 + rand() * (H - TASKBAR - 120);
    if (curS(x, y) > 170 && kayaks.every(k => Math.hypot(k.x - x, k.y - y) > 160))
      return { x, y, h: rand() * Math.PI * 2, v: 7 + rand() * 4, ph: rand() * 6, wander: rand() * 100, fade: 0 };
  }
  return null;
}
function syncKayaks() {
  const want = Math.max(0, Math.min(4, Math.round(P.kayaks)));
  while (kayaks.length > want) kayaks.pop();
  while (kayaks.length < want) { const k = spawnKayak(); if (!k) break; kayaks.push(k); }
}
function stepKayaks(dt, now) {
  const clearance = 64; // 船身长 44px，连同划桨留出安全间距。
  const plans = [];
  for (let i = 0; i < kayaks.length; i++) {
    const k = kayaks[i];
    let heading = k.h;
    const ax = k.x + Math.cos(k.h) * 70, ay = k.y + Math.sin(k.h) * 70;
    const margin = ax < 40 || ay < 40 || ax > W - 40 || ay > H - TASKBAR - 40;
    if (curS(ax, ay) < 150 || margin) {
      // 转向更深的水 / 画面中间
      let gx = curS(k.x + 10, k.y) - curS(k.x - 10, k.y), gy = curS(k.x, k.y + 10) - curS(k.x, k.y - 10);
      if (margin) { gx += (W / 2 - k.x) * 0.02; gy += ((H - TASKBAR) / 2 - k.y) * 0.02; }
      let d = Math.atan2(gy, gx) - k.h;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      heading += Math.sign(d) * Math.min(Math.abs(d), 0.7 * dt);
    } else {
      k.wander += dt * 0.3;
      heading += (vnoise(k.wander, i * 10) - 0.5) * 0.25 * dt;
    }
    const fx = Math.cos(k.h), fy = Math.sin(k.h);
    let steerX = Math.cos(heading), steerY = Math.sin(heading), speed = 1, avoiding = false;
    for (let j = 0; j < kayaks.length; j++) {
      if (i === j) continue;
      const other = kayaks[j], dx = other.x - k.x, dy = other.y - k.y;
      const distance = Math.hypot(dx, dy);
      if (distance > 210) continue;
      const rvx = Math.cos(other.h) * other.v - fx * k.v;
      const rvy = Math.sin(other.h) * other.v - fy * k.v;
      const closing = dx * rvx + dy * rvy;
      const ahead = Math.max(0, Math.min(7, -closing / Math.max(.01, rvx * rvx + rvy * rvy)));
      const closest = Math.hypot(dx + rvx * ahead, dy + rvy * ahead);
      const risk = Math.max(0, Math.min(1, (110 - distance) / 46),
        closing < 0 ? (1 - Math.min(1, closest / 90)) * (1 - ahead / 8) : 0);
      if (risk <= 0) continue;
      avoiding = true;
      // 相向时都向自己的右侧绕行；交叉或追尾时同时远离另一艘船。
      const awayX = distance > .001 ? -dx / distance : -fy;
      const awayY = distance > .001 ? -dy / distance : fx;
      steerX += (awayX * 2 - fy * 1.6) * risk;
      steerY += (awayY * 2 + fx * 1.6) * risk;
      if (dx * fx + dy * fy > 0 && closing < 0)
        speed = Math.min(speed, .25 + .75 * Math.max(0, Math.min(1, (distance - clearance) / 50)));
    }
    if (avoiding) {
      const d = Math.atan2(Math.sin(Math.atan2(steerY, steerX) - k.h), Math.cos(Math.atan2(steerY, steerX) - k.h));
      heading = k.h + Math.sign(d) * Math.min(Math.abs(d), dt);
    }
    k.ph += dt * 2.4;
    const v = k.v * (0.75 + 0.25 * Math.abs(Math.sin(k.ph))) * speed; // 划一下快一下
    plans.push({ h: heading, dx: Math.cos(heading) * v * dt, dy: Math.sin(heading) * v * dt });
  }
  // 根据同一帧的路线检查最近间距。极端相遇时减速，继续转向，不推开或瞬移船只。
  for (let pass = 0; pass < kayaks.length; pass++) {
    for (let i = 0; i < kayaks.length; i++) for (let j = i + 1; j < kayaks.length; j++) {
      const a = plans[i], b = plans[j], dx = kayaks[j].x - kayaks[i].x, dy = kayaks[j].y - kayaks[i].y;
      const vx = b.dx - a.dx, vy = b.dy - a.dy, vv = vx * vx + vy * vy;
      const dot = dx * vx + dy * vy;
      if (dot >= 0 || vv < 1e-12) continue;
      const closestAt = Math.max(0, Math.min(1, -dot / vv));
      if (Math.hypot(dx + vx * closestAt, dy + vy * closestAt) >= clearance) continue;
      const gap = dx * dx + dy * dy - clearance * clearance;
      const fraction = gap <= 0 ? 0 : Math.max(0, Math.min(1, gap / (-dot + Math.sqrt(Math.max(0, dot * dot - vv * gap))) - .001));
      a.dx *= fraction; a.dy *= fraction; b.dx *= fraction; b.dy *= fraction;
    }
  }
  for (let i = kayaks.length - 1; i >= 0; i--) {
    const k = kayaks[i], plan = plans[i];
    k.h = plan.h; k.x += plan.dx; k.y += plan.dy;
    if (curS(k.x, k.y) < 40) { const n = spawnKayak(); if (n) kayaks[i] = n; else kayaks.splice(i, 1); }   // 被陆地"吞掉"就换个地方出现
  }
}

/* ======================================================================
   海鸟：在画面上空滑翔，时而盘旋、时而扇几下翅膀；飞出画面会兜回来
   ====================================================================== */
const birds = [];
const turnToward = (h, target, rate) => { let d = target - h; d = Math.atan2(Math.sin(d), Math.cos(d)); return h + Math.sign(d) * Math.min(Math.abs(d), rate); };
function spawnBird(fromEdge) {
  const H2 = H - TASKBAR;
  let x = rand() * W, y = rand() * H2;
  if (fromEdge) {                                    // 从画面外飞进来
    const side = Math.floor(rand() * 4);
    if (side === 0) x = -40; else if (side === 1) x = W + 40; else if (side === 2) y = -40; else y = H2 + 40;
  }
  const h = Math.atan2(H2 / 2 - y, W / 2 - x) + (rand() - 0.5) * 1.2;
  return { x, y, h, v: 36 + rand() * 16, mode: 0, modeT: 2 + rand() * 4, ph: 0, flap: false, flapT: rand() * 3, wander: rand() * 100 };
}
function syncBirds(fromEdge = true) {
  const want = Math.max(0, Math.min(8, Math.round(P.birds)));
  while (birds.length > want) birds.pop();
  while (birds.length < want) birds.push(spawnBird(fromEdge));
}
function stepBirds(dt) {
  const H2 = H - TASKBAR, m = 90;
  birds.forEach((b, i) => {
    if(!P.fly){
      for(let a of icons){
       const X=b.x+Math.cos(b.h)*62-(a.x+a.w/2),Y=b.y+Math.sin(b.h)*62-(a.y+a.h/2);
       if(Math.abs(X)<a.w/2+26&&Math.abs(Y)<a.h/2+26){b.h=turnToward(b.h,Math.atan2(Y,X),dt*1.85);break}
      }
    }
    if ((b.modeT -= dt) <= 0) {                       // 换一种飞法：直飞 / 向左或向右盘旋
      b.mode = rand() < 0.4 ? (rand() < 0.5 ? -1 : 1) : 0;
      b.modeT = b.mode ? 4 + rand() * 6 : 3 + rand() * 5;
    }
    b.wander += dt * 0.4;
    if (b.x < -m || b.x > W + m || b.y < -m || b.y > H2 + m)
      b.h = turnToward(b.h, Math.atan2(H2 / 2 - b.y, W / 2 - b.x), 1.3 * dt);
    else b.h += (b.mode * 0.55 + (vnoise(b.wander, i * 7.3) - 0.5) * 0.8) * dt;
    if ((b.flapT -= dt) <= 0) { b.flap = !b.flap; b.flapT = b.flap ? 0.8 + rand() * 1.2 : 2.5 + rand() * 4; }
    if (b.flap || Math.cos(b.ph) < 0.97) b.ph = (b.ph + dt * 9) % (Math.PI * 2);   // 停下时把这一下扇完
    const v = b.v * (b.flap ? 1.15 : 1);
    b.x += Math.cos(b.h) * v * dt; b.y += Math.sin(b.h) * v * dt;
  });
}


/* ======================================================================
   游泳的人
   ====================================================================== */
// 离岸方向（陆地场的梯度，指向海）
function seaward(x, y) {
  const gx = curS(x + 8, y) - curS(x - 8, y), gy = curS(x, y + 8) - curS(x, y - 8), l = Math.hypot(gx, gy) || 1;
  return [gx / l, gy / l];
}
const inScreen = (x, y, m) => x > m && y > m && x < W - m && y < H - TASKBAR - m;

function mulberry32(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const T0=0;let lastT=0,frameN=0
const ripples=[]
const ripBuf = new Float32Array(24), kayBuf = new Float32Array(16), birdBuf = new Float32Array(32);
function draw(now) {
  ripBuf.fill(0);
  ripples.forEach((r, i) => { const age = (now - r.t0) / 1000; if (age < 3) ripBuf.set([r.x, r.y, age, r.str], i * 4); });
  kayBuf.fill(0);
  kayaks.forEach((k, i) => kayBuf.set([k.x, k.y, k.h, k.ph], i * 4));
  birdBuf.fill(0);
  birds.forEach((b, i) => birdBuf.set([b.x, b.y, b.h, 0.68 + 0.32 * Math.cos(b.ph)], i * 4));

  const measure = false, t0 = performance.now();
  configureBeachPass(now, PR);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  drawMaldivesPalms(now, palmPR, configureBeachPass);

}
function configureBeachPass(now, pass) {
  const { p, U } = pass;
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
  if(pass===PR){gl.uniform1f(U.uLagoon,P.lagoon);gl.uniform1f(U.uReef,P.reef);gl.uniform1f(U.uFoam,P.foam)}
  gl.uniform1f(U.uSpeed, P.speed); gl.uniform1f(U.uRunup, P.runup);
  gl.uniform1f(U.uShallow, P.shallow); gl.uniform1f(U.uShoal, P.shoal); gl.uniform1f(U.uGrain, P.grain);
  gl.uniform1f(U.uWave, P.wave); gl.uniform1f(U.uSigma, P.sigma);
  gl.uniform1f(U.uSpacing, P.spacing); gl.uniform1f(U.uWaves, P.waves);
  gl.uniform1f(U.uDebug, P.debug ? 1 : 0);
  gl.uniform1f(U.uKayN, kayaks.length);
  gl.uniform4fv(U.uKay, kayBuf);
  gl.uniform4fv(U.uRip, ripBuf);
  gl.uniform1f(U.uBirdN, birds.length); gl.uniform4fv(U.uBird, birdBuf);
}


// 沙滩的五款椰子树，树根更靠沙地内侧；素材和投影仅在初始化时合成。
function makeMaldivesPalmAtlas() {
  const atlas = document.createElement('canvas');atlas.width = 224 * BEACH_PALM_STYLES.length * 2;atlas.height = 256 * 2;
  const ctx = atlas.getContext('2d');ctx.scale(2, 2);
  for (let variant = 0; variant < BEACH_PALM_STYLES.length; variant++) {
    const image = beachPalmImages[variant], style = BEACH_PALM_STYLES[variant];
    const width = style.width || 168, height = style.height || 156;
    const footX = style.foot[0] * width, footY = style.foot[1] * height;
    // 每种轮廓分别投影；树根位置不随素材的透明留白变化。
    const shadow = document.createElement('canvas');shadow.width = 448;shadow.height = 512;
    const shadowCtx = shadow.getContext('2d');shadowCtx.scale(2, 2);
    shadowCtx.translate(112, 162);shadowCtx.transform(.85, .08, 0, -.50, 0, 0);
    shadowCtx.drawImage(image, -footX, -footY, width, height);
    shadowCtx.setTransform(1, 0, 0, 1, 0, 0);shadowCtx.globalCompositeOperation = 'source-in';
    shadowCtx.fillStyle = '#3c6257';shadowCtx.fillRect(0, 0, shadow.width, shadow.height);
    ctx.save();ctx.translate(variant * 224, 0);
    ctx.save();ctx.globalAlpha = .20;ctx.filter = 'blur(1.2px)';ctx.drawImage(shadow, 0, 0, 224, 256);ctx.restore();
    ctx.save();ctx.globalAlpha = .17;ctx.fillStyle = '#516051';
    ctx.beginPath();ctx.ellipse(112, 162, 4.4, 1.6, 0, 0, Math.PI * 2);ctx.fill();ctx.restore();
    ctx.save();ctx.translate(112, 162);ctx.filter = 'saturate(.94) brightness(.98)';
    ctx.drawImage(image, -footX, -footY, width, height);ctx.restore();ctx.restore();
  }
  // 一次性压低黄色与饱和度，保持偏灰的深绿色；不增加每帧的调色开销。
  const pixels = ctx.getImageData(0, 0, atlas.width, atlas.height), rgba = pixels.data;
  for (let i = 0; i < rgba.length; i += 4) {
    if (!rgba[i + 3]) continue;
    let r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
    const yellow = Math.max(0, Math.min(1, (r / Math.max(g, 1) - .60) / .35)) * Math.max(0, Math.min(1, (g - b) / 50));
    r *= 1 - yellow * .22;g *= 1 - yellow * .06;b += yellow * 10;
    const gray = r * .2126 + g * .7152 + b * .0722;
    rgba[i] = (gray + (r - gray) * .70) * .97;
    rgba[i + 1] = (gray + (g - gray) * .70) * .97;
    rgba[i + 2] = (gray + (b - gray) * .70) * .97;
  }
  ctx.putImageData(pixels, 0, 0);
  const texture = gl.createTexture();gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

function beachPalmClear(x, y, radius) {
  return icons.every(icon => {
    const dx = Math.max(icon.x - 7 - x, 0, x - icon.x - icon.w - 7);
    const dy = Math.max(icon.y - 7 - y, 0, y - icon.y - icon.h - 7);
    return Math.hypot(dx, dy) > radius;
  });
}
function chooseMaldivesPalms() {
  const random = mulberry32((seed ^ 0x41fc72) >>> 0), chosen = [], order = BEACH_PALM_STYLES.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {const j = Math.floor(random() * (i + 1));[order[i], order[j]] = [order[j], order[i]];}
  const styleRandom = mulberry32((seed ^ 0x6ac309) >>> 0);
  while (order.length < 10) order.push(Math.floor(styleRandom() * BEACH_PALM_STYLES.length));
  // 在整片合适的沙地中均匀抽选，不偏向同一条等距岸线；固定种子避免每帧跳动。
  for (const variant of order) {
    const style = BEACH_PALM_STYLES[variant], spacing = 60 + random() * 35;let selected = null;
    // 只尝试正常尺寸；沙地或图标间距不足时省略这棵树，不缩成迷你树。
    for (const baseScale of [.62]) {
      const scale = baseScale * .80 * (style.size || 1);
      const radius = style.radius * scale, offsetX = random() * 13, offsetY = random() * 13;let best = null, candidates = 0;
      for (let y = 100 * scale + offsetY; y < H - TASKBAR - 55 * scale; y += 13) for (let x = radius + 5 + offsetX; x < W - radius - 5; x += 13) {
        const shore = sampleArr(FB.s, x, y);
        if (shore > -25 || shore < -58) continue;
        if (chosen.some(q => Math.hypot(q.x - x, q.y - y) < spacing)) continue;
        // 弯干款以根部为轴翻转，弯曲方向跟随岸线朝向海水；不旋转树的竖直视角。
        const seaX = style.faceSea ? sampleArr(FB.s, x + 8, y) - sampleArr(FB.s, x - 8, y) : 0;
        const mirror = style.faceSea && seaX * style.crown[0] < 0 ? -1 : 1;
        const crown = {x: x + style.crown[0] * scale * mirror, y: y + style.crown[1] * scale};
        if (crown.x < radius + 3 || crown.x > W - radius - 3) continue;
        if (crown.y < radius + 3 || !beachPalmClear(x, y - 16 * scale, 10 * scale) || !beachPalmClear(crown.x, crown.y, radius)) continue;
        if (random() < 1 / ++candidates) best = {x, y, scale, variant, mirror, opacity: !beachPalmsScene?.palms.length?1:0, retiring: false};
      }
      if (best) {selected = best;break;}
    }
    if (selected) chosen.push(selected);
  }
  return chosen;
}

function drawMaldivesPalms(now, pass, configurePass, context) {
  if (!FB || !beachPalmImages.every(image => image.complete && image.naturalWidth)) return;
  if (!beachPalmsScene) beachPalmsScene = {atlas: makeMaldivesPalmAtlas(), palms: [], previous: now};
  const scene = beachPalmsScene, dt = Math.max(0, Math.min(.1, (now - scene.previous) / 1000));scene.previous = now;
  const count = Math.max(0, Math.min(10, Math.round(Number.isFinite(P.palms) ? P.palms : 4)));
  const layoutChanged = scene.field !== FB || scene.seed !== seed || scene.width !== W || scene.height !== H;
  if (layoutChanged || scene.count !== count) {
    if (layoutChanged || !scene.placements) scene.placements = count ? chooseMaldivesPalms() : null;
    if (count && !scene.placements) scene.placements = chooseMaldivesPalms();
    const next = (scene.placements || []).slice(0, count);
    for (const old of scene.palms) old.retiring = true;
    for (const p of next) {
      const old = scene.palms.find(q => Math.hypot(q.x - p.x, q.y - p.y) < 26 && Math.abs(q.scale - p.scale) < .02);
      if (old && old.mirror === p.mirror) {old.retiring = false;old.variant = p.variant;} else scene.palms.push({...p, opacity: !beachPalmsScene?.palms.length?1:0, retiring: false});
    }
    scene.field = FB;scene.seed = seed;scene.width = W;scene.height = H;
    scene.count = count;
  }
  configurePass(now, pass, context);
  gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D, scene.atlas);gl.uniform1i(pass.U.uPalmAtlas, 6);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  for (const palm of scene.palms) {
    const onSand = Math.max(0, Math.min(1, -curS(palm.x, palm.y) / 4));
    const target = palm.retiring ? 0 : onSand;
    palm.opacity += (target - palm.opacity) * (1 - Math.exp(-dt * 4));
    if (palm.opacity < .003 || !onSand) continue;
    gl.uniform4f(pass.U.uPalm, palm.x, palm.y, palm.scale * (.35 + .65 * onSand), palm.variant);gl.uniform1f(pass.U.uPalmOpacity, palm.opacity * onSand);
    gl.uniform1f(pass.U.uPalmMirror, palm.mirror);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  scene.palms = scene.palms.filter(p => !p.retiring || p.opacity > .003);
  gl.disable(gl.BLEND);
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
 Object.assign(P,{warp:o.bend*.54,shallow:o.depth,shoal:Math.max(.1,o.shoal),speed:o.surf*.236,birds:o.birds,palms:o.palms,kayaks:o.boats,lagoon:+(S.id==='atoll'),reef:(o.reef||0)*.01,headland:o.anchor===2?-1200:o.mainland??(S.id==='atoll'?142:197),foam:o.foam,fly:o.fly})
 let sig=JSON.stringify([icons,P.sigma,P.warp,P.headland,P.adaptive])
 P.duration=growthSeconds(o)
 if(S.intro)signature=''
 const start=S.intro
 if(sig!==signature){
   if(settle||!P.duration||(!signature&&!start))refresh()
   else commit(!signature)
   signature=sig
 }else if((settle||!P.duration)&&curMix<1)refresh()
 syncBirds(false);syncKayaks()
}
function tick(seconds){
 clockMS=seconds*1000
 const dt=lastT?Math.min(.095,Math.max(0,(clockMS-lastT)/1000)):.032
 lastT=clockMS
 if(morphT0===null)morphT0=clockMS
 curMix=growthEase((clockMS-morphT0)/morphDur)
 if(oceanArrival)curMix=Math.pow(curMix,2.7)
 stepKayaks(dt,clockMS);stepBirds(dt)
 draw(clockMS);initial=false
}
return {tick,update,distance:curS,target:(x,y)=>sampleArr(FB.s,x,y),get progress(){return curMix},gl,cv,dispose(){gl.getExtension('WEBGL_lose_context')?.loseContext()}}
}
