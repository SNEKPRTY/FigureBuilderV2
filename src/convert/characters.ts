// Reads the committed character files (assets/characters/<id>/character.json) and checks each before a build.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkCharacter, type Character } from '../model/character';
import { known } from './body';

export const CHARACTERS = join(import.meta.dir, '../../assets/characters');

/** Every character with a file, by id, in a fixed order. */
export const characterIds = (dir = CHARACTERS) =>
  readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(dir, d.name, 'character.json')))
    .map((d) => d.name)
    .sort();

/** One character file, checked; a file that fails throws with every failure on its own line. */
export function readCharacter(id: string, dir = CHARACTERS): Character {
  const file = join(dir, id, 'character.json');
  const checked = checkCharacter(JSON.parse(readFileSync(file, 'utf8')), known());
  if (!checked.ok) throw new Error(`${file} has problems:\n${checked.failures.map((f) => `- ${f}`).join('\n')}`);
  if (checked.character.id !== id) throw new Error(`${file} says its id is ${checked.character.id}, not ${id}.`);
  return checked.character;
}
