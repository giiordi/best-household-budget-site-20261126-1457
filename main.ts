import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, canonicalJson, DossierError, readAppTree } from './vendor/makefun-frontend.ts';

// Package the authored static app. Real screenshots are supplied by the local side.
const root = dirname(fileURLToPath(import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
if (output === root || output.startsWith(join(root, 'app')) || output.startsWith(join(root, 'screenshots'))) {
  throw new Error('Choose an output directory separate from the source app and screenshots.');
}
mkdirSync(output, { recursive: true });
mkdirSync(join(root, 'screenshots'), { recursive: true });
// Replace only the two generated trees so removed source files cannot linger in
// later packages. Keep other output artifacts and the original sources intact.
for (const name of ['app', 'screenshots']) {
  rmSync(join(output, name), { recursive: true, force: true });
}
cpSync(join(root, 'app'), join(output, 'app'), { recursive: true });
cpSync(join(root, 'screenshots'), join(output, 'screenshots'), { recursive: true });

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

try {
  writeFileSync(join(output, 'dossier.json'), buildDossier(output, caps));
  console.log('Packaged Hearth with the official make.fun dossier.');
} catch (error) {
  const shots = join(output, 'screenshots');
  const emptyScreenshots = existsSync(shots) && readdirSync(shots).length === 0;
  if (!(error instanceof DossierError) || !emptyScreenshots || !error.message.includes('holds no image')) throw error;
  // Do not invent screenshots. This explicit draft is replaced automatically on the
  // next run after real captures arrive; it is deliberately not an official dossier.
  const tree = readAppTree(join(output, 'app'), caps);
  const text = tree.files.map((file) => `### app/${file.path}\n${readFileSync(join(output, 'app', file.path), 'utf8')}`).join('\n\n');
  writeFileSync(join(output, 'dossier.json'), canonicalJson({
    schema: 'hearth/preview-dossier/v1',
    status: 'awaiting-local-screenshots',
    note: 'Run main.ts again after adding real screenshots to generate the official make.fun dossier.',
    text,
    images: [],
  }));
  console.log('Packaged Hearth; deterministic preview dossier written. Official dossier awaits local screenshots.');
}
