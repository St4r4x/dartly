import { describe, expect, it } from 'vitest';

import { DRILLS } from '../darts/drills';
import { LANGUAGES, pickLanguage } from '.';
import { en } from './en';
import { fr } from './fr';

type Entry = { path: string; value: unknown };

/** Toutes les entrées d'un dictionnaire, avec leur chemin. */
const entries = (node: object, path = ''): Entry[] =>
  Object.entries(node).flatMap(([key, value]) =>
    value !== null && typeof value === 'object' ? entries(value, `${path}${key}.`) : [{ path: path + key, value }],
  );
const strings = (texts: object) => entries(texts).filter((e): e is { path: string; value: string } => typeof e.value === 'string');

describe('langue', () => {
  it('suit la première langue connue du téléphone, l’anglais sinon', () => {
    expect(pickLanguage(['fr', 'en'])).toBe('fr');
    expect(pickLanguage(['en', 'fr'])).toBe('en');
    expect(pickLanguage(['es', 'fr'])).toBe('fr');
    expect(pickLanguage(['de', null])).toBe('en');
    expect(pickLanguage([])).toBe('en');
    expect(LANGUAGES.map((l) => l.label)).toEqual(['Français', 'English']);
  });

  it('a les mêmes textes dans les deux langues', () => {
    expect(entries(en).map((e) => e.path)).toEqual(entries(fr).map((e) => e.path));
    for (const { path, value } of [...strings(fr), ...strings(en)]) expect(value.trim(), path).not.toBe('');
    for (const { id } of DRILLS) expect(fr.drills[id].name).toBeTruthy();
  });

  it('ne laisse pas de français dans l’anglais', () => {
    for (const { path, value } of strings(en)) expect(value, path).not.toMatch(/[àâçèêëîïôùûœ«»]|\d\s%|\s[:;!?]/);
  });

  it('accorde les pluriels', () => {
    expect([0, 1, 1.5, 2].map(fr.hits)).toEqual(['0 touche', '1 touche', '1.5 touche', '2 touches']);
    expect([0, 1, 2].map(en.hits)).toEqual(['0 hits', '1 hit', '2 hits']);
  });

  it('écrit nombres, dates et listes à la façon de chaque langue', () => {
    const noon = new Date(2026, 11, 5, 9, 7).toISOString();
    expect([fr.decimal(41.25), fr.percent(0.12), fr.shortDate(noon), fr.dateTime(noon)]).toEqual([
      '41,3', '12 %', '5 déc.', '5 déc. à 9 h 07',
    ]);
    expect([en.decimal(41.25), en.percent(0.12), en.shortDate(noon), en.dateTime(noon)]).toEqual([
      '41.3', '12%', '5 Dec', '5 Dec at 09:07',
    ]);
    expect([fr.list(['Léa', 'Sam', 'Alex']), en.list(['Léa', 'Sam', 'Alex'])]).toEqual(['Léa, Sam et Alex', 'Léa, Sam and Alex']);
  });

  it('nomme une fléchette ratée', () => {
    expect([fr, en].map((t) => t.dart({ segment: 0, multiplier: 1 }))).toEqual(['Raté', 'Miss']);
    expect([fr, en].map((t) => t.dart({ segment: 20, multiplier: 3 }))).toEqual(['T20', 'T20']);
  });
});
