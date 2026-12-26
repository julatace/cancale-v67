// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// « J'AI UN CODE » AU PAIEMENT (24 déc. 2026, demande de Julien du 23 déc. : « que mon pote puisse comprendre absolument tout »)
// Un SEUL champ, juste avant « S'abonner », pour les DEUX sortes de code : celui d'un créateur (LEO, LEO-TIKTOK, un alias)
// et celui d'un parrain (8 signes). Rien n'est jugé dans le navigateur :
//   · pendant la frappe, le serveur dit ce qu'est le code (route EXISTANTE `mode=affiliation&quoi=code`, publique, sans
//     session : { sorte, nom } ou « inconnu ») — « pas su » ne vaut ni oui ni non, il se dit ;
//   · au toucher « S'abonner », le code est présenté à SA route de rattachement (EXISTANTES : `mode=partenaire` ou
//     `mode=parrainage`, action `rattacher`, SESSION) qui applique toutes les règles (30 jours, premier abonnement, pas
//     soi-même…). Un refus est dit avec son geste, et Stripe ne s'ouvre pas ; un code nouvellement rattaché change la
//     remise ⇒ l'écran relit le prix et c'est le toucher suivant qui paie (piège légal n° 5, `ouvrirStripe`).
// Aucune 13ᵉ fonction `api/`, aucun argent bougé, aucune écriture d'ici. JS pur : scripts/audit-code-paiement.cjs l'exécute.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════

// Ce qui est tapé : majuscules, lettres, chiffres et le tiret des sous-codes (LEO-TIKTOK) ; 40 signes au plus (la route).
export const codeSaisi = (brut) => String(brut == null ? '' : brut).toUpperCase().replace(/[^A-Z0-9-]/g, '').replace(/^-+/, '').slice(0, 40);

// Le code en cours, partagé entre le champ (CaseCgv) et `ouvrirStripe` : { v: code tapé, sorte: 'parrain' | 'partenaire' | null }.
export const CODE_TAPE = { v: '', sorte: null };

// Ce que le serveur dit d'un code. Rend { etat: 'court' } · { etat: 'ok', sorte, nom } · { etat: 'inconnu' } · { etat: 'pasSu' }.
export async function lireVerdictCode(code, fetcher = (typeof fetch === 'function' ? fetch : null)) {
  const c = codeSaisi(code);
  if (c.replace(/-/g, '').length < 3) return { etat: 'court' };
  if (!fetcher) return { etat: 'pasSu' };
  try {
    const r = await fetcher('/api/compte?mode=affiliation&quoi=code&c=' + encodeURIComponent(c), { cache: 'no-store', credentials: 'omit' });
    if (!r || !r.ok) return { etat: 'pasSu' };
    const j = await r.json().catch(() => null);
    if (!j || j.ok !== true) return { etat: 'pasSu' };
    if (j.inconnu === true) return { etat: 'inconnu' };
    if (j.sorte === 'parrain' || j.sorte === 'partenaire') return { etat: 'ok', sorte: j.sorte, nom: typeof j.nom === 'string' && j.nom.trim() ? j.nom.trim().slice(0, 40) : null };
    return { etat: 'pasSu' };
  } catch (_) { return { etat: 'pasSu' }; }
}

// La route de rattachement de chaque sorte (les deux existent déjà dans api/compte.js).
export const routeDuCode = (sorte) => (sorte === 'parrain' ? '/api/compte?mode=parrainage' : sorte === 'partenaire' ? '/api/compte?mode=partenaire' : '');

// Le compte a DÉJÀ son code (le même, ou un autre arrivé avant : une seule récompense par client, le premier gagne) :
// le prix affiché est déjà le bon, le paiement continue.
export const RAISONS_QUI_PASSENT = Object.freeze(['deja-rattache', 'deja-parraine', 'deja-partenaire']);

// Les refus connus des deux routes, chacun avec SA phrase (clé `paiement.code.refus.<raison>`, 5 langues).
export const RAISONS_DITES = Object.freeze(['inconnu', 'code', 'soi-meme', 'ancien', 'deja-client', 'deja-essaye', 'ferme', 'pause', 'expire', 'vinted-deja-vu', 'proprietaire', 'session', 'pas-su', 'ecriture']);
export const cleRefusCode = (raison) => 'paiement.code.refus.' + (RAISONS_DITES.includes(raison) ? raison : 'autre');

// Ce que dit la ligne sous le champ (clé de traduction + variables), à partir du verdict.
export function phraseVerdict(v) {
  if (!v) return null;
  if (v.etat === 'verif') return { cle: 'paiement.code.verif' };
  if (v.etat === 'applique') return { cle: 'paiement.code.applique' };
  if (v.etat === 'inconnu') return { cle: 'paiement.code.inconnu' };
  if (v.etat === 'pasSu') return { cle: 'paiement.code.pasSuEncore' };
  if (v.etat === 'ok' && v.sorte === 'partenaire') return v.nom ? { cle: 'paiement.code.okCreateur', vars: { nom: v.nom } } : { cle: 'paiement.code.okCreateurSansNom' };
  if (v.etat === 'ok' && v.sorte === 'parrain') return { cle: 'paiement.code.okParrain' };
  return null;
}

// Présenter le code juste avant Stripe. `appeler(url, corps)` → { ok, status, j } ; `verdict(code)` → lireVerdictCode.
// Rend { suite: 'payer' } (rien à faire, ou le compte a déjà son code) · { suite: 'relire' } (rattaché : le prix change) ·
// { suite: 'refus', cle } (rien de payé, la phrase dit le geste).
export async function presenterCode(code, sorteConnue, { appeler, verdict = lireVerdictCode } = {}) {
  const c = codeSaisi(code);
  if (!c) return { suite: 'payer' };
  let sorte = sorteConnue === 'parrain' || sorteConnue === 'partenaire' ? sorteConnue : null;
  if (!sorte) {
    const v = await verdict(c);
    if (v.etat === 'inconnu' || v.etat === 'court') return { suite: 'refus', cle: 'paiement.code.refus.inconnu' };
    if (v.etat !== 'ok') return { suite: 'refus', cle: 'paiement.code.refus.pas-su' };
    sorte = v.sorte;
  }
  const r = await appeler(routeDuCode(sorte), { action: 'rattacher', code: c });
  if (r && r.ok) return { suite: 'relire', sorte };
  const raison = r && r.j && typeof r.j.raison === 'string' ? r.j.raison : (r && r.status === 0 ? 'pas-su' : '');
  if (RAISONS_QUI_PASSENT.includes(raison)) return { suite: 'payer' };
  return { suite: 'refus', cle: cleRefusCode(raison) };
}
