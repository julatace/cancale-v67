// ════════════════════════════════════════════════════════════════════════════
//  LES COLIS ARRIVÉS ET RETIRÉS, JOUR PAR JOUR (30 déc. 2026, lot colisstats) — module PUR, la SEULE règle de ces chiffres (§5).
//  Julien : « combien de colis sont arrivés aujourd'hui, combien ont été retirés aujourd'hui, et comme ça toute la semaine. Un
//  graphique à barres avec la répartition de la semaine, des mois, des jours. Pouvoir trier par point relais, et par transporteur.
//  Fais-le en fonction de Kops, donc des comptes qu'il y a sur Kops, de Vinted. »
//
//  CE QUI EST COMPTÉ — un COLIS reçu à un point (relais ou consigne), chacun une fois :
//    · chaque achat de chaque compte d'achat (Vinted lu par l'extension, Kops / V-Tools lus par l'outil) — la ligne d'Achats
//      (`lignesAchats`, Comptabilite.jsx) ; un achat annulé ou livré à domicile n'est pas un colis à un point ;
//    · chaque colis d'e-mail ENTRANT (`email_track_*`) qu'aucun achat lu ne porte (un compte pas encore relié) ;
//    · réunis PAR IDENTITÉ seulement (`grouperParIdentite`, src/retraitPreuves.js : n° de suivi, code de retrait, n° de
//      transaction, conversation) — jamais par titre, lieu ou date. Un e-mail sans aucune identité (la moitié Vinted « peut-être
//      en double ») n'est JAMAIS compté : il est compté à part (`sansIdentite`).
//  ARRIVÉ — une arrivée PROUVÉE au point : l'étape « disponible » LUE chez le transporteur (sa frise), l'e-mail d'arrivée
//    (`arriveeColisEmail`, sûr), l'étape Vinted « available_for_pickup » de CET achat, le message d'arrivée de SA conversation, la
//    date lue par l'outil. Un colis RETIRÉ ou « au point » sans date d'arrivée lue est arrivé, SANS date : il n'entre dans aucun jour
//    (« N sans date »), jamais posé au jour du calcul ni à la date d'achat.
//  RETIRÉ — la preuve de retrait de l'achat (`ligne.retrait`, src/achats/achatsRetires.js `preuveDuRetrait` + le suivi Vinted
//    daté) ; pour un colis d'e-mail, la même règle sur SES n°. Sans date lue ⇒ « sans date ».
//  JOUR — celui de Paris. Semaine : du lundi. Mois : du 1er. Un instant dans le futur (horloge) n'entre dans aucune case.
//  COUVERTURE — les comptes d'achat (Vinted et outil) et la date de leur dernière lecture : un compte jamais lu, ou lu il y a plus
//    de `VIEUX_MS`, est NOMMÉ (« pas su » ≠ 0). Rien lu du tout ⇒ `null` (l'écran dit « — »).
//  Un compte ajouté : ses achats déjà captés (toute son histoire) entrent au prochain calcul, rien n'est remis à zéro ; un compte
//  exclu (filtre d'Achats, compte retiré) n'est plus dans les lignes : il sort des totaux.
//  Consommé par src/natif/ecrans/ColisStats.jsx (Achats → « Statistiques des colis ») ; aucune lecture, aucune écriture ici.
// ════════════════════════════════════════════════════════════════════════════
import { jourParis, jourDecale, moisDecale } from '../dateParis.js';
import { grouperParIdentite } from '../retraitPreuves.js';
import { lieuDArrivee } from '../achats/arriveeAchat.js';
import { CP_CODES, VG_GROUPES, classeMr } from '../../api/_lib/transporteurs.js';

export const GRAINS = Object.freeze(['jour', 'semaine', 'mois']);
export const NB_CASES = Object.freeze({ jour: 14, semaine: 8, mois: 12 });
export const SOURCES_ARRIVEE = Object.freeze(['transporteur', 'email', 'vinted', 'outil']);
export const SOURCES_RETRAIT = Object.freeze(['transporteur', 'email', 'vinted', 'clic', 'regle']);
export const VIEUX_MS = 3 * 864e5;   // un compte d'achat pas relu depuis 3 jours est nommé : ses derniers colis peuvent manquer

