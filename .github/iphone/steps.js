module.exports = async ({ run, later, text, open, tap, wait, shot, stop, serve }) => {
  console.log('sw', await later('()=>Promise.race([navigator.serviceWorker.ready.then(r=>r.active.state),new Promise(r=>setTimeout(()=>r("pas prêt"),8000))])'));
  await run('()=>{window.__e=[];addEventListener("error",e=>__e.push(e.message));addEventListener("unhandledrejection",e=>__e.push(String(e.reason)))}');
  await tap('Set up my profile').catch(() => tap('Régler mon profil')); console.log('2', await text()); shot('profil');
  await tap('Français'); await tap('C’est bon'); console.log('3', await text());
  await tap('Lancer'); shot('lancer'); await tap('Jouer'); shot('jouer');
  await tap('301'); await wait(500); await tap('Triple'); await tap('T20'); await tap('T20'); console.log('4', await text()); shot('partie');
  console.log('erreurs', await run('()=>window.__e'));
  await open('/'); console.log('5 après rechargement', await text());
  stop(); await wait(500);
  await open('/drill/t20-series'); console.log('6 hors ligne', await text()); shot('hors-ligne');
  await open('/progress'); console.log('7 hors ligne', await text());
  serve();
  await open('/settings'); await tap('Sauvegarder mes données'); await wait(2500); shot('partage');
  console.log('8 sauvegarde', await text().catch((e) => e.message));
};
