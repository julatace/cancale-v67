// ════════════════════════════════════════════════════════════════════════════
//  LES PHOTOS ARRIVENT EN FONDU (8 nov. 2026, « beauté », point 2)
//  Une vignette de paire (Ventes, Colis, Annonces, Achats, Stock, Messages, la
//  loupe, Ma journée) apparaît par son OPACITÉ, jamais par un saut : sa place est
//  réservée (la vignette a sa taille, posée par son conteneur) et un fond neutre
//  la tient en attendant (`--d-case`, styles-beaute.css §2).
//
//  Comment : UNE écoute en phase de capture sur le document (l'événement `load`
//  d'une image ne remonte pas, la capture le voit) pose `data-vu` sur l'image
//  chargée ; la feuille de style ne cache (opacité 0) que les images d'une
//  vignette qui n'ont PAS encore `data-vu`, et les fait venir en fondu.
//  · une image déjà chargée au moment de l'installation est marquée tout de suite ;
//  · une image en erreur est marquée aussi (le composant de photo pose son repli) ;
//  · mouvement réduit : la feuille de style coupe la transition (l'image paraît) ;
//  · rien d'autre ne change : ni la source, ni la taille, ni l'ordre.
//  Aucun crochet React, aucun rendu en plus.
//
//  (30 nov., apparition fluide — vidéo de Julien sur son iPhone : « les photos surgissent », et ÇA SE REJOUAIT à chaque
//  retour sur un onglet) Chaque retour sur Annonces ou Ventes remontait des <img> NEUVES, sans `data-vu` : cachées
//  (opacité 0) le temps que la photo — pourtant déjà chargée — soit redécodée, puis rejouées en fondu. Carrés vides
//  0,5 à 1 s, à chaque visite. LA RÈGLE : une photo déjà montrée dans cette page ne se cache plus et ne se refond plus.
//    · les adresses déjà chargées sont retenues (`SOURCES`, en mémoire de la page, rien d'écrit nulle part) ;
//    · une <img> AJOUTÉE à la page dont l'adresse est connue reçoit `data-vu` et `decoding="sync"` AVANT d'être peinte
//      (l'observateur de mutations passe entre l'écriture de React et la peinture) : elle est là dès la première image ;
//    · les dernières photos montrées restent DÉCODÉES (`GARDEES` : une référence tenue, le navigateur ne les jette pas
//      entre deux visites d'onglet) ;
//    · seule une photo qui arrive VRAIMENT pour la première fois vient en fondu, court (150 ms, styles-beaute.css).
// ════════════════════════════════════════════════════════════════════════════
let installe = false;

const SOURCES = new Set();
const MAX_SOURCES = 3000;
const GARDEES = new Map();
const MAX_GARDEES = 240;
export const GROUPE_MS = 220;

// La clé d'une image : son adresse (une image donnée `data:` longue est résumée — même début, même fin, même longueur).
export function cleSource(src) {
  const s = String(src || '');
  if (!s) return '';
  return s.length > 600 ? s.slice(0, 300) + '…' + s.length + '…' + s.slice(-200) : s;
}
export function sourceDejaVue(src) { const k = cleSource(src); return !!k && SOURCES.has(k); }
function retenir(img) {
  try {
    const src = img.getAttribute('src') || '';
    const k = cleSource(src); if (!k || SOURCES.has(k)) return;
    if (SOURCES.size >= MAX_SOURCES) SOURCES.delete(SOURCES.values().next().value);
    SOURCES.add(k);
    // Garder la photo décodée : une image tenue en mémoire n'est pas jetée par le navigateur entre deux écrans.
    if (typeof Image !== 'undefined' && !/^data:/i.test(src)) {
      const im = new Image();
      try { if (img.referrerPolicy) im.referrerPolicy = img.referrerPolicy; } catch (_) {}
      im.src = src;
      try { if (im.decode) im.decode().catch(() => {}); } catch (_) {}
      GARDEES.set(k, im);
      if (GARDEES.size > MAX_GARDEES) GARDEES.delete(GARDEES.keys().next().value);
    }
  } catch (_) {}
}
const marquer = (img) => { try { if (img && img.tagName === 'IMG' && !img.hasAttribute('data-vu')) img.setAttribute('data-vu', ''); } catch (_) {} };
// Une image neuve déjà connue : montrée tout de suite, décodée avec la peinture (jamais une case vide).
const reconnaitre = (img) => {
  try {
    if (img.hasAttribute('data-vu')) return;
    const src = img.getAttribute('src');
    if (src && SOURCES.has(cleSource(src))) { if (img.getAttribute('loading') === 'lazy') img.setAttribute('loading', 'eager'); img.setAttribute('decoding', 'sync'); img.setAttribute('data-vu', ''); img.setAttribute('data-vu-deja', ''); }
  } catch (_) {}
};

export function installerFonduPhotos(doc = typeof document !== 'undefined' ? document : null) {
  if (installe || !doc || !doc.addEventListener) return false;
  installe = true;
  // (30 nov., apparition fluide) Les photos chargées pendant la même fenêtre (`GROUPE_MS`) se montrent ENSEMBLE, d'un seul
  // fondu : une rangée de vignettes qui arrivent du réseau à 100 ms d'écart ne s'allume plus une à une.
  let groupe = [], minuteur = 0;
  const vider = () => { minuteur = 0; const g = groupe; groupe = []; for (const img of g) marquer(img); };
  const surEvenement = (e) => {
    const t = e && e.target; if (!t || t.tagName !== 'IMG') return;
    if (e.type === 'load' && t.naturalWidth > 0) retenir(t);
    if (e.type !== 'load' || t.hasAttribute('data-vu')) { marquer(t); return; }
    groupe.push(t); if (!minuteur) minuteur = setTimeout(vider, GROUPE_MS);
  };
  doc.addEventListener('load', surEvenement, true);
  doc.addEventListener('error', surEvenement, true);
  // Une image qui a fini avant l'écoute (cache), ou dont la source change sans
  // nouvel élément : un filet, rarement utile, qui ne coûte qu'un balayage.
  const balayer = () => { try { doc.querySelectorAll('img:not([data-vu])').forEach((img) => { if (img.complete && img.naturalWidth > 0) { retenir(img); marquer(img); } }); } catch (_) {} };
  balayer();
  try { (doc.defaultView || window).addEventListener('pageshow', balayer); } catch (_) {}
  // Les images ajoutées (un écran remonté) et les sources changées : reconnues avant la peinture.
  try {
    if (typeof MutationObserver !== 'undefined' && doc.documentElement) {
      new MutationObserver((ms) => {
        if (!SOURCES.size) return;
        for (const m of ms) {
          if (m.type === 'attributes') { const t = m.target; if (t && t.tagName === 'IMG') reconnaitre(t); continue; }
          for (const n of m.addedNodes) {
            if (n.nodeType !== 1) continue;
            if (n.tagName === 'IMG') { reconnaitre(n); continue; }
            const l = n.getElementsByTagName ? n.getElementsByTagName('img') : null;
            if (l && l.length) for (let i = 0; i < l.length; i++) reconnaitre(l[i]);
          }
        }
      }).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
    }
  } catch (_) {}
  return true;
}
