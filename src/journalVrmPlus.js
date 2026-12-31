// ═══════════════════════════════════════════════════════════════════════════
// « CE QUE VRM A FAIT POUR TOI » — LES GESTES AUTOMATIQUES QUI MANQUAIENT AU JOURNAL (11 déc., lot confiance-argent)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (11 déc., « fais tout ce que tu as dit ») : une liste lisible du jour et des 7 derniers jours de chaque geste
// AUTOMATIQUE. Le journal existe (Réglages → Journal, `/api/compte?mode=journal`, src/securiteCompte.js : offres
// acceptées/refusées, baisses, masquages, retraits eBay, bordereaux, republications…). Il lui manquait trois gestes que
// VRM fait seul et qui ont DÉJÀ leur registre — aucun second registre n'est créé, chacun est LU tel quel :
//   · la facture envoyée à l'acheteur (`email_invoice_*`, champ `envoi` posé par le serveur : api/_lib/facture-pro.js,
//     facture-conversation.js, facture-ebay-message.js) — lue PROJETÉE (`SELECT_FACTURES_PRO`, jamais le PDF, §4.4) ;
//   · le N° réattribué pour régler un doublon (`vrm_numeros_journal`, append-only, src/historiqueNumero.js, `quoi:
//     'doublon'`) — l'article par SON identifiant d'annonce, jamais un titre ;
//   · les e-mails rangés (`email_reception_*`, état « integre ») — COMPTÉS par jour (une ligne « 12 e-mails rangés »,
//     jamais 12 lignes), lus projetés (`at`, `etat`) sur les 7 derniers jours seulement.
// Trois états (§5) : une source pas lue rend `null` et est NOMMÉE sous la liste (« Pas pu lire : … ») ; lue vide ⇒ [].
// Module PUR (aucune lecture ici) : `scripts/audit-journal-vrm-plus.cjs` l'exécute.
import { jourParis } from './dateParis.js';

const ms = (v) => { if (v == null || v === '') return null; const n = typeof v === 'number' ? v : /^\d+$/.test(String(v)) ? Number(v) : Date.parse(String(v)); return Number.isFinite(n) && n > 0 ? n : null; };
const txt = (v) => (v == null ? '' : String(v).trim());

// Les factures ENVOYÉES (`envoi.etat === 'envoyee'`), au moment de l'envoi. En cours, refusée ⇒ pas un geste fait.
export function evenementsFactures(rows) {
  if (!Array.isArray(rows)) return null;
  const out = [];
  for (const x of rows) {
    const e = x && x.envoi && typeof x.envoi === 'object' ? x.envoi : null;
    const at = e && e.etat === 'envoyee' ? ms(e.at) : null;
    if (at == null || !txt(x.numero)) continue;
    out.push({ at, type: 'facture_envoyee', auto: e.auto === true, resultat: 'ok', compte: null,
      cle: { facture: txt(x.numero), tx: /^\d{1,20}$/.test(txt(x.transaction)) ? txt(x.transaction) : null }, preuve: 'facture:' + txt(x.numero), source: 'factures' });
  }
  return out;
}

// Les N° réattribués par la règle des doublons (§5 b) : `quoi: 'doublon'` seulement (une saisie à la main, une reprise
// de republication, un N° écrit ne sont pas un geste automatique de VRM sur un doublon).
export function evenementsNumeros(journal) {
  if (!Array.isArray(journal)) return null;
  const out = [];
  for (const l of journal) {
    if (!l || l.quoi !== 'doublon') continue;
    const at = ms(l.at); if (at == null || !txt(l.num)) continue;
    out.push({ at, type: 'numero_reattribue', auto: true, resultat: 'ok', compte: null, cle: { item: /^\d{1,20}$/.test(txt(l.id)) ? txt(l.id) : null },
      num: txt(l.num), de: txt(l.de) || null, preuve: 'numeros', source: 'numeros' });
  }
  return out;
}

// (30 déc. soir, Julien : « Donner le N° tout seul ») LES N° DONNÉS TOUT SEULS : une ligne discrète « N° 42 donné à <titre> ».
// Lus sur les FICHES (`vinted_annonce_numeros`), le registre du N° lui-même — qu'il ait été donné par l'app ou par le serveur à la
// capture (`poseParServeur`) : un N° NEUF de VRM (`auto`), jamais une reprise, un N° écrit, une saisie ou un doublon (ils ont leur
// ligne). Les 7 derniers jours seulement (`depuis`) : le journal ne se remplit pas de tout l'historique. Fiches pas lues ⇒ null.
export function evenementsNumerosDonnes(fiches, { depuis = Date.now() - 7 * 86400000 } = {}) {
  if (!fiches || typeof fiches !== 'object' || Array.isArray(fiches)) return null;
  const out = [];
  for (const [id, f] of Object.entries(fiches)) {
    if (!f || typeof f !== 'object' || !txt(f.numero) || !/^\d{1,20}$/.test(id)) continue;
    if (!(f.auto === true || txt(f.poseParServeur))) continue;
    if (txt(f.manuelAt) || txt(f.repriseAt) || txt(f.recreeAt) || txt(f.ecritAt) || (f.reattribue && typeof f.reattribue === 'object')) continue;
    const at = ms(f.poseParServeur) ?? ms(f.numberedAt);
    if (at == null || at < depuis) continue;
    out.push({ at, type: 'numero_donne', auto: true, resultat: 'ok', compte: txt(f.accountId) || null, cle: {}, item: id,   // cle vide : le N° est déjà dans la phrase (jamais deux fois)
      num: txt(f.numero), titre: txt(f.title).slice(0, 80), preuve: 'numeros', source: 'numeros' });
  }
  return out;
}

