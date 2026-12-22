import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import fs from 'node:fs';
const licenses = [
  'LICENSE',
  'RAPIER-LICENSE.txt',
  ...[
    'three',
    '@fontsource/anton',
    '@fontsource/barlow',
    '@fontsource/barlow-condensed',
    '@fontsource/ibm-plex-mono',
  ].map((s) => 'node_modules/' + s + '/LICENSE'),
]
  .map((file) => file + '\n' + fs.readFileSync(file, 'utf8'))
  .join('\n');
export default defineConfig({
  root: 'src',
  base: './',
  build: { outDir: '../dist', emptyOutDir: true, target: 'es2022' },
  plugins: [
    viteSingleFile(),
    {
      name: 'licenses',
      apply: 'build',
      transformIndexHtml(html) {
        return html.replace(
          '</body>',
          '<script type="text/plain" id="licenses">Side Streets • MIT\nRapier 3D • Apache 2.0\n' +
            licenses +
            '</script></body>'
        );
      },
    },
  ],
});
