import type { CapacitorConfig } from '@capacitor/cli'

// Development mode: használd a host gép IP címét live reload-hoz
// Használat:
//   - Android: CAP_SERVER_URL="http://192.168.0.33:8910" npx cap run android
//   - iOS: npx cap run ios (localhost működik)
//
// Production build: yarn rw build web && npx cap sync

const config: CapacitorConfig = {
  appId: 'com.boardu.app',
  appName: 'Boardu',
  webDir: 'web/dist',
  server: {
    androidScheme: 'http',
    iosScheme: 'http',
  },
}

export default config
