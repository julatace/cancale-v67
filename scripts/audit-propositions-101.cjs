// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT — PROPOSITIONS 101, 102, 103, 104, 108, 109, 113 (24 déc. 2026, claude/propositions-101-24dec)
//  EXÉCUTE les vraies règles (modules de src/ et api/_lib/) et relit leur branchement :
//   A 101 le bon colis en deux scans (src/bonColis.js) : OUI / STOP / doute (remise à zéro) / pas su ;
//   B 102 la jumelle présente (src/envoiAlertes.js `jumellesEnvoi`, avec la vraie `memeModele`) : 50 articles identiques,
//         taille LUE des deux côtés, N° connus et différents — une information, jamais une liaison ;
//   C 103 le même acheteur sur deux ventes séparées (`memeAcheteurEnvois`) ;
//   D 104 relire avant d'imprimer (src/relectureImpression.js) : l'état le plus frais gagne, « pas su » ne retire rien,
//         des projections (jamais `select=data`) ;
//   E 108 la même offre sur deux sites (src/offresCroisees.js) : par N° seulement, l'une acceptée ⇒ l'autre en garde ;
//   F 109 l'enchère eBay avec enchérisseurs (api/_lib/ebay-encheres.js, src/offresGarde.js `retenuesEnchere`) : l'annonce
//         Vinted RETENUE, jamais mise dans `items` (« vendue ailleurs ») ;
//   G 113 le prix à vérifier (src/prixAVerifier.js) : baisse lue, pas faite par VRM, sous le mini / ×10 / sous l'achat.
//  `--prouve` : chaque mutation (la règle réaffaiblie, posée dans un fichier voisin) doit rendre l'audit ROUGE.
//  `RACINE_AUDIT=<dossier>` : lancer l'audit sur un autre arbre (le code d'avant : tout est rouge).
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const { pathToFileURL } = require('url');
const RACINE = process.env.RACINE_AUDIT ? path.resolve(process.env.RACINE_AUDIT) : path.join(__dirname, '..');
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').split('\n').map((l) => (/^\s*\/\//.test(l) ? '' : l.replace(/(^|[^:'"`\\])\/\/\s.*$/, '$1'))).join('\n');
const lire = (p) => { try { return fs.readFileSync(path.join(RACINE, p), 'utf8'); } catch (_) { return ''; } };

// Charge un module ; `mut` = { fichier, avant, apres } pose une version AFFAIBLIE dans un fichier voisin (mêmes imports relatifs).
async function charger(rel, mut) {
  const abs = path.join(RACINE, rel);
  if (!fs.existsSync(abs)) throw new Error('absent : ' + rel);
  if (mut && mut.fichier === rel) {
    const src = fs.readFileSync(abs, 'utf8');
    if (!src.includes(mut.avant)) throw new Error('mutation introuvable dans ' + rel + ' : ' + mut.avant.slice(0, 60));
    const voisin = path.join(path.dirname(abs), '.mut-' + Math.random().toString(36).slice(2) + '-' + path.basename(abs));
    fs.writeFileSync(voisin, src.split(mut.avant).join(mut.apres));
    try { return await import(pathToFileURL(voisin).href); } finally { try { fs.unlinkSync(voisin); } catch (_) {} }
  }
  return import(pathToFileURL(abs).href + '?v=' + Math.random());
}

