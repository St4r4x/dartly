import { describe, expect, it } from 'vitest';

import { newerRelease } from './release';

const url = 'https://github.com/St4r4x/dartly/releases/download/v1.0.12/dartly.apk';
const latest = {
  tag_name: 'v1.0.12',
  body: 'Nouveautés\r\n- Ajoute les finitions\r\n- Corrige le score\r\n',
  assets: [{ name: 'autre.txt', browser_download_url: 'https://github.com/x' }, { name: 'dartly.apk', browser_download_url: url }],
};

describe('newerRelease', () => {
  it('propose une version plus récente avec ses nouveautés', () => {
    expect(newerRelease(latest, 9)).toEqual({
      build: 12,
      version: '1.0.12',
      url,
      notes: ['Ajoute les finitions', 'Corrige le score'],
    });
  });

  it('ne propose ni la version installée, ni une plus ancienne', () => {
    expect(newerRelease(latest, 12)).toBeNull();
    expect(newerRelease(latest, 13)).toBeNull();
  });

  it('ignore une réponse inattendue', () => {
    expect(newerRelease({ ...latest, body: null }, 9)).toMatchObject({ notes: [] });
    expect(newerRelease({ ...latest, assets: [] }, 9)).toBeNull();
    expect(newerRelease({ ...latest, tag_name: 'essai' }, 9)).toBeNull();
    expect(newerRelease({ ...latest, assets: [{ name: 'dartly.apk', browser_download_url: 'http://a.fr/x' }] }, 9)).toBeNull();
    expect(newerRelease({ message: 'Not Found' }, 9)).toBeNull();
    expect(newerRelease(null, 9)).toBeNull();
  });
});
