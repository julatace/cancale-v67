// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT « POINT VÉRIFIÉ » (19 déc. 2026) — src/achats/pointVerifie.js EXÉCUTÉ sur des cas INVENTÉS, puis son branchement :
//  le titre des points de « À retirer » (src/relaisColis.js `pointsARetirer`, exécuté) et l'étiquette d'un achat « au point »
//  lu il y a trop longtemps (src/App.jsx `etapeAchat`, sa fraîcheur passée par Comptabilite `luAuPointDe`). La troisième question vit dans src/achats/fraicheurColis.js.
//  Julien : « avant d'afficher le point relais… si le point relais existe vraiment… c'est le nom de la rue, c'est pas du tout
//  le point relais… si le statut du colis est encore en ligne ».
//  `--racine <arbre>` : l'arbre d'avant (rouge). Mutations (rouge) : `--mutation rue` (la rue n'est plus reconnue),
//  `--mutation fini` (le retrait prouvé ne gagne plus), `--mutation garde` (la garde n'est plus jugée),
//  `--mutation source` (une seule source vaut « sûr »).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const iR = process.argv.indexOf('--racine');
const RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');
const iM = process.argv.indexOf('--mutation');
const MUT = iM > 0 ? process.argv[iM + 1] : '';
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + d : '')); } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const JOUR = 86400000, MAINTENANT = Date.parse('2026-12-19T12:00:00Z');

