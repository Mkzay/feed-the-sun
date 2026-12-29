/** Scene 3 of the opening, in moving paper pieces: the gods fight, the farthest wall breaks, the dark pours in. Test only; not part of the game yet. */
const W = 2560, H = 1440, LONG = 10;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k;
const part = (t, a, b) => clamp((t - a) / (b - a)), soft = k => k * k * (3 - 2 * k), out = k => 1 - (1 - k) ** 3, into = k => k ** 3;
/** Follows a list of [time, value, value…], easing between them. */
const track = (t, list) => { let i = 0; while (i < list.length - 1 && t >= list[i + 1][0]) i++; const a = list[i], b = list[Math.min(i + 1, list.length - 1)], k = a === b ? 0 : soft(part(t, a[0], b[0])); return a.slice(1).map((v, n) => lerp(v, b[n + 1], k)); };
const HIT = 3.55, GAP = [1650, 545];
const NOISE = `float h(vec2 p){uvec2 v=uvec2(ivec2(p)+4096); uint k=v.x*1664525u+v.y*1013904223u; k^=k>>15; k*=2246822519u; k^=k>>13; k*=3266489917u; k^=k>>16; return float(k&65535u)/65535.;} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 p){return n(p)*.5+n(p*2.1+7.)*.28+n(p*4.3+3.)*.15+n(p*9.+1.)*.07;}`;
const VS = `#version 300 es
in vec2 q; uniform vec4 box; uniform vec2 pivot; uniform float turn; uniform vec4 cam; uniform vec4 cell; out vec2 uv; out vec2 world;
void main(){ vec2 p=box.xy+q*box.zw-pivot; float c=cos(turn),s=sin(turn); world=vec2(p.x*c-p.y*s,p.x*s+p.y*c)+pivot; uv=cell.xy+q*cell.zw; vec2 g=(world-cam.xy)*cam.zw; gl_Position=vec4(g.x,-g.y,0,1);} `;
const CITY = `#version 300 es
precision highp float; in vec2 uv; in vec2 world; uniform sampler2D before, after; uniform float time, flood, broke, flash, dusk; out vec4 o; ${NOISE}
float arrive(vec2 w){ vec2 p=w*.75, d=vec2((p.x-800.)*.5,p.y-990.); float r=length(d); // the rings are circles seen from the side
  float base=r>490.?mix(.1,0.,clamp((r-490.)/80.,0.,1.)):r>350.?mix(.34,.1,(r-350.)/140.):r>200.?mix(.68,.34,(r-200.)/150.):mix(.95,.68,r/200.);
  float turn=abs(atan(d.x,-d.y)-.368); turn=min(turn,6.2832-turn); return base+turn*.2; }
void main(){
  vec4 a=texture(before,uv); float flick=.72+.5*n(vec2(time*9.,floor(world.x/60.)*3.7)); float fire=smoothstep(.16,.34,a.r-a.b)*step(.45,a.r); a.rgb*=mix(1.,flick*1.25,fire);
  vec4 b0=texture(after,uv); float wet=smoothstep(.12,.3,dot(texture(before,uv).rgb,vec3(.33))-dot(b0.rgb,vec3(.33)));
  vec2 lap=vec2(sin(world.y*.045-time*3.)*.0007,sin(world.x*.02+world.y*.06-time*4.6)*.0011)*wet; vec4 b=texture(after,uv+lap);
  float rough=fbm(world*.011), fine=fbm(world*.045+4.), at=arrive(world)+(rough-.5)*.26+(fine-.5)*.1;
  float come=smoothstep(at-.004,at+.004,flood), lead=smoothstep(at-.05-.05*fine,at-.04,flood)*(1.-come), shade=smoothstep(at-.32,at,flood)*(1.-smoothstep(at,at+.3,flood));
  float hole=length((world-vec2(1650.,520.))*vec2(1.,1.15))+(fine-.5)*150.; float gap=broke*(1.-smoothstep(188.,194.,hole))*(1.-smoothstep(640.,700.,world.y+(fine-.5)*60.));
  fire=mix(fire,smoothstep(.16,.34,b.r-b.b)*step(.45,b.r),come); vec3 c=mix(a.rgb,b.rgb*mix(1.,flick*1.2,smoothstep(.16,.34,b.r-b.b)),max(come,gap)); c=mix(c,vec3(.012,.014,.016),lead*wet); c*=1.-.45*shade; c*=mix(1.,.7-.22*smoothstep(500.,1250.,length((world-vec2(1070.,1120.))*vec2(.8,1.25))),dusk*(1.-fire));
  float near=exp(-length((world-vec2(1650.,560.))*vec2(1.,1.3))/420.); c+=flash*near*c*vec3(2.6,2.4,2.); o=vec4(c,1.); }`;
