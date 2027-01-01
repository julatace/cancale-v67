// ── src/robotJournal.js — LE ROBOT DIT TOUT : CE QUE FAIT VRM, CE QU'IL VIENT DE FAIRE, CE QU'IL ATTEND (16 déc. 2026, ext. 5.670 `robotjournal`)
// Julien (16 déc.) : « on doit avoir beaucoup plus d'informations avec le robot. On doit tout comprendre parfaitement. »
//
// UNE règle pure, la même pour l'extension (recopiée dans background.js par scripts/recopier-gardes-extension.cjs : le fond
// note chaque fait LÀ où il se produit et calcule « Maintenant » sur ce qu'il a lui-même posé) et pour l'app (Aujourd'hui → la
// ligne de l'ordinateur la montre, d'après la présence). Rien ici ne lit ni n'écrit : on donne les faits, on reçoit des CODES et
// des nombres (`{ cle, v }`), traduits par chacun dans sa langue (extension : MOTS `rj_*` de vrm-ui.js ; app : tr('rj.*')).
//
// LE JOURNAL : [{ id, at, k, p, c, v, x }] — le plus récent d'abord, 30 au plus, 48 h au plus.
//   k  le code du fait (RJ_CODES) · p le site · c le compte · v des nombres et des codes (jamais un texte, un titre, un pseudo)
//   (20 déc., `robotdiff`, Julien : « nomme chaque changement ») SAUF le fait `change` : il porte UNE phrase de
//   src/robotChangements.js (titres et prix LUS dans SES lignes, par identité, « — » quand inconnu ; jamais un pseudo).
//   ET le fait `auto` : le TITRE de SON annonce (voir plus bas).
//   x  combien de fois ce même fait est revenu (le même fait dans les 10 min n'ajoute pas de ligne : il remonte, x + 1).
// « MAINTENANT » (`rjMaintenant`) : UNE phrase, la plus importante, d'après les faits que le fond a posés (sa pause, sa file,
//   la santé du compte, son lien avec VRM, sa version). Un fait PAS SU (null) ne vaut jamais « tout va bien » : la phrase le dit.
// « POURQUOI ? » (`rjDetails`) : les lignes chiffrées, chacune avec son « pas su ».
// QUI PARLE (`rjParle`) : le robot de la page ne dit à voix haute QUE les arrêts et leurs levées (pause, vérification, limite…),
//   une fois par fait ; tout le reste se lit dans « Pourquoi ? » (les captures ont déjà leurs phrases, les retours d'action
//   leurs bulles : rien n'est dit deux fois).

import { rcPhraseLue, rcTexte } from './robotChangements.js';
import { COUPABLES, SANTE_CODES } from './extSolide.js';
import { rfLue, rfPhrases, rfDans } from './robotFavoris.js';
// <robot-journal-regle>
export const RJ_MAX = 60;
export const RJ_VUS = 40;
export const RJ_FUSION_MS = 10 * 60000;
// 17 déc. (« il doit dire tout ce qu'il capte », « mais vraiment tout ») : les envois, refus, lectures sautées et « rien de neuf »
// se REGROUPENT par heure (même sorte, même raison : une ligne « ×N », les nombres de la dernière) — rien n'est jeté.
export const RJ_FUSION_CAPTURE_MS = 60 * 60000;
export const RJ_CAPTURES = ['envoi', 'envoi_ko', 'saute', 'rien'];
export const RJ_VIE_MS = 48 * 3600000;
export const RJ_CODES = ['pause', 'prudence', 'verification', 'moderation', 'deconnecte', 'verif_passee', 'arret', 'reprise', 'restreint',
  'plafond', 'plafond_jour', 'action', 'envoi', 'dressing', 'marque',
  'envoi_ko', 'saute', 'rien', 'commandes', 'forme', 'auto', 'change', 'nouveau',
  // 23 déc. (ext. 5.774, src/extSolide.js) : une fonction arrêtée (forme de Vinted changée, ou coupée par VRM) ; le bilan de santé.
  'coupee', 'sante', 'sante_ok'];
export const RJ_SITES = ['vinted', 'leboncoin', 'vestiaire', 'ebay', 'kops', 'souk'];   // (21 déc., ext. 5.753) + Souk
export const RJ_SORTES = ['republier', 'baisse', 'masquer', 'supprimer', 'publier', 'favori', 'lot', 'message', 'offre', 'reponse', 'agent', 'relance',
  'bordereau', 'vacances', 'evaluation', 'apresvente', 'pause', 'retrait', 'prix', 'autre'];
export const RJ_LUS = ['ventes', 'achats', 'bordereaux', 'codes', 'versements', 'messages', 'offres', 'annonces', 'numerotes', 'aimes',
  'profil', 'transactions', 'colis', 'avis', 'favoris', 'lectures'];
// 17 déc. : pourquoi un envoi à VRM n'est pas passé (chacun a SON geste, ≤ 8 mots, dans le texte) ; une lecture sautée et sa raison.
export const RJ_ECHECS = ['reseau', 'session', 'jeton', 'refus', 'base', 'autre'];
// (23 déc., essentiel-leger) 'offre' : un flux de compta ou de santé détaillée que l'offre (Gratuit, 9,99 €) ne lit pas — pas envoyé.
export const RJ_SAUTS = ['budget', 'pause', 'captcha', 'compte', 'prudence', 'stockage', 'offre'];
export const RJ_ISSUES = ['faite', 'refusee', 'pas-partie', 'incertaine', 'retiree', 'erreur'];
// Les raisons d'un refus que la règle sait dire (le `code` posé par la porte) ; une autre ⇒ « raison pas sue ».
export const RJ_RAISONS = ['plafond', 'plafond-jour', 'plafond-bordereaux', 'prudence', 'tour', 'file-pause', 'retiree', 'verification', 'tout-arrete',
  'pause', 'stockage', 'hors-file', 'occupee', 'secu-robot', 'compte', 'onglet', 'restreint', 'refus-vinted', 'forme', 'coupee',
  // 31 déc. (<raison-vraie-regle>, journal de Julien : « Raté : Republier · raison pas sue · Peut-être parti » sur un 401) : la session
  //   de la page, une réponse pas lue, le frein de VRM après un refus, un 403, l'annonce plus en ligne — chacune nommée.
  'session-vinted', 'reseau', 'frein', 'bloque', 'annonce-absente',
  // 31 déc. (<limite-dite-regle>, Julien : « limite d'action atteinte… il y a une erreur ») : la limite de l'heure nommée par SA cause.
  'plafond-montee', 'plafond-prudence', 'plafond-autres', 'plafond-sante', 'plafond-precieux'];
