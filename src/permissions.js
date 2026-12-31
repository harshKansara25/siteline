// What a website may use. Answers are kept per site as "host|kind": true or false.
const QUIET = new Set(['fullscreen', 'pointerLock', 'clipboard-sanitized-write', 'keyboardLock']);
const LABEL = { geolocation: 'use your location', camera: 'use your camera', microphone: 'use your microphone', notifications: 'send notifications', 'clipboard-read': 'read your clipboard', 'display-capture': 'record your screen', 'storage-access': 'use its cookies while you are on another site', 'top-level-storage-access': 'use its cookies while you are on another site', openExternal: 'open another app' };
// Asking for "media" means the camera, the microphone or both; each is remembered on its own.
function kinds(perm, types) {
  if (perm !== 'media') return [perm];
  const l = [types?.includes('video') && 'camera', types?.includes('audio') && 'microphone'].filter(Boolean);
  return l.length ? l : ['camera', 'microphone'];
}
// true or false when it is already settled, otherwise the kinds still to ask about. A site's own answer beats the default.
function settle(grants, defaults, host, list) {
  const said = list.map(k => grants[`${host}|${k}`] ?? (defaults?.[k] === 'block' ? false : undefined));
  return said.includes(false) ? false : said.every(v => v === true) ? true : list.filter((_, i) => said[i] === undefined);
}
// Camera and microphone used to share one answer.
function split(grants) {
  const out = {};
  for (const [k, v] of Object.entries(grants)) { const [host, kind] = k.split('|'); for (const x of kinds(kind)) out[`${host}|${x}`] ??= v; }
  return out;
}
module.exports = { QUIET, LABEL, kinds, settle, split };
