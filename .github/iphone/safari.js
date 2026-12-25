// Pilote Safari sur un iPhone simulé. Les images sortent en base64 dans le journal.
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const sh = (c, ...a) => execFileSync(c, a, { encoding: 'utf8', maxBuffer: 1e8 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const devices = Object.entries(JSON.parse(sh('xcrun', 'simctl', 'list', '-j', 'devices', 'available')).devices)
  .filter(([k]) => /iOS/.test(k)).sort(([a], [b]) => b.localeCompare(a, undefined, { numeric: true }))
  .flatMap(([k, l]) => l.map((d) => ({ ...d, ios: k.split('.').pop() })));
const phone = devices.find((d) => /^iPhone \d+$/.test(d.name)) ?? devices.find((d) => /iPhone/.test(d.name));
console.log('appareil', phone.name, phone.ios);
const shot = (name) => {
  sh('xcrun', 'simctl', 'io', phone.udid, 'screenshot', '/tmp/s.png');
  sh('sips', '-Z', '1000', '-s', 'format', 'jpeg', '-s', 'formatOptions', '45', '/tmp/s.png', '--out', '/tmp/s.jpg');
  const b = fs.readFileSync('/tmp/s.jpg').toString('base64');
  console.log(`@@IMG ${name}`); for (let i = 0; i < b.length; i += 8000) console.log('@@' + b.slice(i, i + 8000)); console.log('@@END');
};
let server; const serve = () => (server = spawn('node', [__dirname + '/pages.js', process.cwd() + '/site', '8123'], { stdio: 'inherit' }));
(async () => {
  sh('xcrun', 'simctl', 'boot', phone.udid); sh('xcrun', 'simctl', 'bootstatus', phone.udid, '-b');
  sh('xcrun', 'simctl', 'spawn', phone.udid, 'defaults', 'write', 'com.apple.mobilesafari', 'AutomationEnabled', '-bool', 'YES');
  serve();
  const driver = spawn('safaridriver', ['-p', '4444'], { stdio: 'inherit' });
  require('net').setDefaultAutoSelectFamilyAttemptTimeout(5000);
  for (let i = 0; ; i++) {
    try { console.log('pilote', await (await fetch('http://localhost:4444/status')).text()); break; } catch (e) { if (i > 40) throw e; await wait(1500); }
  }
  const api = async (method, path, body) => {
    const r = await fetch('http://localhost:4444' + path, { method, body: body && JSON.stringify(body), headers: { 'content-type': 'application/json' } });
    const { value } = await r.json(); if (value?.error) throw new Error(`${path}: ${value.error} ${value.message}`); return value;
  };
  const create = () => api('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'Safari', platformName: 'iOS', 'safari:useSimulator': true, 'safari:deviceUDID': phone.udid } } });
  const { sessionId } = await create().catch(() => create()).catch(() => create());
  const s = (m, p, b) => api(m, `/session/${sessionId}${p}`, b);
  const run = (fn, ...args) => s('POST', '/execute/sync', { script: `return (${fn})(...arguments)`, args });
  const later = (fn, ...args) => s('POST', '/execute/async', { script: `const d=arguments[arguments.length-1];Promise.resolve((${fn})(...[...arguments].slice(0,-1))).then(d,e=>d('ERR '+e))`, args });
  const text = () => run('()=>document.body.innerText.replace(/\\n+/g," | ").slice(0,300)');
  const open = async (p) => { await s('POST', '/url', { url: 'http://localhost:8123/dartly' + p }); await wait(4500); };
  const tap = async (label) => {
    const el = await s('POST', '/element', { using: 'xpath', value: `(//*[normalize-space(text())="${label}"])[last()]` });
    // `click` pose le doigt sans le relever dans le simulateur : on décrit le geste en entier.
    const [x, y] = await run('(e)=>{e.scrollIntoView({block:"center"});const r=e.getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]}', el);
    await s('POST', '/actions', { actions: [{ type: 'pointer', id: 'doigt', parameters: { pointerType: 'touch' }, actions: [
      { type: 'pointerMove', duration: 0, x, y }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 80 }, { type: 'pointerUp', button: 0 }] }] });
    await wait(900);
  };
  try {
    await open('/'); console.log('1', await text());
    console.log(await run('()=>({ua:navigator.userAgent,secure:isSecureContext,isolated:self.crossOriginIsolated,opfs:!!navigator.storage?.getDirectory,sw:!!navigator.serviceWorker,inner:[innerWidth,innerHeight],tz:document.documentElement.lang,lang:navigator.languages})'));
    shot('accueil');
    require('./steps.js') && (await require('./steps.js')({ s, run, later, text, open, tap, wait, shot, stop: () => server.kill(), serve }));
    console.log(process.exitCode ? 'FIN avec des échecs' : 'FIN');
  } catch (e) { console.log('ECHEC', e.message); console.log(await text().catch(() => '')); shot('echec'); process.exitCode = 1; }
  await s('DELETE', '').catch(() => {}); driver.kill(); server.kill(); process.exit();
})().catch((e) => { console.log('ECHEC', e); shot('echec'); process.exit(1); });
