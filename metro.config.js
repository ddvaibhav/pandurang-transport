const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Get the platform from environment or detect from CLI args
const platform = process.env.EXPO_PLATFORM ||
    (process.argv.includes('--web') || process.argv.includes('web') ? 'web' : 'ios');

console.log(`🔧 Metro config loading for platform: ${platform}`);
console.log(`   CLI args: ${process.argv.slice(2).join(' ')}`);

// For web builds, completely replace react-native-google-mobile-ads
if (platform === 'web') {
    // Path to our stub module
    const stubPath = path.join(__dirname, 'app/components/AdBannerStub.ts');

    // Store original resolveRequest
    const originalResolveRequest = config.resolver.resolveRequest;

    // Custom resolver that intercepts react-native-google-mobile-ads
    config.resolver.resolveRequest = (context, moduleName, platform) => {
        // Intercept react-native-google-mobile-ads and redirect to stub
        if (moduleName === 'react-native-google-mobile-ads') {
            console.log(`🚫 Intercepting ${moduleName} -> stub`);
            return {
                filePath: stubPath,
                type: 'sourceFile',
            };
        }

        // For any sub-paths of the ads module, also redirect to stub
        if (moduleName.startsWith('react-native-google-mobile-ads/')) {
            console.log(`🚫 Intercepting ${moduleName} -> stub`);
            return {
                filePath: stubPath,
                type: 'sourceFile',
            };
        }

        // Fall back to original resolver
        if (originalResolveRequest) {
            return originalResolveRequest(context, moduleName, platform);
        }

        // Default resolution
        return context.resolveRequest(context, moduleName, platform);
    };

    console.log('✅ Web build: Custom resolver active for react-native-google-mobile-ads');
} else {
    console.log('✅ Native build: react-native-google-mobile-ads included');
}

module.exports = config;
