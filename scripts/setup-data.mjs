import { mkdirSync, copyFileSync, existsSync, constants } from 'node:fs';
import { resolve, join } from 'node:path';

const root = process.cwd();
const directory = resolve(process.env.CUSTOM_NATION_DATA_DIR || join(root, '.local-data'));
if (directory.startsWith(join(root, 'public') + '/') || directory.startsWith(join(root, 'src') + '/')) {
  throw new Error('Private records must live outside public/ and src/.');
}
mkdirSync(directory, { recursive: true, mode: 0o700 });
for (const [seed, target] of [['cms-seed.json', 'cms-ledger.json'], ['workspace-seed.json', 'workspace-ledger.json']]) {
  if (!existsSync(join(directory, target))) copyFileSync(join(root, 'data', seed), join(directory, target), constants.COPYFILE_EXCL);
}
