/**
 * Capacitor config — used in Phase 2 to wrap the built web app as native iOS/Android apps.
 *
 * Setup (Phase 2):
 *   npm i @capacitor/core @capacitor/android @capacitor/ios
 *   npm i -D @capacitor/cli
 *   npx cap add android && npx cap add ios
 *   npm run build && npx cap sync
 *   npx cap open android   (then Build in Android Studio)
 *   npx cap open ios       (then Archive in Xcode)
 */
const config = {
  appId: 'app.fallenaverage.detox',
  appName: 'FallenAverage',
  webDir: 'dist',
  backgroundColor: '#FAF9F6',
};

export default config;
