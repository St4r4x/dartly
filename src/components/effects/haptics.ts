import { AndroidHaptics, ImpactFeedbackStyle, impactAsync, NotificationFeedbackType, notificationAsync, performAndroidHapticsAsync } from 'expo-haptics';
import { Platform } from 'react-native';

function vibrate(android: AndroidHaptics, ios: () => Promise<void>) {
  if (Platform.OS === 'web') return;
  // Certains retours manquent sur les anciens Android, et le joueur peut les avoir coupés : tant pis.
  (Platform.OS === 'android' ? performAndroidHapticsAsync(android) : ios()).catch(() => {});
}

export const haptics = {
  /** Touche ou bouton. */
  press: () => vibrate(AndroidHaptics.Keyboard_Tap, () => impactAsync(ImpactFeedbackStyle.Light)),
  /** Fléchette qui se plante. */
  hit: () => vibrate(AndroidHaptics.Context_Click, () => impactAsync(ImpactFeedbackStyle.Rigid)),
  /** Belle volée, cible fermée, partie gagnée. */
  success: () => vibrate(AndroidHaptics.Confirm, () => notificationAsync(NotificationFeedbackType.Success)),
  /** Volée annulée. */
  fail: () => vibrate(AndroidHaptics.Reject, () => notificationAsync(NotificationFeedbackType.Error)),
};
