// ════════════════════════════════════════════════════════════════════════════
//  COTISATIONS PRÉLEVÉES PAR LES PLATEFORMES (Vinted, eBay) — LA RÈGLE UNIQUE (22 déc. 2026, refaite le 31 déc.)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « sur eBay, on va avoir les prélèvements à la source à partir de janvier, pour l'URSSAF. Pour les comptes
// pro, pas pour les particuliers. Pro + particulier : tu as payé ça comme cotisation, mais attention, il reste ça à
// déclarer. Puis des statistiques. »
// Les faits, sourcés : docs/passation/2026-12-22-urssaf-precompte.md §1. Ce module n'est bâti QUE sur ce qui y est
// « confirmé » :
//   · eBay prélève pour les micro-entrepreneurs désignés par l'URSSAF, à compter du 1er janvier 2027 ;
//   · le CA ainsi déclaré par eBay ne se redéclare pas ; tout le reste (autres sites, hors plateforme) se déclare
//     toujours soi-même ;
//   · le vendeur voit le prélèvement dans SON espace autoentrepreneur.urssaf.fr.
// PAS CONFIRMÉ, donc RIEN ici : Leboncoin, Vestiaire ; le nom du champ de l'API Finances d'eBay.
// Vinted Pro : CONFIRMÉ par ses Conditions Pro et son aide (docs/passation/2026-12-31-cotisations-2027.md).
//
// Module PUR, sans import : l'app (src/UrssafPrecompte.jsx, src/ecrans/Compta.jsx), le serveur
// (api/_lib/rappel-urssaf.js l'importe TEL QUEL, comme src/previsionUrssaf.js) et
// scripts/audit-urssaf-precompte.cjs l'exécutent. Montants internes en CENTIMES entiers.
//
// LES RÈGLES (§5 « Les chiffres ») :
//   1. LU et ESTIMÉ ne se mélangent jamais. LU (`dejaPayeC`) : recopié par LUI de son espace URSSAF (`vrm_urssaf_precompte`), ou lu
//      par VRM sur la vente elle-même (src/retenueLue.js, `ret` de la ligne publiée). ESTIMÉ (`estimeC`, 31 déc.) : le CA des ventes
//      prélevées dont le montant n'est pas lu × le taux du mois (lu, sinon SON réglage, sinon le taux de ses réglages) — toujours dit
//      « estimé », jamais additionné au lu. Aucun taux ⇒ null.
//   2. Compte PARTICULIER (lu) ⇒ rien ne change : ses ventes restent à déclarer.
//   3. Rien n'est compté deux fois : reste + couvert + à vérifier = total, au centime (audit).
//   4. (31 déc. au soir, décision de Julien : « c'est automatique par Vinted donc rien à déclarer pour les comptes pro ») LE TYPE DU COMPTE
//      décide : un compte Vinted PRO (lu) est couvert dès le 1er janvier 2027, sans question ; tout autre compte se déclare. eBay se déclare,
//      sauf prélèvement lu, recopié ou dit par lui. Exception, la seule alerte : une vente Pro LUE sans aucune retenue (`nul`) et rien de lu
//      sur ce compte ⇒ ses ventes sont à déclarer. SA réponse (« aucun taux », « pas concerné ») passe devant le type.
//      LA SOURCE DE VÉRITÉ, avant tout le reste, est la page « Cotisations sociales (Urssaf) » de son porte-monnaie Vinted (`cotMois` :
//      { uid: { ym: { t, ca, c } | { sans } } }) : un taux ⇒ couvert, au montant lu, le reste du mois à CE taux ; « Aucun taux de
//      prélèvement » ⇒ il déclare ce mois lui-même.
//      « Pas su » n'est pas « Pro » : type pas lu, compte devenu Pro ce mois-ci, détail par compte absent ⇒ « à vérifier » (ni couvert, ni
//      dans le reste) et le reste devient « au moins ».
//   5. L'assiette d'eBay (HT, frais eBay compris, datée par eBay) n'est pas le CA de VRM : les deux se montrent côte à
//      côte, jamais soustraits l'un de l'autre.
//   6. (31 déc., Julien : « je pense que Vinted prend par virement reçu ») Une retenue GLOBALE, qui ne nomme aucune vente (`retVir` de la
//      ligne publiée : { uid: { ym: centimes } }), se range au mois où elle est PRISE et reste un total : jamais répartie entre les ventes,
//      ni dite les couvrir (SA réponse le dit). Les retenues déjà lues vente par vente ce mois-là ou le mois d'avant n'y sont pas
//      recomptées, et rien n'est plus estimé jusqu'à ce mois.
// ════════════════════════════════════════════════════════════════════════════

export const CLE_RELEVE_PRECOMPTE = 'vrm_urssaf_precompte';

