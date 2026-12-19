// (16 déc., premier-jour — revue de #2117) RIEN NE PASSE SOUS L'ÎLE FLOTTANTE : le code de la barre du haut de l'ordinateur
// (BarreHaut, src/App.jsx), sorti du morceau App et chargé à la demande au montage de la barre — elle n'existe qu'à l'ordinateur
// (budget de vitesse : le téléphone ne le charge jamais). Voir le commentaire de BarreHaut.
const BANDEAUX_SOUS_ILE = ['vrm-bandeau-abo', 'vrm-bandeau-annonce', 'vrm-fraicheur-hote'].map((c) => `:scope > .${c}`).join(', ');   // (18 déc.) + le bandeau d'incident
function degagerIle(el) {
  const main = el && el.parentElement;
  if (!main) return;
  const bandeaux = [...main.querySelectorAll(BANDEAUX_SOUS_ILE)];
  for (const b of bandeaux) if (b.hasAttribute('data-sous-ile')) { b.style.removeProperty('margin-left'); b.style.removeProperty('margin-right'); b.removeAttribute('data-sous-ile'); }
  if (getComputedStyle(el).position !== 'absolute') return;
  const ile = [...el.querySelectorAll('button, a[href]')].map((x) => x.getBoundingClientRect()).filter((z) => z.width > 0 && z.height > 0);
  if (!ile.length) return;
  const gauche = Math.min(...ile.map((z) => z.left)), haut = Math.min(...ile.map((z) => z.top)), bas = Math.max(...ile.map((z) => z.bottom));
  const z0 = (typeof main.currentCSSZoom === 'number' && main.currentCSSZoom > 0) ? main.currentCSSZoom : 1;
  for (const b of bandeaux) {
    const r = b.getBoundingClientRect();
    if (!r.height || r.top >= bas || r.bottom <= haut || r.right <= gauche - 12) continue;
    const cs = getComputedStyle(b);
    b.setAttribute('data-sous-ile', '');
    b.style.setProperty('margin-left', (parseFloat(cs.marginLeft) || 0) + 'px', 'important');
    b.style.setProperty('margin-right', Math.ceil((parseFloat(cs.marginRight) || 0) + (r.right - (gauche - 12)) / z0) + 'px', 'important');
  }
}
// Suit l'île de `el` (la barre) ; rend la fonction qui arrête et remet les bandeaux comme avant.
export function suivreIle(el) {
  const main = el && el.parentElement;
  if (!main || typeof ResizeObserver === 'undefined') return null;
  let image = 0;
  const plus_tard = () => { if (image) return; image = requestAnimationFrame(() => { image = 0; try { degagerIle(el); } catch (_) {} }); };
  const ro = new ResizeObserver(plus_tard); ro.observe(el); ro.observe(main);
  // Un bandeau qui arrive ou part, un écran qui change (l'île flotte sur l'un, pas sur l'autre).
  const mo = typeof MutationObserver !== 'undefined' ? new MutationObserver(plus_tard) : null;
  if (mo) mo.observe(main, { childList: true, attributes: true, attributeFilter: ['data-ecran'] });
  plus_tard();
  return () => { ro.disconnect(); if (mo) mo.disconnect(); if (image) cancelAnimationFrame(image);
    for (const b of main.querySelectorAll(BANDEAUX_SOUS_ILE)) if (b.hasAttribute('data-sous-ile')) { b.style.removeProperty('margin-left'); b.style.removeProperty('margin-right'); b.removeAttribute('data-sous-ile'); } };
}
