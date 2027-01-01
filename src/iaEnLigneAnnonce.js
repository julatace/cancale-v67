// L'IA EN LIGNE — L'ANNONCE (31 déc., réunion — poids) : la partie LOURDE de src/iaEnLigne.js, chargée avec l'atelier seulement.
import { apiEnLigne } from './iaEnLigne.js';
// (22 déc., annonce-complete, revue) La mise en forme et les filtres sont ceux de l'annonce Vinted (src/publier/annonceVinted.js) :
// la voie en ligne ne fournit que des champs BRUTS ; le titre, la description et les mots-clés sortent de LÀ.
import { titreVinted, problemesDescription, problemesMotsCles, MOTS_CLES_MIN as MIN_AV, MOTS_CLES_MAX as MAX_AV } from './publier/annonceVinted.js';
import { filtrerDefauts, defautsProposes, typesDefaut } from './publier/defauts.js';
const court = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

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
  const brut = (x) => { const t = court(x, 120); return t && sur(t.replace(/>/g, ' ')) ? t : ''; };   // « > » sépare les rayons
  return {
    titre: titreVinted(fiche), description: desc,
    lus: { marque: marque ? '' : brut(o.marque).slice(0, 40), categorie: champs.categorie ? '' : brut(o.categorie) },   // (1er janv. 2027) dits par l'IA, hors des listes : à rapprocher ou à confirmer, jamais posés tels quels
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
export async function genererAnnonce({ article, images = [], texte = '', catalogue = {}, fetcher, entetes, etatMode = 'normal', categoriesPossibles = null } = {}) {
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
    // (1er janv. 2027) La liste entière des catégories ne part jamais (trop longue) : ici, la COURTE liste de celles qui peuvent convenir.
    const courtes = reste.includes('categorie') && typeof categoriesPossibles === 'function' ? categoriesPossibles(annonce.lus.categorie) : [];
    const complet = schemaAnnonce(courtes.length ? { ...catalogue, categories: courtes } : catalogue, n);
    const schema = { type: 'object', properties: Object.fromEntries(reste.map((k) => [k, complet.properties[k]])), required: reste };
    let s2;
    try { s2 = await s.prompt([{ role: 'user', content: [{ type: 'text', value: 'Champs manquants : ' + reste.join(', ') }, ...choisies.map((b) => ({ type: 'image', value: b }))] }], { responseConstraint: schema }); }
    catch (_) { return null; }
    let o2 = null; try { const a = s2.indexOf('{'), b = s2.lastIndexOf('}'); o2 = a >= 0 && b > a ? JSON.parse(s2.slice(a, b + 1)) : null; } catch (_) { o2 = null; }
    const v2 = validerAnnonce(o2 ? { ...o2, titre: '', description: '', motsCles: [] } : null, catalogue, { nPhotos: n });
    if (!v2) return null;
    const out = {}; for (const k of reste) if (v2[k]) out[k] = v2[k];
    return { ...out, lus: v2.lus };
  };
  return { ok: true, annonce, manquants, completer };
}
// Les champs SANS lesquels Vinted refuse l'annonce : vides après la 1re requête ⇒ la 2e peut être proposée (jamais lancée seule).
export const CHAMPS_OBLIGATOIRES_EN_LIGNE = Object.freeze(['categorie', 'marque', 'taille', 'etat']);
export function champsManquants(a) { return CHAMPS_OBLIGATOIRES_EN_LIGNE.filter((k) => !String((a && a[k]) || '').trim()); }
