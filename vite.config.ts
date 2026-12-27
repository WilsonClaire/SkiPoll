import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// One self-contained HTML file: easy to host anywhere, including GitHub Pages.
export default defineConfig({ base: './', plugins: [viteSingleFile()] });
