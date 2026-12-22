// ═══════════════════════════════════════════════════════════════════════════
// L'IA EN LIGNE — LA ROUTE SERVEUR (22 déc. 2026, lot ia-en-ligne) · POST /api/ai?mode=en-ligne
// ═══════════════════════════════════════════════════════════════════════════
// Julien (22 déc.) a changé, POUR CE SEUL CAS, la règle du 28 nov. « aucune clé IA » : une IA EN LIGNE, plus forte que
// celle de Chrome, qui marche sur téléphone et sur tout navigateur, comprise dans les offres PAYÉES (Tout VRM : 25
// annonces et 500 réponses par mois ; Illimité : sans limite affichée, plafond de sécurité caché) ; « on ne paiera pas
// tant que la personne n'aura pas payé ; on paiera grâce au paiement de la personne ». L'IA de Chrome reste gratuite et
// illimitée partout (src/iaNavigateur.js) ; src/iaEnLigne.js choisit.
//
// LA CLÉ du fournisseur vit UNIQUEMENT dans la variable Vercel `IA_EN_LIGNE_CLE` : jamais renvoyée au navigateur, jamais
// écrite dans le dépôt ni dans un journal (elle part dans l'en-tête `x-goog-api-key`, jamais dans l'adresse). Sans clé
// ⇒ « pas-branche » et l'IA en ligne se tait. Le modèle : `IA_EN_LIGNE_MODELE` (défaut `gemini-2.5-flash`).
// CONFIDENTIALITÉ : rien de la demande ni de la réponse n'est écrit dans nos journaux (seuls un code HTTP et un compteur) ;
// le compte Google de Julien doit être au niveau PAYANT (facturation active) : l'API Gemini n'utilise alors ni les
// questions ni les réponses pour améliorer ses produits, et ne les garde que 55 jours contre les abus (conditions
// additionnelles de l'API Gemini, « Paid Services » ; ai.google.dev/gemini-api/terms, relevé le 22 déc. 2026).
//
// LES GARDES ANTI-COÛT, TOUTES ICI, dans cet ordre, AVANT tout appel au fournisseur :
//   1. une session VRM prouvée (Supabase) ;
//   2. la clé posée (sinon « pas-branche ») ;
//   3. la demande bornée : sorte connue, ≤ 6 images de ≤ 400 Ko (JPEG, PNG ou WebP reconnus à leurs octets),
//      ≤ 24 000 caractères (consigne + texte + contexte + mémoire + schéma), une sortie plafonnée, un délai de 25 s ;
//   4. un frein en mémoire par vendeur (debit-vendeur.js) ;
//   5. les DROITS lus en base par le serveur (ligne `abonnements`, clé de service) : payé = `active` et période en
//      cours (plan-regle.js `droitsIa`) ; une lecture ratée ⇒ 503, AUCUN appel ; un plan sans IA en ligne ⇒ refus ;
//   6. la base prend, sous verrou et d'un seul coup (`vrm_ia_prendre`, migration 067) : débit par minute, génération,
//      CRÉDIT (décompté AVANT l'appel), budget du compte, plafond GLOBAL du mois ; un refus n'écrit rien ; une réponse
//      illisible ⇒ AUCUN appel.
// Après l'appel : la réservation est ramenée au coût réel lu (`usageMetadata`) ; une PREMIÈRE question ratée rend son
// crédit (la dépense réservée reste comptée : borne haute).
// `deps` (remplaçables par l'audit) : { utilisateurDe, lireAbonnement(owner), lireCompteurs(owner, periode),
//   lireGlobal(periode), lireAlertes(periode), rpc(nom, params), fournisseur(demande), proprietaire(), cle, modele, maintenant }.
// ═══════════════════════════════════════════════════════════════════════════
import {
  IA_EN_LIGNE, IA_SORTES, IA_GENERATIONS_PAR_CREDIT, IA_DEMANDES_PAR_GENERATION, IA_DEMANDES_PAR_MINUTE,
  IA_PLAFOND_GLOBAL_CENTIMES, IA_BORNES, droitsIa, periodeIa, coutReserveMicro, coutReelMicro,
} from './plan-regle.js';
import { prendreDebit } from './debit-vendeur.js';

