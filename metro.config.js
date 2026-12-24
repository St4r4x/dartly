const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Aperçu web seulement : expo-sqlite y charge un module WebAssembly et demande SharedArrayBuffer.
if (!config.resolver.assetExts.includes('wasm')) config.resolver.assetExts.push('wasm');

const { enhanceMiddleware } = config.server;
config.server.enhanceMiddleware = (middleware, server) => {
  const next = enhanceMiddleware ? enhanceMiddleware(middleware, server) : middleware;
  return (req, res, done) => {
    res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    return next(req, res, done);
  };
};

module.exports = config;