// Les e-mails rangés (état « integre ») COMPTÉS par jour de Paris : une ligne par jour, à l'heure du dernier.
export function evenementsEmails(rows) {
  if (!Array.isArray(rows)) return null;
  const parJour = new Map();
  for (const x of rows) {
    if (!x || x.etat !== 'integre') continue;
    const at = ms(x.at); if (at == null) continue;
    const j = jourParis(at); if (!j) continue;
    const g = parJour.get(j) || { at: 0, n: 0 };
    g.n += 1; if (at > g.at) g.at = at;
    parJour.set(j, g);
  }
  return [...parJour.values()].map((g) => ({ at: g.at, type: 'ranges_emails', n: g.n, auto: true, resultat: 'ok', compte: null, cle: {}, preuve: 'emails', source: 'emails' }));
}

// La fusion : les événements du serveur + ceux-ci, du plus récent au plus ancien (un événement sans heure, « en cours »,
// garde sa place en tête comme avant). Une source `null` n'ajoute rien — elle est nommée par l'écran.
export function fusionnerJournal(base, ...extras) {
  const tous = [...(Array.isArray(base) ? base : []), ...extras.flatMap((x) => (Array.isArray(x) ? x : []))];
  return tous.map((e, i) => [e, i]).sort(([a, ia], [b, ib]) => {
    const ta = ms(a && a.at), tb = ms(b && b.at);
    if (ta == null && tb == null) return ia - ib;
    if (ta == null) return -1; if (tb == null) return 1;
    return tb - ta || ia - ib;
  }).map(([e]) => e);
}

// La période : 'jour' (depuis minuit, heure de Paris) · 'semaine' (aujourd'hui + les 6 jours d'avant) · 'tout'.
export const PERIODES_JOURNAL = ['jour', 'semaine', 'tout'];
export function filtrerPeriode(evts, periode = 'tout', maintenant = Date.now()) {
  const L = Array.isArray(evts) ? evts : [];
  if (periode !== 'jour' && periode !== 'semaine') return L;
  const auj = jourParis(maintenant);
  const borne = periode === 'jour' ? auj : jourParis(maintenant - 6 * 86400000);
  return L.filter((e) => { const t = ms(e && e.at); if (t == null) return periode === 'jour' || periode === 'semaine'; const j = jourParis(t); return j >= borne && j <= auj; });
}

// Le seuil de lecture des e-mails (7 jours) : un ISO à passer au filtre `data->>at=gte.`.
// (29 déc., revue-parametres #35) La borne part de MINUIT (heure de Paris) du plus ancien jour de « 7 jours » (aujourd'hui + les 6 d'avant,
// la fenêtre de `filtrerPeriode`) : jamais un jour compté à moitié. « Tout » ne lit pas plus loin : l'écran nomme la limite.
export const debutJourParis = (j) => {
  const g = Date.parse(String(j || '') + 'T00:00:00Z'); if (!Number.isFinite(g)) return null;
  for (const h of [2, 1, 0]) { const c = g - h * 3600e3; if (jourParis(c) === j && jourParis(c - 1) !== j) return c; }
  return null;
};
export const depuisSeptJours = (maintenant = Date.now()) => {
  const t = debutJourParis(jourParis(maintenant - 6 * 86400000));
  return new Date(t == null ? maintenant - 7 * 86400000 : t).toISOString();
};

// ── (11 déc., lot decisions-expliquees) DEUX DÉCISIONS DE PLUS, LUES DANS LEUR SOURCE (aucun second registre) ────────────
// · Les colis PARTIS : la règle unique du départ (`partisVinted`, publiée par Colis), src/colisPartis/regle.js — un événement
//   `colis_parti` (preuve sûre) ou `colis_a_verifier` (une seule source faible) par vente « à expédier » qui a une preuve.
export { evenementsColisPartis } from './colisPartis/regle.js';
// · Leboncoin mis en PAUSE par l'extension parce que la paire est vendue ailleurs (`vrm_retraits_partout`, ligne dédiée de
//   l'extension : `etat: 'retiree'`, `voulu: true`, `retireeLe`). Une pause faite par lui, refusée, incertaine : rien.
//   `items` : { 'leboncoin:{id}': { site, id, num, compte, etat, voulu, retireeLe } } ; null ⇒ null (pas lu).
export function evenementsRetraitsPartout(items) {
  if (items == null || typeof items !== 'object' || Array.isArray(items)) return null;
  const out = [];
  for (const [k, r] of Object.entries(items)) {
    if (!r || typeof r !== 'object' || r.site !== 'leboncoin' || r.etat !== 'retiree' || r.voulu !== true) continue;
    const at = ms(r.retireeLe); if (at == null) continue;
    const id = txt(r.id) || txt(k.split(':')[1]);
    if (!/^\d{1,20}$/.test(id)) continue;
    out.push({ at, type: 'lbc_pause_auto', site: 'leboncoin', auto: true, cleAuto: 'retirer_partout', resultat: 'ok', compte: null, cle: { lbc: id }, num: txt(r.num) || null, preuve: 'retraits', source: 'retraits' });
  }
  return out;
}
