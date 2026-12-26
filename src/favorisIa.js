// ═══════════════════════════════════════════════════════════════════════════
// LES MESSAGES AUX FAVORIS ÉCRITS PAR L'IA (24 déc. 2026, lot favoris-ia)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (24 déc.) : « l'intégration de l'IA pour l'abonnement à 19,99 booste ces messages favoris avec de l'IA » ;
// « pour le simple abonnement à 9,99, c'est juste automatique, une template » ; « on garde les messages aux favoris avec l'IA ».
//
// · À 9,99 € (et Gratuit) : le MODÈLE du vendeur et ses variantes, exactement comme avant (rien ne change ici).
// · À 19,99 € et plus (`iaPermise`, api/_lib/plan-regle.js — le serveur pose `messageIa` dans le travail de la file) :
//   chaque message est ÉCRIT PAR L'IA pour CE favori, à partir des FAITS de l'article (titre, marque, taille, état) et de
//   l'offre jointe éventuelle. L'IA ne voit AUCUN prix et n'en écrit aucun : le prix de l'offre est la variable
//   {prix_offre}, posée par l'extension avec l'offre RÉELLEMENT faite (la chaîne d'avant, `fpPreremplir`).
// · Peu de jetons : une consigne courte, les faits en quelques lignes, au plus 3 exemples courts (SES modèles), une sortie
//   de `sortieJetons` jetons, le cache PAR ARTICLE (un article = une demande, pas une par favori).
// · L'IA de Chrome d'abord (sur l'appareil, gratuite), sinon l'IA en ligne (POST /api/ai?mode=en-ligne, sorte `favori`,
//   consigne fixée par le serveur, porte `iaPermise`, aucune clé côté navigateur).
// · Tout échec (porte fermée, IA muette, délai, réponse illisible, un fait inventé) ⇒ le MODÈLE part : l'envoi n'est
//   JAMAIS bloqué ni retardé au-delà de `delaiMs`. La file, les plafonds (15/h), le rythme au hasard (20–60 s), le plancher
//   de l'offre et les gardes ne sont PAS ici et ne changent pas (api/_lib/favoris-file.js, l'extension).
//
// ⚠️ Le bloc entre les balises <favoris-ia-regle> est fait pour être RECOPIÉ tel quel dans
// vinted-sync-extension/background.js par le train extension (aucun import, aucun `export` dedans) ;
// `scripts/audit-favoris-ia.cjs` exige les deux copies identiques dès que la copie existe.
// Ce module est une CONSIGNE pour le modèle (jamais affichée) : ses phrases ne passent pas par tr().
// <favoris-ia-regle>
const FAVORI_IA = Object.freeze({
  texteMax: 280,        // le message rendu (caractères)
  faitMax: 80,          // chaque fait de l'article
  exemplesMax: 3,       // SES modèles montrés en exemple
  exempleMax: 220,      // chaque exemple
  donneesMax: 1100,     // la demande entière (faits + exemples)
  sortieJetons: 120,    // la sortie du modèle (jetons)
  delaiMs: 8000,        // au-delà, le modèle part
  cacheMs: 14 * 24 * 3600 * 1000,
  variables: ['{pseudo}', '{prix_offre}'],
});
const CONSIGNE_FAVORI = 'Tu écris le message court (1 ou 2 phrases, 200 caractères au plus) qu’un vendeur Vinted envoie à une personne '
  + 'qui a mis son article en favori. Imite le ton et la longueur des exemples du vendeur. Utilise UNIQUEMENT les faits donnés : '
  + 'n’invente ni défaut, ni matière, ni couleur, ni délai, ni authenticité. Aucun nombre sauf la taille donnée. Aucun prix : '
  + 'si une offre est jointe, écris {prix_offre} à la place de son prix ; sans offre, ne parle ni d’offre ni de remise. '
  + 'Pour saluer la personne, écris {pseudo}. Aucun lien, aucun contact, aucun emoji. Rends le JSON {"message": "..."} seul.';
const SCHEMA_FAVORI = { type: 'object', properties: { message: { type: 'string', maxLength: 280 } }, required: ['message'], additionalProperties: false };

