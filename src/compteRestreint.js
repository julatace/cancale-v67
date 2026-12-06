// ═══════════════════════════════════════════════════════════════════════════
// « COMPTE RESTREINT / SUSPENDU PAR VINTED » — LA RÈGLE (5 déc., ext. 5.553)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (5 déc., capture de l'app Vinted, bandeau ambre « ⚠ Compte restreint
// jusqu'au 09 12 2026 — Ton compte est restreint. Tu ne peux pas ajouter de
// nouveaux articles, ni modifier ou vendre tes articles existants jusqu'au
// 09 12 2026. ») : « l'extension doit être capable de détecter quand un compte
// est restreint ou totalement banni ».
//
// CE QUI EST PROUVÉ (aucune requête de plus, §3) :
//   · BANNI : le profil `/api/v2/users/current` que l'extension lit DÉJÀ porte
//     `is_account_banned` (mesuré le 16 oct. et le 19 nov., `noterEtatCompte`,
//     ext. 5.181) ⇒ `panel_comptes_etat.comptes[uid].etat === 'banni'`.
//   · RESTREINT : AUCUN champ du profil n'est prouvé. Mesuré le 19 nov. sur sa
//     base : `action_restriction` (null partout), `restricted_by_terms`,
//     `soft_restricted_by_terms` (false partout) — leur forme « restreint » n'a
//     JAMAIS été vue. Ils ne concluent donc RIEN : une valeur non vide est notée
//     (clés et types, jamais les valeurs : `formeInconnue`) pour qu'une session
//     l'apprenne, et c'est tout. La preuve est le BANDEAU de la page Vinted que
//     LUI a ouverte (le DOM qu'il voit, lu par `vrm-restriction.js`) : un texte de
//     bandeau (alerte, bannière) qui dit « compte restreint » dans une des cinq
//     langues de VRM, avec sa date de fin si Vinted l'écrit.
//   · SUSPENDU : le même bandeau qui dit « compte suspendu / banni » sans date.
//
// L'ÉTAT RANGÉ (la ligne que l'app lit déjà, `panel_comptes_etat`) :
//   comptes[uid].restriction = { sorte: 'restreint' | 'suspendu', jusqua: 'AAAA-MM-JJ' | null,
//                                depuis: iso (l'épisode), vu: iso (dernier bandeau vu), preuve, fin?: iso }
// `fin` posée = LEVÉE. Une restriction n'est levée que sur une lecture FRAÎCHE :
// une page de SON profil (`/member/{uid}` du compte de l'onglet) rendue SANS le
// bandeau, APRÈS la date de fin (fin du jour, heure de l'ordinateur) ; sans date,
// au moins 6 h après le dernier bandeau vu. Jamais une absence ailleurs, jamais
// la date seule.
//
// CE QUE ÇA FAIT (l'extension, `restrictionCompteDit`) :
//   · restreint, suspendu ou banni ⇒ AUCUN geste automatique sur ce compte
//     (offres, refus, baisses, favoris, republication, relances, agent) ;
//   · un CLIC que Vinted interdit (vendre, publier, modifier, republier, baisser,
//     offrir aux favoris) est refusé et DIT pourquoi ; répondre à un acheteur,
//     un bordereau d'une vente faite restent permis ;
//   · levée (ou débloqué) ⇒ tout repart SEUL, selon ses réglages d'avant : VRM
//     n'en a changé aucun (rien à rallumer — décision de Julien du 5 déc.).
//
// Le bloc entre les balises est RECOPIÉ tel quel dans
// vinted-sync-extension/background.js (`node scripts/audit-compte-restreint.cjs
// --recopie`), jamais réécrit à la main là-bas.
// ═══════════════════════════════════════════════════════════════════════════

