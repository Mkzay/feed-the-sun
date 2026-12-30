/** Everything on the stage is cut paper or carved stone. This file makes the pieces and the ink they are printed with. */
import * as THREE from 'three';
export interface At { [name: string]: [number, number] }
export interface Part { x: number; y: number; w: number; h: number; at: At }
export interface Atlas { w: number; h: number; parts: Record<string, Part> }

/** Shared by every material: the time, how far the dark has come in, and how strongly amber parts glow. */
export const shared = { uTime: { value: 0 }, uDark: { value: 9 }, uDarkX: { value: 40 }, /** On the whole board the dark is a circle that closes in: its middle, and 1 to switch it on. */ uRing: { value: new THREE.Vector3(0, 0, 0) }, /** 1 where the light comes from the sun over the city, and falls away with the distance from it. Below 1 it falls away more slowly, for a larger board. */ uFall: { value: 0 }, /** Ward/Reading lamps: two vec4 triplets hold up to 8 lamps (Ring 2 has 5, Ring 3 has 7), unrolled with no loop so shader compile stays fast. */ uLitX: { value: new THREE.Vector4() }, uLitZ: { value: new THREE.Vector4() }, uLitR: { value: new THREE.Vector4(-9999, -9999, -9999, -9999) }, uLit2X: { value: new THREE.Vector4() }, uLit2Z: { value: new THREE.Vector4() }, uLit2R: { value: new THREE.Vector4(-9999, -9999, -9999, -9999) } };
const NOISE = `
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+3.)*.15; }`;
export const noiseCode = NOISE;
/** Adds two things to a normal material: amber paint that gives light, and the sea of darkness that swallows whatever it reaches. */
export function ink<M extends THREE.Material>(m: M, glow = { value: 0 }, own = 0): M {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared, { uGlow: glow, uOwn: { value: own } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 inkAt = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\ninkAt = instanceMatrix * inkAt;\n#endif\nvAt = (modelMatrix * inkAt).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt; uniform float uTime, uDark, uDarkX, uGlow, uOwn, uFall; uniform vec3 uRing; uniform vec4 uLitX, uLitZ, uLitR, uLit2X, uLit2Z, uLit2R;${NOISE}`)
      .replace('#include <opaque_fragment>', `float amber = smoothstep(.16,.42,diffuseColor.r-diffuseColor.b)*smoothstep(.5,.85,diffuseColor.r)*smoothstep(.2,.45,diffuseColor.g);
        // strong light is held back, so the carved lines never burn out
        { vec3 lit = outgoingLight/max(diffuseColor.rgb,vec3(.02)); float top = max(lit.r,max(lit.g,lit.b)); if(top>.8) outgoingLight *= (.8+(top-.8)/(1.+(top-.8)*1.1))/top; }
        // figures keep a little light of their own, so their paint never sinks into brown
        outgoingLight = mix(outgoingLight, diffuseColor.rgb*.86, uOwn);
        if (uFall > 0.) { float f = length((vAt.xz-vec2(0.,-4.))*vec2(.92,1.1))*uFall, close = exp(-f*f/2300.), edge = smoothstep(52.,122.,f); outgoingLight *= mix(vec3(1.), mix(vec3(1.02,1.10,1.08), vec3(1.58,1.27,.92), close)*(1.-.5*edge)*(1.-.86*(1.-smoothstep(-108.,-60.,vAt.z*uFall))), 1.); }
        outgoingLight += diffuseColor.rgb*amber*uGlow;
        #include <opaque_fragment>
        float reach = vAt.z + (fbm(vAt.xz*.55+vec2(uTime*.10,-uTime*.16))-.5)*3.4 - vAt.y*.62;
        reach = max(reach, abs(vAt.x+1.)*1. - uDarkX + uDark + (fbm(vAt.zy*.5+uTime*.1)-.5)*3.);
        if (uRing.z > .5) { vec2 d = vAt.xz-uRing.xy; float a = atan(d.x,d.y); float claw = smoothstep(.5,1.,noise(vec2(a*34.,uTime*.12))) + .5*smoothstep(.55,1.,noise(vec2(a*90.,3.+uTime*.2))); float drift = fbm(vAt.xz*.13+vec2(uTime*.05,-uTime*.04))-.5; reach = length(d) + drift*8. + claw*6. - vAt.y*.35; vec4 lx = vAt.x-uLitX, lz = vAt.z-uLitZ, keep = sqrt(lx*lx+lz*lz)-uLitR; vec4 lx2 = vAt.x-uLit2X, lz2 = vAt.z-uLit2Z, keep2 = sqrt(lx2*lx2+lz2*lz2)-uLit2R; float litMin = min(min(min(keep.x,keep.y),min(keep.z,keep.w)), min(min(keep2.x,keep2.y),min(keep2.z,keep2.w))); reach = min(reach, uDark + litMin + drift*3. + claw*.6 - vAt.y*.2); }
        float deep = smoothstep(uDark-.9,uDark+.9,reach), rim = smoothstep(.0,.35,deep)*(1.-smoothstep(.35,.95,deep));
        float grain = step(.55,noise(vec2(reach*7.,vAt.x*1.7+vAt.y*3.)));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.0008,.002,.002), deep) + rim*grain*vec3(.018,.05,.045);`);
  };
  return m;
}
/** A flat cut-out standing on the ground. Its foot is at the bottom middle. */
export function card(tex: THREE.Texture, width: number, o: { glow?: number; bump?: number; thick?: boolean; tint?: number; foot?: number; shadow?: boolean } = {}) {
  const img = tex.image as { width: number; height: number }, height = width * img.height / img.width, g = new THREE.PlaneGeometry(width, height); g.translate(0, height / 2 - (o.foot ?? 0), 0);
  const cut = { map: tex, alphaTest: .5, alphaToCoverage: true, side: THREE.DoubleSide } as const, glow = { value: o.glow ?? 0 };
  const front = new THREE.Mesh(g, ink(new THREE.MeshLambertMaterial({ ...cut, color: o.tint ?? 0xffffff, bumpMap: o.bump === 0 ? null : tex, bumpScale: o.bump ?? 1.4 }), glow)); front.castShadow = o.shadow !== false; front.receiveShadow = true;
  const all = new THREE.Group(); all.add(front);
  // the edge of the paper: two darker copies just behind, so it has thickness when the camera moves
  if (o.thick !== false) for (const [i, c] of [[1, 0x3a3226], [2, 0x15110c]]) { const b = new THREE.Mesh(g, ink(new THREE.MeshLambertMaterial({ ...cut, color: c }))); b.position.z = -.045 * i; b.receiveShadow = true; all.add(b); }
  return Object.assign(all, { front, glow, height, width });
}
/** One piece of a puppet, cut from the sheet that holds them all. It turns around its pin. */
export function limb(p: Part, a: Atlas, mat: THREE.Material, scale: number, pin: [number, number] = p.at.pin, cells: [number, number] = [1, 1]) {
  const w = p.w * scale, h = p.h * scale, g = new THREE.PlaneGeometry(w, h, ...cells); g.translate(w / 2 - pin[0] * scale, pin[1] * scale - h / 2, 0);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.x + uv.getX(i) * p.w) / a.w, 1 - (p.y + (1 - uv.getY(i)) * p.h) / a.h);
  const m = new THREE.Mesh(g, mat); m.castShadow = true; return m;
}
/** Stone needs its picture laid by real size, not stretched over each shape. */
export function layStone(g: THREE.BufferGeometry, w = 4.6, h = 2.9) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); uv.setXY(i, (nx > .7 ? p.getZ(i) : p.getX(i)) / w, (ny > .7 ? p.getZ(i) : p.getY(i)) / h); }
  return g;
}