const PIECE = `#version 300 es
precision highp float; in vec2 uv; in vec2 world; uniform sampler2D pic; uniform float alpha, shadow; out vec4 o;
void main(){ if(shadow>0.){ float a=textureLod(pic,uv,shadow).a; o=vec4(0,0,0,a*alpha); } else { vec4 c=texture(pic,uv,-.4); o=vec4(c.rgb*c.a*alpha,c.a*alpha);} }`;
export async function wall(canvas, art = 'art/') {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: true }); if (!gl) throw new Error('no webgl2');
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const program = fs => { const p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, VS)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'q'); gl.linkProgram(p); const u = {}; return { p, u: n => u[n] ??= gl.getUniformLocation(p, n) }; };
  const city = program(CITY), piece = program(PIECE), sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const load = async name => { const img = new Image(); img.src = art + name + '.webp'; await img.decode(); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4); return { t, w: img.width, h: img.height }; };
  const [before, after, pair, fist, stones] = await Promise.all(['before', 'after', 'pair', 'fist', 'stones'].map(load));
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bits = Array.from({ length: 78 }, (_, i) => { const big = i < 24; return { cell: i % 11, size: big ? 84 + rnd() * 92 : 12 + rnd() * 36, x: GAP[0] + (rnd() - .5) * 230, y: GAP[1] - 40 + rnd() * 110, vx: (rnd() - .5) * (big ? 1500 : 2500), vy: -(big ? 420 : 520) - rnd() * (big ? 620 : 900), spin: (rnd() - .5) * 9, wait: rnd() * .05, floor: 690 + rnd() * 190 }; });
  let cam = [0, 0, 1, 1];
  const draw = (pic, x, y, w, h, o = {}) => { const { turn = 0, pivot = [x + w / 2, y + h / 2], alpha = 1, cell = [0, 0, 1, 1], shadow = 0 } = o; gl.bindTexture(gl.TEXTURE_2D, pic.t); gl.uniform4f(piece.u('box'), x, y, w, h); gl.uniform2f(piece.u('pivot'), ...pivot); gl.uniform1f(piece.u('turn'), turn); gl.uniform4f(piece.u('cell'), ...cell); gl.uniform1f(piece.u('alpha'), alpha); gl.uniform1f(piece.u('shadow'), shadow); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  function at(t) {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const aspect = w / h, fill = aspect > W / H ? W / aspect / H : 1, tall = aspect < 1, since = t - HIT;
    let [cx, cy, zoom] = tall ? track(t, [[0, 900, 760, 1.03], [1.1, 640, 700, 1.03], [2.4, 700, 690, 1.05], [3.2, 1600, 690, 1.06], [4.6, 1650, 700, 1.05], [6.2, 1500, 740, 1.03], [9.6, 1060, 760, 1.03]]) : track(t, [[0, 1280, 720, 1.04], [2.6, 1290, 700, 1.07], [3.5, 1420, 660, 1.16], [4.3, 1430, 670, 1.15], [7.2, 1280, 735, 1.05], [10, 1200, 770, 1.11]]);
    const jolt = since > 0 ? Math.exp(-since * 3.2) * 26 : 0; cx += Math.sin(t * 71) * jolt; cy += Math.cos(t * 57) * jolt * .8;
    const vh = H * fill / zoom, vw = vh * aspect; cx = clamp(cx, vw / 2, W - vw / 2); cy = clamp(cy, vh / 2, H - vh / 2); cam = [cx, cy, 2 / vw, 2 / vh];
    gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.useProgram(city.p);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, after.t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, before.t);
    gl.uniform1i(city.u('before'), 0); gl.uniform1i(city.u('after'), 1); gl.uniform4f(city.u('box'), 0, 0, W, H); gl.uniform2f(city.u('pivot'), 0, 0); gl.uniform1f(city.u('turn'), 0); gl.uniform4f(city.u('cell'), 0, 0, 1, 1); gl.uniform4f(city.u('cam'), ...cam);
    gl.uniform1f(city.u('time'), t); gl.uniform1f(city.u('flood'), since < .35 ? -1 : lerp(-.12, 1.5, part(t, HIT + .35, 9.1))); gl.uniform1f(city.u('broke'), since > 0 ? 1 : 0); gl.uniform1f(city.u('flash'), since > 0 ? Math.exp(-since * 11) : 0); gl.uniform1f(city.u('dusk'), soft(part(t, HIT, 8.5))); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(piece.p); gl.uniform1i(piece.u('pic'), 0); gl.uniform4f(piece.u('cam'), ...cam);
    // The two who wrestle: they come down locked together, strain against each other, and are gone again.
    const down = out(part(t, .7, 1.55)), up = into(part(t, 4.7, 6)), fight = down * (1 - up), pull = Math.sin(t * 2.3) * .6 + Math.sin(t * 5.1) * .25, tremble = Math.sin(t * 41) * .0016 + Math.sin(t * 29) * .0012, kick = since > 0 ? Math.exp(-since * 5) * Math.sin(since * 26) : 0;
    const px = pull * 30 * fight, py = lerp(-780, 0, down) - 820 * up - Math.abs(pull) * 16 - 8 + kick * -18, pt = lerp(-.16, 0, down) + pull * .02 + tremble * fight + kick * .012; if (down > 0 && up < 1) { const o = { turn: pt, pivot: [640 + px, -260 + py] }; draw(pair, px + 22, py + 40, pair.w, pair.h, { ...o, alpha: .5 * fight, shadow: 4 }); draw(pair, px, py, pair.w, pair.h, o); }
    // The third: comes down, draws back, strikes.
    const come = out(part(t, 2.05, 2.75)), back = soft(part(t, 2.8, 3.32)), hit = into(part(t, 3.36, HIT)), lift = into(part(t, 4.35, 5.5)); if (come > 0 && lift < 1) { const fx = 1352 + 118 + back * 60 - hit * 60, stay = since > 0 ? Math.exp(-since * 14) * 16 : 0, fy = lerp(-720, -250, come) - back * 130 + hit * 372 + stay - lift * 800, ft = -.1 * come - back * .1 + hit * .2 + lift * -.1, o = { turn: ft, pivot: [fx + 330, fy - 200] }; draw(fist, fx + 20, fy + 44, fist.w, fist.h, { ...o, alpha: .5 * (1 - lift), shadow: 4 }); draw(fist, fx, fy, fist.w, fist.h, o); }
    if (since > 0) for (const b of bits) { const s = since - b.wait; if (s <= 0) continue; const y = b.y + b.vy * s + 1500 * s * s, x = b.x + b.vx * s; if (y > b.floor && b.vy + 3000 * s > 0) { const land = part(y, b.floor, b.floor + 90); if (land >= 1) continue; draw(stones, x - b.size / 2, b.floor - b.size / 2, b.size, b.size, { turn: b.spin * s, alpha: 1 - land, cell: [b.cell / 11, 0, 1 / 11, 1] }); continue; } draw(stones, x - b.size / 2, y - b.size / 2, b.size, b.size, { turn: b.spin * s, cell: [b.cell / 11, 0, 1 / 11, 1] }); }
  }
  return { at, long: LONG, hit: HIT };
}
/** A blow of stone and a low rush, made on the spot. */
export function noise(ctx, hit) {
  const len = 10, buf = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate), d = buf.getChannelData(0); let brown = 0; for (let i = 0; i < d.length; i++) { brown = brown * .985 + (Math.random() * 2 - 1) * .12; d[i] = brown; }
  const t0 = ctx.currentTime + .02, rush = ctx.createBufferSource(), low = ctx.createBiquadFilter(), g = ctx.createGain(); rush.buffer = buf; low.type = 'lowpass'; low.frequency.setValueAtTime(140, t0); low.frequency.linearRampToValueAtTime(520, t0 + 6.5); low.frequency.linearRampToValueAtTime(120, t0 + 10);
  g.gain.setValueAtTime(.12, t0); g.gain.setValueAtTime(.12, t0 + hit); g.gain.linearRampToValueAtTime(1.1, t0 + 5.4); g.gain.linearRampToValueAtTime(.05, t0 + 9.9); rush.connect(low).connect(g).connect(ctx.destination); rush.start(t0);
  const thump = ctx.createOscillator(), tg = ctx.createGain(); thump.frequency.setValueAtTime(110, t0 + hit); thump.frequency.exponentialRampToValueAtTime(28, t0 + hit + .5); tg.gain.setValueAtTime(0, t0); tg.gain.setValueAtTime(1, t0 + hit); tg.gain.exponentialRampToValueAtTime(.001, t0 + hit + .9); thump.connect(tg).connect(ctx.destination); thump.start(t0); thump.stop(t0 + hit + 1);
  const crack = ctx.createBufferSource(), high = ctx.createBiquadFilter(), cg = ctx.createGain(); crack.buffer = buf; high.type = 'bandpass'; high.frequency.value = 900; high.Q.value = .4; cg.gain.setValueAtTime(0, t0); cg.gain.setValueAtTime(3, t0 + hit); cg.gain.exponentialRampToValueAtTime(.01, t0 + hit + 1.1); crack.connect(high).connect(cg).connect(ctx.destination); crack.start(t0);
  return () => { for (const s of [rush, thump, crack]) try { s.stop(); } catch { /* already over */ } };
}
