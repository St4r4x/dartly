/** Un iPad se présente comme un Mac, mais un Mac n'a pas d'écran tactile. */
export const isIPhone = (): boolean =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
