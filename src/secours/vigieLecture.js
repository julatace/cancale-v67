// ═══════════════════════════════════════════════════════════════════════════
// LA VIGIE, CÔTÉ LECTURE — ce qu'un écart de forme EMPÊCHE vraiment (24 déc., bulle-forme-24dec)
// ═══════════════════════════════════════════════════════════════════════════
// Capture de Julien (24 déc., production, iPhone, Aujourd'hui) : une pastille flottante « Vinted a changé une page » posée
// PAR-DESSUS « Dernières ventes ». Mesuré dans la base : la seule cause était la vigie (ext. 5.771, `vc` de la fiche du
// navigateur) qui notait `statut:404` sur `/api/v2/my_orders` — une adresse que Vinted a retirée le 23 NOV. et que
// l'extension a remplacée par `escrow-orders` en 5.510 ; elle la retente une fois par jour, chaque essai faisait un
// « événement ». Ses ventes, elles, avaient été relues 1 h avant (54, par la nouvelle adresse). FAUSSE ALERTE.
// Règles (CLAUDE.md §2.7, §2.10) : une alerte « rien à faire de ton côté » ne flotte JAMAIS sur le contenu (la pastille du
// mode secours ne la dit plus : src/secours/BandeauSecours.jsx, `vigie: false`) ; elle est dite à sa place, UNE fois
// (Aujourd'hui, « Compris ») et dans « Tout va bien ? » — par src/AlerteFormeVinted.jsx — avec l'EFFET concret
// (« Tes ventes et achats Vinted ne se lisent plus depuis le 23 décembre »), jamais « une page ».
// Un écart n'est dit que s'il casse VRAIMENT une lecture :
//   · l'adresse remplacée et connue morte (`my_orders` 404) n'est jamais dite ;
//   · une lecture de la même famille RANGÉE APRÈS le premier écart (`harvest_*_orders_sold`… `capturedAt` > `prem`) prouve
//     que la lecture a survécu : rien n'est dit ;
//   · « pas su » (navigateurs ou lectures pas lus) ⇒ rien n'est affirmé ;
//   · revenu (`rev`), plus revu depuis 3 jours, navigateur pas vu depuis 3 jours ⇒ plus rien.
// Règle PURE (aucune lecture, aucun rendu, aucune langue) ; exécutée par scripts/audit-vigie-lecture.cjs.
// ═══════════════════════════════════════════════════════════════════════════

export const VIGIE_LECTURE_MS = 3 * 86400000;
// Les lignes témoins : une lecture rangée de la famille (projection scalaire, jamais select=data).
export const FILTRE_TEMOINS = 'id=like.harvest_*&or=(id.like.*_orders_sold,id.like.*_orders_purchased,id.like.*_listings,id.like.*_inbox)';
export const SELECT_TEMOINS = 'id,c:data->>capturedAt';
// Les adresses que Vinted a retirées et que l'extension ne lit plus (elle les retente pour voir si elles reviennent) :
// leur refus est l'état connu, pas un changement.
export const VIGIE_ADRESSES_MORTES = Object.freeze(['commandes|statut:404']);
// Le point de la vigie ⇒ sa famille (les fiches d'avant 5.774 n'ont pas `f`).
const P_VERS_F = Object.freeze({ boite: 'conversations', conversation: 'conversations', transaction: 'transactions', commandes: 'transactions', commandes_escrow: 'transactions', annonces: 'dressing', annonce: 'dressing', profil: 'profil' });
// La famille ⇒ ce qui ne se lit plus (la page de l'alerte) et les lignes qui prouvent le contraire.
export const FAMILLES_VIGIE = Object.freeze({
  transactions: { page: 'commandes', temoin: /^harvest_\d{1,20}_orders_(?:sold|purchased)$/ },
  dressing: { page: 'annonces', temoin: /^harvest_\d{1,20}_listings$/ },
  conversations: { page: 'messagerie', temoin: /^harvest_\d{1,20}_inbox$/ },
  profil: { page: 'profil', temoin: null },
});
const TEXTES = Object.freeze({
  commandes: 'Tes ventes et achats Vinted ne se lisent plus depuis le {date}',
  annonces: 'Tes annonces Vinted ne se lisent plus depuis le {date}',
  messagerie: 'Tes messages Vinted ne se lisent plus depuis le {date}',
  profil: 'Ton profil Vinted ne se lit plus depuis le {date}',
});
const RE_CH = /^(?:statut:(?:400|404|410)|pas-json|cle-disparue:[a-z_]+(?:\[\])?(?:\.[a-z_]+)?|type-change:[a-z_]+(?:\[\])?(?:\.[a-z_]+)?:[a-z]{2,10}>[a-z]{2,10})$/;
const ms = (v) => { const t = Number(v); return Number.isFinite(t) && t > 1e11 && t < 1e14 ? t : null; };
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

export const texteVigie = (page) => TEXTES[page] || null;

// appareils : lignes `ext_appareil_*` de la porte ({ id, atMs, vc }) · temoins : lignes { id, c } (capturedAt).
// Rend null (pas su) ou [{ page, texte, depuis, cle, source: 'vigie' }] — une par page, le plus ancien écart.
export function alertesVigie({ appareils, temoins, maintenant = Date.now() } = {}) {
  if (!Array.isArray(appareils) || !Array.isArray(temoins)) return null;
  const t0 = Number(maintenant) || Date.now();
  const lu = {};   // famille ⇒ dernière lecture rangée (ms)
  for (const r of temoins) {
    const x = obj(r); if (!x) continue;
    const c = Date.parse(String(x.c || ''));
    if (!Number.isFinite(c)) continue;
    for (const [f, d] of Object.entries(FAMILLES_VIGIE)) if (d.temoin && d.temoin.test(String(x.id || '')) && !(lu[f] >= c)) lu[f] = c;
  }
  const parPage = new Map();
  for (const row of appareils) {
    const r = obj(row); if (!r) continue;
    if (!/^ext_appareil_[0-9a-f]{6,32}$/.test(String(r.id || ''))) continue;
    const vu = ms(r.atMs);
    if (vu == null || t0 - vu > VIGIE_LECTURE_MS) continue;
    for (const v of Array.isArray(r.vc) ? r.vc : []) {
      const e = obj(v); if (!e) continue;
      const ch = String(e.ch || ''), p = String(e.p || '');
      const prem = ms(e.prem), dern = ms(e.dern);
      if (e.rev != null || prem == null || dern == null || !RE_CH.test(ch)) continue;
      if (t0 - dern > VIGIE_LECTURE_MS || dern > t0 + 3600000) continue;
      if (VIGIE_ADRESSES_MORTES.includes(`${p}|${ch}`)) continue;
      const f = FAMILLES_VIGIE[e.f] ? e.f : P_VERS_F[p];
      const fam = FAMILLES_VIGIE[f];
      if (!fam) continue;   // favoris, avis, écritures : la porte des gestes s'en charge, rien à dire ici
      if (lu[f] != null && lu[f] > prem) continue;   // une lecture rangée APRÈS l'écart : elle a survécu
      const avant = parPage.get(fam.page);
      if (!avant || prem < avant.depuis) parPage.set(fam.page, { page: fam.page, texte: TEXTES[fam.page], depuis: prem, cle: `vigie|${p}|${ch}`, source: 'vigie' });
    }
  }
  return [...parPage.values()].sort((a, b) => a.depuis - b.depuis);
}
