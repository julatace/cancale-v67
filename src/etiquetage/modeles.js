// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LES MODÈLES DE NUMÉROTATION ET LE DÉPART DE L'ÉTIQUETAGE (24 déc. 2026, lot etiquetage-depart)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  Julien (24 déc.) : « J'ai la version à 24,99 €, et même à 19,99 € je dois avoir le numéro d'étiquetage pour chaque
//  article » ; « VRM pourrait demander : Tu veux commencer avec l'étiquetage VRM ? Oui / Non » ; « il faut un numéro dans
//  tous les cas, c'est obligatoire, et on peut le modifier à la main » ; à la place d'une IA (« on ne fait pas ») : « on
//  propose juste une énorme panoplie d'étiquetages différents ».
//
//  ⚠️ CLAUDE.md §5 — LES RÈGLES DURES, tenues ICI (JS pur, scripts/audit-etiquetage-depart.cjs les EXÉCUTE, mutations comprises) :
//    · un modèle ne vaut que pour les N° NEUFS : un N° déjà donné n'est jamais renommé (ce module ne lit ni n'écrit aucune fiche) ;
//    · le N° neuf part du PLUS HAUT de SA série (lettres), jamais d'un trou, jamais d'un N° déjà servi (`pris` = tout le pool) ;
//    · l'identité est `cleNum` (majuscules, sans espace ni tiret, « 007 » = « 7 », « A007 » = « A7 ») — la même que l'app et
//      l'extension ; la forme affichée (zéros, tiret de l'année) n'est qu'un habit ;
//    · la lettre de l'ARCHIVE (« B », migration 013) n'est JAMAIS une série : refusée au choix et au calcul ;
//    · une série tient dans la forme acceptée partout (`NUM_OK` : 1 à 3 lettres puis 1 à 6 chiffres) ;
//    · le départ : SON clic seul lance la numérotation des articles déjà là ; « Plus tard » n'écrit AUCUN N°.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════

export const CLE_MODELE = 'vrm_modele_numeros';
export const CLE_DEPART = 'vrm_etiquetage_depart';
export const NUM_OK = /^([A-Z]{1,3})?\d{1,6}$/;
export const cleNum = (v) => {
  let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, '');
  if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1');
  return s;
};
export const lettresDe = (v) => String(v == null ? '' : v).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);

// Les familles d'articles (celles de `familleArticle`, App.jsx) et leur préfixe proposé (modifiable par lui).
export const FAMILLES = Object.freeze(['chaussures', 'vetements', 'accessoires', 'sacs', 'bijoux', 'autres']);
export const PREFIXES_FAMILLES = Object.freeze({ chaussures: 'S', vetements: 'V', accessoires: 'AC', sacs: 'SA', bijoux: 'BJ', autres: 'D' });

// LA PANOPLIE. `exemple(archive)` : l'aperçu montré à côté de chaque choix (calculé par la MÊME règle que les N° neufs).
export const MODELES = Object.freeze([
  { id: 'simple' },                       // 1, 2, 3
  { id: 'zeros3', zeros: 3 },             // 001, 002, 003
  { id: 'zeros4', zeros: 4 },             // 0001, 0002
  { id: 'lettre', lettre: 'A' },          // A1, A2, A3 — sa lettre de rangement
  { id: 'lettreZeros', lettre: 'A', zeros: 3 },   // A001, A002
  { id: 'bac', mot: 'BAC' },              // BAC1, BAC2 — un bac, une étagère, un mot court à lui
  { id: 'categorie' },                    // S1 (chaussures), V1 (vêtements), AC1 (accessoires)…
  { id: 'compte' },                       // un préfixe par compte
  { id: 'annee', lettre: 'Y' },           // Y25-001, Y25-002 (l'année en tête, 001 à 999 par an)
]);
export const IDS_MODELES = Object.freeze(MODELES.map((m) => m.id));
const estObjet = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

// Un préfixe est-il une série permise ? 1 à 3 lettres, jamais la lettre de l'archive (« B12 » désignerait deux articles).
export function prefixeRefus(p, archive = 'B') {
  const l = lettresDe(p);
  if (!l) return 'vide';
  if (l !== String(p == null ? '' : p).toUpperCase().trim()) return 'forme';
  if (lettresDe(archive) && l === lettresDe(archive)) return 'archive';
  return null;
}