const txt = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
const norm = (v) => txt(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const msDe = (v) => { const n = typeof v === 'number' ? v : Date.parse(String(v || '')); return Number.isFinite(n) && n > 0 ? n : null; };
const suiviNorm = (s) => { const k = String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, ''); return k.length >= 6 && /\d/.test(k) ? k : ''; };
const codeNorm = (c) => { const k = String(c == null ? '' : c).toUpperCase().replace(/\s+/g, ''); return /^[A-Z0-9]{4,12}$/.test(k) ? k : ''; };

// ── L'ARRIVÉE PROUVÉE D'UN COLIS ────────────────────────────────────────────────────────────────────────────────────────────
// `friseT` : les évènements du transporteur DÉJÀ classés [{ ms, dispo: true|false }] ; `friseV` : les étapes Vinted [{ ms, code }] ;
// `email` : { ms, sur } (`arriveeColisEmail`) ; `conv` : { ms, sur } (`arriveeColisVinted`) ; `outil` : la date lue par l'outil.
// Une BORNE (« au plus tard », `sur: 'borne'`) n'est jamais une arrivée. Rend { ms, source } (l'ordre des sources) ou null.
const ARRIVEE_VINTED = /^(?:available_for_pickup|ready_for_pickup)$/;
export function preuveArrivee({ friseT = null, friseV = null, email = null, conv = null, outil = null } = {}) {
  const plusTot = (L) => { const t = L.filter(Number.isFinite); return t.length ? Math.min(...t) : null; };
  const t = plusTot((Array.isArray(friseT) ? friseT : []).filter((e) => e && e.dispo).map((e) => msDe(e.ms)));
  if (t) return { ms: t, source: 'transporteur' };
  const e = email && email.sur === 'oui' ? msDe(email.ms) : null;
  if (e) return { ms: e, source: 'email' };
  const v = plusTot((Array.isArray(friseV) ? friseV : []).filter((x) => x && ARRIVEE_VINTED.test(String(x.code || ''))).map((x) => msDe(x.ms != null ? x.ms : x.at)));
  if (v) return { ms: v, source: 'vinted' };
  const c = conv && conv.sur === 'oui' ? msDe(conv.ms) : null;
  if (c) return { ms: c, source: 'vinted' };
  const o = msDe(outil);
  if (o) return { ms: o, source: 'outil' };
  return null;
}

// Les évènements LUS chez le transporteur (`transp_{t}_{n°}.evenements` : { at, code, libelle }) ⇒ [{ ms, dispo }] : « disponible »
// d'après les codes mesurés (Chronopost `CP_CODES`, Vinted Go `VG_GROUPES`) ou le libellé (Mondial Relay, `classeMr`) — les règles du
// lecteur du serveur (api/_lib/transporteurs.js), jamais une ressemblance.
export function friseTransporteur(evs, carrier = '') {
  const out = [];
  for (const e of Array.isArray(evs) ? evs.slice(0, 80) : []) {
    if (!e || typeof e !== 'object') continue;
    const ms = msDe(e.at); if (!ms) continue;
    const code = String(e.code || '');
    const c = carrier === 'chronopost' ? CP_CODES[code] : carrier === 'vinted' ? VG_GROUPES[code] : carrier === 'mondialrelay' ? (classeMr(e.libelle) || {}).c : (CP_CODES[code] || VG_GROUPES[code] || (classeMr(e.libelle) || {}).c);
    out.push({ ms, dispo: c === 'disponible' });
  }
  return out;
}

// Un point : sa clé (nom + code postal, sinon nom + ville), son nom et sa ville tels que lus. Rien de lu ⇒ null.
export function pointDuColis({ nom = '', cp = '', ville = '' } = {}) {
  const n = txt(nom), v = txt(ville), c = /^\d{4,5}$/.test(txt(cp)) ? txt(cp) : '';
  if (!norm(n)) return null;
  return { cle: norm(n) + '|' + (c || norm(v)), nom: n, ville: v, cp: c };
}

