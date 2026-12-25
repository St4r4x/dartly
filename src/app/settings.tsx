import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState } from 'react';
import { Alert } from 'react-native';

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
  return <Screen tone="green">{data && <ProfileForm initial={data.profile} saved={data.saved} />}</Screen>;
}

/** `saved` est faux à la première visite : un bouton valide alors les réglages proposés. */
function ProfileForm({ initial, saved }: { initial: Profile; saved: boolean }) {
  const db = useSQLiteContext();
  const router = useRouter();
  const [profile, setProfile] = useState(initial);
  const [firstVisit] = useState(!saved);
  const queue = useRef<Promise<boolean>>(Promise.resolve(true));
  const targets = TARGET_RATES[profile.level];

  /** Vrai si le réglage est bien gardé. */
  const save = (next: Profile): Promise<boolean> => {
    // Changer de main ne change rien à la semaine.
    const changesPlan = next.level !== profile.level || next.sessionsPerWeek !== profile.sessionsPerWeek;
    setProfile(next);
    // L'un après l'autre : le dernier réglage touché doit aussi être le dernier enregistré.
    queue.current = queue.current
      .then(() => saveProfile(db, next))
      .then(() => (changesPlan ? refreshCurrentPlan(db) : null))
      .then(
        () => true,
        (error) => {
          console.error('Saving the profile failed', error);
          Alert.alert('Enregistrement impossible', 'Ce réglage n’est pas gardé. Réessaie.');
          return false;
        },
      );
    return queue.current;
  };

  return (
    <>
      <Card>
        <Text variant="heading">Main qui lance</Text>
        <Segmented
          label="Main qui lance"
          options={HANDS}
          value={profile.hand}
          onChange={(hand) => save({ ...profile, hand })}
        />
      </Card>
      <Card>
        <Text variant="heading">Niveau</Text>
        <Segmented
          label="Niveau"
          options={LEVELS}
          value={profile.level}
          onChange={(level) => save({ ...profile, level })}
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
          onChange={(sessionsPerWeek) => save({ ...profile, sessionsPerWeek })}
        />
      </Card>
      {firstVisit ? (
        <Button title="C’est bon" onPress={() => save(profile).then((ok) => ok && router.back())} />
      ) : (
        <Text variant="caption">Chaque réglage est gardé tout de suite.</Text>
      )}
      <BackupCard onRestored={router.back} />
      <Text variant="caption">Dartly {VERSION}</Text>
    </>
  );
}