// Les plateformes au précompte CONFIRMÉ, et le premier mois où il s'applique.
// (22 déc., reprise) Vinted Pro : CONFIRMÉ par ses Conditions Pro (art. L. 613-6-1 du code de la sécurité sociale, version du
// 1er janvier 2027) et par l'URSSAF (« toutes les plateformes au 1er janvier 2027 »). Leboncoin, Vestiaire : pas confirmé.
export const DEBUT_PRECOMPTE = Object.freeze({ eBay: '2027-01', Vinted: '2027-01' });
// Où la ligne publiée range le CA du mois PAR COMPTE, plateforme par plateforme.
const DETAIL = Object.freeze({ eBay: 'ebay', Vinted: 'vinted' });
export const PLATEFORMES_PRECOMPTE = Object.freeze(Object.keys(DEBUT_PRECOMPTE));
// (24 déc.) Le précompte a-t-il COMMENCÉ ? Le mois de `maintenant` À PARIS atteint le premier mois de DEBUT_PRECOMPTE (la
// même source que la carte et le reste à déclarer) : avant, l'écran dit « Dès janvier… », jamais le présent. Une date
// illisible ⇒ false (on ne promet pas au présent ce qu'on ne sait pas dater).
export const PREMIER_MOIS_PRECOMPTE = Object.values(DEBUT_PRECOMPTE).sort()[0];
export function moisAParis(maintenant = Date.now()) {
  const d = new Date(maintenant);
  if (!Number.isFinite(d.getTime())) return '';
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit' }).formatToParts(d);
    const y = (parts.find((x) => x.type === 'year') || {}).value, m = (parts.find((x) => x.type === 'month') || {}).value;
    return y && m ? `${y}-${m}` : '';
  } catch (_) { return ''; }
}
export function precompteCommence(maintenant = Date.now()) {
  const ym = moisAParis(maintenant);
  return YM.test(ym) && ym >= PREMIER_MOIS_PRECOMPTE;
}

const YM = /^\d{4}-(0[1-9]|1[0-2])$/;
// ── (31 déc.) SA RÉPONSE, PAR COMPTE ET PAR MOIS (`vrm_urssaf_retenues`, écrit sur SON toucher) ─────────────────────────
// { 'Vinted:<compte>': { 'AAAA-MM': { e, taux, at } } }. Les états de Vinted, distincts :
//   'oui'  la plateforme prélève (`taux` en %, 0 possible : rien n'est retenu mais le CA est transmis ⇒ pas à redéclarer ; null = pas su) ;
//   'sans' aucun taux ce mois-là : rien n'est retenu, il déclare lui-même ;
//   'non'  l'URSSAF confirme que le prélèvement ne le concerne pas (société…) : il déclare lui-même.
// 'oui' et 'non' valent jusqu'à la réponse suivante (`reporte`) ; 'sans' ne vaut que SON mois (le taux est envoyé chaque mois).
export const CLE_RETENUES = 'vrm_urssaf_retenues';
export const ETATS_RETENUE = Object.freeze(['oui', 'sans', 'non']);
const tauxSaisi = (t) => (t == null || t === '' ? null : Number.isFinite(Number(t)) && Number(t) >= 0 && Number(t) <= 35 ? Number(t) : undefined);
export function etatRetenue(reglage, plateforme, ref, ym) {
  const o = ref == null ? null : objet(objet(reglage) && reglage[`${plateforme}:${ref}`]);
  if (!o || !YM.test(String(ym || '')) || !DEBUT_PRECOMPTE[plateforme] || ym < DEBUT_PRECOMPTE[plateforme]) return null;
  for (const m of Object.keys(o).filter((k) => YM.test(k) && k <= ym).sort().reverse()) {
    const x = objet(o[m]), t = x ? tauxSaisi(x.taux) : undefined;
    if (!x || !ETATS_RETENUE.includes(x.e) || t === undefined) continue;
    if (m !== ym && x.e === 'sans') return null;
    return { e: x.e, taux: x.e === 'oui' ? t : null, depuis: m, reporte: m !== ym };
  }
  return null;
}
// Pose UNE réponse ; rend le nouvel objet, ou null si elle est refusée (rien n'est écrit).
export function poserRetenue(brut, { plateforme, ref, ym, e, taux = null } = {}, at = Date.now()) {
  const t = tauxSaisi(taux);
  if (!DEBUT_PRECOMPTE[plateforme] || ref == null || ref === '' || !YM.test(String(ym || '')) || ym < DEBUT_PRECOMPTE[plateforme] || !ETATS_RETENUE.includes(e) || t === undefined) return null;
  const o = { ...(objet(brut) || {}) }, k = `${plateforme}:${ref}`;
  o[k] = { ...(objet(o[k]) || {}), [ym]: { e, taux: e === 'oui' ? t : null, at } };
  return o;
}
// UNE VENTE versée : le prix, la cotisation (lue ou estimée), le taux, ce qui arrive. `lu` : { c, taux } (src/retenueLue.js) ou null.
// `etat` : `etatRetenue(...)` de SON compte au mois du versement. null ⇒ rien à dire (avant 2027, pas prélevée, pas su).
export function retenueDeVente({ prixC, ym, plateforme, lu = null, etat = null, tauxDefaut = null } = {}) {
  if (!estCentimes(prixC) || !YM.test(String(ym || '')) || !DEBUT_PRECOMPTE[plateforme] || ym < DEBUT_PRECOMPTE[plateforme]) return null;
  if (lu && estCentimes(lu.c) && lu.c <= prixC) return { prixC, cotC: lu.c, taux: lu.taux != null ? lu.taux : prixC > 0 ? Math.round((lu.c / prixC) * 100000) / 1000 : null, netC: prixC - lu.c, source: 'lu' };
  if (!etat || etat.e !== 'oui') return null;
  const t = etat.taux != null ? etat.taux : tauxSaisi(tauxDefaut);
  if (t == null) return { prixC, cotC: null, taux: null, netC: null, source: 'estime' };
  const cotC = partDe(prixC, t);
  return { prixC, cotC, taux: t, netC: prixC - cotC, source: 'estime' };
}

