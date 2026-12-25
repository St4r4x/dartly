import { useEffect } from 'react';

/** Donne au navigateur la couleur du haut de la page. Voir aussi `public/index.html`. */
export function SystemBar({ light, color }: { light: boolean; color: string }) {
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
    document.body.style.background = color;
    document.documentElement.toggleAttribute('data-light-top', light);
  }, [light, color]);
  return null;
}
