import{j as Y,S as re,q as U,k as le,o as he,s as ce,l as ue,C as $,c as F}from"./index-DnpPUOOE.js";import{C as de,c as fe,d as K,W as G,e as z}from"./artUrl-CooWXDtT.js";import{h as me,m as P,s as pe,M as ve,f as q,t as ge,D as Q,n as we}from"./gameScenes-CMORUvF7.js";import{e as ye,g as xe,a as Se,d as Ee,G as De}from"./getUniformData-FTCyjiy5.js";const V=Math.sqrt(3),Ae=(s=fe,e=de)=>({kind:"flat",cellWidth:s,cellHeight:e,unitX:s/2,unitY:e/V}),be=(s=150,e=150)=>({kind:"pointy",cellWidth:s,cellHeight:e,unitX:s/V,unitY:e/2}),_e=(s,e,t)=>s.kind==="flat"?{x:s.cellWidth*.75*e,y:s.cellHeight*(t+.5*(e&1))}:{x:s.cellWidth*(e+.5*(t&1)),y:s.cellHeight*.75*t},Le=s=>s.unitY/s.unitX,Oe=()=>me()==="pointy"?be(P.cellWidth,P.cellHeight):Ae(P.cellWidth,P.cellHeight),m={MEADOW:0,LUSH:1,SAND:2,ROCK:3,MARSH:4,FOREST_FLOOR:5,SNOW:6,MEADOW_PLAIN:7,SHALLOWS:8,DEEP:9,WET_SAND:10,FOAM:11,CANOPY:12},dt=[m.MEADOW,m.LUSH,m.SAND,m.ROCK,m.MARSH,m.CANOPY,m.SNOW,m.MEADOW_PLAIN,m.SHALLOWS,m.DEEP,m.WET_SAND,m.FOAM],c={MEADOW:0,LUSH:1,SAND:2,ROCK:3,MARSH:4,CANOPY:5,SNOW:6,MEADOW_PLAIN:7,SHALLOWS:8,DEEP:9,FOG:14,UNLOADED:15},Pe=s=>s<90?c.DEEP:s<=99?c.SHALLOWS:s<=109?c.SAND:s<=139?c.MEADOW:s<=169?c.LUSH:s<=184?c.ROCK:c.SNOW,Me={FOREST:1,ROCKS:2,MARSH:3},Ce=s=>s===Me.FOREST?c.MEADOW:c.MEADOW_PLAIN,ke=s=>{if(s===void 0)return c.UNLOADED;if(K(s))return c.FOG;const e=Pe(s.i);return e===c.ROCK?c.LUSH:e===c.SAND?Ce(s.lf):e},Re=16,Te=s=>s!==void 0&&!K(s)&&s.b!==void 0,He=(s,e,t)=>{const o=ke(s),a=s!==void 0&&!K(s);e[t]=a?Math.max(0,Math.min(255,Math.round(s.i))):0,e[t+1]=a?s.lf??0:0,e[t+2]=0,e[t+3]=o|(Te(s)?Re:0)},B=1.9,Ie=.22,We=.54,Ne={high:3,medium:6,low:null},Ue=(s,e,t)=>{const o=Ne[t];return o===null?0:pe(s,e,o)},M=[[0,0],[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]],Z=(s,e,t)=>s.kind==="flat"?[e,t-(e-(e&1))/2]:[e-(t-(t&1))/2,t],J=(s,e,t)=>s.kind==="flat"?[e,t+(e-(e&1))/2]:[e+(t-(t&1))/2,t],Fe=4096,Ge=(s,e)=>{const t=Math.max(0,Math.floor(e.minCol)),o=Math.min(s.width-1,Math.ceil(e.maxCol)),a=Math.max(0,Math.floor(e.minRow)),n=Math.min(s.height-1,Math.ceil(e.maxRow));if(e.minCol<0||e.minRow<0||e.maxCol>=s.width||e.maxRow>=s.height)return!0;if(o<t||n<a)return!1;const r=(o-t+1)*(n-a+1),l=Math.max(1,Math.ceil(Math.sqrt(r/Fe)));for(let h=a;h<=n;h+=l)for(let i=t;i<=o;i+=l)if((s.bytes[(h*s.width+i)*4+3]&15)===c.FOG)return!0;return!1},C=15,ze=(s,e,t)=>{const{bytes:o,width:a,height:n}=e;t.fill(C);let r=new Int32Array(1024),l=0;for(let i=0;i<a*n;i++)if((o[i*4+3]&15)!==c.FOG){if(t[i]=0,l===r.length){const u=new Int32Array(r.length*2);u.set(r),r=u}r[l++]=i}let h=0;for(;h<l;){const i=r[h++],u=t[i]+1;if(u>=C)continue;const p=i%a,E=(i-p)/a,[S,k]=Z(s,p,E);for(let D=1;D<M.length;D++){const[v,A]=M[D],[g,w]=J(s,S+v,k+A);if(g<0||w<0||g>=a||w>=n)continue;const y=w*a+g;if(!(t[y]<=u)){if(t[y]=u,l===r.length){const b=new Int32Array(r.length*2);b.set(r),r=b}r[l++]=y}}}},qe=(s,e,t,o)=>{const{bytes:a,width:n,height:r}=e,l=C,h=Math.max(0,o.x0-2*l),i=Math.max(0,o.y0-2*l),u=Math.min(n-1,o.x1+2*l),p=Math.min(r-1,o.y1+2*l),E=Math.max(0,o.x0-l),S=Math.max(0,o.y0-l),k=Math.min(n-1,o.x1+l),D=Math.min(r-1,o.y1+l),v=u-h+1,A=p-i+1;if(v<=0||A<=0)return null;const g=new Uint8Array(v*A).fill(l),w=new Int32Array(v*A);let y=0;for(let d=i;d<=p;d++)for(let f=h;f<=u;f++){if((a[(d*n+f)*4+3]&15)===c.FOG)continue;const x=(d-i)*v+(f-h);g[x]=0,w[y++]=x}let b=0;for(;b<y;){const d=w[b++],f=g[d]+1;if(f>=l)continue;const x=d%v+h,O=Math.floor(d/v)+i,[oe,ae]=Z(s,x,O);for(let H=1;H<M.length;H++){const[ie,ne]=M[H],[I,W]=J(s,oe+ie,ae+ne);if(I<h||W<i||I>u||W>p)continue;const N=(W-i)*v+(I-h);g[N]<=f||(g[N]=f,w[y++]=N)}}let _=1/0,R=1/0,L=-1/0,T=-1/0;for(let d=S;d<=D;d++)for(let f=E;f<=k;f++){const x=g[(d-i)*v+(f-h)],O=d*n+f;t[O]!==x&&(t[O]=x,f<_&&(_=f),f>L&&(L=f),d<R&&(R=d),d>T&&(T=d))}return L<_?null:{x0:_,y0:R,x1:L,y1:T}},Ke=640,Qe=4,Be=`#version 300 es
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
`,Xe=`#version 300 es
precision highp float;
precision highp int;
in vec2 vWorld;
out vec4 finalColor;

uniform highp sampler2D uFogDistance; // each cell's distance into the fog, cells (clouds.ts fogDistances)
uniform sampler2D uDeck;
uniform float uShape;      // 0 flat-top (odd-q), 1 pointy-top (odd-r)
uniform vec2 uUnit;        // world points per regular-hex unit (corner radius 1)
uniform vec2 uWorldCells;  // the world's size in cells
uniform float uCellPoints; // a cell's width, world points
uniform float uAspect;     // world points down per world point across for a square in hex space
uniform float uQuality;    // 2 High, 1 Medium, 0 Low
uniform float uTime;       // seconds of drift (still on Low)
uniform float uDeckReady;  // 1 once the cloud picture has loaded
uniform vec3 uDeckColour;  // its average colour, the stand-in until then

const float SQRT3 = 1.7320508;
const float KERNEL_R2 = ${(B*B).toFixed(4)};
const float DISTANCE_CAP = ${C.toFixed(1)};
const float EDGE_LOW = ${Ie.toFixed(4)};
const float EDGE_HIGH = ${We.toFixed(4)};
// The heaps' size on screen: one repeat of the cloud picture is about this many pixels across (its
// biggest heaps are about a third of it), but never fewer than DECK_MIN_CELLS cells, so close up a
// heap is a cell or more across, as in Civ V, not a pebble on the land.
const float DECK_PIXELS = ${Ke.toFixed(1)};
const float DECK_MIN_CELLS = ${Qe.toFixed(1)};
// The two repeat sizes cross-fade only in the middle of each doubling (two pictures laid over each other
// read as mush), so at most zooms the heaps are one crisp picture.
const float DECK_FADE_FROM = 0.3;
// Big masses of cloud under the heaps, MASS_REPEATS repeats of the picture across: lit on their
// sunward side, shaded on the far side, the dips between them deeper and cooler (Medium and High).
// They give the sea depth and hide the picture's repeat.
const float MASS_REPEATS = 2.3;
const float MASS_LIGHT = 0.1;
const vec3 MASS_DIP = vec3(0.88, 0.91, 0.95);
// The low cloud's fringe thins into streaky wisps over this much depth (cells) inside its edge, so
// the bank still reaches as far over the seen land but ends in wisps, not a cut-out edge.
const float WISP_DEPTH = 0.13;
// The high bank stands back from the edge of sight by up to this many screen pixels (at least
// UPPER_MIN and at most UPPER_MAX cells), in lobes about UPPER_LOBE times that size.
const float UPPER_PIXELS = 45.0;
const float UPPER_MIN = 0.3;
const float UPPER_MAX = 5.0;
const float UPPER_LOBE = 0.9;
// The low cloud's puffs, hex units across.
const float LOW_PUFF = 1.1;
// The wind, cells a second.
const vec2 WIND = vec2(0.045, -0.012);
// Shadows fall down and to the right, away from the sun: the low cloud's on the land (hex units,
// and how dark), the high bank's on the low cloud (a share of the bank's stand-back).
const vec2 SHADOW_DIR = vec2(0.6, 0.8);
const float LAND_SHADOW = 0.3;
const float LAND_SHADOW_ALPHA = 0.32;
const float BANK_SHADOW = 0.12;
const vec3 SHADOW_COLOUR = vec3(0.08, 0.12, 0.22);
// The low cloud between the land and the high bank is in the bank's shade: bluer and darker.
const vec3 LOW_SHADE = vec3(0.96, 0.97, 0.98);
// The bank's underside and side wall along its edge (a cool neutral grey, not lavender), the sun,
// and the way a tilted camera looks (its side walls show on edges facing down the screen).
const vec3 UNDERSIDE = vec3(0.76, 0.80, 0.86);
const vec2 VIEW = vec2(0.0, 1.0);
const vec2 SUN = vec2(-0.7071, -0.7071);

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

const vec2 NEIGHBOURS[7] = vec2[7](vec2(0.0, 0.0),
  vec2(1.0, 0.0), vec2(1.0, -1.0), vec2(0.0, -1.0), vec2(-1.0, 0.0), vec2(-1.0, 1.0), vec2(0.0, 1.0));

// A cell's distance into the fog; outside the world, as deep as it goes (the cloud runs on past it).
float distanceOf(ivec2 cell) {
  ivec2 size = ivec2(uWorldCells);
  if (cell.x < 0 || cell.y < 0 || cell.x >= size.x || cell.y >= size.y) return DISTANCE_CAP;
  return texelFetch(uFogDistance, cell, 0).r * 255.0;
}

// The smoothed distance into the fog round the point h (hex units), in cells: its cell and the six
// round it weighed by distance (clouds.ts fogDepth). About 0.5 on the edge of sight.
float fogDepth(vec2 h) {
  vec2 qr = roundAxial(axialOf(h));
  float sum = 0.0;
  float total = 0.0;
  for (int k = 0; k < 7; k++) {
    vec2 n = qr + NEIGHBOURS[k];
    vec2 d = h - centreOf(n);
    float t = max(0.0, 1.0 - dot(d, d) / KERNEL_R2);
    float w = t * t;
    sum += w * distanceOf(toOffset(n));
    total += w;
  }
  return sum / max(total, 1e-5);
}

vec2 hash22(vec2 p) {
  return vec2(hash12(p + 0.37), hash12(p.yx + 19.19));
}

// Round puffs: on a grid of squares "size" hex units across, each square holds a puff (a disc of
// random size round a random point) and this is the tallest puff at h, as a dome (1 at a puff's
// middle, 0 off it). An edge pushed out by it bulges in round scallops, like the side of a cumulus.
float puffs(vec2 h, float size, vec2 stir) {
  vec2 p = h / size + stir;
  vec2 base = floor(p);
  float best = 0.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 cell = base + vec2(float(i), float(j));
      vec2 jitter = hash22(cell);
      float radius = 0.55 + 0.4 * hash12(cell + 7.7);
      vec2 d = p - (cell + jitter);
      best = max(best, sqrt(max(0.0, 1.0 - dot(d, d) / (radius * radius))));
    }
  }
  return best;
}

// The puffs at a size that follows the zoom: two sizes a doubling apart cross-fade as it changes,
// so zooming does not make the edge swim.
float puffsAtSize(vec2 h, float size, vec2 stir) {
  float level = log2(max(size, 0.05));
  float base = floor(level);
  float blend = smoothstep(0.0, 1.0, level - base);
  float a = puffs(h, exp2(base), stir);
  float b = puffs(h + 31.7, exp2(base + 1.0), stir * 0.5);
  return mix(a, b, blend);
}

// Where the low cloud's edge sits: a depth between EDGE_LOW (a puff's middle bulging over the land)
// and EDGE_HIGH (between puffs), round the edge of sight.
float lowEdge(vec2 h, vec2 stir) {
  float puff = puffs(h, LOW_PUFF, stir);
  if (uQuality > 0.5) puff = max(puff, 0.7 * puffs(h + 5.3, LOW_PUFF * 0.45, -stir));
  return mix(EDGE_HIGH, EDGE_LOW, puff);
}

// Where the high bank's edge sits: "upper" cells further into the fog between its puffs, and
// forward to the low cloud's edge at a big puff's middle.
float highEdge(vec2 h, float upper, vec2 stir) {
  return EDGE_HIGH + upper * (1.0 - puffsAtSize(h, upper * UPPER_LOBE * SQRT3, stir * 0.5));
}

// The cloud picture's repeat for this zoom, as log2 of cells (clouds.ts deckRepeatCells).
float deckLevel(float cellPixels) {
  return log2(max(DECK_PIXELS / max(cellPixels, 1e-3), DECK_MIN_CELLS));
}

// Two octaves of soft noise, 0..1.
float fbm2(vec2 p) {
  return 0.65 * valueNoise(p) + 0.35 * valueNoise(p * 2.03 + 17.1);
}

// How high the big cloud masses are at h (0 a dip, 1 a top), at sizes that follow the deck's, cross-
// fading the same way so zooming does not make them swim.
float massAt(vec2 h, float cellPixels, vec2 stir) {
  float level = deckLevel(cellPixels);
  float base = floor(level);
  // Hex units per mass at the two sizes.
  float span = exp2(base) * MASS_REPEATS * SQRT3;
  float a = fbm2(h / span + stir * 0.2);
  float b = fbm2(h / (span * 2.0) + 7.3 + stir * 0.1);
  return mix(a, b, smoothstep(0.0, 1.0, level - base));
}

// The cloud picture at world point p, at the repeat size for this zoom (two sizes cross-fading).
vec3 deckAt(vec2 p, float cellPixels, vec2 shift) {
  if (uDeckReady < 0.5) return uDeckColour;
  float level = deckLevel(cellPixels);
  float base = floor(level);
  vec2 drift = WIND * uTime * uCellPoints;
  vec2 span0 = vec2(1.0, uAspect) * uCellPoints * exp2(base);
  vec3 a = texture(uDeck, (p - drift) / span0 + shift).rgb;
  if (uQuality < 0.5) return a;
  vec3 b = texture(uDeck, (p - drift * 0.6) / (span0 * 2.0) + shift + 0.37).rgb;
  return mix(a, b, smoothstep(DECK_FADE_FROM, 1.0 - DECK_FADE_FROM, level - base));
}

void main() {
  vec2 h = vWorld / uUnit;
  float cellPixels = uCellPoints / max(length(fwidth(vWorld)), 1e-6);
  vec2 stir = vec2(uTime * 0.02, uTime * -0.013);
  // How far (cells) the high bank stands back from the edge of sight at this zoom.
  float upper = clamp(UPPER_PIXELS / max(cellPixels, 1e-3), UPPER_MIN, UPPER_MAX);

  float depth = fogDepth(h);
  float eLow = depth - lowEdge(h, stir);
  float eHigh = depth - highEdge(h, upper, stir);
  float softLow = max(fwidth(eLow) * 0.8, 0.02);
  // The bank's edge is fairly crisp: a wide fade lays the two layers' heaps over each other as mush.
  float softHigh = max(fwidth(eHigh) * 1.2, 0.02 + 0.012 * upper);
  float low = smoothstep(-softLow, softLow, eLow);
  float high = smoothstep(-softHigh, softHigh, eHigh);
  // Which way the bank lies (worked out here: derivatives are undefined inside branches).
  vec2 g = vec2(dFdx(eHigh), dFdy(eHigh));
  float facing = length(g) > 1e-9 ? dot(-normalize(g), SUN) : 0.0;
  vec2 gLow = vec2(dFdx(eLow), dFdy(eLow));
  float facingLow = length(gLow) > 1e-9 ? dot(-normalize(gLow), SUN) : 0.0;
  // Edges facing down the screen show the cloud's side wall to a tilted camera.
  float wallLow = length(gLow) > 1e-9 ? max(dot(-normalize(gLow), VIEW), 0.0) : 0.0;
  float wallHigh = length(g) > 1e-9 ? max(dot(-normalize(g), VIEW), 0.0) : 0.0;

  // The big masses (Medium and High): their height, and its slope (per mass) from the derivatives,
  // for light from the sun. Worked out here, outside any branch, for the derivatives' sake.
  float mass = 0.5;
  float massSlope = 0.0;
  if (uQuality > 0.5) {
    mass = massAt(h, cellPixels, stir);
    vec2 dh = vec2(dFdx(h.x), dFdy(h.y));
    vec2 gm = vec2(dFdx(mass), dFdy(mass)) * sign(dh) / max(abs(dh), vec2(1e-6));
    float span = exp2(floor(deckLevel(cellPixels))) * MASS_REPEATS * SQRT3;
    massSlope = dot(gm * span, SUN);
  }
  // The fringe's wisps: streaks along the wind, thinning the low cloud's last WISP_DEPTH.
  if (uQuality > 0.5) {
    float streak = valueNoise(vec2(h.x * 0.9 + h.y * 0.35, h.y * 3.2 - h.x * 0.6) * 2.2 + stir * 3.0);
    float fringe = smoothstep(0.0, WISP_DEPTH, eLow);
    low *= mix(0.25 + 0.75 * streak, 1.0, fringe);
  }

  // Shadows (Medium and High): the low cloud's on the land, the high bank's on the low cloud.
  float landShadow = 0.0;
  float bankShadow = 0.0;
  if (uQuality > 0.5 && depth < EDGE_HIGH + upper + 1.0) {
    if (low < 0.999) {
      vec2 hs = h - SHADOW_DIR * LAND_SHADOW;
      landShadow = smoothstep(-0.12, 0.08, fogDepth(hs) - lowEdge(hs, stir)) * LAND_SHADOW_ALPHA;
    }
    if (high < 0.999 && low > 0.001) {
      vec2 hb = h - SHADOW_DIR * (BANK_SHADOW * upper * SQRT3);
      bankShadow = smoothstep(-0.1 - 0.1 * upper, 0.05, fogDepth(hb) - highEdge(hb, upper, stir));
    }
  }

  vec3 colour = vec3(0.0);
  if (low > 0.001) {
    // The low cloud: in the bank's shade, darker still where the bank's shadow falls.
    vec3 lowColour = deckAt(vWorld, cellPixels, vec2(0.0)) * LOW_SHADE * mix(vec3(1.0), UNDERSIDE, 0.75 * bankShadow);
    // Its puffs round over at the edge of sight too.
    float rimLow = 1.0 - smoothstep(0.0, 0.22, eLow);
    float shadeLow = clamp(0.25 - 0.3 * facingLow + 0.25 * wallLow, 0.0, 0.55);
    lowColour = mix(lowColour, lowColour * UNDERSIDE, rimLow * shadeLow);
    lowColour += rimLow * max(facingLow, 0.0) * 0.08;
    // The high bank: its own heaps (the picture shifted), rounding over along its edge, lit where
    // it faces the sun, its underside in the shade.
    vec3 highColour = deckAt(vWorld, cellPixels, vec2(0.43, 0.21));
    float rim = 1.0 - smoothstep(0.0, 0.3 * upper + 0.12, eHigh);
    float shade = clamp(0.25 - 0.3 * facing + 0.3 * wallHigh, 0.0, 0.6);
    highColour = mix(highColour, highColour * UNDERSIDE, rim * shade);
    highColour += rim * max(facing, 0.0) * 0.09;
    colour = mix(lowColour, highColour, high);
    // The big masses: lit on the side towards the sun, cooler and darker in the dips between them.
    if (uQuality > 0.5) {
      colour *= mix(MASS_DIP, vec3(1.0), smoothstep(0.15, 0.7, mass));
      colour *= 1.0 - clamp(massSlope * MASS_LIGHT, -0.12, 0.2);
    }
  }

  // Premultiplied: the cloud over its shadow on the land.
  float alpha = low + (1.0 - low) * landShadow;
  finalColor = vec4(colour * low + SHADOW_COLOUR * (1.0 - low) * landShadow, alpha);
}
`,je="/maproom/painted/cloud-deck@4x.webp",Ye=[.85,.87,.9],$e=()=>F.from({vertex:Be,fragment:Xe,name:"mr2-painted-clouds"}),X={high:2,medium:1,low:0};class ee{constructor(e,t=Oe()){this.data=e,this.shape=t,this.standIn=Ve("rgba(0,0,0,0)"),this.distances=new Uint8Array(e.width*e.height),this.distanceSource=new Y({resource:this.distances,width:e.width,height:e.height,format:"r8unorm",scaleMode:"nearest",autoGenerateMipmaps:!1,alphaMode:"no-premultiply-alpha"}),this.shader=new re({glProgram:$e(),resources:{cloudUniforms:{uShape:{value:t.kind==="flat"?0:1,type:"f32"},uUnit:{value:new Float32Array([t.unitX,t.unitY]),type:"vec2<f32>"},uWorldCells:{value:new Float32Array([G,z]),type:"vec2<f32>"},uCellPoints:{value:t.cellWidth,type:"f32"},uAspect:{value:Le(t),type:"f32"},uQuality:{value:X[U()],type:"f32"},uTime:{value:0,type:"f32"},uDeckReady:{value:0,type:"f32"},uDeckColour:{value:new Float32Array(Ye),type:"vec3<f32>"}},uFogDistance:this.distanceSource,uDeck:this.standIn}});const o=_e(t,G,z),a=-o.x*.5,n=-o.y*.5,r=o.x*1.5,l=o.y*1.5,h=new le({attributes:{aPosition:[a,n,r,n,r,l,a,l]},indexBuffer:[0,1,2,0,2,3]});this.mesh=new ve({geometry:h,shader:this.shader}),this.mesh.label="mr2-painted-clouds",this.stopQuality=he(i=>{this.uniforms.uQuality=X[i],this.load(i)})}mesh;shader;standIn;deck=null;deckUrl=null;startMs=performance.now();stopQuality;destroyed=!1;distances;distanceSource;stale=!0;get uniforms(){return this.shader.resources.cloudUniforms.uniforms}invalidate(){this.stale=!0}flush(){const e=this.data.fogChanges;if(!this.stale&&e.empty)return!1;const t=e.take(),o=t!==null&&(t.x1-t.x0+1)*(t.y1-t.y0+1)>this.data.width*this.data.height/16;if(this.stale||t===null||o)return this.stale=!1,ze(this.shape,this.data,this.distances),q(this.distanceSource,null),!0;const a=qe(this.shape,this.data,this.distances,t);return a===null?!1:(q(this.distanceSource,a),!0)}animate(e,t,o=U()){const a=Ue(e,this.startMs,o);return a===this.uniforms.uTime||!Ge(this.data,t)?!1:(this.uniforms.uTime=a,!0)}static artUrl(e){return ce(je,e)}async load(e=U()){const t=ee.artUrl(e);if(t===this.deckUrl)return!0;let o;try{o=(await ge(t,()=>ue.load(t))).source.resource}catch{return!1}if(this.destroyed)return!1;const a=document.createElement("canvas");a.width=o.width,a.height=o.height,a.getContext("2d").drawImage(o,0,0);const n=new $({resource:a,addressMode:"repeat",scaleMode:"linear",mipmapFilter:"linear",autoGenerateMipmaps:!0}),r=this.deck;return this.shader.resources.uDeck=n,this.deck=n,this.deckUrl=t,this.uniforms.uDeckReady=1,r?.destroy(),!0}destroy(){this.destroyed=!0,this.stopQuality(),this.mesh.destroy(),this.shader.destroy(),this.standIn.destroy(),this.distanceSource.destroy(),this.deck?.destroy()}}const Ve=s=>{const e=document.createElement("canvas");e.width=e.height=1;const t=e.getContext("2d");return t.fillStyle=s,t.fillRect(0,0,1,1),new $({resource:e,addressMode:"repeat"})},Ze=4096;class ft{constructor(e=G,t=z){this.width=e,this.height=t,this.bytes=new Uint8Array(e*t*4),this.fogChanges=new Q(e,t),this.changes=new Q(e,t),this.fillFog(),this.source=new Y({resource:this.bytes,width:e,height:t,format:"rgba8unorm",scaleMode:"nearest",autoGenerateMipmaps:!1,alphaMode:"no-premultiply-alpha"})}bytes;source;fogChanges;changes;applyZone(e){const t=this.bytes;for(const[o,a]of Object.entries(e.data)){const n=Number(o);if(n>=0&&n<this.width)for(const[r,l]of Object.entries(a)){const h=Number(r);if(!(h>=0&&h<this.height))continue;const i=(h*this.width+n)*4,u=t[i],p=t[i+1],E=t[i+2],S=t[i+3];He(l,t,i),!(u===t[i]&&p===t[i+1]&&E===t[i+2]&&S===t[i+3])&&(this.changes.add(n,h,n,h),(S&15)===c.FOG!=((t[i+3]&15)===c.FOG)&&this.fogChanges.add(n,h,n,h))}}}groundAt(e,t){return this.bytes[(t*this.width+e)*4+3]&15}hasWater(e){const t=Math.max(0,Math.floor(e.minCol)),o=Math.min(this.width-1,Math.ceil(e.maxCol)),a=Math.max(0,Math.floor(e.minRow)),n=Math.min(this.height-1,Math.ceil(e.maxRow));if(o<t||n<a)return!1;const r=(o-t+1)*(n-a+1),l=Math.max(1,Math.ceil(Math.sqrt(r/Ze)));for(let h=a;h<=n;h+=l)for(let i=t;i<=o;i+=l){const u=this.bytes[(h*this.width+i)*4+3]&15;if(u===c.SHALLOWS||u===c.DEEP)return!0}return!1}reset(){this.fillFog(),this.changes.addAll(),this.fogChanges.addAll()}flush(){return this.changes.empty?!1:(q(this.source,this.changes.take()),!0)}destroy(){this.source.destroy()}fillFog(){for(let e=0;e<this.bytes.length;e+=4)this.bytes[e]=0,this.bytes[e+1]=0,this.bytes[e+2]=0,this.bytes[e+3]=c.FOG}}const j=s=>{const e=s.shader?._programDataHash;return e!==null&&typeof e=="object"?e:null},Je=/^[ \t]*#[ \t]*version[ \t]+300[ \t]+es[ \t]*$/m,et=(s,e,t)=>{e._attributeData=ye(t,s,!Je.test(e.vertex??"")),e._uniformData=xe(t,s),e._uniformBlockData=Se(t,s);const o={};for(const a in e._uniformData){const n=e._uniformData[a];o[a]={location:s.getUniformLocation(t,a),value:Ee(n.type,n.size)}}return new De(t,o)},mt=(s,e)=>({has(t){const o=j(s);return t instanceof F&&o!==null&&o[t._key]!==void 0},adopt(t,o){const a=j(s);return!(t instanceof F)||a===null||a[t._key]!==void 0||s.gl!==e?!1:(a[t._key]=et(e,t,o),!0)}}),tt=34047,pt=s=>{const e=s;if(e.__mr2Anisotropy)return;e.__mr2Anisotropy=!0;const t=s.getParameter.bind(s);let o;s.getParameter=(a=>a!==tt?t(a):(o==null&&(o=t(a)),o))},st=100,te=()=>new Promise(s=>setTimeout(s,st)),se=s=>s.getExtension("KHR_parallel_shader_compile"),ot=(s,e)=>{const t=s.createProgram();if(!t)return null;const o=[];for(const[a,n]of[[s.VERTEX_SHADER,e.vertex??""],[s.FRAGMENT_SHADER,e.fragment??""]]){const r=s.createShader(a);r&&(s.shaderSource(r,n),s.compileShader(r),s.attachShader(t,r),o.push(r))}return s.linkProgram(t),{program:t,shaders:o}},at=(s,e,t)=>{if(!e)return!1;const o=!s.isContextLost()&&!!s.getProgramParameter(e.program,s.LINK_STATUS);for(const a of e.shaders)s.detachShader(e.program,a),s.deleteShader(a);return(!o||!t(e.program))&&s.deleteProgram(e.program),o},it=async(s,e)=>{const t=typeof s.fenceSync=="function"?s.fenceSync(s.SYNC_GPU_COMMANDS_COMPLETE,0):null;if(!t)return!1;s.flush();let o;do await e(),o=s.isContextLost()?null:s.getSyncParameter(t,s.SYNC_STATUS);while(o!==null&&o!==s.SIGNALED);return o!==null&&s.deleteSync(t),!0},nt=(s,e,t)=>{if(t===null||s.isContextLost())return!0;const o=s.getProgramParameter(t.program,e.COMPLETION_STATUS_KHR);return o===null||!!o},rt=async(s,e,t=te,o=()=>!1)=>{const a=se(s),n=e.map(r=>ot(s,r));if(a)for(;!n.every(r=>nt(s,a,r));)await t();else await it(s,t)||await t();return n.map((r,l)=>at(s,r,h=>o(l,h)))};class vt{constructor(e,t=te,o=null){this.gl=e,this.wait=t,this.host=o,this.parallel=se(e)!==null,e.canvas?.addEventListener?.("webglcontextlost",()=>{this.losses+=1})}linked=new Map;lostFailures=new Set;losses=0;pending=new Map;began=new Map;queue=Promise.resolve();parallel;keys=new WeakMap;key(e){let t=this.keys.get(e);return t===void 0&&(t=`${e.vertex??""}\0${e.fragment??""}`,this.keys.set(e,t)),t}ready(e){return this.host?this.host.has(e):this.linked.get(this.key(e))===!0}get serial(){return!this.parallel}compiling(e){return!this.ready(e)&&this.pending.has(this.key(e))}failed(e){return this.linked.get(this.key(e))===!1}startedAt(e){return this.began.get(this.key(e))??null}warm(e){if(this.host?.has(e))return Promise.resolve(!0);const t=this.key(e);this.lostFailures.has(t)&&!this.gl.isContextLost()&&(this.lostFailures.delete(t),this.linked.delete(t));const o=this.linked.get(t);if(o===!1||o===!0&&!this.host)return Promise.resolve(o);let a=this.pending.get(t);if(!a){const n=performance.now(),r=this.losses,l=()=>{if(this.host?.has(e))return Promise.resolve(!0);const i=performance.now();return this.began.set(t,i),rt(this.gl,[e],this.wait,(u,p)=>this.host?.adopt(e,p)??!1).then(([u])=>(we(e,n,i,performance.now(),!!u),!!u))};a=(this.parallel?l():this.queue=this.queue.then(l,l)).then(i=>(this.linked.set(t,i),!i&&(this.losses!==r||this.gl.isContextLost())&&this.lostFailures.add(t),this.pending.delete(t),this.began.delete(t),i)),this.pending.set(t,a)}return a}hold(e){if(this.parallel)return;const t=e.then(()=>{},()=>{});this.queue=this.queue.then(()=>t,()=>t)}warmAll(e){return Promise.all(e.map(t=>this.warm(t)))}}export{ee as C,ft as G,Me as L,Re as O,vt as P,dt as S,c as a,m as b,$e as c,_e as d,Oe as e,mt as p,pt as r,Le as t};
//# sourceMappingURL=shaderWarmup-B2lnVOZQ.js.map
