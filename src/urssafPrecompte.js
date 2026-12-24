// ════════════════════════════════════════════════════════════════════════════
//  COTISATIONS URSSAF PRÉLEVÉES PAR eBAY (PRÉCOMPTE) — LA RÈGLE UNIQUE (22 déc. 2026)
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
// Vinted Pro : CONFIRMÉ par ses Conditions Pro (22 déc., reprise) mais PAS ENCORE construit (passation §5 : il faut le CA par
// compte Vinted dans la ligne publiée et le type Pro lu du profil).
//
// Module PUR, sans import : l'app (src/UrssafPrecompte.jsx, src/ecrans/Compta.jsx), le serveur
// (api/_lib/rappel-urssaf.js l'importe TEL QUEL, comme src/previsionUrssaf.js) et
// scripts/audit-urssaf-precompte.cjs l'exécutent. Montants internes en CENTIMES entiers.
//
// LES RÈGLES (§5 « Les chiffres ») :
//   1. Le prélèvement est LU, jamais calculé : recopié par LUI depuis son espace URSSAF (`vrm_urssaf_precompte`,
//      écrit sur SON toucher seulement). Pas recopié ⇒ `null` ⇒ « — ». Jamais taux × CA.
//   2. Compte PARTICULIER (lu) ⇒ rien ne change : ses ventes restent à déclarer.
//   3. Rien n'est compté deux fois : reste + couvert + à vérifier = total, au centime (audit).
//   4. « Pas su » n'est pas « oui » : compte au type pas lu, prélèvement pas recopié, détail par compte absent ⇒
//      « à vérifier » (ni couvert, ni dans le reste) et le reste devient « au moins ».
//   5. L'assiette d'eBay (HT, frais eBay compris, datée par eBay) n'est pas le CA de VRM : les deux se montrent côte à
//      côte, jamais soustraits l'un de l'autre.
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
const estCentimes = (c) => Number.isSafeInteger(c) && c >= 0;
const centimes = (eur) => {
  const n = Number(eur);
  return eur == null || eur === '' || !Number.isFinite(n) ? null : Math.round(n * 100);
};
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

// ── LE PARTAGE D'UN MOIS ─────────────────────────────────────────────────────────────────────────────────────
// `entree` : un mois de la ligne publiée `vinted_urssaf_mois` ({ ym, ca, par: { eBay: { ca }, Vinted: { ca } },
// ebay: { ref: { ca } }, vinted: { uid: { ca } } }).
// `types` : les types LUS des comptes eBay (typesEbayDuRegistre) ; `typesVinted` : ceux des comptes Vinted
// (src/comptePro.js `typesVintedDesProfils`). undefined en lecture, null pas su. `releve` : lireReleve(...).
// Rend { concerne:false } (rien ne change) ou le partage, en centimes ; `parPlateforme` le détaille.
function partagePlateforme(e, ym, p, typesP, releve) {
  if (ym < DEBUT_PRECOMPTE[p]) return null;
  const rel = releve && releve[ym] && releve[ym][p] ? releve[ym][p] : null;
  const caP = centimes(e.par && e.par[p] ? e.par[p].ca : 0) || 0;
  // Le CA du mois, par compte. Détail absent ou qui ne fait pas le total de la plateforme ⇒ un seul paquet, compte pas su.
  let paquets = [];
  const det = objet(e[DETAIL[p]]);
  if (det) {
    for (const [ref, v] of Object.entries(det)) { const c = centimes(v && v.ca); if (estCentimes(c) && c > 0) paquets.push({ ref, caC: c }); }
    if (Math.abs(paquets.reduce((t, q) => t + q.caC, 0) - caP) > paquets.length) paquets = caP > 0 ? [{ ref: null, caC: caP }] : [];
  } else if (caP > 0) paquets = [{ ref: null, caC: caP }];
  const comptes = paquets.map((q) => {
    const type = q.ref == null ? null : (typesP === undefined ? undefined : (typesP === null ? null : (typesP[q.ref] === undefined ? null : typesP[q.ref])));
    const statut = type === 'particulier' ? 'particulier' : type === 'pro' ? (rel ? 'couvert' : 'aVerifier') : 'aVerifier';
    return { plateforme: p, ref: q.ref, type, caC: q.caC, statut };
  });
  // Particulier seul (lu), et aucun prélèvement recopié : RIEN ne change sur cette plateforme.
  if (!rel && !comptes.some((c) => c.statut !== 'particulier')) return null;
  let couvertC = 0, aVerifierC = 0;
  for (const c of comptes) { if (c.statut === 'couvert') couvertC += c.caC; else if (c.statut === 'aVerifier') aVerifierC += c.caC; }
  return { couvertC, aVerifierC, dejaPayeC: rel ? rel.cotC : null, caDeclareC: rel ? rel.caC : null, comptes, enLecture: comptes.some((c) => c.type === undefined) };
}
export function partageMois({ entree, types, typesVinted, releve } = {}) {
  const e = objet(entree);
  const ym = e && YM.test(String(e.ym || '')) ? e.ym : null;
  if (!ym || ym < DEBUT_PRECOMPTE.eBay) return { concerne: false, ym };
  const totalC = centimes(e.ca);
  if (!estCentimes(totalC)) return { concerne: false, ym };
  const typesDe = { eBay: types, Vinted: typesVinted };
  const parPlateforme = {};
  for (const p of PLATEFORMES_PRECOMPTE) { const r = partagePlateforme(e, ym, p, typesDe[p], releve); if (r) parPlateforme[p] = r; }
  const pls = Object.values(parPlateforme);
  if (!pls.length) return { concerne: false, ym };
  const comptes = pls.flatMap((r) => r.comptes);
  const couvertC = pls.reduce((t, r) => t + r.couvertC, 0), aVerifierC = pls.reduce((t, r) => t + r.aVerifierC, 0);
  const payes = pls.filter((r) => r.dejaPayeC !== null);
  // Déjà payé : la somme de ce qui est RECOPIÉ (LU) ; rien recopié ⇒ null (« — ») ; une plateforme concernée sans relevé ⇒ partiel, dit.
  const dejaPayeC = payes.length ? payes.reduce((t, r) => t + r.dejaPayeC, 0) : null;
  const dejaPayePartiel = payes.length > 0 && payes.length < pls.length;
  const eb = parPlateforme.eBay || null;
  const base = { concerne: true, ym, totalC, dejaPayeC, dejaPayePartiel, caDeclareParEbayC: eb ? eb.caDeclareC : null, parPlateforme, comptes };
  if (couvertC + aVerifierC > totalC) return { ...base, etat: 'incoherent', couvertC: null, aVerifierC: null, resteC: null };
  return {
    ...base,
    etat: pls.some((r) => r.enLecture) ? 'encours' : aVerifierC > 0 ? 'partiel' : 'lu',
    couvertC, aVerifierC, resteC: totalC - couvertC - aVerifierC,   // reste + couvert + à vérifier = total (audit)
  };
}