const estCentimes = (c) => Number.isSafeInteger(c) && c >= 0;
const centimes = (eur) => {
  const n = Number(eur);
  return eur == null || eur === '' || !Number.isFinite(n) ? null : Math.round(n * 100);
};
const partDe = (caC, taux) => Math.round(Number(((caC * Number(taux)) / 100).toFixed(6)));   // le même arrondi que `aPayerUrssaf`
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

// ── Le type LU de chaque compte eBay : { ref: 'pro' | 'particulier' | null } ──────────────────────────────────
// `reg` : le registre `ebay_comptes` ({ comptes: [...] }), ou la liste des comptes de l'app (avec `ref`).
// undefined ⇒ undefined (en lecture) ; illisible ⇒ null (pas su) — jamais « particulier » par défaut.
export function typesEbayDuRegistre(reg) {
  if (reg === undefined) return undefined;
  const liste = Array.isArray(reg) ? reg : (objet(reg) && Array.isArray(reg.comptes) ? reg.comptes : null);
  if (!liste) return null;
  const out = {};
  for (const c of liste) {
    if (!objet(c)) continue;
    const ref = c.ref ? String(c.ref) : (c.principal === true ? 'principal' : (c.cle ? String(c.cle) : ''));
    if (!ref) continue;
    out[ref] = c.type === 'pro' || c.type === 'particulier' ? c.type : null;
  }
  return out;
}

// ── Le relevé recopié de SON espace URSSAF ─────────────────────────────────────────────────────────────────────
// Forme rangée : { 'AAAA-MM': { eBay: { ca: 1234.5 | null, cot: 152.3, at } } } (euros, comme le reste de `main`).
// Lu : { ym: { eBay: { caC, cotC, at } } } ; une entrée illisible est écartée (jamais lue 0).
export function lireReleve(brut) {
  const o = objet(brut);
  const out = {};
  if (!o) return out;
  for (const [ym, parP] of Object.entries(o)) {
    if (!YM.test(ym) || !objet(parP)) continue;
    for (const [p, e] of Object.entries(parP)) {
      if (!DEBUT_PRECOMPTE[p] || ym < DEBUT_PRECOMPTE[p] || !objet(e)) continue;
      const cotC = centimes(e.cot);
      const caC = e.ca == null ? null : centimes(e.ca);
      if (!estCentimes(cotC) || (caC !== null && !estCentimes(caC))) continue;
      if (caC !== null && cotC > caC) continue;                  // des cotisations plus grandes que le CA : une faute de frappe
      (out[ym] || (out[ym] = {}))[p] = { caC, cotC, at: Number(e.at) || null };
    }
  }
  return out;
}

// Pose (ou remplace) UNE entrée ; rend le NOUVEL objet rangé, ou null si l'entrée est refusée (rien n'est écrit).
// `ca` facultatif (euros, nombre déjà lu), `cotisations` obligatoire.
export function poserReleve(brut, ym, plateforme, { ca = null, cotisations } = {}, at = Date.now()) {
  if (!YM.test(String(ym || '')) || !DEBUT_PRECOMPTE[plateforme] || ym < DEBUT_PRECOMPTE[plateforme]) return null;
  const cotC = centimes(cotisations), caC = ca == null ? null : centimes(ca);
  if (!estCentimes(cotC) || (caC !== null && !estCentimes(caC)) || (caC !== null && cotC > caC)) return null;
  const o = { ...(objet(brut) || {}) };
  o[ym] = { ...(objet(o[ym]) || {}), [plateforme]: { ca: caC === null ? null : caC / 100, cot: cotC / 100, at } };
  return o;
}
export function retirerReleve(brut, ym, plateforme) {
  const o = { ...(objet(brut) || {}) };
  if (!objet(o[ym]) || !o[ym][plateforme]) return o;
  const m = { ...o[ym] }; delete m[plateforme];
  if (Object.keys(m).length) o[ym] = m; else delete o[ym];
  return o;
}

// Le type VU de chaque compte Vinted, gardé d'une publication à l'autre : particulier puis Pro ⇒ la date où le passage est VU (`proDepuis`) ;
// Pro dès la première lecture ⇒ aucune date. Types pas lus ⇒ ce qu'on savait reste.
export function suivrePassagePro(avant, types, maintenant = Date.now()) {
  const T = objet(types), vus = { ...(objet(avant && avant.typesVus) || {}) }, depuis = { ...(objet(avant && avant.proDepuis) || {}) };
  for (const [uid, t] of Object.entries(T || {})) {
    if (t !== 'pro' && t !== 'particulier') continue;
    if (t === 'pro' && vus[uid] === 'particulier') depuis[uid] = `${moisAParis(maintenant)}-${new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', day: '2-digit' }).format(new Date(maintenant))}`;
    if (t === 'particulier') delete depuis[uid];
    vus[uid] = t;
  }
  return { ...(Object.keys(vus).length ? { typesVus: vus } : {}), ...(Object.keys(depuis).length ? { proDepuis: depuis } : {}) };
}

