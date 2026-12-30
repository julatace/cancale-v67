// ═══════════════════════════════════════════════════════════════════════════
// MES CHIFFRES — LES LECTURES (19 déc. 2026, lot stats-vendeur)
// ═══════════════════════════════════════════════════════════════════════════
// Ce que « Mes chiffres » lit en plus du relevé de Ventes (déjà sur l'appareil). Toujours des PROJECTIONS (CLAUDE.md §4.4 :
// jamais `select=data` sur une ligne lourde), par `lireTout` (pagination, §4.5), une fois par dix minutes, et seulement
// quand le bloc qui en a besoin paraît. Une lecture ratée rend `null` (« — »), jamais `[]` ni 0.
//   · offres conclues : la transaction projetée (la forme de `venteParOffre`, la même que Statistiques › Offres) ;
//   · messages aux favoris : `favoris_reponses_{uid}_{nav}` (`e`), la ligne que lit déjà Ma journée ;
//   · gestes de l'extension : `journal_vrm_{uid}_{nav}` (`e`) — republications (a = l'ancienne, b = la nouvelle) et
//     baisses de prix (a = l'annonce), 30 jours ;
//   · conversations CÔTÉ VENDEUR : l'acheteur, la transaction et les messages (le temps de réponse).
// ═══════════════════════════════════════════════════════════════════════════
import { gestesDesJournaux, baissesDesCommandes, reponsesIA } from './statsAutomatismes.js';
import { prefixeLike } from './motifLike.js';

const DIX_MIN = 10 * 60 * 1000;
const memo = new Map();
async function enMemoire(cle, owner, lire) {
  const m = memo.get(cle);
  if (m && m.owner === owner && Date.now() - m.at < DIX_MIN) return m.v;
  let v = null;
  try { v = await lire(); } catch (_) { v = null; }
  if (v != null) memo.set(cle, { owner, at: Date.now(), v });
  return v;
}
export const viderMemoStatsVendeur = () => memo.clear();

export const SEL_TXN_OFFRES = 'id=like.harvest_%25_txn_%25&select=tx:meta->>id,sys:data->payload->transaction->offer->>is_system,op:data->payload->transaction->offer->price->>amount,oc:data->payload->transaction->offer->price->>currency_code,ic:data->payload->transaction->order->>item_count,ip:data->payload->transaction->order->items->0->price->>amount,icur:data->payload->transaction->order->items->0->price->>currency_code';
export const SEL_FAVORIS = 'id=like.favoris_reponses_%25&select=id,e:data->e';
export const SEL_JOURNAL = 'id=like.journal_vrm_%25&select=id,e:data->e';
export const SEL_CONVS = 'id=like.harvest_%25_conv_%25&data->payload->conversation->transaction->>current_user_side=eq.seller&select=id,opp:data->payload->conversation->opposite_user->>id,tx:data->payload->conversation->transaction->>id,msgs:data->payload->conversation->messages';

