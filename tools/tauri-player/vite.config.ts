import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `tauri dev` loads the page from this port (devUrl in src-tauri/tauri.conf.json).
const DEV_SERVER_PORT = 1420;

export default defineConfig({
  plugins: [react()],
  // Keep Rust compiler errors visible in the terminal.
  clearScreen: false,
  server: {
    port: DEV_SERVER_PORT,
    strictPort: true,
    watch: { ignored: ['**/src-tauri/**'] },
  },
});