// ── LE PARTAGE D'UN MOIS ─────────────────────────────────────────────────────────────────────────────────────
// `entree` : un mois de la ligne publiée `vinted_urssaf_mois` ({ ym, ca, par: { eBay: { ca }, Vinted: { ca } },
// ebay: { ref: { ca } }, vinted: { uid: { ca } } }).
// `types` : les types LUS des comptes eBay (typesEbayDuRegistre) ; `typesVinted` : ceux des comptes Vinted
// (src/comptePro.js `typesVintedDesProfils`). undefined en lecture, null pas su. `releve` : lireReleve(...).
// Rend { concerne:false } (rien ne change) ou le partage, en centimes ; `parPlateforme` le détaille.
// Les retenues LUES d'un compte ce mois-là (`ret` : { n, ca, c } — nombre, CA de ces ventes en euros, centimes retenus). Incohérent ⇒ rien.
const retDe = (v, caC) => { const x = objet(v && v.ret), a = x ? centimes(x.ca) : null; return x && Number(x.n) > 0 && estCentimes(a) && estCentimes(x.c) && a <= caC + Number(x.n) && x.c <= a ? { n: Number(x.n), caC: Math.min(a, caC), c: x.c } : null; };
// Les retenues globales par compte et par mois : ce qui DÉPASSE les retenues lues vente par vente du mois et du mois d'avant, chacune
// ne servant qu'une fois. { uid: { par: { ym: centimes }, dernier } }.
function virementsDe(ligne) {
  const V = objet(ligne && ligne.retVir), out = {};
  if (!V) return out;
  const parVente = (uid) => Object.fromEntries((Array.isArray(ligne.mois) ? ligne.mois : []).map((m) => { const x = objet(m && m.vinted) && objet(m.vinted[uid]), r = x ? retDe(x, centimes(x.ca) || 0) : null; return [m && m.ym, r ? r.c : 0]; }));
  for (const [uid, o] of Object.entries(V)) {
    const yms = Object.keys(objet(o) || {}).filter((ym) => YM.test(ym) && ym >= DEBUT_PRECOMPTE.Vinted && estCentimes(o[ym]) && o[ym] > 0).sort();
    if (!yms.length) continue;
    const libre = parVente(uid), par = {};
    for (const ym of yms) {
      let c = o[ym]; const [y, m] = ym.split('-').map(Number), avant = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
      for (const k of [avant, ym]) { const pris = Math.min(c, libre[k] || 0); if (pris) { libre[k] -= pris; c -= pris; } }
      par[ym] = c;
    }
    out[uid] = { par, yms, dernier: yms[yms.length - 1] };
  }
  return out;
}
// Les ventes payées dès 2027 que le porte-monnaie crédite de leur prix ENTIER (`nul` : { n, ca }) : rien n'y a été retenu, c'est lu.
const nulDe = (v, caC) => { const x = objet(v && v.nul), a = x ? centimes(x.ca) : null; return x && Number(x.n) > 0 && estCentimes(a) && a > 0 ? Math.min(a, caC) : 0; };
function partagePlateforme(e, ym, p, typesP, releve, reglage, tauxDefaut) {
  if (ym < DEBUT_PRECOMPTE[p]) return null;
  const rel = releve && releve[ym] && releve[ym][p] ? releve[ym][p] : null;
  const caP = centimes(e.par && e.par[p] ? e.par[p].ca : 0) || 0;
  // Le CA du mois, par compte. Détail absent ou qui ne fait pas le total de la plateforme ⇒ un seul paquet, compte pas su.
  let paquets = [];
  const det = objet(e[DETAIL[p]]);
  if (det) {
    for (const [ref, v] of Object.entries(det)) { const c = centimes(v && v.ca); if (estCentimes(c) && c > 0) paquets.push({ ref, caC: c, n: Number(v.n) || 0, ret: retDe(v, c), nulC: nulDe(v, c) }); }
    if (Math.abs(paquets.reduce((t, q) => t + q.caC, 0) - caP) > paquets.length) paquets = caP > 0 ? [{ ref: null, caC: caP }] : [];
  } else if (caP > 0) paquets = [{ ref: null, caC: caP }];
  // Un compte dont une retenue GLOBALE est lue : son mois la montre, même sans vente payée ce mois-là.
  const vir = p === 'Vinted' ? objet(e.vir) || {} : {};
  for (const ref of Object.keys(vir)) if (vir[ref].c > 0 && !paquets.some((q) => q.ref === ref)) paquets.push({ ref, caC: 0, ret: null });
  const comptes = paquets.map((q) => {
    const v = q.ref != null && vir[q.ref] ? vir[q.ref] : null;
    const type = q.ref == null ? null : (typesP === undefined ? undefined : (typesP === null ? null : (typesP[q.ref] === undefined ? null : typesP[q.ref])));
    let et = q.ref == null ? null : etatRetenue(reglage, p, q.ref, ym);
    if (v && v.c > 0 && et && et.e === 'non' && et.reporte) et = null;   // « non » d'un mois d'avant, et une retenue lue depuis : le type décide de nouveau
    // Lue sans retenue, et rien de lu sur ce compte (ni son « oui » de ce mois) : Vinted n'a rien prélevé. Devenu Pro (date VUE) après ce mois ⇒ pas couvert.
    const B = p === 'Vinted' && q.ref != null && objet(e.cotMois) ? objet(e.cotMois[q.ref]) : null, bloc = B && B.t != null ? B : null, sansTaux = !!(B && B.sans === true && !q.ret);
    const rienPris = !B && p === 'Vinted' && q.nulC > 0 && !q.ret && !v && !rel && type !== 'particulier' && !(et && et.e === 'oui' && !et.reporte);
    const depuis = p === 'Vinted' && q.ref != null && objet(e.proDepuis) ? String(e.proDepuis[q.ref] || '').slice(0, 7) : '', passage = YM.test(depuis) && depuis >= ym ? depuis : '';
    // Ce qui est LU sur ses ventes l'emporte, puis SA réponse pour ce compte et ce mois, puis le relevé recopié (compte pro). Rien ⇒ à vérifier.
    const statut = bloc || q.ret ? 'couvert' : sansTaux ? 'aDeclarer' : type === 'particulier' && !(v && v.c > 0) ? 'particulier' : rienPris ? 'aDeclarer' : et ? (et.e === 'oui' ? 'couvert' : 'aDeclarer') : p === 'Vinted' ? (type === 'pro' ? (passage === '' ? 'couvert' : passage === ym ? 'aVerifier' : 'aDeclarer') : 'aVerifier') : type === 'pro' ? (rel ? 'couvert' : 'aDeclarer') : type === undefined || rel ? 'aVerifier' : 'aDeclarer';
    // LU (`luC`) et ESTIMÉ (`estimeC`, sur le CA dont la retenue n'est pas lue) : jamais mélangés.
    // La page du mois et les ventes lues une par une disent le même argent : celle qui couvre le plus de CA parle, jamais les deux.
    const parBloc = bloc && bloc.ca >= (q.ret ? q.ret.caC : 0) ? bloc : null;
    const luC = parBloc ? parBloc.c : q.ret || (v && v.c > 0) ? (q.ret ? q.ret.c : 0) + (v ? v.c : 0) : null, nulC = parBloc ? 0 : q.ret || v ? Math.min(q.nulC || 0, q.caC - (q.ret ? q.ret.caC : 0)) : 0, resteCaC = parBloc ? Math.max(0, q.caC - parBloc.ca) : q.caC - (q.ret ? q.ret.caC : 0) - nulC;
    const taux = bloc ? bloc.t : q.ret && q.ret.caC > 0 ? (q.ret.c / q.ret.caC) * 100 : et && et.taux != null ? et.taux : e.tauxVu && q.ref != null && p === 'Vinted' && e.tauxVu[q.ref] != null ? e.tauxVu[q.ref] : tauxSaisi(typeof tauxDefaut === 'function' ? tauxDefaut(ym) : tauxDefaut);
    const estimeC = statut !== 'couvert' || rel || (v && !parBloc) || resteCaC <= 0 ? 0 : taux == null ? null : partDe(resteCaC, taux);
    return { plateforme: p, ref: q.ref, type, caC: q.caC, n: q.n || 0, statut, ...(rienPris ? { rienPris: true } : {}), ...(sansTaux ? { sansTaux: true } : {}), ...(bloc ? { tauxLu: bloc.t } : {}), ...(passage === ym ? { passage } : {}), ...(statut === 'couvert' && nulC > 0 && !v ? { nulC } : {}), ...(et ? { etat: et } : {}), ...(v && !parBloc ? { virement: { c: v.c, le: v.le } } : {}), ...(statut === 'couvert' ? { luC, estimeC, taux: taux == null ? null : taux } : luC != null ? { luC } : {}) };
  });
  // Particulier seul (lu), et aucun prélèvement recopié : RIEN ne change sur cette plateforme.
  if (!rel && !comptes.some((c) => c.statut !== 'particulier')) return null;
  let couvertC = 0, aVerifierC = 0;
  for (const c of comptes) { if (c.statut === 'couvert') couvertC += c.caC - (c.nulC || 0); else if (c.statut === 'aVerifier') aVerifierC += c.caC; }
  // Le total recopié de SON espace URSSAF couvre toute la plateforme ; sans lui, la somme des retenues lues vente par vente.
  const lus = comptes.filter((c) => c.luC != null), couverts = comptes.filter((c) => c.statut === 'couvert');
  return { couvertC, aVerifierC, estimeC: couverts.some((c) => c.estimeC == null) ? null : couverts.reduce((t, c) => t + c.estimeC, 0), dejaPayeC: rel ? rel.cotC : lus.length ? lus.reduce((t, c) => t + c.luC, 0) : null, caDeclareC: rel ? rel.caC : null, comptes, enLecture: comptes.some((c) => c.type === undefined && c.statut === 'aVerifier') };
}
export function partageMois({ entree, types, typesVinted, releve, reglage = null, taux = null } = {}) {
  const e = objet(entree);
  const ym = e && YM.test(String(e.ym || '')) ? e.ym : null;
  if (!ym || ym < DEBUT_PRECOMPTE.eBay) return { concerne: false, ym };
  const totalC = centimes(e.ca);
  if (!estCentimes(totalC)) return { concerne: false, ym };
  const typesDe = { eBay: types, Vinted: typesVinted };
  const parPlateforme = {};
  for (const p of PLATEFORMES_PRECOMPTE) { const r = partagePlateforme(e, ym, p, typesDe[p], releve, reglage, taux); if (r) parPlateforme[p] = r; }
  const pls = Object.values(parPlateforme);
  if (!pls.length) return { concerne: false, ym };
  const comptes = pls.flatMap((r) => r.comptes);
  const couvertC = pls.reduce((t, r) => t + r.couvertC, 0), aVerifierC = pls.reduce((t, r) => t + r.aVerifierC, 0);
  const payes = pls.filter((r) => r.dejaPayeC !== null), estimeC = pls.some((r) => r.estimeC === null) ? null : pls.reduce((t, r) => t + r.estimeC, 0);
  // Déjà payé : la somme de ce qui est RECOPIÉ (LU) ; rien recopié ⇒ null (« — ») ; une plateforme concernée sans relevé ⇒ partiel, dit.
  const dejaPayeC = payes.length ? payes.reduce((t, r) => t + r.dejaPayeC, 0) : null;
  const dejaPayePartiel = payes.length > 0 && pls.some((r) => r.dejaPayeC === null && r.couvertC + r.aVerifierC > 0);
  const eb = parPlateforme.eBay || null;
  const base = { concerne: true, ym, totalC, dejaPayeC, estimeC, dejaPayePartiel, caDeclareParEbayC: eb ? eb.caDeclareC : null, parPlateforme, comptes };
  if (couvertC + aVerifierC > totalC) return { ...base, etat: 'incoherent', couvertC: null, aVerifierC: null, resteC: null };
  return {
    ...base,
    etat: pls.some((r) => r.enLecture) ? 'encours' : aVerifierC > 0 ? 'partiel' : 'lu',
    couvertC, aVerifierC, resteC: totalC - couvertC - aVerifierC,   // reste + couvert + à vérifier = total (audit)
  };
}