// <compte-restreint-regle>
const CR_SORTES = ['restreint', 'suspendu'];
const CR_LEVEE_SANS_DATE_MS = 6 * 3600 * 1000;
const CR_VU_RAFRAICHI_MS = 3600 * 1000;
// Les sortes de geste (celles de `secuGeste`) qu'un compte restreint ne peut pas faire, même sur SON clic.
const CR_GESTES_INTERDITS = ['offre', 'favori', 'republication', 'mise_en_ligne', 'baisse', 'publication'];
const CR_MOIS = {
  jan: 1, janv: 1, janvier: 1, january: 1, enero: 1, gennaio: 1, januar: 1, jaenner: 1,
  fev: 2, fevr: 2, fevrier: 2, feb: 2, february: 2, febrero: 2, febbraio: 2, februar: 2,
  mar: 3, mars: 3, march: 3, marzo: 3, marz: 3, maerz: 3,
  avr: 4, avril: 4, apr: 4, april: 4, abril: 4, aprile: 4,
  mai: 5, may: 5, mayo: 5, mag: 5, maggio: 5,
  juin: 6, jun: 6, june: 6, junio: 6, giu: 6, giugno: 6, juni: 6,
  juil: 7, juillet: 7, jul: 7, july: 7, julio: 7, lug: 7, luglio: 7, juli: 7,
  aout: 8, aug: 8, august: 8, agosto: 8, ago: 8,
  sep: 9, sept: 9, septembre: 9, september: 9, septiembre: 9, set: 9, settembre: 9,
  oct: 10, octobre: 10, october: 10, octubre: 10, ott: 10, ottobre: 10, okt: 10, oktober: 10,
  nov: 11, novembre: 11, november: 11, noviembre: 11,
  dec: 12, decembre: 12, december: 12, dic: 12, diciembre: 12, dicembre: 12, dez: 12, dezember: 12,
};
// Le texte d'un bandeau, sans accents ni majuscules, espaces simples, apostrophes droites.
function crNorm(t) {
  return String(t == null ? '' : t).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[‘’ʼ`´]/g, "'")
    .replace(/[  \s]+/g, ' ').toLowerCase().trim();
}
// « compte restreint » dans les cinq langues de VRM (fr, en, es, it, de).
const CR_RE_RESTREINT = [
  /\bcompte (?:est |a ete )?restreint/, /\brestriction (?:de|sur) (?:ton|votre) compte/,
  /\baccount (?:is |has been )?restricted/, /\brestricted account/,
  /\bcuenta (?:esta |ha sido )?restringida/, /\bcuenta con restricciones/,
  /\baccount (?:e |e stato )?(?:limitato|sottoposto a restrizioni|soggetto a restrizioni)/, /\baccount con restrizioni/,
  /\bkonto (?:ist |wurde )?eingeschrankt/, /\beingeschranktes konto/,
];
// « compte suspendu / banni » dans les cinq langues.
const CR_RE_SUSPENDU = [
  /\bcompte (?:est |a ete )?(?:suspendu|banni|ferme definitivement)/,
  /\baccount (?:is |has been )?(?:suspended|banned|permanently closed)/,
  /\bcuenta (?:esta |ha sido )?(?:suspendida|bloqueada|cerrada definitivamente)/,
  /\baccount (?:e |e stato )?(?:sospeso|bloccato|chiuso definitivamente)/,
  /\bkonto (?:ist |wurde )?(?:gesperrt|suspendiert|dauerhaft geschlossen)/,
];
const CR_JUSQUA = "(?:jusqu'?au|jusqu au|jusqu'?a|until|till|hasta el|hasta|fino al|fino a|bis zum|bis)";
function crJour(a, m, j) {
  const y = Number(a), mo = Number(m), d = Number(j);
  if (!(y >= 2020 && y <= 2100 && mo >= 1 && mo <= 12 && d >= 1 && d <= 31)) return null;
  const t = new Date(Date.UTC(y, mo - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
// La date de fin écrite APRÈS « jusqu'au / until / hasta / fino al / bis » — jour d'abord (Vinted est européen).
function crDate(texte) {
  const t = crNorm(texte);
  const n = new RegExp('\\b' + CR_JUSQUA + '\\s+(?:le |the |el |il |den )?(\\d{1,2})[\\s./-]+(\\d{1,2})[\\s./-]+(\\d{4})').exec(t);
  if (n) return crJour(n[3], n[2], n[1]);
  const w = new RegExp('\\b' + CR_JUSQUA + '\\s+(?:le |the |el |il |den )?(\\d{1,2})(?:er|st|nd|rd|th|o)?\\.?\\s+(?:de )?([a-z]{3,10})\\.?\\s+(?:de )?(\\d{4})').exec(t);
  if (w && CR_MOIS[w[2]]) return crJour(w[3], CR_MOIS[w[2]], w[1]);
  return null;
}
function crJourValide(j) { return typeof j === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(j) && crJour(j.slice(0, 4), j.slice(5, 7), j.slice(8, 10)) === j; }
// Ce que dit le texte d'UN bandeau : { sorte, jusqua } ou null (rien de reconnu ⇒ rien de conclu).
function crBandeau(texte) {
  const t = crNorm(texte);
  if (!t || t.length > 900) return null;
  const r = CR_RE_RESTREINT.some((re) => re.test(t));
  const s = !r && CR_RE_SUSPENDU.some((re) => re.test(t));
  if (!r && !s) return null;
  const jusqua = crDate(t);
  // Une « suspension » datée est temporaire : c'est une restriction.
  if (r || jusqua) return { sorte: 'restreint', jusqua };
  return { sorte: 'suspendu', jusqua: null };
}
// La fin d'une date « AAAA-MM-JJ » : minuit du lendemain, heure de l'ordinateur.
function crFinMs(jusqua) {
  if (!crJourValide(jusqua)) return null;
  return new Date(Number(jusqua.slice(0, 4)), Number(jusqua.slice(5, 7)) - 1, Number(jusqua.slice(8, 10)) + 1).getTime();
}
function crTs(v) { const t = Date.parse(String(v || '')); return Number.isFinite(t) ? t : null; }
// L'état EN COURS d'un compte (sa ligne de `panel_comptes_etat.comptes`) : { sorte: 'banni' | 'restreint' | 'suspendu',
// jusqua, depuis } ou null. Banni (profil lu) passe avant tout. Une restriction sans `fin` est en cours, même après
// sa date : seule une lecture fraîche la lève (`crFusion`).
function crEtat(ligne) {
  if (!ligne || typeof ligne !== 'object') return null;
  if (ligne.etat === 'banni') return { sorte: 'banni', jusqua: null, depuis: typeof ligne.depuis === 'string' ? ligne.depuis : null };
  const r = ligne.restriction;
  if (!r || typeof r !== 'object' || !CR_SORTES.includes(r.sorte) || r.fin) return null;
  return { sorte: r.sorte, jusqua: crJourValide(r.jusqua) ? r.jusqua : null, depuis: typeof r.depuis === 'string' ? r.depuis : null };
}
// Ce geste est-il refusé ? `mode` : 'clic' (SON toucher) ou autre (automatique, série, programmé, suite).
function crRefuse(etat, mode, sorte) {
  if (!etat || !etat.sorte) return false;
  if (mode !== 'clic') return true;
  return CR_GESTES_INTERDITS.includes(String(sorte || ''));
}
// La levée est-elle prouvée ? `vu` : la page de SON profil rendue SANS bandeau, à `maintenant`.
function crLeveePermise(r, vu, maintenant) {
  if (!r || typeof r !== 'object' || r.fin || !CR_SORTES.includes(r.sorte)) return false;
  if (!vu || vu.bandeau || vu.page !== 'profil') return false;
  const fin = crFinMs(r.jusqua);
  if (fin != null) return maintenant >= fin;
  const dernier = crTs(r.vu) != null ? crTs(r.vu) : crTs(r.depuis);
  return dernier != null && maintenant - dernier >= CR_LEVEE_SANS_DATE_MS;
}
// La restriction rangée après une lecture de page. `vu` : { bandeau: {sorte, jusqua} | null, page: 'profil' | 'autre' }.
// Rend { r, quoi } — quoi : 'nouvelle' · 'levee' · 'vue' (rafraîchie) — ou null (rien à écrire).
function crFusion(avant, vu, maintenant) {
  const a = avant && typeof avant === 'object' && CR_SORTES.includes(avant.sorte) ? avant : null;
  const iso = new Date(maintenant).toISOString();
  const b = vu && vu.bandeau && CR_SORTES.includes(vu.bandeau.sorte) ? vu.bandeau : null;
  if (b) {
    const jusqua = crJourValide(b.jusqua) ? b.jusqua : null;
    if (a && !a.fin && a.sorte === b.sorte && (a.jusqua || null) === jusqua) {
      const v = crTs(a.vu);
      if (v != null && maintenant - v < CR_VU_RAFRAICHI_MS) return null;
      return { r: Object.assign({}, a, { vu: iso }), quoi: 'vue' };
    }
    return { r: { sorte: b.sorte, jusqua, depuis: iso, vu: iso, preuve: 'bandeau de la page Vinted' }, quoi: 'nouvelle' };
  }
  if (a && crLeveePermise(a, vu, maintenant)) return { r: Object.assign({}, a, { fin: iso }), quoi: 'levee' };
  return null;
}
// </compte-restreint-regle>

export { CR_SORTES, CR_GESTES_INTERDITS, CR_LEVEE_SANS_DATE_MS, crNorm, crDate, crBandeau, crFinMs, crEtat, crRefuse, crLeveePermise, crFusion, crJourValide };

// ── L'APP : les gestes de `peutAgir` (src/agir/peutAgir.js) qu'un compte restreint / banni ne peut pas faire ──
// Restreint : « ni ajouter, ni modifier, ni vendre » (le bandeau de Vinted) ⇒ répondre, un bordereau d'une vente
// déjà faite, le mode vacances et les réglages restent ; tout le reste est éteint, avec la raison.
// Banni / suspendu : seuls les réglages restent (rien ne part sur un compte fermé).
const GESTES_APP_PERMIS = { restreint: ['repondre', 'bordereau', 'vacances', 'automatisations'], suspendu: ['automatisations'], banni: ['automatisations'] };
export function crGesteAppInterdit(sorte, geste) {
  const p = GESTES_APP_PERMIS[sorte];
  return !!p && !p.includes(String(geste || ''));
}
// Les restrictions en cours, par uid, d'après `panel_comptes_etat.comptes` (pas su ⇒ objet vide : rien n'est refusé sur un doute).
export function restrictionsEnCours(etats) {
  const out = {};
  if (!etats || typeof etats !== 'object') return out;
  for (const uid of Object.keys(etats)) { const e = crEtat(etats[uid]); if (e) out[String(uid)] = e; }
  return out;
}
// Les cartes de la coque : une restriction EN COURS pas encore vue (OK la range), une LEVÉE de moins de 3 jours pas encore
// vue. `vues` : { [cle]: true } (mémoire de CE navigateur — une commodité, l'état reste sur la page Extension).
export const CR_LEVEE_DITE_MS = 3 * 864e5;
export function cartesRestriction({ etats, comptes, vues = {}, maintenant = Date.now() }) {
  const out = [];
  if (!etats || typeof etats !== 'object') return out;
  for (const a of Array.isArray(comptes) ? comptes : []) {
    const uid = String((a && a.vinted_user_id) || '');
    const l = uid && etats[uid];
    const r = l && l.restriction;
    if (!r || typeof r !== 'object' || !CR_SORTES.includes(r.sorte)) continue;
    if (l.etat === 'banni') continue;   // la carte « Vinted a bloqué » (src/CompteBloque.jsx) le dit déjà
    const cle = `${uid}:${r.depuis || ''}:${r.fin ? 'levee' : 'encours'}`;
    if (vues[cle]) continue;
    if (r.fin) { const f = crTs(r.fin); if (f == null || maintenant - f > CR_LEVEE_DITE_MS) continue; out.push({ uid, cle, phase: 'levee', sorte: r.sorte, jusqua: null }); continue; }
    out.push({ uid, cle, phase: 'encours', sorte: r.sorte, jusqua: crJourValide(r.jusqua) ? r.jusqua : null });
  }
  return out;
}

// ── LA NOTIFICATION (serveur : api/_lib/compte-bloque-notif.js, même route `comptebloque`) ──
// Une fois par épisode (`rs:{uid}:{depuis}`), une fois par levée (`rl:{uid}:{depuis}`, levée de moins de 3 jours).
export function aNotifierRestrictions({ etats, uids, cles = {}, maintenant = Date.now() }) {
  const out = [];
  if (!etats || typeof etats !== 'object') return out;
  const permis = uids instanceof Set ? uids : new Set(uids || []);
  for (const uid of Object.keys(etats)) {
    if (!permis.has(String(uid))) continue;
    const l = etats[uid];
    const r = l && l.restriction;
    if (!r || typeof r !== 'object' || !CR_SORTES.includes(r.sorte) || typeof r.depuis !== 'string' || !r.depuis) continue;
    if (l.etat === 'banni') continue;   // « Vinted a bloqué » part déjà (une fois par blocage)
    if (!r.fin) { const cle = `rs:${uid}:${r.depuis}`; if (!cles[cle]) out.push({ cle, sorte: r.sorte, uid: String(uid), jusqua: crJourValide(r.jusqua) ? r.jusqua : null }); continue; }
    const f = crTs(r.fin);
    if (f == null || maintenant - f > CR_LEVEE_DITE_MS) continue;
    const cle = `rl:${uid}:${r.depuis}`;
    if (!cles[cle]) out.push({ cle, sorte: 'leve', uid: String(uid) });
  }
  return out;
}
const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export function jourCourtFr(jusqua) {
  if (!crJourValide(jusqua)) return '';
  const d = Number(jusqua.slice(8, 10)), m = Number(jusqua.slice(5, 7));
  return `${d === 1 ? '1er' : d} ${MOIS_COURTS[m - 1]}`;
}
// Le texte (français, comme les autres notifications du serveur) — UN titre par compte.
export function texteNotifRestriction(e, nom) {
  const n = nom || `n° ${e.uid}`;
  // Titre ≤ 40 caractères (api/_lib/notif-redaction.js) : la date part dans le corps.
  if (e.sorte === 'restreint') return { title: `⚠ Compte ${n} restreint`, body: e.jusqua ? `Jusqu’au ${jourCourtFr(e.jusqua)} : plus rien d’automatique dessus.` : 'Plus rien d’automatique dessus jusqu’à la levée.' };
  if (e.sorte === 'suspendu') return { title: `⛔ Compte ${n} suspendu`, body: 'VRM ne fait plus rien d’automatique dessus.' };
  return { title: `✅ ${n} : restriction levée`, body: 'L’automatique reprend selon tes réglages.' };
}
