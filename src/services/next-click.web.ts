/** Après `pointerup`, le clic arrive presque aussitôt. */
const CLICK_DELAY_MS = 100;

/**
 * À appeler pendant un appui long. Le navigateur envoie un clic quand le doigt se lève, à ce qui se trouve
 * alors dessous : une fiche ouverte par l'appui se refermerait, ou l'un de ses boutons partirait.
 */
export function ignoreNextClick(): void {
  const swallow = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
  };
  const released = () => {
    window.removeEventListener('pointerup', released, true);
    window.removeEventListener('pointercancel', released, true);
    setTimeout(() => window.removeEventListener('click', swallow, true), CLICK_DELAY_MS);
  };
  window.addEventListener('click', swallow, true);
  window.addEventListener('pointerup', released, true);
  window.addEventListener('pointercancel', released, true);
}
