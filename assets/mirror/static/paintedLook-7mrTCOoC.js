import{S as Pe,q as D,k as De,o as gt,c as He,N as Pt,j as Ie,s as se,l as ue,C as me}from"./index-DnpPUOOE.js";import{B as Dt,a as Ht,M as Ge,s as yt,b as Gt,P as Wt,c as Y,d as V,m as Q,H as xt,e as Ut,g as $t,t as Ee,i as Ae,L as qt,F as zt,E as _e}from"./gameScenes-CMORUvF7.js";import{j as Ys}from"./gameScenes-CMORUvF7.js";import{W as pe,e as ve}from"./artUrl-CooWXDtT.js";import{a as m,L as Oe,S as Z,b as we,O as Bt,d as ge,e as bt,G as Kt,t as Qt,c as We,C as jt,r as Yt,P as Vt,p as Zt}from"./shaderWarmup-B2lnVOZQ.js";import{R as Xt}from"./RenderTexture-C647Xyc4.js";import"./chat-Mzfpzt-l.js";import"./Filter-q1FWyzYe.js";import"./defaultFilter.vert-Dw338EcB.js";import"./getUniformData-FTCyjiy5.js";const Jt=`#version 300 es
precision highp float;
precision highp int;
in vec2 vWorld;
out vec4 finalColor;

uniform highp sampler2D uData;
uniform float uShape;       // 0 flat-top (odd-q), 1 pointy-top (odd-r)
uniform vec2 uUnit;         // world points per regular-hex unit (corner radius 1)
uniform vec2 uWorldCells;   // the world's size in cells
uniform float uCellPoints;  // a cell's width, world points
uniform float uQuality;     // 2 High, 1 Medium, 0 Low
uniform float uPulse;       // 0..1, the slow pulse (0 off High)
uniform float uGroup;       // 1: alliance and neutral cells draw their group sides (map pin clustering)
uniform vec3 uYou;
uniform vec3 uAlliance;
uniform vec3 uOther;
uniform vec3 uHostile;
uniform vec3 uFriend;
uniform vec3 uPinned;
uniform vec3 uPinnedCentre;
uniform vec3 uRim;          // the dark rim under every line
uniform float uRimAlpha;

const float SQRT3 = 1.7320508;

// Shares of a cell's width: the line's distance in from the edge, its half width, the glow's
// reach either side of it, and how far the haze fades in.
const float LINE_INSET = 0.04;
const float LINE_HALF = 0.013;
const float GLOW = 0.05;
const float HAZE = 0.22;
// The dark rim's width either side of the line, a share of a cell's width.
const float RIM = 0.012;

const vec2 STEPS[6] = vec2[6](
  vec2(1.0, 0.0), vec2(1.0, -1.0), vec2(0.0, -1.0), vec2(-1.0, 0.0), vec2(-1.0, 1.0), vec2(0.0, 1.0));

vec2 axialOf(vec2 h) {
  return uShape < 0.5
    ? vec2(2.0 / 3.0 * h.x, -1.0 / 3.0 * h.x + SQRT3 / 3.0 * h.y)
    : vec2(SQRT3 / 3.0 * h.x - 1.0 / 3.0 * h.y, 2.0 / 3.0 * h.y);
}

vec2 centreOf(vec2 qr) {
  return uShape < 0.5
    ? vec2(1.5 * qr.x, SQRT3 * (qr.y + qr.x * 0.5))
    : vec2(SQRT3 * (qr.x + qr.y * 0.5), 1.5 * qr.y);
}

vec2 roundAxial(vec2 f) {
  vec3 cube = vec3(f, -f.x - f.y);
  vec3 r = floor(cube + 0.5);
  vec3 d = abs(r - cube);
  if (d.x > d.y && d.x > d.z) r.x = -r.y - r.z;
  else if (d.y > d.z) r.y = -r.x - r.z;
  return r.xy;
}

ivec2 toOffset(vec2 qr) {
  int q = int(qr.x);
  int r = int(qr.y);
  return uShape < 0.5 ? ivec2(q, r + (q - (q & 1)) / 2) : ivec2(q + (r - (r & 1)) / 2, r);
}

float segmentDistance(vec2 p, vec2 a, vec2 b) {
  vec2 e = b - a;
  float t = clamp(dot(p - a, e) / dot(e, e), 0.0, 1.0);
  return length(p - a - t * e);
}

void main() {
  vec2 h = vWorld / uUnit;
  vec2 qr = roundAxial(axialOf(h));
  ivec2 cell = toOffset(qr);
  if (cell.x < 0 || cell.y < 0 || float(cell.x) >= uWorldCells.x || float(cell.y) >= uWorldCells.y) discard;
  vec4 data = texelFetch(uData, cell, 0);
  int relation = int(data.r * 255.0 + 0.5);
  int mask = int(data.g * 255.0 + 0.5);
  // B (borders.ts), map pin clustering zoomed out: bit 7 = under a plaque, no border ("quiet");
  // bits 0-5 = the group sides, drawn instead of the owner's for alliance and neutral cells while
  // uGroup is on (one outline round joined tiles, none round a lone one).
  int b = int(data.b * 255.0 + 0.5);
  if ((b & 128) != 0) discard;
  if (uGroup > 0.5 && (relation == 2 || relation == 3)) mask = b & 63;
  if (relation == 0 || mask == 0) discard;

  // World points from the cell's centre, and to the nearest border side.
  vec2 p = (h - centreOf(qr)) * uUnit;
  // along: how far along the nearest side, 0..1 corner to corner, for the hostile dashes.
  float d = 1e9;
  float along = 0.0;
  for (int k = 0; k < 6; k++) {
    if ((mask & (1 << k)) == 0) continue;
    vec2 m = centreOf(STEPS[k]) * 0.5;
    vec2 t = vec2(-m.y, m.x) / length(m) * 0.5;
    vec2 a = (m - t) * uUnit;
    vec2 e = (m + t) * uUnit - a;
    float s = clamp(dot(p - a, e) / dot(e, e), 0.0, 1.0);
    float dist = length(p - a - s * e);
    if (dist < d) {
      d = dist;
      along = s;
    }
  }

  // The relation's colour and line: 1 yours, 2 alliance, 3 neutral, 4 hostile, 5 friend, 6 pinned.
  vec3 colour = uOther;
  float halfK = 1.0;
  float glowK = 1.0;
  float hazeK = 1.0;
  float doubleGap = 0.0;
  bool dashed = false;
  bool triple = false;
  if (relation == 1) { colour = uYou; halfK = 1.5; }
  else if (relation == 2) { colour = uAlliance; }
  else if (relation == 3) { colour = uOther; halfK = 0.8; glowK = 0.6; hazeK = 0.5; }
  else if (relation == 4) { colour = uHostile; halfK = 1.2; dashed = true; }
  else if (relation == 5) { colour = uFriend; halfK = 0.7; doubleGap = 0.018; }
  else { colour = uPinned; halfK = 0.75; doubleGap = 0.034; glowK = 1.35; triple = true; }

  float cellPts = uCellPoints;
  float haze = uQuality > 0.5 ? HAZE * hazeK * cellPts : 0.0;
  float glowReach = (uQuality > 0.5 ? GLOW : GLOW * 0.6) * cellPts;
  float gap = doubleGap * cellPts;
  if (d > max(haze, (LINE_INSET + GLOW + RIM) * cellPts + gap)) discard;

  // The line: at least about one pixel wide however far out the camera is. A double line is two
  // strokes either side of the line's middle; zoomed far out they merge into one.
  float pixel = max(fwidth(d), 1e-4);
  float fromCentre = abs(d - LINE_INSET * cellPts);
  float fromLine = abs(fromCentre - gap);
  // A pinned friend adds a third stroke down the middle: three lines to a friend's two.
  if (triple) fromLine = min(fromLine, fromCentre);
  float half_ = max(LINE_HALF * halfK * cellPts, 0.9 * pixel);
  float line = 1.0 - smoothstep(half_ - 0.5 * pixel, half_ + 0.75 * pixel, fromLine);
  // The dark rim round the whole band (and between a double line's strokes).
  float rimOuter = gap + half_ + max(RIM * cellPts, pixel);
  float rim = 1.0 - smoothstep(rimOuter - 0.5 * pixel, rimOuter + 0.75 * pixel, fromCentre);

  // Hostile: dashes, one at each corner and two along each side; solid-ish once too small to see.
  float on = 1.0;
  if (dashed) {
    float u = along * 3.0;
    float w = max(fwidth(u), 1e-4);
    on = 1.0 - smoothstep(0.3 - w, 0.3 + w, abs(u - floor(u + 0.5)));
    on = mix(on, 0.75, smoothstep(0.12, 0.3, w));
  }
  line *= on;
  rim *= on;

  float glow = exp(-pow(fromLine / max(glowReach, pixel), 2.0) * 2.2) * on;
  float hazeA = haze > 0.0 ? (1.0 - smoothstep(0.0, haze, d)) * 0.2 : 0.0;

  float pulse = 1.0 + 0.22 * (uPulse - 0.5) * 2.0 * step(1.5, uQuality);
  // The glow gives way where the rim is, so the dark edge shows.
  float glowA = clamp(glow * 0.75 * glowK * pulse, 0.0, 1.0) * (1.0 - 0.75 * rim);
  float a = max(max(line, glowA), hazeA);
  // The middle of the line runs towards white, as a glowing tube does.
  vec3 rgb = mix(colour, mix(colour, vec3(1.0), 0.4), line);
  // A pinned friend's middle stroke is gold: the green triple with a gold heart.
  if (triple) {
    float heart = (1.0 - smoothstep(half_ - 0.5 * pixel, half_ + 0.75 * pixel, fromCentre)) * on;
    rgb = mix(rgb, mix(uPinnedCentre, vec3(1.0), 0.2), heart);
  }
  // The colour over the rim, premultiplied.
  float rimA = rim * uRimAlpha;
  float outA = a + rimA * (1.0 - a);
  finalColor = vec4(rgb * a + uRim * rimA * (1.0 - a), outA);
}
`,eo=2,to=.5,oo=.09,so=.14,ao=.35,ro=.28,io=.46,no=1.2,lo=.005,co=.05,ho=1,Ye=[.3,.72],Ve=[.45,.85],fo=2.2,Ze=[.7,.44],uo=.2,mo=.42,po=.6,vo=1.25,wo=.75,Xe=[.17,.34],go=.55,yo=.38,Rt=.19,kt=.13,Et=.21,At=.45,le={reeds:.34,lilies:.16,rocks:.1,log:.012},X={high:1,medium:.5,low:.2},q={decals:3,seaRocks:2,forest:2,marshRocks:4},_t=Object.values(q).reduce((o,e)=>o+e,0),ye=4*(q.decals+q.seaRocks),Se=ye+4,Fe=ye+4*q.forest,J=Fe+4,xo=J+6,bo=J+7,Ro=J+8,ko=J+10,Eo=J+11,k=o=>o.toFixed(4),Ao=`
const float FEATURE_RADIUS = ${k(eo)};
const float CANOPY_SHARE = ${k(to)};
const float EDGE_WANDER = ${k(oo)};
const float CROWN_BUMP = ${k(so)};
const float CROWN_GRID = ${k(ao)};
const float CLEARING_INNER = ${k(ro)};
const float CLEARING_OUTER = ${k(io)};
const float CLEARING_CUT = ${k(no)};
const float SHORE_START = ${k(lo)};
const float SHORE_END = ${k(co)};
const float SHORE_CUT = ${k(ho)};
const vec2 ROCK_FADE = vec2(${k(Ye[0])}, ${k(Ye[1])});
const vec2 MARSH_FADE = vec2(${k(Ve[0])}, ${k(Ve[1])});
const float MARSH_WATER_SCALE = ${k(fo)};
const vec2 MARSH_WATER_LEVEL = vec2(${k(Ze[0])}, ${k(Ze[1])});
const float ISLET_INNER = ${k(uo)};
const float ISLET_OUTER = ${k(mo)};
const float ISLET_LIFT = ${k(po)};
const float GOO_GRID = ${k(vo)};
const float GOO_CHANCE = ${k(wo)};
const vec2 GOO_SIZE = vec2(${k(Xe[0])}, ${k(Xe[1])});
const float GOO_FLAT = ${k(go)};
const float GOO_DEEP = ${k(yo)};
const float MARSH_GRID = ${k(Rt)};
// The sprite pieces' grid (a share of a cell's width); a piece is at most two squares wide and tall.
const float FEATURE_GRID = ${k(kt)};
// The canopy's shadow on the meadow: cast down and right (the sun is top-left), hex units.
const vec2 CANOPY_SHADOW = vec2(0.1, 0.16);
const float CANOPY_SCALE = 0.62;
// The marsh (mock-up B): wet mossy banks, dark wet mud at the water's edge, shallow water lighter
// by the bank, and the glowing lime goo with its dark outline, glow and rings.
const vec3 MARSH_BANK = vec3(0.33, 0.45, 0.13);
const vec3 MARSH_MUD = vec3(0.19, 0.22, 0.09);
const vec3 MARSH_SHALLOW = vec3(0.35, 0.45, 0.19);
const vec3 MARSH_WATER = vec3(0.2, 0.3, 0.15);
const vec3 MARSH_WATER_TEX = vec3(0.286, 0.38, 0.184);
const vec3 MARSH_REFLECT = vec3(0.46, 0.56, 0.46);
const vec3 GOO_EDGE = vec3(0.47, 0.78, 0.03);
const vec3 GOO = vec3(0.64, 0.93, 0.04);
const vec3 GOO_LIGHT = vec3(0.86, 1.0, 0.42);
const vec3 GOO_RIM = vec3(0.16, 0.32, 0.06);
const vec3 GOO_GLOW = vec3(0.5, 0.82, 0.12);

struct Features {
  vec3 share;     // forest, rocks, marsh (0..1)
  float water;    // the water's share
  float clearing; // how much of a camp's clearing in a forest (0..1)
  float islet;    // how much of a camp's mossy island in a marsh (0..1)
};

// The features' smooth shares round hex point h (canopy.ts featureShares).
Features featuresNear(vec2 h) {
  Features fe;
  fe.share = vec3(0.0);
  fe.water = 0.0;
  fe.clearing = 0.0;
  fe.islet = 0.0;
  vec2 qr = roundAxial(axialOf(h));
  float sw = 0.0;
  for (int k = 0; k < 7; k++) {
    vec2 cell = k == 6 ? qr : qr + NEIGHBOURS[k];
    vec2 d = h - centreOf(cell);
    float r2 = dot(d, d) / (FEATURE_RADIUS * FEATURE_RADIUS);
    if (r2 >= 1.0) continue;
    vec4 t = cellAt(toOffset(cell));
    int g = groundOf(t);
    if (g >= ${m.FOG}) continue;
    float u = 1.0 - r2;
    float w = u * u * u;
    sw += w;
    if (isWater(g)) { fe.water += w; continue; }
    int lf = int(t.g * 255.0 + 0.5);
    if (lf == ${Oe.FOREST}) {
      fe.share.x += w;
      if (occupiedOf(t)) fe.clearing = max(fe.clearing, 1.0 - smoothstep(CLEARING_INNER, CLEARING_OUTER, length(d)));
    }
    else if (lf == ${Oe.ROCKS}) fe.share.y += w;
    else if (lf == ${Oe.MARSH}) {
      fe.share.z += w;
      if (occupiedOf(t)) fe.islet = max(fe.islet, 1.0 - smoothstep(ISLET_INNER, ISLET_OUTER, length(d)));
    }
  }
  if (sw > 1e-4) {
    fe.share /= sw;
    fe.water /= sw;
  }
  return fe;
}

// Rounded treetops: a dome (0..1) on each jittered crown, the highest one round h.
float crowns(vec2 h) {
  vec2 p = h / CROWN_GRID;
  vec2 base = floor(p);
  float best = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 id = base + vec2(float(i), float(j));
      vec2 c = id + 0.2 + 0.6 * vec2(hash12(id + 3.1), hash12(id + 8.7));
      float r = 0.6 + 0.3 * hash12(id + 5.5);
      float d = length(p - c) / r;
      best = max(best, sqrt(max(0.0, 1.0 - d * d)));
    }
  }
  return best;
}

// The canopy's edge value at hex point h (> 0 is canopy): canopy.ts canopyEdge plus its wander and
// crowns. The crowns are skipped far from any forest, where they cannot matter.
float canopyEdge(vec2 h, Features fe) {
  float e = fe.share.x - CANOPY_SHARE - CLEARING_CUT * fe.clearing
    - SHORE_CUT * smoothstep(SHORE_START, SHORE_END, fe.water);
  if (fe.share.x < 0.02) return e;
  e += EDGE_WANDER * (fbm(h * 1.1 + 61.0) - 0.5) * 2.0;
  e += CROWN_BUMP * (crowns(h) - 0.5);
  return e;
}

// The canopy's treetops (mock-up B): jittered domes on a grid of the given size (hex units), radius
// rMin..rMin + rSpan of a grid square. Returns how far up the front dome the point is (0 at its rim
// or in a gap, 1 at its top); n is its surface's slant, crease the line where two domes meet (1 on
// it), roll the dome's own random number. A dome lower on the screen stands in front of the one
// above it.
float dome(vec2 p, float rMin, float rSpan, float seed, out vec2 n, out float crease, out float roll) {
  vec2 base = floor(p);
  float best = -1.0;
  float second = -1.0;
  float top = 0.0;
  n = vec2(0.0);
  roll = 0.5;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 id = base + vec2(float(i), float(j));
      vec2 c = id + 0.2 + 0.6 * vec2(hash12(id + 3.1 + seed), hash12(id + 8.7 + seed));
      float r = rMin + rSpan * hash12(id + 5.5 + seed);
      vec2 d = (p - c) / r;
      float d2 = dot(d, d);
      if (d2 >= 1.0) continue;
      float z = sqrt(1.0 - d2);
      float rank = z * r + 0.3 * c.y;
      if (rank > best) {
        second = best;
        best = rank;
        top = z;
        n = d;
        roll = hash12(id + 13.3 + seed);
      } else if (rank > second) second = rank;
    }
  }
  crease = second > -1.0 ? 1.0 - smoothstep(0.0, 0.16, best - second) : 0.0;
  return top;
}

const vec3 CROWN_LIGHT = vec3(-0.5, -0.62, 0.6);

// The canopy's colour (mock-up B): big rounded treetops with deep shade in the gaps between them,
// sunlit and warmer on their top-left sides; the canopy texture's small painted crowns are the leaf
// clumps on each. Patches of lighter and deeper green run across the mass, and the crowns darken
// towards its edge.
vec3 canopyColour(vec2 uv, vec2 dx, vec2 dy, vec2 h, float e, float cellPixels) {
  // Lumpy crown outlines: the crowns' grid warped a little at the clumps' size, and on High a finer
  // fringe of leaves (faded as the cells get small, before it can shimmer).
  vec2 warp = vec2(valueNoise(h * 9.0 + 1.3), valueNoise(h * 9.0 + 7.9)) - 0.5;
  if (uQuality > 1.5) warp += 0.4 * smoothstep(90.0, 160.0, cellPixels) * (vec2(valueNoise(h * 31.0 + 4.1), valueNoise(h * 31.0 + 2.6)) - 0.5);
  vec2 cn;
  float crease;
  float roll;
  // The lit domes are smaller than the edge's crowns: many treetops in one solid mass, not big scales.
  float top = dome(h / (CROWN_GRID * 0.62) + 0.22 * warp, 0.58, 0.3, 0.0, cn, crease, roll);
  vec3 c = sampleGround(${m.CANOPY}, uv * CANOPY_SCALE, dx * CANOPY_SCALE, dy * CANOPY_SCALE);
  c = pow(c, vec3(1.22, 1.12, 1.0)) * 0.88;
  vec3 n = normalize(vec3(cn, max(top, 0.05) * 0.75));
  float lit = max(0.0, dot(n, normalize(CROWN_LIGHT)));
  float ao = mix(0.42, 1.0, smoothstep(0.0, 0.6, top)) * (1.0 - 0.2 * crease);
  c *= mix(0.56, 1.5, lit) * ao;
  // Sunlit tops turn warmer, yellow-green; the shade bluer.
  c = mix(c * vec3(0.88, 0.96, 1.1), c * vec3(1.2, 1.08, 0.64), smoothstep(0.4, 0.85, lit));
  // Each crown its own green: some yellower, some bluer.
  c *= mix(vec3(0.92, 0.98, 1.06), vec3(1.08, 1.03, 0.86), roll);
  float patchy = valueNoise(h * 0.55 + 3.0);
  c *= mix(vec3(0.84, 0.9, 0.92), vec3(1.05, 1.04, 0.96), smoothstep(0.2, 0.8, patchy));
  c *= mix(0.8, 1.0, smoothstep(0.0, 0.16, e));
  return c;
}

// A smooth two-octave noise for the marsh's water: rounded pools and banks, not ragged ones.
float marshNoise(vec2 p) {
  return 0.7 * valueNoise(p) + 0.3 * valueNoise(p * 2.1 + 5.0);
}

// How deep into the marsh a point is (0 at its fading edge, 1 well in), from its share and a ragged noise.
float marshDeep(float share, float ragged) {
  return smoothstep(0.55, 0.95, share + 0.3 * ragged);
}

// The marsh's water at hex point h (canopy.ts marshWaterLevel): > 0 is water, < 0 the bank.
float marshWet(vec2 h, float deep, float islet) {
  float level = mix(MARSH_WATER_LEVEL.x, MARSH_WATER_LEVEL.y, deep) + ISLET_LIFT * islet;
  return marshNoise(h * MARSH_WATER_SCALE + 77.0) - level;
}

// The goo pool of grid square id (canopy.ts gooPool): its distance at h in the pool's own round space
// (the camera's slant undone, so its rings come out as flat ovals), < 0 inside; centre is its middle.
float gooSquare(vec2 id, vec2 h, out vec2 centre) {
  centre = vec2(1e4);
  if (hash12(id + 71.3) > GOO_CHANCE) return 1e4;
  float rx = mix(GOO_SIZE.x, GOO_SIZE.y, hash12(id + 1.7));
  float room = max(0.0, GOO_GRID * 0.5 - 1.7 * rx);
  centre = (id + 0.5) * GOO_GRID + room * (2.0 * vec2(hash12(id + 2.9), hash12(id + 4.3)) - 1.0) * vec2(1.0, 0.6);
  vec2 q = (h - centre) * vec2(1.0, 1.0 / GOO_FLAT);
  float dist = length(q) - rx;
  float turn = hash12(id + 6.1) * 6.2832;
  float side = 3.1416 * (0.75 + 0.5 * hash12(id + 8.9));
  for (int k = 0; k < 2; k++) {
    float angle = turn + (k == 0 ? 0.0 : side);
    float r = rx * (0.55 + 0.15 * cos(angle * 3.0));
    float lobe = length(q - vec2(cos(angle), sin(angle)) * rx * 0.95) - r;
    float m = clamp(0.5 + 0.5 * (lobe - dist) / 0.08, 0.0, 1.0);
    dist = mix(lobe, dist, m) - 0.08 * m * (1.0 - m);
  }
  // A slow wobble on the edge, so no pool is a clean oval.
  return dist + 0.05 * (valueNoise(q * 5.0 + id * 3.7) - 0.5);
}

// The nearest goo pool round h: the pools of the four grid squares nearest it (a pool's body stays in
// its square; its glow and rings can reach the next one).
float gooNear(vec2 h, out vec2 centre) {
  vec2 base = floor(h / GOO_GRID - 0.5);
  float best = 1e4;
  centre = vec2(1e4);
  for (int k = 0; k < 4; k++) {
    vec2 c;
    float d = gooSquare(base + vec2(float(k % 2), float(k / 2)), h, c);
    if (d < best) { best = d; centre = c; }
  }
  return best;
}

// The marsh (mock-up B): mostly shallow dark-green water (its texture), between wet mossy banks with
// dark mud at the water's edge, and glowing lime goo pools with a dark outline, a soft glow and faint
// rings on the water round them. deep is how far inside the marsh (0 at its fading edge, 1 well in).
vec3 marshColour(vec3 land, vec3 water, vec2 h, float deep, float islet) {
  vec3 c = mix(land, MARSH_BANK, 0.45) * (0.9 + 0.2 * valueNoise(h * 3.1 + 9.0));
  float wet = marshWet(h, deep, islet);
  vec2 pc;
  float goo = gooNear(h, pc);
  // A pool only well inside the marsh and off a camp's island; it always lies in water.
  if (goo < 0.45) {
    Features at = featuresNear(pc);
    float pd = marshDeep(at.share.z, valueNoise(pc * 1.3 + 5.0) - 0.5);
    if (pd < GOO_DEEP || at.islet > 0.05 || at.water > 0.01) goo = 1e4;
  }
  wet = max(wet, 0.1 - 0.45 * max(goo, 0.0));
  float aw = max(fwidth(wet), 1e-4);
  float inWater = smoothstep(-aw, aw, wet);
  float rim = smoothstep(-0.035, -0.005, wet) * (1.0 - inWater);
  c = mix(c, MARSH_MUD, 0.5 * rim);
  // The water texture is soft; mock-up B's water swings from near-black green to pale sky reflections.
  vec3 w = MARSH_WATER + clamp((water - MARSH_WATER_TEX) * 2.2, vec3(-0.2), vec3(0.1));
  float sky = smoothstep(0.55, 0.85, valueNoise(h * vec2(0.9, 2.4) + 41.0));
  w = mix(w, MARSH_REFLECT, 0.4 * sky);
  w = mix(w, MARSH_SHALLOW, 0.55 * (1.0 - smoothstep(0.0, 0.07, wet)));
  w *= 1.0 - 0.12 * (1.0 - smoothstep(0.0, 0.02, wet));
  c = mix(c, w, inWater);
  float ag = min(max(fwidth(goo), 1e-4), 0.05);
  if (goo > 0.4) return c;
  float outside = max(goo, 0.0);
  c = mix(c, GOO_GLOW, 0.3 * exp(-outside / 0.05) * smoothstep(-ag, ag, goo));
  float broken = smoothstep(0.25, 0.6, valueNoise(h * 4.0 + 17.0));
  float rings = (1.0 - smoothstep(0.0, 0.008 + ag, abs(goo - 0.07))) * 0.35 * broken;
  c = mix(c, GOO_LIGHT * 0.85, rings * smoothstep(0.0, 0.02, goo));
  float inner = -min(goo, 0.0);
  vec3 body = mix(GOO_EDGE, GOO, smoothstep(0.0, 0.08, inner));
  // Lighter swirls following the pool's shape (inner contours, broken up) and a wet glint.
  float swirl = valueNoise((h - pc) * vec2(5.0, 9.0) + pc * 3.0);
  float contour = (1.0 - smoothstep(0.0, 0.01 + ag, abs(inner - 0.05 - 0.03 * swirl)))
    + 0.8 * (1.0 - smoothstep(0.0, 0.01 + ag, abs(inner - 0.12 - 0.05 * swirl)));
  body = mix(body, GOO_LIGHT, 0.75 * contour * smoothstep(0.3, 0.6, swirl));
  body = mix(body, vec3(0.95, 1.0, 0.7), 0.6 * smoothstep(0.72, 0.8, swirl) * smoothstep(0.06, 0.1, inner));
  body = mix(GOO_RIM, body, smoothstep(0.004, 0.022 + ag, inner));
  return mix(c, body, smoothstep(ag, -ag, goo));
}

// The sprite pieces (edge trees, pines, boulders, stones; the marsh's pieces) stand on jittered
// grids. Which piece a grid square holds, if any, hangs on the square alone, never on the pixel, so
// it is worked out once per square by a small program of its own (PlacementLayer.ts, plan step
// 10: done per pixel, these checks made the ground shader take 40 s to compile on Windows) and the
// ground shader only reads the answer (placedAt) and draws the sprite.

// A feature square's foot and frame size (world points).
void featureSquare(vec2 id, out vec2 foot, out float s) {
  float grid = FEATURE_GRID * uCellPoints;
  foot = (id + vec2(hash12(id + 21.7), hash12(id + 33.1))) * grid;
  s = grid * (1.55 + 0.45 * hash12(id + 12.4));
}

// Which edge tree, pine, boulder or stone stands on square id, if any (each kept only where its
// foot suits it, checked with the same shares as the pixel), as a placement texel: r frame + 1, g
// size, b flags (1 cut to the frame's top 0.7: a pine poking out of the canopy; 2 a tree, which
// fades with the trees). density is the Quality's share (canopy.ts).
vec4 featurePlace(vec2 id, float density) {
  vec4 none = vec4(0.0, 0.0, 0.0, 1.0);
  float pick = hash12(id * 0.77 + 5.3);
  if (pick > density) return none;
  vec2 foot;
  float s;
  featureSquare(id, foot, s);
  vec2 fh = foot / uUnit;
  vec2 off;
  vec4 t = trueCellAt(fh, off);
  if (!isLand(groundOf(t))) return none;
  Features fe = featuresNear(fh);
  if (fe.water > 0.01 || max(fe.share.x, max(fe.share.y, fe.share.z)) < 0.12) return none;
  if (riverAt(foot).y > -0.04) return none;
  bool occupied = occupiedOf(t);
  float roll = hash12(id + 47.9);
  float kind = hash12(id + 63.1);
  int frame = -1;
  float size = 1.0;
  float flags = 0.0;
  if (fe.share.x > 0.05) {
    float e = canopyEdge(fh, fe);
    bool clear = occupied && length(off) < CLEARING_OUTER + 0.12;
    if (e > 0.1) {
      if (roll < 0.09) { frame = ${Se} + int(kind * 4.0); size = 1.0; flags = 3.0; }
    } else if (e < -0.005 && e > -0.12 && !clear) {
      if (roll < 0.8) { frame = kind < 0.75 ? ${ye} + int(kind / 0.75 * 4.0) : ${Se} + int((kind - 0.75) * 16.0); flags = 2.0; }
    } else if (e <= -0.12 && e > -0.34 && !clear) {
      if (roll < 0.22 * (1.0 + e / 0.34)) { frame = kind < 0.6 ? ${ye} + int(kind / 0.6 * 4.0) : ${Se} + int((kind - 0.6) * 10.0); size = 0.85; flags = 2.0; }
    }
  }
  if (frame < 0 && fe.share.y > 0.2 && !(occupied && length(off) < 0.45)) {
    float rocky = smoothstep(0.25, 0.8, fe.share.y);
    // Boulders of mixed sizes (mock-up B's rocks are a few big lit ones among smaller ones).
    if (roll < 0.36 * rocky) { frame = ${Fe} + int(kind * 4.0); size = (0.68 + 0.32 * hash12(id + 81.7)) * (0.85 + 0.15 * rocky); }
    else if (roll < 0.58 * rocky) { frame = kind < 0.5 ? 6 : 8; size = 0.55; }
  }
  if (frame < 0) return none;
  return vec4(float(frame + 1) / 255.0, size, flags / 255.0, 1.0);
}

// Edge trees, pines, boulders and stones (placed by featurePlace). near fades the small pieces out
// as cells get small, trees fades the trees.
vec3 drawFeatures(vec3 colour, vec2 p, vec2 wdx, vec2 wdy, float trees, float near, float density) {
  float grid = FEATURE_GRID * uCellPoints;
  vec2 first = floor(p / grid) - vec2(1.0, 0.0);
  for (int j = 0; j < 3; j++) {
    for (int i = 0; i < 3; i++) {
      vec2 id = first + vec2(float(i), float(j));
      if (hash12(id * 0.77 + 5.3) > density) continue;
      vec2 foot;
      float s;
      featureSquare(id, foot, s);
      vec2 local = (p - foot) / s + vec2(0.5, 1.0);
      if (local.x < 0.0 || local.x > 1.0 || local.y < 0.0 || local.y > 1.0) continue;
      vec4 placed = placedAt(id, uFeatureRect, uPlaceAt.z);
      int frame = int(placed.r * 255.0 + 0.5) - 1;
      if (frame < 0) continue;
      int flags = int(placed.b * 255.0 + 0.5);
      float size = placed.g;
      float fade = (flags & 2) != 0 ? trees : near;
      if (fade <= 0.0) continue;
      // A smaller piece keeps its foot where it was; it shrinks inside the same frame.
      vec2 at = vec2(0.5 + (local.x - 0.5) / size, 1.0 - (1.0 - local.y) / size);
      if (at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0) continue;
      vec4 sprite = spriteSample(frame, p, foot, s * size, hash12(id + 9.9) < 0.5, wdx, wdy) * fade;
      if ((flags & 1) != 0) sprite *= 1.0 - smoothstep(0.6, 0.74, at.y);
      if (frame == 6 || frame == 8) sprite.rgb = darken(sprite, STONE_GAMMA);
      colour = colour * (1.0 - sprite.a) + sprite.rgb;
    }
  }
  return colour;
}

// A marsh square's foot and frame size (world points).
void marshSquare(vec2 id, out vec2 foot, out float s) {
  float grid = MARSH_GRID * uCellPoints;
  foot = (id + vec2(hash12(id + 21.7), hash12(id + 33.1))) * grid;
  s = grid * (1.6 + 0.4 * hash12(id + 12.4));
}

// The marsh's pieces (mock-up B) on their own, larger jittered grid: tall cattail clumps (most by the
// water's edge), reed tufts, lily pad clusters on the water, wet rocks by the bank and now and then a
// fallen log; none on a camp's island or in a goo pool. Which one square id holds, as a placement
// texel (r frame + 1, g size); density as featurePlace.
vec4 marshPlace(vec2 id, float density) {
  vec4 none = vec4(0.0, 0.0, 0.0, 1.0);
  if (hash12(id * 0.61 + 2.9) > density) return none;
  vec2 foot;
  float s;
  marshSquare(id, foot, s);
  vec2 fh = foot / uUnit;
  vec2 off;
  vec4 t = trueCellAt(fh, off);
  if (!isLand(groundOf(t))) return none;
  Features fe = featuresNear(fh);
  if (fe.share.z < 0.3 || fe.water > 0.01 || fe.islet > 0.3) return none;
  if (riverAt(foot).y > -0.04) return none;
  float deep = marshDeep(fe.share.z, valueNoise(fh * 1.3 + 5.0) - 0.5);
  float wet = marshWet(fh, deep, fe.islet);
  vec2 pc;
  if (gooNear(fh, pc) < 0.04) return none;
  float inMarsh = smoothstep(0.3, 0.7, fe.share.z);
  float edge = 1.0 - smoothstep(0.0, 0.12, abs(wet));
  float roll = hash12(id + 47.9);
  float kind = hash12(id + 63.1);
  float reeds = ${le.reeds.toFixed(3)} * inMarsh * (0.55 + 0.9 * edge);
  float lilies = reeds + ${le.lilies.toFixed(3)} * inMarsh;
  float rocks = lilies + ${le.rocks.toFixed(3)} * inMarsh;
  float logs = rocks + ${le.log.toFixed(3)} * inMarsh;
  int frame = -1;
  float size = 1.0;
  if (roll < reeds) {
    frame = kind < 0.78 ? ${J} + int(kind / 0.78 * 6.0) : kind < 0.9 ? ${xo} : ${bo};
    size = 0.82 + 0.18 * hash12(id + 2.2);
  } else if (roll < lilies) {
    if (wet <= 0.03) return none;
    frame = ${Ro} + (kind < 0.5 ? 0 : 1);
    size = 0.62;
  } else if (roll < rocks) {
    if (abs(wet) >= 0.09) return none;
    frame = kind < 0.6 ? ${Eo} : ${Fe} + int(kind * 7.0) % 4;
    size = 0.55;
  } else if (roll < logs) {
    if (wet <= 0.0 || deep <= 0.5) return none;
    frame = ${ko};
    size = 0.95;
  }
  if (frame < 0) return none;
  return vec4(float(frame + 1) / 255.0, size, 0.0, 1.0);
}

// The marsh's pieces (placed by marshPlace); near as drawFeatures.
vec3 drawMarsh(vec3 colour, vec2 p, vec2 wdx, vec2 wdy, float near, float density) {
  float grid = MARSH_GRID * uCellPoints;
  vec2 first = floor(p / grid) - vec2(1.0, 0.0);
  for (int j = 0; j < 3; j++) {
    for (int i = 0; i < 3; i++) {
      vec2 id = first + vec2(float(i), float(j));
      if (hash12(id * 0.61 + 2.9) > density) continue;
      vec2 foot;
      float s;
      marshSquare(id, foot, s);
      vec2 local = (p - foot) / s + vec2(0.5, 1.0);
      if (local.x < 0.0 || local.x > 1.0 || local.y < 0.0 || local.y > 1.0) continue;
      vec4 placed = placedAt(id, uMarshRect, uPlaceAt.w);
      int frame = int(placed.r * 255.0 + 0.5) - 1;
      if (frame < 0) continue;
      float size = placed.g;
      vec2 at = vec2(0.5 + (local.x - 0.5) / size, 1.0 - (1.0 - local.y) / size);
      if (at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0) continue;
      vec4 sprite = spriteSample(frame, p, foot, s * size, hash12(id + 9.9) < 0.5, wdx, wdy) * near;
      colour = colour * (1.0 - sprite.a) + sprite.rgb;
    }
  }
  return colour;
}
`,_o=2,Oo=.2,So=.66,Co=1.35,Lo=22,To=2.2,Je=1024,et=[{top:8,height:214},{top:238,height:107},{top:361,height:122}],U=et.map(({top:o,height:e})=>({top:o/Je,height:e/Je,depth:e/et[0].height})),Io=`
uniform sampler2D uCliffs;     // the three cliff face strips stacked, then scree and peak pieces
uniform float uCliffsReady;    // 1 once the cliff sheet has loaded

const float HILL_RADIUS = ${_o.toFixed(3)};
const float HILL_LIGHT = ${Oo.toFixed(4)};
const float HILL_DARKEST = ${So.toFixed(3)};
const float HILL_BRIGHTEST = ${Co.toFixed(3)};
const float CLIFF_DROP = ${Lo.toFixed(1)};
// A full face's depth (hex units, along the drop) for the tallest strip; the share of it drawn into
// the high cell (the rim sits that far back from the claims' line); the strip's repeat along the
// cliff (hex units); the lip's width and the shadow's reach where the face looks away.
const float FACE = ${To.toFixed(3)};
const float CLIFF_LOOK_UP = 0.85;
const float FACE_BACK = 0.3;
const float FACE_REPEAT = 4.5;
const float LIP = 0.08;
// The third cell keeps a cliff going (instead of tapering it off) when it stands this share of
// CLIFF_DROP above the low cell: runs of cliff read as one long rock face, as in mock-up B.
const float CLIFF_CARRY = 0.6;
const float SHADE_REACH = 0.32;
// The claim gaps (about hex units) round the rim kept clear of ground details: into the high
// ground, and down the low side to the face's foot.
const float CLIFF_CLEAR_HIGH = 0.35;
const float CLIFF_CLEAR_LOW = 0.9;
// The three strips' rows in the sheet (top, height, as shares of the sheet's height) and depths.
const vec4 STRIP_ROWS[3] = vec4[3](
  vec4(${U[0].top.toFixed(5)}, ${U[0].height.toFixed(5)}, ${U[0].depth.toFixed(3)}, 0.0),
  vec4(${U[1].top.toFixed(5)}, ${U[1].height.toFixed(5)}, ${U[1].depth.toFixed(3)}, 0.0),
  vec4(${U[2].top.toFixed(5)}, ${U[2].height.toFixed(5)}, ${U[2].depth.toFixed(3)}, 0.0));
const vec3 HILL_SUN = vec3(-0.55, -0.7, 0.75);

// The smooth height field at hex point h and its slope (height per hex unit): every known cell
// within HILL_RADIUS adds a bump (1 - (d/R)^2)^3, which reaches 0 with no kink before the cells
// this point does not look at. Water counts as the shore's height, fog and unloaded cells not at all.
vec3 hillAt(vec2 h) {
  vec2 qr = roundAxial(axialOf(h));
  float sw = 0.0;
  float sh = 0.0;
  vec2 sg = vec2(0.0);
  vec2 sgh = vec2(0.0);
  for (int k = 0; k < 7; k++) {
    vec2 cell = k == 6 ? qr : qr + NEIGHBOURS[k];
    vec2 d = h - centreOf(cell);
    float r2 = dot(d, d) / (HILL_RADIUS * HILL_RADIUS);
    if (r2 >= 1.0) continue;
    vec4 t = cellAt(toOffset(cell));
    int g = groundOf(t);
    if (g >= ${m.FOG}) continue;
    float height = max(t.r * 255.0, 98.0);
    float u = 1.0 - r2;
    float w = u * u * u;
    vec2 gw = (-6.0 / (HILL_RADIUS * HILL_RADIUS)) * u * u * d;
    sw += w;
    sh += w * height;
    sg += gw;
    sgh += gw * height;
  }
  if (sw < 1e-4) return vec3(100.0, 0.0, 0.0);
  float hh = sh / sw;
  return vec3(hh, (sgh - hh * sg) / sw);
}

// How the light falls on a slope, as a multiplier on the ground's colour (1 on the flat). Painted
// the way mock-up B's hills are (MR2 step 11): slopes facing the sun turn a warm, yellower lime,
// the far sides a deeper, cooler green (red falls fastest, green slowest, so shade stays green and
// never turns to mud), so the relief reads as colour as well as light.
vec3 hillShade(vec2 slope) {
  vec3 n = normalize(vec3(-slope * HILL_LIGHT, 1.0));
  vec3 sun = normalize(HILL_SUN);
  float lit = clamp(dot(n, sun) / sun.z, HILL_DARKEST, HILL_BRIGHTEST) - 1.0;
  return lit > 0.0 ? 1.0 + lit * vec3(1.15, 1.0, 0.55) : 1.0 + lit * vec3(1.2, 0.8, 0.95);
}

// The cliff round a point, from its three cells (Blend): the strongest pair of a high and a low cell
// CLIFF_DROP or more apart. The rim is the line half way between their centres (in the pushed
// point's space, so it wanders with the grounds' edges), straight and exact: no screen derivatives.
struct Cliff {
  bool on;
  float s;      // signed distance to the rim (hex units), > 0 on the low side
  vec2 n;       // unit direction from the high cell to the low one
  float drop;   // the height between them
  float mask;   // fades the cliff out where either cell stops being one of the three
  float pick;   // 0..1, which strip
  vec2 mid;     // the point half way between the two cells' centres (on the rim's line)
};

Cliff cliffOf(Blend b) {
  Cliff c;
  c.on = false;
  c.s = 0.0;
  c.n = vec2(0.0, 1.0);
  c.drop = 0.0;
  c.mask = 0.0;
  c.pick = 0.0;
  c.mid = vec2(0.0);
  int k = b.claim.x >= b.claim.y && b.claim.x >= b.claim.z ? 0 : b.claim.y >= b.claim.z ? 1 : 2;
  if (!isLand(b.g[k])) return c;
  // The other cell nearest in claim that stands CLIFF_DROP above or below the winner.
  int m = -1;
  float best = -9.0;
  for (int i = 0; i < 3; i++) {
    if (i == k || !isLand(b.g[i]) || abs(b.height[i] - b.height[k]) < CLIFF_DROP) continue;
    if (b.claim[i] > best) { best = b.claim[i]; m = i; }
  }
  if (m < 0) return c;
  int j = 3 - k - m;
  bool kHigh = b.height[k] > b.height[m];
  vec2 high = kHigh ? b.cen[k] : b.cen[m];
  vec2 low = kHigh ? b.cen[m] : b.cen[k];
  c.on = true;
  c.n = normalize(low - high);
  c.mid = 0.5 * (high + low);
  c.s = dot(b.hp - c.mid, c.n);
  c.drop = abs(b.height[k] - b.height[m]);
  c.mask = smoothstep(0.0, 0.14, min(b.bary[k], b.bary[m]));
  // The third cell carries the cliff on when it stands on the winner's side of the same drop;
  // otherwise the face tapers off before the line between the winner and it.
  bool carries = isLand(b.g[j]) && abs(b.height[j] - b.height[m]) >= CLIFF_DROP * CLIFF_CARRY
    && (b.height[j] > b.height[m]) == kHigh;
  if (!carries) c.mask *= smoothstep(0.0, 0.16, b.claim[k] - b.claim[j]);
  c.pick = fract((b.height[m] + b.height[k]) * 0.6180339);
  return c;
}

// A tall face hangs further down the screen than the three cells round its rim reach (they stop
// near the low cell's middle, which cut every face short: step 10's "short cliffs"). Below them the
// cliff is found again from a point CLIFF_LOOK_UP further up, where the rim's two cells are among
// the three (main() works out that point's Blend in its one blendAt loop), and placed by this
// point's own push, so the face runs on unbroken. Looked for only where the cell up there stands a
// cliff above this point's own land cell (one texel read).
bool cliffAbove(Blend b) {
  if (b.height[0] < 99.5 || !isLand(b.g[0])) return false;
  vec2 above = b.hp - vec2(0.0, CLIFF_LOOK_UP);
  return cellAt(toOffset(roundAxial(axialOf(above)))).r * 255.0 - b.height[0] >= CLIFF_DROP;
}

// This point's own cliff c joined with u, the one found from CLIFF_LOOK_UP above.
Cliff joinCliffs(Blend b, Cliff c, Cliff u) {
  if (!u.on || u.n.y < 0.2) return c;
  u.s = dot(b.hp - u.mid, u.n);
  if (u.s < 0.0) return c;
  if (c.on && distance(c.mid, u.mid) < 0.01) {
    c.mask = max(c.mask, u.mask);
    return c;
  }
  if (!c.on || u.mask > c.mask) return u;
  return c;
}

// One strip's colour (premultiplied) at (u along the cliff, v down the face 0..1).
vec4 stripSample(int strip, float u, float v, vec2 gx, vec2 gy) {
  if (v < 0.0 || v > 1.0) return vec4(0.0);
  vec4 row = STRIP_ROWS[strip];
  vec2 at = vec2(u, row.x + clamp(v, 0.004, 0.996) * row.y);
  vec4 c = textureGrad(uCliffs, at, gx * vec2(1.0, row.y), gy * vec2(1.0, row.y));
  return c;
}

// The cliff's face, lip and shadows over the ground colour. h is the hex point, hdx and hdy its
// screen derivatives.
vec3 drawCliff(vec3 colour, Cliff c, vec2 h, vec2 hdx, vec2 hdy) {
  if (!c.on || c.mask <= 0.0) return colour;
  vec2 n = c.n;
  float dist = c.s;
  // How much of the face the camera sees: all of it when the high ground is up the screen.
  float facing = clamp(n.y * 0.85 + 0.35, 0.0, 1.0);
  int strip = c.drop >= CLIFF_DROP + 12.0 || c.pick < 0.4 ? 0 : c.pick < 0.7 ? 1 : 2;
  float tall = mix(0.85, 1.15, smoothstep(CLIFF_DROP, CLIFF_DROP + 30.0, c.drop));
  float depth = FACE * STRIP_ROWS[strip].z * tall * facing;
  float lipShare = 1.0 - smoothstep(0.1, 0.5, facing);
  // The face hangs straight down the screen from the rim: how far below the rim this point is.
  float ny = max(n.y, 0.3);
  float down = dist / ny;
  // Along the rim (the strip's u), and its screen derivatives.
  vec2 along = vec2(n.y, -n.x) / FACE_REPEAT;
  float u = dot(h, along);
  vec2 gu = vec2(dot(hdx, along), dot(hdy, along));

  // The shadow the high ground throws on the low side's foot (and below a lip).
  float foot = depth * (1.0 - FACE_BACK);
  // It starts softly at the rim (a hard step there drew a straight dark line along the hex side).
  float shadow = (1.0 - smoothstep(foot, foot + SHADE_REACH, down)) * smoothstep(-0.08, 0.0, dist);
  colour *= 1.0 - 0.22 * shadow * c.mask * smoothstep(0.2, 0.6, facing);

  // The rocky lip where the face looks away: a band of rock on the high side's rim, ragged at
  // its top where the grass hangs over.
  if (lipShare > 0.0 && dist < 0.0 && dist > -LIP * 1.6 && uCliffsReady > 0.5) {
    float ragged = LIP * (0.7 + 0.6 * valueNoise(h * 6.0 + 3.1));
    float inLip = 1.0 - smoothstep(ragged * 0.85, ragged, -dist);
    float v = 0.35 + 0.5 * clamp(-dist / ragged, 0.0, 1.0);
    vec4 rock = stripSample(0, u, v, vec2(gu.x, 0.0), vec2(gu.y, 0.0));
    vec3 lipColour = rock.a > 0.01 ? rock.rgb / rock.a : colour;
    colour = mix(colour, lipColour * 1.05, 0.55 * inLip * lipShare * c.mask * rock.a);
  }

  // The face itself.
  if (depth > 0.03 && uCliffsReady > 0.5) {
    float top = -FACE_BACK * depth;
    float v = (down - top) / depth;
    if (v > -0.01 && v < 1.01) {
      vec2 gv = vec2(dot(hdx, n), dot(hdy, n)) / (ny * depth);
      vec4 face = stripSample(strip, u, v, vec2(gu.x, gv.x), vec2(gu.y, gv.y));
      // Lit a little by which way it faces (the strips carry their own top-left light).
      float lit = dot(normalize(vec3(n, 0.5)), normalize(HILL_SUN));
      face.rgb *= clamp(0.98 + 0.25 * lit, 0.82, 1.08);
      // Mock-up B's faces are a light, sunlit grey stone; the strips are painted a warmer brown, which
      // read as muddy gullies on the map (MR2 step 11): move the rock (not its grassy top) towards grey.
      float stone = dot(face.rgb, vec3(0.3, 0.5, 0.2));
      face.rgb = mix(face.rgb, stone * vec3(1.1, 1.05, 1.0), 0.55);
      // The strips' grassy tops are a bright lime: take most of their colour from the ground they
      // hang from, so the rim reads as that ground's edge (meadow, forest floor or gravel).
      float grassy = 1.0 - smoothstep(0.1, 0.26, v);
      face.rgb = mix(face.rgb, colour * face.a, 0.6 * grassy);
      face *= c.mask;
      colour = colour * (1.0 - face.a) + face.rgb;
    }
  }
  return colour;
}
`,Ot=.16,St=.4,tt=2048,ce=o=>Math.max(0,Math.min(255,Math.round(o*255))),Fo=(o,e,t,s)=>{const r=Math.max(1,e.x1-e.x0),n=Math.max(1,e.y1-e.y0);let i=s/t;i=Math.min(i,tt/r,tt/n);const l=Math.max(1,Math.ceil(r*i)),c=Math.max(1,Math.ceil(n*i)),d=r/l,w=n/c,E=Ot*t,g=new Float32Array(l*c).fill(-1/0),_=new Uint8Array(l*c*4);let y=!1;for(const A of o){const B=A.points;for(let K=0;K+1<B.length;K++){const T=B[K],N=B[K+1],a=Math.max(T.half,N.half)+E,h=Math.max(0,Math.floor((Math.min(T.x,N.x)-a-e.x0)/d)),f=Math.min(l-1,Math.ceil((Math.max(T.x,N.x)+a-e.x0)/d)),p=Math.max(0,Math.floor((Math.min(T.y,N.y)-a-e.y0)/w)),x=Math.min(c-1,Math.ceil((Math.max(T.y,N.y)+a-e.y0)/w));if(f<h||x<p)continue;const u=N.x-T.x,v=N.y-T.y,R=u*u+v*v;for(let S=p;S<=x;S++){const I=e.y0+(S+.5)*w;for(let O=h;O<=f;O++){const F=e.x0+(O+.5)*d,L=R>0?Math.max(0,Math.min(1,((F-T.x)*u+(I-T.y)*v)/R)):0,b=Math.hypot(F-(T.x+u*L),I-(T.y+v*L)),C=T.half+(N.half-T.half)*L,M=C-b;if(M<-E)continue;const P=S*l+O;if(M<=g[P])continue;g[P]=M,y=!0;const H=P*4;_[H]=ce(C>0?1-b/C:0),_[H+1]=ce(.5+.5*M/E),_[H+2]=ce(T.mouth+(N.mouth-T.mouth)*L),_[H+3]=ce(C/(St*t))}}}}return{width:l,height:c,bytes:_,rect:e,any:y}},Ue=`#version 300 es
in vec2 aPosition;
out vec2 vWorld;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main() {
  mat3 mvp = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
  gl_Position = vec4((mvp * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
  vWorld = aPosition;
}
`,he=Z.indexOf(we.WET_SAND),Mo=Z.indexOf(we.FOAM),xe=Z.map((o,e)=>e).filter(o=>o!==Mo),No=xe.map(o=>`uniform sampler2D uGround${o};`).join(`
`),Po=xe.map((o,e)=>`  ${e===0?"if":"else if"} (g == ${o}) c = textureGrad(uGround${o}, uv, dx, dy);`).join(`
`),Do=`#version 300 es
precision highp float;
precision highp int;
// Zero, though the compiler cannot know it: added to every loop's end (dynamicLoops), so Direct3D's
// compiler keeps each loop as a loop instead of copying its body out (plan step 10, compile time).
#define LOOP_ZERO int(min(uCellPoints, 0.0))
in vec2 vWorld;
out vec4 finalColor;

uniform highp sampler2D uData;
${No}
uniform float uShape;      // 0 flat-top (odd-q), 1 pointy-top (odd-r)
uniform vec2 uUnit;        // world points per regular-hex unit (corner radius 1)
uniform vec2 uTexScale;    // world points per texture repeat, x and y
uniform vec2 uWorldCells;  // the world's size in cells
uniform float uQuality;    // 2 High, 1 Medium, 0 Low
uniform vec4 uLine;        // hex line colour and strength
uniform vec3 uFog;
uniform vec3 uUnloaded;
uniform sampler2D uSprites; // details (rows 0..2), sea rocks (3..4), forest (5..6), boulders (7), marsh (8..10); 4 frames a row
uniform float uSpritesReady; // 1 once the sprite sheet has loaded
uniform float uCellPoints;  // a cell's width, world points (sprite sizes follow it)
uniform float uTime;        // seconds of water motion (still on Low)
uniform sampler2D uRiver;   // the rivers' distance picture (riverMask.ts) over uRiverRect
uniform vec4 uRiverRect;    // its world rectangle: x0, y0, 1 / width, 1 / height
uniform float uRiverOn;     // 1 while rivers show
// Which sprite piece each grid square holds (PlacementLayer.ts): one texel per square, the four
// grids side by side. A rect is the squares it covers (first x, y; count x, y; 0 before the first
// pass); uPlaceAt the atlas column each grid starts at (details, sea rocks, features, marsh).
uniform sampler2D uPlace;
uniform vec4 uDecalRect;
uniform vec4 uRockRect;
uniform vec4 uFeatureRect;
uniform vec4 uMarshRect;
uniform vec4 uPlaceAt;

const float SQRT3 = 1.7320508;
const float APOTHEM = 0.8660254;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
             mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  return 0.6 * valueNoise(p) + 0.3 * valueNoise(p * 2.03 + 7.1) + 0.1 * valueNoise(p * 4.1 + 3.7);
}

vec2 axialOf(vec2 h) {
  return uShape < 0.5
    ? vec2(2.0 / 3.0 * h.x, -1.0 / 3.0 * h.x + SQRT3 / 3.0 * h.y)
    : vec2(SQRT3 / 3.0 * h.x - 1.0 / 3.0 * h.y, 2.0 / 3.0 * h.y);
}

vec2 centreOf(vec2 qr) {
  return uShape < 0.5
    ? vec2(1.5 * qr.x, SQRT3 * (qr.y + qr.x * 0.5))
    : vec2(SQRT3 * (qr.x + qr.y * 0.5), 1.5 * qr.y);
}

vec2 roundAxial(vec2 f) {
  vec3 cube = vec3(f, -f.x - f.y);
  vec3 r = floor(cube + 0.5);
  vec3 d = abs(r - cube);
  if (d.x > d.y && d.x > d.z) r.x = -r.y - r.z;
  else if (d.y > d.z) r.y = -r.x - r.z;
  return r.xy;
}

ivec2 toOffset(vec2 qr) {
  int q = int(qr.x);
  int r = int(qr.y);
  return uShape < 0.5 ? ivec2(q, r + (q - (q & 1)) / 2) : ivec2(q + (r - (r & 1)) / 2, r);
}

// The nearest side of the hex round centre c, for a point d away from it: returns |d . n| and
// writes the side's outward normal.
float nearestSide(vec2 d, out vec2 normal) {
  vec2 n0 = uShape < 0.5 ? vec2(SQRT3 / 2.0, 0.5) : vec2(1.0, 0.0);
  vec2 n1 = uShape < 0.5 ? vec2(0.0, 1.0) : vec2(0.5, SQRT3 / 2.0);
  vec2 n2 = uShape < 0.5 ? vec2(-SQRT3 / 2.0, 0.5) : vec2(-0.5, SQRT3 / 2.0);
  float a0 = dot(d, n0);
  float a1 = dot(d, n1);
  float a2 = dot(d, n2);
  normal = n0 * sign(a0);
  float best = abs(a0);
  if (abs(a1) > best) { best = abs(a1); normal = n1 * sign(a1); }
  if (abs(a2) > best) { best = abs(a2); normal = n2 * sign(a2); }
  return best;
}

// The six neighbours in axial steps (the same for both hex shapes).
const vec2 NEIGHBOURS[6] = vec2[6](
  vec2(1.0, 0.0), vec2(1.0, -1.0), vec2(0.0, -1.0), vec2(-1.0, 0.0), vec2(-1.0, 1.0), vec2(0.0, 1.0));

// Ground blending, in hex units (corner radius 1): how far the noise pushes the point, the edge
// noise's size and strength, and the fade width on Medium/High and on Low.
const float WARP = 0.6;
const float BEND = 0.18;
const float BEND_FREQ = 1.3;
const float EDGE_FREQ = 2.2;
const float EDGE_NOISE = 0.8;
const float BAND = 0.08;
const float BAND_LOW = 0.05;
// The weight over which a cell's edge noise fades in (from 0, where it joins or leaves the three).
const float CLAIM_FADE = 0.3;

// A cell's own seed in the edge noise: far apart for neighbours, so their noises are unrelated.
vec2 cellSeed(ivec2 cell) {
  vec2 c = vec2(cell);
  return vec2(hash12(c + 0.5), hash12(c.yx + 17.3)) * 173.0;
}

// Coast and sea (hex units unless said): the beach's width on the land side; how far into the sea
// the turquoise reaches (as the land's share of the weights); the plain sea's mix towards the
// shallows colour before it deepens; the surf lines' spacing and speed (lines a second).
// The beach: it reaches inland to where the water's share round a point (waterNear) falls to
// between BEACH_FAR (where the beach is widest) and BEACH_NEAR (narrowest), about 0.3-0.5 hex
// units (MR2 step 11: mock-up B's beach is a strip; at 0.035-0.15 it ran a cell inland, and at
// 0.12-0.24 it still filled narrow spits of land between two arms of the sea), and never
// less than BEACH_MIN from the coast line itself, so the wandering coast never meets bare grass.
const float BEACH_FAR = 0.2;
const float BEACH_NEAR = 0.32;
const float BEACH_MIN = 0.2;
const float SHALLOWS_REACH = 0.38;
const float MID_SEA = 0.5;
// The step (hex units) over which High measures the coast's slope.
const float COAST_STEP = 0.01;
const float SURF_SPACING = 0.2;
const float SURF_SPEED = 0.22;
const vec3 FOAM_WHITE = vec3(0.97, 0.99, 1.0);

// Sprites: grid squares and frame sizes as shares of a cell's width; the sheet's rows; the hex
// distance round an occupied cell's middle kept clear of details; how far (claim units) a detail's
// foot must be inside its ground; the share of the beach's end (beachEnd) from which a foot wears
// beach details; how far (claim units) a rock's foot must be out from the coast; the share of
// grid squares with a rock near the coast and further out, and of details on Medium.
const float DECAL_GRID = ${Et.toFixed(4)};
const float DECAL_SIZE = 0.18;
const float ROCK_GRID = ${At.toFixed(4)};
const float ROCK_SIZE = 0.3;
const float SPRITE_ROWS = ${_t.toFixed(1)};
const float CLEAR = 0.45;
const float DECAL_MARGIN = 0.1;
const float DECAL_SHORE = 0.8;
const float ROCK_OFFSHORE = 0.4;
const float ROCKS_NEAR = 0.6;
const float ROCKS_FAR = 0.07;
const float DECALS_MEDIUM = 0.45;
// Stones and sea rocks darkened towards mock-up B's grey (a power on the colour keeps the white
// foam white); the bigger mossy stones' size; the turquoise pool and foam ring round a rock's foot.
const float STONE_GAMMA = 1.45;
const float ROCK_GAMMA = 1.6;
// How much of the rocky ground shows under a rock field's boulders (the rest stays the cell's grass).
const float ROCK_GROUND = 0.4;
const float BOULDER_SIZE = 1.3;
const float BOULDER_SHARE = 0.3;
const vec3 POOL = vec3(0.24, 0.74, 0.8);

// Rivers, in cell widths: the distance picture's ranges (riverMask.ts); the bank's width past the
// water (a base plus a share of the river's half width); a thin stream's and a wide river's half
// widths (thin ones are painted lighter, with less wobble on their banks).
const float RIVER_EDGE_RANGE = ${Ot.toFixed(4)};
const float RIVER_HALF_RANGE = ${St.toFixed(4)};
const float RIVER_BANK = 0.02;
const float RIVER_BANK_SHARE = 0.35;
const float RIVER_THIN = 0.012;
const float RIVER_WIDE = 0.06;
// Mock-up B's river: a deeper, bluer water than the sea's turquoise, and grey stones along its banks
// (a grid in hex units, how many squares hold one, and how far from the water a stone's middle may
// lie, in cell widths).
const vec3 RIVER_DEEP = vec3(0.0, 0.32, 0.7);
const vec3 RIVER_LIGHT = vec3(0.02, 0.6, 1.0);
const float STONE_GRID = 0.12;
const float STONE_CHANCE = 0.75;
const float STONE_REACH = 0.03;
// The stones' warm greys: in shadow, mid and sunlit.
const vec3 STONE_DARK = vec3(0.3, 0.29, 0.29);
const vec3 STONE_MID = vec3(0.6, 0.58, 0.55);
const vec3 STONE_LIT = vec3(0.84, 0.82, 0.76);

// The river at world point p (riverMask.ts): x its depth (1 mid-stream, 0 at the water's edge), y the
// signed distance to the water's edge in cell widths (> 0 in the water), z how much of a mouth, w its
// half width in cell widths. With no river near, y is the far end of its range.
vec4 riverAt(vec2 p) {
  vec2 t = (p - uRiverRect.xy) * uRiverRect.zw;
  if (uRiverOn < 0.5 || t.x < 0.0 || t.y < 0.0 || t.x > 1.0 || t.y > 1.0) {
    return vec4(0.0, -RIVER_EDGE_RANGE, 0.0, 0.0);
  }
  vec4 r = textureLod(uRiver, t, 0.0);
  return vec4(r.x, (r.y * 2.0 - 1.0) * RIVER_EDGE_RANGE, r.z, r.w * RIVER_HALF_RANGE);
}

float riverBankWidth(vec4 r) { return RIVER_BANK + RIVER_BANK_SHARE * r.w; }

// The bank stones round hex point h, e the river's edge distance there (cell widths, < 0 on the
// bank), wide how wide the river is (0..1): x the stone's cover (0..1), y its light (0..1). A stone
// stands where its middle lies on the bank near the water, and is drawn whole: the water painted
// after it covers its foot, so it sits in the river's edge.
vec2 riverStones(vec2 h, float e, float wide) {
  float reach = STONE_REACH * (1.0 + 0.6 * wide);
  if (-e > reach + 0.12) return vec2(0.0);
  vec2 p = h / STONE_GRID;
  vec2 base = floor(p);
  float best = 0.0;
  vec2 nb = vec2(0.0);
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 id = base + vec2(float(i), float(j));
      if (hash12(id + 91.7) > STONE_CHANCE) continue;
      vec2 c = id + 0.25 + 0.5 * vec2(hash12(id + 31.3), hash12(id + 47.1));
      float r = 0.42 + 0.4 * hash12(id + 12.9);
      // Each stone its own oval, leaning one way or the other.
      vec2 q = p - c;
      vec2 d = vec2(q.x + (hash12(id + 5.3) - 0.5) * 0.8 * q.y, q.y) / (r * vec2(1.0, 0.86));
      float top = 1.0 - dot(d, d);
      if (top <= best) continue;
      // Only now (inside a stone) look up where its middle lies.
      float ec = riverAt(c * STONE_GRID * uUnit).y;
      if (ec > 0.0 || -ec > reach) continue;
      best = top;
      nb = d;
    }
  }
  if (best <= 0.0) return vec2(0.0);
  vec3 n = normalize(vec3(nb * 1.8, sqrt(best)));
  float light = 0.2 + 0.8 * max(0.0, dot(n, normalize(vec3(-0.5, -0.65, 0.6))));
  // A thin dark outline round each stone, as painted.
  light *= mix(0.5, 1.0, smoothstep(0.0, 0.15, best));
  return vec2(smoothstep(0.0, 0.08, best), light);
}

// The weights of p in the triangle (0, b, c).
vec3 barycentric(vec2 p, vec2 b, vec2 c) {
  float d00 = dot(b, b);
  float d01 = dot(b, c);
  float d11 = dot(c, c);
  float d20 = dot(p, b);
  float d21 = dot(p, c);
  float den = d00 * d11 - d01 * d01;
  float v = (d11 * d20 - d01 * d21) / den;
  float w = (d00 * d21 - d01 * d20) / den;
  return vec3(1.0 - v - w, v, w);
}

// A cell's texel; outside the world, "not loaded".
vec4 cellAt(ivec2 cell) {
  ivec2 size = ivec2(uWorldCells);
  if (cell.x < 0 || cell.y < 0 || cell.x >= size.x || cell.y >= size.y) {
    return vec4(0.0, 0.0, 0.0, float(${m.UNLOADED}) / 255.0);
  }
  return texelFetch(uData, cell, 0);
}

int groundOf(vec4 texel) { return int(texel.a * 255.0 + 0.5) & 15; }
bool occupiedOf(vec4 texel) { return (int(texel.a * 255.0 + 0.5) & ${Bt}) != 0; }
bool isWater(int g) { return g == ${m.SHALLOWS} || g == ${m.DEEP}; }
bool isLand(int g) { return g < ${m.SHALLOWS}; }

vec3 sampleGround(int g, vec2 uv, vec2 dx, vec2 dy) {
  if (g == ${m.FOG}) return uFog;
  if (g == ${m.UNLOADED}) return uUnloaded;
  vec4 c = vec4(uUnloaded, 1.0);
${Po}
  return c.rgb;
}

// A ground's colour here: on High, two lookups at different scales mixed by a slow noise, so the
// texture's repeat does not show.
// The derivatives come from main(): this runs inside branches that differ between neighbouring
// pixels, where the GPU cannot work them out.
vec3 paint(int g, vec2 uv, vec2 dx, vec2 dy) {
  vec3 c = sampleGround(g, uv, dx, dy);
  if (uQuality > 1.5 && g < ${m.FOG}) {
    vec2 uv2 = mat2(0.8, -0.6, 0.6, 0.8) * uv * 0.73 + vec2(0.37, 0.61);
    mat2 turn = mat2(0.8 * 0.73, -0.6 * 0.73, 0.6 * 0.73, 0.8 * 0.73);
    vec3 c2 = sampleGround(g, uv2, turn * dx, turn * dy);
    float m = smoothstep(0.3, 0.7, valueNoise(uv / 1.7));
    c = mix(c, c2, m);
  }
  return c;
}

// The three cells round a point and how much each claims it.
struct Blend {
  ivec3 g;     // their grounds
  vec3 bary;   // their smooth weights (0 where a cell stops being one of the three)
  vec3 claim;  // the weights roughened by each cell's own noise: the strongest claim wins
  vec3 height; // their heights
  vec2 hp;     // the point after the noise push (the cells were picked here)
  vec2 cen[3]; // their centres, regular-hex units
};

Blend blendAt(vec2 h) {
  Blend b;
  // The point is pushed about by smooth noise first, so grounds wander across the hex sides (on
  // Low too: it is a little arithmetic and no texture reads, and without it Low looked like tiles).
  // A second, quicker push bends each hex side along its length, so no edge runs straight for a
  // whole side (with the slow push alone a side only moved over, still straight).
  vec2 hp = h + WARP * (vec2(fbm(h * 0.6), fbm(h * 0.6 + 19.7)) - 0.5) * 2.0
    + BEND * (vec2(valueNoise(h * BEND_FREQ + 41.3), valueNoise(h * BEND_FREQ + 77.9)) - 0.5) * 2.0;

  // The three cells round this point: its own hex and the two neighbours it leans towards. Their
  // centres make the triangle the point sits in, and the point's place in that triangle weighs the
  // three grounds. Weights only ever change smoothly, so there are no seams where the neighbours
  // change (the earlier one-neighbour blend left straight steps at the hex corners).
  vec2 qr = roundAxial(axialOf(hp));
  vec2 d = hp - centreOf(qr);
  vec2 dir1 = vec2(0.0);
  vec2 dir2 = vec2(0.0);
  float best1 = -1e9;
  float best2 = -1e9;
  for (int k = 0; k < 6; k++) {
    float along = dot(d, centreOf(NEIGHBOURS[k]));
    if (along > best1) { best2 = best1; dir2 = dir1; best1 = along; dir1 = NEIGHBOURS[k]; }
    else if (along > best2) { best2 = along; dir2 = NEIGHBOURS[k]; }
  }
  b.bary = clamp(barycentric(d, centreOf(dir1), centreOf(dir2)), 0.0, 1.0);
  b.hp = hp;
  b.cen[0] = centreOf(qr);
  b.cen[1] = centreOf(qr + dir1);
  b.cen[2] = centreOf(qr + dir2);
  ivec2 cell0 = toOffset(qr);
  ivec2 cell1 = toOffset(qr + dir1);
  ivec2 cell2 = toOffset(qr + dir2);
  vec4 t0 = cellAt(cell0);
  vec4 t1 = cellAt(cell1);
  vec4 t2 = cellAt(cell2);
  b.g = ivec3(groundOf(t0), groundOf(t1), groundOf(t2));
  b.height = vec3(t0.r, t1.r, t2.r) * 255.0;

  // Each cell's claim: its weight, roughened by a noise of its own (continuous, as it hangs on the
  // cell and the world position only). Each cell reads the noise at its own far-off seed, so two
  // neighbours' noises are unrelated and their edge wanders well off the hex side (seeds a small
  // step apart gave nearly the same noise, which cancelled out: long straight edges on the hex
  // sides). The noise fades in from a cell's zero weight, so a cell leaving the three never holds
  // a claim (no straight cut where the three change).
  b.claim = b.bary;
  if (uQuality > 0.5) {
    vec2 p = h * EDGE_FREQ;
    b.claim += EDGE_NOISE * smoothstep(0.0, CLAIM_FADE, b.bary) * (vec3(
      fbm(p + cellSeed(cell0)),
      fbm(p + cellSeed(cell1)),
      fbm(p + cellSeed(cell2))) - 0.5);
  }
  return b;
}

// Where the land meets the water among the three cells.
struct Coast {
  float s;     // the water's best claim minus the land's: 0 on the coast line, > 0 in the water
  float land;  // the land cells' share of the smooth weights
  float water; // the water cells' share
  bool both;   // land and water are both among the three
  bool known;  // none of the three is fog or not loaded
};

Coast coastOf(Blend b) {
  Coast c;
  float waterTop = -9.0;
  float landTop = -9.0;
  c.land = 0.0;
  c.water = 0.0;
  c.known = true;
  for (int k = 0; k < 3; k++) {
    int g = b.g[k];
    if (isWater(g)) { waterTop = max(waterTop, b.claim[k]); c.water += b.bary[k]; }
    else if (isLand(g)) { landTop = max(landTop, b.claim[k]); c.land += b.bary[k]; }
    else c.known = false;
  }
  c.both = waterTop > -8.0 && landTop > -8.0;
  c.s = c.both ? waterTop - landTop : (waterTop > -8.0 ? 1.0 : -1.0);
  return c;
}

// The water's share of the cells round hex point h, smooth over two hex units (a bump round each
// cell like hillAt's, which reaches 0 before the cells this point does not look at): about 0.5 on
// the coast, falling to 0 a cell inland. Unlike the coast's three cells it never stops at a line.
float waterNear(vec2 h) {
  vec2 qr = roundAxial(axialOf(h));
  float sw = 0.0;
  float sWater = 0.0;
  for (int k = 0; k < 7; k++) {
    vec2 cell = k == 6 ? qr : qr + NEIGHBOURS[k];
    vec2 d = h - centreOf(cell);
    float r2 = dot(d, d) * 0.25;
    if (r2 >= 1.0) continue;
    int g = groundOf(cellAt(toOffset(cell)));
    if (g >= ${m.FOG}) continue;
    float u = 1.0 - r2;
    float w = u * u * u;
    sw += w;
    if (isWater(g)) sWater += w;
  }
  return sw > 1e-4 ? sWater / sw : 0.0;
}

// The water's share where the beach ends inland, ragged along the coast (h, the true point).
float beachEnd(vec2 h) { return mix(BEACH_NEAR, BEACH_FAR, valueNoise(h * 2.3 + 31.0)); }

${Io}
// The sea: shallows and deep as one water, deepening by the three cells' heights (land counts as
// the shore's height) and turquoise near the land; both textures drift slowly with uTime.
vec3 waterColour(Blend b, Coast c, vec2 uv, vec2 dx, vec2 dy) {
  vec2 drift = uTime * vec2(0.016, 0.006);
  vec3 shallow = paint(${m.SHALLOWS}, uv + drift * vec2(-0.7, 1.3), dx, dy);
  vec3 deep = paint(${m.DEEP}, uv + drift, dx, dy);
  float shoreHeight = dot(b.bary, min(b.height, vec3(100.0)));
  float depth = smoothstep(97.0, 87.0, shoreHeight);
  vec3 sea = mix(mix(deep, shallow, MID_SEA), deep, depth);
  float near = smoothstep(0.0, SHALLOWS_REACH, c.land);
  return mix(sea, shallow, near);
}

// One sprite frame (premultiplied) at world point p, for a sprite of frame size s world points
// whose foot (the frame's bottom middle) stands at foot; nothing outside the frame.
vec4 spriteSample(int frame, vec2 p, vec2 foot, float s, bool flip, vec2 wdx, vec2 wdy) {
  vec2 local = (p - foot) / s + vec2(0.5, 1.0);
  if (local.x < 0.0 || local.x > 1.0 || local.y < 0.0 || local.y > 1.0) return vec4(0.0);
  float sx = 1.0;
  if (flip) { local.x = 1.0 - local.x; sx = -1.0; }
  local = clamp(local, 0.004, 0.996);
  vec2 scale = vec2(0.25, 1.0 / SPRITE_ROWS);
  vec2 at = (vec2(float(frame % 4), float(frame / 4)) + local) * scale;
  vec2 grad = scale / s;
  return textureGrad(uSprites, at, wdx * grad * vec2(sx, 1.0), wdy * grad * vec2(sx, 1.0));
}

// The true (un-pushed) cell round hex point hh, and hh's offset from its centre.
vec4 trueCellAt(vec2 hh, out vec2 offset) {
  vec2 qr = roundAxial(axialOf(hh));
  offset = hh - centreOf(qr);
  return cellAt(toOffset(qr));
}

// A premultiplied sprite's colour raised to a power: greys go darker, white foam stays white.
vec3 darken(vec4 sprite, float power) {
  if (sprite.a < 0.004) return sprite.rgb;
  return pow(sprite.rgb / sprite.a, vec3(power)) * sprite.a;
}

// Which ground detail (sprite frame 0..8) a ground wears for hash r, or -1 for none: 0 1 2
// flower patches, 3 tall tuft, 4 tuft, 5 seed tuft, 6 pebbles, 7 sand slabs, 8 mossy stone.
int decalFrame(int g, float r) {
  if (g == ${m.MEADOW} || g == ${m.MEADOW_PLAIN}) {
    return r < 0.15 ? 0 : r < 0.27 ? 1 : r < 0.4 ? 2 : r < 0.54 ? 4 : r < 0.63 ? 3 : r < 0.71 ? 5 : r < 0.83 ? 6 : 8;
  }
  if (g == ${m.LUSH}) return r < 0.3 ? 4 : r < 0.5 ? 3 : r < 0.64 ? 0 : r < 0.78 ? 2 : r < 0.9 ? 5 : 8;
  if (g == ${m.SAND}) return r < 0.18 ? 7 : r < 0.55 ? 6 : r < 0.92 ? 8 : 4;
  if (g == ${m.ROCK}) return r < 0.5 ? 6 : r < 0.85 ? 8 : 4;
  return -1;
}

// The share of detail grid squares that get one, by ground (before Quality).
float decalDensity(int g) {
  if (g == ${m.MEADOW}) return 0.55;
  if (g == ${m.MEADOW_PLAIN} || g == ${m.LUSH}) return 0.45;
  if (g == ${m.ROCK}) return 0.4;
  if (g == ${m.SAND}) return 0.5;
  return 0.0;
}

// The placement texel for square id of a grid (rect: first square x, y; squares x, y; atlasX the
// grid's first column in uPlace), or none (all 0) outside the squares worked out.
vec4 placedAt(vec2 id, vec4 rect, float atlasX) {
  vec2 at = id - rect.xy;
  if (at.x < 0.0 || at.y < 0.0 || at.x >= rect.z || at.y >= rect.w) return vec4(0.0);
  return texelFetch(uPlace, ivec2(at) + ivec2(int(atlasX), 0), 0);
}

// A detail square: its pick, whether it holds a bigger boulder, its foot and frame size. Some
// squares hold a bigger boulder: its foot stays near the square's middle, so the boulder never
// reaches past the two squares each way a pixel looks at.
void decalSquare(vec2 id, out float pick, out bool boulder, out vec2 foot, out float s) {
  float grid = DECAL_GRID * uCellPoints;
  pick = hash12(id * 1.13 + 0.71);
  boulder = hash12(id + 88.8) < BOULDER_SHARE;
  vec2 jitter = vec2(hash12(id + 17.3), hash12(id + 41.9));
  foot = (id + (boulder ? 0.5 + (jitter - 0.5) * vec2(0.6, 0.35) : jitter)) * grid;
  s = DECAL_SIZE * uCellPoints * (0.85 + 0.3 * hash12(id + 5.17)) * (boulder ? BOULDER_SIZE : 1.0);
}

// Which flower, tuft or pebble stands on detail square id, if any, as a placement texel (r frame +
// 1): its foot must be well inside a ground that wears it, off the beach, and clear of an occupied
// cell's picture. Worked out once per square (PlacementLayer.ts), not per pixel.
vec4 decalPlace(vec2 id) {
  vec4 none = vec4(0.0, 0.0, 0.0, 1.0);
  float density = uQuality > 1.5 ? 1.0 : DECALS_MEDIUM;
  float pick;
  bool boulder;
  vec2 foot;
  float s;
  decalSquare(id, pick, boulder, foot, s);
  if (pick > 0.55 * density) return none;
  // Nothing stands in a river, or leans over one; its banks wear pebbles and stones.
  vec4 footRiver = riverAt(foot);
  if (footRiver.y > -0.01 || riverAt(foot - vec2(0.0, 0.6 * s)).y > -0.004) return none;
  bool riverBank = footRiver.y > -1.15 * riverBankWidth(footRiver);
  vec2 off;
  vec4 t = trueCellAt((foot - vec2(0.0, 0.5 * s)) / uUnit, off);
  if (!isLand(groundOf(t))) return none;
  if (occupiedOf(t) && length(off) < CLEAR) return none;
  Blend fb = blendAt(foot / uUnit);
  Coast fc = coastOf(fb);
  if (!fc.known || (fc.both && fc.s > -0.16)) return none;
  // Nothing stands on a cliff face or its rim; stones gather at its foot.
  Cliff fcl = cliffOf(fb);
  bool scree = false;
  if (fcl.on && fcl.mask > 0.2) {
    if (fcl.s > -CLIFF_CLEAR_HIGH && fcl.s < CLIFF_CLEAR_LOW) return none;
    scree = fcl.s >= CLIFF_CLEAR_LOW && fcl.s < CLIFF_CLEAR_LOW + 0.35;
  }
  int k = fb.claim.x >= fb.claim.y && fb.claim.x >= fb.claim.z ? 0 : fb.claim.y >= fb.claim.z ? 1 : 2;
  int g = fb.g[k];
  // On the beach band, beach details (pebbles, stones, sand slabs) whatever the ground;
  // elsewhere the foot must be a little inside its ground.
  if (riverBank || waterNear(fb.hp) > beachEnd(foot / uUnit) * DECAL_SHORE) {
    g = ${m.SAND};
  } else {
    float other = -9.0;
    for (int m = 0; m < 3; m++) {
      if (fb.g[m] != fb.g[k]) other = max(other, fb.claim[m]);
    }
    if (fb.claim[k] - other < DECAL_MARGIN) return none;
  }
  if (pick > (scree ? 0.9 : decalDensity(g)) * density) return none;
  int frame = decalFrame(g, hash12(id + 63.1));
  if (boulder) frame = g == ${m.MARSH} ? -1 : 8;
  if (scree) frame = hash12(id + 63.1) < 0.55 ? 6 : 8;
  if (frame < 0) return none;
  return vec4(float(frame + 1) / 255.0, 0.0, 0.0, 1.0);
}

// Flowers, tufts and pebbles (placed by decalPlace).
vec3 drawDecals(vec3 colour, vec2 p, vec2 wdx, vec2 wdy, float fade) {
  float grid = DECAL_GRID * uCellPoints;
  float density = uQuality > 1.5 ? 1.0 : DECALS_MEDIUM;
  vec2 first = floor(vec2(p.x / grid - 0.5, p.y / grid));
  for (int j = 0; j < 2; j++) {
    for (int i = 0; i < 2; i++) {
      vec2 id = first + vec2(float(i), float(j));
      float pick;
      bool boulder;
      vec2 foot;
      float s;
      decalSquare(id, pick, boulder, foot, s);
      if (pick > 0.55 * density) continue;
      vec2 local = (p - foot) / s + vec2(0.5, 1.0);
      if (local.x < 0.0 || local.x > 1.0 || local.y < 0.0 || local.y > 1.0) continue;
      int frame = int(placedAt(id, uDecalRect, uPlaceAt.x).r * 255.0 + 0.5) - 1;
      if (frame < 0) continue;
      vec4 sprite = spriteSample(frame, p, foot, s, hash12(id + 9.9) < 0.5, wdx, wdy) * fade;
      if (frame == 6 || frame == 8) sprite.rgb = darken(sprite, STONE_GAMMA);
      colour = colour * (1.0 - sprite.a) + sprite.rgb;
    }
  }
  return colour;
}

// Mock-up B's meadow flowers: patches (a slow noise) of tiny painted blooms, pink, lilac, white
// or yellow by patch, on a fine jittered grid. Drawn by the shader itself, no sprite: each bloom
// is a few pixels, a soft dot with a lighter middle and a little shade under it.
const float FLOWER_GRID = 0.045;    // share of a cell's width
const float FLOWER_SIZE = 0.012;
const float FLOWER_PATCH = 1.25;    // patches per cell width (about)
const vec3 FLOWER_COLOURS[4] = vec3[4](
  vec3(0.93, 0.47, 0.74), vec3(0.76, 0.56, 0.9), vec3(0.98, 0.97, 0.92), vec3(0.98, 0.86, 0.3));

vec3 drawFlowers(vec3 colour, vec2 p, float amount) {
  float grid = FLOWER_GRID * uCellPoints;
  vec2 first = floor(p / grid - 0.5);
  float patchScale = FLOWER_PATCH / uCellPoints;
  for (int j = 0; j < 2; j++) {
    for (int i = 0; i < 2; i++) {
      vec2 id = first + vec2(float(i), float(j));
      vec2 foot = (id + 0.15 + 0.7 * vec2(hash12(id + 3.7), hash12(id + 9.1))) * grid;
      // Patches: dense in their middle, thinning out at their edges.
      float patchNoise = valueNoise(foot * patchScale + 12.3);
      float density = smoothstep(0.55, 0.8, patchNoise) * amount;
      if (hash12(id * 1.37 + 0.5) > density) continue;
      float r = FLOWER_SIZE * uCellPoints * (0.8 + 0.5 * hash12(id + 1.9));
      vec2 d = p - foot;
      float dist = length(d * vec2(1.0, 1.25));
      // A little shade below and right of the bloom, then the bloom.
      float shade = 1.0 - smoothstep(r * 0.7, r * 1.3, length(d - vec2(r * 0.35, r * 0.45)));
      colour *= 1.0 - 0.25 * shade;
      float bloom = 1.0 - smoothstep(r * 0.75, r, dist);
      if (bloom <= 0.0) continue;
      vec2 cellOfPatch = floor(foot * patchScale * 1.3 + 4.0);
      int pick = int(hash12(cellOfPatch) * 4.0);
      vec3 tone = FLOWER_COLOURS[pick];
      if (hash12(id + 7.7) < 0.18) tone = FLOWER_COLOURS[2];
      tone = mix(tone, vec3(1.0), 0.35 * (1.0 - smoothstep(0.0, r * 0.5, dist)));
      colour = mix(colour, tone, bloom);
    }
  }
  return colour;
}

// A sea rock square: its pick, foot and frame size.
void rockSquare(vec2 id, out float pick, out vec2 foot, out float s) {
  float grid = ROCK_GRID * uCellPoints;
  pick = hash12(id * 0.91 + 3.3);
  foot = (id + vec2(hash12(id + 2.9), hash12(id + 8.1))) * grid;
  s = ROCK_SIZE * uCellPoints * (0.8 + 0.35 * hash12(id + 6.6));
}

// Which sea stack, rock or islet stands on rock square id, if any, as a placement texel (r frame +
// 1): mostly just off the coast, a few further out over the shallower water; their tops keep clear
// of an occupied cell's picture.
vec4 rockPlace(vec2 id) {
  vec4 none = vec4(0.0, 0.0, 0.0, 1.0);
  float pick;
  vec2 foot;
  float s;
  rockSquare(id, pick, foot, s);
  if (pick > max(ROCKS_NEAR, ROCKS_FAR)) return none;
  vec2 off;
  vec2 footHex = foot / uUnit;
  vec2 footCell = roundAxial(axialOf(footHex));
  if (!isWater(groundOf(cellAt(toOffset(footCell))))) return none;
  vec4 top = trueCellAt((foot - vec2(0.0, 0.85 * s)) / uUnit, off);
  if (occupiedOf(top) && length(off) < CLEAR) return none;
  Blend fb = blendAt(footHex);
  Coast fc = coastOf(fb);
  if (!fc.known || (fc.both && fc.s < ROCK_OFFSHORE)) return none;
  // Near the coast: a land cell next to the foot's cell.
  bool near = false;
  for (int k = 0; k < 6; k++) {
    if (isLand(groundOf(cellAt(toOffset(footCell + NEIGHBOURS[k]))))) near = true;
  }
  if (near && pick > ROCKS_NEAR) return none;
  if (!near && (pick > ROCKS_FAR || dot(fb.bary, min(fb.height, vec3(100.0))) < 91.0)) return none;
  float r = hash12(id + 77.7);
  int frame = near
    ? (r < 0.2 ? 0 : r < 0.38 ? 1 : r < 0.54 ? 2 : r < 0.68 ? 6 : r < 0.8 ? 3 : r < 0.9 ? 7 : r < 0.95 ? 4 : 5)
    : (r < 0.35 ? 3 : r < 0.6 ? 6 : r < 0.8 ? 4 : 5);
  return vec4(float(frame + 1) / 255.0, 0.0, 0.0, 1.0);
}

// Sea stacks, rocks and islets (placed by rockPlace), seated in the sea: lighter turquoise water
// round the foot and a broken foam ring.
vec3 drawRocks(vec3 colour, vec2 p, vec2 wdx, vec2 wdy, float fade) {
  float grid = ROCK_GRID * uCellPoints;
  // Rows from a little above the pixel: the pool reaches a little below a rock's foot.
  vec2 first = floor(vec2(p.x / grid - 0.5, p.y / grid - 0.15));
  for (int j = 0; j < 2; j++) {
    for (int i = 0; i < 2; i++) {
      vec2 id = first + vec2(float(i), float(j));
      float pick;
      vec2 foot;
      float s;
      rockSquare(id, pick, foot, s);
      if (pick > max(ROCKS_NEAR, ROCKS_FAR)) continue;
      vec2 local = (p - foot) / s + vec2(0.5, 1.0);
      // The pool round the foot: an ellipse a little wider than the sprite's own foam.
      float pool = length((p - foot + vec2(0.0, 0.08 * s)) / (vec2(0.55, 0.2) * s));
      bool inFrame = local.x >= 0.0 && local.x <= 1.0 && local.y >= 0.0 && local.y <= 1.0;
      if (!inFrame && pool > 1.15) continue;
      int frame = int(placedAt(id, uRockRect, uPlaceAt.y).r * 255.0 + 0.5) - 1;
      if (frame < 0) continue;
      float wob = valueNoise(p / s * 3.0 + vec2(uTime * 0.4, 0.0));
      float lit = (1.0 - smoothstep(0.5, 1.2, pool)) * fade;
      colour = mix(colour, POOL, lit * 0.6);
      float ring = smoothstep(0.52, 0.74, pool) * (1.0 - smoothstep(0.92, 1.12, pool)) * smoothstep(0.08, 0.4, wob);
      colour = mix(colour, FOAM_WHITE, ring * 0.95 * fade);
      if (!inFrame) continue;
      vec4 sprite = spriteSample(12 + frame, p, foot, s, hash12(id + 4.4) < 0.5, wdx, wdy) * fade;
      sprite.rgb = darken(sprite, ROCK_GAMMA);
      colour = colour * (1.0 - sprite.a) + sprite.rgb;
    }
  }
  return colour;
}

${Ao}
void main() {
  vec2 h = vWorld / uUnit;
  vec2 uv = vWorld / uTexScale;
  vec2 dx = dFdx(uv);
  vec2 dy = dFdy(uv);
  vec2 wdx = dFdx(vWorld);
  vec2 wdy = dFdy(vWorld);
  float cellPixels = 1.0 / max(length(fwidth(h)), 1e-6);

  Blend b = blendAt(h);

  // The strongest claim wins; claims within the band of it share, which gives a short painted fade
  // instead of a cut.
  float band = uQuality > 0.5 ? BAND : BAND_LOW;
  float top = max(b.claim.x, max(b.claim.y, b.claim.z));
  vec3 w = max(b.claim - (top - band), 0.0);
  w /= max(w.x + w.y + w.z, 1e-5);
  ivec3 g = b.g;

  // Shallows and deep are one water (waterColour); the land grounds blend as before, the same
  // ground twice being one texture read.
  vec3 wet = vec3(isWater(g.x) ? 1.0 : 0.0, isWater(g.y) ? 1.0 : 0.0, isWater(g.z) ? 1.0 : 0.0);
  float wWater = dot(w, wet);
  vec3 wl = w * (1.0 - wet);
  if (g.y == g.x) { wl.x += wl.y; wl.y = 0.0; }
  if (g.z == g.x) { wl.x += wl.z; wl.z = 0.0; }
  else if (g.z == g.y) { wl.y += wl.z; wl.z = 0.0; }

  // The coast: a signed distance to it in hex units (the claim difference over its slope), only
  // where land and water are both among the three cells, fading to nothing before either leaves.
  Coast c = coastOf(b);
  vec2 slope = vec2(dFdx(c.s) / max(abs(dFdx(h.x)), 1e-6), dFdy(c.s) / max(abs(dFdy(h.y)), 1e-6));
  float dist = c.s / max(length(slope), 0.6);
  float coastMask = c.both && c.known ? smoothstep(0.004, 0.05, min(c.land, c.water)) : 0.0;
  // On High the coast's slope is measured on the ground itself, a small step either way: the
  // screen's slope is one value per 2x2 pixels, which drew the foam's edge in little steps. Below a
  // cliff's rim the cliff is looked for further up the screen (hillsShader.ts cliffAbove), on High
  // only: on Low and Medium the extra blendAt made the program compile about 25% and 45% slower.
  // One loop, not three calls: the compiler keeps one copy of blendAt (plan step 10, compile time).
  bool coastSteps = uQuality > 1.5 && coastMask > 0.0 && dist > -0.2 && dist < 0.7;
  bool lookUp = uQuality > 1.5 && wl.x + wl.y + wl.z > 0.002 && cliffAbove(b);
  Cliff ownCliff = cliffOf(b);
  Cliff cliffUp = ownCliff;
  cliffUp.on = false;
  if (coastSteps || lookUp) {
    vec2 side = vec2(0.0);
    bool both = true;
    for (int k = 0; k < 3; k++) {
      if (k < 2 ? !coastSteps : !lookUp) continue;
      Blend bk = blendAt(k == 0 ? h + vec2(COAST_STEP, 0.0) : k == 1 ? h + vec2(0.0, COAST_STEP) : h - vec2(0.0, CLIFF_LOOK_UP));
      if (k == 2) {
        cliffUp = cliffOf(bk);
        continue;
      }
      Coast cs = coastOf(bk);
      side[k] = cs.s;
      both = both && cs.both;
    }
    if (coastSteps && both) dist = c.s / max(length(side - c.s) / COAST_STEP, 0.6);
  }

  vec3 land = vec3(0.0);
  float landSum = 0.0;
  if (wl.x > 0.002) { land += wl.x * paint(g.x, uv, dx, dy); landSum += wl.x; }
  if (wl.y > 0.002) { land += wl.y * paint(g.y, uv, dx, dy); landSum += wl.y; }
  if (wl.z > 0.002) { land += wl.z * paint(g.z, uv, dx, dy); landSum += wl.z; }
  land /= max(landSum, 1e-5);

  // Land features (plan step 6, canopy.ts): their smooth shares round the point. Rocky ground and
  // marsh mud are laid over the cells' own ground through a wide, ragged fade, so they melt into the
  // meadow; fog and cells not loaded yet hide them, as they hide a river.
  Features feat = featuresNear(h);
  vec3 hiddenG = vec3(g.x >= ${m.FOG} ? 1.0 : 0.0, g.y >= ${m.FOG} ? 1.0 : 0.0, g.z >= ${m.FOG} ? 1.0 : 0.0);
  float featShown = 1.0 - smoothstep(0.15, 0.85, dot(w, hiddenG));
  float rockCover = 0.0;
  float marshCover = 0.0;
  if (landSum > 0.002 && (feat.share.y > 0.05 || feat.share.z > 0.05)) {
    float ragged = (uQuality > 0.5 ? fbm(h * 1.3 + 5.0) : valueNoise(h * 1.3 + 5.0)) - 0.5;
    rockCover = smoothstep(ROCK_FADE.x, ROCK_FADE.y, feat.share.y + 0.45 * ragged) * featShown;
    marshCover = smoothstep(MARSH_FADE.x, MARSH_FADE.y, feat.share.z + 0.4 * ragged) * featShown;
    // Mock-up B's rocks stand on green grass: the rocky ground only shows through in patches.
    if (rockCover > 0.002) land = mix(land, paint(${m.ROCK}, uv, dx, dy), rockCover * ROCK_GROUND);
    if (marshCover > 0.002) {
      vec3 mud = marshColour(land, paint(${m.MARSH}, uv, dx, dy), h, marshDeep(feat.share.z, ragged), feat.islet);
      land = mix(land, mud, marshCover);
    }
  }

  // A sand beach along the land side of the coast, wet sand at the water's edge. Its width comes
  // from the cells all round (waterNear), not the coast's three: measured from the coast line it
  // was cut off along the straight line where the water cell stopped being one of the three.
  float nearWater = landSum > 0.002 ? waterNear(b.hp) : 0.0;
  float beachEdge = beachEnd(h);
  float beach = smoothstep(beachEdge * 0.6, beachEdge, nearWater);
  beach = max(beach, (1.0 - smoothstep(BEACH_MIN * 0.6, BEACH_MIN, -dist)) * coastMask);
  // Only real land turns to sand: fog and cells not yet loaded keep their own look.
  float hiddenLand = dot(wl, vec3(isLand(g.x) ? 0.0 : 1.0, isLand(g.y) ? 0.0 : 1.0, isLand(g.z) ? 0.0 : 1.0));
  beach *= 1.0 - hiddenLand / max(landSum, 1e-5);
  if (landSum > 0.002) {
    if (beach > 0.002) {
      land = mix(land, paint(${m.SAND}, uv, dx, dy), beach);
      float damp = (1.0 - smoothstep(0.015, 0.08, -dist)) * coastMask;
      if (damp > 0.002) land = mix(land, paint(${he}, uv, dx, dy), damp * 0.75);
    }
  }

  // Rolling hills: the land lit by the smooth height field's slope (plan step 5).
  vec3 hill = hillAt(h);
  land *= hillShade(hill.yz);

  vec3 colour = land;
  if (wWater > 0.002) {
    vec3 sea = waterColour(b, c, uv, dx, dy);
    colour = landSum > 0.002 ? mix(land, sea, wWater / (wWater + landSum)) : sea;
  }

  // Rivers: on the land, banks and the river's water; out in the sea, a plume fading into the
  // shallows. riverWet is how much river water the pixel shows (it breaks the surf and hex lines).
  vec4 river = riverAt(vWorld);
  // Its edge's anti-aliasing, worked out here: derivatives are undefined inside the branch below.
  float riverAA = max(fwidth(river.y) * 0.75, 1e-4);
  // Which way the land lies from the water (+y is down the screen), to shade the water under its banks.
  vec2 riverSlope = vec2(dFdx(river.y), dFdy(river.y));
  vec2 towardsLand = -riverSlope / max(length(riverSlope), 1e-6);
  float riverWet = 0.0;
  if (river.y > -RIVER_EDGE_RANGE + 0.002) {
    float seaShare = wWater / max(wWater + landSum, 1e-5);
    // Along a coast the river turns into its plume at the painted waterline, not where the cells blend.
    float coastBlend = c.both ? smoothstep(0.004, 0.05, min(c.land, c.water)) : 0.0;
    seaShare = mix(seaShare, smoothstep(-0.02, 0.03, dist), coastBlend);
    // Fog and cells not yet loaded hide the river too: a river running into the fog fades with it.
    vec3 hidden = vec3(g.x >= ${m.FOG} ? 1.0 : 0.0, g.y >= ${m.FOG} ? 1.0 : 0.0, g.z >= ${m.FOG} ? 1.0 : 0.0);
    float shown = 1.0 - smoothstep(0.15, 0.85, dot(w, hidden));
    float landHere = (1.0 - seaShare) * shown;
    seaShare *= shown;
    float wide = smoothstep(RIVER_THIN, RIVER_WIDE, river.w);
    float e = river.y;
    if (uQuality > 0.5) e += (0.003 + 0.01 * wide) * (fbm(h * 5.0 + 23.0) - 0.5) * 2.0;
    float bankWidth = riverBankWidth(river);
    // Banks are not an even band: on Medium and High they come and go along the river, so the grass
    // reaches the water in places and the earth shows in others.
    float patchy = 0.75;
    float sandy = 0.0;
    float lush = 0.6;
    if (uQuality > 0.5) {
      bankWidth *= 0.6 + 0.8 * valueNoise(h * 3.1 + 5.0);
      patchy = mix(0.2, 1.25, smoothstep(0.3, 0.7, valueNoise(h * 2.5 + 9.0)));
      sandy = smoothstep(0.58, 0.82, valueNoise(h * 1.7 + 13.0)) * 0.55;
      lush = 0.35 + 0.65 * valueNoise(h * 4.3 + 2.0);
    }
    if (landHere > 0.002 && e < 0.0) {
      // Snow keeps cool, grey banks rather than green and brown ones.
      float snowy = smoothstep(0.62, 0.8, min(land.r, min(land.g, land.b)));
      // The grass grows lusher and darker towards the water...
      float near = 1.0 - smoothstep(bankWidth * 0.6, bankWidth * 2.8, -e);
      colour = mix(colour, colour * mix(vec3(0.78, 0.88, 0.7), vec3(0.88, 0.91, 0.96), snowy), near * lush * landHere);
      // ...then damp earth in places (a little sand or gravel here and there), wet where it meets the water.
      float bankReach = bankWidth * patchy;
      float bank = 1.0 - smoothstep(bankReach * 0.35, bankReach, -e);
      if (bank > 0.002) {
        float damp = 1.0 - smoothstep(0.0, bankReach * 0.6, -e);
        vec3 earth = land * mix(vec3(0.7, 0.64, 0.48), vec3(0.74, 0.78, 0.84), snowy);
        earth = mix(earth, paint(${m.SAND}, uv, dx, dy) * vec3(0.82, 0.78, 0.68), sandy * (1.0 - snowy));
        vec3 wetEarth = mix(earth * 0.72, paint(${he}, uv, dx, dy) * 0.8, 0.35 * (1.0 - snowy));
        vec3 bankColour = mix(earth, wetEarth, damp);
        colour = mix(colour, bankColour, bank * (0.55 + 0.3 * patchy) * landHere);
      }
      // Grey stones along the bank (mock-up B), lit from the top left, with a dark foot.
      if (snowy < 0.5) {
        vec2 stone = riverStones(h, e, wide);
        float shown = stone.x * landHere * (1.0 - river.z);
        if (shown > 0.002) {
          vec3 rock = mix(STONE_DARK, STONE_MID, smoothstep(0.12, 0.5, stone.y));
          rock = mix(rock, STONE_LIT, smoothstep(0.55, 0.92, stone.y));
          colour = mix(colour, colour * 0.6, smoothstep(0.0, 0.3, shown) * (1.0 - shown));
          colour = mix(colour, rock, shown);
        }
      }
    }
    float water = smoothstep(-riverAA, riverAA, e);
    float plume = smoothstep(-0.05, 0.03, e) * river.z * seaShare;
    if (water * landHere > 0.002 || plume > 0.002) {
      // The sea's own textures, finer for a river, drifting a little faster.
      vec2 drift = uTime * vec2(0.03, 0.012);
      vec3 shallow = paint(${m.SHALLOWS}, uv * 2.0 + drift * vec2(-0.6, 1.0), dx * 2.0, dy * 2.0);
      vec3 deep = paint(${m.DEEP}, uv * 2.0 + drift, dx * 2.0, dy * 2.0);
      float depth = smoothstep(0.08, 0.85, river.x) * mix(0.3, 0.88, wide) * (1.0 - 0.55 * river.z);
      vec3 stream = mix(shallow, deep, depth);
      // Lighter, turquoise water over the shallow edges.
      stream = mix(stream, POOL, (1.0 - smoothstep(0.0, 0.35, river.x)) * 0.35);
      // Shallow at its edges, where the river bed shows through; the bank above shades the water under
      // it and the water catches the light along the bank below, so the river lies in the ground.
      float inland = 1.0 - river.z;
      float edge = 1.0 - smoothstep(0.0, 0.014 + 0.014 * wide, e);
      float bedShows = uQuality > 0.5 ? 0.35 + 0.4 * valueNoise(h * 6.0 + 17.0) : 0.5;
      stream = mix(stream, land * vec3(0.5, 0.52, 0.4), edge * bedShows * 0.5 * inland);
      float under = (1.0 - smoothstep(0.0, 0.03, e)) * max(0.0, -towardsLand.y);
      stream *= 1.0 - 0.3 * under * inland;
      // A bright rim along both banks, strongest along the sunlit one (mock-up B).
      float rim = 1.0 - smoothstep(0.002, 0.009, e);
      stream = mix(stream, FOAM_WHITE, rim * (0.25 + 0.35 * max(0.0, towardsLand.y)) * inland);
      float bar = 0.0;
      if (uQuality > 0.5) {
        // Sand bars where the river widens into its mouth.
        bar = smoothstep(0.6, 0.68, fbm(h * 4.0 + 41.0)) * smoothstep(0.4, 0.8, river.z) * (1.0 - smoothstep(0.3, 0.7, river.x));
        stream = mix(stream, paint(${he}, uv, dx, dy), bar * 0.85);
      }
      if (uQuality > 1.5) {
        // Glints drifting on the water, mid-stream.
        float glint = smoothstep(0.78, 0.9, valueNoise(h * 9.0 + uTime * vec2(0.35, 0.15)));
        stream = mix(stream, FOAM_WHITE, glint * 0.3 *smoothstep(0.2, 0.55, river.x) * (1.0 - bar));
      }
      // Mock-up B's blue (bluer than the sea's turquoise), darker in the deep, with white streaks
      // running with the flow and white water where the river breaks over stones.
      float lum = dot(stream, vec3(0.3, 0.59, 0.11));
      vec3 blue = mix(RIVER_DEEP, RIVER_LIGHT, smoothstep(0.25, 0.65, lum));
      stream = mix(stream, blue, 0.8 * inland * (1.0 - bar));
      if (uQuality > 0.5) {
        // Streaks run along the banks: lines of even depth, long and only now and then broken, drifting.
        float lane = abs(fract(river.x * 2.2 + 0.3 * valueNoise(h * 2.0 + 8.0)) - 0.5);
        float laneWidth = 0.1 + 0.06 * wide;
        float streak = (1.0 - smoothstep(laneWidth * 0.45, laneWidth, lane)) * smoothstep(0.5, 0.6, valueNoise(h * 7.0 + uTime * vec2(0.3, 0.18)));
        float rapids = smoothstep(0.6, 0.8, valueNoise(h * 1.9 + 33.0));
        float white = streak * (0.8 + 0.2 * rapids) * smoothstep(0.1, 0.35, river.x);
        stream = mix(stream, FOAM_WHITE, clamp(white, 0.0, 0.85) * inland * (1.0 - bar));
      }
      colour = mix(colour, stream, water * landHere);
      colour = mix(colour, mix(shallow, POOL, 0.35), plume * 0.55);
      riverWet = max(water * landHere, plume);
    }
  }

  // The forest canopy (plan step 6): one solid mass of treetops over every forest cell, its edge
  // scalloped by rounded crowns, keeping off the beach, the rivers and a camp's clearing, with its
  // shadow cast on the meadow below and to the right.
  float canopyCover = 0.0;
  if (feat.share.x > 0.02 && landSum > 0.002) {
    float e = canopyEdge(h, feat);
    e -= 1.5 * (1.0 - smoothstep(0.0, 0.07, -river.y));
    float aa = 1.2 / max(cellPixels, 1.0);
    canopyCover = smoothstep(-aa, aa, e) * featShown;
    if (uQuality > 0.5 && canopyCover < 0.99) {
      vec2 back = h - CANOPY_SHADOW;
      float shade = smoothstep(-0.03, 0.05, canopyEdge(back, featuresNear(back)));
      colour *= 1.0 - 0.38 * shade * (1.0 - canopyCover) * featShown;
    }
    if (canopyCover > 0.002) {
      vec3 crown = canopyColour(uv, dx, dy, h, e, cellPixels) * hillShade(hill.yz);
      colour = mix(colour, crown, canopyCover);
    }
  }

  if (uQuality > 1.5) {
    // Soft light and shade drifting over the land, as in a painting.
    colour *= 0.94 + 0.12 * valueNoise(vWorld / (uTexScale * 2.3) + 5.0);
  }

  // Cliffs where neighbours' heights drop a lot: a signed distance to the rim like the coast's.
  // A forest's canopy covers the cliffs under it (MR2 step 11): mock-up B's cliffs stand in the open,
  // and faces cut through the treetops read as grey gashes in the forest.
  Cliff cliff = joinCliffs(b, ownCliff, cliffUp);
  cliff.mask *= 1.0 - canopyCover;
  float cliffDist = cliff.on ? cliff.s : 0.0;
  vec2 hdx = dFdx(h);
  vec2 hdy = dFdy(h);
  if (landSum > 0.002) {
    colour = drawCliff(colour, cliff, h, hdx, hdy);
  }

  // Surf: white foam on the water's edge and broken lines rolling in towards it.
  if (coastMask > 0.0 && dist > -0.06 && dist < 0.6) {
    float foamLight = textureGrad(uGround${he}, uv * 1.7 + uTime * vec2(0.012, 0.0), dx * 1.7, dy * 1.7).a;
    float white = smoothstep(0.55, 0.9, foamLight);
    float wobble = valueNoise(h * 4.5 + vec2(uTime * 0.35, 0.0));
    float edgeWidth = 0.11 + 0.09 * wobble;
    float edge = smoothstep(-0.05, -0.005, dist) * (1.0 - smoothstep(edgeWidth * 0.4, edgeWidth, dist));
    float phase = fract(dist / SURF_SPACING + uTime * SURF_SPEED + 0.7 * valueNoise(h * 1.6 + 3.0));
    float crest = smoothstep(0.0, 0.1, phase) * (1.0 - smoothstep(0.18, 0.4, phase));
    float reachOut = 1.0 - smoothstep(0.2, 0.6, dist);
    float broken = smoothstep(0.15, 0.55, valueNoise(h * 3.7 + 7.0 + uTime * 0.05));
    // The lines thin out as the land cell leaves the three (no straight end where it leaves).
    float lines = crest * reachOut * broken * smoothstep(0.04, 0.09, dist) * smoothstep(0.0, 0.3, c.land);
    float foam = clamp(edge * (0.8 + 0.2 * white) + lines * (0.8 + 0.2 * white), 0.0, 1.0) * coastMask;
    // The surf breaks where the river's water comes in, and wraps round its sides.
    foam *= 1.0 - 0.75 * smoothstep(-0.01, 0.02, river.y);
    colour = mix(colour, FOAM_WHITE, foam * 0.97);
  }

  // Meadow flowers (Medium and High), off the beach and off cliff faces; they fade out before
  // they are smaller than a couple of pixels.
  if (uQuality > 0.5 && landSum > 0.002) {
    float meadow = 0.0;
    for (int k = 0; k < 3; k++) {
      int gk = g[k];
      meadow += wl[k] * (gk == ${m.MEADOW} ? 1.0 : gk == ${m.LUSH} ? 0.55 : gk == ${m.MEADOW_PLAIN} ? 0.45 : 0.0);
    }
    meadow *= smoothstep(70.0, 130.0, cellPixels) * (uQuality > 1.5 ? 1.0 : 0.6);
    meadow *= 1.0 - smoothstep(beachEdge * 0.2, beachEdge * 0.5, nearWater);
    meadow *= smoothstep(0.0, 0.04, -river.y); // none in a river or on its banks
    meadow *= 1.0 - max(canopyCover, max(marshCover, 0.75 * rockCover));
    if (cliff.on) meadow *= 1.0 - step(-0.4, cliffDist) * step(cliffDist, CLIFF_CLEAR_LOW) * cliff.mask;
    if (meadow > 0.01) colour = drawFlowers(colour, vWorld, meadow);
  }

  // Ground details and sea rocks, once their sheet is in; details fade out as cells get small.
  if (uSpritesReady > 0.5) {
    float detailFade = smoothstep(26.0, 60.0, cellPixels);
    float decalFade = detailFade * (1.0 - max(canopyCover, 0.85 * marshCover));
    if (uQuality > 0.5 && decalFade > 0.0 && landSum > 0.002) {
      colour = drawDecals(colour, vWorld, wdx, wdy, decalFade);
    }
    // Edge trees, pines and boulders; only near a feature (any share round here).
    float treeFade = smoothstep(9.0, 20.0, cellPixels) * featShown;
    if (treeFade > 0.0 && max(feat.share.x, max(feat.share.y, feat.share.z)) > 0.001) {
      float density = uQuality > 1.5 ? ${X.high.toFixed(2)} : uQuality > 0.5 ? ${X.medium.toFixed(2)} : ${X.low.toFixed(2)};
      colour = drawFeatures(colour, vWorld, wdx, wdy, treeFade, detailFade * featShown, density);
      // The marsh's cattails, lily pads, log and wet rocks (mr2-marsh), on their own larger grid; big
      // enough to stay until cells are about as small as the trees' (mock-up B's marsh reads by them).
      float marshFade = smoothstep(12.0, 28.0, cellPixels) * featShown;
      if (feat.share.z > 0.01 && marshFade > 0.0) colour = drawMarsh(colour, vWorld, wdx, wdy, marshFade, density);
    }
    float rockFade = smoothstep(7.0, 16.0, cellPixels);
    if (rockFade > 0.0) colour = drawRocks(colour, vWorld, wdx, wdy, rockFade);
  }

  // Faint hex lines by the true point's distance to its side, in screen pixels. Each cell draws
  // half the line; the whole line is about 1% of a cell wide like mock-up B's (1.2 to 3 pixels),
  // and it fades out when cells get too small to read.
  vec2 qr0 = roundAxial(axialOf(h));
  vec2 n0;
  float edgeIn = APOTHEM - nearestSide(h - centreOf(qr0), n0);
  float pixels = edgeIn / max(fwidth(edgeIn), 1e-6);
  float halfWidth = clamp(0.008 * cellPixels, 0.6, 1.5);
  float line = 1.0 - smoothstep(halfWidth, halfWidth + 1.0, pixels);
  line *= smoothstep(5.0, 12.0, cellPixels);
  // None across the dark undiscovered map, which the clouds hide only on High.
  line *= smoothstep(0.0, 0.03, distance(colour, uFog));
  colour = mix(colour, uLine.rgb, uLine.a * line * (1.0 - 0.75 * riverWet));

  finalColor = vec4(colour, 1.0);
}
`,Ho=o=>o.replace(/for \(int (\w+) = (-?\d+); \1 (<=?) (\d+); \1\+\+\)/g,(e,t,s,r,n)=>`for (int ${t} = ${s}; ${t} ${r} ${n} + LOOP_ZERO; ${t}++)`),Go="uniform float uQuality;    // 2 High, 1 Medium, 0 Low",Wo=`
void main() {
  vec2 h = vWorld / uUnit;`,Me=Ho(Do),Uo={high:"2.0",medium:"1.0",low:"0.0"},$o=o=>Me.replace(Go,`const float uQuality = ${Uo[o]};`),qo={decals:"decalPlace(id)",rocks:"rockPlace(id)",features:"featurePlace(id, DENSITY)",marsh:"marshPlace(id, DENSITY)"},zo=o=>{const e=Me.lastIndexOf(Wo);if(e<0)throw new Error("ground shader: main not found");const t=`uQuality > 1.5 ? ${X.high.toFixed(2)} : uQuality > 0.5 ? ${X.medium.toFixed(2)} : ${X.low.toFixed(2)}`;return`${Me.slice(0,e)}
uniform vec4 uPlaceRect;   // this pass's first square x, y and its first column in the atlas
#define DENSITY (${t})
void main() {
  vec2 id = uPlaceRect.xy + floor(gl_FragCoord.xy) - vec2(uPlaceRect.z, 0.0);
  finalColor = ${qo[o]};
}
`},be=()=>He.from({vertex:Ue,fragment:Jt,name:"mr2-painted-borders"}),ot={high:2,medium:1,low:0},Bo=3200,Ko=3,Qo=(o,e,t)=>{if(t!=="high")return .5;const s=yt(o,e,Ko)*1e3;return .5+.5*Math.sin(s/Bo*Math.PI*2)},$=o=>new Float32Array([(o>>16&255)/255,(o>>8&255)/255,(o&255)/255]);class Us{constructor(e=bt()){this.shape=e,this.data=new Dt(e.kind),this.shader=new Pe({glProgram:be(),resources:{borderUniforms:{uShape:{value:e.kind==="flat"?0:1,type:"f32"},uUnit:{value:new Float32Array([e.unitX,e.unitY]),type:"vec2<f32>"},uWorldCells:{value:new Float32Array([pe,ve]),type:"vec2<f32>"},uCellPoints:{value:e.cellWidth,type:"f32"},uQuality:{value:ot[D()],type:"f32"},uPulse:{value:.5,type:"f32"},uGroup:{value:0,type:"f32"},uYou:{value:$(Y[V.YOU]),type:"vec3<f32>"},uAlliance:{value:$(Y[V.ALLIANCE]),type:"vec3<f32>"},uOther:{value:$(Y[V.OTHER]),type:"vec3<f32>"},uHostile:{value:$(Y[V.HOSTILE]),type:"vec3<f32>"},uFriend:{value:$(Y[V.FRIEND]),type:"vec3<f32>"},uPinned:{value:$(Y[V.PINNED]),type:"vec3<f32>"},uPinnedCentre:{value:$(Wt),type:"vec3<f32>"},uRim:{value:$(Gt),type:"vec3<f32>"},uRimAlpha:{value:Ht,type:"f32"}},uData:this.data.source}});const t=ge(e,pe,ve),s=-e.cellWidth,r=-e.cellHeight,n=t.x+e.cellWidth,i=t.y+e.cellHeight,l=new De({attributes:{aPosition:[s,r,n,r,n,i,s,i]},indexBuffer:[0,1,2,0,2,3]});this.mesh=new Ge({geometry:l,shader:this.shader}),this.mesh.label="mr2-painted-borders",this.stopQuality=gt(c=>{this.uniforms.uQuality=ot[c],this.uniforms.uPulse=.5})}mesh;data;shader;startMs=performance.now();stopQuality;viewer={myAlliance:null};get uniforms(){return this.shader.resources.borderUniforms.uniforms}applyZone(e){this.data.applyZone(e,this.viewer)}setMyAlliance(e,t){if(e!==this.viewer.myAlliance){this.viewer={...this.viewer,myAlliance:e};for(const s of t)this.data.applyZone(s,this.viewer)}}setFriendMark(e,t=[]){this.viewer={...this.viewer,friendMark:e};for(const s of t)this.data.applyZone(s,this.viewer)}reset(){this.data.reset()}setGroupOutlines(e){const t=e?1:0;return this.uniforms.uGroup===t?!1:(this.uniforms.uGroup=t,!0)}setQuiet(e){this.data.setQuiet(e)}flush(){return this.data.flush()}animate(e,t,s=D()){if(s!=="high"||!this.data.hasBorder(t))return!1;const r=Qo(e,this.startMs,s);return r===this.uniforms.uPulse?!1:(this.uniforms.uPulse=r,!0)}destroy(){this.stopQuality(),this.mesh.destroy(),this.shader.destroy(),this.data.destroy()}}const j=["decals","rocks","features","marsh"],jo={decals:Et,rocks:At,features:kt,marsh:Rt},Yo={decals:26,rocks:7,features:9,marsh:12},de=3,Vo=.25,z=2048,re={x:0,y:0,w:0,h:0},Zo=(o,e)=>{const t=ge(o,e.minCol,e.minRow),s=ge(o,e.maxCol,e.maxRow);return[Math.min(t.x,s.x)-o.cellWidth,Math.min(t.y,s.y)-o.cellHeight,Math.max(t.x,s.x)+o.cellWidth,Math.max(t.y,s.y)+o.cellHeight]},Xo=(o,e)=>{const t=Math.floor(o[0]/e)-de,s=Math.floor(o[1]/e)-de;return{x:t,y:s,w:Math.ceil(o[2]/e)+de+1-t,h:Math.ceil(o[3]/e)+de+1-s}},Jo=(o,e)=>e.w===0||o.w>0&&e.x>=o.x&&e.y>=o.y&&e.x+e.w<=o.x+o.w&&e.y+e.h<=o.y+o.h,es=o=>{const e=(i,l)=>l>z?[i+Math.floor((l-z)/2),z]:[i,l],[t,s]=e(o.x,o.w),[r,n]=e(o.y,o.h);return{x:t,y:r,w:s,h:n}},ts=o=>{if(o.w===0)return re;const e=(i,l)=>{const c=Math.ceil(l*Vo);let d=i-c,w=l+2*c;return w>z&&(d+=Math.floor((w-z)/2),w=z),[d,w]},[t,s]=e(o.x,o.w),[r,n]=e(o.y,o.h);return{x:t,y:r,w:s,h:n}},Ne=o=>{let e=st.get(o);return e||(e=He.from({vertex:Ue,fragment:zo(o),name:`mr2-place-${o}`}),st.set(o,e)),e},st=new Map;class os{constructor(e,t,s){this.shape=e;const r=new De({attributes:{aPosition:[0,0,1,0,1,1,0,1]},indexBuffer:[0,1,2,0,2,3]});for(const n of j){const i=Ne(n),l=new Pe({glProgram:i,resources:{groundUniforms:t,placeUniforms:{uPlaceRect:{value:new Float32Array(4),type:"vec4<f32>"}},uData:s.uData,uRiver:s.uRiver}}),c=new Ge({geometry:r,shader:l});c.visible=!1,this.root.addChild(c),this.passes.set(n,{mesh:c,shader:l,program:i,rect:re})}}passes=new Map;root=new Pt;target=null;dirty=!0;get programs(){return[...this.passes.values()].map(e=>e.program)}invalidate(){this.dirty=!0}setRiverTexture(e){for(const t of this.passes.values())t.shader.resources.uRiver=e;this.dirty=!0}get texture(){return this.target?.source??null}rect(e){return this.passes.get(e)?.rect??re}columns(){let e=0;const t=[];for(const s of j)t.push(e),e+=this.rect(s).w;return t}update(e,t,s,r){const n=Zo(this.shape,t),i=new Map;let l=this.dirty;for(const g of j){const y=r(g)&&s>=Yo[g]*.5?Xo(n,jo[g]*this.shape.cellWidth):re;i.set(g,y);const A=this.passes.get(g).rect;(!Jo(A,es(y))||y.w===0!=(A.w===0))&&(l=!0)}if(!l)return!1;this.dirty=!1;const c=j.map(g=>ts(i.get(g))),d=Math.max(1,...c.map(g=>g.h)),w=Math.max(1,c.reduce((g,_)=>g+_.w,0));(!this.target||this.target.width<w||this.target.height<d)&&(this.target?.destroy(!0),this.target=Xt.create({width:Math.min(z*4,Math.ceil(w/256)*256),height:Math.min(z,Math.ceil(d/128)*128),resolution:1,antialias:!1}));let E=0;return j.forEach((g,_)=>{const y=this.passes.get(g),A=c[_];y.rect=A.w===0?re:{...A,h:d},y.mesh.visible=A.w>0,y.mesh.position.set(E,0),y.mesh.scale.set(A.w,this.target.height),y.shader.resources.placeUniforms.uniforms.uPlaceRect.set([A.x,A.y,E,0]),E+=A.w}),e.render({container:this.root,target:this.target,clear:!0,clearColor:[0,0,0,0]}),!0}destroy(){this.root.destroy({children:!0});for(const e of this.passes.values())e.shader.destroy();this.target?.destroy(!0),this.target=null}}const ss=[0,.05,.074,.1],at=.4,as=.11,rs=.07,ae=10,is=.9,ns=2.6,rt=1.6,it=.1,ls=2,cs=.55,hs=.5,ds=o=>{let e=2166136261;for(let t=0;t<o.length;t+=1)e^=o.charCodeAt(t),e=Math.imul(e,16777619);return e>>>0},nt=(o,e,t)=>{const s=o/t,r=e/t;return .5*Math.sin(s*.9+r*.7)+.3*Math.sin(s*2.1+r*1.3+.4)+.2*Math.sin(s*-1.7+r*2.9+1.7)},fs=(o,e)=>`${Math.round(o*4)}:${Math.round(e*4)}`,us=(o,e,t=Q)=>{const s=new Map,r=a=>e.liftOf?.(a.col,a.row)??0,n=(a,h,f)=>{const p=xt.neighbours(a,h,t.shape),x=[{col:a,row:h},p[f%6],p[(f+1)%6]];let u=0,v=0;for(const I of x){const O=t.cellToPixel(I.col,I.row);u+=O.x/3,v+=O.y/3}const R=fs(u,v);let S=s.get(R);if(!S){const I=x.some(b=>e.isWater(b.col,b.row)),O=x.filter(b=>!e.isWater(b.col,b.row)).map(r),F=e.isKnown?x.filter(b=>!e.isKnown(b.col,b.row)):[];let L=null;if(F.length>0){L={x:0,y:0};for(const b of F){const C=t.cellToPixel(b.col,b.row);L.x+=C.x/F.length,L.y+=C.y/F.length}}S={key:R,x:u,y:v,lift:O.length>0?Math.max(...O):0,water:I,hidden:L,links:[]},s.set(R,S)}return S};for(let a=o.minCol-1;a<=o.maxCol+1;a++)for(let h=o.minRow-1;h<=o.maxRow+1;h++){const f=e.rvAt(a,h);if(f)for(let p=0;p<3;p++){const x=f>>2*p&3;if(x===0)continue;const u=n(a,h,p+5),v=n(a,h,p);u.links.some(R=>R.key===v.key)||u.links.push({key:v.key,width:x}),v.links.some(R=>R.key===u.key)||v.links.push({key:u.key,width:x})}}const i=a=>s.get(a),l=(a,h)=>{let f=null;const p=a.x-h.x,x=a.y-h.y;for(const u of a.links){if(u.key===h.key)continue;const v=i(u.key),R=-((v.x-a.x)*p+(v.y-a.y)*x);(!f||R<f.turn-1e-6||Math.abs(R-f.turn)<=1e-6&&(u.width>f.width||u.width===f.width&&u.key<f.corner.key))&&(f={corner:v,width:u.width,turn:R})}return f?.corner??null},c=a=>ss[a]*t.cellWidth,d=(a,h)=>a.links.find(f=>f.key===h.key)?.width??1,w=(a,h,f)=>{const p=c(d(a,h));return f?(p+c(d(a,f)))/2:p},E=(a,h,f)=>{const p=l(a,h),x=l(h,a),u=h.x-a.x,v=h.y-a.y,R=Math.hypot(u,v),S=p?(h.x-p.x)/2:u,I=p?(h.y-p.y)/2:v,O=x?(x.x-a.x)/2:u,F=x?(x.y-a.y)/2:v,L=[a.key,h.key].sort(),b=a.key===L[0]?1:-1,C=ds(`${L[0]}|${L[1]}`),M=b*(C/4294967295*2-1)*as*R,P=((C>>>11&1023)/1023*2-1)*rs*R,H=-v/R,ee=u/R,te=w(a,h,p),Mt=w(h,a,x);for(let ke=0;ke<ae;ke++){const G=ke/ae,oe=G*G,ne=oe*G,$e=2*ne-3*oe+1,qe=ne-2*oe+G,ze=-2*ne+3*oe,Be=ne-oe,Ke=Math.sin(Math.PI*G)**2*(M+P*Math.cos(Math.PI*G)),Qe=$e*a.x+qe*S+ze*h.x+Be*O+H*Ke,je=$e*a.y+qe*I+ze*h.y+Be*F+ee*Ke+a.lift*(1-G)+h.lift*G,Nt=(te*(1-G)+Mt*G)*(1+at*nt(Qe,je,t.cellWidth));f.push({x:Qe,y:je,half:Nt,mouth:0})}},g=(a,h)=>{const f=w(a,h,l(a,h)),p=a.y+a.lift;return{x:a.x,y:p,half:f*(1+at*nt(a.x,p,t.cellWidth)),mouth:0}},_=a=>a.links.length!==2||a.water,y=new Set,A=(a,h)=>a.key<h.key?`${a.key}|${h.key}`:`${h.key}|${a.key}`,B=[],K=(a,h)=>{const f=[],p=[];let x=a,u=h;for(;y.add(A(x,u)),Math.abs(x.lift-u.lift)>hs&&p.push(f.length+ae/2),E(x,u,f),!_(u);){const O=i(u.links[0].key===x.key?u.links[1].key:u.links[0].key);if(y.has(A(u,O)))break;x=u,u=O}f.push(g(u,x));const v=T(f,a,!0),R=T(f,u,!1),S=a.water?v:0,I=u.water?R:0;B.push({points:f,mouth:S+I>0,wetStart:S,wetEnd:I,falls:p.map(O=>O+v)})},T=(a,h,f)=>{if(a.length<2||!h.water&&h.links.length!==1)return 0;const p=f?a[0]:a[a.length-1],x=f?a[1]:a[a.length-2];if(h.water){const v=Math.min(ae+1,a.length);for(let b=0;b<v;b++){const C=f?a[b]:a[a.length-1-b],M=1-b/(v-1||1),P=M*M*(3-2*M);C.half*=1+(rt-1)*P,C.mouth=Math.max(C.mouth,P)}const R=p.x-x.x,S=p.y-x.y,I=Math.hypot(R,S)||1,O=is*t.cellWidth,F=[],L=6;for(let b=1;b<=L;b++){const C=b/L;F.push({x:p.x+R/I*O*C,y:p.y+S/I*O*C,half:p.half*(1+(ns/rt-1)*C),mouth:1-C})}return f?a.unshift(...F.reverse()):a.push(...F),L}if(h.hidden){const v=p.x-x.x,R=p.y-x.y,S=Math.hypot(v,R)||1,I=h.hidden.x-h.x,O=h.hidden.y-h.y,F=Math.hypot(I,O)||1;let L=v/S+1.5*I/F,b=R/S+1.5*O/F;const C=Math.hypot(L,b)||1;L/=C,b/=C;const M=cs*t.cellWidth,P=[],H=5;for(let ee=1;ee<=H;ee++){const te=ee/H;P.push({x:p.x+L*M*te,y:p.y+b*M*te,half:p.half*(1-.35*te),mouth:0})}return f?a.unshift(...P.reverse()):a.push(...P),H}const u=Math.min(ae*ls,a.length);for(let v=0;v<u;v++){const R=f?a[v]:a[a.length-1-v],S=v/u;R.half*=it+(1-it)*Math.sqrt(S)}return 0},N=[...s.values()].sort((a,h)=>a.key<h.key?-1:a.key>h.key?1:0);for(const a of N)if(_(a))for(const h of a.links){const f=i(h.key);y.has(A(a,f))||K(a,f)}for(const a of N)for(const h of a.links){const f=i(h.key);y.has(A(a,f))||K(a,f)}return B},fe=2,Ct=1,Lt=2,ms=(o,e,t,s,r,n)=>{const i={minCol:e.minCol-fe,maxCol:e.maxCol+fe,minRow:e.minRow-fe,maxRow:e.maxRow+fe},l=i.maxRow-i.minRow+1,c=(i.maxCol-i.minCol+1)*l,d=new Uint8Array(c),w=new Uint8Array(c),E=new Float32Array(c);let g=0;for(let _=i.minCol;_<=i.maxCol;_++)for(let y=i.minRow;y<=i.maxRow;y++,g++)d[g]=t.rvAt(_,y),w[g]=(t.isWater(_,y)?Ct:0)|(t.isKnown?.(_,y)??!0?Lt:0),E[g]=t.liftOf?.(_,y)??0;return{id:o,range:e,box:i,rv:d,flags:w,lift:E,grid:{shape:s.shape,cellWidth:s.cellWidth,cellHeight:s.cellHeight},rect:r,texelsPerCell:n}},ps=o=>{const{box:e,rv:t,flags:s,lift:r}=o,n=e.maxRow-e.minRow+1,i=(l,c)=>l<e.minCol||l>e.maxCol||c<e.minRow||c>e.maxRow?-1:(l-e.minCol)*n+(c-e.minRow);return{rvAt:(l,c)=>{const d=i(l,c);return d<0?0:t[d]},isWater:(l,c)=>{const d=i(l,c);return d>=0&&(s[d]&Ct)!==0},isKnown:(l,c)=>{const d=i(l,c);return d>=0&&(s[d]&Lt)!==0},liftOf:(l,c)=>{const d=i(l,c);return d<0?0:r[d]}}},vs=o=>{const{shape:e,cellWidth:t,cellHeight:s}=o.grid,r=new xt(t,s,e),n=us(o.range,ps(o),r);return{id:o.id,mask:Fo(n,o.rect,t,o.texelsPerCell)}},ws=()=>{if(typeof Worker>"u")return null;try{return new Worker(new URL("/static/riverWorker-C3_co3_K.js",import.meta.url),{type:"module"})}catch{return null}};class gs{worker;out=null;landed=null;constructor(e=ws){this.worker=e(),this.worker&&(this.worker.onmessage=t=>this.answer(t.data),this.worker.onerror=t=>{t.preventDefault?.(),this.fail()})}get busy(){return this.out!==null}get usesWorker(){return this.worker!==null}request(e){return this.out?!1:this.worker?(this.out={request:e,sentAt:performance.now()},this.worker.postMessage(e),!0):(this.landed=lt(e,performance.now()),!0)}take(){const e=this.landed;return this.landed=null,e}destroy(){this.worker?.terminate(),this.worker=null,this.out=null,this.landed=null}answer(e){const t=this.out;!t||e.id!==t.request.id||(this.out=null,this.landed={...e,servedBy:"worker",ms:performance.now()-t.sentAt})}fail(){this.worker?.terminate(),this.worker=null;const e=this.out;this.out=null,e&&(this.landed=lt(e.request,e.sentAt))}}const lt=(o,e)=>({...vs(o),servedBy:"main",ms:performance.now()-e}),ie=6,ys=ie/2,xs={high:40,medium:32,low:22};class bs{source=new Ie({resource:new Uint8Array(4),width:1,height:1,format:"rgba8unorm",alphaMode:"no-premultiply-alpha",scaleMode:"linear",autoGenerateMipmaps:!1});rect=new Float32Array([0,0,1,1]);on=!1;built=null;builtQuality=null;stale=!0;anyRiver=!1;retired=[];builder;generation=0;nextId=1;asked=null;stats={worker:0,main:0,lastMs:0,maxMs:0};constructor(e=()=>new gs){this.builder=e()}invalidate(e){e&&!ht(e,this.built)&&!ht(e,this.asked?.around??null)||(this.stale=!0,this.generation+=1)}get uniforms(){return{source:this.source,rect:this.rect,on:this.on}}get showing(){return this.on}update(e,t,s,r=D()){const n=this.on;let i=this.land();if(!t)return this.on=!1,i||n;const l=this.built;return!this.stale&&r===this.builtQuality&&l!==null&&ct(e,l,0)?this.builder.usesWorker&&!this.builder.busy&&!ct(e,l,ys)&&this.ask(e,s,r):this.builder.busy||(this.ask(e,s,r),i=this.land()||i),this.on=this.built!==null&&this.anyRiver,i||n!==this.on}releaseRetired(){for(const e of this.retired)e.destroy();this.retired=[]}destroy(){this.builder.destroy(),this.asked=null,this.releaseRetired(),this.source.destroy()}ask(e,t,s){const r={minCol:e.minCol-ie,maxCol:e.maxCol+ie,minRow:e.minRow-ie,maxRow:e.maxRow+ie},n=this.nextId++,i=ms(n,r,t,Q,Rs(r),xs[s]);this.asked={id:n,around:r,level:s,generation:this.generation},this.builder.request(i)||(this.asked=null)}land(){const e=this.asked,t=this.builder.take();return!t||!e||t.id!==e.id?!1:(this.asked=null,this.upload(t.mask),this.built=e.around,this.builtQuality=e.level,this.stale=e.generation!==this.generation,this.anyRiver=t.mask.any,this.stats[t.servedBy]+=1,this.stats.lastMs=t.ms,this.stats.maxMs=Math.max(this.stats.maxMs,t.ms),!0)}upload(e){e.width===this.source.width&&e.height===this.source.height?(this.source.resource.set(e.bytes),this.source.update()):(this.retired.push(this.source),this.source=new Ie({resource:e.bytes,width:e.width,height:e.height,format:"rgba8unorm",alphaMode:"no-premultiply-alpha",scaleMode:"linear",autoGenerateMipmaps:!1}));const{x0:t,y0:s,x1:r,y1:n}=e.rect;this.rect.set([t,s,1/Math.max(1e-6,r-t),1/Math.max(1e-6,n-s)])}}const ct=(o,e,t)=>o.minCol-t>=e.minCol&&o.maxCol+t<=e.maxCol&&o.minRow-t>=e.minRow&&o.maxRow+t<=e.maxRow,ht=(o,e)=>e!==null&&!(o.maxCol<e.minCol||o.minCol>e.maxCol||o.maxRow<e.minRow||o.minRow>e.maxRow),Rs=o=>{let e=1/0,t=1/0,s=-1/0,r=-1/0;for(const n of[o.minCol,o.minCol+1,o.maxCol-1,o.maxCol])for(const i of[o.minRow,o.minRow+1,o.maxRow-1,o.maxRow]){const l=Q.cellToPixel(n,i);e=Math.min(e,l.x),t=Math.min(t,l.y),s=Math.max(s,l.x),r=Math.max(r,l.y)}return{x0:e-Q.cellWidth,y0:t-Q.cellHeight,x1:s+Q.cellWidth,y1:r+Q.cellHeight}},dt="/maproom/painted/ground@4x.webp",Ce=4,ks=1/32,Tt="/maproom/painted/decals@4x.webp",Le=[{url:Tt,rows:q.decals},{url:"/maproom/painted/sea-rocks@4x.webp",rows:q.seaRocks},{url:"/maproom/painted/forest-bits-pieces@4x.webp",rows:q.forest},{url:"/maproom/painted/marsh-rocks@4x.webp",rows:q.marshRocks}],ft=4,ut="/maproom/painted/cliffs@4x.webp",Es=2,As=[1,.97,.86,.3],_s=["#9cc63a","#6fae2a","#e7b860","#7f725e","#4c4a2c","#5e8a2c","#e9eef4","#a2c040","#3cc4d4","#1f62b8","#d9a85a","#3f8fd8"],Os={decals:"uDecalRect",rocks:"uRockRect",features:"uFeatureRect",marsh:"uMarshRect"},mt={high:2,medium:1,low:0},W=o=>{let e=pt.get(o);return e||(e=He.from({vertex:Ue,fragment:$o(o),name:`mr2-painted-ground-${o}`}),pt.set(o,e)),e},pt=new Map,Ss=(o,e,t)=>Math.round(.299*o+.587*e+.114*t),Cs=(o,e)=>{const t=new Uint8Array(o.length);for(let s=0;s<o.length;s+=4)t[s]=o[s],t[s+1]=o[s+1],t[s+2]=o[s+2],t[s+3]=Ss(e[s],e[s+1],e[s+2]);return t},It={high:3,medium:6,low:null},Ls=(o,e,t)=>{const s=It[t];return s===null?0:yt(o,e,s)},Te=o=>[(o>>16&255)/255,(o>>8&255)/255,(o&255)/255],vt=o=>{const e=document.createElement("canvas");e.width=e.height=1;const t=e.getContext("2d");return t.fillStyle=o,t.fillRect(0,0,1,1),new me({resource:e,addressMode:"repeat"})};class Re{constructor(e=bt(),t=null){this.shape=e,this.warmer=t,this.data=new Kt,this.standIns=_s.map(vt),this.spriteStandIn=vt("rgba(0,0,0,0)");const s=e.cellWidth*Es,r={groundUniforms:{uShape:{value:e.kind==="flat"?0:1,type:"f32"},uUnit:{value:new Float32Array([e.unitX,e.unitY]),type:"vec2<f32>"},uTexScale:{value:new Float32Array([s,s*Qt(e)]),type:"vec2<f32>"},uWorldCells:{value:new Float32Array([pe,ve]),type:"vec2<f32>"},uQuality:{value:mt[D()],type:"f32"},uLine:{value:new Float32Array(As),type:"vec4<f32>"},uFog:{value:new Float32Array(Te(zt)),type:"vec3<f32>"},uUnloaded:{value:new Float32Array(Te(qt)),type:"vec3<f32>"},uSpritesReady:{value:0,type:"f32"},uCellPoints:{value:e.cellWidth,type:"f32"},uTime:{value:0,type:"f32"},uCliffsReady:{value:0,type:"f32"},uRiverRect:{value:new Float32Array([0,0,1,1]),type:"vec4<f32>"},uRiverOn:{value:0,type:"f32"},uDecalRect:{value:new Float32Array(4),type:"vec4<f32>"},uRockRect:{value:new Float32Array(4),type:"vec4<f32>"},uFeatureRect:{value:new Float32Array(4),type:"vec4<f32>"},uMarshRect:{value:new Float32Array(4),type:"vec4<f32>"},uPlaceAt:{value:new Float32Array(4),type:"vec4<f32>"}},uData:this.data.source,uSprites:this.spriteStandIn,uCliffs:this.spriteStandIn,uRiver:this.rivers.uniforms.source,uPlace:this.spriteStandIn};for(const g of xe)r[`uGround${g}`]=this.standIns[g];const n=W(D());this.shader=new Pe({glProgram:!t||t.ready(n)?n:W("low"),resources:r}),this.placements=new os(e,this.shader.resources.groundUniforms,{uData:this.data.source,uRiver:this.rivers.uniforms.source});const i=ge(e,pe,ve),l=-e.cellWidth,c=-e.cellHeight,d=i.x+e.cellWidth,w=i.y+e.cellHeight,E=new De({attributes:{aPosition:[l,c,d,c,d,w,l,w]},indexBuffer:[0,1,2,0,2,3]});this.mesh=new Ge({geometry:E,shader:this.shader}),this.mesh.label="mr2-painted-ground",this.stopQuality=gt(g=>{this.uniforms.uQuality=mt[g],this.placements.invalidate(),this.load(g)})}mesh;data;shader;standIns;textures=[];loadedUrl=null;sprites=null;spritesUrl=null;spriteStandIn;cliffs=null;cliffsUrl=null;startMs=performance.now();rivers=new bs;stopQuality;destroyed=!1;fullLookMarked=!1;placements;get uniforms(){return this.shader.resources.groundUniforms.uniforms}updateRivers(e,t,s){if(!this.rivers.update(e,t,s))return!1;const{source:n,rect:i,on:l}=this.rivers.uniforms;this.shader.resources.uRiver!==n&&(this.shader.resources.uRiver=n,this.placements.setRiverTexture(n)),this.placements.invalidate(),this.rivers.releaseRetired();const c=this.uniforms;return c.uRiverOn=l?1:0,c.uRiverRect.set(i),!0}get groundData(){return this.data}setFogColour(e){this.uniforms.uFog.set(Te(e))}invalidateRivers(e){this.rivers.invalidate(e)}animate(e,t,s=D()){if(It[s]===null||!(this.rivers.showing||this.data.hasWater(t)))return!1;const r=Ls(e,this.startMs,s);return r===this.uniforms.uTime?!1:(this.uniforms.uTime=r,!0)}static artUrls(e){return[dt,...Le.map(({url:t})=>t),ut].map(t=>se(t,e))}drawsLevel(e){return this.shader.glProgram===W(e)}static placementPrograms(){return j.map(Ne)}prepare(e,t,s,r=D()){let n=!1;const i=W(r);this.shader.glProgram!==i&&(!this.warmer||this.warmer.ready(i)?(this.shader.glProgram=i,n=!0):this.warmer.warm(i)),!this.fullLookMarked&&this.shader.glProgram===i&&(this.fullLookMarked=!0,Ut($t));const l=c=>{const d=Ne(c);return!this.warmer||this.warmer.ready(d)?!0:(this.warmer.warm(d).then(w=>{w&&this.placements.invalidate()}),!1)};if(this.placements.update(e,t,s,l)){const c=this.uniforms;for(const w of j){const E=this.placements.rect(w);c[Os[w]].set([E.x,E.y,E.w,E.h])}c.uPlaceAt.set(this.placements.columns());const d=this.placements.texture;d&&this.shader.resources.uPlace!==d&&(this.shader.resources.uPlace=d),n=!0}return n}async load(e=D()){const[t]=await Promise.all([this.loadGround(e),this.loadSprites(e),this.loadCliffs(e)]);return t}async loadCliffs(e){const t=se(ut,e);if(t===this.cliffsUrl)return!0;let s;try{s=(await Ee(t,()=>ue.load(t))).source.resource}catch{return!1}if(this.destroyed)return!1;const r=Ae("cliffs",()=>{const l=document.createElement("canvas");return l.width=s.width,l.height=s.height,l.getContext("2d").drawImage(s,0,0),l}),n=new me({resource:r,addressMode:"repeat",scaleMode:"linear",mipmapFilter:"linear",autoGenerateMipmaps:!0}),i=this.cliffs;return this.shader.resources.uCliffs=n,this.cliffs=n,this.cliffsUrl=t,this.uniforms.uCliffsReady=1,i?.destroy(),!0}async loadSprites(e){const t=se(Tt,e);if(t===this.spritesUrl)return!0;let s;try{s=(await Promise.all(Le.map(({url:d})=>{const w=se(d,e);return Ee(w,()=>ue.load(w))}))).map(d=>d.source.resource)}catch{return!1}if(this.destroyed)return!1;const r=s[0].width/ft,n=Ae("sprites",()=>{const c=document.createElement("canvas");c.width=r*ft,c.height=r*_t;const d=c.getContext("2d");let w=0;return Le.forEach(({rows:E},g)=>{d.drawImage(s[g],0,r*w,c.width,r*E),w+=E}),c}),i=new me({resource:n,scaleMode:"linear",mipmapFilter:"linear",autoGenerateMipmaps:!0}),l=this.sprites;return this.shader.resources.uSprites=i,this.sprites=i,this.spritesUrl=t,this.uniforms.uSpritesReady=1,l?.destroy(),!0}async loadGround(e){const t=se(dt,e);if(t===this.loadedUrl)return!0;let s;try{s=(await Ee(t,()=>ue.load(t))).source.resource}catch{return!1}if(this.destroyed)return!1;const r=s.width/Ce,n=Math.round(r/(1+2*ks)),i=(r-n)/2,l=Ae("ground",()=>{const d=Z.map(y=>{const A=document.createElement("canvas");return A.width=A.height=n,A.getContext("2d").drawImage(s,y%Ce*r+i,Math.floor(y/Ce)*r+i,n,n,0,0,n,n),A}),w={addressMode:"repeat",scaleMode:"linear",mipmapFilter:"linear",autoGenerateMipmaps:!0,maxAnisotropy:4},E=Z.indexOf(we.WET_SAND),g=Z.indexOf(we.FOAM),_=y=>y.getContext("2d").getImageData(0,0,n,n).data;return d.map((y,A)=>A!==E?new me({resource:y,...w}):new Ie({resource:Cs(_(y),_(d[g])),width:n,height:n,alphaMode:"no-premultiply-alpha",...w}))}),c=this.textures;for(const d of xe)this.shader.resources[`uGround${d}`]=l[d];this.textures=l,this.loadedUrl=t;for(const d of c)d.destroy();return!0}applyZone(e){this.data.applyZone(e),this.placements.invalidate()}reset(){this.data.reset(),this.placements.invalidate()}flush(){return this.data.flush()}destroy(){this.destroyed=!0,this.stopQuality(),this.mesh.destroy(),this.shader.destroy(),this.data.destroy(),this.rivers.destroy(),this.placements.destroy();for(const e of[...this.textures,...this.standIns,this.spriteStandIn])e.destroy();this.sprites?.destroy(),this.cliffs?.destroy()}}const wt=new WeakMap,Ft=(o,e)=>{let t=wt.get(o);return t||(e.getExtension("KHR_parallel_shader_compile")||Yt(e),t=new Vt(e,void 0,Zt(o,e)),wt.set(o,t)),t},$s=async(o,e)=>{const t=Ft(o,e),s=W(D()),r=t.ready(s)||t.serial&&t.compiling(s)?s:W("low"),[n,i,l]=await t.warmAll([r,be(),We()]);return{ground:!!(n&&i),clouds:!!l,warmer:t}},qs=(o,e)=>{o.hold(e),o.warmAll([...Re.placementPrograms(),W(D())])},zs=(o,e=D())=>{const t=W(e),s=e!=="low"&&!o.ready(t)&&!(o.serial&&o.compiling(t)),r=(n,i)=>({key:n,source:i,expectMs:_e.small});return[...s?[{key:"ground-low",source:W("low"),expectMs:_e.ground.low}]:[],r("borders",be()),r("clouds",We()),...Re.placementPrograms().map((n,i)=>r(`place-${i}`,n)),{key:`ground-${e}`,source:t,expectMs:_e.ground[e]}]},Bs=(o,e,t)=>Ft(o,e).warmAll([be(),We(),...Re.placementPrograms(),W(t)]),Ts=o=>[...Re.artUrls(o),...o==="high"?[jt.artUrl(o)]:[]],Ks=async(o,e=()=>!0)=>{let t=0;for(const s of Ts(o)){if(!e())break;try{await ue.load(s),t+=1}catch{}}return t};export{Us as BorderLayer,jt as CloudLayer,Ys as FOG_UNDER_CLOUD,Re as PaintedGround,zs as fullLookPrograms,Ts as paintedArtUrls,Ks as prefetchArt,$s as preparePrograms,Bs as warmAhead,qs as warmRest,Ft as warmerFor};
//# sourceMappingURL=paintedLook-7mrTCOoC.js.map
