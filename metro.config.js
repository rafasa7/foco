// Configuração do Metro (o empacotador do app).
// Só serve para a versão web (usada para conferir o visual no computador):
// o banco SQLite no navegador precisa do arquivo .wasm e de dois cabeçalhos.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('wasm');

config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  middleware(req, res, next);
};

module.exports = config;