// Le modèle ENREGISTRÉ, lu tolérant. Sans modèle choisi : `simple`, ou la lettre de l'ancien réglage (`vrm_num_prefixe`).
export function lireModele(brut, prefixeAncien = '') {
  const o = estObjet(brut) ? brut : null;
  const base = o && IDS_MODELES.includes(o.id) ? o : null;
  if (!base) { const l = lettresDe(prefixeAncien); return l ? { id: 'lettre', lettre: l, choisi: false } : { id: 'simple', choisi: false }; }
  const def = MODELES.find((m) => m.id === base.id) || {};
  const familles = {};
  for (const f of FAMILLES) { const v = lettresDe(estObjet(base.familles) ? base.familles[f] : ''); familles[f] = v || PREFIXES_FAMILLES[f]; }
  const comptes = {};
  if (estObjet(base.comptes)) for (const [u, v] of Object.entries(base.comptes)) { const l = lettresDe(v); if (/^\d{1,20}$/.test(String(u)) && l) comptes[String(u)] = l; }
  return { id: base.id, lettre: lettresDe(base.lettre) || def.lettre || '', mot: lettresDe(base.mot) || def.mot || '', zeros: def.zeros || 0, familles, comptes, choisi: true, at: typeof base.at === 'string' ? base.at : null };
}

// Le PRÉFIXE et le bourrage d'un N° neuf pour CET article. `article` : { uid, famille }. Rend { prefixe, zeros, annee } ou
// { refus } (préfixe interdit). Un compte sans préfixe choisi (modèle « compte ») ⇒ les chiffres (jamais deviné).
export function serieDe(modele, article = {}, { archive = 'B', maintenant = Date.now() } = {}) {
  const m = modele && modele.id ? modele : { id: 'simple' };
  let prefixe = '', zeros = m.zeros || 0, annee = null;
  if (m.id === 'lettre' || m.id === 'lettreZeros') prefixe = m.lettre;
  else if (m.id === 'bac') prefixe = m.mot;
  else if (m.id === 'categorie') { const f = FAMILLES.includes(article.famille) ? article.famille : 'autres'; prefixe = (m.familles && m.familles[f]) || PREFIXES_FAMILLES[f]; }
  else if (m.id === 'compte') prefixe = (m.comptes && m.comptes[String(article.uid || '')]) || '';
  else if (m.id === 'annee') { prefixe = m.lettre || 'Y'; annee = new Date(maintenant).getFullYear() % 100; zeros = 3; }
  if (prefixe) { const r = prefixeRefus(prefixe, archive); if (r) return { refus: r }; }
  return { prefixe, zeros, annee };
}

const bourrer = (n, z) => (z ? String(n).padStart(z, '0') : String(n));

// LE N° NEUF D'UN ARTICLE. `pris` : les clés `cleNum` de TOUT ce qui a été servi (pool, fiches, ventes, réservés). Rend
// { numero (la forme affichée), cle } — la clé est ajoutée à `pris` — ou { refus }. Jamais un trou : le plus haut de la
// série + 1 (l'année : au moins AA001, et toujours au-dessus du plus haut de la lettre).
export function numeroNeuf({ modele, article = {}, pris, archive = 'B', maintenant = Date.now() } = {}) {
  if (!(pris instanceof Set)) return { refus: 'pas-su' };
  const s = serieDe(modele, article, { archive, maintenant });
  if (s.refus) return { refus: s.refus };
  let haut = 0;
  for (const k0 of pris) {
    const k = cleNum(k0);
    if (!s.prefixe) { if (/^\d+$/.test(k)) haut = Math.max(haut, Number(k)); continue; }
    const x = /^([A-Z]{1,3})(\d+)$/.exec(k);
    if (x && x[1] === s.prefixe) haut = Math.max(haut, Number(x[2]));
  }
  let n = haut + 1;
  if (s.annee != null) n = Math.max(n, s.annee * 1000 + 1);
  const numero = s.annee != null && n < (s.annee + 1) * 1000 ? `${s.prefixe}${s.annee}-${String(n % 1000).padStart(3, '0')}` : s.prefixe + bourrer(n, s.zeros);
  const cle = cleNum(numero);
  if (!NUM_OK.test(cle) || pris.has(cle)) return { refus: 'forme' };
  pris.add(cle);
  return { numero, cle };
}

