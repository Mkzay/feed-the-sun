// close.mjs from to: a photo of each place seen up close
import puppeteer from 'file:///C:/Users/USER/Documents/Github/Shipped%20Projects/Godmarket/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';
import { SCREENS, CHROME } from 'file:///C:/Users/USER/Documents/Github/Shipped%20Projects/Godmarket/tools/playtest/browser.mjs';
const [a, z] = process.argv.slice(2).map(Number), b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), p = await b.newPage(); await p.setViewport({ width: 1000, height: 562 }); p.on('pageerror', e => console.log(String(e)));
await p.goto('http://localhost:5178/prototypes/carved-stage/?level=2'); await p.waitForFunction('globalThis.corner'); await p.waitForFunction('corner.free()'); await new Promise(r => setTimeout(r, 2500));
for (let i = a; i < z; i++) { await p.evaluate(i => { const e = [...document.querySelectorAll('.pin')][i + 1]; corner.pick(e.ariaLabel); corner.press('Look'); }, i); await new Promise(r => setTimeout(r, 1700)); await p.screenshot({ path: `shots/gfx/c${i}.jpg`, type: 'jpeg', quality: 80 }); }
await b.close();
