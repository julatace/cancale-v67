// ════════════════════════════════════════════════════════════════════════════
//  LE RISQUE LIÉ AUX PLATEFORMES, ACCEPTÉ PAR L'UTILISATEUR (27 déc. 2026)
// ════════════════════════════════════════════════════════════════════════════
//  Julien (27 déc.) : « la personne, quand elle prend le paiement, elle accepte bien de prendre les risques ».
//  UN texte (5 langues), UNE version, UNE règle, partagés par :
//   · le paiement (api/compte.js `checkout`) : la case est exigée par le SERVEUR (`risques: true`), distincte de celle des CGV ;
//     sa preuve part dans les métadonnées de Stripe puis dans `abonnements.consentement_paiement.risques` ;
//   · le premier automatisme allumé (app et panneau de l'extension), si elle n'a pas été donnée au paiement : route
//     `mode=risques`, rangée dans SA ligne `vrm_risques_acceptes` (version, date du serveur, langue, texte exact, où) ;
//   · l'app (src/abonnement/risques.jsx importe CE fichier) ; l'extension en porte une copie mot pour mot (`ri_case`, vrm-ui.js),
//     comparée par scripts/audit-risques-plateformes.cjs.
//  La clause entière : article 9 des CGV (#risques) et article 4 des CGU. Elle n'exclut RIEN de ce que la loi interdit d'exclure :
//  VRM reste responsable de ses propres fautes. Changer un texte ⇒ changer RISQUES_VERSION (la case est alors redemandée).
export const RISQUES_VERSION = '2026-12-27.1';
export const ID_RISQUES = 'vrm_risques_acceptes';
export const LIEN_RISQUES = '/legal/cgv.html#risques';
export const RISQUES_TEXTES = Object.freeze({
  fr: 'J’ai compris que Vinted, ou un autre site de vente, peut limiter ou suspendre mon compte si j’utilise des automatisations. Je les allume moi-même et j’accepte ce risque.',
  en: 'I understand that Vinted, or another selling site, may restrict or suspend my account if I use automations. I turn them on myself and I accept this risk.',
  es: 'Entiendo que Vinted, u otro sitio de venta, puede limitar o suspender mi cuenta si uso automatizaciones. Las activo yo y acepto este riesgo.',
  it: 'Ho capito che Vinted, o un altro sito di vendita, può limitare o sospendere il mio account se uso automazioni. Le attivo io e accetto questo rischio.',
  de: 'Mir ist klar, dass Vinted oder eine andere Verkaufsplattform mein Konto einschränken oder sperren kann, wenn ich Automatisierungen nutze. Ich schalte sie selbst ein und nehme dieses Risiko in Kauf.',
});
const LANGUES = Object.keys(RISQUES_TEXTES);
export const langueRisques = (l) => (LANGUES.includes(l) ? l : 'fr');
export const texteRisques = (l) => RISQUES_TEXTES[langueRisques(l)];
export const LIEUX_RISQUES = Object.freeze(['paiement', 'automatisme-app', 'automatisme-extension']);

// Les métadonnées posées sur la session ET l'abonnement Stripe. La version identifie le texte exact (celui de ce fichier).
export const metaRisques = ({ langue, le }) => ({ risques_version: RISQUES_VERSION, risques_acceptes_le: le, risques_langue: langueRisques(langue) });