export const MODELE_DEFAUT = 'gemini-2.5-flash';
const repondre = (res, code, corps) => { res.status(code).json(corps); };
const PAS_SU = { ok: false, raison: 'pas-su', message: 'Je n’ai pas pu vérifier ton IA en ligne. Réessaie dans un instant.' };
const INHABITUEL = 'Usage inhabituel : contacte-nous. Rien de plus ne te sera facturé.';
const RE_GEN = /^[A-Za-z0-9_-]{8,64}$/;
const RE_ARTICLE = /^[\w.:-]{1,120}$/;

export function imageAcceptee(b64) {
  const s = typeof b64 === 'string' ? b64.replace(/^data:image\/[a-z]+;base64,/i, '') : '';
  if (!s || s.length > Math.ceil(IA_BORNES.octetsImage * 4 / 3) + 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(s)) return null;
  let tete;
  try { tete = Buffer.from(s.slice(0, 24), 'base64'); } catch (_) { return null; }
  const mime = tete[0] === 0xff && tete[1] === 0xd8 ? 'image/jpeg'
    : (tete[0] === 0x89 && tete[1] === 0x50 && tete[2] === 0x4e && tete[3] === 0x47) ? 'image/png'
      : (tete.slice(0, 4).toString('latin1') === 'RIFF' && tete.slice(8, 12).toString('latin1') === 'WEBP') ? 'image/webp' : null;
  return mime ? { mime, data: s } : null;
}

// Un bloc de contexte ou de mémoire : un texte, ou un objet sérialisé ; borné ; rien d'autre n'y est ajouté.
function bloc(x, max) {
  if (x == null || x === '') return { ok: true, texte: '' };
  const t = typeof x === 'string' ? x : (typeof x === 'object' ? JSON.stringify(x) : null);
  if (t == null || t.length > max) return { ok: false };
  return { ok: true, texte: t };
}

// La demande validée, ou { erreur }. Rien n'est envoyé au fournisseur sans passer ici.
export function lireDemande(corps) {
  const c = corps && typeof corps === 'object' ? corps : {};
  const sorte = String(c.sorte || '');
  if (!IA_SORTES.includes(sorte)) return { erreur: 'sorte' };
  const article = String(c.article || ''), generation = String(c.generation || '');
  if (!RE_ARTICLE.test(article) || !RE_GEN.test(generation)) return { erreur: 'identite' };
  const systeme = typeof c.systeme === 'string' ? c.systeme : '';
  let texte = typeof c.texte === 'string' ? c.texte : '';
  if (!texte.trim()) return { erreur: 'taille' };
  const ctx = bloc(c.contexte, IA_BORNES.contexte), mem = bloc(c.memoire, IA_BORNES.memoire);
  if (!ctx.ok || !mem.ok) return { erreur: 'contexte' };
  // Le contexte (faits de l'annonce, de la commande, du fil) et la mémoire du vendeur : tels quels, étiquetés.
  if (ctx.texte) texte += '\n\nContexte (faits sûrs, avec leur source) :\n' + ctx.texte;
  if (mem.texte) texte += '\n\nMémoire du vendeur (ses corrections, ses règles, son ton) :\n' + mem.texte;
  let schema = null;
  if (c.schema != null) {
    if (typeof c.schema !== 'object' || Array.isArray(c.schema)) return { erreur: 'schema' };
    schema = c.schema;
  }
  const caracteres = systeme.length + texte.length + (schema ? JSON.stringify(schema).length : 0);
  if (caracteres > IA_BORNES.caracteres) return { erreur: 'taille' };
  const brutes = Array.isArray(c.images) ? c.images : [];
  if (brutes.length > IA_BORNES.images || (sorte === 'reponse' && brutes.length)) return { erreur: 'images' };
  const images = [];
  for (const b of brutes) { const i = imageAcceptee(b); if (!i) return { erreur: 'image' }; images.push(i); }
  const sortieMax = sorte === 'annonce' ? IA_BORNES.sortieAnnonce : IA_BORNES.sortieReponse;
  return { sorte, article, generation, systeme, texte, schema, images, caracteres, sortieMax };
}

// L'état du mois tel que l'app l'affiche. Illimité : AUCUN nombre (ni compteur, ni plafond caché).
function etatPublic(droits, compteurs, branche) {
  const base = { ok: true, branche, plan: droits.plan, actif: droits.annonces > 0, generationsParCredit: IA_GENERATIONS_PAR_CREDIT };
  if (droits.illimiteAffiche) return { ...base, illimite: true };
  return { ...base, illimite: false,
    annonces: { utilise: Math.max(0, Number(compteurs && compteurs.annonce) || 0), total: droits.annonces },
    reponses: { utilise: Math.max(0, Number(compteurs && compteurs.reponse) || 0), total: droits.reponses } };
}

