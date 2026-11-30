import { execFileSync } from 'node:child_process';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';

const folder = dirname(fileURLToPath(import.meta.url));
const spriteFolder = resolve(folder, '../../../public/avatars/v1');
const rendererPath = process.argv[2];
const fragmentPath = process.argv[3];
const sketchFolder = process.argv[4] ? resolve(process.argv[4]) : folder;
const entry = process.argv[5] ? resolve(sketchFolder, process.argv[5]) : resolve(folder, 'creator.js');

if (!rendererPath || !fragmentPath) {
  throw new Error('Usage: node build-preview.mjs <visualize/render.py path> <inline fragment path> [sketch folder] [entry file]');
}

// Resize the self-contained sketch sprites while keeping the expression atlas cells aligned.
const spriteNames = (await readdir(spriteFolder)).filter((name) => name.endsWith('.webp'));
const sprites = Object.fromEntries(spriteNames.map((filename) => {
  const name = filename.replace(/\.webp$/, '');
  const size = name === 'features3d' ? ['450', '600'] : ['320', '0'];
  const data = execFileSync('cwebp', [
    '-quiet', '-q', '83', '-resize', ...size, resolve(spriteFolder, filename), '-o', '-',
  ]);
  return [name, 'data:image/webp;base64,' + data.toString('base64')];
}));

const bundle = await rolldown({
  input: entry,
  plugins: [{
    name: 'embed-sketch-sprites',
    transform(code, id) {
      if (!id.endsWith('/src/avatars/sprites.ts')) return;

      const source = "import.meta.env.BASE_URL + 'avatars/v1/' + name + '.webp'";
      if (!code.includes(source)) throw new Error('Update the sketch sprite URL substitution.');
      return code.replace(source, 'sketchSprites[name]');
    },
  }],
});

const { output: [script] } = await bundle.generate({ format: 'iife' });
await bundle.close();

const template = await readFile(resolve(sketchFolder, 'source.html'), 'utf8');
const source = '<script>\nconst sketchSprites = ' + JSON.stringify(sprites) + ';\n' + script.code + '</script>';
const fragment = template.replace('<!-- Avatar sketch bundle -->', () => source);

await writeFile(fragmentPath, fragment);
execFileSync('python3', [rendererPath, fragmentPath, resolve(sketchFolder, 'preview.html'), '--force'], { stdio: 'inherit' });
