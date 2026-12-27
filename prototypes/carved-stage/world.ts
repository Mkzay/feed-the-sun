/** The corner of Ring 1: wall, gate, streets, lamps, the city behind, and the camera that looks at it all. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { card, ink, layStone, limb, noiseCode, shared, type Atlas, type Card } from '../../src/stage/carved/paper.ts';
import { Ravener } from '../../src/stage/carved/ravener.ts';
import ravenerAtlas from '../../src/stage/carved/art/ravener.json'; import guestAtlas from '../../src/stage/carved/art/guest.json';
const urls = import.meta.glob('../../src/stage/carved/art/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const GATE = -8, clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (t: number) => t * t * (3 - 2 * t), back = (t: number) => 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2;
/** How much the picture asks of the device. Level 3 is the best. The page picks one by itself and changes it if the picture is not smooth. */
export const LEVELS = [{ dots: 1, heroShadow: 0, sunShadow: 0, mist: 1, bump: false }, { dots: 1.25, heroShadow: 0, sunShadow: 1024, mist: 2, bump: false }, { dots: 1.6, heroShadow: 256, sunShadow: 1024, mist: 3, bump: true }, { dots: 2, heroShadow: 512, sunShadow: 2048, mist: 3, bump: true }];
export interface Shot { look: [number, number, number]; pitch: number; yaw: number; wide: number; tall: number }