export async function routeIaEnLigne(req, res, corps, deps) {
  if (res.setHeader) res.setHeader('Cache-Control', 'no-store');
  const u = await deps.utilisateurDe(req);
  if (u === undefined) return repondre(res, 503, PAS_SU);
  if (!u) return repondre(res, 401, { ok: false, raison: 'session' });
  const action = String((corps && corps.action) || 'etat');
  const branche = !!String(deps.cle || '').trim();
  const maintenant = deps.maintenant ? deps.maintenant() : Date.now();
  const periode = periodeIa(maintenant);

  if (action === 'etat') {
    const ab = await deps.lireAbonnement(u.id);
    if (ab === undefined) return repondre(res, 503, PAS_SU);
    const droits = droitsIa({ abonnement: ab, maintenant });
    const cpt = droits.annonces > 0 ? await deps.lireCompteurs(u.id, periode) : { annonce: 0, reponse: 0 };
    if (cpt === undefined) return repondre(res, 503, PAS_SU);
    const corpsR = etatPublic(droits, cpt, branche);
    // L'ADMINISTRATION : le propriétaire de l'installation lit la dépense de tout VRM, l'arrêt au plafond global, et
    // combien de comptes ont touché le plafond de sécurité caché ce mois (un nombre, jamais qui).
    const proprio = deps.proprietaire ? await deps.proprietaire() : null;
    if (proprio && proprio === u.id) {
      const [g, n] = await Promise.all([deps.lireGlobal(periode), deps.lireAlertes ? deps.lireAlertes(periode) : undefined]);
      const plafond = IA_PLAFOND_GLOBAL_CENTIMES * 10000;
      // « Arrêtée » dès qu'une annonce de la plus grande taille ne tiendrait plus sous le plafond (les plus petites demandes
      // passent encore quelques jours, l'Administration le dit déjà).
      const marge = coutReserveMicro({ images: IA_BORNES.images, caracteres: IA_BORNES.caracteres, sortieMax: IA_BORNES.sortieAnnonce });
      corpsR.administration = { depenseMicro: g === undefined ? null : g, plafondMicro: plafond, arrete: g === undefined ? null : g + marge > plafond, comptesUsageInhabituel: n === undefined ? null : n };
    }
    return repondre(res, 200, corpsR);
  }
  if (action !== 'demande') return repondre(res, 400, { ok: false, raison: 'action' });

  if (!branche) return repondre(res, 503, { ok: false, raison: 'pas-branche', message: 'L’IA en ligne n’est pas encore branchée.' });
  const d = lireDemande(corps);
  if (d.erreur) return repondre(res, 400, { ok: false, raison: 'demande', detail: d.erreur });
  { const f = prendreDebit('ia-en-ligne', u.id); if (!f.ok) return repondre(res, 429, { ok: false, raison: 'trop-vite', reessayerS: f.reessayerS }); }
  const ab = await deps.lireAbonnement(u.id);
  if (ab === undefined) return repondre(res, 503, PAS_SU);
  const droits = droitsIa({ abonnement: ab, maintenant });
  const total = d.sorte === 'annonce' ? droits.annonces : droits.reponses;
  if (total < 1) return repondre(res, 403, { ok: false, raison: 'non-abonne', message: 'L’IA en ligne est comprise dans Tout VRM et Illimité (abonnement payé).' });
  const reserve = coutReserveMicro({ images: d.images.length, caracteres: d.caracteres, sortieMax: d.sortieMax });
  const pris = await deps.rpc('vrm_ia_prendre', {
    p_owner: u.id, p_sorte: d.sorte, p_periode: periode, p_article: d.article, p_generation: d.generation,
    p_total: total, p_budget_micro: droits.budgetCentimes * 10000, p_gen_par_credit: IA_GENERATIONS_PAR_CREDIT,
    p_demandes_max: IA_DEMANDES_PAR_GENERATION[d.sorte], p_debit_minute: IA_DEMANDES_PAR_MINUTE,
    p_minute: new Date(maintenant).toISOString().slice(0, 16), p_cout_micro: reserve,
    p_plafond_global_micro: IA_PLAFOND_GLOBAL_CENTIMES * 10000,
  });
  if (!pris || pris.ok !== true || !pris.data || typeof pris.data !== 'object' || typeof pris.data.ok !== 'boolean') return repondre(res, 503, PAS_SU);
  if (pris.data.ok !== true) {
    const r = String(pris.data.raison || 'refus');
    if (r === 'plafond-global') { console.warn('[ia-en-ligne] plafond global du mois atteint — plus aucun appel jusqu’au mois prochain'); return repondre(res, 503, { ok: false, raison: r, message: 'L’IA en ligne fait une pause jusqu’au mois prochain. L’IA de Chrome reste là.' }); }
    if (r === 'trop-vite') return repondre(res, 429, { ok: false, raison: r });
    // Illimité au plafond caché, ou un compte au bout de son budget : « usage inhabituel », jamais un nombre.
    if (r === 'budget' || (r === 'quota' && droits.illimiteAffiche)) { console.warn('[ia-en-ligne] usage inhabituel (plafond de sécurité)'); return repondre(res, 403, { ok: false, raison: 'usage-inhabituel', message: INHABITUEL }); }
    return repondre(res, 403, { ok: false, raison: r, utilise: pris.data.utilise ?? null, total });
  }
  const ctl = new AbortController();
  const minuteur = setTimeout(() => { try { ctl.abort(); } catch (_) {} }, IA_BORNES.delaiMs);
  let sortie = null;
  try {
    sortie = await deps.fournisseur({ cle: deps.cle, modele: deps.modele || MODELE_DEFAUT, systeme: d.systeme, texte: d.texte, images: d.images, schema: d.schema, sortieMax: d.sortieMax, signal: ctl.signal });
  } catch (_) { sortie = null; } finally { clearTimeout(minuteur); }
  if (!sortie || sortie.ok !== true || typeof sortie.texte !== 'string') {
    if (pris.data.credit === true) await Promise.resolve(deps.rpc('vrm_ia_rendre', { p_owner: u.id, p_periode: periode, p_generation: d.generation })).catch(() => null);
    return repondre(res, 502, { ok: false, raison: 'fournisseur', message: 'L’IA n’a pas répondu. Ton crédit n’est pas perdu : réessaie.' });
  }
  const reel = coutReelMicro(sortie.usage);
  if (reel != null && reel < reserve) await Promise.resolve(deps.rpc('vrm_ia_regler', { p_owner: u.id, p_periode: periode, p_reserve: reserve, p_reel: reel })).catch(() => null);
  const r = { ok: true, texte: sortie.texte.slice(0, 20000), credit: pris.data.credit === true };
  if (!droits.illimiteAffiche) { r.utilise = pris.data.utilise ?? null; r.total = total; }
  return repondre(res, 200, r);
}