// Les mois de la ligne publiée, chacun avec les retenues GLOBALES qui le touchent (`vir` : { uid: { c, le } } — `c` prises ce mois-là,
// `le` le mois de la prochaine) ; un mois sans vente mais avec une retenue existe aussi. Sans `retVir` : les mois tels quels.
export function moisDeLigne(ligne) {
  const L = ligne && Array.isArray(ligne.mois) ? ligne.mois.filter((m) => objet(m) && YM.test(String(m.ym || ''))) : [];
  const V = Object.entries(virementsDe(ligne)), D = objet(ligne && ligne.proDepuis), K = objet(ligne && ligne.cotMois);
  // Le bloc du mois, et le dernier taux LU avant lui (la seule base d'une estimation meilleure que le taux des réglages).
  const avecDate = (m) => { if (m.ym < DEBUT_PRECOMPTE.Vinted || (!D && !K)) return m;
    const cm = {}, tv = {}; for (const [uid, o] of Object.entries(K || {})) { if (o && o[m.ym]) cm[uid] = o[m.ym]; const k = Object.keys(o || {}).filter((x) => x <= m.ym && o[x].t != null).sort().pop(); if (k) tv[uid] = o[k].t; }
    return { ...m, ...(D ? { proDepuis: D } : {}), ...(K ? { cotMois: cm, tauxVu: tv } : {}) }; };
  if (!V.length) return D || K ? L.map(avecDate) : L;
  const la = new Set(L.map((m) => m.ym)), plus = [...new Set(V.flatMap(([, x]) => x.yms))].filter((ym) => !la.has(ym)).map((ym) => ({ ym, n: 0, ca: 0, par: {} }));
  return [...L, ...plus].map(avecDate).map((m) => {
    if (m.ym < DEBUT_PRECOMPTE.Vinted) return m;
    const vir = Object.fromEntries(V.filter(([, x]) => m.ym <= x.dernier).map(([uid, x]) => [uid, { c: x.par[m.ym] || 0, le: x.yms.find((k) => k >= m.ym) }]));
    return Object.keys(vir).length ? { ...m, vir } : m;
  });
}
export const entreeDuMois = (ligne, ym) => moisDeLigne(ligne).find((m) => m.ym === ym) || null;

