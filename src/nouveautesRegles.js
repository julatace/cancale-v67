// ═══════════════════════════════════════════════════════════════════════════
// « QUOI DE NEUF » — LES RÈGLES, SANS LA LISTE (15 déc., revue-parfaite-a)
// ═══════════════════════════════════════════════════════════════════════════
// Sorties de src/nouveautes.js telles quelles : les îles « Nouveau » de l'ouverture (src/nouveautesIles.js) les appliquent
// aux SEULES nouveautés récentes (src/nouveautesRecentes.js, refait à chaque build), sans télécharger les ~1 700 lignes de la
// liste (67 Ko compressés sur CHAQUE écran, mesuré par budget-vitesse en mode honnête). src/nouveautes.js les ré-exporte avec
// la liste complète et ses traductions par défaut (Paramètres → Quoi de neuf, les audits). Règles PURES : aucune lecture.
import { jourParis } from './dateParis.js';
import { nommeCachee, plateformeCachee } from './plateformesVisibles.js';   // (30 déc., lancement) Leboncoin et Vestiaire cachés à l'écran
export const POUR = Object.freeze(['tous', 'sneakers', 'autre', 'pro', 'proprietaire']);
export const MODES = Object.freeze(['tous', 'complet']);
export const TITRE_MOTS_MAX = 8;
export const PHRASE_MOTS_MAX = 12;
// (7 déc., revue n° 46) Les sites qu'une nouveauté peut viser ; 'extension' sert Vinted, Leboncoin et Vestiaire.
export const SITES = Object.freeze(['tous', 'vinted', 'leboncoin', 'ebay', 'vestiaire', 'extension']);
// ⚠️ (11 déc., interface-oublies) La règle est entrée dans main le 11 déc. (reprise de #1848, écrite le 7 déc. pour le 6) : les
// lignes du 6 au 10 déc. écrites entre-temps sans elle ne sont pas réécrites (sans `sites` = « tous » ; sans traduction = cachée
// hors français, jamais du français dans une autre langue). Dès le 11 déc., chaque ligne a ses sites et ses quatre langues.
export const SITES_DEPUIS = '2026-12-11';   // dès ce jour, `sites` et les quatre traductions sont exigés (audit-quoi-de-neuf)
const SITES_EXTENSION = ['vinted', 'leboncoin', 'vestiaire'];
// La carte et la feuille : les nouveautés des 7 derniers jours, 10 au plus (les plus récentes). Le reste vit dans
// Paramètres → Aide → « Quoi de neuf » — un compte neuf ne traîne jamais « 109 nouveautés ».
export const CARTE_JOURS = 7;
export const CARTE_MAX = 10;


export const motsDe = (s) => String(s || '').trim().split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length;
export const lienDe = (n) => `?tab=${encodeURIComponent(n.tab)}`;

// Le jour civil local (AAAA-MM-JJ) d'une date d'inscription ; illisible ⇒ null (pas su).
export function jourDe(iso) {
  const t = Date.parse(iso || '');
  if (!Number.isFinite(t)) return null;
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const lireVues = (r) => {
  const v = r && typeof r === 'object' && r.vues && typeof r.vues === 'object' && !Array.isArray(r.vues) ? r.vues : {};
  const out = {};
  for (const k of Object.keys(v)) if (typeof v[k] === 'string') out[k] = v[k];
  return out;
};

// Pour qui, selon ce qu'il vend et son statut. « Pas su » (null) ⇒ on ne montre pas
// une nouveauté qui ne vaut que pour certains (un faux « pour toi » ne sert à rien).
//   vend        'sneakers' | 'autre' | null
//   categories  les tuiles de « Tu vends quoi ? » (null = pas répondu)
//   pro         true | false | null (régime micro, société ou marge)
//   proprietaire true | false | null (le propriétaire de l'installation ; pas su ⇒ caché)
//   mode        'simple' | 'complet'
export function pourLui(n, { vend = null, categories = null, pro = null, proprietaire = null, mode = 'complet', plateformes = null } = {}) {
  if (!n) return false;
  if (n.mode === 'complet' && mode === 'simple') return false;
  if (!concerneSesSites(n, plateformes)) return false;
  const cats = Array.isArray(categories) ? categories : null;
  if (n.pour === 'sneakers') return vend === 'sneakers' || !!(cats && cats.includes('sneakers'));
  if (n.pour === 'autre') return vend === 'autre' && !(cats && cats.length === 1 && cats[0] === 'sneakers');
  if (n.pour === 'pro') return pro === true;
  if (n.pour === 'proprietaire') return proprietaire === true;
  return n.pour === 'tous';
}

// (7 déc., revue n° 46) Une nouveauté qui vise des sites ne se montre qu'à qui en a un (Vestiaire à un vendeur Vestiaire) ;
// ses plateformes pas sues ⇒ cachée (« pas su » ne vaut pas « oui »). Sans `sites` (avant le 6 déc.) ou ['tous'] : à tous.
export function concerneSesSites(n, plateformes) {
  const s = n && Array.isArray(n.sites) ? n.sites : null;
  if (!s || s.includes('tous')) return true;
  if (!Array.isArray(plateformes)) return false;
  const vises = s.flatMap((x) => (x === 'extension' ? SITES_EXTENSION : [x]));
  return vises.some((x) => plateformes.includes(x));
}
// (7 déc., revue n° 47) Dans SA langue : le titre et la phrase traduits (src/nouveautesLangues.js) ; une langue autre que le
// français sans traduction ⇒ null (la nouveauté ne se montre pas : jamais du français au milieu d'une autre langue).
export function dansSaLangue(n, langue, traductions = null) {
  if (!n || !langue || langue === 'fr') return n;
  const t = traductions && traductions[n.id] && traductions[n.id][langue];
  return Array.isArray(t) && t[0] && t[1] ? { ...n, titre: t[0], phrase: t[1], titreArt: undefined, phraseArt: undefined } : null;
}
// (7 déc., revue n° 46) La carte et la feuille : les CARTE_JOURS derniers jours, CARTE_MAX au plus, les plus récentes d'abord.
export function nouveautesCarte(aVoir, maintenant = Date.now()) {
  const t = Number(maintenant);
  const depuis = Number.isFinite(t) ? jourParis(t - CARTE_JOURS * 864e5) : '';   // jour de Paris (audit-dates-paris)
  return (Array.isArray(aVoir) ? aVoir : []).filter((n) => n && (!depuis || n.date >= depuis))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).slice(0, CARTE_MAX);
}

