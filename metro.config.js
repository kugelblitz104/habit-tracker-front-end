const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

// Data layer (generated API client, query hooks, KPI maths) is imported from the
// web repo until it is extracted into a shared package.
const shared = path.resolve(__dirname, '../habit-tracker-front-end/src');
const appEntry = path.join(__dirname, 'index.ts');

const config = getDefaultConfig(__dirname);
config.watchFolders = [shared];

config.resolver.resolveRequest = (context, moduleName, platform) => {
    if (moduleName.startsWith('@/')) {
        return context.resolveRequest(context, path.join(shared, moduleName.slice(2)), platform);
    }
    if (moduleName === 'lucide-react') {
        moduleName = 'lucide-react-native';
    }
    // Packages imported by shared files must come from this app's node_modules, not the
    // web repo's, or React and TanStack Query load twice and contexts stop matching.
    const isPackage = !moduleName.startsWith('.') && !path.isAbsolute(moduleName);
    if (isPackage && context.originModulePath.startsWith(shared)) {
        return context.resolveRequest(
            { ...context, originModulePath: appEntry },
            moduleName,
            platform
        );
    }
    return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
