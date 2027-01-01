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
// (27 déc.) un dépôt au journal « Ce que l'IA a fait » (action `journal`) : ce que Chrome a écrit, ou `effacer`.
export const deposerJournalIa = (corps, { fetcher, entetes } = {}) => appeler({ action: 'journal', ...corps }, { fetcher, entetes });
export async function etatEnLigne({ fetcher, entetes } = {}) {
  const j = await appeler({ action: 'etat' }, { fetcher, entetes });
  return j && j.ok === true ? j : null;
}
// Le texte du compteur : « 12/25 ce mois » · « jusqu’à N par mois » · « — » (pas su) · '' (pas d'IA en ligne).
export function texteCompteur(etat, tr = (k, v) => k) {
  if (etat == null) return '—';
  if (!etat.actif) return '';
  // (23 déc.) jamais « illimité » : le vrai plafond par mois (le serveur n'envoie plus `illimite`, gardé pour un ancien état).
  if (etat.illimite) return tr('iaEnLigne.illimite', { a: Number((etat.annonces || {}).total) || 2000, r: Number((etat.reponses || {}).total) || 20000 });
  const a = etat.annonces || {};
  // (23 déc., essentiel-leger) 9,99 € : « 7 annonces IA offertes ce mois-ci » (ce qui RESTE).
  if (etat.offertes) return tr('iaEnLigne.offertes', { n: Math.max(0, (Number(a.total) || 0) - (Number(a.utilise) || 0)) });
  return tr('iaEnLigne.compteur', { n: Number(a.utilise) || 0, total: Number(a.total) || 0 });
}
// (24 déc.) LES ANNONCES OFFERTES PAR L'IA DE CHROME (9,99 €) : avant d'ouvrir la session de Chrome, l'app PREND la place dans le
// MÊME compteur que l'IA en ligne (route, action « chrome » : rien n'est envoyé au modèle, coût 0). Rend la réponse du serveur
// ({ ok, credit, utilise, total } ou { ok: false, raison }) ; réseau ou réponse illisible ⇒ { ok: false, raison: 'pas-su' }.
export async function prendreChrome({ sorte = 'annonce', article = '', generation, fetcher, entetes } = {}) {
  return appeler({ action: 'chrome', sorte, article: court(article, 120), generation }, { fetcher, entetes });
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
// (23 déc., essentiel-leger) « brouillon:<id> » : l'article en création (id du brouillon, 8 à 40 lettres ou chiffres) — le
// serveur regroupe au plus 5 générations par crédit (api/_lib/ia-en-ligne.js `IA_GENERATIONS_BROUILLON`).
export const RE_CONVERSATION = /^(?:\d{1,15}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i;
export function identiteArticle({ numero = null, annonce = null, conversation = null, brouillon = null } = {}) {
  const n = court(numero, 20).toUpperCase().replace(/[\s\-_.]/g, '');
  if (n && /^[A-Z]{0,3}\d{1,7}$/.test(n)) return 'num:' + n;
  const a = court(annonce, 20); if (/^\d{1,15}$/.test(a)) return 'annonce:' + a;
  const c = court(conversation, 40).toLowerCase(); if (RE_CONVERSATION.test(c)) return 'conv:' + c;   // (27 déc.) n° OU uuid (nouvelle messagerie)
  const b = court(brouillon, 40); if (/^[a-z0-9_-]{8,40}$/i.test(b)) return 'brouillon:' + b;
  return '';
}
export const SORTES_EN_LIGNE = Object.freeze(['annonce', 'categorie', 'prix', 'reponse']);   // (24 déc.) « prix » : src/publier/prixIA.js

// L'API « comme Chrome », servie par l'IA en ligne. `sorte` : 'annonce' | 'categorie' | 'reponse' (la CONSIGNE est celle
// du serveur pour cette sorte : les `initialPrompts` système ne partent PAS) ; `article` : `identiteArticle(...)` ;
// `contexte`, `memoire` : ceux de l'agent des réponses (bornés au serveur).
// `prompt` rejette sur un refus (quota, panne) comme l'API de Chrome : l'appelant passe alors aux règles.
export function apiEnLigne({ sorte = 'annonce', article, contexte = null, memoire = null, fetcher, entetes, surRefus = null, generation: donnee = null, etatMode = 'normal' } = {}) {
  const id = court(article, 120);
  const s = SORTES_EN_LIGNE.includes(sorte) ? sorte : 'annonce';
  return {
    availability: async () => 'available',
    async create() {
      // (27 déc.) `generation` donnée : plusieurs questions pour UNE réponse (lire le montant, puis écrire) ⇒ UN crédit.
      const generation = donnee || nouvelleGeneration();
      return {
        vrmTemoin: true,   // (27 déc.) notée au journal de l'IA par le SERVEUR (ia-journal.js) : le navigateur ne la redit pas
        async prompt(entree, { responseConstraint = null } = {}) {
          const { texte, images } = await aplatir(entree);
          const j = await appeler({ action: 'demande', sorte: s, article: id, generation, texte, images: s !== 'reponse' ? images : [], schema: responseConstraint || null, contexte, memoire, ...(s === 'annonce' && etatMode !== 'normal' ? { etatMode } : {}) }, { fetcher, entetes });
          if (!j || j.ok !== true || typeof j.texte !== 'string') { if (surRefus) { try { surRefus(j); } catch (_) {} } throw new Error((j && j.raison) || 'pas-su'); }
          return j.texte;
        },
        destroy() {},
      };
    },
  };
}

// (31 déc.) L'ANNONCE COMPLÈTE (`schemaAnnonce`, `validerAnnonce`, `genererAnnonce`…) : src/iaEnLigneAnnonce.js, chargée avec l'atelier seulement.
