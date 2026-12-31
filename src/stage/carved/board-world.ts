/** A whole ring as a carved board on a table: Ring 1, or any other that has a plan. Places and roads come from the game's own map, so the board can't disagree with the rules. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, ease, mix, off, SLIM, soft, type XZ } from './ring-plan.ts'; import { RING_ONE, type Plan } from './plans.ts';
import { card, ink, noiseCode, shared, type Atlas } from './paper.ts';
import { makeStuff, makeWalls, type Sinker } from './pieces.ts';
import { Guest } from './guest.ts';
import { breath, makeLamps, rendererOf, texture, type Host } from './host.ts';
import { makePeople, type Standing } from './people.ts';
import { Ravener } from './ravener.ts';
import ravenerAtlas from './art/ravener.json'; import guestAtlas from './art/guest.json';
export { clamp, ease, farOut, IDS, layOut, mix, OUTSIDE, soft, SPOT, walkLine, type XZ } from './ring-plan.ts';
const pop = (t: number) => 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2, near = (a: number, b: number, k: number) => a + (b - a) * (1 - Math.exp(-k));
/** What the two kinds of bed look like: cracked mud, or a slow dark river between earth banks. */
const DRY = `paint = mix(paint, vec3(.20,.225,.20)*(1.-.75*min(1.,block)), lip); /* a dried-up bed: cracked mud you can see, dark only under the banks. Painted black, it looked like a fault in the picture */ float deep_ = smoothstep(.52,.74,canal), cracks = smoothstep(.0,.05,abs(noise(vAt.xz*vec2(1.1,1.5)+3.)-.5))*smoothstep(.0,.045,abs(noise(vAt.xz*2.3)-.5)); vec3 bed = vec3(.235,.225,.18)*(.62+.6*fbm(vAt.xz*.5))*mix(.45,1.,cracks)*mix(.34,1.,deep_); paint = mix(paint, bed, pit);`;
const RIVER = `paint = mix(paint, vec3(.155,.135,.095)*(.7+.5*noise(vAt.xz*vec2(2.1,1.7)))*(1.-.45*step(.7,noise(vAt.xz*3.1))), lip); float flow = fbm(vAt.xz*vec2(.22,.3)+vec2(uTime*.05,uTime*.02)), streak = smoothstep(.60,.64,noise(vAt.xz*vec2(.42,2.1)+vec2(uTime*.22,uTime*.05)))*step(.45,noise(vAt.xz*.33+9.)), shore = 1.-smoothstep(.52,.72,canal), wave = step(.55,sin(canal*46.-uTime*.8+noise(vAt.xz*.8)*5.));
      vec3 water = mix(vec3(.026,.060,.074), vec3(.050,.108,.122), smoothstep(.3,.7,flow)); water += vec3(.055,.085,.085)*streak; water = mix(water, vec3(.010,.022,.026), shore*.8); water += vec3(.07,.10,.09)*wave*shore*.4; paint = mix(paint, water, pit);`;
/** A broad, flat paved Book-Cart Way at street level (no ditch, no water, no bridge). The iron rails and sleepers sit cleanly on top as thin 3D strips. */
const RAILS = `float curb = smoothstep(.30-e,.30+e,canal), edge = smoothstep(.24-e,.26,canal)*(1.-curb); vec3 slab = mix(vec3(.30,.29,.33), vec3(.38,.36,.40), .5+.5*fbm(vAt.xz*.45)); float seam = step(.84,fract(vAt.x*.46+noise(vAt.xz*.35)))+step(.84,fract(vAt.z*.46)); slab *= 1.-.12*seam; paint = mix(paint, vec3(.016,.014,.02), edge*.55); paint = mix(paint, slab, curb);`;
export const LEVELS = [{ dots: 1, shadow: 0 }, { dots: 1.25, shadow: 1024 }, { dots: 1.6, shadow: 2048 }, { dots: 2, shadow: 2048 }];