export function lireOffresTxn({ lireTout, owner }) {
  return enMemoire('txn', owner, async () => {
    const r = await lireTout(SEL_TXN_OFFRES, { strict: true });
    if (!Array.isArray(r)) return null;
    const txn = {}; for (const x of r) if (x && x.tx) txn[String(x.tx)] = { sys: x.sys, op: x.op, oc: x.oc, ic: x.ic, ip: x.ip, icur: x.icur };
    return txn;
  });
}
// Les envois PARTIS à des favoris, une fois chacun (le compte vient de l'identifiant de la ligne, jamais du contenu).
export function envoisDesLignes(rows) {
  if (!Array.isArray(rows)) return null;
  const vus = new Set(), out = [];
  for (const r of rows) {
    const m = /^favoris_reponses_(\d{1,20})_[A-Za-z0-9-]{1,64}$/.exec(String((r && r.id) || ''));
    if (!m || !Array.isArray(r.e)) continue;
    for (const e of r.e) { const k = m[1] + ':' + (e && e.t) + ':' + (e && e.i); if (!e || vus.has(k)) continue; vus.add(k); out.push({ ...e, compte: m[1] }); }
  }
  return out;
}
export function lireEnvoisFavoris({ lireTout, owner }) {
  return enMemoire('fav', owner, async () => envoisDesLignes(await lireTout(SEL_FAVORIS, { strict: true })));
}
// Les gestes du journal : { republications: [{ ancien, item (la nouvelle), t }], baisses: [{ item, t, auto }] }.
export function gestesDuJournal(rows) {
  if (!Array.isArray(rows)) return null;
  const republications = [], baisses = [], vus = new Set();
  for (const r of rows) {
    if (!/^journal_vrm_\d{1,20}_/.test(String((r && r.id) || '')) || !Array.isArray(r.e)) continue;
    for (const e of r.e) {
      if (!e || !Number.isFinite(Number(e.t))) continue;
      const k = e.s + ':' + e.t + ':' + e.a + ':' + e.b; if (vus.has(k)) continue; vus.add(k);
      if (e.s === 'republiee' && /^\d{3,20}$/.test(String(e.b || '')) && /^\d{3,20}$/.test(String(e.a || ''))) republications.push({ ancien: String(e.a), item: String(e.b), t: Number(e.t) });
      else if (e.s === 'baisse_prix' && /^\d{3,20}$/.test(String(e.a || ''))) baisses.push({ item: String(e.a), t: Number(e.t), auto: e.auto === true || (typeof e.auto === 'string' && !!e.auto) });
    }
  }
  return { republications, baisses };
}
// (22 déc., Mes automatismes) Les lignes BRUTES du journal, lues une fois (10 min) et partagées : « après une republication »
// (`gestesDuJournal`) et « Mes automatismes » (src/statsAutomatismes.js `gestesDesJournaux`) ne relisent pas deux fois.
const lireLignesJournal = ({ lireTout, owner }) => enMemoire('jrnRows', owner, async () => { const r = await lireTout(SEL_JOURNAL, { strict: true }); return Array.isArray(r) ? r : null; });
export function lireJournalGestes(o) {
  return lireLignesJournal(o).then((r) => (r ? gestesDuJournal(r) : null));
}
// Les republications par IDENTITÉ : le journal des gestes et celui de VRM (`vrm_repub_journal` : nouvelle → { anc, at }),
// une fois chacune ; `avant` = la mise en ligne LUE de l'ancienne annonce (null = pas su).
export function evenementsRepublication({ journal, repub, items }) {
  if (!journal && !repub) return null;
  const out = new Map();
  for (const x of (journal && journal.republications) || []) out.set(x.item, { item: x.item, ancien: x.ancien, t: x.t });
  for (const [nid, e] of Object.entries(repub || {})) if (e && e.anc && Number.isFinite(e.at) && !out.has(nid)) out.set(nid, { item: nid, ancien: e.anc, t: e.at });
  return [...out.values()].map((e) => { const it = items && items[e.ancien]; const c = it && Number(it.createdTs); return { ...e, avant: Number.isFinite(c) && c > 0 ? (c < 1e12 ? c * 1000 : c) : null }; });
}
// ── (22 déc.) MES AUTOMATISMES — ce que lit le groupe « Mes automatismes » (src/statsAutomatismes.js), projeté, une fois par 10 min.
//   · le journal Vinted (partagé, ci-dessus) ET celui de Vestiaire (`journal_vc_{compte}_{nav}`) : les offres du moteur ;
//   · les commandes de prix déposées PAR LA RÈGLE (`cmd_prix_*`, `meta` seulement : jamais `data`) ;
//   · l'IA (`vrm_ra_{uid}`, `j`) : le texte de chaque réponse est jeté à la lecture (`reponsesIA`), jamais gardé.
// Une des lectures ratée ⇒ `null` pour SA source seulement (« — » dans SA section).
export const SEL_JOURNAL_VC = 'id=like.journal_vc_%25&select=id,e:data->e';
export const SEL_BAISSES_REGLE = 'id=like.cmd_prix_%25&meta->>source=eq.regle&select=id,src:meta->>source,etat:meta->>etat,cle:meta->>cle,uid:meta->>uidRegle,prix:meta->>prix,avant:meta->>prixAvant,fini:meta->>finiLe,dem:meta->>demandeLe';
// (23 déc.) `_` est un joker de LIKE : `vrm_ra_%` attrapait aussi `vrm_rappel_essai_…` ⇒ préfixe échappé (src/motifLike.js).
export const SEL_IA = `id=like.${prefixeLike('vrm_ra_')}&select=id,j:data->j`;
export function lireGestesAutomatismes(o) {
  return enMemoire('jrnAuto', o.owner, async () => {
    const [v, c] = await Promise.all([lireLignesJournal(o), o.lireTout(SEL_JOURNAL_VC, { strict: true }).catch(() => null)]);
    return Array.isArray(v) && Array.isArray(c) ? gestesDesJournaux(v.concat(c)) : null;
  });
}
export function lireBaissesRegle({ lireTout, owner }) {
  return enMemoire('baisseRegle', owner, async () => baissesDesCommandes(await lireTout(SEL_BAISSES_REGLE, { strict: true })));
}
export function lireReponsesIA({ lireTout, owner }) {
  return enMemoire('ia', owner, async () => reponsesIA(await lireTout(SEL_IA, { strict: true })));
}
export function lireConversations({ lireTout, owner }) {
  return enMemoire('conv', owner, async () => {
    const r = await lireTout(SEL_CONVS, { strict: true });
    if (!Array.isArray(r)) return null;
    return r.map((x) => ({ compte: (/^harvest_(\d+)_conv_/.exec(String(x.id || '')) || [])[1] || '', opp: x.opp == null ? '' : String(x.opp), tx: x.tx == null ? '' : String(x.tx), messages: Array.isArray(x.msgs) ? x.msgs : [] }));
  });
}
