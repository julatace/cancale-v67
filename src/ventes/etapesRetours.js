// ── src/ventes/etapesRetours.js — OÙ EN EST CHAQUE RETOUR OU LITIGE (1er janv. 2027) ──────────────────────────────────────────
// Julien, sur « Retours et litiges » : « tu dois les assembler, et on doit voir lesquelles sont en train d'arriver ou pas, lesquelles sont en cours ».
// UNE liste, rangée par avancement. AUCUNE règle neuve : l'étape d'un retour est celle de `retoursNatif` (prouvée), le cas d'un litige
// celui de src/litiges/litigesSite.js. Ce que rien ne prouve reste « sans nouvelles » : jamais « en chemin » ni « arrivé » par supposition.
//   regler  : réclamation ouverte, à répondre       · arrive : chez lui ou au point relais, un geste à faire
//   chemin  : expédié, en transit                    · attente : accepté ou remboursé, aucun suivi lu
//   fini    : remis en stock, remboursé et rendu, ancien
// Module PUR (scripts/audit-retours-assembles.cjs, avec mutations).
export const ETAPES_LISTE = Object.freeze(['regler', 'arrive', 'chemin', 'attente', 'fini']);
const DE_RETOUR = Object.freeze({ enroute: 'chemin', transit: 'chemin', point: 'arrive', recu: 'arrive', averifier: 'arrive', initie: 'attente', rembourse: 'attente', remis: 'fini' });
export const etapeDuRetour = (r) => (!r ? null : r.ancien ? 'fini' : DE_RETOUR[r.etape] || 'attente');
export const etapeDuLitige = (f) => (!f ? null : f.cas === 'rembourse' ? 'fini' : 'regler');
// Les quatre points de la rangée (demandé · parti · en transit · arrivé) : le nombre de points PROUVÉS, null = pas de trajet à montrer.
export const pointsDuTrajet = (r) => (!r ? null : ({ initie: 1, enroute: 2, transit: 3, point: 4, recu: 4, averifier: 4, remis: 4 })[r.etape] || null);

// `retours` : rangs de `retoursNatif` ; `litiges` : [{ site, f }]. Une même vente (SON n° de transaction) n'est jamais dite deux fois : sa
// réclamation porte alors le retour (`retour`), et c'est elle qui demande un geste.
export function assembler({ retours = [], litiges = [] } = {}) {
  const parTx = new Map((retours || []).filter((r) => r && r.tx).map((r) => [String(r.tx), r])), pris = new Set(), out = [];
  for (const x of litiges || []) {
    const f = x && x.f; if (!f) continue;
    const r = f.identite && f.identite.sorte === 'transaction' ? parTx.get(String(f.identite.valeur)) || null : null;
    // « Retour demandé » et son colis suivi : la même chose, et c'est le colis qui dit où ça en est, avec SES gestes (« Remettre en ligne »).
    if (r && f.cas === 'retour') continue;
    if (r) pris.add(r.cle);
    const e = etapeDuLitige(f);
    out.push({ cle: 'l:' + f.cle, sorte: 'litige', site: x.site, f, retour: r, etape: e === 'fini' && r ? etapeDuRetour(r) : e, t: Number(f.t) || 0, presse: !!f.presse });
  }
  for (const r of retours || []) { if (!r || pris.has(r.cle)) continue; out.push({ cle: 'r:' + r.cle, sorte: 'retour', site: r.site || 'vinted', r, etape: etapeDuRetour(r), t: 0, presse: false }); }
  return ETAPES_LISTE.map((etape) => ({ etape, lignes: out.filter((l) => l.etape === etape).map((l, i) => [l, i]).sort((a, b) => (b[0].presse - a[0].presse) || a[1] - b[1]).map((x) => x[0]) }));
}