// « EN ATTENTE », APRÈS LES COTISATIONS (31 déc.) : Vinted écrit que ce montant « ne tient pas compte des cotisations qui seront prélevées ».
// `parCompte` : [{ uid, attente (euros) }] ; le taux : le DERNIER lu sur la page du compte (`cotMois`). Un compte Pro sans taux lu ⇒ null
// (pas su) ; aucun compte Pro ⇒ null (rien à dire). Rend { c } en centimes, toujours une estimation (« ≈ »).
export function apresCotisations(parCompte, ligne, maintenant = Date.now()) {
  const K = objet(ligne && ligne.cotMois) || {}, T = objet(ligne && ligne.typesVus) || {}; let c = 0, touche = false;
  for (const x of (Array.isArray(parCompte) ? parCompte : [])) {
    const a = centimes(x && x.attente); if (!estCentimes(a) || !a) continue;
    const o = objet(K[x.uid]) || {}, der = Object.keys(o).filter((ym) => YM.test(ym) && ym >= DEBUT_PRECOMPTE.Vinted).sort().pop(), t = der ? o[der].t : null;
    // Le dernier bloc a plus d'un mois : ce taux n'est plus celui du mois.
    const frais = der && der >= moisAParis(maintenant - 5 * 86400000);
    if (t != null && frais) { c += a - partDe(a, t); touche = touche || t > 0; } else if (der && frais) c += a; else if (T[x.uid] === 'pro' && moisAParis(maintenant + 5 * 86400000) >= DEBUT_PRECOMPTE.Vinted) return null; else c += a;
  }
  return touche ? { c } : null;
}