export async function makeWorld(canvas: HTMLCanvasElement) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); gl.outputColorSpace = THREE.SRGBColorSpace; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.toneMapping = THREE.NoToneMapping;
  const loader = new THREE.TextureLoader(), T: Record<string, THREE.Texture> = {};
  await Promise.all(Object.entries(urls).map(async ([k, u]) => { const t = await loader.loadAsync(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; T[k.split('/').pop()!.slice(0, -5)] = t; }));
  for (const n of ['ground', 'wall']) { T[n].wrapS = T[n].wrapT = THREE.RepeatWrapping; T[n].anisotropy = 8; }
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, .3, 90); scene.background = new THREE.Color(0x050a09); scene.fog = new THREE.Fog(0x08110f, 17, 46);

  // light: cold air, a low amber sun behind the city, and whatever burns in the street
  const air = new THREE.HemisphereLight(0x9ccabf, 0x33302a, 1.05), front = new THREE.DirectionalLight(0xa9c9c0, .95), sun = new THREE.DirectionalLight(0xffb45e, 2.15); front.position.set(-6, 9, 14); sun.position.set(9, 22, -15); sun.target.position.set(1, 0, 1);
  sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 15, bottom: -13, near: 4, far: 52 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .03; scene.add(air, front, sun, sun.target);
  const heroLight = new THREE.PointLight(0xffa84a, 26, 10, 1.7); heroLight.shadow.camera.near = .25; heroLight.shadow.bias = -.004; heroLight.shadow.radius = 3; scene.add(heroLight);

  const pops: { it: THREE.Object3D; at: number; from: number }[] = [], place = (c: THREE.Object3D, x: number, z: number, pop: number, turn = 0) => { const hinge = new THREE.Group(); hinge.position.set(x, 0, z); hinge.rotation.y = turn; hinge.add(c); scene.add(hinge); pops.push({ it: c, at: pop, from: -Math.PI / 2 * 1.02 }); return hinge; };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(110, 64), ink(new THREE.MeshLambertMaterial({ map: T.ground, bumpMap: T.ground, bumpScale: 2, color: 0xb9b6a6 }))); { const uv = ground.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 110 / 7.5, uv.getY(i) * 64 / 7.5); } ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // the wall is real stone with real thickness, and the gate is a real hole in it
  const stone = ink(new THREE.MeshLambertMaterial({ map: T.wall, bumpMap: T.wall, bumpScale: 3, color: 0xd9ddd2 })), WALL = 4.7, half = 1.62, side = 2.35, arch = 1.1, Z = -8.4;
  const shape = new THREE.Shape(); shape.moveTo(-46, 0); shape.lineTo(GATE - half, 0); shape.lineTo(GATE - half, side); shape.absellipse(GATE, side, half, arch, Math.PI, 0, true, 0); shape.lineTo(GATE + half, 0); shape.lineTo(46, 0); shape.lineTo(46, WALL); shape.lineTo(-46, WALL); shape.closePath();
  const solid = [new THREE.ExtrudeGeometry(shape, { depth: 1.7, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, Z)].map(g => g.index ? g.toNonIndexed() : g), box = (w: number, h: number, d: number, x: number, y: number, z: number) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y, z); solid.push(g); };
  for (let x = -45; x < 46; x += 1.55) if (Math.abs(x - GATE) > 4.1) box(.95, .85, .5, x, WALL + .42, Z + 1.55);
  box(92, .26, 2.05, 0, WALL - .55, Z + .85); // a ledge under the battlements
  for (const s of [-1, 1]) { const X = GATE + s * 3.05; box(2.5, 7.6, 2.9, X, 3.8, Z + 1.1); box(2.9, .5, 3.3, X, 7.6, Z + 1.1); for (const [a, b] of [[-1.15, 1.35], [0, 1.35], [1.15, 1.35], [-1.15, -1.35], [1.15, -1.35], [0, -1.35]]) box(.66, .8, .6, X + a, 8.2, Z + 1.1 + b); }
  box(4, 1.5, 2.3, GATE, WALL + .1, Z + 1); for (const a of [-1.4, 0, 1.4]) box(.7, .7, .5, GATE + a, WALL + 1, Z + 1.9);
  for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8, g = new THREE.BoxGeometry(.5, .62, .34).toNonIndexed(); g.rotateZ(a - Math.PI / 2); g.translate(GATE - Math.cos(a) * (half + .22), side + Math.sin(a) * (arch + .24), Z + 1.76); g.computeVertexNormals(); solid.push(g); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(.48, .56, .34, GATE + s * (half + .22), .3 + i * .6, Z + 1.76);
  for (const g of solid) { layStone(g); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); }
  const wall = new THREE.Mesh(mergeGeometries(solid), stone); wall.castShadow = wall.receiveShadow = true; const wallRise = new THREE.Group(); wallRise.add(wall); scene.add(wallRise);
  const doors = [-1, 1].map(s => { const d = card(T.door, half, { bump: 2 }); d.scale.set(1, (side + arch) / d.height, 1); for (const m of d.children) m.position.x = half / 2; const h = new THREE.Group(); h.position.set(GATE + s * half, 0, Z + 1.05); h.scale.x = -s; h.add(d); wallRise.add(h); return h; });

  // behind the wall: the city, twice, and the sun over it
  const far = (t: THREE.Texture, c: number) => new THREE.MeshBasicMaterial({ map: t, color: c, alphaTest: .4, fog: false, side: THREE.DoubleSide }), sky = new THREE.Group(); scene.add(sky);
  const city = (w: number, x: number, y: number, z: number, c: number, flip: boolean) => { const h = w * 582 / 1841, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), far(T.city, c)); m.position.set(x, y + h / 2, z); if (flip) m.scale.x = -1; sky.add(m); return m; }; city(37, 4, -1.7, -15, 0xc9b694, false); city(52, -14, -2, -23, 0x6d5c44, true); city(60, 46, -2, -24, 0x5a4e3c, false); city(60, -58, -2, -24, 0x5a4e3c, false);
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 8.4), new THREE.MeshBasicMaterial({ map: T.sun, transparent: true, fog: false, color: 0xffe2b0 })); disc.position.set(3.5, 10.6, -34); sky.add(disc);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(130, 80), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { ...shared, uSun: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v=uv*vec2(130.,80.)-vec2(65.,40.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 v; uniform float uTime,uSun;${noiseCode} void main(){ float d=length(v), a=atan(v.y,v.x); float ray=.5+.5*sin(a*26.+noise(vec2(a*9.,1.))*5.); float cut=step(.52,ray*.62+noise(vec2(a*40.,d*.9-uTime*.25))*.46); vec3 c=vec3(.012,.026,.024); c+=vec3(.56,.23,.05)*uSun*(.9*exp(-d*.2)+.2*cut*exp(-d*.095)*smoothstep(3.6,6.,d)); c+=vec3(.022,.05,.046)*exp(-abs(v.y+10.)*.14)*(.6+.4*noise(v*.2+uTime*.03)); gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` })); halo.position.set(3.5, 10.6, -36); sky.add(halo);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), new THREE.MeshBasicMaterial({ map: T.house, color: 0xffb45a, fog: false, alphaTest: .4 })); street.position.set(GATE, 2.7, -13); street.scale.set(.55, 1.05, 1); sky.add(street);
  // light spilling out of the gate when it opens
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(7, 7.5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, uOpen: { value: 0 } }, vertexShader: 'varying vec2 v; varying float z; void main(){ v=uv; vec4 w=modelMatrix*vec4(position,1.); z=w.z; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec2 v; varying float z; uniform float uOpen,uTime,uDark;${noiseCode} void main(){ float y=1.-v.y, w=mix(.2,.5,y)*mix(.15,1.,uOpen), e=1.-smoothstep(w*.72,w,abs(v.x-.5)); float g=.75+.25*step(.45,noise(vec2(v.x*30.,y*5.))); gl_FragColor=vec4(vec3(1.,.56,.2)*e*g*(1.-y)*(1.-y)*uOpen*.62*(1.-smoothstep(uDark-1.5,uDark,z)),1.); }` })); spill.rotation.x = -Math.PI / 2; spill.position.set(GATE, .02, Z + 1.7 + 3.6); scene.add(spill);

  // the pieces of the street
  const C = (n: string, w: number, o = {}) => card(T[n], w, o), cards: Card[] = [], put = (n: string, w: number, x: number, z: number, pop: number, o = {}, turn = 0) => { const c = C(n, w, o); cards.push(c); place(c, x, z, pop, turn); return c; };
  const house = put('house', 3.8, -3.6, -5.1, .5, { glow: 1.1 }), bakery = put('bakery', 7.6, 9.2, -4.9, .62, {}, -.06); put('ruin', 6, 3.1, -5.6, .74, {}, .03); put('house', 3.5, 15.6, -5.6, .86, { glow: .8 }); put('ruin', 5.4, -14.4, -5.2, .9, {}, .08); put('ruin', 6, 21, -4.6, .9);
  const table = put('table', 5.7, .5, -1.9, 1.05, { foot: .05 }); put('tree', 5, -13, -2.4, 1.1); put('well', 2, -11.3, -1.1, 1.2, { foot: .06 }); put('rubble', 2.9, 5.2, 3.1, 1.25, { foot: .05 }); put('fence', 3, 13.4, -.9, 1.15); put('tree', 5.2, 16.6, 1.6, 1.3); put('fence', 3.4, -12.6, 2.6, 1.3); put('rubble', 2.6, 12, -2.6, 1.2);
  const lamps = [[-5.6, -2.3], [4.95, -3.6]].map(([x, z], i) => { const c = put('lamp', .98, x, z, 1.0 + i * .1, { glow: 1.9 }), l = new THREE.PointLight(0xffa03c, 0, 8.5, 1.8); l.position.set(x, 3.0, z + .35); scene.add(l); return { c, l }; });
  put('lamp', .98, 12.4, 1.2, 1.3, { glow: 1 });

  // mist that hangs between the pieces, and dust in the light
  const mists = [[-6.4, 3, .34], [-3.2, 1.7, .24], [2.6, 1.3, .2]].map(([z, h, k]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(64, h * 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...shared, uK: { value: k } }, vertexShader: 'varying vec2 v; varying vec3 p; void main(){ v=uv; vec4 w=modelMatrix*vec4(position,1.); p=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec2 v; varying vec3 p; uniform float uTime,uK,uDark;${noiseCode} void main(){ float n=fbm(vec2(p.x*.28+uTime*.05,p.y*.9-uTime*.02+p.z)); float a=smoothstep(.34,.8,n)*(1.-v.y)*smoothstep(0.,.12,v.y); gl_FragColor=vec4(mix(vec3(.13,.2,.18),vec3(.42,.27,.12),smoothstep(6.,0.,abs(p.x+8.))*.5),a*uK*(1.-smoothstep(uDark-3.,uDark,p.z))); }` })); m.position.set(0, h, z); m.renderOrder = 5; scene.add(m); return m; });
  const dustAt = new Float32Array(140 * 3).map((_, i) => [(Math.random() - .5) * 30, Math.random() * 6, Math.random() * 12 - 7][i % 3]), dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dustAt, 3)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, uDots: { value: 1 } }, vertexShader: 'uniform float uTime,uDots; varying float a; void main(){ vec3 p=position; p.x+=sin(uTime*.2+p.z*4.)*.8; p.y=mod(p.y+uTime*(.06+fract(p.x*7.)*.08),6.); a=.35+.65*abs(sin(uTime*.7+p.x*9.)); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=uDots*26./-v.z; }', fragmentShader: 'varying float a; void main(){ vec2 d=abs(gl_PointCoord-.5); if(d.x+d.y>.5) discard; gl_FragColor=vec4(vec3(1.,.66,.3)*a*.5,1.); }' })); dust.frustumCulled = false; scene.add(dust);

  const ravener = new Ravener(T.ravener, ravenerAtlas.ravener as unknown as Atlas); ravener.position.set(GATE, 0, -10); ravener.traverse(o => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; }); scene.add(ravener);
  // the Hollow Guest sits folded flat until something wakes it
  const G = guestAtlas.guest as unknown as Atlas, gGlow = { value: 1 }, gm = ink(new THREE.MeshLambertMaterial({ map: T.guest, alphaTest: .5, alphaToCoverage: true, side: THREE.DoubleSide, bumpMap: T.guest, bumpScale: 1 }), gGlow, .35), K = 1.62 / 565, suit = limb(G.parts.suit, G, gm, K, G.parts.suit.at.seat, [6, 10]), arm = limb(G.parts.arm, G, gm, K), plate = limb(G.parts.plate, G, gm, K * .62), napkin = limb(G.parts.napkin, G, gm, K * .7), guest = new THREE.Group(), hinge = new THREE.Group(), rest = Float32Array.from(suit.geometry.attributes.position.array);
  { const s = G.parts.suit.at; arm.position.set((s.near[0] - s.seat[0]) * K, (s.seat[1] - s.near[1]) * K, .03); hinge.add(suit, arm); guest.add(hinge); guest.position.set(3.85, 0, -1.05); hinge.rotation.x = -Math.PI / 2; guest.visible = false; scene.add(guest); plate.position.set(2.35, .93, -1.72); plate.visible = false; napkin.position.set(3.75, .02, -.75); napkin.visible = false; scene.add(plate, napkin); suit.receiveShadow = false; }
  const plateLight = new THREE.PointLight(0xffa040, 0, 5, 1.8); plateLight.position.set(2.35, 1.4, -1.2); scene.add(plateLight);

  // gems are the one thing that is not paper
  const gemShape = new THREE.OctahedronGeometry(.095, 0); gemShape.scale(.72, 1.35, .72); const gemInk = new THREE.MeshLambertMaterial({ color: 0xffb04a, emissive: 0xd97a1c, flatShading: true }), loose: { m: THREE.Mesh; from: THREE.Vector3; to: () => THREE.Vector3; t: number; ms: number; high: number; done: () => void }[] = [];
  const gem = (from: THREE.Vector3, to: () => THREE.Vector3, ms = 900, high = 1.1) => new Promise<void>(done => { const m = new THREE.Mesh(gemShape, gemInk); m.position.copy(from); scene.add(m); loose.push({ m, from: from.clone(), to, t: 0, ms, high, done }); });
  const chips: { m: THREE.Mesh; v: THREE.Vector3; t: number }[] = [], chipShape = new THREE.PlaneGeometry(.045, .075), chipInk = [0x2f4a44, 0xe2d9bf, 0x0c0d0c].map(c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
  const burst = (at: THREE.Vector3, n = 14) => { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(chipShape, chipInk[i % 3]); m.position.copy(at); scene.add(m); chips.push({ m, v: new THREE.Vector3((Math.random() - .3) * 3.4, Math.random() * 3.2 + .8, (Math.random() - .3) * 2), t: 0 }); } };

  // camera: it glides to each shot, breathes a little, and leans when you move the pointer or tilt the phone
  const shot: Shot = { look: [0, 2, 0], pitch: .34, yaw: 0, wide: 13, tall: 7 }, at: Shot = structuredClone(shot), nudge = { x: 0, y: 0 }, soft = { x: 0, y: 0 }; let glide = 2.2, shake = 0, low = 0, sway = 1;
  const aim = (s: Partial<Shot>, speed = 2.2, jump = false) => { Object.assign(shot, s); glide = speed; if (jump) Object.assign(at, structuredClone(shot)); };
  const size = { w: 1, h: 1, low: 0 }; let level = -1;
  const fit = () => { const L = LEVELS[level], dpr = Math.min(devicePixelRatio || 1, L.dots); gl.setPixelRatio(dpr); gl.setSize(size.w, size.h, false); cam.aspect = size.w / size.h; cam.fov = size.w < size.h ? 54 : 44; (dust.material as THREE.ShaderMaterial).uniforms.uDots.value = dpr * size.h / 900; };
  const setLevel = (n: number) => { if (n === level) return; level = n; const L = LEVELS[n]; sun.castShadow = !!L.sunShadow; if (L.sunShadow) { sun.shadow.mapSize.setScalar(L.sunShadow); sun.shadow.map?.dispose(); sun.shadow.map = null; } heroLight.castShadow = !!L.heroShadow; if (L.heroShadow) { heroLight.shadow.mapSize.setScalar(L.heroShadow); heroLight.shadow.map?.dispose(); heroLight.shadow.map = null; } mists.forEach((m, i) => { m.visible = i < L.mist; });
    scene.traverse(o => { const m = (o as THREE.Mesh).material as THREE.MeshLambertMaterial | undefined; if (m?.isMeshLambertMaterial) { m.userData.bump ??= m.bumpMap; m.bumpMap = L.bump ? m.userData.bump : null; m.needsUpdate = true; } }); if (size.w > 1) fit(); };
  /** `under` is how much of the bottom of the screen the buttons cover, from 0 to 1, so the scene is centred in what is left. */
  const resize = (w: number, h: number, under: number) => { Object.assign(size, { w, h, low: under }); fit(); };

  const state = { gate: 0, gateNow: 0, book: 0, dark: 8.2, sun: 1, guest: 0, guestNow: 0, reach: 0, reachNow: 0, take: 0, bend: 0, plate: 0 }, hero = new THREE.Vector3(), tmp = new THREE.Vector3(); let t = 0;
  function update(dt: number) {
    t += dt; shared.uTime.value = t; const S = state, near = (a: number, b: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k));
    S.gateNow = near(S.gateNow, S.gate, 2.6); S.guestNow = near(S.guestNow, S.guest, 3.4); S.reachNow = near(S.reachNow, S.reach, 4); shared.uDark.value = near(shared.uDark.value, S.dark, .9); S.bend = near(S.bend, 0, 5); S.plate = near(S.plate, 0, 2.4);
    doors.forEach((d, i) => { d.rotation.y = (i ? -1 : 1) * S.gateNow * 1.75; }); (spill.material as THREE.ShaderMaterial).uniforms.uOpen.value = S.gateNow * S.sun;
    for (const p of pops) { const k = clamp((S.book - p.at) / .75); p.it.rotation.x = p.from * (1 - back(k)); p.it.visible = k > 0; } const up = clamp(S.book / .8); wallRise.position.y = -9.2 * (1 - ease(up)); 
    disc.rotation.z = t * .02; (halo.material as THREE.ShaderMaterial).uniforms.uSun.value = S.sun * (.94 + .06 * Math.sin(t * .8)) * ease(up); const flick = (i: number) => .86 + .1 * Math.sin(t * 9 + i * 7) * Math.sin(t * 5.3 + i) + .04 * Math.sin(t * 23 + i); lamps.forEach(({ c, l }, i) => { const on = clamp((S.book - 1.9 - i * .2) * 3); l.intensity = 17 * flick(i) * on; c.glow.value = 1.9 * flick(i) * on; }); house.glow.value = 1.1 * clamp((S.book - 2) * 3);
    ravener.update(dt); ravener.updateMatrixWorld(); ravener.gem.getWorldPosition(hero); heroLight.position.set(hero.x + .3 * ravener.face, hero.y + .2, hero.z + .95); heroLight.intensity = 21 * (.95 + .05 * Math.sin(t * 3.1)); 
    // the Guest breathes, and leans in when it asks
    if (guest.visible) { hinge.rotation.x = -Math.PI / 2 * (1 - back(clamp(S.guestNow * 1.03))); arm.rotation.z = -.12 + S.reachNow * .34 + Math.sin(t * 1.3) * .025 + S.take * .1; arm.position.x = .322 - S.reachNow * .05; const p = suit.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = rest[i * 3], y = rest[i * 3 + 1], u = Math.max(0, y - .55); p.setXY(i, x + u * u * (S.bend * .5 - S.reachNow * .1 + Math.sin(t * 1.3) * .012), y + u * Math.sin(t * 1.3) * .012 + Math.max(0, .5 - y) * Math.sin(t * 2.2 + x * 9) * .004); } p.needsUpdate = true; plateLight.intensity = plate.visible ? (5 + 6 * S.plate) * flick(3) : 0; gGlow.value = .9 + S.plate; } else plateLight.intensity = 0;
    for (let i = loose.length; i--;) { const g = loose[i]; g.t += dt * 1000; const k = clamp(g.t / g.ms), e = ease(k); g.m.position.lerpVectors(g.from, g.to(), e); g.m.position.y += Math.sin(Math.PI * k) * g.high; g.m.rotation.set(t * 3, t * 5, 0); g.m.scale.setScalar(.6 + Math.sin(Math.PI * k) * .3); if (k === 1) { scene.remove(g.m); loose.splice(i, 1); g.done(); } }
    for (let i = chips.length; i--;) { const c = chips[i]; c.t += dt; c.v.y -= 6.5 * dt; c.m.position.addScaledVector(c.v, dt); if (c.m.position.y < .02) { c.m.position.y = .02; c.v.multiplyScalar(.2); } c.m.rotation.x += dt * 7; c.m.rotation.y += dt * 9; if (c.t > 1.6) { scene.remove(c.m); chips.splice(i, 1); } }
    const k = 1 - Math.exp(-dt * glide); for (let i = 0; i < 3; i++) at.look[i] += (shot.look[i] - at.look[i]) * k; at.pitch += (shot.pitch - at.pitch) * k; at.yaw += (shot.yaw - at.yaw) * k; at.wide += (shot.wide - at.wide) * k; at.tall += (shot.tall - at.tall) * k; soft.x = near(soft.x, nudge.x, 3); soft.y = near(soft.y, nudge.y, 3); shake = near(shake, 0, 5); low = near(low, size.low, 5);
    const v = Math.tan(cam.fov * Math.PI / 360), free = 1 - low, d = Math.max(at.tall / (2 * v * free), at.wide / (2 * v * cam.aspect)), pitch = at.pitch + (soft.y * .035 + Math.sin(t * .31) * .006) * sway, yaw = at.yaw + (soft.x * .075 + Math.sin(t * .23) * .012) * sway;
    tmp.set(...at.look); cam.position.set(tmp.x + Math.sin(yaw) * Math.cos(pitch) * d, tmp.y + Math.sin(pitch) * d, tmp.z + Math.cos(yaw) * Math.cos(pitch) * d); cam.lookAt(tmp); if (shake > .001) { cam.position.x += Math.sin(t * 71) * shake * .1; cam.position.y += Math.sin(t * 57) * shake * .1; }
    cam.setViewOffset(size.w, size.h, 0, size.h * low / 2, size.w, size.h); (scene.fog as THREE.Fog).near = d + 4; (scene.fog as THREE.Fog).far = d + 34; gl.render(scene, cam);
  }
  const ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  /** Which piece of the stage is under a press. */
  const hit = (x: number, y: number) => { ray.setFromCamera(new THREE.Vector2(x / size.w * 2 - 1, 1 - y / size.h * 2), cam); const q = ray.ray.intersectPlane(floor, tmp); const names: [string, THREE.Object3D][] = [['bakery', bakery], ['table', table], ['gate', doors[0]], ['gate', doors[1]]]; for (const [n, o] of names) if (ray.intersectObject(o, true).length) return n; return q && Math.abs(q.x - GATE) < 2.5 && q.z < -4 ? 'gate' : null; };
  /** Where a spot on the stage is on the screen. */
  const onScreen = (p: THREE.Vector3) => { const q = p.clone().project(cam); return { x: (q.x + 1) / 2 * size.w, y: (1 - q.y) / 2 * size.h }; };
  return { gl, scene, cam, state, ravener, guest, plate, napkin, aim, nudge, update, resize, setLevel, level: () => level, gem, burst, hit, onScreen, jolt: (n: number) => { shake = n * sway; }, still: (on: boolean) => { sway = on ? 0 : 1; }, bend: (n: number) => { state.bend = n; } };
}
export type World = Awaited<ReturnType<typeof makeWorld>>;
