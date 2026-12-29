// src/bilanSemaine.js — « BILAN DE LA SEMAINE » (23 déc., ext. 5.779 `bilansemaine`, idée 1 validée par Julien)
// « Cette semaine : N republications, M messages aux favoris, V ventes, dont X après un message ou une republication. »
//
// LA RÈGLE (une seule, copiée telle quelle dans vinted-sync-extension/background.js par
// `node scripts/audit-bilan-semaine-ext.cjs --recopie` ; l'extension la calcule, l'app relit le résultat) :
//   · la semaine = du lundi 0 h (heure de l'ordinateur) au lundi suivant ;
//   · N = republications FAITES cette semaine (journal des gestes, `republiee`), M = messages aux favoris PARTIS cette
//     semaine (les envois notés au départ) ; V = ventes PROUVÉES de ce compte datées de cette semaine (date de la commande) ;
//   · une vente est « après un message » seulement par IDENTITÉ : la MÊME annonce (n° d'annonce), un message parti à CE
//     membre (n° de l'acheteur de la vente = n° du destinataire), dans les `BS_JOURS` = 14 jours AVANT la vente. Le 14 :
//     la fenêtre de « Quel message marche le mieux » (FV_JOURS) — au-delà, le message n'explique plus rien d'honnête.
//     L'acheteur de la vente OU le destinataire du message pas lu ⇒ jamais comptée (nommée à part : `aVerifier`) — la même
//     règle que `fvEnvoiDeVente` / `fvAVerifier` (src/favorisVentes.js), jugée sur le même jeu par audit-attribution-activite ;
//   · « après une republication » : la vente porte la NOUVELLE annonce d'une republication faite dans les 14 jours avant ;
//   · une vente qui coche les deux compte une fois. Jamais par titre, marque ou ressemblance ;
//   · « pas su » ⇒ null (« — »), jamais 0 ; une liste de ventes qui ne couvre pas toute la semaine ⇒ `auMoins`.
// <bilan-semaine-regle>
const BS_JOURS = 14;
const BS_JOUR_MS = 864e5;
function bsDebutSemaine(t) { const d = new Date(Number(t)); const j = (d.getDay() + 6) % 7; return new Date(d.getFullYear(), d.getMonth(), d.getDate() - j).getTime(); }
function bsId(v) { const s = String(v == null ? '' : v).trim(); return /^\d{1,20}$/.test(s) ? s : ''; }
function bilanSemaine({ envois, republications, ventes, ventesCompletes = true, maintenant = Date.now() } = {}) {
  const de = bsDebutSemaine(maintenant), a = new Date(new Date(de).getFullYear(), new Date(de).getMonth(), new Date(de).getDate() + 7).getTime();
  const dans = (t) => Number.isFinite(Number(t)) && Number(t) >= de && Number(t) < a;
  const E = Array.isArray(envois) ? envois.filter((e) => e && Number.isFinite(Number(e.t))) : null;
  const R = Array.isArray(republications) ? republications.filter((r) => r && Number.isFinite(Number(r.t))) : null;
  const out = { de, a, jours: BS_JOURS, messages: E ? E.filter((e) => dans(e.t)).length : null, republications: R ? R.filter((r) => dans(r.t)).length : null,
    ventes: null, apres: null, apresMessage: null, apresRepublication: null, aVerifier: 0, auMoins: false };
  if (!Array.isArray(ventes)) return out;
  const fen = BS_JOURS * BS_JOUR_MS;
  const avant = (t, v) => v >= Number(t) && v - Number(t) <= fen;
  const V = ventes.filter((v) => v && bsId(v.item) && dans(v.ts));
  let parMsg = 0, parRep = 0, l1 = 0;
  for (const v of V) {
    const item = bsId(v.item), ach = bsId(v.acheteur), ts = Number(v.ts);
    const m = !!(E && ach && E.some((e) => bsId(e.i) === item && bsId(e.a) === ach && avant(e.t, ts)));
    const r = !!(R && R.some((x) => bsId(x.b) === item && avant(x.t, ts)));
    if (!m && E && E.some((e) => bsId(e.i) === item && avant(e.t, ts) && (!ach || !bsId(e.a)))) out.aVerifier++;   // 28 déc. : pas lu d'UN côté (vente OU envoi) ⇒ à vérifier
    if (m) parMsg++; if (r) parRep++; if (m || r) l1++;
  }
  out.ventes = V.length;
  out.apres = E || R ? l1 : null;
  out.apresMessage = E ? parMsg : null;
  out.apresRepublication = R ? parRep : null;
  out.auMoins = !ventesCompletes;
  out.apresAuMoins = !ventesCompletes || !E || !R || out.aVerifier > 0;
  return out;
}
// </bilan-semaine-regle>
export { BS_JOURS, bsDebutSemaine, bilanSemaine };

