// ═══════════════════════════════════════════════════════════════════════════
// MODE VACANCES PARTOUT EN UN GESTE — LA RÈGLE (9 déc. 2026, lot mode-vacances)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « Je pars du … au … », SON message d'absence (vide par défaut), les sites cochés ; SON toucher (confirmé,
// ce qui va arriver dit site par site) ; au retour, UN geste « Je suis rentré » remet tout dans l'état d'AVANT —
// mémorisé par site, jamais deviné. La forme : src/vacances/VacancesPartout.jsx. Module PUR (aucune lecture).
//
// PAR SITE, LE GESTE NATIF — jamais une suppression :
//   · Vinted : le mode vacances du compte (`vacances`, la file ⇒ `mettreVacancesVinted` : compte de l'onglet,
//     gardeStricte, plafond, état LU avant et RELU après) ; la porte `peutAgir` dit si ça peut partir, sinon
//     « Ouvre ce compte ». L'AVANT = l'état LU au départ (`is_on_holiday`) : déjà en vacances ⇒ rien envoyé et rien
//     rouvert au retour ; pas su ⇒ au retour « à vérifier », jamais rouvert au hasard.
//   · Leboncoin : la demande `vacances_lbc.demandes[compte]` (extension 5.537, `paritesites`) : chaque annonce en
//     ligne mise en pause UNE à la fois par le geste appris ; la reprise ne remet en ligne QUE ce qu'elle a mis en pause
//     (sa liste `pausees`, la mémoire est celle de l'extension).
//   · eBay : le délai d'envoi de chaque annonce allongé par l'API officielle (api/_lib/ebay-vacances.js : l'avant LU
//     chez eBay, noté avant l'écriture ; le retour ne remet que ce qui a été posé).
//   · Vestiaire : aucun geste appris ⇒ « à faire à la main » (le lien et le texte à coller) ; l'état LU par l'extension
//     (`sante_sites.vestiaire[compte].vacances`) fait foi ; SON « C'est fait » vaut « fait · dit par toi ».
// CHAQUE SITE : 'fait' · 'afaire' · 'passu' — « pas su » n'est JAMAIS « fait » (§5).
// ═══════════════════════════════════════════════════════════════════════════

export const CLE_SEJOUR = 'vrm_vacances_sejour';
export const LIGNE_LBC = 'vacances_lbc';
export const SITES_VACANCES = Object.freeze(['vinted', 'leboncoin', 'ebay', 'vestiaire']);
export const MESSAGE_MAX = 600;
export const DUREE_MAX_JOURS = 90;
export const LIENS_MAIN = Object.freeze({ vestiaire: 'https://fr.vestiairecollective.com/' });

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const liste = (v) => (Array.isArray(v) ? [...new Set(v.map((x) => String(x == null ? '' : x).trim()).filter((x) => x && x.length <= 64))] : []);
const jourMs = (j) => { const t = Date.parse(String(j) + 'T00:00:00Z'); return Number.isFinite(t) ? t : NaN; };
// Aujourd'hui en AAAA-MM-JJ, heure locale de l'appareil.
export function jourLocal(ms = Date.now()) { const d = new Date(ms); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; }

