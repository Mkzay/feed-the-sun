import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-500-italic.css';
import '@fontsource/alegreya-sans/latin-800.css';
import './styles/game.css';
import { Stage } from './stage/stage.ts';
import { root } from './ui/shell.ts';
import { boot } from './ui/menu.ts';
import { onSettings, settings } from './platform/settings.ts';
import { setFocusSound, stepBack } from './platform/input.ts';
import { phoneBack } from './platform/phone.ts';
import { moving } from './platform/move.ts';
import { sound } from './audio/audio.ts';

onSettings(() => { const s = document.documentElement, text = settings.text === 'tv' && innerWidth < 1000 ? 'large' : settings.text; /* TV text has no room on a phone */ s.dataset.text = text; s.style.setProperty('--ui', String({ small: .88, normal: 1, large: 1.18, tv: 1.2 }[text])); s.style.setProperty('--edge', settings.edge + 'vmin'); s.classList.toggle('still', !settings.motion); });
setFocusSound(() => sound('focus')); phoneBack(stepBack);
// at the old address the page packs up the saved games and leaves; everywhere else the game starts
void moving().then(async gone => { if (gone) return; if (import.meta.env.DEV) (await import('./platform/try-ring.ts')).tryRing(); void boot(new Stage(root)); });
