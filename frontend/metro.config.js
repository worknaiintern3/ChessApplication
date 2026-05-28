const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);

config.server = {
  ...config.server,
  // Force the dev server to use the LAN IP instead of localhost
  rewriteRequestUrl: (origUrl) => {
    if (origUrl.startsWith('/')) {
      return origUrl;
    }
    return origUrl.replace(/^https?:\/\/localhost/, 'http://192.168.1.11');
  },
};

module.exports = config;
