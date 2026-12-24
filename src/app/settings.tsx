import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

import { BackupCard } from '@/components/backup-card';
import { Button, Card, Screen, Segmented, Text } from '@/components/ui';
import { type Level, LEVEL_LABELS, TARGET_RATES } from '@/domain/coaching/level';
import { percent } from '@/domain/format';
import { useQuery } from '@/hooks/use-query';
import { VERSION } from '@/services/release';
import { refreshCurrentPlan } from '@/storage/plans';
import { getProfile, type Profile, saveProfile } from '@/storage/profile';

const HANDS = [
  { value: 'right', label: 'Droite' },
  { value: 'left', label: 'Gauche' },
] as const;
const LEVELS = (Object.keys(LEVEL_LABELS) as Level[]).map((value) => ({ value, label: LEVEL_LABELS[value] }));
const PER_WEEK = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ value: n, label: String(n) }));

export default function SettingsScreen() {
  const { data } = useQuery(getProfile);
  return <Screen tone="green">{data && <ProfileForm initial={data.profile} />}</Screen>;
}

function ProfileForm({ initial }: { initial: Profile }) {
  const db = useSQLiteContext();
  const router = useRouter();
  const [profile, setProfile] = useState(initial);
  const [saving, setSaving] = useState(false);
  const targets = TARGET_RATES[profile.level];

  const save = async () => {
    setSaving(true);
    await saveProfile(db, profile);
    await refreshCurrentPlan(db);
    router.back();
  };

  return (
    <>
      <Card>
        <Text variant="heading">Main qui lance</Text>
        <Segmented
          label="Main qui lance"
          options={HANDS}
          value={profile.hand}
          onChange={(hand) => setProfile({ ...profile, hand })}
        />
      </Card>
      <Card>
        <Text variant="heading">Niveau</Text>
        <Segmented
          label="Niveau"
          options={LEVELS}
          value={profile.level}
          onChange={(level) => setProfile({ ...profile, level })}
        />
        <Text variant="caption">
          Repères de ce niveau : {percent(targets.singles)} aux simples, {percent(targets.doubles)} aux doubles,{' '}
          {percent(targets.triples)} aux triples. Ton niveau fixe la difficulté de départ, puis elle suit tes résultats.
        </Text>
      </Card>
      <Card>
        <Text variant="heading">Séances par semaine</Text>
        <Segmented
          label="Séances par semaine"
          options={PER_WEEK}
          value={profile.sessionsPerWeek}
          onChange={(sessionsPerWeek) => setProfile({ ...profile, sessionsPerWeek })}
        />
      </Card>
      <Button title="Enregistrer" onPress={save} disabled={saving} />
      <BackupCard onRestored={router.back} />
      <Text variant="caption">Dartly {VERSION}</Text>
    </>
  );
}
