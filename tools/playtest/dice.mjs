/** Rolls every number once, with the tumbling animation on, and photographs what the player sees: node tools/playtest/dice.mjs out-folder */
import { open, wait } from './browser.mjs';
const g = await open('laptop', { settings: { effects: 0, music: 0 } });
await g.page.evaluate(async () => { const { rollDie } = await import('/src/ui/dice.ts'); const box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;z-index:9;background:#050505;display:flex;gap:40px;align-items:center;justify-content:center;font-size:30px'; document.body.append(box); await Promise.all([1, 2, 3, 4, 5, 6].map(n => { const d = document.createElement('div'); box.append(d); return rollDie(d, n); })); });
await wait(200); await g.page.screenshot({ path: process.argv[2] + '/dice.jpg', type: 'jpeg', clip: { x: 0, y: 260, width: 1366, height: 250 } }); await g.browser.close();
