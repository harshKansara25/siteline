// Windows Hello: a face, fingerprint or PIN in place of typing the master password.
// Windows keeps a private key that signs only after the person has been checked. The signature of a stored random number
// makes the key that seals a secret, so the sealed file can't be opened without that check, not even by another program.
const { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs'), path = require('path');

const SCRIPT = `
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Security.Credentials.KeyCredentialManager, Windows.Security.Credentials, ContentType = WindowsRuntime]
$null = [Windows.Security.Credentials.KeyCredentialRetrievalResult, Windows.Security.Credentials, ContentType = WindowsRuntime]
$null = [Windows.Security.Credentials.KeyCredentialOperationResult, Windows.Security.Credentials, ContentType = WindowsRuntime]
$all = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 }
$typed = ($all | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' })[0]
$plain = ($all | Where-Object { $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction' })[0]
$front = $env:SL_OP -eq 'new' -or $env:SL_OP -eq 'sign'
if ($front) { Add-Type -Namespace Siteline -Name Win -MemberDefinition '[DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindow(string c, string t); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);' }
function Get-Answer($op, $type) {
  $t = $typed.MakeGenericMethod($type).Invoke($null, @($op)); $seen = 0
  while (-not $t.IsCompleted) {
    if ($front -and $seen -lt 5) { $h = [Siteline.Win]::FindWindow('Credential Dialog Xaml Host', $null); if ($h -ne [IntPtr]::Zero) { $null = [Siteline.Win]::SetForegroundWindow($h); $seen++ } }
    Start-Sleep -Milliseconds 120
  }
  $t.GetAwaiter().GetResult()
}
$m = [Windows.Security.Credentials.KeyCredentialManager]; $found = [Windows.Security.Credentials.KeyCredentialRetrievalResult]
if ($env:SL_OP -eq 'check') { if (Get-Answer ($m::IsSupportedAsync()) ([bool])) { 'ok:' } else { 'no:NotSupported' }; exit }
if ($env:SL_OP -eq 'drop') { try { $null = $plain.Invoke($null, @($m::DeleteAsync($env:SL_NAME))).Wait(5000) } catch {}; 'ok:'; exit }
if ($env:SL_OP -eq 'new') { $r = Get-Answer ($m::RequestCreateAsync($env:SL_NAME, [Windows.Security.Credentials.KeyCredentialCreationOption]::ReplaceExisting)) $found }
else { $r = Get-Answer ($m::OpenAsync($env:SL_NAME)) $found }
if ($r.Status -ne 'Success') { 'no:' + $r.Status; exit }
$data = [System.Runtime.InteropServices.WindowsRuntime.WindowsRuntimeBufferExtensions]::AsBuffer([Convert]::FromBase64String($env:SL_DATA))
$s = Get-Answer ($r.Credential.RequestSignAsync($data)) ([Windows.Security.Credentials.KeyCredentialOperationResult])
if ($s.Status -ne 'Success') { 'no:' + $s.Status; exit }
'ok:' + [Convert]::ToBase64String([System.Runtime.InteropServices.WindowsRuntime.WindowsRuntimeBufferExtensions]::ToArray($s.Result))
`;
const WHY = { UserCanceled: 'Windows Hello was cancelled.', UserPrefersPassword: 'Windows Hello was cancelled.', SecurityDeviceLocked: 'Windows Hello is locked after too many tries. Restart the PC, or use your master password.', NotFound: 'Windows Hello needs setting up again. Use your master password once.' };
const fail = why => Object.assign(new Error(WHY[why] || 'Windows Hello didn\u2019t answer. Use your master password.'), { why });

class Hello {
  // stub: for tests, a file holding ok, cancel or none
  constructor({ name, stub }) { this.name = name; this.stub = stub; this.can = false; }
  ask(op, data = '') {
    if (this.stub) { const a = fs.readFileSync(this.stub, 'utf8').trim(); return a === 'none' ? Promise.reject(fail('NotSupported')) : a === 'cancel' && op !== 'check' ? Promise.reject(fail('UserCanceled')) : Promise.resolve(crypto.createHash('sha256').update('stub' + data).digest()); }
    if (process.platform !== 'win32') return Promise.reject(fail('NotSupported'));
    return new Promise((res, rej) => {
      const exe = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
      const p = spawn(exe, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', SCRIPT], { env: { ...process.env, SL_OP: op, SL_NAME: this.name, SL_DATA: data }, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
      let out = ''; const late = setTimeout(() => p.kill(), 120000); p.stdout.on('data', d => { out += d; });
      p.on('error', () => { clearTimeout(late); rej(fail()); });
      p.on('close', () => { clearTimeout(late); const [, ok, rest] = /^(ok|no):(\S*)\s*$/m.exec(out) || []; if (ok === 'ok') res(Buffer.from(rest, 'base64')); else rej(fail(rest)); });
    });
  }
  async check() { try { await this.ask('check'); this.can = true; } catch { this.can = false; } return this.can; }
  key(signature, salt) { if (signature.length < 32) throw fail(); return Buffer.from(crypto.hkdfSync('sha256', signature, salt, 'siteline bitwarden', 32)); }
  // Makes a new Windows Hello key and returns what may be written to disk.
  async seal(secret) {
    const salt = crypto.randomBytes(32), iv = crypto.randomBytes(12), k = this.key(await this.ask('new', salt.toString('base64')), salt), c = crypto.createCipheriv('aes-256-gcm', k, iv);
    const data = Buffer.concat([c.update(secret, 'utf8'), c.final()]); return { v: 1, salt: salt.toString('base64'), iv: iv.toString('base64'), data: data.toString('base64'), tag: c.getAuthTag().toString('base64') };
  }
  async open(sealed) {
    const b = k => Buffer.from(sealed[k], 'base64'), k = this.key(await this.ask('sign', sealed.salt), b('salt'));
    try { const d = crypto.createDecipheriv('aes-256-gcm', k, b('iv'), { authTagLength: 16 }); d.setAuthTag(b('tag')); return Buffer.concat([d.update(b('data')), d.final()]).toString('utf8'); } catch { throw fail('NotFound'); }
  }
  drop() { return this.ask('drop').catch(() => {}); }
}
module.exports = { Hello };