// Le séjour rangé (synchronisé, `main.vrm_vacances_sejour`), toujours sous la même forme.
export function normaliserSejour(v) {
  const s = obj(v) || {};
  const sites = obj(s.sites) || {};
  const parti = obj(s.parti);
  const av = parti ? obj(parti.avant) || {} : {};
  const avantV = {};
  for (const [u, x] of Object.entries(obj(av.vinted) || {})) if (/^\d{1,20}$/.test(u)) avantV[u] = typeof x === 'boolean' ? x : null;
  const lbcAt = {};
  for (const [c, at] of Object.entries(obj(parti && parti.lbc) || {})) if (Number(at) > 0) lbcAt[c] = Number(at);
  const rentre = obj(s.rentre);
  // Les commandes déposées pour Vinted (leur id dans la file), pour relire leur issue : rien d'autre.
  const cmds = (o) => Object.fromEntries(Object.entries(obj(o) || {}).filter(([u, id]) => /^\d{1,20}$/.test(u) && typeof id === 'string' && id.length <= 80));
  return {
    du: DATE.test(String(s.du || '')) ? s.du : '',
    au: DATE.test(String(s.au || '')) ? s.au : '',
    message: typeof s.message === 'string' ? s.message.slice(0, MESSAGE_MAX) : '',
    sites: Object.fromEntries(SITES_VACANCES.map((k) => [k, liste(sites[k])])),
    parti: parti && Number(parti.at) > 0 ? { at: Number(parti.at), avant: { vinted: avantV }, lbc: lbcAt, cmd: cmds(parti.cmd) } : null,
    rentre: rentre && Number(rentre.at) > 0 ? { at: Number(rentre.at), cmd: cmds(rentre.cmd), lbc: Object.fromEntries(Object.entries(obj(rentre.lbc) || {}).filter(([, at]) => Number(at) > 0).map(([c, at]) => [c, Number(at)])) } : null,
    mains: Object.fromEntries(Object.entries(obj(s.mains) || {}).filter(([k, at]) => /^(vestiaire|leboncoin|ebay|vinted):[\w-]{1,64}:(depart|retour)$/.test(k) && Number(at) > 0).map(([k, at]) => [k, Number(at)])),
    // (22 déc.) La réponse d'absence (Vinted, une fois par conversation) : SA case, allumée par défaut ; le texte RANGÉ
    // au départ (SON message, sinon la phrase de VRM dans SA langue) — l'extension l'envoie tel quel, n'en fabrique aucun.
    repondre: s.repondre !== false,
    texteAbsence: typeof s.texteAbsence === 'string' ? s.texteAbsence.trim().slice(0, MESSAGE_MAX) : '',
    // (22 déc.) « Tout relancer seul le jour du retour » : SA case, éteinte par défaut.
    reprendreSeul: s.reprendreSeul === true,
    // (22 déc.) « Relancer mes favoris au retour » : SA case, ÉTEINTE par défaut ; SON texte (ou la phrase de VRM dans SA
    // langue), rangé au départ ; `relance` = ce qui a été DÉPOSÉ par compte Vinted (une fois par séjour), jamais deviné.
    relancer: s.relancer === true,
    texteRelance: typeof s.texteRelance === 'string' ? s.texteRelance.trim().slice(0, MESSAGE_MAX) : '',
    relance: Object.fromEntries(Object.entries(obj(s.relance) || {}).filter(([u, x]) => /^\d{1,20}$/.test(u) && obj(x) && Number(x.at) > 0)
      .map(([u, x]) => [u, { at: Number(x.at), ...(typeof x.id === 'string' && x.id.length <= 80 ? { id: x.id } : {}), ...(typeof x.raison === 'string' ? { raison: x.raison.slice(0, 40) } : {}) }])),
  };
}

// Les dates : « du » ≤ « au », « au » pas passé, 90 jours au plus. Rend '' (bon) ou le code du problème.
export function datesInvalides(du, au, aujourdhui = jourLocal()) {
  if (!DATE.test(String(du || '')) || !DATE.test(String(au || ''))) return 'format';
  const a = jourMs(du), b = jourMs(au), t = jourMs(aujourdhui);
  if (!(a <= b)) return 'ordre';
  if (b < t) return 'passe';
  if ((b - a) / 86400000 > DUREE_MAX_JOURS) return 'long';
  return '';
}
export const sitesCoches = (s) => SITES_VACANCES.filter((k) => s && s.sites && s.sites[k] && s.sites[k].length);
export const nombreCoches = (s) => SITES_VACANCES.reduce((n, k) => n + ((s && s.sites && s.sites[k]) || []).length, 0);

// La PHASE : 'brouillon' (rien n'est parti) · 'parti' · 'rentre'.
export const phase = (s) => (!s || !s.parti ? 'brouillon' : s.rentre ? 'rentre' : 'parti');
// LE RAPPEL : parti, pas rentré, et le jour de fin est arrivé (le jour même compris).
export function rappelRetour(s, aujourdhui = jourLocal()) {
  if (!s || !s.parti || s.rentre || !DATE.test(String(s.au || ''))) return false;
  return jourMs(aujourdhui) >= jourMs(s.au);
}

// ── VINTED ─────────────────────────────────────────────────────────────────
// `lu` : true (en vacances) · false (ouvert) · null (pas su). `suivi` : la vue de la commande déposée (src/agir/suivi.js).
// Départ (voulu = true) / retour (voulu = false).
export function etatVinted({ lu, suivi, voulu }) {
  if (typeof lu === 'boolean' && lu === voulu) return 'fait';
  if (suivi && suivi.etat === 'fait') return 'fait';                      // « fait » écrit par l'extension = RELU par elle
  if (suivi && (suivi.etat === 'incertain' || suivi.etat === 'passu')) return 'passu';
  if (lu === null || lu === undefined) return 'passu';
  return 'afaire';
}
// L'AVANT d'un compte Vinted, noté au départ : l'état LU (jamais supposé).
export const avantVinted = (lu) => (typeof lu === 'boolean' ? lu : null);
// Que faire au DÉPART pour un compte coché : 'deja' (déjà en vacances, lu) · 'envoyer' (la porte dit oui) · 'ouvrir'.
export function departVinted({ lu, porteOk }) {
  if (lu === true) return 'deja';
  return porteOk ? 'envoyer' : 'ouvrir';
}
// Que faire au RETOUR : 'rouvrir' (VRM l'a mis en vacances, l'avant LU était « ouvert ») · 'laisser' (il était DÉJÀ en
// vacances avant : on n'y touche pas) · 'verifier' (l'avant n'était pas su : rien n'est envoyé, l'écran le dit).
export function retourVinted(avant) {
  if (avant === false) return 'rouvrir';
  if (avant === true) return 'laisser';
  return 'verifier';
}

