import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Identifiant unique de chaque build. Le JS le garde en mémoire et le compare
// à /version.json pour proposer « Nouvelle version disponible » (hooks/useAppUpdate).
const BUILD_ID = Date.now().toString(36);

function versionFile(): Plugin {
  return {
    name: 'daloa-version-file',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ build: BUILD_ID }),
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), versionFile()],
  define: {
    __APP_BUILD_ID__: JSON.stringify(BUILD_ID),
  },
  server: {
    port: 5174,
  },
  build: {
    chunkSizeWarningLimit: 600,
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-core': ['react', 'react-dom', 'react-router-dom'],
          'vendor-supabase': ['@supabase/supabase-js'],
          'vendor-icons': ['lucide-react'],
          'vendor-motion': ['framer-motion'],
        },
      },
    },
  },
});
