// bun run build:body — writes look test 1's splat file and skeleton, and each character's, from the vendored
// MakeHuman files and the committed character files (look test 2's spec 5.3 step 5).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildBody, buildCharacter, type Body } from '../src/convert/body';
import { characterIds, readCharacter, readPainting } from '../src/convert/characters';
import { numberedMaterials } from '../src/model/character';
import { encodeSplats } from '../src/model/splats';

const out = join(import.meta.dir, '../public/look');
mkdirSync(out, { recursive: true });

function write(name: string, body: Body) {
  const bytes = encodeSplats(body.splats);
  writeFileSync(join(out, `${name}.splats`), bytes);
  writeFileSync(join(out, `${name}.skeleton.json`), JSON.stringify(body.skeleton));
  console.log(`${name}.splats: ${body.splats.count} splats, ${bytes.length} bytes; ${body.skeleton.bones.length} bones`);
}

write('body', buildBody());
for (const id of characterIds()) {
  const ch = readCharacter(id);
  write(id, buildCharacter(ch, undefined, readPainting(ch)));
  writeFileSync(join(out, `${id}.materials.json`), JSON.stringify(numberedMaterials(ch)));
}