export async function makeBoard(on: HTMLCanvasElement | Host, plan: Plan = RING_ONE) {
  const { ids: IDS, spot: SPOT, city: CITY, ring: RING, outside: OUTSIDE, main: MAIN, roads, canals, stands: STANDS, build: BUILD, farOut, art: urls, ground: { mid: MID, size: MAP } } = plan, wet = plan.water, railed = !!plan.rails;
  const host = 'paint' in on ? on : null, gl = rendererOf(on), T: Record<string, THREE.Texture> = {};
  await Promise.all(Object.entries(urls).map(async ([k, u]) => { T[k.split('/').pop()!.slice(0, -5)] = await texture(u); })); for (const n of ['ground', 'wall']) T[n].wrapS = T[n].wrapT = THREE.RepeatWrapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 900); scene.background = new THREE.Color().setRGB(.0008, .002, .002); shared.uRing.value.set(RING.x, RING.z, 1); shared.uFall.value = plan.fade; shared.uDark.value = OUTSIDE;
  const sun = new THREE.DirectionalLight(0xffbd70, 2.1); sun.position.set(14, 70, -62); sun.castShadow = true; sun.shadow.bias = -.0003; sun.shadow.normalBias = .05;
  const front = new THREE.DirectionalLight(0xb4cfc5, 1.15); front.position.set(-20, 40, 60); const chest = new THREE.PointLight(0xffa84a, 0, 26, 1.5); scene.add(new THREE.HemisphereLight(0xb4d0cc, 0x2c3030, 1.05), front, sun, sun.target, chest);

  // ---- the ground: roads, grass and canals or flat Book-Cart Ways, cut with a hard edge however close you look (1024px saves ~18 MB VRAM per ring)
  const MASK = 1024, maskArt = document.createElement('canvas'); maskArt.width = maskArt.height = MASK; const c = maskArt.getContext('2d')!; c.fillStyle = '#000'; c.fillRect(0, 0, MASK, MASK); c.globalCompositeOperation = 'lighten'; c.lineCap = c.lineJoin = 'round';
  const dot = ([x, z]: XZ): XZ => [(x / MAP + .5) * MASK, ((z - MID) / MAP + .5) * MASK], stroke = (pts: XZ[], wide: number, ch: 0 | 1 | 2) => { for (let i = 1; i <= 10; i++) { const v = Math.round(i * 25.5); c.strokeStyle = `rgb(${ch === 0 ? v : 0},${ch === 1 ? v : 0},${ch === 2 ? v : 0})`; c.lineWidth = wide * (2 - i * .2 + .02) * MASK / MAP; c.beginPath(); pts.forEach((p, k) => c[k ? 'lineTo' : 'moveTo'](...dot(p))); c.stroke(); } };
  for (const l of canals) stroke(l, railed ? 7.2 : wet ? 6.6 : 5.4, 2); for (const r of roads) stroke(r, 3.3, 0); stroke(MAIN, 6.6, 0); for (const id of IDS) stroke([SPOT[id], [SPOT[id][0] + .1, SPOT[id][1]]], 4.6, 0);
  for (const [x, z, w] of plan.grass) stroke([[x, z], [x + .1, z]], w, 1);
  const mask = new THREE.CanvasTexture(maskArt); mask.flipY = false; mask.colorSpace = THREE.NoColorSpace; mask.generateMipmaps = false; mask.minFilter = THREE.LinearFilter;
  const floor = ink(new THREE.MeshLambertMaterial({ map: T.ground })), was = floor.onBeforeCompile; /* each ring has its own ground. Without a name of its own, the second ring would get the first one's */ floor.customProgramCacheKey = () => `ground ${wet} ${railed} ${MAP} ${MID}`; floor.onBeforeCompile = (s, r) => { was.call(floor, s, r); s.uniforms.uMask = { value: mask }; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D uMask;\nvoid main() {').replace('#include <map_fragment>', `#include <map_fragment>
    { vec4 k = texture2D(uMask, vec2(vAt.x/${MAP}.+.5,(vAt.z-${MID}.)/${MAP}.+.5)); float n = (noise(vAt.xz*1.1)-.5)*.26+(noise(vAt.xz*3.7)-.5)*.1, w = fwidth(vAt.x)+fwidth(vAt.z);
      float road = k.r+n*.8, grass = k.g+(fbm(vAt.xz*.35)-.5)*.7+n*.4, canal = k.b+n*.22, e = clamp(w*.12,.012,.12);
      vec3 paint = diffuseColor.rgb, big = vec3(.72+.5*fbm(vAt.xz*.16)); paint = mix(vec3(dot(paint,vec3(.3,.59,.11))), paint, .5)*big*vec3(${railed ? '.64,.62,.68' : '.62,.66,.64'});
      float blades = step(.63,noise(vec2(vAt.x*5.,vAt.z*1.8))); paint = mix(paint, paint*vec3(.60,.74,.62)*(1.-.4*blades), smoothstep(.42-e,.42+e,grass));
      float in_ = smoothstep(.42-e,.42+e,road), line = smoothstep(.31-e,.33,road)*(1.-smoothstep(.41,.43+e,road))*step(.36,noise(vAt.xz*.9+4.));
      float pit = smoothstep(.52-e,.52+e,canal), lip = smoothstep(.36-e,.36+e,canal)*(1.-pit); float block = step(.86,fract(vAt.x*.42+noise(vAt.xz*.4)))+step(.86,fract(vAt.z*.42));
      ${railed ? RAILS : wet ? RIVER : DRY}
      vec3 bright = mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))), diffuseColor.rgb, .7)*vec3(${railed ? '.98,.96,.94' : '1.0,.98,.90'})*big; float rut = smoothstep(.70-e,.74,k.r+n*.25)*(1.-smoothstep(.82,.86+e,k.r+n*.25))*step(.3,noise(vAt.xz*.7+9.)), stones = step(.80,noise(vAt.xz*2.6))*(1.-smoothstep(.62,.7,k.r)); bright *= 1.-.12*rut; bright = mix(bright, bright*1.28, stones*.7); paint = mix(paint, vec3(.012), line*(1.-in_)*.45); paint = mix(paint, bright, in_); diffuseColor.rgb = paint; }`); };
  const floorShape = new THREE.CircleGeometry(RING.r + 22, 96); floorShape.rotateX(-Math.PI / 2).translate(RING.x, 0, RING.z); { const p = floorShape.attributes.position, uv = floorShape.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 13, -p.getZ(i) / 13); } const table = new THREE.Mesh(floorShape, floor); table.receiveShadow = true; scene.add(table);

  // ---- walls: real stone, in pieces, so the ones between you and the street can sink out of the way
  const S = makeStuff(T.wall), sinkers: Sinker[] = [], { block, wallRing } = makeWalls(scene, S.stone, sinkers);
  let bars_: THREE.Mesh | null = null; await breath(); await wallRing(CITY, 6.8, 3.6, plan.walls[0], -Math.PI, Math.PI, 2.6); const outGate = await wallRing(RING, 7, 3.6, plan.walls[1], -Math.PI, Math.PI, 3); { const bars: THREE.BufferGeometry[] = []; for (let i = -4; i <= 4; i++) bars.push(new THREE.BoxGeometry(.18, 4.4, .18).translate(i * .78, 2.2, 0)); for (const y of [1.2, 2.5, 3.8]) bars.push(new THREE.BoxGeometry(6.8, .16, .16).translate(0, y, 0)); const m = new THREE.Mesh(mergeGeometries(bars), S.black); m.position.z = RING.z + RING.r; outGate.add(m); bars_ = m; }

  // ---- the city, its sun, and the light through its gate
  const sky = new THREE.Group(); sky.scale.setScalar(plan.sun.size); sky.position.z = plan.sun.z; scene.add(sky); const flat = (t: THREE.Texture, col: number) => new THREE.MeshBasicMaterial({ map: t, color: col, alphaTest: .4, side: THREE.DoubleSide }), city = [[29, 0, -4.4, 0xe0c89c, 1], [43, 0, -11, 0xcbb086, -1], [48, 0, -19, 0xac9068, 1], [41, 0, -27, 0x8b704c, -1]].map(([w, y, z, col, f]) => { const g = new THREE.PlaneGeometry(w, w * 582 / 1841); g.translate(0, w * 582 / 3682, 0); const m = new THREE.Mesh(g, flat(T.city, col)); m.position.set(0, y - 4.6, z); m.scale.x = f; sky.add(m); return m; });
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(17, 17), new THREE.MeshBasicMaterial({ map: T.sun, transparent: true, depthWrite: false, color: new THREE.Color(1.9, 1.62, 1.15) })), halo = new THREE.Mesh(new THREE.PlaneGeometry(150, 100), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, uOn: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v=uv*vec2(150.,100.)-vec2(75.,50.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 v; uniform float uTime,uOn;${noiseCode} void main(){ float d=length(v), a=atan(v.y,v.x); float ray=.5+.5*sin(a*30.+noise(vec2(a*9.,1.))*6.), cut=step(.6,ray*.6+noise(vec2(a*46.,d*.5-uTime*.5))*.5); vec3 c=vec3(1.,.52,.15)*uOn*(.6*exp(-d*.15)+.34*cut*exp(-d*.085)*smoothstep(8.,11.,d)); c*=1.-smoothstep(38.,50.,d); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` }));
  const sunAt = new THREE.Vector3(0, 19, -31); disc.position.copy(sunAt); halo.position.copy(sunAt); halo.renderOrder = 8; disc.renderOrder = 9; sky.add(disc, halo);
  const fan = new THREE.Mesh(new THREE.PlaneGeometry(40, 62), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, uOn: { value: 1 } }, vertexShader: 'varying vec2 v; varying vec3 p; void main(){ v=uv; vec4 w=modelMatrix*vec4(position,1.); p=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec2 v; varying vec3 p; uniform float uOn,uTime,uDark; uniform vec3 uRing;${noiseCode} void main(){ float y=1.-v.y, w=mix(.085,.24,y), e=1.-smoothstep(w*.8,w,abs(v.x-.5)+(noise(p.xz*1.4)-.5)*.02); float g=.7+.3*step(.42,noise(vec2(v.x*60.,y*14.))); float dark=1.-smoothstep(uDark-8.,uDark-2.,length(p.xz-uRing.xy)); gl_FragColor=vec4(vec3(1.,.60,.24)*e*g*pow(1.-y,1.5)*uOn*.3*dark,1.); }` })); fan.rotation.x = -Math.PI / 2; fan.position.set(0, .03, 47 / plan.fade); fan.scale.set(1.15 / plan.fade, 1.52 / plan.fade, 1); scene.add(fan);
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(7, 6), new THREE.MeshBasicMaterial({ color: 0xffb95e })); inside.position.set(0, 4, -2.13); inside.scale.setScalar(1.33); scene.add(inside);

  // ---- the 27 places
  const places: { id: string; group: THREE.Group; cards: ReturnType<typeof card>[]; x: number; z: number; half: number; from: number; hide: number; flat?: boolean }[] = [];
  const texOf = (name: string) => T[name] ?? (plan.alias?.[name] ? T[plan.alias[name]] : undefined);
  STANDS.forEach((s, i) => { const tx = texOf(BUILD[i].art); if (tx) { const b = BUILD[i]; const c = card(tx, b.wide, { thick: false, bump: 0, glow: b.glow, foot: b.foot }), group = new THREE.Group(); (c.front.material as THREE.MeshLambertMaterial).color.setRGB(...plan.light); group.add(c); group.position.set(s.x, 0, s.z); scene.add(group); places.push({ id: s.id, group, cards: [c], x: s.x, z: s.z, half: b.wide / 2, from: s.from, hide: 0, flat: b.flat }); } });
  // ---- the land between the places: trees, broken walls, fences, and lamps beside the roads. All of one kind are drawn together
  /* the same lamp, but put out: a sheet of dark paper over its glass */ T.lampout = T.lamp; const land = plan.land, bits = Object.fromEntries(Object.entries(land).map(([n, all]) => [n, all.map(([x, z, w, f]) => ({ x, z, w, f }))]));
  await breath();
  const groves = Object.entries(bits).filter(([n]) => !!texOf(n)).map(([n, all]) => { const c = card(texOf(n)!, 1, { thick: false, bump: 0, glow: n === 'lamp' ? 2.4 : 0 }), m = (n !== 'lamp' && (c.front.material as THREE.MeshLambertMaterial).color.setRGB(plan.light[0] * .877, plan.light[1] * .893, plan.light[2] * .892), new THREE.InstancedMesh(c.front.geometry, c.front.material, all.length)); if (n === 'lampout' || n === 'ironpost') (c.front.material as THREE.MeshLambertMaterial).color.setRGB(.62, .78, .84); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return { n, slim: SLIM.has(n), m, all: all.map(p => ({ ...p, hide: 0, half: p.w / 2, from: .9 + farOut([p.x, p.z]) * .008 })) }; }); let leant = 9;
  // a soft dark patch under everything painted, so it sits on the land instead of floating over it
  const spots = [...places.flatMap(p => p.cards.map(c => ({ p, x: p.x + c.position.x, z: p.z + c.position.z, w: c.width * (p.flat ? 1.04 : Math.min(1, .62 + c.height / c.width * .2)), back: p.flat ? c.height * .44 : 0, /* Ring 2's buildings are painted from a corner, so the ground shows under their sides. A deeper shadow holds them down */ deep: p.flat ? c.height / c.width * 1.25 : wet ? 1.75 : 1 }))), ...groves.flatMap(g => g.n === 'lamp' || g.n === 'reeds' ? [] : g.all.map(p => ({ p, x: p.x, z: p.z, w: p.w * (g.slim ? .5 : .9), back: 0, deep: wet && g.n.startsWith('ward') ? 1.6 : 1 })))];
  const soot = document.createElement('canvas'); soot.width = soot.height = 64; { const c = soot.getContext('2d')!, r = c.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.8)'); r.addColorStop(.6, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); }
  const blots = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.12, .5).rotateX(-Math.PI / 2).translate(0, 0, -.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(soot), transparent: true, depthWrite: false }), spots.length); blots.frustumCulled = false; blots.renderOrder = 1; scene.add(blots);
  // every street lamp lights the ground around it
  { const glow = document.createElement('canvas'); glow.width = glow.height = 64; const c = glow.getContext('2d')!, r = c.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.35, '#777'); r.addColorStop(1, '#000'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); const all = bits.lamp ?? [], warm = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(glow), color: new THREE.Color(.21, .1, .028), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(15, 12).rotateX(-Math.PI / 2), warm, all.length), m = new THREE.Matrix4(); all.forEach((p, i) => pools.setMatrixAt(i, m.makeTranslation(p.x, .05, p.z + .4))); pools.frustumCulled = false; pools.renderOrder = 2; scene.add(pools);
    /* a lamp goes out when the dark takes its street */
    warm.onBeforeCompile = s => { s.uniforms.uDark = shared.uDark; s.uniforms.uRing = shared.uRing; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 pAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\npAt = (modelMatrix * instanceMatrix * vec4(position, 1.)).xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 pAt; uniform float uDark; uniform vec3 uRing;').replace('#include <opaque_fragment>', 'outgoingLight *= 1. - smoothstep(uDark - 9., uDark - 2., length(pAt - uRing.xy));\n#include <opaque_fragment>'); }; }
  // the ward / reading lamps: shared radial texture & plane geometry; up to 8 lamps via two unrolled vec4 triplets (no loop).
  const lampTexCanvas = document.createElement('canvas'); lampTexCanvas.width = lampTexCanvas.height = 64; { const g = lampTexCanvas.getContext('2d')!, r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.4, '#888'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  const lampGlowTex = new THREE.CanvasTexture(lampTexCanvas), lampGlowGeo = new THREE.PlaneGeometry(25, 21).rotateX(-Math.PI / 2);
  const lanterns = plan.lanterns.map((id, i) => { const x = SPOT[id][0] + 3.4, z = SPOT[id][1] + .9, c = card(T.lamp, 2.7, { thick: false, bump: 0, glow: 0 }), group = new THREE.Group();
    const pool = new THREE.Mesh(lampGlowGeo, new THREE.MeshBasicMaterial({ map: lampGlowTex, color: 0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pool.position.set(x - 1.6, .055, z + .6); pool.renderOrder = 2; pool.visible = false; group.add(c); group.position.set(x, 0, z); scene.add(group, pool); places.push({ id, group, cards: [c], x, z, half: 1.3, from: 1.1 + i * .05, hide: 0 }); return { id, c, pool, on: 0, x: x - 1.6, z: z + .6 }; });
  const shineOn = (dt: number) => {
    shared.uLitR.value.setScalar(-9999); shared.uLit2R.value.setScalar(-9999);
    lanterns.forEach((l, i) => {
      l.on = near(l.on, state.shining.includes(l.id) ? 1 : 0, dt * 2.2);
      const beat = .95 + .05 * Math.sin(t * 6.1 + i * 2);
      l.c.glow.value = 2.6 * l.on * beat;
      (l.c.front.material as THREE.MeshLambertMaterial).color.setRGB(mix(.62, 1.5, l.on), mix(.78, 1.4, l.on), mix(.84, 1.15, l.on));
      l.pool.visible = l.on > .01;
      (l.pool.material as THREE.MeshBasicMaterial).color.setRGB(.62 * l.on * beat, .31 * l.on * beat, .09 * l.on * beat);
      const r = l.on < .02 ? -9999 : 12 * l.on;
      if (i < 4) { shared.uLitX.value.setComponent(i, l.x); shared.uLitZ.value.setComponent(i, l.z); shared.uLitR.value.setComponent(i, r); }
      else if (i < 8) { shared.uLit2X.value.setComponent(i - 4, l.x); shared.uLit2Z.value.setComponent(i - 4, l.z); shared.uLit2R.value.setComponent(i - 4, r); }
    });
  };
  // flat iron cart rails and wooden sleepers along Ring 3's Book-Cart Ways (zero ditches, zero bridges, zero water — just 2 draw calls)
  if (railed) {
    const sleepers: THREE.BufferGeometry[] = [], irons: THREE.BufferGeometry[] = [];
    for (const line of canals) for (let i = 1; i < line.length; i++) {
      const [x0, z0] = line[i - 1], [x1, z1] = line[i], dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1;
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, ang = Math.atan2(-dz, dx), nx = -dz / L, nz = dx / L;
      for (const s of [-1, 1]) irons.push(new THREE.BoxGeometry(L + .15, .08, .22).rotateY(ang).translate(mx + nx * s * 1.18, .05, mz + nz * s * 1.18));
      const ties = Math.max(1, Math.round(L / 1.8));
      for (let k = 0; k < ties; k++) { const u = (k + .5) / ties; sleepers.push(new THREE.BoxGeometry(.36, .05, 3.2).rotateY(ang).translate(x0 + dx * u, .025, z0 + dz * u)); }
    }
    if (sleepers.length) { const sm = new THREE.Mesh(mergeGeometries(sleepers), ink(new THREE.MeshLambertMaterial({ color: 0x2c2426 }), undefined, .18)); sm.receiveShadow = true; scene.add(sm); }
    if (irons.length) { const im = new THREE.Mesh(mergeGeometries(irons), ink(new THREE.MeshLambertMaterial({ color: 0x52525c }), undefined, .24)); im.receiveShadow = true; scene.add(im); }
  } else {
  // low stone sides where a road crosses a canal
  { const over = (p: XZ) => off(p, canals) < (wet ? 4.2 : 3.4), done: XZ[] = [];
    const straight = Array.from({ length: Math.ceil((RING.z + RING.r) / 2) + 1 }, (_, i) => [0, i * 2] as XZ); /* on the water the wide bridge comes first, so a narrow one never takes its place */
    for (const r of wet ? [straight, ...roads] : [...roads, straight]) for (let i = 0; i < r.length - 1; i++) { if (!over(r[i])) continue; let j = i; while (j < r.length - 1 && over(r[j])) j++; const p = r[Math.max(0, i - 1)], q = r[j], m: XZ = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], L = Math.hypot(q[0] - p[0], q[1] - p[1]); i = j; if (L < 2 || L > 26 || done.some(d => Math.hypot(d[0] - m[0], d[1] - m[1]) < 4)) continue; done.push(m); const a = Math.atan2(-(q[1] - p[1]), q[0] - p[0]); for (const s of [-1, 1]) { const list: THREE.BufferGeometry[] = [], x = m[0] + Math.sin(a) * s * (r[0][0] === 0 && r[1][0] === 0 ? 3.7 : 2.1), z = m[1] + Math.cos(a) * s * (r[0][0] === 0 && r[1][0] === 0 ? 3.7 : 2.1); block(list, L + .6, .95, .5, x, 0, z, a); const g = new THREE.Mesh(list[0], S.pale); g.castShadow = g.receiveShadow = true; scene.add(g); sinkers.push({ it: g, x, z, half: L / 2 * Math.abs(Math.cos(a)) + .4, tall: 1, hide: 0, from: .5 }); } } }
  }

  await breath();
  // ---- round stones that mark each place, and the line of the walk you are thinking about
  const plates = new THREE.InstancedMesh(new THREE.RingGeometry(1.7, 2.15, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: .95, depthWrite: false }), IDS.length), M4 = new THREE.Matrix4(); IDS.forEach((id, i) => { plates.setMatrixAt(i, M4.makeTranslation(SPOT[id][0], .05, SPOT[id][1])); plates.setColorAt(i, new THREE.Color(0x16201c)); }); plates.renderOrder = 2; scene.add(plates);
  const mark = (tone: (id: string) => number) => { IDS.forEach((id, i) => plates.setColorAt(i, new THREE.Color(tone(id)))); plates.instanceColor!.needsUpdate = true; };
  // Fading Map violet warning shimmer (same look on all unheld vaults so it never leaks the key)
  const fadeRings = new THREE.InstancedMesh(new THREE.RingGeometry(2.35, 3.05, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xa689d9, transparent: true, opacity: .72, depthWrite: false, blending: THREE.AdditiveBlending }), Math.max(1, IDS.length)); fadeRings.count = 0; fadeRings.frustumCulled = false; fadeRings.renderOrder = 3; scene.add(fadeRings);
  // Found shut-road barriers: bold ink-bordered crimson/amber crossed X + barricade strip directly on every blocked edge so detours read immediately.
  const MAX_SHUT = 24, shutInk = new THREE.InstancedMesh(new THREE.PlaneGeometry(5.8, .92).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0a0806, transparent: true, opacity: .94, depthWrite: false }), MAX_SHUT * 2); shutInk.count = 0; shutInk.frustumCulled = false; shutInk.renderOrder = 4;
  const shutBar = new THREE.InstancedMesh(new THREE.PlaneGeometry(5.2, .48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd9533a, transparent: true, opacity: .95, depthWrite: false }), MAX_SHUT * 2); shutBar.count = 0; shutBar.frustumCulled = false; shutBar.renderOrder = 5;
  scene.add(shutInk, shutBar); let shutKey = '';
  // Subtle drifting blank bone-white pages across Ring 3's streets (1 draw call)
  const pageCount = railed ? 26 : 0, pages = pageCount ? new THREE.InstancedMesh(new THREE.PlaneGeometry(.62, .82), new THREE.MeshBasicMaterial({ color: 0xddd6c5, transparent: true, opacity: .65, side: THREE.DoubleSide, depthWrite: false }), pageCount) : null;
  const pageSeed = Array.from({ length: pageCount }, (_, i) => ({ x: Math.sin(i * 12.9898) * 112, z: 12 + Math.cos(i * 78.233) * 90, sp: 1.4 + (i % 5) * .35, ph: i * 1.7 }));
  if (pages) { pages.frustumCulled = false; pages.renderOrder = 4; scene.add(pages); }
  const dashes = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.15, .42).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffcf7e, transparent: true, depthWrite: false }), 260); dashes.count = 0; dashes.frustumCulled = false; dashes.renderOrder = 4; const inkLine = new THREE.InstancedMesh(dashes.geometry, new THREE.MeshBasicMaterial({ color: 0x0a0806, transparent: true, opacity: .92, depthWrite: false }), 560); inkLine.count = 0; inkLine.frustumCulled = false; inkLine.renderOrder = 3; scene.add(dashes, inkLine); let line: XZ[] = [], lineHad = false;
  const along = (pts: XZ[], gap: number) => { const out: { p: XZ; a: number }[] = []; let left = gap; for (let i = 1; i < pts.length; i++) { const [x, z] = pts[i - 1], dx = pts[i][0] - x, dz = pts[i][1] - z, L = Math.hypot(dx, dz); let d = left; while (d < L) { out.push({ p: [x + dx * d / L, z + dz * d / L], a: Math.atan2(-dz, dx) }); d += gap; } left = d - L; } return out; };

  // ---- the figures (skip standalone demo puppets when hosted by the game to save VRAM)
  const ravener = !host && T.ravener ? new Ravener(T.ravener, ravenerAtlas.ravener as unknown as Atlas) : null, man = new THREE.Group(), guest = !host && T.guest ? new Guest(T.guest, guestAtlas.guest as unknown as Atlas) : null, foe = new THREE.Group(); if (ravener) man.add(ravener); if (guest) foe.add(guest); scene.add(man, foe); const shade = (w: number) => { const m = new THREE.Mesh(new THREE.CircleGeometry(w, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .5, depthWrite: false })); m.position.y = .03; m.scale.z = .5; m.renderOrder = 1; return m; }; const under = shade(.62), under2 = shade(.8); man.add(under); foe.add(under2); if (host) man.visible = foe.visible = false; const shine = host && makeLamps(scene, chest, 11), people = host && makePeople(scene, gl);
  const gemShape = new THREE.OctahedronGeometry(.095, 0); gemShape.scale(.72, 1.35, .72); const gemInk = new THREE.MeshLambertMaterial({ color: 0xffb04a, emissive: 0xd97a1c, flatShading: true }), loose: { m: THREE.Mesh; from: THREE.Vector3; to: () => THREE.Vector3; t: number; ms: number; done: () => void }[] = [];
  const gem = (from: THREE.Vector3, to: () => THREE.Vector3, ms = 900) => new Promise<void>(done => { const m = new THREE.Mesh(gemShape, gemInk); m.position.copy(from); scene.add(m); loose.push({ m, from: from.clone(), to, t: 0, ms, done }); });
  const chips: { m: THREE.Mesh; v: THREE.Vector3; t: number; s: number }[] = [], chipShape = new THREE.PlaneGeometry(.05, .08), chipInk = [0x2f4a44, 0xe2d9bf, 0x0c0d0c].map(x => new THREE.MeshBasicMaterial({ color: x, side: THREE.DoubleSide })); const burst = (p: THREE.Vector3, n = 14) => { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(chipShape, chipInk[i % 3]), s = man.scale.x; m.position.copy(p); m.scale.setScalar(s); scene.add(m); chips.push({ m, s, v: new THREE.Vector3((Math.random() - .3) * 3.4, Math.random() * 3.2 + .8, (Math.random() - .3) * 2).multiplyScalar(s), t: 0 }); } };

  // ---- the camera. `zoom` runs from 0, the whole board, to 1, down in the street
  const size = { w: 1, h: 1, under: 0, left: 0 }, view = { x: 0, z: 5, zoom: 0 }, to = { x: 0, z: 5, zoom: 0 }; let level = -1, glide = 3.2, shake = 0, sway = 1, low = 0, side = 0, open = 0, t = 0, dirty = true, tick = 0; const NEAR = 9.5;
  const fullAt = () => { const v = Math.tan(cam.fov * Math.PI / 360); return Math.max(size.w < size.h ? plan.full[1] / (2 * v * size.w / size.h) : plan.full[0] / (2 * v * size.w / size.h), plan.tall / (2 * v)); };
  const distAt = (z: number) => fullAt() * (NEAR / fullAt()) ** z;
  /** The zoom at which this many metres of land fit across the screen. */
  const zoomFor = (metres: number) => { const v = Math.tan(cam.fov * Math.PI / 360), d = metres / (2 * v * Math.min(1.75, size.w / size.h)), f = fullAt(); return clamp(Math.log(d / f) / Math.log(NEAR / f)); };
  /** The view you play in: him in the middle, and the land around him. */
  const middle = () => zoomFor(size.w < size.h ? 62 : 104), walking = () => zoomFor(size.w < size.h ? 38 : 62);
  const fit = () => { cam.aspect = size.w / size.h; if (host) return; const dpr = Math.min(devicePixelRatio || 1, LEVELS[level].dots); gl.setPixelRatio(dpr); gl.setSize(size.w, size.h, false); };
  const setLevel = (n: number) => { if (n === level) return; /* a board that once had shadows keeps them, only coarser: switching them off means that every material has to be made again, and the picture stands still for seconds */ const had = level >= 0 && sun.castShadow; level = n; const L = LEVELS[n]; sun.castShadow = had || !!L.shadow; if (sun.castShadow) { sun.shadow.mapSize.setScalar(L.shadow || 512); sun.shadow.map?.dispose(); sun.shadow.map = null; } dirty = true; if (size.w > 1) fit(); };
  const resize = (w: number, h: number, u: number, left = 0) => { const same = w === size.w && h === size.h; Object.assign(size, { w, h, under: u, left }); if (!same) fit(); };
  const aim = (s: { x?: number; z?: number; zoom?: number }, speed = 3.2) => { Object.assign(to, s); to.zoom = clamp(to.zoom); to.x = clamp(to.x, -98, 98); to.z = clamp(to.z, -26, 90); glide = speed; }, home = (speed = 2.6) => aim({ x: 0, z: size.w < size.h ? 22 : 17, zoom: 0 }, speed), rest = (p: XZ, speed = 2.6) => aim({ x: p[0], z: p[1] - 2, zoom: middle() }, speed);
  let big = 0; const lit = { half: 0, x: 0, z: 0 };
  const state = { dark: OUTSIDE, sun: 1, open: false, shining: [] as string[], fading: [] as string[], shut: [] as [string, string][], lamps: [] as { x: number; z: number; s: number }[], people: [] as Standing[], walk: null as null | ((dt: number) => void) }; let night = OUTSIDE, lifted = 0, burn = 1; const v3 = new THREE.Vector3(), look = new THREE.Vector3(), blocked = (x: number, z: number, half: number, d: number) => { const dz = z - view.z; return view.zoom > .5 && dz > .45 && dz < d + 4 && Math.abs(x - view.x) < half + Math.max(1, (d - dz) * .55 * Math.max(.55, cam.aspect)); };
  function update(dt: number) {
    t += dt; tick++; shared.uTime.value = t; open = Math.min(5, open + dt); shared.uRing.value.set(RING.x, RING.z, 1); shared.uFall.value = plan.fade; shared.uDark.value = night = near(night, state.dark, dt * .9); lifted = near(lifted, state.open ? 1 : 0, dt * 1.6); if (bars_) { bars_.position.y = lifted * 5.2; bars_.visible = lifted < .97; } burn = near(burn, state.sun, dt * 2.4); state.walk?.(dt); shineOn(dt);
    const e = dt * glide; view.x = near(view.x, to.x, e); view.z = near(view.z, to.z, e); view.zoom = near(view.zoom, to.zoom, e); shake = near(shake, 0, dt * 5); low = near(low, size.under, dt * 5); side = near(side, size.left, dt * 5);
    const z = view.zoom, d = distAt(z), tall = size.w < size.h, pitch = mix(tall ? 1.2 : .56, .13, soft(.25, 1, z)) + Math.sin(t * .31) * .005 * sway, yaw = Math.sin(t * .23) * .012 * sway + .12 * soft(.6, 1, z), up = mix(0, 1.25, soft(.4, 1, z)), upright = soft(.2, .8, z);
    look.set(view.x, up, view.z); cam.fov = 30; cam.position.set(look.x + Math.sin(yaw) * Math.cos(pitch) * d, look.y + Math.sin(pitch) * d, look.z + Math.cos(yaw) * Math.cos(pitch) * d); cam.lookAt(look); if (shake > .001) { cam.position.x += Math.sin(t * 71) * shake * .1; cam.position.y += Math.sin(t * 57) * shake * .1; } cam.near = Math.max(.5, d * .05); cam.far = d + 320 / plan.fade; cam.setViewOffset(size.w, size.h, -size.w * side / 2, size.h * low / 2, size.w, size.h);
    // flat pieces lean back to face you when you look from above, and stand up straight when you come down
    const lean = -mix(tall ? .8 : .3, 0, upright), grow = mix(tall ? 4.4 : 3.5, 1, soft(.3, .95, z)); let moved = false; const size2 = mix(1.42, 1, soft(.12, .62, z)); for (const { all } of groves) for (const p of all) { const hide = blocked(p.x, p.z, p.half, d) ? 1 : 0, had = p.hide, k = (open - p.from) / .7; p.hide = near(p.hide, hide, dt * 6); if (Math.abs(p.hide - hide) < .004) p.hide = hide; if (had !== p.hide || (k > 0 && k < 1.1)) moved = true; } if (Math.abs(size2 - big) > .001) { big = size2; moved = true; }
    for (const p of places) { const k = clamp((open - p.from) / .7), hide = blocked(p.x, p.z, p.half, d) ? 1 : 0, had = p.hide; p.hide = near(p.hide, hide, dt * 6); if (Math.abs(p.hide - hide) < .004) p.hide = hide; const s = k * (1 - p.hide), a = mix(-Math.PI / 2, p.flat ? mix(-1.27, -1.14, upright) : lean, pop(s)); p.group.visible = s > .015; for (const c of p.cards) { if (Math.abs(c.rotation.x - a) > .002) moved = true; c.rotation.x = a; } p.group.scale.setScalar(size2); if (had !== p.hide || (k > 0 && k < 1)) moved = true; }
    for (const w of sinkers) { const k = clamp((open - w.from) / .8), hide = blocked(w.x, w.z, w.half, d) ? 1 : 0, had = w.hide; w.hide = near(w.hide, hide, dt * 6); if (Math.abs(w.hide - hide) < .004) w.hide = hide; const s = ease(k) * (1 - w.hide); w.it.position.y = -(w.tall + .5) * (1 - s); w.it.visible = s > .01; if (had !== w.hide || (k > 0 && k < 1)) moved = true; }
    if (moved || Math.abs(lean - leant) > .002) { leant = lean; dirty = true; for (const { m, all } of groves) all.forEach((p, i) => { const k = clamp((open - p.from) / .7), s = p.w * size2 * Math.max(.001, k * (1 - p.hide)); M4.makeRotationX(mix(-Math.PI / 2, lean, pop(k * (1 - p.hide)))).scale(v3.set(s * p.f, s, s * p.f)).setPosition(p.x, 0, p.z); m.setMatrixAt(i, M4); m.instanceMatrix.needsUpdate = true; }); spots.forEach(({ p, x, z, w, deep, back }, i) => { const s = w * size2 * Math.max(.001, clamp((open - p.from) / .7) * (1 - p.hide)); blots.setMatrixAt(i, M4.makeScale(s * (deep > 1 ? 1.16 : 1), 1, s * deep).setPosition(x, .04, z - (back ? back * size2 : (deep - 1) * s * .13))); }); blots.instanceMatrix.needsUpdate = true; }
    // the shadows are drawn for the part of the land you are looking at, so they stay sharp close in
    { const half = z < .16 ? RING.r + 20 : clamp(d * .62, 34, 110), jump = half * .22, sx = z < .16 ? 0 : view.x, sz = z < .16 ? 12 : view.z - half * .12; if (Math.abs(half - lit.half) > half * .18 || Math.hypot(sx - lit.x, sz - lit.z) > jump) { Object.assign(lit, { half, x: sx, z: sz }); sun.target.position.set(sx, 0, sz); sun.position.set(sx + 21, 105, sz - 93); Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 5, far: 330 / plan.fade }); sun.shadow.camera.updateProjectionMatrix(); sun.target.updateMatrixWorld(); dirty = true; } }
    if (moved) dirty = true; if (dirty && (tick % 3 === 0 || !moved)) {  gl.shadowMap.needsUpdate = true; dirty = moved; }
    city.forEach((m, i) => { m.rotation.x = lean * .8; m.scale.x = (i % 2 ? -1 : 1) * (tall ? [1, 1.32, 1.18, 1.2][i] : 1); m.position.z = [-4.4, -11, -19, -27][i] * (tall ? .74 : 1) - (tall ? 5 : 0); m.position.y = [-3.4, -2.4, -.6, 1.4][i] - 20 * (1 - ease(clamp((open - .2 - i * .15) / 1))); }); if (!tall) { for (const m of city) m.visible = false; /* the glow is painted on the ground and the sky first, and everything that stands is drawn over it */ (halo.material as THREE.ShaderMaterial).transparent = false; table.renderOrder = -3; halo.renderOrder = -2; } else city[0].visible = false; disc.quaternion.copy(cam.quaternion); halo.quaternion.copy(cam.quaternion); disc.rotateZ(t * .03); const on = ease(clamp((open - 1) / 1.2)) * mix(.12, 1, burn); disc.scale.setScalar(Math.max(.01, burn < .02 ? 0 : ease(clamp((open - 1) / 1.2)) * mix(.62, 1, burn))); (halo.material as THREE.ShaderMaterial).uniforms.uOn.value = on * (tall ? 1 : 1.9) * (.9 + .06 * Math.sin(t * .8)) * mix(1, .5, z); (fan.material as THREE.ShaderMaterial).uniforms.uOn.value = on;
    if (shine) { shine(state.lamps, grow, t); people!(state.people, lean * .7, dt); } else if (ravener && guest) { man.scale.setScalar(grow); foe.scale.setScalar(grow); ravener.rotation.x = lean * .7; guest.rotation.x = lean * .7; ravener.update(dt); guest.update(dt); under2.visible = guest.visible; man.updateMatrixWorld(true); foe.updateMatrixWorld(true); ravener.gem.getWorldPosition(v3); chest.position.set(v3.x + .3 * ravener.face, v3.y + .3, v3.z + .95 * grow); chest.intensity = 21 * grow * grow; chest.distance = 10 * grow; }
    // Pulse violet warning rings on unlit, unpinned fading spots
    if (state.fading.length) {
      let n = 0; const pulse = 1 + .14 * Math.sin(t * 4.2);
      for (const id of state.fading) { const p = SPOT[id]; if (!p) continue; M4.makeScale(pulse, 1, pulse).setPosition(p[0], .08 + .02 * Math.sin(t * 4.2 + n), p[1]); fadeRings.setMatrixAt(n++, M4); }
      fadeRings.count = n; fadeRings.instanceMatrix.needsUpdate = true;
      (fadeRings.material as THREE.MeshBasicMaterial).opacity = .48 + .26 * Math.sin(t * 4.2);
    } else if (fadeRings.count) fadeRings.count = 0;
    // Draw high-contrast crossed crimson barriers across every found shut road (dirty-checked so idle frames upload nothing).
    const nextShut = state.shut.map(([a, b]) => a + '|' + b).join(',');
    if (nextShut !== shutKey) {
      shutKey = nextShut; let n = 0;
      for (const [a, b] of state.shut) {
        if (n >= MAX_SHUT * 2) break;
        const pa = SPOT[a], pb = SPOT[b]; if (!pa || !pb) continue;
        const mx = (pa[0] + pb[0]) / 2, mz = (pa[1] + pb[1]) / 2, ang = Math.atan2(-(pb[1] - pa[1]), pb[0] - pa[0]);
        for (const s of [-.68, .68]) {
          M4.makeRotationY(ang + s).setPosition(mx, .085, mz); shutInk.setMatrixAt(n, M4);
          M4.makeRotationY(ang + s).setPosition(mx, .095, mz); shutBar.setMatrixAt(n, M4);
          n++;
        }
      }
      shutInk.count = shutBar.count = n;
      if (n) { shutInk.instanceMatrix.needsUpdate = true; shutBar.instanceMatrix.needsUpdate = true; }
    }
    // Ambient drifting blank pages on Ring 3
    if (pages) {
      for (let i = 0; i < pageCount; i++) {
        const ps = pageSeed[i], px = ps.x + Math.sin(t * .28 + ps.ph) * 6 + ((t * ps.sp) % 140) - 70, pz = ps.z + Math.cos(t * .22 + ps.ph) * 5, py = 2.1 + Math.sin(t * 1.1 + ps.ph) * .9;
        M4.makeRotationFromEuler(new THREE.Euler(Math.sin(t * 1.3 + ps.ph) * .9, t * .6 + ps.ph, Math.cos(t * .9 + ps.ph) * .7)).setPosition(px, py, pz);
        pages.setMatrixAt(i, M4);
      }
      pages.instanceMatrix.needsUpdate = true;
    }
    if (line.length) {
      const thick = mix(2.1, .6, soft(.1, .8, z)), run = along(line, 1.15 * thick + .7).slice(0, 260), base = along(line, .8).slice(0, 560);
      inkLine.count = base.length; base.forEach((r, i) => { M4.makeRotationY(r.a).scale(v3.set(1.1, 1, thick * 1.75)).setPosition(r.p[0], .06, r.p[1]); inkLine.setMatrixAt(i, M4); }); inkLine.instanceMatrix.needsUpdate = true;
      dashes.count = run.length; run.forEach((r, i) => { const s = .82 + .3 * Math.max(0, Math.sin(t * 5 - i * .7)); M4.makeRotationY(r.a).scale(v3.set(s * thick * .8, 1, thick * .85)).setPosition(r.p[0], .07, r.p[1]); dashes.setMatrixAt(i, M4); }); dashes.instanceMatrix.needsUpdate = true;
      lineHad = true;
    } else if (lineHad) { inkLine.count = 0; dashes.count = 0; lineHad = false; }
    for (let i = loose.length; i--;) { const g = loose[i]; g.t += dt * 1000; const k = clamp(g.t / g.ms); g.m.position.lerpVectors(g.from, g.to(), ease(k)); g.m.position.y += Math.sin(Math.PI * k) * .9 * grow; g.m.rotation.set(t * 3, t * 5, 0); g.m.scale.setScalar((.7 + Math.sin(Math.PI * k) * .3) * mix(1, 1.6, (grow - 1) / 2.1) * grow); if (k === 1) { scene.remove(g.m); loose.splice(i, 1); g.done(); } }
    for (let i = chips.length; i--;) { const c = chips[i]; c.t += dt; c.v.y -= 6.5 * dt * c.s; c.m.position.addScaledVector(c.v, dt); if (c.m.position.y < .04) { c.m.position.y = .04; c.v.multiplyScalar(.2); } c.m.rotation.x += dt * 7; c.m.rotation.y += dt * 9; if (c.t > 1.6) { scene.remove(c.m); chips.splice(i, 1); } }
    host ? host.paint(scene, cam) : gl.render(scene, cam);
  }
  const ray = new THREE.Raycaster(), flatGround = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), onScreen = (x: number, y: number, zz: number) => { v3.set(x, y, zz).project(cam); return { x: (v3.x + 1) / 2 * size.w, y: (1 - v3.y) / 2 * size.h, ahead: v3.z < 1 }; };
  /** The spot on the ground under a point of the screen. */
  const under_ = (x: number, y: number): XZ | null => { ray.setFromCamera(new THREE.Vector2(x / size.w * 2 - 1, 1 - y / size.h * 2), cam); const p = ray.ray.intersectPlane(flatGround, new THREE.Vector3()); return p && [p.x, p.z]; };
  /** Which building is under a press. */
  const hit = (x: number, y: number) => { ray.setFromCamera(new THREE.Vector2(x / size.w * 2 - 1, 1 - y / size.h * 2), cam); let best: { id: string; d: number } | null = null; for (const p of places) if (p.id && p.group.visible) { const h = ray.intersectObject(p.group, true)[0]; if (h && (!best || h.distance < best.d)) best = { id: p.id, d: h.distance }; } return best?.id ?? null; };
  return { gl, scene, cam, state, view, to, size, ravener, man, guest, foe, aim, home, rest, middle, walking, setLevel, level: () => level, distAt, resize, update, onScreen, floorAt: under_, hit, mark, line: (p: XZ[], far = false) => { line = p; dashes.material.color.setHex(far ? 0xb9a07a : 0xffcf7e); }, dark: (r: number) => { night = state.dark = r; }, gem, burst, dist: () => distAt(view.zoom), jolt: (n: number) => { shake = n * sway; }, still: (b: boolean) => { sway = b ? 0 : 1; }, reopen: (from = 0) => { open = from; dirty = true; leant = 9; } };
}
export type Board = Awaited<ReturnType<typeof makeBoard>>;
