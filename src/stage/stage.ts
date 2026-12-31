import { Pace } from './pace.ts';
import { FRAG, VERT } from './shader.ts';
import { settings } from '../platform/settings.ts';
import type { GodId } from '../engine/types.ts';

/** How a place looks and feels. x, y and sizes are fractions of the picture. */
export interface Look { art: string; dark: number; warm: number; silt: number; embers: number; sea: number; bright?: number; sun?: number; /** Wide maps only: how far the sea has crept over the land, from 0 to 1.2. */ tide?: number; /** The rings from above only: how far the light reaches from the middle. 0.293 is Ring 4. */ light?: number; /** Shown as a carved board, if this device can. */ carved?: boolean; /** Carved rings: the outer gate stands open. */ open?: boolean; /** Carved Ring 2/3: the places whose lamp is lit. */ shining?: string[]; /** Carved Ring 3: unlit, unpinned places shimmering before they fade. */ fading?: string[]; /** Found shut roads (pairs of place IDs on this ring) so the 3D board draws bold crossed barriers directly on each cut street. */ shut?: [string, string][]; /** Carved Market: the gods who are in tonight. */ gods?: GodId[] }
export interface Lamp { x: number; y: number; r: number; s: number }
/** `at` is a spot on a carved board, in metres. It counts instead of x and y. */
export interface Cam { x: number; y: number; zoom: number; at?: XZ }
type XZ = [number, number];
/** A hero or an enemy on a carved board: which painting, where on the map, and where their feet are on the screen. */
export interface Person { id: string; p: [number, number]; foot: [number, number]; chosen: boolean; down: boolean; colour: string; /** Only for an enemy. */ foe?: { /** Its own name, because two can look the same. */ key: string; /** Goes up by one each time it hits or takes something. */ acts: number; /** Which way it looks, when somebody stands beside it. */ face?: 1 | -1; /** How much of the boss's queue is still waiting. */ left?: number } }
/** One carved board. Points of the flat map go in, and metres on the board come out. */
export interface World {
  at(x: number, y: number): XZ; look(l: Look, now: boolean): void; trace(p: [number, number][], far: boolean): void; lamps(l: Lamp[]): void; /** Puts the walking figures on the board, and says how tall they are on the screen. */ people(l: Person[]): number; enter(motion: boolean): void;
  /** Calls a god up in front of their temple, or sends them away with null. `paid` has them take a price first. False if there is no figure for them, and `lost` is told if it can't be loaded. */ call(g: GodId | null, paid?: boolean, lost?: () => void): boolean;
  /** The view of the whole board, and the closest one allowed. */ home(): Cam; readonly max: number;
  /** The zoom that shows this many metres across the screen: held upright, or wide. */ across(upright: number, wide: number): number;
  /** Keeps the view over the board. */ keep(p: XZ, zoom: number): XZ;
  size(w: number, h: number, under: number, left: number): void; update(dt: number, c: { x: number; y: number; zoom: number }): void;
  onScreen(p: XZ): { x: number; y: number }; floorAt(x: number, y: number): XZ | null; hit(x: number, y: number): string | null; perMetre(): number; /** How tall a hero is at this zoom, in metres. */ figure(zoom: number): number;
}
export interface Deep { ring: World; market: World; /** Ring 2's board. It is only made when somebody can go there. */ ward: World | null; addWard(): Promise<World>; /** Ring 3's board. Lazy-loaded only once Ring 2's gate is open. */ archive: World | null; addArchive(): Promise<World>; readonly picture: WebGLTexture; size(w: number, h: number): void; level(n: number): void; warm(): Promise<void> }
const ASPECT = 16 / 9;
/**
 * Maps are named `map-…`. `pixels`: how wide the picture is; a wider one can be seen from closer. `frame`: the part that must fit on every screen (left, top, right, bottom).
 * `pool`: a patch of its open water, repeated past the edges. `sky`: nothing but night above it.
 */
interface Chart { pixels: number; frame?: [number, number, number, number]; pool?: [number, number, number, number]; sky?: boolean }
const PLAIN: Chart = { pixels: 2240 }, CHART: Record<string, Chart> = { 'map-0': { pixels: 2800, frame: [.1, .035, .9, .945] }, 'map-0-tall': { pixels: 3285, frame: [.3495, .17, .6505, .865] }, 'map-1': { pixels: 2800, pool: [.012, .8, .13, .15], sky: true } }, isWide = (art: string) => art.startsWith('map-');
/** Where the sun hangs in the pictures that have one, and the middle of the rings seen from above. */
const SUNS: Record<string, [number, number]> = { city: [.737, .28], 'opening-01-bread': [.503, .18] }, RINGS = 'opening-06-rings', RINGS_AT: [number, number] = [.503, .504];
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