// L'aperçu d'un modèle (« ex. : A1, A2, A3 ») : la MÊME règle, sur un pool vide (ou le sien, `pris`).
export function exempleModele(modele, { archive = 'B', article = {}, pris = null, n = 3, maintenant = Date.now() } = {}) {
  const p = new Set(pris instanceof Set ? pris : []);
  const out = [];
  for (let i = 0; i < n; i++) { const r = numeroNeuf({ modele, article, pris: p, archive, maintenant }); if (r.refus) return { refus: r.refus, exemples: out }; out.push(r.numero); }
  return { refus: null, exemples: out };
}

// Ce que SON choix écrit : la clé `vrm_modele_numeros`, et (lettre, bac) l'ancien réglage `vrm_num_prefixe` pour que les autres
// numérotations (Vestiaire, ventes, autres sites) suivent la même série ; sinon le préfixe ancien est vidé (chiffres).
// Rend { ecritures: [{ cle, valeur }], refus }. Un refus n'écrit RIEN.
export function ecrituresModele(choix = {}, { archive = 'B', at = new Date().toISOString() } = {}) {
  if (!IDS_MODELES.includes(choix.id)) return { ecritures: [], refus: 'modele' };
  const m = lireModele({ ...choix, at });
  const aVerifier = [];
  if (m.id === 'lettre' || m.id === 'lettreZeros' || m.id === 'annee') aVerifier.push(m.lettre);
  if (m.id === 'bac') aVerifier.push(m.mot);
  if (m.id === 'categorie') aVerifier.push(...Object.values(m.familles));
  if (m.id === 'compte') aVerifier.push(...Object.values(m.comptes));
  for (const p of aVerifier) { const r = prefixeRefus(p, archive); if (r) return { ecritures: [], refus: r }; }
  if (m.id === 'categorie') { const vus = new Set(); for (const p of Object.values(m.familles)) { if (vus.has(p)) return { ecritures: [], refus: 'double' }; vus.add(p); } }
  if (m.id === 'compte') { const vus = new Set(); for (const p of Object.values(m.comptes)) { if (vus.has(p)) return { ecritures: [], refus: 'double' }; vus.add(p); } }
  const valeur = { id: m.id, at, ...(m.lettre && (m.id === 'lettre' || m.id === 'lettreZeros' || m.id === 'annee') ? { lettre: m.lettre } : {}), ...(m.id === 'bac' ? { mot: m.mot } : {}),
    ...(m.id === 'categorie' ? { familles: m.familles } : {}), ...(m.id === 'compte' ? { comptes: m.comptes } : {}) };
  const prefixeAncien = m.id === 'lettre' ? m.lettre : m.id === 'bac' ? m.mot : '';
  return { ecritures: [{ cle: CLE_MODELE, valeur }, { cle: 'vrm_num_prefixe', valeur: prefixeAncien }], refus: null };
}

// ── LE DÉPART : « Tu veux commencer avec l'étiquetage VRM ? » ────────────────────────────────────────────────────────
// `depart` : la clé `vrm_etiquetage_depart` ({ choix: 'oui' | 'plus-tard', at, arrivee }) ; `poolVide` : aucun N° jamais donné.
export function lireDepart(brut) {
  const o = estObjet(brut) ? brut : {};
  return { choix: o.choix === 'oui' || o.choix === 'plus-tard' ? o.choix : null, at: typeof o.at === 'string' ? o.at : null, arrivee: typeof o.arrivee === 'string' ? o.arrivee : null };
}
const ms = (v) => { if (v == null || v === '') return null; const n = typeof v === 'number' ? v : Date.parse(v); return Number.isFinite(n) ? (n < 1e12 ? n * 1000 : n) : null; };

// La question se pose-t-elle ? Offre avec la numérotation (`droit`, la porte `numerosVrm`), jamais répondue, aucun N° jamais
// donné (un vendeur qui numérote déjà ne la voit pas), au moins un article présent sans N°, VRM numérote (pas « moi »).
export function departAPoser({ droit, depart, poolVide, sansNumero, moi = false } = {}) {
  if (droit !== true || moi === true || poolVide !== true) return false;
  if (lireDepart(depart).choix) return false;
  return Number.isInteger(sansNumero) && sansNumero > 0;
}

