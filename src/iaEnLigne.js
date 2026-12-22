// ════════════════════════════════════════════════════════════════════════════
//  L'IA EN LIGNE — L'INTERFACE DE L'APP (22 déc. 2026, lot ia-en-ligne)
//  Julien (22 déc., décision finale) : l'IA de Chrome reste gratuite et illimitée partout ; l'IA EN LIGNE (plus forte,
//  sur téléphone et sur tout navigateur) est comprise dans Tout VRM (25 annonces, 500 réponses par mois) et Illimité
//  (sans limite affichée). La route : api/ai.js?mode=en-ligne (api/_lib/ia-en-ligne.js) — toutes les gardes y sont.
//  ICI : aucune clé, aucun secret ; seulement le jeton de SA session VRM, passé par l'appelant (`entetes`).
//
//  · `choisirMoteur` (src/iaNavigateur.js) : Chrome s'il est là (gratuit), sinon l'IA en ligne si elle est active, sinon
//    les règles.
//  · `etatEnLigne()` : ce que l'app affiche (« 12/25 ce mois », « Illimité ») — `null` = pas su (jamais « 0 »).
//  · `apiEnLigne({ sorte, article })` : un objet qui a la FORME de l'API Prompt de Chrome (`availability`, `create`,
//    `session.prompt(entree, { responseConstraint })`, `destroy`) : les modules qui parlent à l'IA de Chrome
//    (catégorie cran par cran, iaPublier, réponses aux acheteurs) s'y branchent SANS changer une ligne, et leur sortie
//    passe par LEURS validations (valeurs du catalogue seulement, filtre « n'invente rien », plancher intouchable). Une
//    session = UNE génération (1 crédit pour les 3 premières d'un même article ce mois, côté serveur).
//  · `genererAnnonce()` : TOUT en une génération — `titre`, `description`, `hashtags`, `motsCles`, `categorie`,
//    `marque`, `taille`, `etat`, `couleurs`, `matiere`, et les `retouches` photo — validé par `validerAnnonce` (valeurs des
//    listes du site seulement, 5 à 10 mots-clés, jamais une AUTRE marque que celle de l'article). Sert aussi à qui
//    publie À LA MAIN (copier-coller) : la génération compte, publiée ou non.
// ════════════════════════════════════════════════════════════════════════════

export const ROUTE_EN_LIGNE = '/api/ai?mode=en-ligne';
const court = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

