import { serve } from '@hono/node-server';

import { createApp } from './app';
import { createCoach } from './coach';

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`Variable d'environnement manquante : ${name}. Voir server/.env.example.`);
    process.exit(1);
  }
  return value;
}

const app = createApp({ coach: createCoach(required('COACH_MODEL')), token: required('COACH_TOKEN') });
const port = Number(process.env.PORT ?? 8787);
serve({ fetch: app.fetch, port }, () => console.log(`Serveur Dartly prêt sur le port ${port}`));