export class Stage {
  readonly canvas = document.createElement('canvas');
  private gl: WebGL2RenderingContext | null;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private textures = new Map<string, WebGLTexture>();
  private images = new Map<string, HTMLImageElement>();
  private look: Look = { art: '', dark: 0, warm: 1, silt: 0, embers: 0, sea: 0 };
  private now = { dark: 0, warm: 1, silt: 0, embers: 0, sea: 0, bright: 1, ink: 1, flash: 0, tide: 0, light: 0 };
  private inkGoal = 1; private inkSpeed = 1.6;
  private cam: Cam = { x: .5, y: .5, zoom: 1 }; private goal: Cam = { x: .5, y: .5, zoom: 1 };
  private tween: { from: Cam; to: Cam; start: number; ms: number; done: () => void } | null = null;
  private lamps: Lamp[] = [0, 1, 2, 3].map(() => ({ x: .5, y: .5, r: .2, s: 0 })); private lampGoal: Lamp[] = this.lamps.map(l => ({ ...l }));
  private lean = { x: 0, y: 0 }; private leanGoal = { x: 0, y: 0 }; private shake = 0;
  private last = 0; private pace = new Pace(); private size = { w: 1, h: 1 };
  /** Whoever stands in front of the player, drawn inside the scene. */
  private figure: { name: string; box: () => { x: number; y: number; w: number; h: number }; here: number; goal: number; blow: number; apart: number; falling: boolean; lunge: number } | null = null;
  private held = 0; private sunNow = 1; private flareNow = 0;
  /** Called every frame after the camera moves, so buttons on the map can follow it. */
  onFrame: (() => void) | null = null;
  /** The carved boards are gone: the graphics card let go of them, or they kept failing. `back` says whether they could be made again. */
  onFlat: ((back: Promise<boolean>) => void) | null = null;
  /** The player chose the other look in Settings. */ onLook: (() => void) | null = null;
  /** The graphics card let go of the picture, and did not take it back. */ onLost: (() => void) | null = null;
  private drawn = 0; private faults = 0; private tries = 0;
  /** Gives up the carved boards, so the flat map shows. Tries to make them again, but not for ever. */
  private flatten(why: unknown) { console.warn('The carved board stopped, so the flat map is back', why); this.deep = null; this.loading = this.wardLoading = this.archiveLoading = null; this.level = -1; this.faults = 0; const back = this.tries++ < 2 ? new Promise(r => setTimeout(r, 1500)).then(() => this.carve()) : Promise.resolve(false); this.onFlat?.(back); }
  /** Extra room below the picture, so the map sits above the controls. */
  pad = 0;
  /** On wide maps: the share of the screen covered by controls at the top and bottom, so nothing hides behind them. */
  cover: { top: number; bottom: number; right?: number } = { top: 0, bottom: 0 };
  /** The carved boards, once they are loaded. */
  private deep: Deep | null = null; private loading: Promise<boolean> | null = null; private sheet: WebGLVertexArrayObject | null = null; private program: WebGLProgram | null = null; private ready: Promise<void> = Promise.resolve(); private level = -1; /** From the moment the boards start to load, they may change the surface's settings. */ private lent = false;
  /** Waits until the graphics card has caught up, without holding the page. */
  private async caught(gl: WebGL2RenderingContext) { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!f) return; gl.flush(); for (let n = 0; n < 200 && !gl.isContextLost() && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED; n++) await new Promise(r => setTimeout(r, 25)); gl.deleteSync(f); }
  /** Loads the carved boards. False if this device can't show them, and then the flat maps stay. */
  carve(): Promise<boolean> {
    if (settings.look === 'legacy') return Promise.resolve(false);
    return this.loading ??= (async () => { const gl = this.gl; if (!gl || localStorage.getItem('godmarket.flat')) return false; this.lent = true; try { const { makeDeep } = await import('./carved/deep.ts'); await this.caught(gl); const d = await makeDeep(gl, this.canvas); d.size(this.canvas.width, this.canvas.height); d.level(this.detail()); for (const w of [d.ring, d.market]) w.size(this.size.w, this.size.h, 0, 0); /* everything is made ready in the background first. Drawn cold, the first picture would hold the page for seconds */ await d.warm(); for (const w of [d.ring, d.market]) { await this.caught(gl); w.update(.001, { ...this.metres(w.home(), w) }); } this.deep = d; this.resize(); return true; } catch (e) { console.error('The carved boards did not load', e); return false; } })();
  }
  private wardLoading: Promise<boolean> | null = null;
  /** Loads Ring 2's board as well, in the background. False if it can't be shown, and then that ring stays flat. */
  carveWard(): Promise<boolean> {
    return this.wardLoading ??= (async () => { const ok = await this.carve(), d = this.deep, gl = this.gl; if (!ok || !d || !gl) { this.wardLoading = null; return false; } try { await this.caught(gl); const w = await d.addWard(); w.size(this.size.w, this.size.h, 0, 0); await this.caught(gl); if (this.deep !== d) return false; w.update(.001, { ...this.metres(w.home(), w) }); d.ward = w; return true; } catch (e) { console.warn('Ring 2 stays flat', e); return false; } })();
  }
  private archiveLoading: Promise<boolean> | null = null;
  /** Loads Ring 3's board lazily in the background. False if it can't be shown, and then Ring 3 stays flat. */
  carveArchive(): Promise<boolean> {
    return this.archiveLoading ??= (async () => { const ok = await this.carve(), d = this.deep, gl = this.gl; if (!ok || !d || !gl) { this.archiveLoading = null; return false; } try { await this.caught(gl); const w = await d.addArchive(); w.size(this.size.w, this.size.h, 0, 0); await this.caught(gl); if (this.deep !== d) return false; w.update(.001, { ...this.metres(w.home(), w) }); d.archive = w; return true; } catch (e) { console.warn('Ring 3 stays flat', e); return false; } })();
  }
  private detail() { const phone = matchMedia('(pointer: coarse)').matches, most = settings.detail === 'low' ? 0 : phone || settings.detail !== 'high' ? 2 : 3; return Math.max(0, most - this.pace.less); }
  /** The carved board for a ring, or null where the map is still flat. 0 is the Market. */
  worldOf(ring: number): World | null { const d = this.deep; return d ? [d.market, d.ring, d.ward, d.archive][ring] ?? null : null; }
  /** The carved board on screen now. */
  get world(): World | null { return this.look.carved && this.deep && isWide(this.look.art) ? this.look.art === 'map-1' ? this.deep.ring : this.look.art.startsWith('map-2') ? this.deep.ward : this.look.art.startsWith('map-3') ? this.deep.archive : this.deep.market : null; }
  /** On a carved board the camera moves over the ground, in metres. */
  private metres(c: Cam, w: World) { const [x, y] = c.at ?? w.at(c.x, c.y); return { x, y, zoom: c.zoom }; }
  private place(c: Cam): Cam { const w = this.world; return w ? this.metres(c, w) : c; }

  constructor(parent: HTMLElement) {
    this.canvas.className = 'stage'; this.canvas.setAttribute('aria-hidden', 'true'); parent.prepend(this.canvas);
    this.gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (this.gl) this.setup(this.gl); else document.documentElement.classList.add('no-gl');
    addEventListener('resize', () => this.resize()); this.resize();
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') this.leanTo((e.clientX / innerWidth - .5) * 2, (e.clientY / innerHeight - .5) * 2); });
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => { if (this.gl?.isContextLost()) this.onLost?.(); }, 6000); });
    this.canvas.addEventListener('webglcontextrestored', () => { document.documentElement.classList.remove('no-gl'); this.textures.clear(); if (this.gl) this.setup(this.gl); if (this.deep) this.flatten('the graphics card was reset'); });
    if (import.meta.env.DEV) (globalThis as Record<string, unknown>).stage = this; /* for the test robots */
    requestAnimationFrame(t => this.frame(t));
    /* a covered or hidden window gets no pictures from the browser. The game still has to move on, and be ready when it is seen */
    setInterval(() => { if (performance.now() - this.drawn > 900) this.frame(performance.now(), true); }, 300);
  }
  private setup(gl: WebGL2RenderingContext) {
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    /* the graphics card prepares this in the background. Asking how it went too early would stop the whole page, so nobody asks until it's done */
    const p = gl.createProgram()!, parts = [sh(gl.VERTEX_SHADER, VERT), sh(gl.FRAGMENT_SHADER, FRAG)]; for (const s of parts) gl.attachShader(p, s); gl.linkProgram(p); this.program = null; const far = gl.getExtension('KHR_parallel_shader_compile');
    this.ready = (async () => { while (far && !gl.isContextLost() && !gl.getProgramParameter(p, far.COMPLETION_STATUS_KHR)) await new Promise(r => setTimeout(r, 90)); if (gl.isContextLost()) return; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(parts.map(s => gl.getShaderInfoLog(s)).join(' ') || 'shader'); this.use(gl, p); })(); this.ready.catch(e => console.error('The picture could not be set up', e));
  }
  private use(gl: WebGL2RenderingContext, p: WebGLProgram) {
    gl.useProgram(p); this.program = p; this.sheet = gl.createVertexArray(); gl.bindVertexArray(this.sheet);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const k of ['art', 'res', 'view', 'lean', 't', 'dark', 'warm', 'ink', 'sea', 'silt', 'embers', 'flash', 'bright', 'lamp', 'foe', 'fr', 'fs', 'sun', 'shore', 'wide', 'pool', 'sky', 'glow', 'carved']) this.u[k] = gl.getUniformLocation(p, k);
  }
  /** `unpacked` is the same picture, already opened in the background, so it goes to the graphics card without a hitch. */
  async take(name: string, img: HTMLImageElement, unpacked: ImageBitmap) { this.images.set(name, img); await this.next(); if (this.gl && !this.textures.has(name)) this.texture(name, unpacked); unpacked.close(); }
  /** One picture at a time, with room for a click in between. */
  private queue: Promise<void> = Promise.resolve(); private next() { return this.queue = this.queue.then(() => new Promise<void>(r => setTimeout(r, 0))); }
  addImage(name: string, img: HTMLImageElement) { this.images.set(name, img); }
  /** Forgets pictures that are not needed any more, to free memory. */
  drop(names: string[]) { for (const n of names) { this.images.delete(n); const t = this.textures.get(n); if (t) { this.gl?.deleteTexture(t); this.textures.delete(n); } } }
  /** The screen is taller than it is wide. */
  get upright() { return this.size.h > this.size.w; }
  /** The title picture has a second, tall painting for upright screens. */
  private get art() { return this.look.art === 'title' && this.upright && this.images.has('title-tall') ? 'title-tall' : this.look.art; }
  private texture(name: string, unpacked?: ImageBitmap) {
    const gl = this.gl!, had = this.textures.get(name); if (had) return had; const img = this.images.get(name); if (!img) return null;
    const t = gl.createTexture()!; if (this.lent) { gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); } gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, unpacked ?? img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.textures.set(name, t); return t;
  }
  private texture2(name: string) { const gl = this.gl!; const t = this.texture(name); gl.bindTexture(gl.TEXTURE_2D, this.world ? this.deep!.picture : this.texture(this.art)); return t; }
  private resize() {
    const scale = Math.min(devicePixelRatio || 1, settings.detail === 'high' ? 2 : 1) * (settings.detail === 'low' ? .7 : 1) * this.pace.sharp;
    this.size = { w: innerWidth, h: innerHeight }; this.canvas.width = Math.min(2560, Math.round(innerWidth * scale)); this.canvas.height = Math.round(this.canvas.width * innerHeight / Math.max(1, innerWidth)); this.deep?.size(this.canvas.width, Math.max(1, this.canvas.height)); const n = this.detail(); if (this.deep && n !== this.level) this.deep.level(this.level = n);
  }
  refresh() { this.pace.reset(); this.resize(); }
  get draws() { return !!this.gl; }
  /** Sends every picture to the graphics card before play, so the first visit to a place never stutters. */
  async warm() { await this.ready.catch(() => {}); if (this.gl) for (const name of this.images.keys()) { this.texture(name); await new Promise(r => setTimeout(r, 0)); } }
  /** Someone steps out of the dark. `box` says where they stand on screen, in CSS pixels. */
  show(name: string, box: () => { x: number; y: number; w: number; h: number }, fresh = true) { const f = this.figure; if (f && f.name === name && !f.falling && f.goal) { f.box = box; return; } this.figure = { name, box, here: fresh ? 0 : .8, goal: 1, blow: 0, apart: 0, falling: false, lunge: 0 }; }
  leaveFigure() { if (this.figure) this.figure.goal = 0; }
  /** They hit you, you hit them, or they come apart. Time stops for a blink, so it lands. */
  blow(what: 'strike' | 'slain' | 'hit') { const f = this.figure; if (!f) return; if (what === 'hit') f.blow = 1; else if (what === 'slain') { f.blow = 1; f.falling = true; } else { f.blow = -1; f.lunge = 1; } if (settings.motion) this.held = performance.now() + 95; }
  figureAt() { const b = this.figure?.box(); return b ? { x: b.x + b.w / 2, y: b.y + b.h * .5 } : null; }
  /** Fresh fuel: the sun leaps up. */
  flare(n = 1) { this.flareNow = n; }

  /** The part of the picture on screen. The picture always covers the screen; tall phones see a slice and pan. */
  private viewOf(c: Cam) { const s = this.size.w / this.size.h, base = s > ASPECT ? { w: 1, h: ASPECT / s } : { w: s / ASPECT, h: 1 }; return { w: base.w / c.zoom, h: base.h / c.zoom }; }
  /** The same sideways, for the buttons on the right. */ slide(zoom: number) { return this.world ? 0 : this.viewOf({ x: 0, y: 0, zoom }).w * (this.cover.right ?? 0) / 2; }
  /** How far down to look so that a place sits in the middle of the part the controls leave free. */
  lift(zoom: number) { return this.world ? 0 : this.viewOf({ x: 0, y: 0, zoom }).h * (this.cover.bottom - this.cover.top) / 2; }
  get wide() { return isWide(this.look.art); }
  private get chart() { return CHART[this.look.art] ?? PLAIN; }
  private get pixels() { return this.chart.pixels; }
  /** Zoom that shows the whole map in the space the controls leave free. */
  get whole() { return this.world ? 1 : this.fit(this.look.art).zoom; }
  /** The camera that shows a whole map, whatever shape the screen is. */
  fit(art: string): Cam { const f = (CHART[art] ?? PLAIN).frame, z = (n: number) => ({ x: f ? (f[0] + f[2]) / 2 : .5, y: f ? (f[1] + f[3]) / 2 : .5, zoom: n }); if (!f && !this.narrow) return z(1); const b = this.viewOf({ x: 0, y: 0, zoom: 1 }); return z(Math.min(b.w / (f ? f[2] - f[0] : 1), b.h * (1 - this.cover.top - this.cover.bottom) / (f ? f[3] - f[1] : 1))); }
  get zoom() { return this.cam.zoom; } get aimed(): Cam { return this.world ? { x: .5, y: .5, zoom: this.goal.zoom, at: [this.goal.x, this.goal.y] } : this.goal; }
  /** The closest and farthest a wide map may be seen from. Phones held upright never shrink it to a ribbon. */
  private reach() { return { near: this.pixels / 1180 * Math.max(1, this.narrow ? this.viewOf({ x: 0, y: 0, zoom: 1 }).w * 1.6 : this.whole), far: !this.chart.frame && this.narrow ? this.viewOf({ x: 0, y: 0, zoom: 1 }).w / .6 : this.whole }; }
  private clampWide(c: Cam): Cam {
    const d = this.world; if (d) { const zoom = Math.min(d.max, Math.max(1, c.zoom)), [x, y] = d.keep([c.x, c.y], zoom); return { x, y, zoom }; }
    const r = this.reach(), zoom = Math.min(r.near, Math.max(r.far, c.zoom)), v = this.viewOf({ ...c, zoom }), { top, bottom } = this.cover, [l, t, r1, b] = this.chart.frame ?? [0, 0, 1, 1], lo = t + v.h * (.5 - top), hi = b - v.h * (.5 - bottom), side = v.w / 2;
    return { zoom, x: side * 2 >= r1 - l ? (l + r1) / 2 : Math.min(r1 - side + v.w * (this.cover.right ?? 0), Math.max(l + side - (this.cover.right ? v.w * .3 : 0) /* beside a column of buttons there are boxes on the left too */, c.x)), y: lo >= hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, c.y)) };
  }
  /** Moves the map with the finger or mouse, exactly as far as it moved. */
  drag(dx: number, dy: number) { const d = this.world; if (d) { const [mx, my] = this.middle(), a = d.floorAt(mx, my), b = d.floorAt(mx + dx, my + dy); if (!a || !b) return; this.tween = null; this.cam = this.clampWide({ ...this.cam, x: this.cam.x + a[0] - b[0], y: this.cam.y + a[1] - b[1] }); this.goal = { ...this.cam }; return; } const v = this.viewOf(this.cam); this.tween = null; this.cam = this.clampWide({ ...this.cam, x: this.cam.x - dx / this.size.w * v.w, y: this.cam.y - dy / this.size.h * v.h }); this.goal = { ...this.cam }; }
  /** Lets go of a drag: the map glides on a little. */
  glide(vx: number, vy: number) { if (!settings.motion) return; const d = this.world; if (d) { const m = .22 / d.perMetre(); this.goal = this.clampWide({ ...this.goal, x: this.goal.x - vx * m, y: this.goal.y - vy * m }); return; } const v = this.viewOf(this.cam); this.goal = this.clampWide({ ...this.goal, x: this.goal.x - vx * .22 / this.size.w * v.w, y: this.goal.y - vy * .22 / this.size.h * v.h }); }
  /** Zooms towards a point on the screen, so what is under the mouse stays under it. */
  zoomAt(by: number, sx: number, sy: number, now = false) {
    const d = this.world; if (d) { const c = now ? this.cam : this.goal, zoom = Math.min(d.max, Math.max(1, c.zoom * by)), f = d.floorAt(sx, sy), k = 1 - c.zoom / zoom; this.tween = null; this.goal = this.clampWide({ zoom, x: c.x + (f ? (f[0] - c.x) * k : 0), y: c.y + (f ? (f[1] - c.y) * k : 0) }); if (now) this.cam = { ...this.goal }; return; }
    const from = now ? this.cam : this.goal, r = this.reach(), zoom = Math.min(r.near, Math.max(r.far, from.zoom * by)), a = this.viewOf(from), b = this.viewOf({ ...from, zoom }), px = sx / this.size.w - .5, py = sy / this.size.h - .5;
    this.tween = null; this.goal = this.clampWide({ zoom, x: from.x + px * (a.w - b.w), y: from.y + py * (a.h - b.h) }); if (now) this.cam = { ...this.goal };
  }
  /** Where on the picture a point of the screen is. */
  unproject(sx: number, sy: number) { const v = this.viewOf(this.cam); return { x: this.cam.x + (sx / this.size.w - .5) * v.w, y: this.cam.y + (sy / this.size.h - .5) * v.h }; }
  /** How many screen pixels one pixel of a wide map's own picture covers. */
  get scale() { const d = this.world; return d ? .42 * Math.max(.6, Math.min(1.7, d.perMetre() / 11)) : this.size.w / this.viewOf(this.cam).w / this.pixels; }
  /** How much of a picture's width fits on this screen, seen from the usual distance. */
  get span() { return this.viewOf({ x: 0, y: 0, zoom: 1 }).w; }
  private clampCam(c: Cam): Cam { if (this.wide) return this.clampWide(c); if (this.art === 'title-tall') { const zoom = Math.max(1, this.span / .34) * Math.max(1, c.zoom); return { x: .5, y: Math.max(.2, Math.min(c.y, .17 + .5 / zoom)), zoom }; } /* black above and below, so it can move freely, but the wave is never cut off */ const v = this.viewOf(c); const f = (x: number, half: number, extra = 0) => Math.min(Math.max(.5, 1 - half) + extra, Math.max(Math.min(.5, half), x)); return { zoom: c.zoom, x: f(c.x, v.w / 2), y: f(c.y, v.h / 2, this.pad) }; }
  /** Where a point of the picture is on screen, in CSS pixels. */
  /** The middle of the part of the screen the controls leave free. */
  private middle(): XZ { return [this.size.w * (1 - (this.cover.right ?? 0)) / 2, this.size.h * (1 + this.cover.top - this.cover.bottom) / 2]; }
  /** The place or temple under a point of the screen, on a carved board. */
  hit(x: number, y: number) { return this.world?.hit(x, y) ?? null; }
  project(x: number, y: number) {
    const d = this.world; if (d) return { ...d.onScreen(d.at(x, y)), scale: 1 };
    const v = this.viewOf(this.cam); const l = settings.motion && !this.wide ? this.lean : { x: 0, y: 0 }; const f = (y - .45) * .045;
    return { x: ((x - l.x * f - this.cam.x) / v.w + .5) * this.size.w, y: ((y - l.y * f - this.cam.y) / v.h + .5) * this.size.h, scale: 1 / v.w * this.size.w / 1600 };
  }
  get narrow() { return this.viewOf({ x: .5, y: .5, zoom: 1 }).w < .8; }
  leanTo(x: number, y: number) { this.leanGoal = { x, y }; }
  /** Drag to look around, in CSS pixels. */
  pan(dx: number, dy: number) { const v = this.viewOf(this.cam); this.goal = this.clampCam({ ...this.goal, x: this.goal.x - dx / this.size.w * v.w, y: this.goal.y - dy / this.size.h * v.h }); }
  /** A hard cut to another picture from the same viewpoint. */
  swap(art: string) { this.look = { ...this.look, art }; }
  look_(l: Partial<Look>) { Object.assign(this.look, l); }
  aim(c: Partial<Cam>) { const at = c.at || (c.x !== undefined && c.y !== undefined) ? this.place(c as Cam) : c; this.goal = this.clampCam({ ...this.goal, ...at, zoom: c.zoom ?? this.goal.zoom }); }
  jump(c: Cam) { this.tween = null; this.cam = this.clampCam(this.place(c)); this.goal = { ...this.cam }; }
  /** The heroes' figures on a carved board. The answer is their height on the screen. */ setPeople(l: Person[]) { return this.world?.people(l) ?? 0; }
  setLamps(l: Lamp[], snap = false) { this.lampGoal = [0, 1, 2, 3].map(i => l[i] ?? { ...this.lampGoal[i], s: 0 }); if (snap) this.lamps = this.lampGoal.map(x => ({ ...x })); }
  shakeBy(n: number) { if (settings.motion) this.shake = Math.max(this.shake, n); }
  flash() { this.now.flash = 1; }
  /** Cancels a flight, so the player is never fighting the camera. */
  settle() { this.tween?.done(); this.tween = null; }
  fly(to: Cam, ms: number) { return new Promise<void>(done => { if (!settings.motion) ms = 1; this.tween = { from: { ...this.cam }, to: this.clampCam(this.place(to)), start: performance.now(), ms, done }; this.goal = { ...this.tween.to }; }); }
  private rush = false; private cutShort: (() => void) | null = null;
  private wipe(goal: number, ms: number) { if (goal) ms *= .84; /* the last part is already solid black */ if (this.rush) ms = Math.min(ms, 200); this.inkGoal = goal; this.inkSpeed = (goal ? .84 : 1) * 1000 / ms; return new Promise<void>(r => { const id = setTimeout(() => { this.cutShort = null; r(); }, ms); this.cutShort = () => { clearTimeout(id); this.cutShort = null; this.now.ink = goal; r(); }; }); }
  /** The player pressed on: finish the journey now. */
  hurry() { this.rush = true; if (this.tween) this.tween.start = Math.min(this.tween.start, performance.now() - this.tween.ms * .8); this.cutShort?.(); }

  /** Moves to another place. "down" dives into the stairs, "up" climbs out, "cut" is a plain ink wipe. */
  async travel(l: Look, how: 'down' | 'up' | 'cut', opts: { from?: Cam; to?: Cam; lamps?: Lamp[]; cam?: Cam; /** Runs while the screen is black. */ mid?: () => void } = {}) {
    const slow = (settings.motion ? 1 : .45) * (settings.speed === 'quick' ? .6 : 1); this.rush = false;
    if (this.look.art && this.now.ink < .9) {
      if (how !== 'cut' && opts.from) void this.fly(opts.from, 900 * slow);
      await this.wipe(1, (how === 'cut' ? 480 : 850) * slow);
    }
    this.now.ink = .84; this.sunNow = l.sun ?? 1; this.look = { ...l }; Object.assign(this.now, { dark: l.dark, warm: l.warm, silt: l.silt, embers: l.embers, sea: l.sea, bright: l.bright ?? 1, tide: l.tide ?? 0, light: l.light ?? 0 }); const d = this.world; if (d) { d.look(this.look, true); d.enter(settings.motion); }
    opts.mid?.();
    if (opts.lamps) this.setLamps(opts.lamps, true);
    const cam = opts.cam ?? { x: .5, y: .5, zoom: 1.03 };
    if (how !== 'cut' && opts.to) { this.jump(opts.to); void this.fly(cam, 1300 * slow); } else { this.jump({ ...cam, zoom: cam.zoom * 1.06 }); void this.fly(cam, 1400 * slow); }
    await this.wipe(0, 750 * slow);
  }
  /** If the device can't keep up, the extras go first. The map stays sharp, and everything comes back when it can. */
  private keepUp(dt: number) { if (document.hidden || dt >= .1) return; if (this.pace.frame(dt)) this.resize(); }
  /** The surface is lent to the carved boards, so everything they may have changed is put back before the picture is drawn. */
  private takeBack(gl: WebGL2RenderingContext) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(this.program); gl.bindVertexArray(this.sheet); for (const x of [gl.DEPTH_TEST, gl.CULL_FACE, gl.BLEND, gl.SCISSOR_TEST, gl.STENCIL_TEST, gl.SAMPLE_ALPHA_TO_COVERAGE, gl.POLYGON_OFFSET_FILL]) gl.disable(x); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.activeTexture(gl.TEXTURE0); }
  /** While the opening film covers the whole screen, nothing is drawn behind it. */ rest = false;
  private frame(ms: number, late = false) {
    if (!late) requestAnimationFrame(t => this.frame(t)); this.drawn = performance.now();
    if (this.rest || performance.now() < this.held) return; const dt = Math.max(0, Math.min(late ? 1 : .05, (ms - this.last) / 1000 || 0)); this.last = ms; if (!late) this.keepUp(dt); const k = (r: number) => 1 - Math.exp(-dt * r);
    if (this.tween) { const w = this.tween, p = Math.min(1, (performance.now() - w.start) / w.ms), q = ease(p); this.cam = { x: mix(w.from.x, w.to.x, q), y: mix(w.from.y, w.to.y, q), zoom: Math.exp(mix(Math.log(w.from.zoom), Math.log(w.to.zoom), q)) }; if (p >= 1) { this.tween = null; w.done(); } }
    else { const g = this.clampCam(this.goal); this.cam.x = mix(this.cam.x, g.x, k(4)); this.cam.y = mix(this.cam.y, g.y, k(4)); this.cam.zoom = mix(this.cam.zoom, g.zoom, k(4)); }
    this.lean.x = mix(this.lean.x, this.leanGoal.x, k(2.5)); this.lean.y = mix(this.lean.y, this.leanGoal.y, k(2.5));
    for (const p of ['dark', 'warm', 'silt', 'embers'] as const) this.now[p] = mix(this.now[p], this.look[p], k(2.2));
    this.now.bright = mix(this.now.bright, this.look.bright ?? 1, k(1.6)); this.now.sea = mix(this.now.sea, this.look.sea, k(1.1)); this.now.tide = mix(this.now.tide, this.look.tide ?? 0, k(.9)); this.now.light = mix(this.now.light, this.look.light ?? 0, k(1.5)); this.now.flash = Math.max(0, this.now.flash - dt * 2.4); this.shake = Math.max(0, this.shake - dt * 1.6);
    const d = this.inkGoal - this.now.ink; this.now.ink += Math.sign(d) * Math.min(Math.abs(d), dt * this.inkSpeed);
    this.lamps.forEach((l, i) => { const g = this.lampGoal[i]; l.x = mix(l.x, g.x, k(3.2)); l.y = mix(l.y, g.y, k(3.2)); l.r = mix(l.r, g.r, k(3)); l.s = mix(l.s, g.s, k(3)); });
    this.sunNow = mix(this.sunNow, this.look.sun ?? 1, k(2.4)); this.flareNow = Math.max(0, this.flareNow - dt * 1.15);
    const who = this.figure; if (who) { who.here = who.goal ? Math.min(1, who.here + dt * 1.25) : Math.max(0, who.here - dt * 3.4); who.blow = Math.sign(who.blow) * Math.max(0, Math.abs(who.blow) - dt * 1.9); who.lunge = Math.max(0, who.lunge - dt * 2.6); if (who.falling) who.apart = Math.min(1, who.apart + dt * .95); if (!who.goal && !who.here) this.figure = null; }
    let board = this.gl?.isContextLost() ? null : this.world; if (board) try { board.size(this.size.w, this.size.h, this.cover.bottom - this.cover.top, -(this.cover.right ?? 0)); board.look(this.look, false); board.lamps(this.lamps); board.update(Math.min(dt, .1), this.cam); this.faults = 0; } catch (e) { board = null; if (++this.faults > 4) this.flatten(e); }
    this.onFrame?.();
    const gl = this.gl; if (!gl || !this.program || !this.look.art) return; if (this.lent) this.takeBack(gl); const t = board ? this.deep!.picture : this.texture(this.art); if (!t) return;
    const v = this.viewOf(this.cam), sh = this.shake * this.shake * .012, time = settings.motion ? ms / 1000 : ms / 5000, lean = settings.motion && !this.wide ? this.lean : { x: 0, y: 0 };
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.uniform2f(this.u.res, this.canvas.width, this.canvas.height); gl.uniform4f(this.u.view, this.cam.x + Math.sin(ms * .071) * sh, this.cam.y + Math.cos(ms * .093) * sh, v.w, v.h); gl.uniform2f(this.u.lean, lean.x, lean.y); gl.uniform1f(this.u.t, time % 4000); gl.uniform2f(this.u.carved, board ? 1 + Math.max(-.2, .46 - this.now.dark) * .3 : 0, sh);
    for (const p of ['dark', 'warm', 'ink', 'sea', 'silt', 'embers', 'flash', 'bright'] as const) gl.uniform1f(this.u[p], this.now[p]);
    const shore = this.wide && !board ? this.texture(this.look.art + '-sea') : null; if (shore) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, shore); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); } gl.uniform1i(this.u.shore, shore ? 2 : 0); gl.uniform2f(this.u.wide, shore ? this.pixels / 1681 : 0, this.now.tide); gl.uniform4f(this.u.pool, ...(this.chart.pool ?? [.01, .01, .14, .076])); gl.uniform1f(this.u.sky, this.chart.sky ? 1 : 0);
    const at = SUNS[this.look.art]; gl.uniform4f(this.u.sun, at?.[0] ?? .5, at?.[1] ?? .5, this.look.art === 'city' ? this.sunNow : 9, at ? this.flareNow : 0); gl.uniform3f(this.u.glow, ...RINGS_AT, this.look.art === RINGS ? Math.max(.01, this.now.light) : 0);
    const f = this.figure, skin = f && this.texture2(f.name); if (f && skin) { const b = f.box(), W = this.size.w, H = this.size.h; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, skin); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(this.u.foe, 1); gl.uniform4f(this.u.fr, b.x / W, b.y / H, b.w / W, b.h / H); gl.uniform4f(this.u.fs, Math.max(.001, f.here * f.here * (3 - 2 * f.here)), f.blow, f.apart, f.lunge * f.lunge); } else { gl.uniform1i(this.u.foe, 0); gl.uniform4f(this.u.fs, 0, 0, 0, 0); }
    gl.uniform4fv(this.u.lamp, new Float32Array(this.lamps.flatMap(l => [l.x, l.y, l.r, l.s]))); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
