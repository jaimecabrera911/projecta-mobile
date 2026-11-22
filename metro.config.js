const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

config.resolver.resolveRequest = (context, realModuleName, platform, moduleName) => {
  if (platform === 'web') {
    if (realModuleName === 'react-native-webview') {
      return {
        filePath: require.resolve('@10play/react-native-web-webview'),
        type: 'sourceFile',
      };
    }
    if (realModuleName === 'react-native/Libraries/Utilities/codegenNativeComponent') {
      return {
        filePath: require.resolve('@10play/react-native-web-webview/shim'),
        type: 'sourceFile',
      };
    }
  }
  return context.resolveRequest(context, realModuleName, platform, moduleName);
};

module.exports = config;
