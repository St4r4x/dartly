module.exports = async ({ run, later, text, open, tap, wait, shot, stop, serve }) => {
  // Une étape ratée n'empêche pas les suivantes.
  const step = async (name, action) => {
    try { await action(); console.log(name, '|', await text()); }
    catch (e) { process.exitCode = 1; console.log(name, 'ECHEC', e.message.slice(0, 200), '|', await text().catch(() => '')); }
    shot(name.replace(/ /g, '-'));
  };
  const watch = () => run('()=>{window.__e=[];window.__t=[];addEventListener("error",e=>__e.push(e.message));addEventListener("unhandledrejection",e=>__e.push(String(e.reason)));for(const n of ["touchstart","touchend","touchcancel","click","mousedown","mouseup","blur"])addEventListener(n,e=>__t.push(n+":"+(e.target.innerText||e.target.nodeName||"").slice(0,18)),true)}');
  const seen = async () => console.log('  gestes', JSON.stringify(await run('()=>window.__t.splice(0)')), 'erreurs', JSON.stringify(await run('()=>window.__e')));
  console.log('sw', await later('()=>Promise.race([navigator.serviceWorker.ready.then(r=>r.active.state),new Promise(r=>setTimeout(()=>r("pas prêt"),8000))])'));
  await watch();
  // Au premier lancement, une bulle d'aide de Safari couvre la page. Un appui à côté la ferme.
  await step('bulle', () => tap('Today')); await seen();
  await step('profil', async () => {
    for (let i = 0; i < 3 && !/Throwing hand/.test(await text()); i++) { await tap('Set up my profile'); await seen(); }
    if (!/Throwing hand/.test(await text())) throw new Error('page pas ouverte');
  });
  await step('langue', async () => { await tap('Français'); await tap('C’est bon'); }); await seen();
  await step('lancer', () => tap('Lancer'));
  await step('jouer', () => tap('Jouer'));
  await step('partie', async () => { await tap('301'); await wait(500); await tap('Triple'); await tap('T20'); await tap('Triple'); await tap('T19'); }); await seen();
  await step('rechargement', () => open('/'));
  stop(); await wait(500);
  await step('hors ligne exercice', () => open('/drill/t20-series'));
  await step('hors ligne progres', () => open('/progress'));
  serve();
  await step('sauvegarde', async () => { await open('/settings'); await tap('Sauvegarder mes données'); await wait(2500); });
};