// ── LEBONCOIN ──────────────────────────────────────────────────────────────
// La demande à écrire (SON toucher confirmé) : `voulu` 'pause' au départ, 'reprise' au retour.
export const demandeLbc = (voulu, at) => ({ voulu: voulu === 'reprise' ? 'reprise' : 'pause', at: Number(at), confirme: true });
// Pose les demandes dans la ligne `vacances_lbc` relue (null = absente) ; rend la donnée à écrire. `etats` (écrits par
// l'extension) ne sont JAMAIS touchés par l'app.
export function avecDemandesLbc(d, comptes, voulu, at) {
  const x = obj(d) ? { ...d } : {};
  const dm = { ...(obj(x.demandes) || {}) };
  for (const c of liste(comptes)) if (/^[0-9a-f-]{8,64}$/i.test(c)) dm[c] = demandeLbc(voulu, at);
  return { ...x, demandes: dm };
}
// L'état d'un compte pour CETTE demande (`at`, `voulu`) : `etats` = undefined en lecture · null lecture ratée · objet.
export function etatLbc(etats, compte, { at, voulu }) {
  if (etats === undefined || etats === null || !(Number(at) > 0)) return 'passu';
  const e = obj(etats[compte]);
  if (!e || Number(e.demandeAt) !== Number(at) || e.voulu !== voulu) return 'afaire';   // pas encore prise par l'extension
  const inc = Array.isArray(e.incertaines) ? e.incertaines.length : 0;
  const ref = Array.isArray(e.refusees) ? e.refusees.length : 0;
  if (Number(e.finiAt) > 0) return inc || ref ? 'passu' : 'fait';
  return 'afaire';
}
// La raison d'attente écrite par l'extension (onglet, plafond, anti-robot…) : un code court, ou ''.
export const raisonLbc = (etats, compte) => { const e = obj(etats) && obj(etats[compte]); return e && typeof e.raison === 'string' ? e.raison.slice(0, 40) : ''; };

// ── eBAY ───────────────────────────────────────────────────────────────────
// `lu` : la réponse de `vacanceslire` / `vacancespartir` / `vacancesrentrer` (null = pas su).
export function etatEbay(lu, voulu) {
  if (!lu || !obj(lu.compteurs)) return 'passu';
  const k = lu.compteurs;
  if (voulu) {
    if (lu.sens !== 'depart' && lu.sens !== 'retour') return 'afaire';
    if (k.restent > 0) return 'afaire';
    return k.incertains > 0 || k.passu > 0 ? 'passu' : 'fait';
  }
  if (lu.sens !== 'retour') return lu.sens === 'depart' ? 'afaire' : 'fait';   // jamais parti ⇒ rien à remettre
  if (k.retourRestent > 0) return 'afaire';
  return k.retourIncertains > 0 ? 'passu' : 'fait';
}

// ── VESTIAIRE ──────────────────────────────────────────────────────────────
// `lu` : true · false · null (lecture de l'extension) ; `dit` : SON « C'est fait » (horodaté) ou rien.
export function etatVestiaire({ lu, dit, voulu }) {
  if (typeof lu === 'boolean' && lu === voulu) return 'fait';
  return dit ? 'fait' : 'afaire';   // rien d'envoyé par VRM : « à faire » tant qu'il ne l'a ni fait (lu) ni dit
}
export const cleMain = (site, compte, sens) => `${site}:${compte}:${sens}`;

// LE RÉSUMÉ d'une phase : { fait, afaire, passu, total } — ce que l'écran dit en une phrase.
export function resume(etats) {
  const r = { fait: 0, afaire: 0, passu: 0, total: 0 };
  for (const e of etats || []) { if (e === 'fait' || e === 'afaire' || e === 'passu') { r[e]++; r.total++; } }
  return r;
}

