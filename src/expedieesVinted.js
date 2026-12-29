// ══════════════════════════════════════════════════════════════════════════════
// LES VENTES À ENVOYER, RELUES UNE PAR UNE (1er déc., « ventes expédiées »)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (1er déc.) : « corrige les bugs, j'ai expédié les P-6000 et les Autry ». Mesuré (lecture seule, sa base) :
// `GET /api/v2/my_orders` répond 404 sur TOUS ses comptes depuis le 23 nov. (relevé des chemins vus par l'extension,
// `harvest_*_seen_urls.reponses`) — aucune liste de ventes ni d'achats n'a été rangée depuis, d'où « Vinted pas relu
// depuis 9 jours ». `GET /api/v2/transactions/{n°}` répond 200 : l'extension (5.477) relit désormais le DÉTAIL de
// chaque vente à envoyer (`harvest_{uid}_txn_{n°}`). Ici, l'app le lit, par le n° de transaction de SON bordereau
// (l'identité de la vente, §5), en scalaires (jamais `select=data`, §4.4) :
//   · `expediees` : les ventes que Vinted dit parties (api/_lib/depart-vente.js `expedieesParVinted`) ;
//   · `lus` : l'heure de la lecture de chaque détail — une vente relue il y a moins de 24 h n'est pas « Vinted pas relu ».
// Trois états : `undefined` en cours · `null` pas su (rien ne change) · { expediees, lus }.
import { expedieesParVinted } from '../api/_lib/depart-vente.js';

export const SEL_TXN_ENVOI = 'id,side:data->payload->transaction->>user_side,ss:data->payload->transaction->shipment->>status,su:data->payload->transaction->shipment->>status_updated_at,cap:data->>capturedAt';
export const TXS_ENVOI_MAX = 40;
export const FENETRE_ENVOI_J = 21;
const RE_TX = /^\d{6,20}$/;
const RE_ID_TXN = /^harvest_\d{1,20}_txn_(\d{6,20})$/;
const msDe = (v) => { if (Number.isFinite(v)) return v; const x = Date.parse(String(v || '')); return Number.isFinite(x) ? x : null; };

// Les n° des ventes au bordereau RÉCENT (21 jours) : ceux qu'on relit. `bordsParTx` : { tx → bordereau }.
export function txsEnvoiRecents(bordsParTx, maintenant = Date.now()) {
  const lim = maintenant - FENETRE_ENVOI_J * 86400000;
  const out = [];
  for (const [tx, b] of Object.entries(bordsParTx && typeof bordsParTx === 'object' ? bordsParTx : {})) {
    if (!RE_TX.test(tx)) continue;
    const r = msDe(b && b.receivedAt);
    if (r != null && r < lim) continue;
    out.push(tx);
  }
  return out.sort().slice(-TXS_ENVOI_MAX);
}

// Les lignes lues ⇒ { expediees: Map tx → { at, ss, lu }, lus: Map tx → ms }. `rows` non tableau ⇒ null (pas su).
export function envoisDeLignes(rows) {
  if (!Array.isArray(rows)) return null;
  const lignes = [], lus = new Map();
  for (const r of rows) {
    const m = RE_ID_TXN.exec(String((r && r.id) || ''));
    if (!m) continue;
    const tx = m[1], cap = msDe(r.cap);
    lignes.push({ tx, side: r.side, ss: r.ss, su: r.su, cap: r.cap });
    if (cap != null && String(r.side || '') === 'seller' && !(lus.get(tx) >= cap)) lus.set(tx, cap);
  }
  return { expediees: expedieesParVinted(lignes) || new Map(), lus };
}

// Une lecture pour tous (par paquets de 40 n°). `lireTout(requete, { strict })` rend un tableau ou null.
export async function lireEnvoisVinted(txs, lireTout) {
  const l = (Array.isArray(txs) ? txs : []).map(String).filter((t) => RE_TX.test(t));
  if (!l.length) return { expediees: new Map(), lus: new Map() };
  const rows = [];
  for (let i = 0; i < l.length; i += TXS_ENVOI_MAX) {
    // (27 déc., panne de la base) Avant : `or=(id.like.harvest_*_txn_N,…)` ×40 — quarante jokers au MILIEU, donc toutes les lignes `harvest…`
    // relues à chaque fois. Le n° exact (`meta->>id`, écrit par la base) dans la famille des transactions : la même ligne, par identité.
    const ou = l.slice(i, i + TXS_ENVOI_MAX).join(',');
    let r = null;
    try { r = await lireTout(`id=like.harvest_%25_txn_%25&meta->>id=in.(${ou})&select=${SEL_TXN_ENVOI}`, { strict: true }); } catch (_) { r = null; }
    if (!Array.isArray(r)) return null;
    rows.push(...r);
  }
  return envoisDeLignes(rows);
}

// La vente a-t-elle été relue (son détail) il y a moins de `fraisMs` ? `envois` : ce que rend `lireEnvoisVinted`.
export const detailVenteFrais = (envois, tx, fraisMs, maintenant = Date.now()) => {
  const lu = envois && envois.lus instanceof Map ? envois.lus.get(String(tx == null ? '' : tx)) : null;
  return Number.isFinite(lu) && maintenant - lu <= fraisMs;
};