(async () => {
  const src = path.join(RACINE, 'src/achats/pointVerifie.js'), srcF = path.join(RACINE, 'src/achats/fraicheurColis.js');
  let M = {};
  if (!fs.existsSync(src)) dit(false, 'P0 le module des points vérifiés existe');
  else {
    let code = fs.readFileSync(src, 'utf8'), codeF = fs.existsSync(srcF) ? fs.readFileSync(srcF, 'utf8') : '';
    const avant = code + codeF;
    if (MUT === 'rue') code = code.replace('if (RE_TYPE_VOIE.test(n)) return true;', '');
    if (MUT === 'fini') codeF = codeF.replace("if (es.some((e) => e.etat === 'fini'))", 'if (false)');
    if (MUT === 'garde') codeF = codeF.replace('if (ageJ > gardeJ)', 'if (false)');
    if (MUT === 'source') code = code.replace("if (natures.length < 2) return { etat: FIAB.PARTIEL", "if (natures.length < 2) return { etat: FIAB.SUR");
    if (MUT && code + codeF === avant) dit(false, 'la mutation « ' + MUT + ' » s’applique');
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'point-verifie-'));
    fs.writeFileSync(path.join(d, 'package.json'), '{"type":"module"}');
    // (20 déc.) le module lit LA table des transporteurs (`../transporteursVisuels.js`) : la vraie, par un lien (Node suit le lien,
    // ses propres imports se résolvent depuis le dépôt) ; seuls les deux fichiers jugés sont copiés (mutations).
    fs.mkdirSync(path.join(d, 'achats'));
    fs.symlinkSync(path.join(RACINE, 'src/transporteursVisuels.js'), path.join(d, 'transporteursVisuels.js'));
    fs.writeFileSync(path.join(d, 'achats', 'pointVerifie.js'), code); if (codeF) fs.writeFileSync(path.join(d, 'achats', 'fraicheurColis.js'), codeF);
    try { M = await import(pathToFileURL(path.join(d, 'achats', 'pointVerifie.js')).href); } catch (e) { dit(false, 'P0 le module se charge', e.message); }
    fs.rmSync(d, { recursive: true, force: true });
  }
  const { estUneRue = () => false, nomDuPoint = () => ({}), confiancePoint = () => ({}), etatColisVerifie = () => ({}), verifierPoint = () => ({}), verifierTitrePoint = null } = M;
  const nt = (k) => ({ mondialrelay: 'Mondial Relay', chronopost: 'Chronopost', gls: 'GLS' }[k] || k);

  // ── 1. Nom ou rue ? ──
  for (const r of ['12 rue Hoche', 'Rue de la Bétonnière', "Parc D'Activité le Grand Rigné", 'ZA des Landes', '3, Grande Rue', 'Avenue Jean Jaurès', 'Strasse des Lichts 5'])
    dit(estUneRue(r) === true, `R1 « ${r} » est une rue`);
  for (const n of ['Super U', 'Tabac Le Narval', 'Casier 24/7 Intermarché', 'Agence Chronopost', '東京ロッカー', 'Carrefour City'])
    dit(estUneRue(n) === false, `R2 « ${n} » est un nom de point`);
  dit(estUneRue('Le Grand Rigné', { rue: 'Le Grand Rigné' }) === true, 'R3 le même texte que la ligne d’adresse est une rue');

  // CAS 1 — l'e-mail ne donne qu'une rue.
  { const v = verifierPoint({ transporteur: 'mondialrelay', ville: 'Betton', sources: [{ source: 'email', nom: "Parc D'Activité le Grand Rigné", cp: '35830', ville: 'Betton' }],
      etats: [{ etat: 'au_point', at: MAINTENANT - 2 * JOUR, lu: MAINTENANT - 2 * JOUR }] }, { maintenant: MAINTENANT, nomTransporteur: nt });
    dit(v.titre === 'Point Mondial Relay · Betton', 'C1 une rue seule ⇒ titre « Point Mondial Relay · Betton »', v.titre);
    dit(/Grand Rign/.test(v.adresse || ''), 'C1 la rue passe en deuxième ligne', v.adresse);
    dit(v.confiance === 'partiel', 'C1 une seule source ⇒ « partiel »', v.confiance); }
  // CAS 2 — un identifiant de point sans nom.
  { const v = verifierPoint({ transporteur: 'gls', sources: [{ source: 'transporteur', pointId: 'FR-12345', ville: 'Vannes' }], etats: [{ etat: 'au_point', at: MAINTENANT - JOUR }] }, { maintenant: MAINTENANT, nomTransporteur: nt });
    dit(v.titre === 'Point GLS · Vannes', 'C2 identifiant sans nom ⇒ « Point GLS · Vannes »', v.titre); }
  // CAS 3 — deux sources qui se contredisent.
  { const c = confiancePoint([{ source: 'email', nom: 'Super U', cp: '35000' }, { source: 'transporteur', nom: 'Tabac du Port', cp: '56000' }]);
    dit(c.etat === 'partiel' && c.desaccord === true, 'C3 deux sources en désaccord ⇒ « partiel », désaccord dit', JSON.stringify(c)); }
  // Deux sources indépendantes qui se recoupent ⇒ sûr ; l'enseigne d'une source gagne la rue de l'autre.
  { const ss = [{ source: 'email', nom: '12 rue de la Bétonnière', cp: '35000', ville: 'Rennes', rue: '12 rue de la Bétonnière' }, { source: 'transporteur', nom: 'Super U', rue: '12 Rue de la Bétonnière', cp: '35000', ville: 'Rennes' }];
    const c = confiancePoint(ss), n = nomDuPoint(ss, { transporteur: 'chronopost', nomTransporteur: nt });
    dit(c.etat === 'sur', 'C3b deux sources au même code postal et même rue ⇒ « sûr »', c.etat);
    dit(n.titre === 'Super U' && !n.repli, 'C3b le nom d’enseigne de l’autre source, jamais la rue', n.titre); }
  // CAS 4 — un « au point » ancien, puis le transporteur dit fini.
  { const e = etatColisVerifie([{ etat: 'au_point', at: MAINTENANT - 21 * JOUR, lu: MAINTENANT - 21 * JOUR }, { etat: 'fini', at: MAINTENANT - 20 * JOUR }], { maintenant: MAINTENANT });
    dit(e.statut === 'fini', 'C4 « au point » ancien + « fini » du transporteur ⇒ fini (plus à retirer)', e.statut);
    const e2 = etatColisVerifie([{ etat: 'fini', at: null }, { etat: 'au_point', at: MAINTENANT - JOUR, lu: MAINTENANT }], { maintenant: MAINTENANT });
    dit(e2.statut === 'fini', 'C4b un retrait non daté gagne aussi (un retiré reste retiré)', e2.statut); }
  // CAS 5 — un point qu'aucune donnée du transporteur ne confirme.
  { const c = confiancePoint([{ source: 'email', nom: 'Bar des Amis', cp: '29000', ville: 'Quimper' }]);
    dit(c.etat !== 'sur', 'C5 jamais vu chez le transporteur ⇒ jamais « sûr »', c.etat);
    dit(confiancePoint([]).etat === 'pas_su', 'C5b aucune source ⇒ « pas su »'); }
  // Fraîcheur.
  { const e = etatColisVerifie([{ etat: 'au_point', at: MAINTENANT - 21 * JOUR, lu: MAINTENANT - 21 * JOUR }], { maintenant: MAINTENANT, gardeJ: 7 });
    dit(e.statut === 'a_verifier' && e.fiab === 'perime' && e.ageJ === 21, 'F1 « au point » lu il y a 21 j ⇒ « à vérifier », périmé, l’âge dit', JSON.stringify(e));
    const f = etatColisVerifie([{ etat: 'au_point', at: MAINTENANT - 9 * JOUR, lu: MAINTENANT - 3600000 }], { maintenant: MAINTENANT, gardeJ: 10 });
    dit(f.statut === 'a_retirer', 'F2 une lecture fraîche qui dit encore « au point » ⇒ à retirer', f.statut);
    const g = etatColisVerifie([{ etat: 'au_point', at: MAINTENANT - 3 * JOUR }, { etat: 'retour', at: MAINTENANT - JOUR }], { maintenant: MAINTENANT });
    dit(g.statut === 'reparti', 'F3 un retour après l’arrivée ⇒ reparti', g.statut);
    const h = etatColisVerifie([{ etat: 'au_point', at: MAINTENANT - 3 * JOUR }, { etat: 'en_route', at: MAINTENANT - JOUR }], { maintenant: MAINTENANT });
    dit(h.statut === 'a_verifier', 'F4 « en route » après « au point » ⇒ à vérifier', h.statut);
    dit(etatColisVerifie([], { maintenant: MAINTENANT }).statut === 'a_verifier', 'F5 aucune preuve d’arrivée ⇒ jamais « à retirer »');
    dit(verifierPoint({ etats: [{ etat: 'au_point', lu: MAINTENANT - 30 * JOUR }] }, { maintenant: MAINTENANT }).afficher === false, 'F6 périmé ⇒ pas affiché « à retirer »'); }

  // ── 2. Branchement : le titre des points de « À retirer » (exécuté). ──
  try {
    const R = await import(pathToFileURL(path.join(RACINE, 'src/relaisColis.js')).href);
    const r = R.pointsARetirer({ colis: [
      { id: 'a', nom: "Parc D'Activité le Grand Rigné", adresse: '35830 Betton', transporteur: 'mondialrelay', carrier: 'mondialrelay', status: 'available', code: '111111' },
      { id: 'b', nom: 'Super U', adresse: '12 Rue de la Bétonnière, 35000 Rennes', carrier: 'chronopost', code: '222222' },
      { id: 'c', nom: '4 rue Hoche', adresse: '56000 Vannes', carrier: 'gls', code: '333333' },
    ], verifierTitre: verifierTitrePoint ? (x) => verifierTitrePoint(x) : null });
    const noms = (r.points || []).filter((p) => !p.inconnu).map((p) => p.nom);
    dit(noms.length >= 3, 'B0 trois points', JSON.stringify(noms));
    dit(!noms.some((n) => estUneRue(n) || /Grand Rign|rue Hoche/i.test(n)), 'B1 aucun titre de point n’est une rue', JSON.stringify(noms));
    dit(noms.includes('Super U'), 'B2 l’enseigne reste le titre', JSON.stringify(noms));
    const pa = (r.points || []).find((p) => /Betton/.test(p.nom || '') || /Betton/.test(p.ville || ''));
    dit(!!pa && /Grand Rign/.test(String(pa.rue || pa.adresse || '')), 'B3 la rue lue reste dans l’adresse', pa && JSON.stringify([pa.rue, pa.adresse]));
  } catch (e) { dit(false, 'B0 relaisColis se charge', e.message); }

  // ── 3. Branchement : un achat « au point » lu il y a trop longtemps (la règle de l'étiquette). ──
  const app = sansCommentaires(fs.readFileSync(path.join(RACINE, 'src/App.jsx'), 'utf8'));
  const i = app.indexOf('function etapeAchat(');
  const corps = i >= 0 ? app.slice(i, app.indexOf('\n}\n', i)) : '';
  dit(/luMs/.test(corps.slice(0, 200)), 'E1 etapeAchat reçoit la fraîcheur (`luMs`)');
  const iv = corps.indexOf('etatColisVerifie('), ir = corps.search(/label: 'À retirer'/);
  dit(iv > 0 && ir > iv, 'E2 la fraîcheur est jugée AVANT « À retirer »');
  const cpt = sansCommentaires(fs.readFileSync(path.join(RACINE, 'src/ecrans/Comptabilite.jsx'), 'utf8'));
  dit(/const achatStage = \(o, tk\) => etapeAchat\([^\n]*luMs:\s*luAuPointDe\(o\)/.test(cpt), 'E3 la liste d’Achats passe la lecture de SON compte / de SES n° (`luAuPointDe`)');
  dit(/pointsARetirer\(\{[^\n]*verifierTitre:\s*verifierTitreEcran/.test(cpt), 'E5 l’écran passe la vérification du titre à `pointsARetirer`');
  dit(/sourcesPoint:\s*sourcesPointDe\(x\)/.test(cpt), 'E4 les points de « À retirer » reçoivent la source du transporteur (par SON n°)');

  // ── 4. Aucun itinéraire dans Achats (19 déc., Julien : « pas un lien vers l'itinéraire »), le transporteur une fois, le nom vérifié. ──
  const lireSrc = (f) => { try { return sansCommentaires(fs.readFileSync(path.join(RACINE, f), 'utf8')); } catch (_) { return null; } };
  const SURFACES = ['src/natif/ArriveA.jsx', 'src/natif/ArriveAFiche.jsx', 'src/natif/ecrans/AchatsSuivi.jsx', 'src/natif/ecrans/AchatsV3.jsx', 'src/ventes/AchatsVerre.jsx', 'src/natif/RetraitsPoints.jsx'];
  for (const f of SURFACES) {
    const t = lireSrc(f); if (t == null) { dit(false, 'I1 ' + f + ' existe'); continue; }
    dit(!/itineraireDestination\(|lienItineraire\(|data-aa-action="itineraire"|data-va-itineraire|maps\.apple\.com|google\.com\/maps/.test(t), 'I1 aucun itinéraire rendu dans ' + f);
  }
  // (20 déc., reprise) Le même refus hors des écrans d'Achats : les cartes « À retirer » (CarteRelais), l'alerte « point changé »
  // (AlerteRelaisChange) et la liste des points de Comptabilité n'ont plus aucun lien de trajet.
  for (const f of ['src/CarteRelais.jsx', 'src/AlerteRelaisChange.jsx', 'src/ecrans/Comptabilite.jsx']) {
    const t = lireSrc(f); if (t == null) { dit(false, 'I1b ' + f + ' existe'); continue; }
    dit(!/lienItineraire\(|itineraireDestination\(|data-relais-itineraire|data-relais-change-itineraire|maps\.apple\.com|google\.com\/maps|retraits\.v\.itineraire/.test(t), 'I1b aucun itinéraire rendu dans ' + f);
  }
  // (22 déc., retrait-lieu-exact) EXCEPTION DEMANDÉE le 22 déc. (« chaque carte de retrait montre le lieu exact, avec un bouton
  // Itinéraire ») : UN seul chemin, l'en-tête d'un point « À retirer » d'Achats (`LieuDuPoint`), son lien bâti par src/colis/lieuExact.js
  // (adresse LUE exigée). Partout ailleurs le refus du 19 déc. tient (I1, I1b). À retirer si Julien confirme le refus du 19 déc.
  { const av = lireSrc('src/natif/ecrans/AchatsV3.jsx') || '', le = lireSrc('src/colis/lieuExact.js') || '';
    dit((av.match(/data-av-itineraire=/g) || []).length === 1 && /lieuExactDuPoint\(/.test(av) && /export function lienItineraireLieu\(/.test(le) && /adresseLue \?/.test(le) && /export function lienItineraireNomVille\(/.test(le) && /ecartsDuPoint\(g\)\.some/.test(le),
      'I1c une seule exception : « Itinéraire » sur l’en-tête d’un point à retirer (src/colis/lieuExact.js : adresse lue, ou commerce + ville lus sans ambiguïté — 23 déc.)'); }
  // (26 déc., cartes du téléphone) SECONDE EXCEPTION, demandée avec le point d'arrivée d'un achat en route : le lien de SON point, bâti par
  // `itineraireDestination` (adresse LUE exigée, jamais un domicile), à un seul endroit (src/natif/ecrans/AchatsTel.jsx `Itineraire`).
  { const at = lireSrc('src/natif/ecrans/AchatsTel.jsx') || '', ar = lireSrc('src/achats/arriveeAchat.js') || '';
    dit((at.match(/data-av-itineraire=/g) || []).length === 1 && /x\.sorte !== 'domicile' && x\.rue \? itineraireDestination\(/.test(ar), 'I1d « Itinéraire » d’un achat en route : son point, adresse lue, un seul endroit'); }
  const rp = lireSrc('src/natif/RetraitsPoints.jsx') || '';
  dit((rp.match(/const lien = '';/g) || []).length >= 2, 'I1 les cartes de points n’ont aucun lien de trajet');
  const su = lireSrc('src/natif/ecrans/AchatsSuivi.jsx') || '';
  dit(/\{l\.suivi \? <div className="ak-carte" data-ak-carte-transporteur/.test(su) && !/l\.transporteur\.nom\) \|\| '—'/.test(su), 'I2 la carte du transporteur seulement avec un n° (jamais une carte « — » seule)');
  dit(/sansTransporteur=\{!!l\.suivi\}/.test(su), 'I2 « Arrive à » ne redit pas le transporteur de la carte du suivi');
  const aa = lireSrc('src/natif/ArriveA.jsx') || '';
  dit(/nomDuPoint\(/.test(aa) && /const nomVu = domicile \? tr\('aa\.domicile'\) : \(nv && nv\.titre\)/.test(aa), 'I3 le nom de « Arrive à » passe la vérification du point (jamais une rue en titre)');
  dit(/domicile \? null : <div className="n-aa-actions">/.test(aa), 'I4 à domicile : « À ton adresse », aucun geste');

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