async function verifier(mut = null, muet = false) {
  let ko = 0;
  const dit = (bon, quoi, det) => { if (!bon) ko++; if (!muet || !bon) console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + (typeof det === 'string' ? det : JSON.stringify(det)) : ''}`); };
  const essai = async (quoi, f) => { try { await f(); } catch (e) { dit(false, quoi, e && e.message); } };
  const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };

  // ── A · 101 ──
  await essai('A · src/bonColis.js se charge', async () => {
    const B = await charger('src/bonColis.js', mut);
    const carton = (n) => ({ etat: 'un', trouve: { sorte: 'paire', cle: 'n:' + n, num: n } });
    const vente = (num, tx = '1') => ({ etat: 'un', trouve: { sorte: 'vente', cle: 'v:' + tx, num, suivis: ['X'] } });
    const v = (a, b) => B.verdictBonColis(B.roleScan(a, { cleNum }), B.roleScan(b, { cleNum }), { cleNum });
    dit(v(carton('124'), vente('124')).etat === 'oui', 'A1 carton 124 + vente N°124 ⇒ OUI');
    dit(v(vente('124'), carton('124')).etat === 'oui', 'A2 dans l’autre ordre ⇒ OUI');
    dit(v(carton('87'), vente('124')).etat === 'stop', 'A3 carton 87 + vente N°124 ⇒ STOP', v(carton('87'), vente('124')));
    dit(v(carton('0124'), vente('124')).etat === 'oui', 'A4 « 0124 » = « 124 » (cleNum)');
    dit(v({ etat: 'plusieurs', trouves: [carton('230').trouve, carton('B230').trouve] }, vente('230')).etat === 'doute', 'A5 « 230 » = B230 ou 230 ⇒ doute, jamais tranché');
    dit(v(carton('124'), vente('')).etat === 'pasSu', 'A6 vente sans N° ⇒ pas su (jamais OUI)');
    dit(v(carton('124'), carton('124')).raison === 'deuxCartons', 'A7 deux cartons ⇒ pas su');
    dit(v(carton('124'), { etat: 'plusieurs', trouves: [vente('124', '1').trouve, vente('124', '2').trouve] }).raison === 'plusieursVentes', 'A8 bordereau ambigu ⇒ pas su');
    dit(v(carton('131'), vente('124 · 131')).etat === 'oui', 'A9 vente en lot « 124 · 131 » ⇒ le carton 131 est dedans');
    dit(v({ etat: 'pasReconnu', numero: ['124'] }, vente('124')).etat === 'oui', 'A10 N° tapé qu’aucune fiche ne porte : reste le N° du carton');
    dit(B.roleScan({ etat: 'un', trouve: { sorte: 'achat', cle: 'a:1' } }) === null, 'A11 un achat n’est ni un carton ni un envoi');
  });
  const scan = sansCom(lire('src/ScannerRetrouver.jsx'));
  dit(/roleScan\(r, o\)/.test(scan) && /verdictBonColis\(C\.premier\.role, role, o\)/.test(scan), 'A12 le scanner compare les deux lectures (poser → verdictBonColis)');
  dit(/data-bon-colis-bouton/.test(scan) && /data-bon-colis=\{v\.etat\}/.test(scan), 'A13 le bouton et le verdict sont rendus');

  // ── B · 102 et C · 103 ──
  await essai('B · src/envoiAlertes.js se charge', async () => {
    const E = await charger('src/envoiAlertes.js', mut);
    const marqueDe = (t) => (/nike/i.test(String(t)) ? 'Nike' : /adidas/i.test(String(t)) ? 'Adidas' : '');
    const modeleDe = (t) => (/dunk/i.test(String(t)) ? 'Dunk Low' : /samba/i.test(String(t)) ? 'Samba' : '');
    const o = { marqueDe, modeleDe, cleNum };
    const venteR = { num: '124', titre: 'Nike Dunk Low Panda', taille: '42' };
    const stock = Array.from({ length: 50 }, (_, i) => ({ id: 'a' + i, num: String(200 + i), titre: 'Nike Dunk Low Panda', taille: i === 7 ? '42' : '43' }));
    stock.push({ id: 'x', num: '124', titre: 'Nike Dunk Low Panda', taille: '42' });   // elle-même
    stock.push({ id: 'y', num: '88', titre: 'Adidas Samba OG', taille: '42' });
    stock.push({ id: 'z', num: '89', titre: 'Nike Dunk Low Panda', taille: '' });
    const j = E.jumellesEnvoi(venteR, stock, o);
    dit(JSON.stringify(j) === '["207"]', 'B1 50 identiques : seule la même taille LUE est jumelle (N°207), jamais elle-même ni une autre marque', j);
    dit(E.jumellesEnvoi({ ...venteR, num: '' }, stock, o).length === 0, 'B2 N° de la vente inconnu ⇒ rien (on ne pourrait pas s’exclure)');
    dit(E.jumellesEnvoi({ ...venteR, taille: '' }, stock, o).length === 0, 'B3 taille de la vente inconnue ⇒ rien');
    dit(E.jumellesEnvoi({ ...venteR }, [{ id: 'q', num: '9', titre: 'Nike Dunk Low Panda', taille: '' }], o).length === 0, 'B4 taille de l’autre inconnue ⇒ pas une jumelle');
    const rangs = [{ cle: 'v:1', site: 'vinted', tx: '1', compteCle: 'vinted:5', acheteur: 'lea', num: '124', titre: venteR.titre, taille: '42', notes: [] },
      { cle: 'v:2', site: 'vinted', tx: '2', compteCle: 'vinted:5', acheteur: 'Lea', num: '300', titre: 'Adidas Samba', taille: '40', notes: [] },
      { cle: 'v:3', site: 'vinted', tx: '3', compteCle: 'vinted:6', acheteur: 'lea', num: '301', titre: 'x', taille: '', notes: [] },
      { cle: 'v:4', site: 'vinted', tx: '4', compteCle: 'vinted:5', acheteur: 'max', num: '302', titre: 'x', taille: '', notes: [] },
      { cle: 'v:5', site: 'vinted', tx: '4', compteCle: 'vinted:5', acheteur: 'max', num: '303', titre: 'x', taille: '', notes: [] },
      { cle: 'v:6', site: 'vinted', tx: '6', compteCle: 'vinted:5', acheteur: 'lea', num: '304', titre: 'x', taille: '', depose: true, notes: [] }];
    const m = E.memeAcheteurEnvois(rangs);
    dit(m.get('v:1') === 2 && m.get('v:2') === 2, 'C1 même acheteur, même compte, deux transactions ⇒ 2 colis', [...m.entries()]);
    dit(!m.has('v:3'), 'C2 un autre compte vendeur ne regroupe pas');
    dit(!m.has('v:4') && !m.has('v:5'), 'C3 une même transaction (lot) n’est qu’une vente');
    dit(!m.has('v:6'), 'C4 une vente déposée ne compte plus');
    const R = E.avecAlertesEnvoi(rangs, { stock, marqueDe, modeleDe, cleNum, textes: { jumelle: (n) => 'J' + n.join(','), memeAcheteur: (n) => 'M' + n } });
    dit(R[0].num === '124' && R[0].jumelles.join() === '207' && R[0].notes.some((x) => x.cle === 'jumelle') && R[0].notes.some((x) => x.cle === 'meme-acheteur'), 'B5 la rangée garde SON N° (rien relié) et porte les deux notes');
    dit(R[3] === rangs[3] || !R[3].jumelles, 'B6 une rangée sans alerte reste telle quelle');
  });
  const compta = sansCom(lire('src/ecrans/Comptabilite.jsx'));
  dit(/avecAlertesEnvoi\(rangsEnvoyerBruts\(/.test(compta), 'B7 « À envoyer » passe par avecAlertesEnvoi');
  dit(/texteAlerteEnvoi\(r, false, true\)/.test(sansCom(lire('src/natif/ecrans/Ventes.jsx'))) && /titre=\{tr\('envoi\.jumelle\.titre'\)\}/.test(sansCom(lire('src/natif/ecrans/Ventes.jsx'))) && /texteAlerteEnvoi\(r, true\)/.test(sansCom(lire('src/natif/ecrans/VentesBureau.jsx'))), 'B8 la fiche (et la carte quand la vente n’a pas de N°) le dit au téléphone, la ligne à l’ordinateur');

  // ── D · 104 ──
  await essai('D · src/relectureImpression.js se charge', async () => {
    const D = await charger('src/relectureImpression.js', mut);
    const revenue = (o) => /annul|rembours/i.test(String(o.status || '')) || o.transaction_user_status === 'failed';
    const L = [{ cle: '11', site: 'vinted', uid: '5', tx: '11111111111', num: '124' }, { cle: '12', site: 'vinted', uid: '5', tx: '12222222222', num: '125' }, { cle: 'vc1', site: 'vestiaire' }, { cle: 'x', site: 'vinted', uid: '', tx: '9' }];
    const { cibles, sansIdentite } = D.ciblesRelecture(L);
    dit(cibles.length === 2 && sansIdentite.join() === 'x', 'D1 seules les ventes Vinted à identité complète sont relues');
    const q = D.requetesRelecture(cibles);
    dit(!!q && Object.values(q).every((x) => !/select=data(&|$)/.test(x) && !/select=id,data(&|$)/.test(x)) && /meta->>status/.test(q.transactions) && /data->payload->my_orders/.test(q.listes), 'D2 des projections, jamais select=data', q);
    const liste = (cap, l) => [{ id: 'harvest_5_orders_sold', cap, v: l }];
    let v = D.verdictRelecture(cibles, { transactions: [], listes: liste('2026-12-24T10:00:00Z', [{ transaction_id: 11111111111, status: 'Commande annulée' }, { transaction_id: 12222222222, status: 'Bordereau envoyé' }]), emails: [] }, { revenue });
    dit(v.annulees.map((a) => a.cle).join() === '11' && v.annulees[0].source === 'liste' && !v.pasSu.length, 'D3 la liste relue dit annulée ⇒ retirée', v);
    v = D.verdictRelecture(cibles, { transactions: [{ id: 'harvest_5_txn_12222222222', s: 'Remboursement effectué' }], listes: liste(null, []), emails: [] }, { revenue });
    dit(v.annulees.map((a) => a.cle).join() === '12' && v.annulees[0].source === 'transaction', 'D4 la transaction relue revenue ⇒ retirée');
    v = D.verdictRelecture(cibles, { transactions: [], listes: liste('2026-12-24T08:00:00Z', [{ transaction_id: 11111111111, status: 'Bordereau envoyé' }]), emails: [{ tx: '11111111111', at: '2026-12-24T09:00:00Z', uid: '5' }] }, { revenue });
    dit(v.annulees.map((a) => a.source).join() === 'email', 'D5 l’e-mail d’annulation plus frais que la liste ⇒ retirée');
    v = D.verdictRelecture(cibles, { transactions: [], listes: liste('2026-12-24T10:00:00Z', [{ transaction_id: 11111111111, status: 'Bordereau envoyé' }]), emails: [{ tx: '11111111111', at: '2026-12-24T09:00:00Z', uid: '5' }] }, { revenue });
    dit(v.annulees.length === 0, 'D6 la liste relue APRÈS l’e-mail fait foi ⇒ gardée');
    v = D.verdictRelecture(cibles, { transactions: null, listes: null, emails: null }, { revenue });
    dit(v.annulees.length === 0 && v.pasSu.length === 3, 'D7 rien lu ⇒ rien retiré, et c’est dit (pasSu)');
    v = D.verdictRelecture(cibles, { transactions: [], listes: liste('2026-12-24T10:00:00Z', []), emails: [] }, { revenue });
    dit(v.annulees.length === 0, 'D8 une commande absente de la liste ne prouve rien');
    dit(D.sansAnnulees(L, { annulees: [{ cle: '11' }] }).map((l) => l.cle).join() === '12,vc1,x', 'D9 seule la vente revenue sort du lot');
  });
  dit(/const relireEtatVentes = [\s\S]{0,1500}return verdictRelecture\(cibles/.test(compta) && /const lancerImpression = [\s\S]{0,1500}relireEtatVentes\(choisiesV\)\.then\([\s\S]{0,1200}lancerImpressionLu\(garder/.test(compta), 'D10 « Imprimer » relit AVANT de composer le PDF (lancerImpression → verdictRelecture → lancerImpressionLu)');

  // ── E · 108 ──
  await essai('E · src/offresCroisees.js se charge', async () => {
    const O = await charger('src/offresCroisees.js', mut);
    const L = [{ site: 'vinted', cle: 'v:5:1:9', oid: '9', numero: '124', offre: 70 }, { site: 'vestiaire', cle: 'vc:44', oid: '44', numero: '0124', offre: 80 },
      { site: 'vinted', cle: 'v:5:2:10', oid: '10', numero: '200' }, { site: 'vinted', cle: 'v:5:3:11', oid: '11', numero: '200' }, { site: 'vestiaire', cle: 'vc:45', oid: '45', numero: '' }, { site: 'vinted', cle: 'v:5:4:12', oid: '12', numero: '' },
      { site: 'vinted', cle: 'v:5:5:13', oid: '13', numero: '300' }, { site: 'vinted', cle: 'v:5:6:14', oid: '14', numero: '300' }, { site: 'vestiaire', cle: 'vc:46', oid: '46', numero: '300' }];
    const m = O.croiserOffres(L, { cleNum });
    dit(m.get('v:5:1:9') && m.get('v:5:1:9')[0].site === 'vestiaire' && m.get('vc:44')[0].site === 'vinted', 'E1 même N° sur Vinted et Vestiaire ⇒ chacune voit l’autre');
    dit(!m.has('v:5:2:10') && !m.has('v:5:3:11'), 'E2 deux offres du même site ne se croisent pas');
    dit(!m.has('vc:45') && !m.has('v:5:4:12'), 'E3 sans N° ⇒ croisée avec rien (jamais par le titre)');
    dit(m.get('v:5:5:13') && m.get('v:5:5:13').length === 1 && m.get('v:5:5:13')[0].site === 'vestiaire', 'E3b une offre ne voit que les AUTRES sites');
    dit(O.enGarde(m.get('vc:44'), (oid) => oid === '9') && !O.enGarde(m.get('vc:44'), () => false), 'E4 l’offre Vinted acceptée ⇒ l’offre Vestiaire en garde');
  });
  const agir = sansCom(lire('src/agir/Agir.jsx'));
  dit(/bloque=\{!!gardeSite\}/.test(agir) && /bloque=\{!!gardeSite\}/.test(lire('src/OffresVestiaire.jsx')), 'E5 en garde ⇒ « Accepter » éteint (Vinted et Vestiaire)');
  dit(/poserOffreTranchee\(String\(o\.id\), dernierRef\.current\)/.test(lire('src/OffresVestiaire.jsx')), 'E6 une offre Vestiaire acceptée met l’autre en garde');

  // ── F · 109 ──
  await essai('F · api/_lib/ebay-encheres.js et src/offresGarde.js se chargent', async () => {
    const X = await charger('api/_lib/ebay-encheres.js', mut);
    const G = await charger('src/offresGarde.js', mut);
    const blk = '<ItemID>1</ItemID><ListingType>Chinese</ListingType><SellingStatus><CurrentPrice currencyID="EUR">50.0</CurrentPrice><BidCount>3</BidCount></SellingStatus>';
    const e = X.encheresDeItem(blk);
    dit(e.type === 'Chinese' && e.encheres === 3, 'F1 enchère et 3 enchères lues', e);
    dit(X.encheresDeItem('<ListingType>FixedPriceItem</ListingType>').encheres === null, 'F2 pas de BidCount ⇒ null (pas 0)');
    dit(X.enchereEngagee({ type: 'Chinese', encheres: 0 }) === false && X.enchereEngagee({ type: 'Chinese', encheres: null }) === null && X.enchereEngagee({ type: 'Chinese', encheres: 2 }) === true, 'F3 engagée seulement avec un enchérisseur prouvé');
    const data = { manques: [], annonces: [
      { plateforme: 'eBay', id: 'e1', numero: '124', active: true, type: 'Chinese', encheres: 3 },
      { plateforme: 'eBay', id: 'e2', numero: '125', active: true, type: 'FixedPriceItem', encheres: null },
      { plateforme: 'eBay', id: 'e3', numero: '126', active: true, type: 'Chinese', encheres: 0 },
      { plateforme: 'Vinted', id: '900', numero: '124', active: true }, { plateforme: 'Vinted', id: '901', numero: '125', active: true }, { plateforme: 'Vinted', id: '902', numero: '126', active: true }] };
    const g = G.gardeOffres(data, { lignes: [], ambigus: 0 }, 1000);
    dit(g.retenues && g.retenues['900'] && g.retenues['900'].n === 3 && !g.retenues['901'] && !g.retenues['902'], 'F4 seule l’annonce Vinted de l’enchère avec enchérisseurs est retenue', g.retenues);
    dit(!g.items.includes('900') && G.gardeRefuse(g, '900', 1000) === null, 'F5 retenue ≠ « vendue ailleurs » : `items` inchangé (une extension plus ancienne ne change rien)');
    dit(G.retenueDe(g, '900') && G.retenueDe(g, '901') === null, 'F6 retenueDe dit la retenue d’une annonce');
  });
  dit(/\.\.\.encheresDeItem\(blk\)/.test(sansCom(lire('api/ebay.js'))), 'F7 la liste eBay rangée porte type et enchères (extraireItem)');
  dit(/publierRetenues\(g && g\.retenues\)/.test(compta) && /useRetenue\(item\)/.test(agir), 'F8 la garde publiée, la carte d’offre le dit');

  // ── G · 113 ──
  await essai('G · src/prixAVerifier.js se charge', async () => {
    const P = await charger('src/prixAVerifier.js', mut);
    const J = 86400000, now = 100 * J;
    const journal = { v: 1, a: { '1': [[now - 3 * J, 19000], [now - J, 1900]], '2': [[now - 3 * J, 19000], [now - J, 15000]], '3': [[now - 3 * J, 19000], [now - J, 1900]], '4': [[now - 3 * J, 19000], [now - J, 1900]], '5': [[now - 3 * J, 10000], [now - J, 12000]], '6': [[now - 30 * J, 19000], [now - 20 * J, 1900]], '7': [[now - 3 * J, 10000], [now - J, 7000]] } };
    const ann = (id, prixC) => ({ id, uid: '5', num: 'N' + id, prixC });
    const base = { journal, maintenant: now, miniDe: (id) => (id === '1' ? 6000 : null), achatDe: (id) => (id === '7' ? 8000 : id === '5' ? 15000 : null) };
    const r = P.prixAVerifier({ ...base, annonces: [ann('1', 1900), ann('2', 15000), ann('4', 1800), ann('5', 12000), ann('6', 1900), ann('7', 7000)] });
    const par = Object.fromEntries(r.map((x) => [x.id, x.raisons.join(',')]));
    dit(par['1'] === 'mini,frappe', 'G1 190 € → 19 € avec un mini à 60 € ⇒ sous le mini et ×10', par);
    dit(!('2' in par), 'G2 une baisse ordinaire (190 → 150, ni mini ni achat) ne dit rien');
    dit(!('4' in par), 'G3 le journal ne dit pas le prix affiché ⇒ pas su, rien');
    dit(!('5' in par), 'G4 une hausse ne dit rien (même sous le prix d’achat)');
    dit(!('6' in par), 'G5 au-delà de 14 jours ⇒ rien');
    dit(par['7'] === 'achat', 'G6 sous le prix d’achat ⇒ dit (une information, jamais un plancher)');
    const vrm = [{ item: '1', avant: 190, apres: 19, at: new Date(now - 2 * J).toISOString() }];
    dit(!P.prixAVerifier({ ...base, vrm, annonces: [ann('1', 1900)] }).length, 'G7 une baisse faite par VRM (relue) ne se dit pas');
    dit(!P.prixAVerifier({ ...base, vus: P.marquerVu({}, '1', now - J, now), annonces: [ann('1', 1900)] }).length, 'G8 « C’est voulu » range CETTE baisse');
  });
  const egal = sansCom(lire('src/ecrans/AnnoncesEgalite.jsx'));
  dit(/prixAVerifier\(\{ annonces, journal: load\(CLE_PRIX_LUS/.test(egal) && /aReglerV2=\{<>(?:<RangeePublications\/>)?\{cartePrixAVerifier\}/.test(egal), 'G9 Annonces (l’écran natif) calcule et rend « Prix à vérifier » en tête (téléphone et ordinateur)');
  dit(/geste: 'modifier'/.test(sansCom(lire('src/PrixAVerifier.jsx'))) && /confirmeC: x\.avantC/.test(sansCom(lire('src/PrixAVerifier.jsx'))), 'G10 « Remettre » : commande modifier, SON chiffre confirmé');
  dit(/'vrm_prix_a_verifier_vus'/.test(lire('src/App.jsx')), 'G11 « C’est voulu » suit sur tous ses appareils (SYNC_KEYS)');
  return ko;
}

const MUTATIONS = [
  { fichier: 'src/bonColis.js', avant: "if (!communes.length) return { etat: 'stop'", apres: "if (false) return { etat: 'stop'" },
  { fichier: 'src/bonColis.js', avant: "if (kc.length > 1) return { etat: 'doute'", apres: "if (false) return { etat: 'doute'" },
  { fichier: 'src/bonColis.js', avant: "if (!kv.length) return { etat: 'pasSu', raison: 'sansNum'", apres: "if (false) return { etat: 'pasSu', raison: 'sansNum'" },
  { fichier: 'src/envoiAlertes.js', avant: 'if (!tS || tS !== tV) continue;', apres: 'if (tS && tS !== tV) continue;' },
  { fichier: 'src/envoiAlertes.js', avant: 'if (!kV || !tV) return [];', apres: 'if (!tV) return [];' },
  { fichier: 'src/envoiAlertes.js', avant: "g.set(str(r.tx) || str(r.cle),", apres: "g.set(str(r.cle)," },
  { fichier: 'src/envoiAlertes.js', avant: 'if (!r || r.depose || !str(r.cle)) continue;', apres: 'if (!r || !str(r.cle)) continue;' },
  { fichier: 'src/relectureImpression.js', avant: "if (!source && o && estRevenue(o)) source = 'liste';", apres: '' },
  { fichier: 'src/relectureImpression.js', avant: 'const cap = L ? (capListe.has(str(c.uid)) ? capListe.get(str(c.uid)) : null) : null;', apres: 'const cap = null;' },
  { fichier: 'src/relectureImpression.js', avant: "if (!T) pasSu.push('transactions');", apres: '' },
  { fichier: 'src/offresCroisees.js', avant: '.filter((x) => x.site !== l.site)', apres: '.filter((x) => x !== l)' },
  { fichier: 'src/offresCroisees.js', avant: "if (!l || !str(l.cle) || !str(l.site) || !str(l.numero)) continue;\n    const k = cleNum(l.numero);\n    if (!k) continue;", apres: "if (!l || !str(l.cle) || !str(l.site)) continue;\n    const k = cleNum(l.numero) || 'sans-numero';" },
  { fichier: 'api/_lib/ebay-encheres.js', avant: "encheres: /^\\d{1,6}$/.test(n) ? Number(n) : null", apres: "encheres: Number(n) || 0" },
  { fichier: 'src/offresGarde.js', avant: "a.encheres <= 0) continue;", apres: "a.encheres < 0) continue;" },
  { fichier: 'src/offresGarde.js', avant: 'items: [...items].sort(),', apres: 'items: [...items, ...Object.keys(retenuesEnchere(data))].sort(),' },
  { fichier: 'src/prixAVerifier.js', avant: 'if (faiteParVrm(id, prev, dernier, vrm)) continue;', apres: '' },
  { fichier: 'src/prixAVerifier.js', avant: 'if (entier(it.prixC) == null || dernier[1] !== it.prixC) continue;', apres: '' },
  { fichier: 'src/prixAVerifier.js', avant: 'if (!(dernier[1] < prev[1])) continue;', apres: '' },
  { fichier: 'src/prixAVerifier.js', avant: 'if (r >= 9.5 && r <= 10.5) raisons.push', apres: 'if (r >= 1.1) raisons.push' },
];

(async () => {
  const ko = await verifier();
  if (process.argv.includes('--prouve')) {
    let tues = 0;
    for (const m of MUTATIONS) {
      const k = await verifier(m, true).catch(() => 1);
      if (k > 0) tues++; else console.log('KO  mutation NON détectée : ' + m.fichier + ' · ' + m.avant.slice(0, 70));
    }
    console.log(`\n${tues}/${MUTATIONS.length} mutations rendent l'audit rouge.`);
    if (tues !== MUTATIONS.length) process.exit(1);
  }
  console.log(ko ? `\n${ko} rouge(s).` : '\nTout est vert.');
  process.exit(ko ? 1 : 0);
})();