// ── LES COLIS D'UN ACHAT ─────────────────────────────────────────────────────────────────────────────────────────────────────
// l : une ligne d'Achats ; elle porte `colisStat` (posé par Comptabilite.jsx à côté des autres champs) :
//   { suivis, codes, conversation, email, conv, outil } — les identités et les preuves DE CET ACHAT, par identité ; son point est
//   `lieuDArrivee` (src/achats/arriveeAchat.js, le lieu de CET achat seulement), son transporteur `l.transporteur.cle`.
// `frises` : Map clé d'achat → { friseT, friseV } (lues à l'ouverture des statistiques), ou null.
export function colisDesAchats(lignes, { frises = null } = {}) {
  const out = [];
  for (const l of Array.isArray(lignes) ? lignes : []) {
    if (!l || l.lot === true && !l.cle) continue;
    const st = l.etape || {};
    const cs = l.colisStat || {};
    if (st.step === 0 || st.annule || l.statut === 'annule') continue;                          // annulé : aucun colis
    if (l.livraison === 'domicile' || cs.domicile || (l.destination && l.destination.connu && l.destination.sorte === 'domicile')) continue;                                    // à domicile : pas un point
    const f = frises && typeof frises.get === 'function' ? frises.get(String(l.cle)) || null : null;
    const arrivee = preuveArrivee({ friseT: f && f.friseT, friseV: f && f.friseV, email: cs.email, conv: cs.conv, outil: cs.outil });
    const r = l.retrait && SOURCES_RETRAIT.includes(l.retrait.source) ? { ms: msDe(l.retrait.ms), source: l.retrait.source } : null;
    const auPoint = st.step === 3 && !st.retour && !st.inconnu;
    const tx = /^\d{3,20}$/.test(String(l.cle || '')) ? String(l.cle) : '';
    const conv = txt(cs.conversation || l.convId || '');
    out.push({
      cle: 'a:' + String(l.cle), origine: 'achat',
      ids: { suivis: [...new Set((cs.suivis || []).map(suiviNorm).filter(Boolean))], codes: [...new Set([...(cs.codes || []).map(codeNorm).filter(Boolean), ...(conv ? ['conv:' + conv] : [])])], txs: tx ? [tx] : [] },
      compte: { cle: txt(l.compteCle) || (l.compte ? `${l.site || 'vinted'}:nom:${l.compte}` : ''), nom: txt(l.compte), outil: txt(l.via) },
      site: l.site || 'vinted',
      // Le point : l'identité des points d'Achats (`l.point.cle`, src/achatsColis.js `pointsDesAchats` : nom, code postal, rue,
      // identifiant du transporteur — trois « Super U » restent trois points), sinon le lieu lu de CET achat (`lieuDArrivee`).
      point: (() => { if (l.point && l.point.cle) { const p = pointDuColis({ nom: l.point.nom, cp: l.point.cp, ville: l.point.ville }); return p ? { ...p, cle: 'p:' + l.point.cle } : null; }
        const x = cs.point || lieuDArrivee(l); return x && x.sorte !== 'domicile' ? pointDuColis(x) : null; })(),
      transporteur: (() => { const k = cs.transporteur || (l.transporteur && l.transporteur.cle) || ''; return k && k !== 'pas-dit' && k !== 'autre' ? String(k) : ''; })(),
      arrivee, retrait: r, arrive: !!(arrivee || r || auPoint),
    });
  }
  return out;
}

// ── LES COLIS D'E-MAIL ───────────────────────────────────────────────────────────────────────────────────────────────────────
// e : { cle, suivi, code, conv, tx, arrivee: { ms, sur }, retrait: { ms, source } | null, auPoint, point: { nom, cp, ville },
//       transporteur, compte, compteCle } — projetés par Comptabilite.jsx des lignes ENTRANTES (jamais un envoi).
export function colisDesEmails(lignes) {
  const out = [];
  let sansIdentite = 0;
  for (const e of Array.isArray(lignes) ? lignes : []) {
    if (!e) continue;
    const su = suiviNorm(e.suivi), co = codeNorm(e.code), conv = txt(e.conv), tx = /^\d{3,20}$/.test(String(e.tx || '')) ? String(e.tx) : '';
    const arrivee = preuveArrivee({ email: e.arrivee });
    const r = e.retrait && SOURCES_RETRAIT.includes(e.retrait.source) ? { ms: msDe(e.retrait.ms), source: e.retrait.source } : null;
    const arrive = !!(arrivee || r || e.auPoint);
    if (!su && !co && !conv && !tx) { if (arrive) sansIdentite++; continue; }
    out.push({
      cle: 'e:' + String(e.cle || su || co), origine: 'email',
      ids: { suivis: su ? [su] : [], codes: [...(co ? [co] : []), ...(conv ? ['conv:' + conv] : [])], txs: tx ? [tx] : [] },
      compte: { cle: txt(e.compteCle) || (e.compte ? `vinted:nom:${txt(e.compte)}` : ''), nom: txt(e.compte), outil: '' },
      site: 'vinted', point: e.point ? pointDuColis(e.point) : null,
      transporteur: e.transporteur && e.transporteur !== 'autre' ? String(e.transporteur) : '',
      arrivee, retrait: r, arrive,
    });
  }
  return { colis: out, sansIdentite };
}