// ── UNE ÉCHÉANCE (ses mois) ───────────────────────────────────────────────────────────────────────────────────
export function resteDePeriode({ yms, ligne, types, typesVinted, releve, reglage = null, taux = null } = {}) {
  const voulus = new Set(Array.isArray(yms) ? yms : []);
  const parts = moisDeLigne(ligne).filter((m) => voulus.has(m.ym)).map((m) => partageMois({ entree: m, types, typesVinted, releve, reglage, taux })).filter((p) => p.concerne);
  if (!parts.length) return { concerne: false };
  if (parts.some((p) => p.etat === 'incoherent')) return { concerne: true, etat: 'incoherent', mois: parts.map((p) => p.ym) };
  const s = (k) => parts.reduce((t, p) => t + p[k], 0);
  const sansReleve = parts.filter((p) => p.dejaPayeC === null).map((p) => p.ym);
  const payes = parts.filter((p) => p.dejaPayeC !== null);
  return {
    concerne: true,
    etat: parts.some((p) => p.etat === 'encours') ? 'encours' : parts.some((p) => p.etat === 'partiel') ? 'partiel' : 'lu',
    mois: parts.map((p) => p.ym), totalC: s('totalC'), couvertC: s('couvertC'), aVerifierC: s('aVerifierC'), resteC: s('resteC'),
    dejaPayeC: payes.length ? payes.reduce((t, p) => t + p.dejaPayeC, 0) : null,
    estimeC: parts.some((p) => p.estimeC === null) ? null : s('estimeC'),
    moisSansReleve: sansReleve,
  };
}

// La prévision d'une échéance (src/previsionUrssaf.js) passe cette fonction en option `precompte`.
export const precomptePour = ({ ligne, types, typesVinted, releve, reglage = null, taux = null }) => (yms) => resteDePeriode({ yms, ligne, types, typesVinted, releve, reglage, taux });

// (31 déc.) UNE ÉCHÉANCE À PAYER, SANS CE QUE LES PLATEFORMES ONT DÉJÀ PRÉLEVÉ. `montant` : `montantPeriodeUrssaf(...)` ({ ca, apayer,
// partiel }) ; `precompte` : `resteDePeriode` de ses mois ; `payer` : `aPayerUrssaf`. La même règle que `previsionUrssaf` et `rappelUrssaf`.
// Rien de prélevé ⇒ LE MÊME objet, intact. En lecture ou incohérent ⇒ « — », jamais un total qui ferait payer deux fois.
export function montantHorsPrecompte({ montant, precompte, payer, taux } = {}) {
  if (!montant || montant.ca == null || !precompte || !precompte.concerne) return montant;
  if (precompte.etat === 'encours' || precompte.etat === 'incoherent') return { ...montant, ca: null, apayer: null, partiel: false, precompte };
  const ca = Math.max(0, Math.round(montant.ca * 100) - precompte.couvertC - precompte.aVerifierC) / 100;
  return { ...montant, ca, apayer: payer(ca, taux), partiel: montant.partiel || precompte.aVerifierC > 0, precompte };
}

// ── (31 déc.) LE BÉNÉFICE : LA COTISATION EST UNE CHARGE, COMPTÉE UNE FOIS ─────────────────────────────────────────────
// Le bénéfice retire déjà « taux × ventes » pour TOUTES ses ventes, prélevées ou non : la retenue ne s'ajoute pas, elle REMPLACE sa part.
// Rend le taux effectif (en %) des mois `yms` : (retenu lu + retenu estimé + le reste au taux de ses réglages) ÷ CA. null ⇒ rien n'est
// prélevé, ou un compte n'est pas encore lu : l'appelant garde son taux, comme avant 2027.
export function tauxEffectif({ yms, ligne, types, typesVinted, releve, reglage = null, taux } = {}) {
  const voulus = new Set(Array.isArray(yms) ? yms : []), tauxDe = (ym) => (typeof taux === 'function' ? taux(ym) : taux);
  let caC = 0, cotC = 0, touche = false;
  for (const m of moisDeLigne(ligne)) {
    if (!voulus.has(m.ym)) continue;
    const c = centimes(m.ca); if (!estCentimes(c)) return null;
    const p = partageMois({ entree: m, types, typesVinted, releve, reglage, taux });
    caC += c;
    // Une retenue GLOBALE peut concerner des ventes d'un autre mois : la charge suit les VENTES (leur taux), jamais la date du virement.
    let deja = p.concerne ? p.dejaPayeC : null, part = 0;
    if (p.concerne) for (const x of p.comptes) {
      if (!x.virement || (releve && releve[m.ym] && releve[m.ym][x.plateforme])) continue;
      if (x.luC != null) deja -= x.luC;
      if (x.statut === 'couvert') part += partDe(x.caC, x.taux != null ? x.taux : tauxDe(m.ym));
    }
    if (p.concerne && !p.comptes.some((x) => x.luC != null && !x.virement) && !p.comptes.some((x) => releve && releve[m.ym] && releve[m.ym][x.plateforme])) deja = null;
    if (!p.concerne || !(p.couvertC > 0)) { if (p.concerne && (p.etat === 'incoherent' || deja !== null)) return null; cotC += partDe(c, tauxDe(m.ym)); continue; }
    if (p.etat === 'incoherent' || p.etat === 'encours' || p.estimeC === null) return null;
    // Un relevé recopié vaut pour toute la plateforme : un compte encore « à vérifier » y serait compté deux fois.
    if (Object.entries(p.parPlateforme).some(([pl, x]) => x.aVerifierC > 0 && releve && releve[m.ym] && releve[m.ym][pl])) return null;
    touche = true;
    cotC += (deja || 0) + part + p.estimeC + partDe(c - p.couvertC, tauxDe(m.ym));
  }
  return touche && caC > 0 ? (cotC / caC) * 100 : null;
}