// ── LE FOURNISSEUR : Google Gemini (API Gemini, generateContent). La clé part dans l'EN-TÊTE, jamais dans l'adresse ;
//    aucune erreur ne recopie la demande ni la réponse dans un journal.
export async function fournisseurGemini({ cle, modele, systeme, texte, images, schema, sortieMax, signal }, fetcher = fetch) {
  const m = /^[a-z0-9.-]{3,60}$/.test(String(modele || '')) ? modele : MODELE_DEFAUT;
  const parts = [{ text: texte }, ...(images || []).map((i) => ({ inline_data: { mime_type: i.mime, data: i.data } }))];
  const corps = {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      maxOutputTokens: sortieMax, temperature: 0.4,
      responseMimeType: 'application/json', ...(schema ? { responseJsonSchema: schema } : {}),
      thinkingConfig: { thinkingBudget: 0 }, mediaResolution: 'MEDIA_RESOLUTION_MEDIUM',
    },
    ...(systeme ? { systemInstruction: { parts: [{ text: systeme }] } } : {}),
  };
  let r;
  try {
    r = await fetcher(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cle }, body: JSON.stringify(corps), signal,
    });
  } catch (_) { return { ok: false, raison: 'reseau' }; }
  if (!r || !r.ok) { console.warn('[ia-en-ligne] fournisseur HTTP', r ? r.status : '—'); return { ok: false, raison: 'http' }; }
  let j; try { j = await r.json(); } catch (_) { return { ok: false, raison: 'forme' }; }
  const c = j && Array.isArray(j.candidates) ? j.candidates[0] : null;
  const t = c && c.content && Array.isArray(c.content.parts) ? c.content.parts.map((p) => (p && typeof p.text === 'string' ? p.text : '')).join('') : '';
  if (!t) return { ok: false, raison: 'vide' };
  return { ok: true, texte: t, usage: j.usageMetadata || null };
}

export { IA_EN_LIGNE };
