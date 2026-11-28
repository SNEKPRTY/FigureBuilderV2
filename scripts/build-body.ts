// bun run build:body — writes the look test's splat file and skeleton from the vendored MakeHuman files.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildBody } from '../src/convert/body';
import { encodeSplats } from '../src/model/splats';

const out = join(import.meta.dir, '../public/look');
mkdirSync(out, { recursive: true });
const body = buildBody();
const bytes = encodeSplats(body.splats);
writeFileSync(join(out, 'body.splats'), bytes);
writeFileSync(join(out, 'body.skeleton.json'), JSON.stringify(body.skeleton));
console.log(`body.splats: ${body.splats.count} splats, ${bytes.length} bytes; ${body.skeleton.bones.length} bones`);
