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
// (22 déc., annonce-complete, revue) La mise en forme et les filtres sont ceux de l'annonce Vinted (src/publier/annonceVinted.js) :
// la voie en ligne ne fournit que des champs BRUTS ; le titre, la description et les mots-clés sortent de LÀ.
import { titreVinted, problemesDescription, problemesMotsCles, MOTS_CLES_MIN as MIN_AV, MOTS_CLES_MAX as MAX_AV } from './publier/annonceVinted.js';
import { filtrerDefauts, defautsProposes, typesDefaut } from './publier/defauts.js';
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

// ── L'ANNONCE COMPLÈTE EN UNE GÉNÉRATION ─────────────────────────────────────────────────────────────────────────────
// `catalogue` : les listes du SITE pour cet article — { categories: [nom], marques: [nom], tailles: [nom], etats: [nom],
// couleurs: [nom], matieres: [nom] } (les mêmes listes que les modules de l'IA de Chrome). Une liste absente ⇒ le champ
// reste vide (jamais un texte libre qui deviendrait une valeur du site).
export const MOTS_CLES_MIN = 5, MOTS_CLES_MAX = 10;
// (22 déc., coût) Une liste n'entre en « enum » que courte (≤ 2 500 caractères : le schéma entier reste sous la borne de 12 000 du
// serveur et coûte peu de jetons) ; sinon une chaîne, VALIDÉE ensuite contre la liste complète (`dansListe`).
const enumOuTexte = (l) => (Array.isArray(l) && l.length && l.length <= 200 && l.reduce((n, x) => n + String(x).length + 3, 0) <= 2500 ? { type: 'string', enum: [...l.map((x) => court(x, 80)), ''] } : { type: 'string' });
// (22 déc., coût — demande de Julien) UNE requête par annonce : tout en JSON strict, les champs listés seulement (ni hashtags en
// double, ni retouches : les photos sont redressées SUR l'appareil). Les défauts VUS portent leur photo ; les règles de VRM font
// ensuite toutes les vérifications (défaut inventé, catalogue, marque, prix depuis SES ventes — jamais le modèle).
export const PHOTOS_EN_LIGNE = 4;
export function schemaAnnonce(catalogue = {}, nPhotos = 0, mode = 'normal') {
  const c = catalogue || {};
  return {
    type: 'object',
    properties: {
      titre: { type: 'string', maxLength: 100 }, description: { type: 'string', maxLength: 1200 },
      motsCles: { type: 'array', items: { type: 'string', maxLength: 40 }, maxItems: MOTS_CLES_MAX },
      categorie: enumOuTexte(c.categories), marque: enumOuTexte(c.marques), taille: enumOuTexte(c.tailles), etat: enumOuTexte(c.etats),
      couleurs: { type: 'array', items: enumOuTexte(c.couleurs), maxItems: 2 }, matiere: enumOuTexte(c.matieres),
      defautsVus: { type: 'array', maxItems: 4, items: { type: 'object', properties: { type: { type: 'string', enum: [...typesDefaut(mode)] }, phrase: { type: 'string', maxLength: 90 },
        confiance: { type: 'number', minimum: 0, maximum: 1 }, photo: { type: 'integer', minimum: 0, maximum: Math.max(0, nPhotos - 1) } }, required: ['type', 'phrase', 'confiance', 'photo'] } },
      // (22 déc. soir, décision de Julien) l'ESTIMATION de l'IA (règle 3 du prix, src/publier/prixDepart.js) : « à vérifier », jamais seule
      // pour une publication autonome ; 0 = pas sûr.
      prixEstime: { type: 'integer', minimum: 0, maximum: 5000 },
    },
    required: ['titre', 'description', 'motsCles', 'categorie', 'marque', 'taille', 'etat'],
  };
}
// La consigne vit sur le SERVEUR (api/_lib/ia-en-ligne.js `IA_CONSIGNES.annonce`) ; ce texte n'est plus envoyé. Gardé
// pour l'IA de Chrome (même tâche, même règle).
export { CONSIGNE_ANNONCE } from './ia/consignesModele.js';
import { TEXTE_PHOTOS_SEULES } from './ia/consignesModele.js';

