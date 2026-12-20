// ── src/etatExtension/relecture.js — LA RELECTURE SANS NAVIGUER, dite compte par compte (20 déc. 2026, ext. 5.732) ──────
// Julien (20 déc.) : « il faut que je navigue sur Vinted pour que ça lise, alors que ce n'est pas normal » ; « ça doit marcher
// sur tous les sites ». L'extension relit seule les annonces de chaque compte ouvert dans un onglet (Vinted, Vestiaire,
// Leboncoin) et pose dans SA présence (`data.relecture`) : par compte `site:id` → { lu, prochain, code, jusqua, n }, par site
// le code général (`g.vinted.code` : pas d'onglet, endormi, pas connecté). La règle PURE ci-dessous choisit ce que l'app dit :
//   · « Relu il y a 3 min » (l'heure de la dernière relecture complète, la plus récente des navigateurs allumés) ;
//   · la RAISON quand elle n'a pas lieu (« pause de Vinted jusqu'à 14:32 », « aucun onglet ouvert », « extension pas connectée »).
// Une extension d'avant la 5.732 (aucune présence ne porte `relecture`) ⇒ rien n'est dit (null) : jamais une raison inventée.
// Aucune lecture, aucun rendu, aucune langue (les codes sont traduits par l'écran : `voy.rf.c.<code>`).
export const CODES_RELECTURE = Object.freeze(['onglet', 'endormi', 'deconnecte', 'session', 'extension', 'pause', 'robot', 'prudence', 'autre-compte', 'budget', 'base', 'favoris', 'arret', 'liste-pas-vue', 'muet', 'partiel', 'stockage']);
export const RELECTURE_ALLUMEE_MS = 4 * 60000;   // la présence d'un navigateur allumé (même seuil que le voyant)
const str = (v) => String(v == null ? '' : v).trim();
const n = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);

// `presences` : les présences lues (undefined = en lecture · null = pas su · liste). Rend null (rien à dire) ou
// { lu, prochain, code, jusqua, n } — `code` '' quand tout va bien.
export function relectureDuCompte(presences, { site, id }, maintenant = Date.now()) {
  if (!Array.isArray(presences)) return null;
  const s = str(site), i = str(id).replace(/^lbc-account:/i, '');
  if (!s || !i) return null;
  const cle = `${s}:${i}`;
  const avec = presences.filter((p) => p && p.relecture && typeof p.relecture === 'object' && p.relecture.s && typeof p.relecture.s === 'object');
  if (!avec.length) return null;                                   // aucune extension 5.732 : on ne dit rien
  const allumees = avec.filter((p) => n(p.atMs) && maintenant - n(p.atMs) < RELECTURE_ALLUMEE_MS && n(p.atMs) <= maintenant + 120000);
  // La dernière relecture COMPLÈTE connue (tous navigateurs, même éteints : c'est une date, pas une promesse).
  let lu = 0;
  for (const p of avec) { const e = p.relecture.s[cle]; if (e && n(e.lu) && n(e.lu) <= maintenant + 120000) lu = Math.max(lu, n(e.lu)); }
  if (!allumees.length) return { lu, prochain: 0, code: 'extension', jusqua: 0, n: null };
  // Le navigateur allumé qui a CE compte (le plus frais) ; sinon le code général du site du plus frais.
  const tri = allumees.slice().sort((a, b) => n(b.atMs) - n(a.atMs));
  const lui = tri.find((p) => p.relecture.s[cle]);
  const e = lui ? lui.relecture.s[cle] : null;
  const g = (tri[0].relecture.g || {})[s];
  const codeG = g && CODES_RELECTURE.includes(str(g.code)) ? str(g.code) : '';
  if (!e) return codeG ? { lu, prochain: 0, code: codeG, jusqua: 0, n: null } : (lu ? { lu, prochain: 0, code: '', jusqua: 0, n: null } : null);
  let code = CODES_RELECTURE.includes(str(e.code)) ? str(e.code) : '';
  const jusqua = n(e.jusqua) > maintenant ? n(e.jusqua) : 0;
  if ((code === 'pause' || code === 'prudence') && !jusqua) code = '';   // la pause est finie : plus rien à dire
  // Le compte n'est plus dans un onglet de ce navigateur : le code général du site (pas d'onglet, endormi…) passe devant.
  if (!code && codeG) code = codeG;
  return { lu, prochain: code ? 0 : n(e.prochain), code, jusqua, n: Number.isInteger(e.n) ? e.n : null };
}
