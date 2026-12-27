import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState } from 'react';

import { BackupCard } from '@/components/backup-card';
import { GestureTips } from '@/components/gesture-tips';
import { Button, Card, Screen, Segmented, Text } from '@/components/ui';
import { LEVELS, TARGET_RATES } from '@/domain/coaching/level';
import { LANGUAGES } from '@/domain/i18n';
import { useLanguage, useTexts } from '@/hooks/use-language';
import { useQuery } from '@/hooks/use-query';
import { notify } from '@/services/notify';
import { VERSION } from '@/services/release';
import { refreshCurrentPlan } from '@/storage/plans';
import { getProfile, type Profile, saveProfile } from '@/storage/profile';

const HANDS = ['right', 'left'] as const;
const PER_WEEK = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ value: n, label: String(n) }));

export default function SettingsScreen() {
  const { data } = useQuery(getProfile);
  return <Screen tone="green">{data && <ProfileForm initial={data.profile} saved={data.saved} />}</Screen>;
}

/** `saved` est faux à la première visite : un bouton valide alors les réglages proposés. */
function ProfileForm({ initial, saved }: { initial: Profile; saved: boolean }) {
  const t = useTexts();
  const { language, choose, reload } = useLanguage();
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
          notify(t.notSaved, t.profile.notSaved);
          return false;
        },
      );
    return queue.current;
  };

  return (
    <>
      <Card>
        <Text variant="heading">{t.profile.hand}</Text>
        <Segmented
          label={t.profile.hand}
          options={HANDS.map((value) => ({ value, label: t.profile.hands[value] }))}
          value={profile.hand}
          onChange={(hand) => save({ ...profile, hand })}
        />
      </Card>
      <Card>
        <Text variant="heading">{t.profile.level}</Text>
        <Segmented
          label={t.profile.level}
          options={LEVELS.map((value) => ({ value, label: t.levels[value] }))}
          value={profile.level}
          onChange={(level) => save({ ...profile, level })}
        />
        <Text variant="caption">
          {t.profile.levelText(targets.singles, targets.doubles, targets.triples)}
        </Text>
      </Card>
      <Card>
        <Text variant="heading">{t.profile.perWeek}</Text>
        <Segmented
          label={t.profile.perWeek}
          options={PER_WEEK}
          value={profile.sessionsPerWeek}
          onChange={(sessionsPerWeek) => save({ ...profile, sessionsPerWeek })}
        />
      </Card>
      <Card>
        <Text variant="heading">{t.profile.language}</Text>
        <Segmented
          label={t.profile.language}
          options={LANGUAGES}
          value={language}
          onChange={(value) =>
            choose(value).catch((error) => {
              console.error('Saving the language failed', error);
              notify(t.notSaved, t.profile.notSaved);
            })
          }
        />
      </Card>
      {firstVisit ? (
        <Button title={t.profile.ok} onPress={() => save(profile).then((ok) => ok && router.back())} />
      ) : (
        <Text variant="caption">{t.profile.autoSaved}</Text>
      )}
      {!firstVisit && <GestureTips />}
      <BackupCard onRestored={() => reload().then(() => router.back())} />
      <Text variant="caption">Dartly {VERSION}</Text>
    </>
  );
}
