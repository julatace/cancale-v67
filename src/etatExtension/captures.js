// ── src/etatExtension/captures.js — CE QUI A ÉTÉ LU, ET QUAND, compte par compte (19 déc. 2026) ───────────────────────
// Le voyant (et la ligne « Relu il y a 12 min » d'Annonces) dit la DERNIÈRE LECTURE rangée de chaque compte Vinted et ce
// qu'elle portait : annonces, ventes, messages. Une lecture, projetée (trois scalaires par ligne : `meta->>capturedAt`,
// `data->>nItems` — jamais `select=data`, §4.4 ; la date est `capturedAt`, jamais `updated_at`, §4.3), partagée par tous
// les écrans (une seule en vol, gardée 60 s), relue onglet visible. Une lecture ratée ⇒ `null` (« pas su »), jamais
// « jamais lu ». Leboncoin et Vestiaire : leurs lignes n'ont pas cette forme — leur lecture n'est pas dite ici (pas su).
import React from 'react';
import { relireSiVisible } from '../rythmeLectures.js';
import { SORTES_PREUVE_LU } from '../brancher/compteLu.js';

export const SORTES_VOYANT = Object.freeze({ listings: 'annonces', orders_sold: 'ventes', inbox: 'messages' });
// (20 déc., relecture-fond) « Lu il y a … » PAR SORTE de données : les trois du voyant, plus les achats, les avis reçus et les
//   notifications (favoris, abonnés). (30 déc.) La date « Relu » du compte : annonces, ventes ou achats (src/brancher/compteLu.js).
export const SORTES_FRAICHEUR = Object.freeze({ listings: 'annonces', orders_sold: 'ventes', orders_purchased: 'achats', inbox: 'messages', feedbacks: 'avis', notifications: 'notifications' });
export const REQUETE_CAPTURES_VOYANT = 'app_data?or=(id.like.harvest_*_listings,id.like.harvest_*_orders_sold,id.like.harvest_*_inbox,id.like.harvest_*_orders_purchased,id.like.harvest_*_feedbacks,id.like.harvest_*_notifications)&select=id,cap:meta-%3E%3EcapturedAt,n:data-%3E%3EnItems&limit=600';
const RE = /^harvest_(\d{1,20})_(listings|orders_sold|inbox|orders_purchased|feedbacks|notifications)$/;

// PUR : les lignes projetées ⇒ { lus: { 'vinted:uid': ms }, detail: { 'vinted:uid': { annonces, ventes, messages, at } }, __sites }.
export function capturesDepuisLignes(rows) {
  if (!Array.isArray(rows)) return null;
  const lus = { __sites: ['vinted'] }, detail = {};
  for (const r of rows) {
    const m = RE.exec(String((r && r.id) || '')); if (!m) continue;
    const t = Date.parse(String((r && r.cap) || ''));
    const k = 'vinted:' + m[1];
    const d = detail[k] || (detail[k] = {});
    const n = Number(r && r.n);
    const voyant = !!SORTES_VOYANT[m[2]];
    // (30 déc., revue onboarding) La DATE « Lu il y a » suit la règle unique « compte lu » (src/brancher/compteLu.js) : annonces,
    // ventes ou achats — une boîte relue seule ne fait plus dire « Lu il y a 2 min » pendant que Premiers pas dit « jamais lu ».
    const preuve = SORTES_PREUVE_LU.includes(m[2]);
    if (voyant && Number.isInteger(n) && n >= 0) d[SORTES_VOYANT[m[2]]] = n;
    if (Number.isFinite(t) && t > 0) {
      const q = d.quand || (d.quand = {}); const so = SORTES_FRAICHEUR[m[2]];
      if (!(q[so] >= t)) q[so] = t;
      if (preuve) { if (!(lus[k] >= t)) lus[k] = t; if (!(d.at >= t)) d.at = t; }
    }
  }
  return { lus, detail };
}
export const detailCapturesVoyant = (caps, site, id) => (caps && caps.detail ? caps.detail[site + ':' + id] || null : null);

let memo = { at: 0, val: undefined, vol: null };
const abonnes = new Set();
async function lire(base, entetes) {
  if (memo.vol) return memo.vol;
  memo.vol = (async () => {
    let rows = null;
    try { const r = await fetch(`${base}/${REQUETE_CAPTURES_VOYANT}`, { headers: typeof entetes === 'function' ? entetes() : entetes || {}, cache: 'no-store' }); rows = r.ok ? await r.json() : null; } catch (_) { rows = null; }
    const v = capturesDepuisLignes(rows);
    // Une relecture ratée ne fait pas oublier ce qui a été lu.
    memo = { at: Date.now(), val: v === null && memo.val ? memo.val : v, vol: null };
    for (const f of abonnes) { try { f(); } catch (_) {} }
    return memo.val;
  })();
  return memo.vol;
}

// Sur SON geste (la feuille qui s'ouvre) : relu si la dernière lecture a plus d'une minute.
export const relireCapturesVoyant = (base, entetes) => { if (base && Date.now() - memo.at > 60000) lire(base, entetes); };

// `undefined` = en lecture · `null` = pas su · { lus, detail }.
export function useCapturesVoyant({ base, entetes, comptes = [] }) {
  const [, rafraichir] = React.useState(0);
  React.useEffect(() => { const f = () => rafraichir((n) => n + 1); abonnes.add(f); return () => abonnes.delete(f); }, []);
  const avecVinted = (Array.isArray(comptes) ? comptes : []).some((c) => c && c.site === 'vinted');
  React.useEffect(() => {
    if (!base || !avecVinted) return undefined;
    // (1er janv. 2027, charge-navigateur « ventes » 1,1/min) Le tic de 5 min relisait pour rien : la veille annonce ces lignes (`signal`), et c'est elle qui
    // fait relire — jamais plus d'une lecture en 4 min, comme avant : un signal plus tôt attend la fin des 4 min. Veille muette ⇒ le tic reprend seul.
    let t = 0, manque = false;
    const go = () => { const reste = 240000 - (Date.now() - memo.at); if (reste < 0) { lire(base, entetes); return; } if (memo.at && !t) t = setTimeout(() => { t = 0; if (document.visibilityState === 'hidden') manque = true; else go(); }, reste + 1); };
    const vis = () => { if (manque && document.visibilityState !== 'hidden') { manque = false; go(); } };   // signalé onglet caché : relu au retour
    if (Date.now() - memo.at > 240000) go();
    document.addEventListener('visibilitychange', vis);
    const stop = relireSiVisible(go, 300000, { signal: ['annonces', 'ventes', 'achats', 'messages'] });
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', vis); stop(); };   // (19 déc., banc charge-navigateur : au repos, la veille + au plus 1 lecture/min) toutes les 5 min, la feuille relit à son ouverture
  }, [base, entetes, avecVinted]);
  return avecVinted ? memo.val : { lus: { __sites: ['vinted'] }, detail: {} };
}
