// ════════════════════════════════════════════════════════════════════════════
//  LES OFFRES AUTOMATIQUES SUR LEBONCOIN ET VESTIAIRE (4 déc. 2026, ext. 5.535.0 — `offresautosites`)
// ════════════════════════════════════════════════════════════════════════════
// Le même niveau que Vinted (`autoAccepterOffres`, CLAUDE.md §3 « Accepter une offre automatiquement — Vinted ») pour les
// deux autres sites où l'extension sait DÉJÀ accepter, refuser et contrer par la page, avec le geste APPRIS de SON clic
// (`lbcaccepteroffre`, `vcaccepteroffre`, `lbccontreoffre`, `vccontreoffre` — docs/passation/2026-11-30-contre-offres-page.md).
//
// UN réglage par COMPTE et par SITE, dans `main` (`vrm_offres_auto_sites.comptes['lbc:{compte}' | 'vc:{compte}']`), écrit par
// l'app sur SON toucher (allumer demande SA confirmation), lu par l'extension. Tout est ÉTEINT par défaut ; une clé illisible
// ou « pas su » ⇒ rien. Quatre moteurs :
//   · accepter : l'offre ≥ SON seuil (prix affiché − N %) ET ≥ le plancher ;
//   · refuser  : l'offre < prix affiché − N % (N plus grand que pour accepter), avec SON message s'il en a écrit un ;
//   · contrer  : entre les deux, une contre-offre par PALIERS vers le plancher (une par palier et par négociation) ;
//   · relance  : une offre ACCEPTÉE sans achat (l'annonce LUE encore en vente APRÈS le délai) ⇒ SON message, au prix
//                accepté (Leboncoin : par message, le vendeur n'y peut pas faire d'offre ; Vestiaire : message + offre).
// LE PLANCHER : son prix mini, sinon SA règle générale (`plancherPourGarde`, par identité ; 23 déc. : ta règle générale est
// RETIRÉ) — jamais franchi ; aucun plancher ⇒
// ni acceptation, ni contre-offre, ni relance (le refus reste permis : il ne vend rien).
// Ce fichier est la RÈGLE seule (aucun accès réseau, aucun React). Le bloc <offres-auto-sites-regle> est recopié TEL QUEL
// dans vinted-sync-extension/background.js (node scripts/audit-offres-auto-sites.cjs --recopie) ; l'audit exige les deux
// identiques et EXÉCUTE la copie du fond.
// ════════════════════════════════════════════════════════════════════════════
// <offres-auto-sites-regle>
const OAS_CLE = 'vrm_offres_auto_sites';
const OAS_MOTEURS = ['accepter', 'refuser', 'contrer', 'relance'];
const OAS_ACCEPTE_PCT = [100, 0, 5, 10, 15, 20];     // accepte si l'offre ≥ prix affiché × (1 − N %) et ≥ SON prix mini ; 100 = « au prix mini » (F1, le défaut)
const OAS_REFUSE_PCT = [30, 40, 50, 60];             // refuse si l'offre < prix affiché × (1 − N %)
const OAS_PALIERS = { doux: [30, 60, 100], standard: [50, 80, 100], direct: [100] };   // part de l'écart prix → plancher, palier par palier
const OAS_RELANCE_HEURES = [24, 48, 72];
const OAS_TEXTE_MAX = 1000;
const OAS_DEFAUT = { accepter: { actif: false, pct: 100 }, refuser: { actif: false, pct: 40, msg: '' }, contrer: { actif: false, preset: 'standard' }, relance: { actif: false, heures: 48, msg: '' } };
// La clé d'UN compte d'UN site : 'lbc:{compte}' · 'vc:{compte}' · '' (illisible).
function oasCle(site, compte) {
  const c = String(compte == null ? '' : compte).trim().replace(/^lbc-account:/i, '').replace(/^(lbc|vc):/, '');
  if (!/^[\w.-]{1,80}$/.test(c)) return '';
  return site === 'leboncoin' ? 'lbc:' + c : site === 'vestiaire' ? 'vc:' + c : '';
}
const oasTexte = (t) => String(t == null ? '' : t).replace(/\r\n?/g, '\n').trim().slice(0, OAS_TEXTE_MAX);
// Le réglage d'UN compte, toujours complet (défauts pour ce qui n'est pas posé ou pas lisible ; tout éteint par défaut).
function oasReglage(v, cle) {
  const c = v && typeof v === 'object' && v.comptes && typeof v.comptes === 'object' && !Array.isArray(v.comptes) ? v.comptes[String(cle)] : null;
  const o = c && typeof c === 'object' ? c : {};
  const pris = (k) => (o[k] && typeof o[k] === 'object' ? o[k] : {});
  const a = pris('accepter'), r = pris('refuser'), k = pris('contrer'), l = pris('relance');
  return {
    accepter: { actif: a.actif === true, pct: OAS_ACCEPTE_PCT.includes(Number(a.pct)) ? Number(a.pct) : OAS_DEFAUT.accepter.pct },
    refuser: { actif: r.actif === true, pct: OAS_REFUSE_PCT.includes(Number(r.pct)) ? Number(r.pct) : OAS_DEFAUT.refuser.pct, msg: oasTexte(r.msg) },
    contrer: { actif: k.actif === true, preset: Object.prototype.hasOwnProperty.call(OAS_PALIERS, String(k.preset)) ? String(k.preset) : OAS_DEFAUT.contrer.preset },
    relance: { actif: l.actif === true, heures: OAS_RELANCE_HEURES.includes(Number(l.heures)) ? Number(l.heures) : OAS_DEFAUT.relance.heures, msg: oasTexte(l.msg) },
  };
}
const oasUnAllume = (R) => !!R && OAS_MOTEURS.some((m) => R[m] && R[m].actif === true);
// Les comptes où au moins un moteur est allumé (clés 'lbc:…' / 'vc:…').
function oasComptesAllumes(v) {
  const cs = v && typeof v === 'object' && v.comptes && typeof v.comptes === 'object' && !Array.isArray(v.comptes) ? v.comptes : {};
  return Object.keys(cs).filter((k) => /^(lbc|vc):[\w.-]{1,80}$/.test(k) && oasUnAllume(oasReglage(v, k))).sort();
}
// SON geste sur un réglage : `champs` d'UN moteur. ALLUMER exige `confirme === true` (sinon { refus: 'confirmer' }).
function oasAvecReglage(v, cle, moteur, champs, confirme) {
  if (!/^(lbc|vc):[\w.-]{1,80}$/.test(String(cle)) || !OAS_MOTEURS.includes(moteur)) return { refus: 'invalide' };
  const avant = oasReglage(v, cle);
  const brut = Object.assign({}, avant[moteur], champs && typeof champs === 'object' ? champs : {});
  const base = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const comptes = Object.assign({}, base.comptes && typeof base.comptes === 'object' && !Array.isArray(base.comptes) ? base.comptes : {});
  comptes[cle] = Object.assign({}, avant, { [moteur]: brut });
  const apres = oasReglage({ comptes }, cle);
  if (!avant[moteur].actif && apres[moteur].actif && confirme !== true) return { refus: 'confirmer' };
  comptes[cle] = apres;
  return { v: Object.assign({}, base, { v: 1, comptes }) };
}
// LA DÉCISION sur UNE offre reçue (centimes). `plancherC` : entier > 0, sinon pas de plancher ; `plancherDe` : 'mini' (SON
// prix mini) · 'regle' (SA règle générale) ; `tours` : contre-offres déjà faites par VRM dans CETTE négociation.
// (F1, 4 déc. ; 23 déc.) ACCEPTER exige SA PROTECTION : son prix mini, sinon SA règle générale (`plancherDe` 'mini' | 'regle') ;
// ni l'un ni l'autre ⇒ rien (l'achat + 10 % est retiré, il ne sert plus à rien). Rend { quoi: 'accepter'|'refuser'|'contrer'|null, prixC?, palier?, raison }.
function oasDecision({ offreC, prixC, plancherC, plancherDe, R, tours = 0 } = {}) {
  const o = Number(offreC), p = Number(prixC);
  if (!R || !oasUnAllume(R)) return { quoi: null, raison: 'eteint' };
  if (!(Number.isInteger(o) && o > 0) || !(Number.isInteger(p) && p > 0)) return { quoi: null, raison: 'prix-inconnu' };
  const pl = Number.isInteger(plancherC) && plancherC > 0 ? plancherC : null;
  if (R.accepter.actif && pl != null && (plancherDe === 'mini' || plancherDe === 'regle')) {
    const seuil = Math.max(pl, Math.ceil(p * (100 - R.accepter.pct) / 100));
    if (o >= seuil) return { quoi: 'accepter', prixC: o, seuilC: seuil, raison: 'au-dessus' };
  }
  if (R.refuser.actif) {
    const seuilR = Math.floor(p * (100 - R.refuser.pct) / 100);
    if (o < seuilR) return { quoi: 'refuser', prixC: o, seuilC: seuilR, raison: 'sous-seuil' };
  }
  if (R.contrer.actif) {
    if (pl == null) return { quoi: null, raison: 'sans-plancher' };
    if (pl >= p) return { quoi: null, raison: 'plancher-au-prix' };
    const pcts = OAS_PALIERS[R.contrer.preset] || OAS_PALIERS.standard;
    const i = Number.isInteger(tours) && tours >= 0 ? tours : 0;
    if (i >= pcts.length) return { quoi: null, raison: 'paliers-finis' };
    let cible = Math.ceil((p - (p - pl) * pcts[i] / 100) / 100) * 100;   // arrondi à l'euro AU-DESSUS : jamais sous le palier
    if (cible < pl) cible = pl;
    if (cible >= p) cible = Math.max(pl, p - 100);
    if (cible >= p) return { quoi: null, raison: 'plancher-au-prix' };
    if (cible <= o) return { quoi: null, raison: 'offre-au-palier' };
    return { quoi: 'contrer', prixC: cible, palier: i + 1, paliers: pcts.length, raison: 'palier' };
  }
  if ((R.accepter.actif) && (pl == null || (plancherDe !== 'mini' && plancherDe !== 'regle'))) return { quoi: null, raison: 'sans-mini' };
  return { quoi: null, raison: 'entre-deux' };
}
// LA RELANCE d'une offre ACCEPTÉE sans achat. `acceptee` : { c (centimes), at (ms) } ; `enVente` : l'annonce LUE en vente
// (true) · vendue / fermée (false) · pas su (null) ; `luA` : l'heure de cette lecture (ms) ; `vendueAilleurs` : true · false
// · null. « Il n'a pas acheté » se PROUVE par l'annonce lue encore en vente APRÈS le délai — jamais déduit d'une absence.
function oasRelance({ acceptee, maintenant, enVente, luA, vendueAilleurs, plancherC, prixC, R } = {}) {
  if (!R || !R.relance || R.relance.actif !== true) return { pret: false, raison: 'eteinte' };
  if (!R.relance.msg) return { pret: false, raison: 'sans-message' };
  const c = acceptee && Number(acceptee.c), at = acceptee && Number(acceptee.at);
  if (!(Number.isInteger(c) && c > 0)) return { pret: false, raison: 'prix-inconnu' };
  if (!(at > 0)) return { pret: false, raison: 'date-inconnue' };
  const quand = at + R.relance.heures * 3600000;
  if (!(Number(maintenant) >= quand)) return { pret: false, raison: 'attente', quand };
  if (vendueAilleurs !== false) return { pret: false, raison: vendueAilleurs === true ? 'vendue-ailleurs' : 'ailleurs-pas-su' };
  if (enVente !== true) return { pret: false, raison: enVente === false ? 'plus-en-vente' : 'pas-su' };
  if (!(Number(luA) >= quand)) return { pret: false, raison: 'relire', quand };
  const pl = Number.isInteger(plancherC) && plancherC > 0 ? plancherC : null;
  if (pl == null) return { pret: false, raison: 'sans-plancher' };
  const prix = Math.max(pl, c);
  if (Number.isInteger(prixC) && prixC > 0 && prix >= prixC) return { pret: false, raison: 'au-prix' };
  return { pret: true, prixC: prix, raison: 'pret' };
}
// SON message, {prix} rempli (« 45 € », « 45,50 € ») ; une autre variable entre accolades ⇒ '' (rien ne part avec un trou).
function oasMessage(t, prixC) {
  const s = oasTexte(t);
  if (!s) return '';
  const p = Number(prixC);
  const prix = Number.isInteger(p) && p > 0 ? (p / 100).toFixed(2).replace('.', ',').replace(/,00$/, '') + ' €' : '';
  if (/\{prix\}/.test(s) && !prix) return '';
  const o = s.replace(/\{prix\}/g, prix);
  return /[{}]/.test(o) ? '' : o;
}
// </offres-auto-sites-regle>

export { OAS_CLE, OAS_MOTEURS, OAS_ACCEPTE_PCT, OAS_REFUSE_PCT, OAS_PALIERS, OAS_RELANCE_HEURES, OAS_TEXTE_MAX, OAS_DEFAUT,
  oasCle, oasReglage, oasUnAllume, oasComptesAllumes, oasAvecReglage, oasDecision, oasRelance, oasMessage };
