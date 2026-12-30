/** What the game is busy with while it can't hear you: every freeze from opening the page until some seconds after the first screen, and the functions that took the time.
 *  Names are only readable in a build made with `--minify false`.
 *  node tools/playtest/freezes.mjs <screen> <address> [shortest freeze in ms] [times slower] [seconds after the title] */
import puppeteer from 'puppeteer-core'; import { CHROME, SCREENS, wait } from './browser.mjs';
const [screen = 'desktop', url = 'http://localhost:4178/', least = '80', slow = '1', long = '9'] = process.argv.slice(2), [width, height, deviceScaleFactor, touch] = SCREENS[screen];
const b = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), p = await b.newPage(), cdp = await p.createCDPSession();
await p.setViewport({ width, height, deviceScaleFactor, isMobile: touch, hasTouch: touch }); if (+slow > 1) await p.emulateCPUThrottling(+slow);
await p.evaluateOnNewDocument(() => { localStorage.setItem('godmarket.intro.4', '1'); localStorage.setItem('godmarket.tutorial', '1'); });
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start');
await p.goto(url, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('.title .press:not([hidden])', { timeout: 60000 }); const title = await p.evaluate(() => performance.now()); await wait(+long * 1000);
const { profile } = await cdp.send('Profiler.stop'); await b.close();
const node = new Map(profile.nodes.map(n => [n.id, n])), up = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
const say = n => `${n.callFrame.functionName || '(no name)'}@${n.callFrame.url.split('/').pop().slice(0, 14)}:${n.callFrame.lineNumber + 1}`; let t = 0, run = null; const runs = [];
profile.samples.forEach((id, i) => { const d = profile.timeDeltas[i] / 1000; t += d; const n = node.get(id), idle = ['(idle)', '(program)'].includes(n.callFrame.functionName) && !(run && d < 4 && n.callFrame.functionName === '(program)'); if (idle) { if (run) runs.push(run); run = null; return; } run ??= { at: t - d, ms: 0, own: new Map(), all: new Map() }; run.ms += d; run.own.set(say(n), (run.own.get(say(n)) ?? 0) + d); const seen = new Set(); for (let k = id; k; k = up.get(k)) { const s = say(node.get(k)); if (!seen.has(s)) { seen.add(s); run.all.set(s, (run.all.get(s) ?? 0) + d); } } });
const top = (m, n) => [...m].filter(([k]) => !k.startsWith('(root)')).sort((x, y) => y[1] - x[1]).slice(0, n).map(([k, v]) => `${k} ${Math.round(v)}`).join(', ');
console.log(`${screen} x${slow}: title ready at ${Math.round(title)}ms`); for (const r of runs.filter(r => r.ms > +least)) console.log(`\n${Math.round(r.at)} +${Math.round(r.ms)}ms\n  itself: ${top(r.own, 7)}\n  inside: ${top(r.all, 12)}`);