// ── LE CÔTÉ APP (hors bloc) : additionner les lignes `vrm_semaine_{uid}` des comptes ─────────────────────────────────
// Chaque compte a UNE ligne, réécrite par l'extension (calculée sur les lignes de TOUS ses navigateurs) : { uid, de, at,
// messages, republications, ventes, apres, auMoins, apresAuMoins, aVerifier }. Seules comptent les lignes de CETTE
// semaine (même lundi) et fraîches (moins de 36 h) ; un compte sans ligne fraîche n'est pas compté et c'est dit (« sur K de
// N comptes »). Un nombre `null` d'un compte compté rend le total « au moins ». Rien de lu ⇒ null (« — »).
export const BS_FRAIS_MS = 36 * 3600000;
export function bilanDesComptes(lignes, comptes, maintenant = Date.now()) {
  if (!Array.isArray(lignes)) return null;
  const de = bsDebutSemaine(maintenant);
  const ids = Array.isArray(comptes) ? [...new Set(comptes.map((c) => bsId(c)).filter(Boolean))] : null;
  const parUid = new Map();
  for (const r of lignes) {
    const m = /^vrm_semaine_(\d{1,20})$/.exec(String((r && r.id) || ''));
    const d = r && (r.data || r);
    if (!m || !d || Number(d.de) !== de) continue;
    const at = Date.parse(String(d.at || '')) || Number(d.at) || 0;
    if (!(at > 0) || maintenant - at > BS_FRAIS_MS || at > maintenant + 60000) continue;
    if (ids && !ids.includes(m[1])) continue;
    if (!parUid.has(m[1]) || at > parUid.get(m[1]).at) parUid.set(m[1], { at, d });
  }
  // (29 déc., revue) Aucun compte compté n'a de nombre pour `k` (tous null : pas lu) ⇒ null (« — »), jamais 0 « au moins » (§5).
  const somme = (k) => { let s = 0, manque = false, vu = false; for (const { d } of parUid.values()) { const v = d[k]; if (Number.isInteger(v) && v >= 0) { s += v; vu = true; } else manque = true; } return { s: vu ? s : null, manque }; };
  if (!parUid.size) return { comptes: 0, sur: ids ? ids.length : null, de, messages: null, republications: null, ventes: null, apres: null, auMoins: false, apresAuMoins: false, aVerifier: 0 };
  const M = somme('messages'), Rp = somme('republications'), V = somme('ventes'), X = somme('apres');
  let aVerifier = 0, auMoins = false, apresAuMoins = false;
  for (const { d } of parUid.values()) { aVerifier += Number.isInteger(d.aVerifier) ? d.aVerifier : 0; if (d.auMoins) auMoins = true; if (d.apresAuMoins) apresAuMoins = true; }
  const partiel = !!(ids && parUid.size < ids.length);
  return { comptes: parUid.size, sur: ids ? ids.length : null, de,
    messages: M.s, messagesAuMoins: M.manque || partiel, republications: Rp.s, republicationsAuMoins: Rp.manque || partiel,
    ventes: V.s, auMoins: auMoins || V.manque || partiel, apres: X.s, apresAuMoins: apresAuMoins || X.manque || partiel, aVerifier };
}
