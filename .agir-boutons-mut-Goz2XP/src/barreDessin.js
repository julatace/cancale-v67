// (17 déc., squelette-entete — coordinateur : « la barre du bas reste en gris jusqu'à ~3,5 s, c'est la première chose que Julien
// voit ») LA BARRE DU BAS TELLE QU'ELLE A ÉTÉ DESSINÉE la dernière fois sur CET appareil : ses libellés, l'écran que chaque onglet
// allume et le tracé de son icône. La forme d'attente d'avant l'app (public/demarrage-titres.js, fabriqué par
// scripts/audit-demarrage-titres.cjs) la redessine dès la première image ; sans copie (première visite) elle reste grise.
// Rien de métier ici : une préférence d'affichage de l'appareil. Une autre identité qui se connecte efface les clés `vrm_`
// (App.jsx, changement de vendeur) : sa barre se note à sa première ouverture. Lecture et écriture sous try/catch : un stockage
// refusé n'écrit rien et ne casse rien. Le tracé est relu (liste blanche) par la forme d'attente, jamais injecté tel quel.
export const CLE_BARRE_DESSIN = 'vrm_barre_dessin';
const ATTRS_SVG = ['viewBox', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'fill-rule', 'clip-rule'];
let derniere = null;

// La barre rendue (le <nav> de `BarreOnglets`) ⇒ ce que la forme d'attente sait redessiner. `null` si elle n'est pas lisible.
export function lireBarreDessinee(nav, langue) {
  if (!nav || typeof nav.querySelectorAll !== 'function') return null;
  const boutons = [...nav.querySelectorAll(':scope > button.n-onglet')];
  if (boutons.length < 2 || boutons.length > 6) return null;
  const cases = boutons.map((b) => {
    const lib = b.querySelector('.n-onglet-libelle');
    const svg = b.querySelector('.n-onglet-icone svg');
    const a = {};
    if (svg) for (const k of ATTRS_SVG) { const v = svg.getAttribute(k); if (v != null) a[k] = v; }
    return { l: lib ? String(lib.textContent || '').trim() : '', t: b.getAttribute('data-nav-cible') || '', a, s: svg ? svg.innerHTML : '' };
  });
  // Un libellé vide ou encore une clé (dictionnaire pas arrivé) : pas une barre à redessiner.
  if (cases.some((c) => !c.l || /^[a-z0-9]+(\.[a-zA-Z0-9]+)+$/.test(c.l))) return null;
  return { v: 1, L: langue || '', cases };
}

// Écrit la copie si elle a changé (une écriture par changement, pas par rendu). Rend true si elle a été écrite.
export function noterBarreDessinee(nav, langue, stockage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  const d = lireBarreDessinee(nav, langue);
  if (!d || !stockage) return false;
  let texte; try { texte = JSON.stringify(d); } catch (_) { return false; }
  if (texte === derniere) return false;
  try {
    if (stockage.getItem(CLE_BARRE_DESSIN) !== texte) stockage.setItem(CLE_BARRE_DESSIN, texte);
    derniere = texte;
    return true;
  } catch (_) { return false; }
}
