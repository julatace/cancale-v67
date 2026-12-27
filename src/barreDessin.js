// (17 déc., squelette-entete — coordinateur : « la barre du bas reste en gris jusqu'à ~3,5 s, c'est la première chose que Julien
// voit ») LA BARRE DU BAS TELLE QU'ELLE A ÉTÉ DESSINÉE la dernière fois sur CET appareil : ses libellés, l'écran que chaque onglet
// allume et le tracé de son icône. La forme d'attente d'avant l'app (public/demarrage-titres.js, fabriqué par
// scripts/audit-demarrage-titres.cjs) la redessine dès la première image ; sans copie (première visite) elle reste grise.
// Rien de métier ici : une préférence d'affichage de l'appareil. Une autre identité qui se connecte efface les clés `vrm_`
// (App.jsx, changement de vendeur) : sa barre se note à sa première ouverture. Lecture et écriture sous try/catch : un stockage
// refusé n'écrit rien et ne casse rien. Le tracé est relu (liste blanche) par la forme d'attente, jamais injecté tel quel.
export const CLE_BARRE_DESSIN = 'vrm_barre_dessin';
// (24 déc., navigation « comme Boursorama ») La copie dit POUR QUELLES barres elle a été notée : `b` = SES barres du téléphone
// (`vrm_barres`.tel, src/navigation/espaces.js `CLE_BARRES`) telles que l'appareil les gardait. La forme d'attente ne la redessine
// que si elles n'ont pas changé depuis (ici ou sur un autre appareil, « Rétablir ») ; une copie v1 (notée avant la navigation à deux
// niveaux : Annonces · Ventes · Achats) n'est plus redessinée — jamais l'ancienne barre qui clignote avant la nouvelle.
// La MÊME lecture que public/demarrage-titres.js (fabriqué par scripts/audit-demarrage-titres.cjs, E6 la juge exécutée).
export const VERSION_DESSIN = 2;
export function signatureBarres(stockage) {
  try {
    const bx = JSON.parse((stockage && stockage.getItem('vrm_barres')) || 'null');
    return JSON.stringify(bx && typeof bx === 'object' && bx.v === 1 && bx.tel && typeof bx.tel === 'object' ? bx.tel : null);
  } catch (_) { return ''; }
}
const ATTRS_SVG = ['viewBox', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'fill-rule', 'clip-rule'];
const dernieres = {};

// La barre rendue (le <nav> de `BarreOnglets`) ⇒ ce que la forme d'attente sait redessiner. `null` si elle n'est pas lisible.
export function lireBarreDessinee(nav, langue, barres = 'null') {
  if (!nav || typeof nav.querySelectorAll !== 'function') return null;
  const boutons = [...nav.querySelectorAll(':scope > button.n-onglet')];
  if (boutons.length < 2 || boutons.length > 6) return null;
  const cases = boutons.map((b) => {
    const lib = b.querySelector('.n-onglet-libelle');
    const svg = b.querySelector('.n-onglet-icone svg');
    const a = {};
    if (svg) for (const k of ATTRS_SVG) { const v = svg.getAttribute(k); if (v != null) a[k] = v; }
    return { l: lib ? String(lib.textContent || '').trim() : '', t: b.getAttribute('data-nav-cible') || b.getAttribute('data-espace-onglet') || '', a, s: svg ? svg.innerHTML : '' };
  });
  // Un libellé vide ou encore une clé (dictionnaire pas arrivé) : pas une barre à redessiner.
  if (cases.some((c) => !c.l || /^[a-z0-9]+(\.[a-zA-Z0-9]+)+$/.test(c.l))) return null;
  return { v: VERSION_DESSIN, L: langue || '', b: barres, cases };
}

// Écrit la copie si elle a changé (une écriture par changement, pas par rendu). Rend true si elle a été écrite.
export function noterBarreDessinee(nav, langue, stockage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  if (!stockage) return false;
  // (26 déc., chargement à sa place) La barre d'un ESPACE et celle du niveau 1 ont chacune leur copie : la forme d'attente redessine
  // celle de l'écran qui s'ouvre, jamais l'autre remplacée d'un bloc ensuite.
  const site = nav && typeof nav.getAttribute === 'function' ? nav.getAttribute('data-barre-espace') || '' : '';
  if (nav && typeof nav.hasAttribute === 'function' && nav.hasAttribute('data-barre-attente')) return false;   // pas encore sue
  const cle = CLE_BARRE_DESSIN + (site ? ':' + site : '');
  const sig = signatureBarres(stockage);
  if (!sig) return false;   // SES barres illisibles : rien de noté (la forme d'attente restera grise)
  const d = lireBarreDessinee(nav, langue, sig);
  if (!d) return false;
  let texte; try { texte = JSON.stringify(d); } catch (_) { return false; }
  if (texte === dernieres[cle]) return false;
  try {
    if (stockage.getItem(cle) !== texte) stockage.setItem(cle, texte);
    dernieres[cle] = texte;
    return true;
  } catch (_) { return false; }
}
