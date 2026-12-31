// Stand-in for Bitwarden with the same commands, prompts and output, so tests never need a real account.
const fs = require('fs'), path = require('path'); const f = path.join(process.env.BITWARDENCLI_APPDATA_DIR, 'fake.json');
const db = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : { in: false, items: [{ id: 'a', type: 1, name: 'Test site', login: { username: 'robin', password: 'p@ss"</script>\\1', uris: [{ uri: 'http://localhost' }], totp: 'x' } }, { id: 'b', type: 1, name: 'GitHub', login: { username: 'octo', password: 'gh', uris: [{ uri: 'https://github.com/login' }] } }, { id: 'c', type: 2, name: 'note' }] };
const save = () => fs.writeFileSync(f, JSON.stringify(db)), out = s => process.stdout.write(typeof s === 'string' ? s : JSON.stringify(s)), die = m => { process.stderr.write(m); process.exit(1); };
const [cmd, a, b] = process.argv.slice(2), pw = process.env.SITELINE_MP, need = () => (db.session && process.env.BW_SESSION === db.session) || die('Vault is locked.'), fresh = () => { db.session = 'SESSION' + Date.now() + Math.random(); save(); return db.session; };
// What the real one prints for a wrong master password: its own log first, then the message.
const bad = 'Cryptography error, The decryption operation failed', wrong = `ERROR bitwarden_crypto::keys::master_key: error=The decryption operation failed\n\nERROR bitwarden_core::client::internal: error=${bad}\n\nERROR bitwarden_core::key_management::crypto: error=${bad}\n\n${bad}`;
const stdin = () => JSON.parse(Buffer.from(fs.readFileSync(0, 'utf8'), 'base64').toString());
if (process.argv.join(' ').includes('master')) die('SECRET ON COMMAND LINE');
({
  status: () => out({ userEmail: db.in ? 'me@example.com' : null, status: db.in ? 'locked' : 'unauthenticated' }), config: () => {}, sync: () => out('Syncing complete.'), lock: () => { db.session = null; save(); out('Locked'); }, logout: () => { db.in = false; db.session = null; save(); },
  login: () => { if (pw !== 'master') die('Invalid master password. Confirm your email is correct and your account was created on vault.bitwarden.com.'); process.stderr.write('? New device verification required. Enter OTP sent to login email: '); process.stdin.once('data', d => { if (String(d).trim() !== '123456') die('\nInvalid New Device OTP. Try again.'); db.in = true; out(fresh()); process.exit(0); }); },
  unlock: () => pw === 'master' ? out(fresh()) : die(wrong),
  list: () => { need(); out(db.items); }, get: () => { need(); out(a === 'totp' ? '424242' : db.items.find(i => i.id === b)); },
  create: () => { need(); const i = stdin(); i.id = 'n' + db.items.length; db.items.push(i); save(); out(i); }, edit: () => { need(); const i = stdin(); db.items = db.items.map(x => x.id === b ? i : x); save(); out(i); }
})[cmd]();
