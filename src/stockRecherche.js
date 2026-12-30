// ═══════════════════════════════════════════════════════════════════════════
// LA RECHERCHE DU STOCK, JUGÉE UNE FOIS PAR REQUÊTE (29 déc., revue Stock n° 28, 32, 46)
// ═══════════════════════════════════════════════════════════════════════════
// `motsQ` : les mots tapés (minuscules, sans accents, préfixes « n° », « # » déjà ôtés). Rend { qEstNum, correspond(f), exactNum(f) }.
//   · un mot de la FORME d'un numéro (« 12 », « b125 ») se juge par IDENTITÉ (`cle`) : « 12 » ne montre pas la N°128 — avec un
//     seul mot ou plusieurs (n° 32) ; il peut aussi être une taille : un MOT entier du titre (« 42 »).
//   · un mot avec « . » ou « , » entre des chiffres est une POINTURE (« 42.5 », « 44,5 ») : jamais un N° (« 42.5 » n'est pas la
//     N°425, n° 28) ; cherché tel quel dans le titre, « , » lu « . ».
//   · un autre mot : une partie du titre.
// Les expressions sont bâties UNE fois par requête (n° 46), jamais une par article.
const echapper = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const FORME_NUM = /^[a-z]{0,3}\d+$/i;
const POINTURE = /^\d+[.,]\d+$/;
export function rechercheStock(motsQ, { cle, sansAccent }) {
  const mots = (Array.isArray(motsQ) ? motsQ : []).filter(Boolean);
  const juges = mots.map((w) => {
    if (POINTURE.test(w)) { const p = w.replace(',', '.'); return { type: 'pointure', re: new RegExp('(^|[^0-9.,])' + echapper(p).replace('\\.', '[.,]') + '([^0-9]|$)') }; }
    if (FORME_NUM.test(w) && /\d/.test(w) && cle(w)) { const nu = w.replace(/[^0-9a-z]/g, ''); return { type: 'num', cle: cle(w), re: /^\d+$/.test(nu) ? new RegExp('(^|[^0-9.,])' + nu + '([^0-9.,]|$)') : null }; }
    return { type: 'mot', w };
  });
  const qEstNum = juges.length === 1 && juges[0].type === 'num';
  const titreDe = (f) => sansAccent(f && f.title);
  const correspond = (f) => {
    if (!juges.length) return true;
    const t = titreDe(f); const k = cle(f && f.numero);
    return juges.every((j) => (j.type === 'num' ? (k === j.cle || (!!j.re && j.re.test(t))) : j.type === 'pointure' ? j.re.test(t) : t.includes(j.w)));
  };
  const exactNum = (f) => qEstNum && cle(f && f.numero) === juges[0].cle;
  return { qEstNum, correspond, exactNum };
}
