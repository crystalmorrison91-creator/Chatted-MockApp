import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.chatted.mockapp',
  appName: 'Chatted',
  webDir: 'dist',
  // Keep the installed app connected to the existing live service.
  // This avoids copying or replacing the website/backend and preserves its current features.
  server: {
    url: 'https://chatted.ai.studio',
    cleartext: false,
    allowNavigation: ['chatted.ai.studio']
  }
};

export default config;