// <limite-dite-regle> pourquoi le plafond appliqué est sous SON réglage (une seule cause, celle qui fixe le chiffre) ; 'reglage' : SON réglage.
export const RJ_PLAFOND_CAUSES = ['montee', 'prudence', 'autres', 'sante', 'precieux', 'reglage'];
// Ce qui a pris les places de l'heure : les sortes du journal, plus 'ailleurs' (les autres navigateurs du compte).
export const RJ_PLAFOND_SORTES = [...RJ_SORTES, 'ailleurs'];
// 20 déc. (Julien : « je veux que le petit robot dise : je viens d'accepter une offre pour l'article là, parce que tu avais mis un
//   prix plancher ») — UN FAIT `auto` : ce que l'extension a fait SEULE, et POURQUOI, avec les valeurs de L'ÉVÉNEMENT (jamais
//   inventées ; une valeur pas sue se dit « — ») :
//   s  la sorte (RJ_AUTO_SORTES) · i l'issue (RJ_AUTO_ISSUES) · pq la raison (RJ_POURQUOI) · n le N° · t le titre de SON annonce
//   o l'offre · m son plancher ou son seuil · b le prix d'avant · a le prix d'après (centimes) · pc le % de sa règle · j ses jours
//   w le site où l'article s'est vendu · mg ce qu'il est advenu du message (RJ_AUTO_MSG).
export const RJ_AUTO_SORTES = ['offre', 'baisse', 'masquer', 'favori', 'republier', 'lot'];
export const RJ_AUTO_ISSUES = ['acceptee', 'refusee', 'faite'];
export const RJ_POURQUOI = ['plancher', 'paliers', 'seuil', 'regle', 'ailleurs', 'ailleurs_annulee', 'atelier', 'stock', 'cycle', 'favori_lance', 'favori_auto'];
export const RJ_AUTO_MSG = ['envoye', 'engagee', 'passu', 'pas_parti', 'tonmsg'];
// 28 déc. : les sortes du carnet qui peuvent ralentir la cadence (la note du compte, `snNote`) — chacune son nom (`rj.cad.*`).
export const RJ_CADENCE_SORTES = ['403', '429', 'captcha', 'refus', 'msgrefus', 'pasvu', 'masquee'];
// Ce que le robot dit à voix haute (les arrêts et leurs levées ; depuis le 20 déc., ce qu'il a fait SEUL et pourquoi).
// 26 déc. (Julien : « il dit beaucoup de la merde ») : à voix haute, SEULEMENT ce qui attend un geste de lui (vérification, compte
//   déconnecté ou restreint, fonction arrêtée, bilan de santé) et ce que VRM a fait SEUL. Une pause ou une limite « reprend seule »,
//   « Tout arrêté (ton choix) » vient de lui : tout ça se lit dans la fiche, plus à voix haute.
export const RJ_PARLE = ['verification', 'moderation', 'deconnecte', 'restreint', 'auto', 'coupee', 'sante'];
const rjEnt = (x) => { const n = Number(x); return Number.isSafeInteger(n) && n >= 0 ? n : null; };
const rjMs = (x) => { const n = Number(x); return Number.isFinite(n) && n > 1e12 && n < 1e13 ? Math.round(n) : null; };
const rjNum = (x) => (/^[A-Za-z]{0,3}\d{1,7}$/.test(String(x == null ? '' : x)) ? String(x) : '');
// Le titre de SON annonce (fait `auto` seulement) : une ligne, sans balise ni caractère de contrôle, 60 au plus.
const rjTitre = (x) => String(x == null ? '' : x).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
const rjCent = (x) => { const n = rjEnt(x); return n != null && n <= 1e8 ? n : null; };
const rjCompte = (x) => String(x == null ? '' : x).replace(/^lbc-account:/i, '').replace(/[^\w:.-]/g, '').slice(0, 60);
// Les variables d'un fait, remises en forme : seulement les noms connus, des nombres ou des codes de la liste.
function rjVars(k, v) {
  const x = v && typeof v === 'object' ? v : {};
  const o = {};
  if (x.h != null && rjMs(x.h)) o.h = rjMs(x.h);
  if (x.d != null && rjMs(x.d)) o.d = rjMs(x.d);   // 5.671 : une DATE (fin d'une restriction), dite jj/mm/aaaa
  if (x.st != null && [403, 429].includes(Number(x.st))) o.st = Number(x.st);
  if (x.n != null) { const n = rjNum(x.n); if (n) o.n = n; }
  if (x.q != null && rjEnt(x.q) != null) o.q = Math.min(rjEnt(x.q), 99999);
  if (x.nv != null && rjEnt(x.nv) != null) o.nv = Math.min(rjEnt(x.nv), 99999);
  if (k === 'action') {
    if (RJ_SORTES.includes(x.s)) o.s = x.s; else o.s = 'autre';
    if (RJ_ISSUES.includes(x.i)) o.i = x.i; else return null;
    if (x.r != null && x.r !== '') o.r = RJ_RAISONS.includes(x.r) ? x.r : '?';
    // 23 déc. (« Que s'est-il passé ? ») : ce que l'action a PROUVÉ — rien n'est parti ('non') ou quelque chose est parti ('oui').
    if (x.rp === 'non' || x.rp === 'oui') o.rp = x.rp;
    // 31 déc. (<cr-vrai-regle>) : QUEL article (son identifiant, son titre) et la ligne de la file (pour la relancer).
    if (/^[1-9]\d{3,14}$/.test(String(x.a || ''))) o.a = String(x.a);
    if (x.t != null) { const t = rjTitre(x.t); if (t) o.t = t; }
    if (/^f[a-z0-9]{6,24}$/.test(String(x.fi || ''))) o.fi = String(x.fi);
  }
  if (k === 'plafond') {
    for (const c of ['mx', 'cap', 'kk', 'mt']) if (x[c] != null) { const n = rjEnt(x[c]); if (n != null && n <= 1000) o[c] = n; }
    if (RJ_PLAFOND_CAUSES.includes(x.pq)) o.pq = x.pq;
    if (x.pj != null && rjMs(x.pj)) o.pj = rjMs(x.pj);
    if (x.so && typeof x.so === 'object') { const so = {}; for (const s of RJ_PLAFOND_SORTES) { const n = rjEnt(x.so[s]); if (n != null && n > 0) so[s] = Math.min(n, 999); } if (Object.keys(so).length) o.so = so; }
  }
  if (k === 'coupee') {
    if (x.f === 'tout' || COUPABLES.includes(x.f)) o.f = x.f; else return null;
    if (x.r === 'forme' || x.r === 'distance') o.r = x.r; else return null;
  }
  if (k === 'sante') { if (SANTE_CODES.includes(x.g)) o.g = x.g; else return null; }
  // 17 déc. : un envoi porte sa sorte ; le nombre peut être 0 (une boîte vide) ou pas su (absent ⇒ « — »), jamais inventé.
  if (k === 'envoi' || k === 'envoi_ko' || k === 'saute' || k === 'rien' || k === 'forme') { if (RJ_LUS.includes(x.s)) o.s = x.s; else return null; }
  if (k === 'envoi_ko') { if (RJ_ECHECS.includes(x.e)) o.e = x.e; else o.e = 'autre'; }
  if (k === 'saute') { if (RJ_SAUTS.includes(x.r)) o.r = x.r; else return null; }
  // 21 déc. (<lbc-tx-fond-regle>) : ce qu'une relecture seule a trouvé de NOUVEAU — une sorte, combien, le prix d'UNE vente en
  // centimes (`ct`) ; jamais un titre (la bulle de la page le dit, ce navigateur seulement).
  if (k === 'nouveau') {
    if (['ventes', 'achats', 'bordereaux'].includes(x.s)) o.s = x.s; else return null;
    if (o.q == null || o.q < 1) return null;
    if (x.ct != null) { const c = rjEnt(x.ct); if (c != null && c > 0 && c < 1e8 && x.s === 'ventes' && o.q === 1) o.ct = c; }
  }
  if (k === 'change') { const ph = rcPhraseLue(x.ph); if (!ph) return null; return { ph }; }
  if (k === 'auto') {
    if (!RJ_AUTO_SORTES.includes(x.s) || !RJ_AUTO_ISSUES.includes(x.i) || !RJ_POURQUOI.includes(x.pq)) return null;
    o.s = x.s; o.i = x.i; o.pq = x.pq;
    const t = rjTitre(x.t); if (t) o.t = t;
    for (const c of ['o', 'm', 'b', 'a']) { const n = x[c] == null || x[c] === '' ? null : rjCent(x[c]); if (n != null) o[c] = n; }
    if (x.pc != null) { const n = rjEnt(x.pc); if (n != null && n >= 1 && n <= 90) o.pc = n; }
    if (x.j != null) { const n = rjEnt(x.j); if (n != null && n >= 1 && n <= 3650) o.j = n; }
    if (RJ_SITES.includes(x.w)) o.w = x.w;
    if (RJ_AUTO_MSG.includes(x.mg)) o.mg = x.mg;
  }
  if (k === 'commandes') {
    if (['apprise', 'manque', 'forme', 'lues'].includes(x.i)) o.i = x.i; else return null;
    if (x.i === 'lues') { if (x.s === 'ventes' || x.s === 'achats') o.s = x.s; else return null; if (o.q == null) return null; }
  }
  return o;
}
// Un fait lu (stockage, présence) remis en forme ; illisible ⇒ null (jamais un fait inventé).
export function rjFait(e) {
  if (!e || typeof e !== 'object' || !RJ_CODES.includes(e.k)) return null;
  const at = rjMs(e.at); if (!at) return null;
  const v = rjVars(e.k, e.v); if (!v) return null;
  const id = String(e.id || '').replace(/[^\w-]/g, '').slice(0, 24); if (!id) return null;
  return { id, at, k: e.k, p: RJ_SITES.includes(e.p) ? e.p : '', c: rjCompte(e.c), v, x: Math.max(1, Math.min(rjEnt(e.x) || 1, 999)) };
}
// La signature d'un fait : deux faits de même signature dans les 10 min n'en font qu'un. Ce qui est envoyé à VRM se regroupe par
// sorte (les nombres de la DERNIÈRE écriture restent : une page relue toutes les minutes ne remplit pas le journal).
const rjSig = (e) => [e.k, e.p, e.c, e.k === 'envoi' || e.k === 'rien' ? e.v.s : e.k === 'envoi_ko' ? e.v.s + ':' + e.v.e : e.k === 'saute' ? e.v.s + ':' + e.v.r : e.k === 'action' ? JSON.stringify([e.v.s, e.v.i, e.v.n || '', e.v.a || '', e.v.r || '', e.v.rp || '']) : JSON.stringify(e.v)].join('|');
// Le journal lu, propre, le plus récent d'abord ; illisible ⇒ [] (rien) — `null` reste « pas su » chez l'appelant.
export function rjLu(journal, maintenant) {
  if (!Array.isArray(journal)) return [];
  const t = Number(maintenant) || 0;
  const vus = new Set(), l = [];
  for (const e of journal) {
    const f = rjFait(e);
    if (!f || vus.has(f.id) || (t && (t - f.at > RJ_VIE_MS || f.at > t + 120000))) continue;
    vus.add(f.id); l.push(f);
  }
  return l.sort((a, b) => b.at - a.at).slice(0, RJ_MAX);
}
// Ajoute un fait (k, v, p, c) au journal ; rend { journal, fait, neuf }. Le même fait dans les 10 min remonte (x + 1, même id) :
// le robot ne le redit pas, la ligne dit « ×3 ». `id` : l'identifiant à donner à un fait neuf (le fond le tire au hasard).
export function rjNoter(journal, ev, maintenant, id) {
  const t = Number(maintenant) || 0;
  const l = rjLu(journal, t);
  const f = rjFait({ id: id || ('j' + t.toString(36)), at: t, k: ev && ev.k, p: ev && ev.p, c: ev && ev.c, v: ev && ev.v, x: 1 });
  if (!f) return { journal: l, fait: null, neuf: false };
  const sig = rjSig(f);
  const fen = RJ_CAPTURES.includes(f.k) ? RJ_FUSION_CAPTURE_MS : RJ_FUSION_MS;
  const i = l.findIndex((e) => rjSig(e) === sig && t - e.at < fen);
  if (i >= 0) {
    const e = Object.assign({}, l[i], { at: t, v: f.v, x: Math.min(l[i].x + 1, 999) });
    const reste = l.filter((_, j) => j !== i);
    return { journal: [e, ...reste].slice(0, RJ_MAX), fait: e, neuf: false };
  }
  return { journal: [f, ...l].slice(0, RJ_MAX), fait: f, neuf: true };
}
export const rjParle = (e) => {
  if (!e || !RJ_PARLE.includes(e.k)) return false;
  const v = e.v || {};
  if (e.k === 'coupee') return v.r === 'forme';                       // coupée par VRM : « ça revient seul », rien à faire
  if (e.k === 'auto') return !['favori', 'lot'].includes(v.s) && v.pq !== 'atelier';   // lancé par lui : la série et le retour le disent déjà
  return true;
};
// 16 déc. (revue #2128) : la raison d'un refus, de la MÊME source que la pause. Pendant une pause posée par Vinted (429/403),
// rien ne peut partir : un refus y est dit « pause Vinted », jamais « limite de l'heure » (le compteur de l'heure peut être à 0).
// Les raisons qui ne dépendent pas de la pause (son geste, un arrêt, une vérification, le compte de l'onglet) restent les siennes.
const RJ_RAISONS_PROPRES = ['retiree', 'file-pause', 'tout-arrete', 'verification', 'secu-robot', 'restreint', 'compte', 'onglet', 'stockage'];
// 31 déc. (<raison-vraie-regle>) : le code d'un geste ramené à SA raison (jamais « pas sue » quand la cause est connue) ; un code
//   inconnu reste tel quel (la règle le dit « pas sue »). Le captcha n'est dit « vérification » que pour SON code.
const RJ_SYNONYMES = {
  'session-vinted': 'session-vinted', deconnecte: 'session-vinted',
  reseau: 'reseau', 'sans-reponse': 'reseau', timeout: 'reseau', incertain: 'reseau', incertaine: 'reseau', 'photo-sans-reponse': 'reseau', delai: 'reseau', interrompue: 'reseau', perdu: 'reseau',
  'frein-refus': 'frein', 'vinted-pause': 'pause', captcha: 'verification', robot: 'verification',
  refus: 'refus-vinted', 'annonce-absente': 'annonce-absente', 'plafond-trop-bas': 'plafond', 'trop-d-actions': 'plafond',
};
export function rjRaisonRefus(code, pauseVintedActive) {
  const c0 = typeof code === 'string' ? code : '';
  const m = /-(\d{3})$/.exec(c0);
  const c = RJ_SYNONYMES[c0] || (m ? (m[1] === '401' ? 'session-vinted' : m[1] === '403' ? 'bloque' : m[1] === '429' ? 'pause' : /^4/.test(m[1]) ? 'refus-vinted' : 'reseau') : c0);
  if (pauseVintedActive === true && !RJ_RAISONS_PROPRES.includes(c) && c !== 'session-vinted' && c !== 'annonce-absente') return 'pause';
  return c;
}
// La phrase d'un fait du journal : { cle, v } (des codes `s` / `r` que chacun traduit : `rj.s.*`, `rj.l.*`, `rj.r.*`).
export function rjPhrase(e) {
  const f = rjFait(e);
  if (!f) return null;
  const v = f.v;
  switch (f.k) {
    case 'pause': return { cle: 'e_pause' + (v.st ? '_' + v.st : '') + (v.h ? '' : '_0'), v: v.h ? { h: v.h } : {} };
    case 'prudence': return { cle: v.h ? 'e_prudence' : 'e_prudence_0', v: v.h ? { h: v.h } : {} };
    case 'plafond_jour': return v.n && v.h ? { cle: 'e_plafond_jour_n', v: { n: v.n, h: v.h } } : { cle: 'e_plafond_jour', v: {} };
    // <limite-dite-regle> « Limite de l'heure : 3/5 (compte neuf pour VRM : 10/h cette semaine) · 3 republication · reprise à 14:12 »
    case 'plafond': if (v.n && v.h && v.mx) return { cle: v.so ? 'e_plafond_lim_s' : 'e_plafond_lim', v: { n: v.n, mx: v.mx, h: v.h, lc: v.pq || 'reglage', ...(v.mt ? { mt: v.mt } : {}), ...(v.cap ? { cap: v.cap } : {}), ...(v.pj ? { pj: v.pj } : {}), ...(v.so ? { so: v.so } : {}) } };
      return v.n && v.h ? { cle: 'e_plafond_n', v: { n: v.n, h: v.h } } : { cle: v.h ? 'e_plafond' : 'e_plafond_0', v: v.h ? { h: v.h } : {} };
    // 5.671 : la fin d'une restriction est une DATE (« jusqu'au 09/12/2026 ») ; une ancienne entrée (`h`) se dit pareil.
    case 'restreint': { const d = v.d || v.h; return { cle: d ? 'e_restreint' : 'e_restreint_0', v: d ? { d } : {} }; }
    case 'action': {
      const base = 'e_action_' + v.i.replace('-', '_');
      const vv = { s: v.s }; if (v.n) vv.n = v.n;
      if (v.r && v.i !== 'faite') vv.r = v.r;
      return { cle: base + (v.n ? '_n' : ''), v: vv };
    }
    case 'envoi': return v.q == null ? { cle: 'e_envoi_0', v: { l: v.s } } : { cle: v.nv ? 'e_envoi_nv' : 'e_envoi', v: Object.assign({ l: v.s, q: v.q }, v.nv ? { nv: v.nv } : {}) };
    case 'envoi_ko': return { cle: 'e_envoi_ko_' + v.e, v: { l: v.s } };
    case 'saute': return v.r === 'budget' && v.n && v.h ? { cle: 'e_saute_budget_n', v: { l: v.s, n: v.n, h: v.h } } : { cle: 'e_saute_' + v.r, v: { l: v.s } };
    case 'rien': return { cle: 'e_rien', v: { l: v.s } };
    // 20 déc. : une réponse d'une forme inconnue (le site a changé) — rien n'est écrit, la forme part à l'apprenti.
    case 'forme': return { cle: 'e_forme', v: { l: v.s } };
    // 23 déc. (ext. 5.774) : « Republier en pause : Vinted a changé sa réponse » · « coupé par VRM pour l'instant ».
    case 'coupee': return { cle: 'e_coupee_' + v.r, v: { f: v.f } };
    case 'sante': return { cle: 'e_sante_' + v.g, v: {} };
    case 'sante_ok': return { cle: 'e_sante_ok', v: {} };
    case 'nouveau': return { cle: 'e_nouveau_' + v.s + (v.q === 1 ? '_1' + (v.s === 'ventes' && !v.ct ? '_0' : '') : ''), v: Object.assign({ q: v.q }, v.ct ? { ct: v.ct } : {}) };
    case 'commandes': return v.i === 'lues' ? { cle: 'e_cmd_lues', v: { l: v.s, q: v.q } } : { cle: 'e_cmd_' + v.i, v: {} };
    case 'dressing': return { cle: v.q != null ? 'e_dressing' : 'e_dressing_0', v: v.q != null ? { q: v.q } : {} };
    case 'change': return { cle: 'ch', v: { ph: v.ph } };
    case 'marque': return { cle: v.n ? 'e_marque' : 'e_marque_0', v: v.n ? { n: v.n } : {} };
    // 20 déc. : chaque valeur de la phrase est posée, `null` quand elle n'est pas sue (rjTexte dit « — ») ; l'article : son titre
    //   et son N°, ce qui est connu (`art`), « cet article » si rien.
    case 'auto': return { cle: 'a_' + v.s + '_' + v.i + '_' + v.pq, v: { art: { t: v.t || '', n: v.n || '' }, o: v.o != null ? v.o : null, m: v.m != null ? v.m : null, b: v.b != null ? v.b : null, a: v.a != null ? v.a : null, pc: v.pc != null ? v.pc : null, j: v.j != null ? v.j : null, w: v.w || null, mg: v.mg || '' } };
    default: return { cle: 'e_' + f.k, v: {} };
  }
}
// « MAINTENANT » : la phrase la plus importante, d'après les faits que le fond a posés. `f` :
//   site       le site de l'onglet ('' : l'app, sans onglet)
//   relie      true · false (PROUVÉ) · null (pas su)
//   ta         l'heure de « Tout arrêter » en cours, 0 (pas d'arrêt), null (pas su)
//   sante      le verdict de santé du compte Vinted (santeCompte : { etat, raison, jusqua, date }) · null (pas su) · undefined (sans objet)
//   pause      la pause posée par Vinted ({ jusqua, statut }) · null (aucune) · undefined (pas su)
//   file       { pause: ''|'oui'|'apres', cours: { s, n } | null, prochain: { s, n, h } | null, n } · null (pas su)
//   depassee   true · false · null (pas su)
// Rend { cle, v, ton } — ton : 'geste' (il doit faire quelque chose), 'attente' (VRM attend seul), 'travail', 'repos', 'passu'.
export function rjMaintenant(f, maintenant) {
  const x = f && typeof f === 'object' ? f : {};
  const t = Number(maintenant) || 0;
  const s = x.sante;
  const vinted = x.site === 'vinted' || x.site === '';
  const fi = x.file && typeof x.file === 'object' ? x.file : null;
  const h = (ms) => (rjMs(ms) && rjMs(ms) > t ? { h: rjMs(ms) } : null);
  if (x.relie === false) return { cle: 'm_pas_relie', v: {}, ton: 'geste' };
  if (Number(x.ta) > 0) return { cle: 'm_arrete', v: {}, ton: 'geste' };
  if (s && typeof s === 'object') {
    if (s.raison === 'bloque') return { cle: 'm_banni', v: {}, ton: 'geste' };
    // 5.671 : la date de fin (« jusqu'au 09/12/2026 ») et ce que ça fait (« rien d'automatique, répondre reste possible »).
    if (s.raison === 'restreint' || s.raison === 'suspendu') { const fin = rjMs(s.date), d = fin && fin + 86400000 > t ? fin : null; return { cle: 'm_' + s.raison + (d ? '' : '_0'), v: d ? { d } : {}, ton: 'attente' }; }
    if (s.raison === 'captcha') return { cle: 'm_verification', v: {}, ton: 'geste' };
    if (s.raison === 'moderation') return { cle: 'm_moderation', v: {}, ton: 'geste' };
    if (s.raison === 'deconnecte') return { cle: 'm_deconnecte', v: {}, ton: 'geste' };
  }
  if (vinted && x.pause && typeof x.pause === 'object') {
    const d = h(x.pause.jusqua);
    if (d) { const st = [403, 429].includes(Number(x.pause.statut)) ? '_' + Number(x.pause.statut) : ''; return { cle: 'm_pause' + st, v: d, ton: 'attente' }; }
  }
  if (s && typeof s === 'object') {
    if (s.raison === 'plafond_heure') { const d = h(s.reprise); return { cle: d ? 'm_plafond' : 'm_plafond_0', v: d || {}, ton: 'attente' }; }
    if (s.raison === 'plafond_jour') return { cle: 'm_plafond_jour', v: {}, ton: 'attente' };
  }
  // 28 déc. (Julien : « les informations transmises par le robot ne sont vraiment pas claires ») : l'arrêt EN COURS des messages aux
  //   favoris (la série du compte, `src/robotFavoris.js`) se dit ici, avec SA phrase — la même que le panneau et Messages → Favoris
  //   (une seule table, `robotfav.*`) : jamais « Rien en cours · tout va bien » pendant que la série attend sa limite.
  { const sf = vinted && x.favoris ? rfLue(x.favoris) : null;
    if (sf && sf.etat === 'arret' && sf.code && sf.code !== 'eteint') { const ph = (rfPhrases(sf, t) || [])[0]; if (ph) return { cle: 'm_favoris', v: { rf: ph }, ton: ['captcha', 'tout', 'pause', 'onglet', 'session', 'geste', 'offre', 'precieux'].includes(sf.code) ? 'geste' : 'attente' }; } }
  if (fi && fi.pause === 'oui') return { cle: 'm_file_pause', v: {}, ton: 'geste' };
  if (fi && fi.cours && typeof fi.cours === 'object') {
    const so = RJ_SORTES.includes(fi.cours.s) ? fi.cours.s : 'autre', n = rjNum(fi.cours.n);
    return { cle: 'm_cours' + (n ? '_n' : '') + (fi.pause === 'apres' ? '_apres' : ''), v: Object.assign({ s: so }, n ? { n } : {}), ton: 'travail' };
  }
  if (fi && fi.prochain && typeof fi.prochain === 'object') {
    const so = RJ_SORTES.includes(fi.prochain.s) ? fi.prochain.s : 'autre', n = rjNum(fi.prochain.n), d = h(fi.prochain.h);
    return { cle: 'm_prochaine' + (n ? '_n' : '') + (d ? '' : '_0'), v: Object.assign({ s: so }, n ? { n } : {}, d || {}), ton: 'travail' };
  }
  if (x.depassee === true) return { cle: 'm_depassee', v: {}, ton: 'geste' };
  if (s && typeof s === 'object' && s.raison === 'prudence') { const d = h(s.jusqua); return { cle: d ? 'm_prudence' : 'm_prudence_0', v: d || {}, ton: 'repos' }; }
  // 28 déc. : la cadence RALENTIE par la note du compte se dit (« rythme ralenti par VRM, retour normal vers 14:20 ») — jamais
  //   « tout va bien » pendant qu'elle tient. L'heure de retour est celle que le fond a calculée sur SON carnet ; pas sue ⇒ « seul ».
  { const cd = vinted && x.cadence && typeof x.cadence === 'object' && x.cadence.reduite === true ? x.cadence : null;
    if (cd && (!fi || (!fi.cours && !fi.prochain))) { const d = h(cd.h); return { cle: d ? 'm_ralenti' : 'm_ralenti_0', v: d || {}, ton: 'repos' }; } }
  // Rien d'en cours ⇒ « tout va bien » SEULEMENT si tout ce qui pourrait le contredire a été lu.
  if (!fi || x.relie == null || x.ta == null || (x.site === 'vinted' && (s === null || s === undefined || x.pause === undefined))) return fi ? { cle: 'm_rien', v: {}, ton: 'repos' } : { cle: 'm_passu', v: {}, ton: 'passu' };   // (27 déc., Julien) la file est lue et vide : « Rien en cours », vrai ; « tout va bien » reste réservé à ce qui est prouvé
  return { cle: 'm_repos', v: {}, ton: 'repos' };
}
// « POURQUOI ? » : les lignes chiffrées, chacune de SA source, chacune avec son « pas su ». `f` : les faits de rjMaintenant, plus
//   sante.h / maxH / j / maxJ / complet (la jauge), file.n (actions en attente), dressingAt, envoiAt (ms, 0 = jamais, null = pas su),
//   version (installée), servie.
export function rjDetails(f) {
  const x = f && typeof f === 'object' ? f : {};
  const l = [];
  const s = x.sante;
  if (x.site === 'vinted') {
    if (s && typeof s === 'object' && rjEnt(s.h) != null && rjEnt(s.maxH) > 0) l.push({ cle: s.complet === false ? 'd_actions_min' : 'd_actions', v: { a: rjEnt(s.h), b: rjEnt(s.maxH) } });
    else l.push({ cle: 'd_actions_0', v: {} });
    if (s && typeof s === 'object' && rjEnt(s.j) != null && rjEnt(s.maxJ) > 0) l.push({ cle: s.complet === false ? 'd_jour_min' : 'd_jour', v: { a: rjEnt(s.j), b: rjEnt(s.maxJ) } });
    if (x.pause && typeof x.pause === 'object' && rjMs(x.pause.jusqua)) l.push({ cle: [403, 429].includes(Number(x.pause.statut)) ? 'd_pause_' + Number(x.pause.statut) : 'd_pause', v: { h: rjMs(x.pause.jusqua) } });
    if (s && typeof s === 'object' && s.raison === 'prudence' && rjMs(s.jusqua)) l.push({ cle: 'd_prudence', v: { h: rjMs(s.jusqua) } });
    // 28 déc. : la cadence appliquée, quand elle est sous SON réglage — combien, pourquoi (la sorte et le nombre lus dans le carnet
    //   par la note), quand elle revient. Des nombres du fond, jamais devinés.
    { const cd = x.cadence && typeof x.cadence === 'object' && x.cadence.reduite === true ? x.cadence : null;
      if (cd && rjEnt(cd.nf) != null && rjEnt(cd.na) != null && rjEnt(cd.rf) && rjEnt(cd.ra)) {
        const base = { nf: rjEnt(cd.nf), na: rjEnt(cd.na), rf: rjEnt(cd.rf), ra: rjEnt(cd.ra) };
        if (cd.precieux === true && !cd.note) l.push({ cle: 'd_cadence_precieux', v: { nf: base.nf, na: base.na } });
        else if (cd.k === 'vues') l.push({ cle: 'd_cadence_vues', v: base });
        else if (RJ_CADENCE_SORTES.includes(cd.k) && rjEnt(cd.n) && [24, 72].includes(Number(cd.hh))) l.push({ cle: rjMs(cd.h) ? 'd_cadence' : 'd_cadence_0', v: Object.assign(base, { nr: rjEnt(cd.n), kr: cd.k, hh: Number(cd.hh) }, rjMs(cd.h) ? { h: rjMs(cd.h) } : {}) });
      } }
    l.push(x.dressingAt === null || x.dressingAt === undefined ? { cle: 'd_dressing_0', v: {} } : rjMs(x.dressingAt) ? { cle: 'd_dressing', v: { h: rjMs(x.dressingAt) } } : { cle: 'd_dressing_jamais', v: {} });
  }
  const fi = x.file && typeof x.file === 'object' ? x.file : null;
  l.push(!fi ? { cle: 'd_file_0', v: {} } : rjEnt(fi.n) ? { cle: 'd_file', v: { q: rjEnt(fi.n) } } : { cle: 'd_file_vide', v: {} });
  // 17 déc. (capture de Julien sur Orion : « Rien envoyé à VRM » alors que l'iPhone écrivait) : « rien envoyé » SEULEMENT quand rien
  //   n'a été tenté, et il dit pourquoi ; un envoi refusé dit son heure et sa raison (`envoiKo` : { at, e }).
  const ko = x.envoiKo && typeof x.envoiKo === 'object' && rjMs(x.envoiKo.at) ? { h: rjMs(x.envoiKo.at), e: RJ_ECHECS.includes(x.envoiKo.e) ? x.envoiKo.e : 'autre' } : null;
  // 5.684 : le compte de l'onglet pas reconnu ⇒ aucune lecture possible, et c'est la seule fois où il faut ouvrir ses annonces.
  if (x.sansCompte === true) l.push({ cle: 'd_compte_inconnu', v: {} });
  if (x.site !== '') {
    if (x.envoiAt === null || x.envoiAt === undefined) l.push({ cle: 'd_envoi_0', v: {} });
    else if (rjMs(x.envoiAt)) l.push({ cle: 'd_envoi', v: { h: rjMs(x.envoiAt) } });
    if (ko && !(rjMs(x.envoiAt) > ko.h)) l.push({ cle: 'd_envoi_ko_' + ko.e, v: { h: ko.h } });
    else if (x.envoiAt === 0) l.push({ cle: 'd_envoi_jamais', v: {} });
  }
  const ver = /^\d{1,4}\.\d{1,5}\.\d{1,6}$/.test(String(x.version || '')) ? String(x.version) : '';
  if (x.depassee === true && /^\d{1,4}\.\d{1,5}\.\d{1,6}$/.test(String(x.servie || ''))) l.push({ cle: 'd_version_vieille', v: { v: ver || '—', w: String(x.servie) } });
  else if (x.depassee === false && ver) l.push({ cle: 'd_version_ok', v: { v: ver } });
  else l.push({ cle: 'd_version_0', v: ver ? { v: ver } : { v: '—' } });
  return l;
}
// La présence publiée (le champ `robot` de la ligne d'un navigateur) relue : { at, g: { m, d } (le navigateur, sans compte),
//   comptes: [{ p, c, nom, m, d }] (chaque compte ouvert), j (le journal) } ; illisible ⇒ null.
export function rjPresenceLue(r, maintenant) {
  if (!r || typeof r !== 'object' || r.v !== 1) return null;
  const at = rjMs(r.at); if (!at) return null;
  const ligne = (p) => (p && typeof p === 'object' && /^[a-z][a-z0-9_]{1,40}$/.test(String(p.cle || '')) ? { cle: String(p.cle), v: p.v && typeof p.v === 'object' ? p.v : {}, ...(p.ton ? { ton: String(p.ton).slice(0, 10) } : {}) } : null);
  const comptes = (Array.isArray(r.comptes) ? r.comptes : []).slice(0, 6).map((c) => (c && RJ_SITES.includes(c.p) && ligne(c.m) ? { p: c.p, c: rjCompte(c.c), nom: String(c.nom || '').slice(0, 60), m: ligne(c.m), d: (Array.isArray(c.d) ? c.d : []).slice(0, 12).map(ligne).filter(Boolean) } : null)).filter(Boolean);
  const g = r.g && typeof r.g === 'object' && ligne(r.g.m) ? { m: ligne(r.g.m), d: (Array.isArray(r.g.d) ? r.g.d : []).slice(0, 12).map(ligne).filter(Boolean) } : null;
  return { at, g, comptes, j: rjLu(r.j, maintenant).slice(0, RJ_VUS) };
}
// UNE phrase { cle, v } en texte, dans la langue de celui qui parle : `traduire(cle, vars)` (l'app : tr ; l'extension : ses
//   dictionnaires recopiés), `locale` pour l'heure, `maintenant` pour dire « 14:05 » aujourd'hui et « mar. 08:00 » un autre jour.
//   `s` (une sorte d'action), `l` (ce qui est envoyé à VRM) et `r` (la raison d'un refus) sont des CODES traduits ici ; une clé
//   inconnue ⇒ '' (jamais une phrase inventée).
export function rjHeure(ms, locale, maintenant) {
  const d = new Date(Number(ms));
  if (!Number.isFinite(d.getTime()) || !(Number(ms) > 0)) return '';
  const auj = new Date(Number(maintenant) || Date.now()).toDateString() === d.toDateString();
  try { return new Intl.DateTimeFormat(locale || 'fr-FR', auj ? { hour: '2-digit', minute: '2-digit' } : { weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(d); } catch (_) { return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
}
// 5.671 : une date du jour (jj/mm/aaaa), lue en UTC — la fin d'une restriction est un jour (« 2026-12-09 »), pas une heure.
export function rjDate(ms, locale) {
  const d = new Date(Number(ms));
  if (!Number.isFinite(d.getTime()) || !(Number(ms) > 0)) return '';
  try { return new Intl.DateTimeFormat(locale || 'fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(d); } catch (_) { return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`; }
}
export function rjTexte(p, traduire, locale, maintenant) {
  if (!p || !p.cle || typeof traduire !== 'function') return '';
  if (p.cle === 'ch') return rcTexte(p.v && p.v.ph, traduire, locale);   // 20 déc. : « 1 nouvelle vente : Nike Air Max 90, 45 € »
  // 28 déc. : l'arrêt des messages aux favoris dit par « Maintenant » — la phrase de la série, dans la table `robotfav.*` (la même que
  //   le panneau et Messages → Favoris) ; l'heure (`h`) comme ailleurs, l'heure du 1er message (`d`) en « dans N min ».
  if (p.cle === 'm_favoris') {
    const rf = p.v && p.v.rf && typeof p.v.rf === 'object' ? p.v.rf : null;
    if (!rf || !/^[a-z0-9_]{1,40}$/.test(String(rf.cle || ''))) return '';
    const vv = Object.assign({}, rf.v || {});
    if (vv.h != null) { vv.h = rjHeure(vv.h, locale, maintenant); if (!vv.h) return ''; }
    if (vv.d != null) { const m = rfDans(vv.d, Number(maintenant) || Date.now()); if (m == null) return ''; vv.d = m; }
    const t0 = traduire('robotfav.' + rf.cle, vv);
    return typeof t0 === 'string' && t0 && t0 !== 'robotfav.' + rf.cle ? t0 : '';
  }
  const v = Object.assign({}, p.v || {});
  if (v.h != null) { v.h = rjHeure(v.h, locale, maintenant); if (!v.h) return ''; }
  // 21 déc. : un prix en centimes ⇒ « 45 » ou « 45,50 » dans la langue (jamais de devise devinée : le texte dit « € »).
  if (v.ct != null) { const c = Number(v.ct); try { v.e = new Intl.NumberFormat(locale || 'fr-FR', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(c / 100); } catch (_) { v.e = String(c / 100); } delete v.ct; }
  if (v.d != null) { v.d = rjDate(v.d, locale); if (!v.d) return ''; }
  const tx = (k, vv) => { const t = traduire('rj.' + k, vv); return typeof t === 'string' && t && t !== 'rj.' + k ? t : ''; };
  // (la sorte « autre » se dit par la clé `rj.s.action` : « autre » est lu au démarrage de l'app par un gabarit voisin)
  if (v.s != null) { v.s = tx('s.' + (v.s === 'autre' ? 'action' : v.s)); if (!v.s) return ''; }
  if (v.l != null) { v.l = tx('l.' + v.l); if (!v.l) return ''; }
  if (v.f != null) { v.f = tx('f.' + v.f); if (!v.f) return ''; }
  if (v.kr != null) { v.kr = tx('cad.' + v.kr); if (!v.kr) return ''; }   // 28 déc. : ce qui a ralenti la cadence (« refus de Vinted (403) »)   // 23 déc. : le nom d'une fonction (Republier, Messages aux favoris…)
  const r = v.r; delete v.r;
  // <limite-dite-regle> la cause du plafond et ce qui a pris les places, dits dans la langue (`rj.lc.*`, `rj.ls.*`).
  if (v.lc != null) {
    const pj = v.pj != null ? rjHeure(v.pj, locale, maintenant) : '';
    v.lc = tx('lc.' + v.lc, { mt: v.mt != null ? String(v.mt) : '—', cap: v.cap != null ? String(v.cap) : '—', pj: pj || '—' }); delete v.mt; delete v.cap; delete v.pj;
    if (!v.lc) return '';
  }
  if (v.so != null) {
    const so = v.so && typeof v.so === 'object' ? v.so : {};
    v.so = Object.keys(so).sort((a, b) => so[b] - so[a]).map((s) => { const nm = tx('ls.' + s); return nm ? so[s] + ' ' + nm : ''; }).filter(Boolean).join(', ');
    if (!v.so) return '';
  }
  // 20 déc. (fait `auto`) : les montants en euros dans la langue de la page, l'article (titre, N°), le site, le message ;
  //   une valeur pas sue ⇒ « — », jamais un chiffre inventé.
  const mg = v.mg; delete v.mg;
  if (v.art && typeof v.art === 'object') {
    const at = String(v.art.t || ''), an = String(v.art.n || '');
    v.art = tx(at && an ? 'art.tn' : at ? 'art.t' : an ? 'art.n' : 'art.0', { t: at, n: an });
    if (!v.art) return '';
  }
  // 23 déc. : les compteurs du « Pourquoi ? » (`d_actions`, `d_jour` : {a}/{b}) sont des NOMBRES, pas des euros (« 3/50 »,
  //   jamais « 0,03 €/0,50 € » — vu par le banc robot-maintenant-app) ; les montants restent ceux des faits.
  const compteur = /^d_/.test(p.cle);
  for (const c of ['o', 'm', 'b', 'a']) {
    if (!(c in v)) continue;
    if (compteur) { const n = rjEnt(v[c]); v[c] = n == null ? '—' : String(n); continue; }
    const n = v[c] == null || v[c] === '' ? null : rjEnt(v[c]);   // (null n'est pas 0 : « pas su » ⇒ « — »)
    if (n == null) { v[c] = '—'; continue; }
    try { v[c] = new Intl.NumberFormat(locale || 'fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(n / 100); } catch (_) { v[c] = (n / 100).toFixed(n % 100 ? 2 : 0).replace('.', ',') + ' €'; }
  }
  for (const c of ['pc', 'j']) if (c in v && (v[c] == null || v[c] === '' || rjEnt(v[c]) == null)) v[c] = '—';
  if ('w' in v) v.w = v.w ? (tx('w.' + v.w) || '—') : '—';
  let t = tx(p.cle, v);
  if (!t) return '';
  if (mg) { const mm = tx('mg.' + mg); if (mm) t += ' ' + mm; }
  if (r) { const rr = tx('r.' + (r === '?' ? 'passu' : String(r).replace(/-/g, '_'))); t += ' · ' + (rr || tx('r.passu')); }
  return t;
}
// </robot-journal-regle>
