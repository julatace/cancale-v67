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
export const DEBUT_PRECOMPTE = Object.freeze({ eBay: '2027-01' });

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
// `entree` : un mois de la ligne publiée `vinted_urssaf_mois` ({ ym, ca, par: { eBay: { ca } }, ebay: { ref: { ca } } }).
// `types` : typesEbayDuRegistre(...) (undefined en lecture, null pas su). `releve` : lireReleve(...).
// Rend { concerne:false } (rien ne change) ou le partage, en centimes.
export function partageMois({ entree, types, releve } = {}) {
  const e = objet(entree);
  const ym = e && YM.test(String(e.ym || '')) ? e.ym : null;
  if (!ym || ym < DEBUT_PRECOMPTE.eBay) return { concerne: false, ym };
  const totalC = centimes(e.ca);
  if (!estCentimes(totalC)) return { concerne: false, ym };
  const rel = releve && releve[ym] && releve[ym].eBay ? releve[ym].eBay : null;
  const ebayC = centimes(e.par && e.par.eBay ? e.par.eBay.ca : 0) || 0;
  // Le CA eBay du mois, par compte. Détail absent ou qui ne fait pas le total eBay ⇒ un seul paquet, compte pas su.
  let paquets = [];
  const det = objet(e.ebay);
  if (det) {
    for (const [ref, v] of Object.entries(det)) { const c = centimes(v && v.ca); if (estCentimes(c) && c > 0) paquets.push({ ref, caC: c }); }
    if (Math.abs(paquets.reduce((t, p) => t + p.caC, 0) - ebayC) > paquets.length) paquets = ebayC > 0 ? [{ ref: null, caC: ebayC }] : [];
  } else if (ebayC > 0) paquets = [{ ref: null, caC: ebayC }];
  const comptes = paquets.map((p) => {
    const type = p.ref == null ? null : (types === undefined ? undefined : (types === null ? null : (types[p.ref] === undefined ? null : types[p.ref])));
    const statut = type === 'particulier' ? 'particulier' : type === 'pro' ? (rel ? 'couvert' : 'aVerifier') : 'aVerifier';
    return { ref: p.ref, type, caC: p.caC, statut };
  });
  const enLecture = comptes.some((c) => c.type === undefined);
  // Particulier seul (lu), et aucun prélèvement recopié : RIEN ne change.
  if (!rel && !comptes.some((c) => c.statut !== 'particulier')) return { concerne: false, ym };
  let couvertC = 0, aVerifierC = 0;
  for (const c of comptes) { if (c.statut === 'couvert') couvertC += c.caC; else if (c.statut === 'aVerifier') aVerifierC += c.caC; }
  if (couvertC + aVerifierC > totalC) return { concerne: true, ym, etat: 'incoherent', totalC, couvertC: null, aVerifierC: null, resteC: null, dejaPayeC: rel ? rel.cotC : null, caDeclareParEbayC: rel ? rel.caC : null, comptes };
  return {
    concerne: true, ym,
    etat: enLecture ? 'encours' : aVerifierC > 0 ? 'partiel' : 'lu',
    totalC, couvertC, aVerifierC, resteC: totalC - couvertC - aVerifierC,
    dejaPayeC: rel ? rel.cotC : null,            // LU (recopié), jamais calculé
    caDeclareParEbayC: rel ? rel.caC : null,     // l'assiette d'eBay, montrée à côté, jamais soustraite
    comptes,
  };
}

const moisDeLigne = (ligne) => (ligne && Array.isArray(ligne.mois) ? ligne.mois.filter((m) => objet(m) && YM.test(String(m.ym || ''))) : []);

// ── UNE ÉCHÉANCE (ses mois) ───────────────────────────────────────────────────────────────────────────────────
export function resteDePeriode({ yms, ligne, types, releve } = {}) {
  const voulus = new Set(Array.isArray(yms) ? yms : []);
  const parts = moisDeLigne(ligne).filter((m) => voulus.has(m.ym)).map((m) => partageMois({ entree: m, types, releve })).filter((p) => p.concerne);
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
export const precomptePour = ({ ligne, types, releve }) => (yms) => resteDePeriode({ yms, ligne, types, releve });

// ── Ce que la déclaration notée (« J'ai déclaré ce mois ») garde du précompte ─────────────────────────────────
export function precompteDeDeclaration(p) {
  if (!p || !p.concerne || p.etat === 'incoherent' || p.etat === 'encours') return null;
  return { couvert: p.couvertC / 100, aVerifier: p.aVerifierC / 100, reste: p.resteC / 100, dejaPaye: p.dejaPayeC === null ? null : p.dejaPayeC / 100 };
}
// Le montant auquel comparer ce qu'il a tapé : le RESTE s'il y a un précompte, sinon le total noté.
export const montantAComparer = (d) => (d && objet(d.precompte) && Number.isFinite(Number(d.precompte.reste)) ? Number(d.precompte.reste) : (d ? Number(d.ca || 0) : 0));

// ── STATISTIQUES : par mois, par plateforme, cumul de l'année, part couverte ──────────────────────────────────
export function statsPrecompte({ ligne, types, releve, annee } = {}) {
  const a = String(annee || '');
  const yms = new Set();
  const entrees = new Map();
  for (const m of moisDeLigne(ligne)) if (m.ym.slice(0, 4) === a) { yms.add(m.ym); entrees.set(m.ym, m); }
  for (const ym of Object.keys(releve || {})) if (ym.slice(0, 4) === a) yms.add(ym);
  const parMois = [], parPlateforme = {};
  let cumulCotC = null, couvertC = 0, totalC = 0, aVerifierC = 0, concerne = false;
  for (const ym of [...yms].sort()) {
    const p = entrees.has(ym) ? partageMois({ entree: entrees.get(ym), types, releve }) : { concerne: false };
    const rel = releve && releve[ym] ? releve[ym] : {};
    for (const [pl, e] of Object.entries(rel)) {
      const q = parPlateforme[pl] || (parPlateforme[pl] = { cotC: 0, n: 0 });
      q.cotC += e.cotC; q.n += 1; cumulCotC = (cumulCotC || 0) + e.cotC;
    }
    if (!p.concerne && !rel.eBay) continue;
    concerne = true;
    if (p.concerne && p.etat !== 'incoherent') { couvertC += p.couvertC; totalC += p.totalC; aVerifierC += p.aVerifierC; }
    parMois.push({ ym, cotC: rel.eBay ? rel.eBay.cotC : null, caEbayC: rel.eBay ? rel.eBay.caC : null,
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
  let ebayC = 0; const ebay = {};
  for (const l of Array.isArray(lignes) ? lignes : []) {
    if (!l || l.plateforme !== 'eBay') continue;
    const c = centimes(l.sell != null ? l.sell : l.ca);
    if (!estCentimes(c)) continue;
    ebayC += c;
    if (l.compteEbay) { const q = ebay[l.compteEbay] || (ebay[l.compteEbay] = { n: 0, ca: 0 }); q.n += 1; q.ca = (Math.round(q.ca * 100) + c) / 100; }
  }
  const tousDetailles = (Array.isArray(lignes) ? lignes : []).every((l) => !l || l.plateforme !== 'eBay' || l.compteEbay);
  return { ym, ca: totalEur, par: ebayC ? { eBay: { ca: ebayC / 100 } } : {}, ...(ebayC && tousDetailles ? { ebay } : {}) };
}
