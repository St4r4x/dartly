import { z } from 'zod';

/** Version publiée sur GitHub, plus récente que celle installée. */
export type Release = {
  /** Dernier nombre de la version, qui augmente à chaque publication. C'est aussi le `versionCode` d'Android. */
  build: number;
  version: string;
  url: string;
  /** Nouveautés, une par ligne. */
  notes: string[];
};

const APK_NAME = 'dartly.apk';
const TAG = /^v(\d+\.\d+\.(\d+))$/;

const LatestReleaseSchema = z.object({
  tag_name: z.string().regex(TAG),
  body: z.string().nullish(),
  assets: z.array(z.object({ name: z.string(), browser_download_url: z.url({ protocol: /^https$/ }) })),
});

/** Lit la réponse de GitHub. Renvoie null s'il n'y a rien de plus récent à installer. */
export function newerRelease(latest: unknown, installedBuild: number): Release | null {
  const parsed = LatestReleaseSchema.safeParse(latest);
  if (!parsed.success) return null;
  const { tag_name, body, assets } = parsed.data;
  const [, version, build] = TAG.exec(tag_name)!;
  const apk = assets.find((a) => a.name === APK_NAME);
  if (!apk || Number(build) <= installedBuild) return null;
  const notes = (body ?? '').split('\n').flatMap((line) => /^[-*] (.+)$/.exec(line.trim())?.[1] ?? []);
  return { build: Number(build), version, url: apk.browser_download_url, notes };
}