// Un article déjà là À L'ARRIVÉE attend SA réponse : rien ne lui est donné tant qu'il n'a pas dit « Oui ». Un article publié
// APRÈS l'arrivée reçoit son N° tout seul (« un numéro dans tous les cas »). Rend true = retenu (aucun N° neuf ce passage).
//   · « Oui » ⇒ jamais retenu ;
//   · « Plus tard » ⇒ retenus : ceux d'avant l'arrivée (ou sans date) ;
//   · pas de réponse, arrivée notée ⇒ ceux d'avant l'arrivée (ou sans date) ;
//   · pas de réponse, pas d'arrivée : retenus seulement si aucun N° n'a jamais été donné (un vendeur qui numérote déjà : rien).
export function retenuDepart({ depart, poolVide, creeMs } = {}) {
  const d = lireDepart(depart);
  if (d.choix === 'oui') return false;
  const arr = ms(d.arrivee) ?? (d.choix === 'plus-tard' ? ms(d.at) : null);
  const t = ms(creeMs);
  if (arr != null) return t == null || t <= arr;
  if (d.choix === 'plus-tard') return true;
  return poolVide === true;
}

// Ce que SA réponse écrit (une seule clé). `oui` : true = Oui, false = Plus tard.
export const reponseDepart = (oui, avant = null, at = new Date().toISOString()) => {
  const d = lireDepart(avant);
  return { choix: oui === true ? 'oui' : 'plus-tard', at, arrivee: d.arrivee || at };
};
// L'arrivée, notée UNE fois quand la question se montre (aucun N° : seulement la borne « déjà là »).
export const arriveeDepart = (avant = null, at = new Date().toISOString()) => { const d = lireDepart(avant); return d.arrivee ? null : { ...(estObjet(avant) ? avant : {}), arrivee: at }; };

// L'ORDRE du départ (et de toute numérotation d'un coup) : du plus ancien au plus récent (date de mise en ligne), puis par
// compte, puis par identifiant — stable, dit à l'écran. `articles` : [{ id, uid, creeMs }].
export function ordreDepart(articles) {
  return [...(Array.isArray(articles) ? articles : [])].sort((a, b) => {
    const ta = ms(a && a.creeMs), tb = ms(b && b.creeMs);
    if (ta !== tb) return (ta == null ? Infinity : ta) - (tb == null ? Infinity : tb);
    const ua = String((a && a.uid) || ''), ub = String((b && b.uid) || '');
    if (ua !== ub) return ua.localeCompare(ub, 'fr', { numeric: true });
    return String((a && a.id) || '').localeCompare(String((b && b.id) || ''), 'fr', { numeric: true });
  });
}

// ── LE N° TAPÉ À LA MAIN (toucher l'emplacement N° d'un article) ─────────────────────────────────────────────────────
// `servis` : Set des clés jamais redonnées (pool + toutes les fiches + ventes) ; `porteurs(cle)` : l'identifiant d'un AUTRE
// article qui porte cette clé ('' sinon) ; `actuel` : le N° de CET article (le retaper ne change rien).
// Rend { ok: true, numero, cle } ou { ok: false, refus: 'vide' | 'forme' | 'archive' | 'doublon' | 'servi' | 'meme' }.
export function numeroManuel({ saisie, actuel = '', servis, porteurs = () => '', archive = 'B' } = {}) {
  const brut = String(saisie == null ? '' : saisie).trim().toUpperCase();
  if (!brut) return { ok: false, refus: 'vide' };
  const cle = cleNum(brut);
  if (!NUM_OK.test(cle)) return { ok: false, refus: 'forme' };
  if (actuel && cleNum(actuel) === cle) return { ok: false, refus: 'meme' };
  const pre = (/^[A-Z]*/.exec(cle) || [''])[0];
  if (pre && lettresDe(archive) && pre === lettresDe(archive)) return { ok: false, refus: 'archive' };
  if (porteurs(cle)) return { ok: false, refus: 'doublon' };
  if (servis instanceof Set && servis.has(cle)) return { ok: false, refus: 'servi' };
  return { ok: true, numero: brut.replace(/\s+/g, ''), cle };
}