// Ce qui le concerne, inscription comprise : un compte ne voit QUE ce qui est arrivé
// APRÈS le jour de son inscription (jamais l'historique) ; date d'inscription pas sue ⇒ rien.
// (30 déc., lancement — src/plateformesVisibles.js) Une ligne qui parle d'une plateforme CACHÉE (son nom, son site, son écran) ne se
// montre à personne, ni dans la liste complète ni dans la liste récente des îles ; elle reste écrite et revient quand l'interrupteur la rouvre.
const parleDUneCachee = (n) => !!n && (nommeCachee(n.titre) || nommeCachee(n.phrase) || plateformeCachee(n.tab) || /^(lbc|vc|vestiaire|leboncoin)(_|$)/.test(String(n.tab || '')) || (Array.isArray(n.sites) && n.sites.length > 0 && n.sites.every((x) => plateformeCachee(x))));
export const visibleALancement = (liste) => (Array.isArray(liste) ? liste : []).filter((n) => !parleDUneCachee(n));
export function nouveautesDuCompte(ctx = {}, liste = [], traductions = null) {
  const depuis = jourDe(ctx.inscritLe);
  if (!depuis) return [];
  return visibleALancement(liste).filter((n) => n && n.date > depuis && pourLui(n, ctx)).map((n) => dansSaLangue(pourSonMot(n, ctx.vend), ctx.langue, traductions)).filter(Boolean);
}
// (26 nov., lot vocabulaire-article) Hors Sneakers, une nouveauté qui dit « paire » se montre dans sa
// version « article » (`titreArt`, `phraseArt`, écrites en entier) ; Sneakers (ou pas su) : mot pour mot.
export function pourSonMot(n, vend) {
  if (!n || (!n.titreArt && !n.phraseArt)) return n;   // (11 déc.) « article » pour tous, Sneakers compris
  return { ...n, titre: n.titreArt || n.titre, phrase: n.phraseArt || n.phrase };
}

// Celles à montrer sur la carte : pas encore vues.
export function nouveautesAVoir(ctx = {}, vuesBrut = null, liste = [], traductions = null) {
  const vues = lireVues(vuesBrut);
  return nouveautesDuCompte(ctx, liste, traductions).filter((n) => !vues[n.id]);
}

// L'état à ranger après « Vu » (ou « Voir » sur une ligne) : on AJOUTE, on n'efface rien.
export function marquerVues(vuesBrut, ids, at = new Date().toISOString()) {
  const vues = lireVues(vuesBrut);
  for (const id of ids || []) if (typeof id === 'string' && id && !vues[id]) vues[id] = at;
  return { vues };
}

// « 1 nouveauté » / « 3 nouveautés ».
export const libelleNombre = (k) => `${k} nouveauté${k > 1 ? 's' : ''}`;   // le français des audits ; l'écran dit `tr('popups.qdn.n', { n })`

// (21 nov., ux-reglages — Julien : « ce qui a changé après chaque mise en ligne ») LA FEUILLE « NOUVEAU », UNE FOIS :
// à la première ouverture après une mise en ligne, les nouveautés pas encore vues ET jamais montrées par la feuille
// (`deja` = la clé CLE_NOUVEAU_FEUILLE : { ids }), les plus récentes d'abord, 3 au plus. Rien de neuf ⇒ [] (pas de feuille).
export const FEUILLE_MAX = 3;
export function feuilleNouveau(aVoir, deja, max = FEUILLE_MAX) {
  const montrees = new Set(deja && Array.isArray(deja.ids) ? deja.ids.filter((x) => typeof x === 'string') : []);
  const neuves = (Array.isArray(aVoir) ? aVoir : []).filter((n) => n && typeof n.id === 'string' && !montrees.has(n.id));
  if (!neuves.length) return [];
  return [...neuves].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).slice(0, Math.max(1, max | 0));
}
// Ce qu'on range dès que la feuille s'ouvre : TOUTES les nouveautés à voir de ce moment (pas seulement les 3 montrées) —
// elle ne revient pas pour la 4e. On ajoute, on n'efface rien (borné aux 400 dernières).
export function feuilleMontree(deja, ids, at = new Date().toISOString()) {
  const avant = deja && Array.isArray(deja.ids) ? deja.ids.filter((x) => typeof x === 'string') : [];
  const tout = [...new Set([...avant, ...(ids || []).filter((x) => typeof x === 'string' && x)])];
  return { ids: tout.slice(-400), at };
}
