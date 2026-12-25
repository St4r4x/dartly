/** Complète `app.json`. Le site est servi sous une adresse comme /dartly, l'app Android non. */
module.exports = ({ config }) => {
  const baseUrl = process.env.WEB_BASE;
  return baseUrl ? { ...config, experiments: { ...config.experiments, baseUrl } } : config;
};