const dansListe = (v, l) => { if (!Array.isArray(l) || !l.length) return ''; const k = norm(v); const t = l.find((x) => norm(x) === k); return t ? String(t) : ''; };
const borne = (x) => { const n = Number(x); return Number.isFinite(n) ? Math.max(-0.3, Math.min(0.3, Math.round(n * 100) / 100)) : 0; };
// La sortie VALIDÉE. Rend l'objet propre, ou `null` (pas un objet).
export function validerAnnonce(o, catalogue = {}, { nPhotos = 0, mode = 'normal' } = {}) {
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
  // Les champs des listes d'abord ; puis le titre FAIT par titreVinted (jamais le titre libre du modèle), la description gardée
  // seulement si problemesDescription n'y trouve rien (rien d'inventé, aucun « # », aucun prix), les mots-clés en minuscules,
  // SANS « # » (choix documenté : la recherche de Vinted lit le texte, « # » coupe les expressions), filtrés par problemesMotsCles.
  const champs = { categorie: dansListe(o.categorie, c.categories), marque, taille: Array.isArray(c.tailles) && c.tailles.length ? dansListe(o.taille, c.tailles) : (/^[A-Za-z0-9 ,./-]{1,8}$/.test(court(o.taille, 12)) ? court(o.taille, 8).toUpperCase() : ''), etat: dansListe(o.etat, c.etats),   // taille sans grille lue : courte, vérifiée ensuite par la double lecture
   
    couleurs: (Array.isArray(o.couleurs) ? o.couleurs : []).map((x) => dansListe(x, c.couleurs)).filter(Boolean).slice(0, 2), matiere: dansListe(o.matiere, c.matieres) };
  const fiche = { marque: champs.marque, categorie: champs.categorie, taille: champs.taille, etat: champs.etat, couleur: champs.couleurs[0] || '', couleur2: champs.couleurs[1] || '', matiere: champs.matiere };
  const ctxAv = { marques: Array.isArray(c.marques) ? Object.fromEntries(c.marques.map((m, i) => [i + 1, m])) : null };
  const sansDefaut = filtrerDefauts(description, []);   // aucun défaut d'une IA n'entre sans SON toucher (src/publier/defauts.js)
  const desc = sur(sansDefaut) && !problemesDescription(sansDefaut, fiche, ctxAv).length ? sansDefaut : '';
  const brutsMots = [...mots(o.motsCles, false), ...mots(o.hashtags, false)].map((m) => m.toLowerCase());
  const garde = []; for (const m of brutsMots) { if (garde.includes(m) || garde.length >= MAX_AV) continue; if (!problemesMotsCles([...garde, m], { fiche, marqueSure: !!marque, ctx: ctxAv }).length) garde.push(m); }
  const motsCles = garde.length >= MIN_AV ? garde : [];
  return {
    titre: titreVinted(fiche), description: desc,
    hashtags: motsCles, motsCles,
    ...champs, retouches,
    defautsVus: defautsProposes(o.defautsVus, nPhotos, mode),
    prixEstime: Number.isInteger(o.prixEstime) && o.prixEstime >= 1 && o.prixEstime <= 5000 ? o.prixEstime : null,   // règle 3 du prix : « à vérifier »   // seulement nets, confiance ≥ 0,8, sur une photo envoyée ; jamais écrits sans « Garder »
  };
}
// Une retouche ⇒ le filtre CSS / canvas (`ctx.filter`) qui l'applique ; l'original reste toujours gardé par l'appelant.
export function filtreRetouche(r) {
  if (!r) return 'none';
  return `brightness(${(1 + borne(r.luminosite)).toFixed(2)}) contrast(${(1 + borne(r.contraste)).toFixed(2)}) saturate(${(1 + borne(r.saturation)).toFixed(2)})`;
}

