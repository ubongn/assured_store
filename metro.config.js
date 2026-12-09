const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// Compiles Tailwind classes (from `src/global.css`) into Metro bundles.
module.exports = withNativeWind(config, { input: './src/global.css' });