// ── UN COLIS UNE FOIS ────────────────────────────────────────────────────────────────────────────────────────────────────────
const rangA = (s) => { const i = SOURCES_ARRIVEE.indexOf(s); return i < 0 ? 99 : i; };
const rangR = (s) => { const i = SOURCES_RETRAIT.indexOf(s); return i < 0 ? 99 : i; };
export function unirColis(entrees) {
  const L = Array.isArray(entrees) ? entrees.filter(Boolean) : [];
  const groupes = grouperParIdentite(L, { codesDe: (e) => e.ids.codes, suiviDe: (e) => e.ids.suivis, txDe: (e) => e.ids.txs });
  return groupes.map((ids) => {
    const g = ids.map((k) => L[k]);
    const achat = g.find((e) => e.origine === 'achat') || null, tete = achat || g[0];
    const arrs = g.map((e) => e.arrivee).filter((a) => a && a.ms).sort((a, b) => rangA(a.source) - rangA(b.source) || a.ms - b.ms);
    const rets = g.map((e) => e.retrait).filter(Boolean).sort((a, b) => (b.ms ? 1 : 0) - (a.ms ? 1 : 0) || rangR(a.source) - rangR(b.source) || (a.ms || 0) - (b.ms || 0));
    const de = (k) => (tete[k] || (g.find((e) => e[k]) || {})[k] || null);
    const compte = tete.compte && tete.compte.cle ? tete.compte : (g.find((e) => e.compte && e.compte.cle) || {}).compte || { cle: '', nom: '', outil: '' };
    return { cle: tete.cle, origine: achat ? 'achat' : 'email', membres: g.map((e) => e.cle), compte, site: tete.site,
      point: de('point'), transporteur: de('transporteur') || '', arrivee: arrs[0] || null, retrait: rets[0] || null, arrive: g.some((e) => e.arrive) };
  }).filter((c) => c.arrive);
}

// ── LES CASES DU CALENDRIER ──────────────────────────────────────────────────────────────────────────────────────────────────
export function lundiDe(jour) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(jour || ''));
  if (!m) return '';
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return jourDecale(jour, -((d.getUTCDay() + 6) % 7));
}
export const caseDe = (jour, grain) => (grain === 'mois' ? String(jour).slice(0, 7) : grain === 'semaine' ? lundiDe(jour) : String(jour));
export function casesDe(grain, maintenant = Date.now(), n = NB_CASES[grain] || 14) {
  const auj = jourParis(maintenant), out = [];
  if (grain === 'mois') { const m0 = auj.slice(0, 7); for (let k = n - 1; k >= 0; k--) out.push(moisDecale(m0, -k)); }
  else if (grain === 'semaine') { const l0 = lundiDe(auj); for (let k = n - 1; k >= 0; k--) out.push(jourDecale(l0, -7 * k)); }
  else for (let k = n - 1; k >= 0; k--) out.push(jourDecale(auj, -k));
  return out;
}

