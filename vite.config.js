import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      {
        name: 'copy-static-site-files',
        apply: 'build',
        closeBundle(error) {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          if (!fs.existsSync(distDir)) return;

          ['app.js', 'firebase-client.js', 'firebase-applet-config.json', 'games.json', '.nojekyll'].forEach(
            (file) => {
              const srcPath = path.resolve(__dirname, file);
              if (fs.existsSync(srcPath)) {
                fs.copyFileSync(srcPath, path.resolve(distDir, file));
              }
            }
          );
        },
      },
    ],
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
