/** Where shared games live, on Cloudflare's free plan. If this is empty, playing together shows as not open yet. */
const LIVE = 'https://godmarket-online.mkzay.workers.dev';
/** A server on this computer or in this house, for testing. */
const NEAR = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;
/** Only while building the game: another port, for a second test server on the same computer. */
const PORT = import.meta.env.DEV && localStorage.getItem('godmarket.port') || '8787';
export const serverUrl = (): string | null => NEAR.test(location.hostname) ? `http://${location.hostname}:${PORT}` : LIVE || null;
/** The game's own address. A friend's phone opens it with the code already filled in. */
export const gameUrl = () => location.origin + location.pathname.replace(/index\.html$/, '');