async function appeler(corps, { fetcher, entetes }) {
  const f = fetcher || (typeof fetch === 'function' ? fetch : null);
  if (!f) return { ok: false, raison: 'pas-su' };
  try {
    const r = await f(ROUTE_EN_LIGNE, { method: 'POST', cache: 'no-store', headers: { ...(typeof entetes === 'function' ? entetes() : (entetes || {})), 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
    const j = r ? await r.json().catch(() => null) : null;
    if (j && typeof j === 'object') return j;
    return { ok: false, raison: 'pas-su' };
  } catch (_) { return { ok: false, raison: 'pas-su' }; }
}

// L'état du mois. Rend { actif, illimite, annonces?, reponses?, branche } ou `null` (pas su).
export async function etatEnLigne({ fetcher, entetes } = {}) {
  const j = await appeler({ action: 'etat' }, { fetcher, entetes });
  return j && j.ok === true ? j : null;
}
// Le texte du compteur : « 12/25 ce mois » · « Illimité » · « — » (pas su) · '' (pas d'IA en ligne).
export function texteCompteur(etat, tr = (k, v) => k) {
  if (etat == null) return '—';
  if (!etat.actif) return '';
  if (etat.illimite) return tr('iaEnLigne.illimite');
  const a = etat.annonces || {};
  return tr('iaEnLigne.compteur', { n: Number(a.utilise) || 0, total: Number(a.total) || 0 });
}
export const enLigneActive = (etat) => !!(etat && etat.ok === true && etat.actif === true && etat.branche === true);

// Un identifiant de génération (une session).
export function nouvelleGeneration() {
  const a = new Uint8Array(12);
  try { (globalThis.crypto || {}).getRandomValues(a); } catch (_) { for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256); }
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}

// Une image (Blob, ImageBitmap, canvas, ou déjà « data:… ») ⇒ base64 JPEG de 768 px au plus (moins de jetons, moins cher).
export async function versBase64(image, { cote = 768 } = {}) {
  if (typeof image === 'string') return image.replace(/^data:image\/[a-z]+;base64,/i, '');
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return null;
  try {
    const bm = image && typeof image.width === 'number' && typeof image.close === 'function' ? image : await createImageBitmap(image);
    const k = Math.min(1, cote / Math.max(bm.width, bm.height));
    const c = document.createElement('canvas'); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
    c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82).replace(/^data:image\/jpeg;base64,/, '');
  } catch (_) { return null; }
}

// L'entrée de l'API Prompt (texte, ou [{ role, content: [{ type, value }] }]) ⇒ { texte, images }.
async function aplatir(entree) {
  if (typeof entree === 'string') return { texte: entree, images: [] };
  const l = Array.isArray(entree) ? entree : [];
  const textes = [], images = [];
  for (const m of l) for (const c of (m && Array.isArray(m.content) ? m.content : [])) {
    if (c && c.type === 'text') textes.push(String(c.value || ''));
    else if (c && c.type === 'image' && images.length < 6) { const b = await versBase64(c.value); if (b) images.push(b); }
  }
  return { texte: textes.join('\n'), images };
}

// (22 déc., revue) L'IDENTITÉ d'un article pour le serveur, qui la VÉRIFIE chez CE vendeur : « num:B125 » (son N° VRM),
// « annonce:123456 » (une annonce Vinted lue par VRM), « conv:987654 » (une conversation, pour une réponse). Tout autre
// identifiant reste permis mais vaut « inconnu » : 1 crédit par demande, sans regroupement. '' si rien de sûr.
export function identiteArticle({ numero = null, annonce = null, conversation = null } = {}) {
  const n = court(numero, 20).toUpperCase().replace(/[\s\-_.]/g, '');
  if (n && /^[A-Z]{0,3}\d{1,7}$/.test(n)) return 'num:' + n;
  const a = court(annonce, 20); if (/^\d{1,15}$/.test(a)) return 'annonce:' + a;
  const c = court(conversation, 20); if (/^\d{1,15}$/.test(c)) return 'conv:' + c;
  return '';
}
export const SORTES_EN_LIGNE = Object.freeze(['annonce', 'categorie', 'reponse']);

// L'API « comme Chrome », servie par l'IA en ligne. `sorte` : 'annonce' | 'categorie' | 'reponse' (la CONSIGNE est celle
// du serveur pour cette sorte : les `initialPrompts` système ne partent PAS) ; `article` : `identiteArticle(...)` ;
// `contexte`, `memoire` : ceux de l'agent des réponses (bornés au serveur).
// `prompt` rejette sur un refus (quota, panne) comme l'API de Chrome : l'appelant passe alors aux règles.
export function apiEnLigne({ sorte = 'annonce', article, contexte = null, memoire = null, fetcher, entetes, surRefus = null } = {}) {
  const id = court(article, 120);
  const s = SORTES_EN_LIGNE.includes(sorte) ? sorte : 'annonce';
  return {
    availability: async () => 'available',
    async create() {
      const generation = nouvelleGeneration();
      return {
        async prompt(entree, { responseConstraint = null } = {}) {
          const { texte, images } = await aplatir(entree);
          const j = await appeler({ action: 'demande', sorte: s, article: id, generation, texte, images: s !== 'reponse' ? images : [], schema: responseConstraint || null, contexte, memoire }, { fetcher, entetes });
          if (!j || j.ok !== true || typeof j.texte !== 'string') { if (surRefus) { try { surRefus(j); } catch (_) {} } throw new Error((j && j.raison) || 'pas-su'); }
          return j.texte;
        },
        destroy() {},
      };
    },
  };
}

// ── L'ANNONCE COMPLÈTE EN UNE GÉNÉRATION ─────────────────────────────────────────────────────────────────────────────
// `catalogue` : les listes du SITE pour cet article — { categories: [nom], marques: [nom], tailles: [nom], etats: [nom],
// couleurs: [nom], matieres: [nom] } (les mêmes listes que les modules de l'IA de Chrome). Une liste absente ⇒ le champ
// reste vide (jamais un texte libre qui deviendrait une valeur du site).
export const MOTS_CLES_MIN = 5, MOTS_CLES_MAX = 10;
const enumOuTexte = (l) => (Array.isArray(l) && l.length && l.length <= 200 ? { type: 'string', enum: [...l.map((x) => court(x, 80)), ''] } : { type: 'string' });
export function schemaAnnonce(catalogue = {}, nPhotos = 0) {
  const c = catalogue || {};
  return {
    type: 'object',
    properties: {
      titre: { type: 'string' }, description: { type: 'string' },
      hashtags: { type: 'array', items: { type: 'string' }, maxItems: MOTS_CLES_MAX },
      motsCles: { type: 'array', items: { type: 'string' }, maxItems: MOTS_CLES_MAX },
      categorie: enumOuTexte(c.categories), marque: enumOuTexte(c.marques), taille: enumOuTexte(c.tailles), etat: enumOuTexte(c.etats),
      couleurs: { type: 'array', items: enumOuTexte(c.couleurs), maxItems: 2 }, matiere: enumOuTexte(c.matieres),
      retouches: { type: 'array', maxItems: Math.max(0, Math.min(6, nPhotos)), items: { type: 'object', properties: {
        photo: { type: 'integer' }, luminosite: { type: 'number' }, contraste: { type: 'number' }, saturation: { type: 'number' },
        rotation: { type: 'integer', enum: [0, 90, 180, 270] } }, required: ['photo'] } },
    },
    required: ['titre', 'description', 'hashtags', 'motsCles'],
  };
}
// La consigne vit sur le SERVEUR (api/_lib/ia-en-ligne.js `IA_CONSIGNES.annonce`) ; ce texte n'est plus envoyé. Gardé
// pour l'IA de Chrome (même tâche, même règle). (22 déc., train ext 12) En anglais, comme celles de Publier (src/publier/iaPublier.js, train ext 11) ; l'annonce, elle,
// est écrite EN FRANÇAIS et les valeurs des listes sont copiées telles quelles (libellés de Vinted, en français).
export const CONSIGNE_ANNONCE = 'You write the listing of a second-hand item for Vinted France from its photos and what the seller says about it. Write the title, description, hashtags and keywords in French. '
  + 'Short, precise title (brand, model, size if certain). Honest description, 3 to 6 sentences, no price, no shipping time, no promise of authenticity or of a condition you cannot see. '
  + 'Hashtags and keywords: 5 to 10 each, the words buyers really type (e.g. "pull col rond"), NEVER a brand other than the item\'s. '
  + 'For category, brand, size, condition, colours and material: ONLY a value copied word for word from the given lists, otherwise an empty string. '
  + 'Retouching: for each photo, a gentle correction of brightness, contrast, saturation (from -0.3 to 0.3) and the rotation that straightens it; never anything that hides a flaw.';

const dansListe = (v, l) => { if (!Array.isArray(l) || !l.length) return ''; const k = norm(v); const t = l.find((x) => norm(x) === k); return t ? String(t) : ''; };
const borne = (x) => { const n = Number(x); return Number.isFinite(n) ? Math.max(-0.3, Math.min(0.3, Math.round(n * 100) / 100)) : 0; };
// La sortie VALIDÉE. Rend l'objet propre, ou `null` (pas un objet).
export function validerAnnonce(o, catalogue = {}, { nPhotos = 0 } = {}) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const c = catalogue || {};
  const marque = dansListe(o.marque, c.marques);
  const autresMarques = (Array.isArray(c.marques) ? c.marques : []).map(norm).filter((m) => m && m.length >= 2 && m !== norm(marque));
  const sansAutreMarque = (t) => { const k = ' ' + norm(t) + ' '; return !autresMarques.some((m) => k.includes(' ' + m + ' ')); };
  const sur = (t) => !/https?:\/\/|www\.|@[a-z0-9-]+\.[a-z]{2,}|\b0[67](?:[\s.-]?\d{2}){4}\b|[{}<>]/i.test(t);
  const mots = (l, prefixe) => {
    const vus = new Set(); const out = [];
    for (const x of Array.isArray(l) ? l : []) {
      let t = court(x, 40).replace(/^#+/, '');
      if (!t || !sur(t) || !sansAutreMarque(t)) continue;
      const k = norm(t); if (vus.has(k)) continue; vus.add(k);
      out.push(prefixe ? '#' + t.replace(/\s+/g, '') : t);
      if (out.length >= MOTS_CLES_MAX) break;
    }
    return out.length >= MOTS_CLES_MIN ? out : [];
  };
  const titre = court(o.titre, 100), description = String(o.description == null ? '' : o.description).trim().slice(0, 2000);
  const retouches = [];
  for (const r of Array.isArray(o.retouches) ? o.retouches : []) {
    const p = Number(r && r.photo);
    if (!Number.isInteger(p) || p < 0 || p >= nPhotos || retouches.some((x) => x.photo === p)) continue;
    retouches.push({ photo: p, luminosite: borne(r.luminosite), contraste: borne(r.contraste), saturation: borne(r.saturation), rotation: [0, 90, 180, 270].includes(r.rotation) ? r.rotation : 0 });
  }
  return {
    titre: sur(titre) && sansAutreMarque(titre.replace(new RegExp(marque.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), '')) ? titre : '',
    description: sur(description) ? description : '',
    hashtags: mots(o.hashtags, true), motsCles: mots(o.motsCles, false),
    categorie: dansListe(o.categorie, c.categories), marque, taille: dansListe(o.taille, c.tailles), etat: dansListe(o.etat, c.etats),
    couleurs: (Array.isArray(o.couleurs) ? o.couleurs : []).map((x) => dansListe(x, c.couleurs)).filter(Boolean).slice(0, 2),
    matiere: dansListe(o.matiere, c.matieres), retouches,
  };
}
// Une retouche ⇒ le filtre CSS / canvas (`ctx.filter`) qui l'applique ; l'original reste toujours gardé par l'appelant.
export function filtreRetouche(r) {
  if (!r) return 'none';
  return `brightness(${(1 + borne(r.luminosite)).toFixed(2)}) contrast(${(1 + borne(r.contraste)).toFixed(2)}) saturate(${(1 + borne(r.saturation)).toFixed(2)})`;
}

// TOUT, en une génération. Rend { ok: true, annonce } ou { ok: false, raison } (raison du serveur : 'quota',
// 'usage-inhabituel', 'non-abonne', 'pas-branche', 'pas-su'…).
export async function genererAnnonce({ article, images = [], texte = '', catalogue = {}, fetcher, entetes } = {}) {
  let refus = null;
  const api = apiEnLigne({ sorte: 'annonce', article, fetcher, entetes, surRefus: (j) => { refus = j; } });
  const s = await api.create();
  const n = Math.min(6, Array.isArray(images) ? images.length : 0);
  const entree = [{ role: 'user', content: [{ type: 'text', value: 'Ce qu’en dit le vendeur : ' + (court(texte, 1500) || '(rien)') }, ...images.slice(0, 6).map((b) => ({ type: 'image', value: b }))] }];
  let sortie;
  try { sortie = await s.prompt(entree, { responseConstraint: schemaAnnonce(catalogue, n) }); }
  catch (_) { return { ok: false, raison: (refus && refus.raison) || 'pas-su' }; }
  let o = null; try { const a = sortie.indexOf('{'), b = sortie.lastIndexOf('}'); o = a >= 0 && b > a ? JSON.parse(sortie.slice(a, b + 1)) : null; } catch (_) { o = null; }
  const annonce = validerAnnonce(o, catalogue, { nPhotos: n });
  return annonce ? { ok: true, annonce } : { ok: false, raison: 'forme' };
}