const moisDeLigne = (ligne) => (ligne && Array.isArray(ligne.mois) ? ligne.mois.filter((m) => objet(m) && YM.test(String(m.ym || ''))) : []);

// ── UNE ÉCHÉANCE (ses mois) ───────────────────────────────────────────────────────────────────────────────────
export function resteDePeriode({ yms, ligne, types, typesVinted, releve } = {}) {
  const voulus = new Set(Array.isArray(yms) ? yms : []);
  const parts = moisDeLigne(ligne).filter((m) => voulus.has(m.ym)).map((m) => partageMois({ entree: m, types, typesVinted, releve })).filter((p) => p.concerne);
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
    moisSansReleve: sansReleve,
  };
}

// La prévision d'une échéance (src/previsionUrssaf.js) passe cette fonction en option `precompte`.
export const precomptePour = ({ ligne, types, typesVinted, releve }) => (yms) => resteDePeriode({ yms, ligne, types, typesVinted, releve });

// ── Ce que la déclaration notée (« J'ai déclaré ce mois ») garde du précompte ─────────────────────────────────
export function precompteDeDeclaration(p) {
  if (!p || !p.concerne || p.etat === 'incoherent' || p.etat === 'encours') return null;
  return { couvert: p.couvertC / 100, aVerifier: p.aVerifierC / 100, reste: p.resteC / 100, dejaPaye: p.dejaPayeC === null ? null : p.dejaPayeC / 100 };
}
// Le montant auquel comparer ce qu'il a tapé : le RESTE s'il y a un précompte, sinon le total noté.
export const montantAComparer = (d) => (d && objet(d.precompte) && Number.isFinite(Number(d.precompte.reste)) ? Number(d.precompte.reste) : (d ? Number(d.ca || 0) : 0));

// ── STATISTIQUES : par mois, par plateforme, cumul de l'année, part couverte ──────────────────────────────────
export function statsPrecompte({ ligne, types, typesVinted, releve, annee } = {}) {
  const a = String(annee || '');
  const yms = new Set();
  const entrees = new Map();
  for (const m of moisDeLigne(ligne)) if (m.ym.slice(0, 4) === a) { yms.add(m.ym); entrees.set(m.ym, m); }
  for (const ym of Object.keys(releve || {})) if (ym.slice(0, 4) === a) yms.add(ym);
  const parMois = [], parPlateforme = {};
  let cumulCotC = null, couvertC = 0, totalC = 0, aVerifierC = 0, concerne = false;
  for (const ym of [...yms].sort()) {
    const p = entrees.has(ym) ? partageMois({ entree: entrees.get(ym), types, typesVinted, releve }) : { concerne: false };
    const rel = releve && releve[ym] ? releve[ym] : {};
    for (const [pl, e] of Object.entries(rel)) {
      const q = parPlateforme[pl] || (parPlateforme[pl] = { cotC: 0, n: 0 });
      q.cotC += e.cotC; q.n += 1; cumulCotC = (cumulCotC || 0) + e.cotC;
    }
    const cotMois = Object.values(rel).length ? Object.values(rel).reduce((t, x) => t + x.cotC, 0) : null;
    if (!p.concerne && cotMois === null) continue;
    concerne = true;
    if (p.concerne && p.etat !== 'incoherent') { couvertC += p.couvertC; totalC += p.totalC; aVerifierC += p.aVerifierC; }
    parMois.push({ ym, cotC: cotMois, caEbayC: rel.eBay ? rel.eBay.caC : null,
      parPlateforme: Object.fromEntries(Object.entries(rel).map(([pl, x]) => [pl, x.cotC])),
      totalC: p.concerne ? p.totalC : null, couvertC: p.concerne ? p.couvertC : null, resteC: p.concerne ? p.resteC : null, aVerifierC: p.concerne ? p.aVerifierC : null });
  }
  return {
    concerne, annee: a, parMois, parPlateforme, cumulCotC,
    // part du CA (VRM) de l'année déjà couverte par un prélèvement : null sans total (« — », jamais 0 %)
    partCouverte: totalC > 0 ? couvertC / totalC : null,
    partiel: aVerifierC > 0 || parMois.some((m) => m.cotC === null),
    moisSansReleve: parMois.filter((m) => m.cotC === null).map((m) => m.ym),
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