const fiaPropre = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f{}<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
// Le MODE du message : 'ia' seulement si le serveur a dit oui (`messageIa === true`, posé par `iaPermise`) ; tout le reste
// (9,99 €, Gratuit, plan pas su, extension d'avant) ⇒ 'modele'. « Pas su » ne vaut pas « oui ».
function modeMessageFavori(travail) { return travail && travail.messageIa === true ? 'ia' : 'modele'; }
// Les FAITS de l'article (lus par l'extension sur l'annonce), bornés. Le prix n'en fait PAS partie : l'IA n'en voit aucun.
function faitsFavori(fav, offre) {
  const f = fav && typeof fav === 'object' ? fav : {};
  return {
    titre: fiaPropre(f.titre != null ? f.titre : f.article, FAVORI_IA.faitMax),
    marque: fiaPropre(f.marque, 40), taille: fiaPropre(f.taille, 30), etat: fiaPropre(f.etat, 40),
    offre: !!(offre && Number(offre.prix) > 0),
  };
}
// Les DONNÉES envoyées au modèle (la consigne est à part : CONSIGNE_FAVORI, ou celle du serveur — la même).
function donneesFavoriIa(faits, exemples) {
  const f = faits && typeof faits === 'object' ? faits : {};
  const l = ['Article : ' + (f.titre || '—'), 'Marque : ' + (f.marque || '—'), 'Taille : ' + (f.taille || '—'), 'État : ' + (f.etat || '—'),
    'Offre jointe : ' + (f.offre ? 'oui, écris {prix_offre}' : 'non')];
  const ex = (Array.isArray(exemples) ? exemples : []).map((t) => fiaPropre(String(t == null ? '' : t).replace(/\{([a-z_]+)\}/gi, '[$1]'), FAVORI_IA.exempleMax))
    .filter(Boolean).slice(0, FAVORI_IA.exemplesMax);
  if (ex.length) l.push('Exemples du vendeur (son ton seulement ; [x] = une variable) :', ...ex.map((t) => '- ' + t));
  return l.join('\n').slice(0, FAVORI_IA.donneesMax);
}
// Les nombres PERMIS dans le message : ceux de la taille et du titre de l'article (jamais un prix).
function nombresPermisFavori(faits) {
  const s = new Set(); const f = faits && typeof faits === 'object' ? faits : {};
  for (const t of [f.taille, f.titre]) for (const n of String(t || '').match(/\d+(?:[.,]\d+)?/g) || []) s.add(n.replace(',', '.'));
  return s;
}
// LE MESSAGE DE L'IA, VÉRIFIÉ : le texte propre, ou null (⇒ le modèle part). Accepte la réponse brute (JSON ou texte).
function validerMessageFavoriIa(brut, faits) {
  let t = brut;
  if (typeof t === 'string') { const s = t.trim(); if (s.startsWith('{')) { try { t = JSON.parse(s); } catch (_) { return null; } } }
  if (t && typeof t === 'object') t = t.message;
  if (typeof t !== 'string') return null;
  t = t.replace(/\s+/g, ' ').trim().replace(/^["«“]\s*|\s*["»”]$/g, '');
  if (t.length < 8 || t.length > FAVORI_IA.texteMax) return null;
  const f = faits && typeof faits === 'object' ? faits : {};
  if (/https?:|www\.|@|\b[\w.-]+\.(?:com|fr|net|org|io)\b/i.test(t)) return null;              // aucun lien, aucun contact
  if (/€|\$|£|\beur(?:os?)?\b|\bprix\b(?!_)/i.test(t.replace(/\{prix_offre\}/g, ''))) return null;  // aucun prix écrit
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(t)) return null;                          // aucun emoji
  for (const v of t.match(/\{[^{}]*\}/g) || []) {                                               // seulement SES variables
    if (!FAVORI_IA.variables.includes(v)) return null;
    if (v === '{prix_offre}' && !f.offre) return null;                                         // un prix sans offre : jamais
  }
  if (/[{}]/.test(t.replace(/\{(?:pseudo|prix_offre)\}/g, ''))) return null;
  const permis = nombresPermisFavori(f);
  for (const n of t.replace(/\{[a-z_]+\}/g, '').match(/\d+(?:[.,]\d+)?/g) || []) if (!permis.has(n.replace(',', '.'))) return null;  // aucun nombre inventé
  if (!f.offre && /\boffr|\bremise|\br[ée]duc|\bpromo|\bdiscount|\bsconto|\brabatt|\bdescuento/i.test(t)) return null;  // aucune offre promise
  return t;
}
// LA CLÉ DU CACHE : par ARTICLE (et selon qu'une offre est jointe) ; des faits changés ⇒ une autre clé.
function cleCacheFavoriIa(itemId, faits) {
  const f = faits && typeof faits === 'object' ? faits : {};
  const s = [f.titre, f.marque, f.taille, f.etat].join('\u0001');
  let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return 'vrm_fav_ia_' + String(itemId || '').replace(/[^0-9]/g, '').slice(0, 20) + '_' + (f.offre ? 'o' : 'n') + '_' + h.toString(36);
}
// Un moteur borné dans le temps : sa réponse, ou null (délai, exception).
function fiaAvecDelai(p, ms) {
  return new Promise((ok) => { let fini = false; const t = setTimeout(() => { if (!fini) { fini = true; ok(null); } }, ms);
    Promise.resolve(p).then((v) => { if (!fini) { fini = true; clearTimeout(t); ok(v); } }, () => { if (!fini) { fini = true; clearTimeout(t); ok(null); } }); });
}
// LE CHOIX DU TEXTE. x = { travail, modele (le texte du modèle déjà choisi par `choisirMessageFavori`), itemId, fav, offre,
//   exemples (SES modèles), moteurs: [ async (demande) => réponse brute | null ] (Chrome, puis en ligne),
//   cache: { lire(cle) → { texte, at } | null, ecrire(cle, valeur) }, maintenant }.
// → { texte, source: 'modele' | 'ia', raison } — JAMAIS d'exception, JAMAIS de texte vide si le modèle en a un.
async function messageFavoriFinal(x) {
  const o = x && typeof x === 'object' ? x : {};
  const modele = typeof o.modele === 'string' ? o.modele : '';
  if (modeMessageFavori(o.travail) !== 'ia') return { texte: modele, source: 'modele', raison: 'offre' };
  try {
    const faits = faitsFavori(o.fav, o.offre);
    if (!faits.titre && !faits.marque) return { texte: modele, source: 'modele', raison: 'faits' };
    const maintenant = Number.isFinite(Number(o.maintenant)) ? Number(o.maintenant) : Date.now();
    const cle = cleCacheFavoriIa(o.itemId, faits), cache = o.cache && typeof o.cache === 'object' ? o.cache : null;
    if (cache && typeof cache.lire === 'function') {
      const c = await fiaAvecDelai(cache.lire(cle), 1000);
      const ok = c && typeof c === 'object' && maintenant - Number(c.at) < FAVORI_IA.cacheMs ? validerMessageFavoriIa(c.texte, faits) : null;
      if (ok) return { texte: ok, source: 'ia', raison: 'cache' };
    }
    const demande = { consigne: CONSIGNE_FAVORI, donnees: donneesFavoriIa(faits, o.exemples), schema: SCHEMA_FAVORI, sortieJetons: FAVORI_IA.sortieJetons, article: 'annonce:' + String(o.itemId || '').replace(/[^0-9]/g, '') };
    let raison = 'ia_muette';
    for (const m of (Array.isArray(o.moteurs) ? o.moteurs : []).slice(0, 2)) {
      if (typeof m !== 'function') continue;
      const brut = await fiaAvecDelai(m(demande), FAVORI_IA.delaiMs);
      if (brut == null) continue;
      const t = validerMessageFavoriIa(brut, faits);
      if (!t) { raison = 'ia_refusee'; continue; }
      if (cache && typeof cache.ecrire === 'function') { try { await fiaAvecDelai(cache.ecrire(cle, { texte: t, at: maintenant }), 1000); } catch (_) { /* le cache ne bloque rien */ } }
      return { texte: t, source: 'ia', raison: 'ia' };
    }
    return { texte: modele, source: 'modele', raison };
  } catch (_) { return { texte: modele, source: 'modele', raison: 'erreur' }; }
}
// </favoris-ia-regle>

export { FAVORI_IA, CONSIGNE_FAVORI, SCHEMA_FAVORI, modeMessageFavori, faitsFavori, donneesFavoriIa, nombresPermisFavori, validerMessageFavoriIa, cleCacheFavoriIa, messageFavoriFinal };
