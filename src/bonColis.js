// ════════════════════════════════════════════════════════════════════════════
//  LE CONTRÔLE « BON COLIS » EN DEUX SCANS (24 déc. 2026, proposition 101)
// ════════════════════════════════════════════════════════════════════════════
//  Avec des articles identiques, le seul geste qui empêche d'envoyer le mauvais : il scanne (ou tape) le N° du carton,
//  puis le bordereau (ou l'inverse), et VRM répond OUI ou STOP. Le scanner universel (src/scanUniversel.js) ouvre UNE
//  identité par lecture ; ici, DEUX lectures sont comparées entre elles.
//
//  LA RÈGLE (identités exactes seulement, §5 — jamais un titre, jamais une ressemblance) :
//   · une lecture est un CARTON quand elle désigne un N° (la paire de ce N°, ou un N° lu qu'aucune fiche ne porte) :
//     ses clés `cleNum` (deux après la remise à zéro du 11 oct. : « 230 » peut être B230 ou 230) ;
//   · une lecture est un ENVOI quand elle désigne UNE vente (par son n° de suivi, sa transaction, son étiquette) ;
//     plusieurs ventes pour une lecture ⇒ on ne sait pas laquelle (« pas su ») ;
//   · OUI : le N° de la vente est l'UNIQUE clé du carton ;
//   · DOUTE : le N° de la vente est l'une des DEUX clés du carton (« 230 » écrit avant la remise à zéro peut être l'ancienne
//     B230) — c'est dit, jamais tranché ;
//   · STOP : le N° de la vente est connu et n'est pas celui du carton ;
//   · PAS SU : la vente n'a pas de N° connu, ou une lecture est ambiguë, ou les deux lectures sont du même genre.
//  « Pas su » ne vaut jamais « oui ». Module PUR : scripts/audit-propositions-101.cjs l'EXÉCUTE.
// ════════════════════════════════════════════════════════════════════════════

const str = (v) => String(v == null ? '' : v).trim();
const arr = (a) => (Array.isArray(a) ? a : []);
// L'identité d'un N° (§5 : « 007 » = « 7 », « B007 » = « B7 ») — la même règle que cleNum (api/_lib/numerotation.js).
const cleDefaut = (v) => { let s = str(v).toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
const SORTES_ENVOI = new Set(['vente', 'colis']);

// Le RÔLE d'un résultat du scanner ({ etat, trouve?, trouves?, numero? }) : { role: 'carton', cles } · { role: 'envoi',
// envois: [enregistrement…] } · null (ni l'un ni l'autre : un achat, une boîte, rien de lu).
export function roleScan(res, { cleNum = cleDefaut } = {}) {
  if (!res || typeof res !== 'object') return null;
  const T = res.etat === 'un' && res.trouve ? [res.trouve] : res.etat === 'plusieurs' ? arr(res.trouves) : [];
  if (T.length) {
    if (T.every((e) => e && e.sorte === 'paire')) {
      const cles = [...new Set(T.map((e) => cleNum(str(e.cle).replace(/^n:/, ''))).filter(Boolean))];
      return cles.length ? { role: 'carton', cles } : null;
    }
    const E = T.filter((e) => e && SORTES_ENVOI.has(e.sorte));
    if (E.length && E.length === T.length) return { role: 'envoi', envois: E };
    return null;
  }
  // Un N° lu qu'aucune fiche ne porte (tapé : « 124 ») reste le N° écrit sur le carton.
  const n = arr(res.numero).map((x) => cleNum(x)).filter(Boolean);
  return n.length ? { role: 'carton', cles: [...new Set(n)] } : null;
}

// Les clés du N° d'une vente : « 124 », ou une vente en LOT tamponnée « 124 · 131 » (chaque article).
export const clesVente = (num, cleNum = cleDefaut) => [...new Set(str(num).split(/\s*[·,;+]\s*|\s+/).map((x) => cleNum(x.replace(/^N[°º]\s*/i, ''))).filter(Boolean))];

// LA RÈGLE. `a`, `b` : deux rôles (`roleScan`). Rend { etat: 'oui'|'doute'|'stop'|'pasSu', raison, carton, envoi, numVente }.
export function verdictBonColis(a, b, { cleNum = cleDefaut } = {}) {
  if (!a || !b) return { etat: 'pasSu', raison: 'incomplet' };
  if (a.role === b.role) return { etat: 'pasSu', raison: a.role === 'carton' ? 'deuxCartons' : 'deuxEnvois' };
  const carton = a.role === 'carton' ? a : b, envoi = a.role === 'envoi' ? a : b;
  if (arr(envoi.envois).length !== 1) return { etat: 'pasSu', raison: 'plusieursVentes', carton, envoi };
  const e = envoi.envois[0];
  const kv = clesVente(e.num, cleNum);
  if (!kv.length) return { etat: 'pasSu', raison: 'sansNum', carton, envoi };
  const kc = arr(carton.cles);
  if (!kc.length) return { etat: 'pasSu', raison: 'incomplet', carton, envoi };
  const communes = kc.filter((k) => kv.includes(k));
  if (!communes.length) return { etat: 'stop', raison: 'autreNum', carton, envoi, numVente: str(e.num) };
  if (kc.length > 1) return { etat: 'doute', raison: 'archive', carton, envoi, numVente: str(e.num) };
  return { etat: 'oui', raison: 'memeNum', carton, envoi, numVente: str(e.num) };
}
