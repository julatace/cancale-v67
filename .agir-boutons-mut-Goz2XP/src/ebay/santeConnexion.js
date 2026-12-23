// src/ebay/santeConnexion.js
// ════════════════════════════════════════════════════════════════════════════
//  LA CONNEXION eBAY, DITE EN UNE CARTE (30 nov. 2026, lot ebay-complet-lecture)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « je sais même pas si j'ai fait des ventes ou quoi sur eBay ». Avant, un compte eBay dont eBay
// refusait la connexion (mot de passe changé, accès retiré, droit manquant) restait « relié » partout : le
// registre garde le jeton de renouvellement, l'app reculait en silence (10, 20, 40, 60 min) et aucune vente
// ne remontait. Le serveur range maintenant, à CHAQUE lecture des commandes, `ebay_connexion{suffixe}`
// (api/_lib/ebay-relecture.js, `etatConnexionApres`) et la route `status` le rend par compte (`lecture`).
// Ici, la RÈGLE (pure, une seule, §11) qui décide la carte :
//   · `reconnecter` : eBay a refusé la connexion (`invalid_grant`) — dès la 1re fois (c'est définitif) ;
//     ou le jeton/le droit est refusé (`refuse-ebay` : 401/403 sur les commandes, `refresh-failed`) DEUX
//     fois de suite (une seule peut être un hoquet d'eBay) ;
//   · `muet` : eBay ne rend plus les commandes depuis plus de 24 h (ou jamais) et au moins 3 essais ratés ;
//   · sinon rien (une lecture « pas sue » n'est ni une alerte ni un feu vert : §5).
// Le geste : « Reconnecter eBay » (Paramètres → Plateformes → Comptes eBay) ou « Réessayer ».
// ════════════════════════════════════════════════════════════════════════════
export const MUET_MS = 24 * 3600 * 1000;
export const RAISON_DEFINITIVE = 'reconnecter';
export const RAISONS_JETON = new Set(['refuse-ebay', 'refresh-failed']);

const n = (v) => { const x = Number(v); return Number.isFinite(x) && x > 0 ? x : null; };

// L'état d'UN compte à partir de sa `lecture` (status) : 'reconnecter' · 'muet' · 'ok' · null (pas su / rien rangé).
export function etatLectureEbay(lecture, maintenant = Date.now()) {
  if (!lecture || typeof lecture !== 'object') return null;
  const raison = lecture.raison ? String(lecture.raison) : '';
  const echecs = Number(lecture.echecs) || 0;
  if (!raison) return n(lecture.okA) ? 'ok' : null;
  if (raison === RAISON_DEFINITIVE && echecs >= 1) return 'reconnecter';
  if (RAISONS_JETON.has(raison) && echecs >= 2) return 'reconnecter';
  const ok = n(lecture.okA);
  if (echecs >= 3 && (!ok || maintenant - ok > MUET_MS)) return 'muet';
  return null;
}

// La carte, pour TOUS ses comptes (`comptes` = la réponse `status`). `null` : rien à dire.
// { cle: 'reconnecter' | 'muet', comptes: [{ pseudo, cle, depuis, okA }] } — reconnecter passe avant muet.
export function carteConnexionEbay(comptes, maintenant = Date.now()) {
  if (!Array.isArray(comptes)) return null;
  const parEtat = { reconnecter: [], muet: [] };
  for (const c of comptes) {
    if (!c || c.relie !== true) continue;
    const e = etatLectureEbay(c.lecture, maintenant);
    if (e === 'reconnecter' || e === 'muet') parEtat[e].push({ pseudo: String(c.pseudo || ''), cle: c.principal ? '' : String(c.cle || ''), depuis: n(c.lecture.depuis), okA: n(c.lecture.okA) });
  }
  if (parEtat.reconnecter.length) return { cle: 'reconnecter', comptes: parEtat.reconnecter };
  if (parEtat.muet.length) return { cle: 'muet', comptes: parEtat.muet };
  return null;
}