// TOUT, en une génération. Rend { ok: true, annonce } ou { ok: false, raison } (raison du serveur : 'quota',
// 'usage-inhabituel', 'non-abonne', 'pas-branche', 'pas-su'…).
export async function genererAnnonce({ article, images = [], texte = '', catalogue = {}, fetcher, entetes, etatMode = 'normal' } = {}) {
  let refus = null;
  // (27 déc.) `etatMode` : SON choix sur l'état, une valeur fermée — la phrase de la consigne est celle du SERVEUR.
  const api = apiEnLigne({ sorte: 'annonce', article, fetcher, entetes, etatMode, surRefus: (j) => { refus = j; } });
  const s = await api.create();
  // Au plus PHOTOS_EN_LIGNE photos de 768 px (la couverture, les suivantes, et la DERNIÈRE — souvent l'étiquette) : 768 px sur le
  // grand côté = une seule tuile d'image chez Gemini (258 jetons) et assez pour lire une étiquette.
  const l = Array.isArray(images) ? images : [];
  const choisies = l.length <= PHOTOS_EN_LIGNE ? l : [...l.slice(0, PHOTOS_EN_LIGNE - 1), l[l.length - 1]];
  const n = choisies.length;
  // (22 déc., banc ia-qualite) Le vendeur n'a RIEN écrit (une annonce faite des seules photos) : la route serveur refuse un texte
  // vide (400 « taille », lireDemande) — mesuré par scripts/ia-qualite (a02, a12) : l'annonce ne se faisait jamais. Le texte dit
  // alors ce fait, et rien d'autre (aucune consigne).
  const entree = [{ role: 'user', content: [{ type: 'text', value: (court(texte, 1500) || TEXTE_PHOTOS_SEULES) }, ...choisies.map((b) => ({ type: 'image', value: b }))] }];
  let sortie;
  try { sortie = await s.prompt(entree, { responseConstraint: schemaAnnonce(catalogue, n, etatMode) }); }
  catch (_) { return { ok: false, raison: (refus && refus.raison) || 'pas-su' }; }
  let o = null; try { const a = sortie.indexOf('{'), b = sortie.lastIndexOf('}'); o = a >= 0 && b > a ? JSON.parse(sortie.slice(a, b + 1)) : null; } catch (_) { o = null; }
  const annonce = validerAnnonce(o, catalogue, { nPhotos: n, mode: etatMode });
  if (!annonce) return { ok: false, raison: 'forme' };
  // (27 déc.) La dernière photo envoyée (l'étiquette) est la DERNIÈRE de l'article, pas la 4e : « à regarder · photo N » dit la vraie.
  if (l.length > n) annonce.defautsVus = annonce.defautsVus.map((d) => (d.photo === n - 1 ? { ...d, photo: l.length - 1 } : d));
  // (22 déc., coût) LA 2e REQUÊTE, et elle seule : sur la MÊME génération (aucun crédit de plus, le serveur en refuse une 3e),
  // seulement si un champ obligatoire est resté vide, et seulement quand IL la demande (`completer()`, appelée par SON toucher).
  // Elle ne demande QUE les champs manquants, sans photo renvoyée si le texte suffit : les photos repartent (le modèle doit voir).
  const manquants = champsManquants(annonce);
  let utilisee = false;
  const completer = async ({ dejaLa = {} } = {}) => {
    const reste = champsManquants({ ...annonce, ...Object.fromEntries(Object.entries(dejaLa || {}).filter(([, x]) => String(x || '').trim())) });
    if (utilisee || !reste.length) return null;
    utilisee = true;
    const complet = schemaAnnonce(catalogue, n);
    const schema = { type: 'object', properties: Object.fromEntries(reste.map((k) => [k, complet.properties[k]])), required: reste };
    let s2;
    try { s2 = await s.prompt([{ role: 'user', content: [{ type: 'text', value: 'Champs manquants : ' + reste.join(', ') }, ...choisies.map((b) => ({ type: 'image', value: b }))] }], { responseConstraint: schema }); }
    catch (_) { return null; }
    let o2 = null; try { const a = s2.indexOf('{'), b = s2.lastIndexOf('}'); o2 = a >= 0 && b > a ? JSON.parse(s2.slice(a, b + 1)) : null; } catch (_) { o2 = null; }
    const v2 = validerAnnonce(o2 ? { ...o2, titre: '', description: '', motsCles: [] } : null, catalogue, { nPhotos: n });
    if (!v2) return null;
    const out = {}; for (const k of reste) if (v2[k]) out[k] = v2[k];
    return out;
  };
  return { ok: true, annonce, manquants, completer };
}
// Les champs SANS lesquels Vinted refuse l'annonce : vides après la 1re requête ⇒ la 2e peut être proposée (jamais lancée seule).
export const CHAMPS_OBLIGATOIRES_EN_LIGNE = Object.freeze(['categorie', 'marque', 'taille', 'etat']);
export function champsManquants(a) { return CHAMPS_OBLIGATOIRES_EN_LIGNE.filter((k) => !String((a && a[k]) || '').trim()); }