const iso = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v) ? v.slice(0, 40) : null);
// La preuve relue des métadonnées (jamais du navigateur). Absente ou sans date ⇒ null, jamais « acceptée » devinée.
export function preuveRisques(meta) {
  const m = meta && typeof meta === 'object' ? meta : {};
  const version = typeof m.risques_version === 'string' && m.risques_version ? m.risques_version.slice(0, 40) : null;
  const le = iso(m.risques_acceptes_le);
  if (!version || !le) return null;
  const langue = langueRisques(m.risques_langue);
  return { case: 'acceptee', version, le, langue, ou: 'paiement', texte: version === RISQUES_VERSION ? texteRisques(langue) : null };
}
const valable = (p) => !!(p && typeof p === 'object' && p.version === RISQUES_VERSION && iso(p.le));
// `paiement` : abonnements.consentement_paiement ; `ligne` : app_data.vrm_risques_acceptes. Rend la preuve de la version ACTUELLE, ou null.
export function acceptationActuelle({ paiement = null, ligne = null } = {}) {
  if (valable(paiement && paiement.risques)) return paiement.risques;
  const l = ligne && Array.isArray(ligne.acceptations) ? ligne.acceptations : [];
  return [...l].reverse().find(valable) || null;
}
// Une acceptation de plus : les anciennes restent (une par version), jamais réécrites.
export function ajouterAcceptation(ligne, { langue, ou, le }) {
  const avant = ligne && Array.isArray(ligne.acceptations) ? ligne.acceptations.filter((x) => x && typeof x === 'object').slice(-19) : [];
  if (avant.some(valable)) return { v: 1, acceptations: avant };
  const lg = langueRisques(langue);
  return { v: 1, acceptations: [...avant, { case: 'acceptee', version: RISQUES_VERSION, le, langue: lg, ou: LIEUX_RISQUES.includes(ou) ? ou : 'automatisme-app', texte: texteRisques(lg) }] };
}

// GET ⇒ { ok, version, accepte: true|false, le } · POST { accepte: true, version, langue, ou } ⇒ rangée, datée par le SERVEUR.
// Une lecture ratée ⇒ 503 : « pas su » n'est ni « accepté » ni « refusé », et rien n'est écrit par-dessus.
export async function routeRisques(req, res, corps, { utilisateurDe, lireJson, ecrire, repondre, maintenant = () => new Date().toISOString() }) {
  const u = await utilisateurDe(req);
  if (!u) return repondre(res, 401, { erreur: 'session' });
  const o = encodeURIComponent(u.id);
  if (req.method === 'POST') {
    if (!corps || corps.accepte !== true) return repondre(res, 400, { erreur: 'risques', message: 'Coche la case pour continuer.' });
    // Le texte vu n'est plus celui d'aujourd'hui (vieux code ouvert) : jamais une preuve d'un texte qu'il n'a pas lu.
    if (corps.version !== RISQUES_VERSION) return repondre(res, 409, { erreur: 'version', version: RISQUES_VERSION, message: 'Ce texte a changé. Recharge VRM, puis relis-le.' });
  }
  const [a, l] = await Promise.all([
    lireJson(`abonnements?owner=eq.${o}&select=consentement_paiement&limit=1`),
    lireJson(`app_data?owner=eq.${o}&id=eq.${ID_RISQUES}&select=data&limit=1`),
  ]);
  if (!Array.isArray(l)) return repondre(res, 503, { erreur: 'base-injoignable', message: 'Pas enregistré. Réessaie dans un instant.' });
  const ligne = l[0] && l[0].data, paiement = Array.isArray(a) && a[0] ? a[0].consentement_paiement : null;
  const deja = acceptationActuelle({ paiement, ligne });
  if (req.method !== 'POST') {
    if (!deja && !Array.isArray(a)) return repondre(res, 503, { erreur: 'base-injoignable' });
    return repondre(res, 200, { ok: true, version: RISQUES_VERSION, accepte: !!deja, le: deja ? deja.le : null });
  }
  if (deja) return repondre(res, 200, { ok: true, version: RISQUES_VERSION, accepte: true, le: deja.le });
  const suite = ajouterAcceptation(ligne, { langue: corps.langue, ou: corps.ou, le: maintenant() });
  if (!(await ecrire(u.id, ID_RISQUES, suite))) return repondre(res, 503, { erreur: 'base-injoignable', message: 'Pas enregistré. Réessaie dans un instant.' });
  return repondre(res, 200, { ok: true, version: RISQUES_VERSION, accepte: true, le: suite.acceptations[suite.acceptations.length - 1].le });
}