// ── Ce que la déclaration notée (« J'ai déclaré ce mois ») garde du précompte ─────────────────────────────────
export function precompteDeDeclaration(p) {
  if (!p || !p.concerne || p.etat === 'incoherent' || p.etat === 'encours') return null;
  return { couvert: p.couvertC / 100, aVerifier: p.aVerifierC / 100, reste: p.resteC / 100, dejaPaye: p.dejaPayeC === null ? null : p.dejaPayeC / 100 };
}
// Le montant auquel comparer ce qu'il a tapé : le RESTE s'il y a un précompte, sinon le total noté.
export const montantAComparer = (d) => (d && objet(d.precompte) && Number.isFinite(Number(d.precompte.reste)) ? Number(d.precompte.reste) : (d ? Number(d.ca || 0) : 0));

// ── STATISTIQUES : par mois, par plateforme, cumul de l'année, part couverte ──────────────────────────────────
export function statsPrecompte({ ligne, types, typesVinted, releve, annee, reglage = null, taux = null } = {}) {
  const a = String(annee || '');
  const yms = new Set();
  const entrees = new Map();
  for (const m of moisDeLigne(ligne)) if (m.ym.slice(0, 4) === a) { yms.add(m.ym); entrees.set(m.ym, m); }
  for (const ym of Object.keys(releve || {})) if (ym.slice(0, 4) === a) yms.add(ym);
  const parMois = [], parPlateforme = {};
  let cumulCotC = null, cumulEstimeC = 0, couvertC = 0, totalC = 0, aVerifierC = 0, concerne = false;
  for (const ym of [...yms].sort()) {
    const p = entrees.has(ym) ? partageMois({ entree: entrees.get(ym), types, typesVinted, releve, reglage, taux }) : { concerne: false };
    const recopie = releve && releve[ym] ? releve[ym] : {};
    // (31 déc.) LU = le relevé recopié, sinon les retenues lues sur ses ventes ; l'ESTIMÉ reste à part.
    const rel = { ...recopie };
    if (p.concerne) for (const [pl, x] of Object.entries(p.parPlateforme)) if (!rel[pl] && x.dejaPayeC !== null) rel[pl] = { cotC: x.dejaPayeC, caC: null };
    for (const [pl, e] of Object.entries(rel)) {
      const q = parPlateforme[pl] || (parPlateforme[pl] = { cotC: 0, n: 0 });
      q.cotC += e.cotC; q.n += 1; cumulCotC = (cumulCotC || 0) + e.cotC;
    }
    const cotMois = Object.values(rel).length ? Object.values(rel).reduce((t, x) => t + x.cotC, 0) : null;
    if (!p.concerne && cotMois === null) continue;
    concerne = true;
    if (p.concerne && p.etat !== 'incoherent') { couvertC += p.couvertC; totalC += p.totalC; aVerifierC += p.aVerifierC; if (cumulEstimeC !== null) cumulEstimeC = p.estimeC === null ? null : cumulEstimeC + p.estimeC; }
    // Sa cotisation est prise plus tard, sur un virement : ce mois n'est pas « sans relevé ».
    const plusTard = p.concerne && cotMois === null && p.comptes.every((c) => c.statut === 'particulier' || (c.virement && c.virement.le > ym));
    parMois.push({ ym, ...(plusTard ? { plusTard: true } : {}), cotC: cotMois, estimeC: p.concerne ? p.estimeC : 0, caEbayC: rel.eBay ? rel.eBay.caC : null,
      parPlateforme: Object.fromEntries(Object.entries(rel).map(([pl, x]) => [pl, x.cotC])),
      totalC: p.concerne ? p.totalC : null, couvertC: p.concerne ? p.couvertC : null, resteC: p.concerne ? p.resteC : null, aVerifierC: p.concerne ? p.aVerifierC : null });
  }
  return {
    concerne, annee: a, parMois, parPlateforme, cumulCotC, cumulEstimeC,
    // part du CA (VRM) de l'année déjà couverte par un prélèvement : null sans total (« — », jamais 0 %)
    partCouverte: totalC > 0 ? couvertC / totalC : null,
    partiel: aVerifierC > 0 || parMois.some((m) => m.cotC === null && !m.plusTard),
    moisSansReleve: parMois.filter((m) => m.cotC === null && !m.plusTard).map((m) => m.ym),
  };
}

// ── Un mois bâti depuis des LIGNES de vente (le rapport du mois : `{ plateforme, sell | ca, compteEbay }`) ──────────
// Même forme qu'un mois publié : le registre « J'ai déclaré » juge le précompte sur les ventes qu'il note.
export function entreeDeLignes(ym, lignes, totalEur) {
  const L = Array.isArray(lignes) ? lignes : [];
  const par = {}; const out = { ym, ca: totalEur, par };
  for (const [p, champ, det] of [['eBay', 'compteEbay', 'ebay'], ['Vinted', 'compteVinted', 'vinted']]) {
    let totC = 0; const d = {};
    for (const l of L) {
      if (!l || l.plateforme !== p) continue;
      const c = centimes(l.sell != null ? l.sell : l.ca);
      if (!estCentimes(c)) continue;
      totC += c;
      if (l[champ]) { const q = d[l[champ]] || (d[l[champ]] = { n: 0, ca: 0 }); q.n += 1; q.ca = (Math.round(q.ca * 100) + c) / 100; }
    }
    if (!totC) continue;
    par[p] = { ca: totC / 100 };
    if (L.every((l) => !l || l.plateforme !== p || l[champ])) out[det] = d;
  }
  return out;
}
