// Some things only work in Chrome or Edge: Apple's bookmarks extension, and signing in to a Google account.
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');

function browser() {
  const roots = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean);
  for (const [name, dir, exe, store] of [['Chrome', 'Google/Chrome', 'chrome.exe', 'https://chromewebstore.google.com/detail/icloud-bookmarks/fkepacicchenbjecpbpbclokcabebhah'], ['Edge', 'Microsoft/Edge', 'msedge.exe', 'https://microsoftedge.microsoft.com/addons/detail/lbfbbhdljlmhnpbcdcajkdanonpgbhlh']]) {
    const file = roots.map(r => path.join(r, dir, 'Application', exe)).find(f => fs.existsSync(f));
    if (file) return { name, file, store, data: path.join(process.env.LOCALAPPDATA || '', dir, 'User Data') };
  }
  return null;
}
// Opens an address in the profile used last. The address must already be checked to be http(s).
function openThere(b, url, failed) {
  let p; try { p = JSON.parse(fs.readFileSync(path.join(b.data, 'Local State'), 'utf8')).profile.last_used; } catch {}
  try { spawn(b.file, [...(/^(Default|Profile \d+)$/.test(p) ? ['--profile-directory=' + p] : []), url], { detached: true, stdio: 'ignore' }).on('error', failed).unref(); } catch { failed(); } // a damaged program throws at once
}

// Google refuses sign-in from browsers it doesn't know. Returns the page to open elsewhere, or null if this isn't that refusal.
// before: the addresses visited in the tab until now, oldest first.
function refusedByGoogle(url, before = []) {
  let u; try { u = new URL(url); } catch { return null; }
  if (u.protocol !== 'https:' || u.hostname !== 'accounts.google.com' || !/\/signin\/rejected\b/.test(u.pathname)) return null;
  const other = a => { try { const x = new URL(a); return /^https?:$/.test(x.protocol) && x.hostname !== 'accounts.google.com'; } catch { return false; } };
  const next = u.searchParams.get('continue');
  return other(next) ? next : [...before].reverse().find(other) || 'https://accounts.google.com/';
}
module.exports = { browser, openThere, refusedByGoogle };