// ── LA RÉPONSE D'ABSENCE ET LE BILAN DU RETOUR (22 déc. 2026, lot bilan-vacances) ──────────────────────────────────
// Le texte envoyé UNE fois par conversation pendant l'absence : SON message s'il en a écrit un, sinon la phrase de VRM
// (`defaut`, déjà traduite dans SA langue VRM par l'appelant). Rien ⇒ '' (l'extension ne répond pas).
export function texteAbsence({ message, defaut }) {
  const m = typeof message === 'string' ? message.trim() : '';
  if (m) return m.slice(0, MESSAGE_MAX);
  const d = typeof defaut === 'string' ? defaut.trim() : '';
  return d.slice(0, MESSAGE_MAX);
}
// (22 déc.) LA RELANCE DES FAVORIS AU RETOUR — les comptes Vinted à relancer MAINTENANT : SA case cochée, rentré depuis
// moins de RELANCE_FENETRE_MS (jamais une relance surprise des jours plus tard), « Tout en pause » levé (sinon la file
// refuserait), un texte rangé, un compte du séjour, et rien de déjà déposé pour lui (UNE fois par séjour et par compte).
// Ce n'est qu'un dépôt : la file des favoris garde ses règles (jamais deux fois le même article + acheteur, liste
// d'exclusion, conversations suspectes, SES cadences et plafonds, captcha ⇒ arrêt, compte de l'onglet, plancher de l'offre).
export const RELANCE_FENETRE_MS = 3 * 24 * 3600 * 1000;
export function relancesAFaire(s, { pauseOn, maintenant = Date.now() } = {}) {
  if (!s || s.relancer !== true || !s.parti || !s.rentre || pauseOn !== false) return [];
  if (!String(s.texteRelance || '').trim()) return [];
  if (!(maintenant - Number(s.rentre.at) < RELANCE_FENETRE_MS)) return [];
  const faits = obj(s.relance) || {};
  return (Array.isArray(s.sites && s.sites.vinted) ? s.sites.vinted : []).filter((u) => /^\d{1,20}$/.test(String(u)) && !faits[u]);
}
// Le retour automatique : parti, pas rentré, SA case cochée, et le jour du retour arrivé.
export function repriseDue(s, aujourdhui = jourLocal()) {
  return !!(s && s.parti && !s.rentre && s.reprendreSeul === true && DATE.test(String(s.au || '')) && jourMs(aujourdhui) >= jourMs(s.au));
}
// « 12 annonces remises en ligne » : ce que le RETOUR a remis, compté par les sources qui le disent — Leboncoin (la liste
// `reprises` écrite par l'extension pour CETTE demande de reprise), eBay (`compteurs.remis` du retour). Une source pas
// lue ⇒ nommée dans `manque` et le total est « au moins » ; rien de lu ⇒ null (« — »). Vinted : le mode vacances est un
// état du COMPTE (pas annonce par annonce) ⇒ compté à part, en comptes rouverts.
export function annoncesRemises({ sejour, lbcEtats, ebay }) {
  const s = sejour && sejour.parti && sejour.rentre ? sejour : null;
  if (!s) return { n: null, partiel: false, manque: [], comptesVinted: 0 };
  let n = 0, lus = 0; const manque = [];
  for (const c of s.sites.leboncoin) {
    const at = s.rentre.lbc && s.rentre.lbc[c];
    if (!(Number(at) > 0)) continue;                                   // rien n'était à reprendre
    const e = obj(lbcEtats) && obj(lbcEtats[c]);
    if (e && Number(e.demandeAt) === Number(at) && e.voulu === 'reprise' && Array.isArray(e.reprises)) { n += e.reprises.length; lus++; }
    else manque.push('leboncoin:' + c);
  }
  for (const ref of s.sites.ebay) {
    const lu = obj(ebay) && obj(ebay[ref]);
    const k = lu && lu.sens === 'retour' && obj(lu.compteurs);
    if (k && Number.isFinite(Number(k.remis))) { n += Number(k.remis); lus++; }
    else manque.push('ebay:' + ref);
  }
  const comptesVinted = s.sites.vinted.filter((u) => retourVinted(s.parti.avant.vinted[u]) === 'rouvrir').length;
  return { n: lus ? n : (manque.length ? null : 0), partiel: lus > 0 && manque.length > 0, manque, comptesVinted };
}
// « 4 messages en attente » : les conversations NON LUES dont le dernier mouvement date d'APRÈS le départ, sur ses comptes
// Vinted du séjour. `listes` : une lecture par compte ({ ok, items }) ; une lecture ratée ⇒ null (« — »), jamais 0.
export function messagesEnAttente(listes, depuis) {
  if (!Array.isArray(listes) || !(Number(depuis) > 0)) return null;
  let n = 0;
  for (const l of listes) {
    if (!l || l.ok !== true || !Array.isArray(l.items)) return null;
    for (const c of l.items) {
      if (!c || !c.unread) continue;
      const t = typeof c.updated_at === 'number' ? (c.updated_at < 1e12 ? c.updated_at * 1000 : c.updated_at) : Date.parse(String(c.updated_at || ''));
      if (Number.isFinite(t) && t >= Number(depuis)) n++;
    }
  }
  return n;
}