// ── LES CHIFFRES ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// colis : `unirColis(...)` · filtre : { point, transporteur, compte } (des clés ; '' = tous) · grain : 'jour' | 'semaine' | 'mois'.
// comptes : [{ cle, nom, outil, luMs }] — TOUS les comptes d'achat connus (Vinted et outil), lus ou pas.
// Rend null si `colis` est null (pas su), undefined s'il est undefined (en lecture).
export const CLE_INCONNU = '?';
const dimCle = (c, dim) => (dim === 'point' ? (c.point ? c.point.cle : CLE_INCONNU) : dim === 'transporteur' ? (c.transporteur || CLE_INCONNU) : (c.compte && c.compte.cle) || CLE_INCONNU);
export function statsColis(colis, { maintenant = Date.now(), grain = 'jour', filtre = {}, comptes = null, sansIdentite = 0 } = {}) {
  if (colis === undefined) return undefined;
  if (!Array.isArray(colis)) return null;
  const g = GRAINS.includes(grain) ? grain : 'jour';
  const auj = jourParis(maintenant), lundi = lundiDe(auj), mois = auj.slice(0, 7);
  const f = filtre || {};
  const passe = (c, sauf = '') => ['point', 'transporteur', 'compte'].every((d) => d === sauf || !f[d] || dimCle(c, d) === f[d]);
  const L = colis.filter((c) => passe(c));
  const cases = casesDe(g, maintenant);
  const ix = new Map(cases.map((k, i) => [k, i]));
  const barres = cases.map((k) => ({ cle: k, arrives: 0, retires: 0 }));
  const jourOk = (ms) => { if (!ms) return ''; const j = jourParis(ms); return j && j <= auj ? j : ''; };
  const sept = jourDecale(auj, -6);
  const T = { aujourdhui: { arrives: 0, retires: 0 }, sept: { arrives: 0, retires: 0 }, semaine: { arrives: 0, retires: 0 }, ceMois: { arrives: 0, retires: 0 }, sansDate: { arrives: 0, retires: 0 }, total: { arrives: 0, retires: 0 }, fenetre: { arrives: 0, retires: 0 } };
  const parSource = { arrivee: {}, retrait: {} };
  const premier = cases[0];
  const dansFenetre = (j) => !!j && caseDe(j, g) >= premier;
  const compter = (j, quoi) => {
    T.total[quoi]++;
    if (!j) { T.sansDate[quoi]++; return; }
    if (j === auj) T.aujourdhui[quoi]++;
    if (j >= lundi) T.semaine[quoi]++;
    if (j >= sept) T.sept[quoi]++;
    if (j.slice(0, 7) === mois) T.ceMois[quoi]++;
    const i = ix.get(caseDe(j, g)); if (i != null) { barres[i][quoi]++; T.fenetre[quoi]++; }
  };
  for (const c of L) {
    const ja = c.arrivee ? jourOk(c.arrivee.ms) : '';
    if (c.arrivee && !ja && c.arrivee.ms) { T.total.arrives++; } else compter(ja, 'arrives');   // daté dans le futur : hors de toute case
    if (c.arrivee && ja) parSource.arrivee[c.arrivee.source] = (parSource.arrivee[c.arrivee.source] || 0) + 1;
    if (c.retrait) {
      const jr = jourOk(c.retrait.ms);
      if (c.retrait.ms && !jr) T.total.retires++; else compter(jr, 'retires');
      if (jr) parSource.retrait[c.retrait.source] = (parSource.retrait[c.retrait.source] || 0) + 1;
    }
  }
  // La répartition (table, filtres) : chaque dimension, avec les autres filtres posés, sur la FENÊTRE des barres.
  const repartition = (dim) => {
    const m = new Map();
    for (const c of colis) {
      if (!passe(c, dim)) continue;
      const k = dimCle(c, dim);
      if (!m.has(k)) m.set(k, { cle: k, nom: dim === 'point' ? (c.point ? c.point.nom : '') : dim === 'compte' ? (c.compte && c.compte.nom) || '' : k === CLE_INCONNU ? '' : k,
        ville: dim === 'point' && c.point ? c.point.ville : '', outil: dim === 'compte' && c.compte ? c.compte.outil || '' : '', arrives: 0, retires: 0, total: 0 });
      const e = m.get(k); e.total++;
      if (c.arrivee && dansFenetre(jourOk(c.arrivee.ms))) e.arrives++;
      if (c.retrait && dansFenetre(jourOk(c.retrait.ms))) e.retires++;
    }
    return [...m.values()].sort((a, b) => (a.cle === CLE_INCONNU) - (b.cle === CLE_INCONNU) || (b.arrives + b.retires) - (a.arrives + a.retires) || b.total - a.total || String(a.nom).localeCompare(String(b.nom), 'fr'));
  };
  // La couverture : les comptes d'achat connus, combien de colis chacun, sa dernière lecture.
  const parCompte = new Map(); for (const c of colis) { const k = (c.compte && c.compte.cle) || ''; if (k) parCompte.set(k, (parCompte.get(k) || 0) + 1); }
  const C = Array.isArray(comptes) ? comptes.filter((c) => c && c.cle) : null;
  const couverture = C ? {
    n: C.length,
    lus: C.filter((c) => msDe(c.luMs) && maintenant - msDe(c.luMs) <= VIEUX_MS).length,
    anciens: C.filter((c) => !msDe(c.luMs) || maintenant - msDe(c.luMs) > VIEUX_MS).map((c) => ({ cle: c.cle, nom: c.nom || '', outil: c.outil || '', luMs: msDe(c.luMs), colis: parCompte.get(c.cle) || 0 })),
  } : null;
  return { grain: g, auj, lundi, mois, cases: barres, ...T, parSource, sansIdentite: Number(sansIdentite) || 0, n: L.length, nTous: colis.length,
    repartition: { point: repartition('point'), transporteur: repartition('transporteur'), compte: repartition('compte') }, couverture };
}
