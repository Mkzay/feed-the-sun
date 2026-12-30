export interface Settings { music: number; effects: number; text: 'small' | 'normal' | 'large' | 'tv'; edge: number; motion: boolean; vibration: boolean; speed: 'calm' | 'normal' | 'quick'; detail: 'low' | 'medium' | 'high'; /** Ring 1 and the Market as carved 3D boards, or as the flat paintings from before. */ look: 'new' | 'legacy' }
const KEY = 'godmarket.settings';
const tv = /\b(Tizen|Web0S|WebOS|SmartTV|SMART-TV|AFT[A-Z]|BRAVIA|GoogleTV|Android TV|CrKey|HbbTV)\b/i.test(navigator.userAgent);
const base: Settings = { music: .7, effects: .8, text: tv ? 'tv' : 'normal', edge: tv ? 5 : 2, motion: !matchMedia('(prefers-reduced-motion: reduce)').matches, vibration: true, speed: 'normal', detail: 'high', look: 'new' };
export const settings: Settings = { ...base };
try { Object.assign(settings, JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { /* private mode: keep the defaults */ }
const listeners = new Set<() => void>();
export const onSettings = (f: () => void) => { listeners.add(f); f(); };
export function change<K extends keyof Settings>(k: K, v: Settings[K]) { settings[k] = v; try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* not saved */ } listeners.forEach(f => f()); }
export function resetSettings() { for (const k of Object.keys(base) as (keyof Settings)[]) change(k, base[k] as never); }
/** How long a walk takes. Calm is clearly slower, so a hero can be followed across the board. */
export const stroll = (ms: number) => ms * ({ calm: 2.3, normal: 1.4, quick: .55 })[settings.speed];
/** Length of a story beat, adjusted by the speed setting. */
export const beat = (ms: number) => ms * ({ calm: 1.4, normal: 1, quick: .5 })[settings.speed];
