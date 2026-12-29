// ════════════════════════════════════════════════════════════════════════
//  AUDIT — VENDUE ⇒ RETIRÉE SEULE DES AUTRES SITES, ET LE GUIDE « RETIRÉE PARTOUT » (9 déc., décision de Julien)
//  « Si tu es sûr que c'est exactement le même article, tu mets en pause sur le bon coin tout seul, tu enlèves sur eBay,
//    ou alors tu mets en pause sur eBay jusqu'à ce qu'on valide. Et après retirer partout, doit être parfaitement fait. »
//  Les VRAIES règles, chargées depuis le dépôt :
//    G  le guide (api/_lib/retrait-guide.js) sur la liste de `listeRetirerPartout` (src/retirerPartout.js) :
//       G1 50 paires au MÊME titre, marque, taille : seule la vente N° 17 a des lignes, et seulement SES annonces (par identité) ;
//       G2 les états sans rien de fait : Leboncoin et eBay « VRM s'en charge », Vestiaire « à toi » ; SON « false » ⇒ « à toi » ;
//       G3 chaque coche vient d'un FAIT relu (registre, journal eBay, lecture « hors ligne ») ; une pause eBay remise ⇒ plus cochée ;
//       G4 SON « C'est fait » est « noté », démenti par une lecture postérieure qui la voit encore en ligne ;
//       G5 PAS SÛR (une autre annonce du N° remise en vente) ⇒ jamais dans `items` (rien d'automatique), « pas sûr » au guide ;
//       G6 pas de liste ⇒ `null` (rien n'est dit, jamais « rien à retirer ») ;
//    E  eBay (api/_lib/ebay-pause.js) : E1 l'option « en rupture » LUE ⇒ quantité 0, jamais la fin ; E2 option lue éteinte ⇒ fin ;
//       E3 option pas sue ⇒ fin (une quantité 0 sans l'option TERMINE l'annonce chez eBay) ; E4 déjà à 0 ⇒ rien n'est renvoyé ;
//       E5 réseau coupé ⇒ « incertain » ; E6 la remise rend SA quantité d'avant, et seulement une pause de VRM ;
//       E7 le réglage : absent ⇒ allumé, « false » ⇒ éteint, pas su ⇒ pas su ; E8 vente annulée ⇒ remise seulement sur une liste
//       complète, une annonce vue, une pause de VRM pas déjà remise ;
//    N  le bilan du serveur (api/_lib/retraits-retard-notif.js) : N1 une fois par vente ; N2 une lecture ratée ⇒ 503, rien
//       d'envoyé ni d'écrit ; N3 le texte dit ce qui est fait et ce qui reste ;
//    X  le VRAI background.js (scripts/_fond-vm.cjs) : X1 aucun réglage posé ⇒ la pause Leboncoin part (allumé par défaut) ;
//       X2 le bilan est demandé UNE fois (5 min d'écart), plus jamais pour un N° déjà dit ; X3 SON « false » ⇒ rien.
//  `--prouve` : chaque mutation doit rougir. Aucune donnée réelle : tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const H = 3600000, MN = 60000;
const MOI = '0c0c0c0c-0000-4000-8000-00000000000c';
const LBC_A = 'aaaaaaaa-1111-4222-8333-444444444444';
const TITRE = 'Nike Dunk Low Panda 42';

async function chargerRegles(mut = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'retirer-auto-'));
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(dir, 'node_modules')); } catch (_) {}
  fs.mkdirSync(path.join(dir, 'api', '_lib'), { recursive: true });
  const lib = path.join(RACINE, 'api', '_lib');
  for (const f of fs.readdirSync(lib)) if (f.endsWith('.js')) { let t = fs.readFileSync(path.join(lib, f), 'utf8'); if (mut[f]) t = mut[f](t); fs.writeFileSync(path.join(dir, 'api', '_lib', f), t); }
  fs.cpSync(path.join(RACINE, 'src'), path.join(dir, 'src'), { recursive: true, filter: (s) => fs.statSync(s).isDirectory() || s.endsWith('.js') });
  for (const f of ['retirerPartout.js']) { let t = fs.readFileSync(path.join(RACINE, 'src', f), 'utf8'); if (mut[f]) t = mut[f](t); fs.writeFileSync(path.join(dir, 'src', f), t); }
  const imp = (p) => import(pathToFileURL(path.join(dir, p)).href);
  return { rp: await imp('src/retirerPartout.js'), g: await imp('api/_lib/retrait-guide.js'), ep: await imp('api/_lib/ebay-pause.js'), nt: await imp('api/_lib/retraits-retard-notif.js'), ow: await imp('api/_lib/owner.js'), dir };
}

// 50 paires au MÊME titre (même marque, même taille) : sur Vinted, Leboncoin et eBay ; Vestiaire pour la N° 17.
const idV = (n) => String(9105000000 + n), idL = (n) => String(2600000000 + n), idE = (n) => String(330000000000 + n);
function donnees({ remise = false } = {}) {
  const numeros = {}, annonces = [], ventes = [];
  for (let n = 1; n <= 50; n++) {
    numeros[idV(n)] = { numero: String(n), accountId: '111' };
    annonces.push({ id: idV(n), numero: String(n), plateforme: 'Vinted', compte: '111', titre: TITRE, taille: '42', active: n !== 17 });
    annonces.push({ id: idL(n), numero: String(n), plateforme: 'Leboncoin', compte: LBC_A, titre: TITRE, active: true, prix: 60 });
    annonces.push({ id: idE(n), numero: String(n), plateforme: 'eBay', compte: 'principal', titre: TITRE, active: true, prix: 62 });
  }
  annonces.push({ id: '71000017', numero: '17', plateforme: 'Vestiaire', compte: '5555', titre: TITRE, active: true });
  // PAS SÛR : une AUTRE annonce Vinted du N° 17 est en ligne (remise en vente ?) — rien d'automatique.
  if (remise) { annonces.push({ id: '9105999917', numero: '17', plateforme: 'Vinted', compte: '111', titre: TITRE, active: true }); }
  ventes.push({ id: idV(17), numero: '17', plateforme: 'Vinted', engagee: true, montant: { amount: '58.00' } });
  return { numeros, annonces, ventes, manques: [], memes: [] };
}

// Une fausse API Trading d'eBay : elle note chaque appel et répond ce qu'on lui dit.
function faussEbay({ rupture = 'true', quantite = 1, vendus = 0, prefOk = true, ecriture = 'ok' } = {}) {
  const appels = [];
  const appel = async (nom, inner) => {
    appels.push({ nom, inner });
    if (nom === 'GetUserPreferences') return prefOk ? { ok: true, xml: `<OutOfStockControlPreference>${rupture}</OutOfStockControlPreference>` } : { ok: false, status: 500 };
    if (nom === 'GetItem') return { ok: true, xml: `<Item><Quantity>${quantite}</Quantity><SellingStatus><QuantitySold>${vendus}</QuantitySold></SellingStatus></Item>` };
    if (ecriture === 'reseau') return { ok: false, status: 0 };
    if (ecriture === 'refus') return { ok: false, status: 200, ack: 'Failure', err: 'refusé' };
    return { ok: true, xml: '<EndTime>2026-12-09T10:00:00.000Z</EndTime>', ack: 'Success' };
  };
  return { appel, appels };
}

function fond({ liste, reglage, store = {}, items, src = BG, dits = [] }) {
  const st = Object.assign({ vrmSession: { access_token: 'jeton.vrm.banc', refresh_token: 'rt', expires_at: Date.now() + H, user_id: MOI, email: 'banc@exemple.fr' }, vrmCloisonne: true }, store);
  const page = { modele: '/compte/part/mes-annonces', recherche: '' };
  st.vrmLbcUi = {};
  for (const q of ['pause', 'reprise']) st.vrmLbcUi[q] = { etapes: [{ sig: { tag: 'button', attrs: { 'aria-label': 'Plus' } }, portee: 'ligne' }, { sig: { tag: 'button', attrs: {}, mot: 'Confirmer' }, portee: 'page' }], page };
  const onglets = [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }, { id: 8, url: 'https://www.leboncoin.fr/compte/part/mes-annonces', status: 'complete' }];
  st.vrmLbcTransport = { 8: { source: 'prive', compte: 'lbc-account:' + LBC_A, at: Date.now() } };
  const lignes = { main: { vrm_retirer_partout: liste, vrm_securite_comptes: { plateformes: { leboncoin: { repos: { actif: false } } } } }, lbc_listings: { items } };
  if (reglage !== undefined) lignes.vrm_reglages_auto = { v: 1, at: Date.now(), par: 'extension', cles: { vrm_retirer_partout_reglage: Object.assign({ v: 1 }, reglage) } };
  const f = faireFond({ src, lignes, store: st, onglets, vrm: async (e) => (/\/api\/push/.test(e.url) ? { status: 200, body: { ok: true, envoye: false, n: 0, dits } } : null) });
  const gestes = [];
  f.ctx.gesteLbcInterface = async (quoi, compte, url, ordre) => { gestes.push({ quoi, id: ordre && ordre.id }); return { rep: { ok: true, statut: 200, geste: true, confirme: true } }; };
  return { f, gestes };
}
const itemsLbc = () => { const it = {}; for (let n = 1; n <= 50; n++) it[idL(n)] = { id: idL(n), subject: TITRE, status: 'active', account: 'lbc-account:' + LBC_A }; return it; };
const bilans = (f) => f.j.vrmApi.filter((x) => x.corps && x.corps.action === 'retraits' && x.corps.bilan === true);

async function controles({ mut = {}, src = BG } = {}) {
  const res = [];
  const dit = (ok, m, d) => res.push({ ok: !!ok, m, d: d == null ? '' : (typeof d === 'string' ? d : JSON.stringify(d).slice(0, 600)) });
  let R;
  try { R = await chargerRegles(mut); } catch (e) { dit(false, 'les règles se chargent (src/retirerPartout.js, api/_lib/retrait-guide.js, api/_lib/ebay-pause.js)', String(e && e.message)); return res; }
  try {
    const t0 = Date.now();
    const liste = R.rp.listeRetirerPartout(donnees(), t0 - MN);
    const guide = (o = {}) => R.g.guideRetraits(Object.assign({ liste, registre: {}, masquees: {}, ebay: {}, marques: {}, reglage: {} }, o));
    const ligne = (gd, site) => ((gd && gd[0] && gd[0].lignes) || []).find((l) => l.site === site);
    // G1 — 50 paires identiques : une vente, SES annonces.
    const g1 = guide();
    const sites1 = g1 && g1.length === 1 ? g1[0].lignes.map((l) => l.site + ':' + l.id).sort() : null;
    dit(g1 && g1.length === 1 && g1[0].num === '17' && JSON.stringify(sites1) === JSON.stringify([`ebay:${idE(17)}`, `leboncoin:${idL(17)}`, 'vestiaire:71000017'].sort()) && g1[0].venteC === 5800 && g1[0].venduSur === 'Vinted',
      'G1 50 paires au même titre, marque, taille : seule la vente N° 17 (58 €) a des lignes, et seulement SES 3 annonces (par identité)', g1);
    // G9 (11 déc., Julien : « la feuille retirée partout doit vraiment suivre le numéro […] eBay, Leboncoin, Vestiaire ») Vendue sur
    // N'IMPORTE quel site : la feuille du N° liste TOUS les autres sites où ce N° est relié par identité (Vinted compris, masquée
    // par l'extension), jamais celui de la vente ; Vestiaire reste « à toi » (aucun geste appris pour lui).
    for (const site of ['Leboncoin', 'eBay', 'Vestiaire']) {
      const T9 = 'Nike Dunk Low Panda 42', ids9 = { Vinted: '9105000023', Leboncoin: '2600000023', eBay: '330000000023', Vestiaire: '71000023' }, cle9 = { Vinted: 'vinted', Leboncoin: 'leboncoin', eBay: 'ebay', Vestiaire: 'vestiaire' };
      const ann9 = [{ id: ids9.Vinted, numero: '23', plateforme: 'Vinted', compte: '111', titre: T9, taille: '42', active: true }, { id: ids9.Leboncoin, numero: '23', plateforme: 'Leboncoin', compte: LBC_A, titre: T9, active: true, prix: 60 },
        { id: ids9.eBay, numero: '23', plateforme: 'eBay', compte: 'principal', titre: T9, active: true, prix: 62 }, { id: ids9.Vestiaire, numero: '23', plateforme: 'Vestiaire', compte: '5555', titre: T9, active: true },
        // une AUTRE paire au même titre (N° 24) : jamais dans la feuille du N° 23 (§5)
        { id: '2600000024', numero: '24', plateforme: 'Leboncoin', compte: LBC_A, titre: T9, active: true, prix: 60 }];
      const l9 = R.rp.listeRetirerPartout({ numeros: { [ids9.Vinted]: { numero: '23', accountId: '111' } }, annonces: ann9, ventes: [{ id: ids9[site], numero: '23', plateforme: site, engagee: true, montant: { amount: '60.00' } }], manques: [], memes: [] }, t0 - MN);
      const g9 = R.g.guideRetraits({ liste: l9, registre: {}, masquees: {}, ebay: {}, marques: {}, reglage: {} });
      const attendus = ['Vinted', 'Leboncoin', 'eBay', 'Vestiaire'].filter((x) => x !== site).map((x) => cle9[x] + ':' + ids9[x]).sort();
      const vus9 = g9 && g9.length === 1 ? g9[0].lignes.map((x) => x.site + ':' + x.id).sort() : null;
      const vc9 = g9 && g9[0] && g9[0].lignes.find((x) => x.site === 'vestiaire');
      dit(g9 && g9.length === 1 && g9[0].num === '23' && g9[0].venduSur === site && JSON.stringify(vus9) === JSON.stringify(attendus) && (site === 'Vestiaire' || (vc9 && vc9.etat === 'aToi')),
        `G9 vendue sur ${site} ⇒ la feuille du N° 23 liste TOUS les autres sites (${attendus.map((x) => x.split(':')[0]).join(', ')}), Vestiaire « à toi »`, { vus9, attendus, vc9 });
    }
    // G2 — rien de fait.
    const lb = ligne(g1, 'leboncoin'), eb = ligne(g1, 'ebay'), vc = ligne(g1, 'vestiaire');
    dit(lb && lb.etat === 'aFaire' && lb.vrm === true && eb && eb.etat === 'aFaire' && eb.vrm === true && vc && vc.etat === 'aToi' && vc.raison === 'vestiaire' && g1[0].fait === 0 && !g1[0].fini,
      'G2 rien de fait : Leboncoin et eBay « VRM s’en charge » (allumés par défaut), Vestiaire « à toi », 0 sur 3', g1[0] && g1[0].lignes);
    const g2b = guide({ reglage: { leboncoin: false } });
    dit(ligne(g2b, 'leboncoin').etat === 'aToi' && ligne(g2b, 'leboncoin').raison === 'eteint', 'G2b SON « false » Leboncoin ⇒ « à toi », la raison dite', ligne(g2b, 'leboncoin'));
    // G3 — les coches viennent des faits.
    const regFait = { [`leboncoin:${idL(17)}`]: { etat: 'retiree' } };
    const g3 = guide({ registre: regFait, ebay: { [idE(17)]: { itemId: idE(17), mode: 'pause', at: t0 } } });
    dit(ligne(g3, 'leboncoin').etat === 'vu' && ligne(g3, 'leboncoin').mot === 'pause' && ligne(g3, 'ebay').etat === 'vu' && ligne(g3, 'ebay').mot === 'pause' && g3[0].fait === 2 && !g3[0].fini,
      'G3 Leboncoin coché par le registre (mise en pause), eBay par SON journal (en pause), 2 sur 3', g3[0] && g3[0].lignes);
    const g3b = guide({ registre: { [`leboncoin:${idL(17)}`]: { etat: 'envoye' } }, ebay: { [idE(17)]: { itemId: idE(17), mode: 'pause', at: t0, remisAt: t0 + 1 } } });
    dit(ligne(g3b, 'leboncoin').etat === 'verifier' && ligne(g3b, 'ebay').etat !== 'vu', 'G3b « envoyé » sans constat n’est PAS coché ; une pause eBay remise n’est plus cochée', g3b[0] && g3b[0].lignes);
    const lFin = R.rp.listeRetirerPartout(Object.assign(donnees(), {}), t0 - MN);
    for (const x of lFin.items) if (x.site === 'vestiaire') x.enLigne = false;
    const g3c = R.g.guideRetraits({ liste: lFin, registre: regFait, masquees: {}, ebay: { [idE(17)]: { itemId: idE(17), mode: 'fin', at: t0 } }, marques: {}, reglage: {} });
    dit(g3c && g3c[0].fini === true && g3c[0].fait === 3 && ligne(g3c, 'ebay').mot === 'terminee', 'G3c tout constaté (Vestiaire lu hors ligne, eBay terminée) ⇒ « Retirée partout »', g3c && g3c[0]);
    // G4 — SON « C'est fait ».
    const cm = R.g.cleMarque('vestiaire', vc.compte, vc.id);
    const g4 = guide({ marques: { [cm]: { at: t0 } } });
    dit(ligne(g4, 'vestiaire').etat === 'note', 'G4 SON « C’est fait » ⇒ « noté, VRM vérifie » (pas coché)', ligne(g4, 'vestiaire'));
    const lLu = R.rp.listeRetirerPartout(donnees(), t0 - MN);
    for (const x of lLu.items) if (x.site === 'vestiaire') x.lu = t0 + 10 * MN;
    const g4b = R.g.guideRetraits({ liste: lLu, registre: {}, masquees: {}, ebay: {}, marques: { [cm]: { at: t0 } }, reglage: {} });
    dit(ligne(g4b, 'vestiaire').etat === 'aToi' && ligne(g4b, 'vestiaire').raison === 'encore', 'G4b une lecture POSTÉRIEURE la voit encore en ligne ⇒ « à toi », démenti dit', ligne(g4b, 'vestiaire'));
    // G5 — pas sûr.
    const l5 = R.rp.listeRetirerPartout(donnees({ remise: true }), t0 - MN);
    const g5 = R.g.guideRetraits({ liste: l5, registre: {}, masquees: {}, ebay: {}, marques: {}, reglage: {} });
    dit(l5.items.filter((x) => x.num === '17').length === 0 && (l5.pasSurs || []).some((x) => x.site === 'leboncoin' && x.id === idL(17)) && ligne(g5, 'leboncoin') && ligne(g5, 'leboncoin').etat === 'pasSur' && g5[0].lignes.every((l) => l.etat !== 'aFaire'),
      'G5 PAS SÛR (une autre annonce du N° 17 en ligne) ⇒ hors de `items` (aucune extension n’y touche), « pas sûr » au guide, rien « VRM s’en charge »', { items: l5.items, pasSurs: l5.pasSurs, g: g5 && g5[0] && g5[0].lignes });
    // G6 — pas de liste.
    dit(R.g.guideRetraits({ liste: null }) === null && R.g.guideRetraits({ liste: { items: 'x' } }) === null, 'G6 pas de liste (ou illisible) ⇒ null : rien n’est dit');

    // E — eBay.
    const e1 = faussEbay({ rupture: 'true', quantite: 1 });
    const r1 = await R.ep.retirerOuPauser(e1.appel, idE(17));
    dit(r1.ok && r1.mode === 'pause' && r1.quantiteAvant === 1 && e1.appels.some((a) => a.nom === 'ReviseInventoryStatus' && /<Quantity>0<\/Quantity>/.test(a.inner)) && !e1.appels.some((a) => a.nom === 'EndFixedPriceItem'),
      'E1 option « en rupture » LUE ⇒ quantité 0 (en pause jusqu’à SON accord), jamais la fin', { r1, appels: e1.appels.map((a) => a.nom) });
    const e2 = faussEbay({ rupture: 'false' });
    const r2 = await R.ep.retirerOuPauser(e2.appel, idE(17), { xmlItem: '<Item><Quantity>1</Quantity><SellingStatus><QuantitySold>0</QuantitySold></SellingStatus></Item>' });
    dit(r2.ok && r2.mode === 'fin' && e2.appels.some((a) => a.nom === 'EndFixedPriceItem') && !e2.appels.some((a) => a.nom === 'ReviseInventoryStatus'), 'E2 option lue éteinte ⇒ fin de l’annonce', e2.appels.map((a) => a.nom));
    const e3 = faussEbay({ prefOk: false });
    const r3 = await R.ep.retirerOuPauser(e3.appel, idE(17), { xmlItem: '<Item><Quantity>1</Quantity><SellingStatus><QuantitySold>0</QuantitySold></SellingStatus></Item>' });
    dit(r3.mode === 'fin' && r3.rupture === null && !e3.appels.some((a) => a.nom === 'ReviseInventoryStatus'), 'E3 option pas sue ⇒ fin (une quantité 0 sans l’option terminerait l’annonce chez eBay)', e3.appels.map((a) => a.nom));
    const e4 = faussEbay({ rupture: 'true', quantite: 0 });
    const r4 = await R.ep.retirerOuPauser(e4.appel, idE(17));
    dit(r4.ok && r4.deja === true && !e4.appels.some((a) => a.nom === 'ReviseInventoryStatus' || a.nom === 'EndFixedPriceItem'), 'E4 déjà à 0 ⇒ rien n’est renvoyé (jamais terminée pour ça)', e4.appels.map((a) => a.nom));
    const e4b = faussEbay({ rupture: 'true', quantite: 3, vendus: 1 });
    const r4b = await R.ep.retirerOuPauser(e4b.appel, idE(17));
    dit(r4b.mode === 'fin', 'E4b une annonce qui a déjà vendu (quantité ambiguë) ⇒ fin, jamais une quantité devinée', r4b);
    const e5 = faussEbay({ rupture: 'true', ecriture: 'reseau' });
    const r5 = await R.ep.retirerOuPauser(e5.appel, idE(17));
    dit(r5.ok === false && r5.incertain === true, 'E5 réseau coupé pendant l’écriture ⇒ « incertain », jamais « fait »', r5);
    const e6 = faussEbay();
    const r6 = await R.ep.remettreQuantite(e6.appel, idE(17), { mode: 'pause', quantiteAvant: 2 });
    const r6b = await R.ep.remettreQuantite(e6.appel, idE(17), { mode: 'fin' });
    dit(r6.ok && r6.quantite === 2 && /<Quantity>2<\/Quantity>/.test(e6.appels[0].inner) && r6b.ok === false && e6.appels.length === 1, 'E6 la remise rend SA quantité d’avant, et seulement une pause de VRM', { r6, r6b });
    dit(R.ep.retraitEbayAllume(undefined) === undefined && R.ep.retraitEbayAllume('') === true && R.ep.retraitEbayAllume('true') === true && R.ep.retraitEbayAllume('false') === false && R.ep.retraitEbayAllume(false) === false,
      'E7 réglage eBay : absent ⇒ allumé, SON « false » ⇒ éteint, pas su ⇒ pas su');
    const journal = { [idE(17)]: { itemId: idE(17), mode: 'pause', quantiteAvant: 1, at: t0 }, [idE(18)]: { itemId: idE(18), mode: 'pause', remisAt: t0 }, [idE(19)]: { itemId: idE(19), mode: 'fin' } };
    const annulee = R.rp.listeRetirerPartout(Object.assign(donnees(), { ventes: [] }), t0);
    const vues = { [idE(17)]: 'principal', [idE(18)]: 'principal', [idE(19)]: 'principal' };
    const a8 = R.g.aRemettreEbay({ journal, liste: annulee, vues });
    const a8b = R.g.aRemettreEbay({ journal, liste: Object.assign({}, annulee, { complet: false }), vues });
    const a8c = R.g.aRemettreEbay({ journal, liste: annulee, vues: {} });
    const a8d = R.g.aRemettreEbay({ journal, liste, vues });
    dit(a8.length === 1 && a8[0].itemId === idE(17) && a8b.length === 0 && a8c.length === 0 && a8d.length === 0 && R.g.aRemettreEbay({ journal: null, liste: annulee, vues }).length === 0,
      'E8 vente annulée ⇒ remise de LA pause de VRM ; liste pas complète, annonce pas vue, encore vendue, journal illisible ⇒ rien', { a8, a8b, a8c, a8d });

    // N — le bilan du serveur.
    process.env.SUPABASE_SERVICE_KEY = 'cle-de-banc';
    const servir = (o) => {
      const j = { ecrits: [], lus: [] };
      globalThis.fetch = async (url, opts = {}) => {
        const u = String(url);
        const rep = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body), headers: { get: () => null } });
        if ((opts.method || 'GET') === 'POST' && /app_data\?on_conflict/.test(u)) { j.ecrits.push(JSON.parse(opts.body)); return rep(201, null); }
        j.lus.push(u);
        if (/id=eq\.main/.test(u) && /vrm_retirer_partout/.test(u)) return o.mainKo ? rep(500, {}) : rep(200, [{ l: o.liste, mk: {}, rg: {}, ea: null }]);
        if (/vrm_retraits_partout/.test(u)) return rep(200, [{ items: o.registre || {} }]);
        if (/vinted_masquees_vrm/.test(u)) return rep(200, [{ items: {} }]);
        if (/ebay_retraits_auto/.test(u)) return rep(200, [{ id: 'ebay_retraits_auto', items: o.ebay || [] }]);
        if (/vrm_retraits_bilans/.test(u)) return rep(200, o.dits ? [{ items: o.dits }] : []);
        return rep(200, []);
      };
      return j;
    };
    const bil = (s) => s.ecrits.flat().filter((x) => x && x.id === 'vrm_retraits_bilans');
    const avec = (fn) => R.ow.contexteVendeur.run({ owner: MOI }, fn);
    const ebayPause = [{ itemId: idE(17), mode: 'pause', at: t0 }];
    const regL = { [`leboncoin:${idL(17)}`]: { etat: 'retiree', depuis: t0 - 5 * MN } };
    const s1 = servir({ liste, registre: regL, ebay: ebayPause });
    const n1 = await avec(() => R.nt.notifierRetraitsBilan({ maintenant: t0 }));
    const s1b = servir({ liste, registre: regL, ebay: ebayPause, dits: { 17: t0 } });
    const n1b = await avec(() => R.nt.notifierRetraitsBilan({ maintenant: t0 + MN }));
    dit(n1.status === 200 && n1.n === 1 && (n1.dits || []).includes('17') && bil(s1).length === 1 && bil(s1)[0].data.items['17'] === t0
      && n1b.status === 200 && n1b.n === 0 && bil(s1b).length === 0 && (n1b.dits || []).includes('17'),
      'N1 le bilan de la vente N° 17 est noté puis dit UNE fois ; déjà dit ⇒ rien de neuf, rendu « dit »', { n1, n1b, ecrits: s1.ecrits.length });
    const s2 = servir({ mainKo: true, liste });
    const n2 = await avec(() => R.nt.notifierRetraitsBilan({ maintenant: t0 }));
    dit(n2.status === 503 && s2.ecrits.length === 0 && bil(s2).length === 0, 'N2 une lecture ratée ⇒ 503, rien d’écrit ni d’envoyé', n2);
    const g7 = R.g.guideRetraits({ liste, registre: regL, masquees: {}, ebay: R.g.journalEbayParId(ebayPause), marques: {}, reglage: {} });
    const tx = R.g.texteBilan(g7[0]);
    dit(tx && /Vendu sur Vinted/.test(tx.title) && /retiré sur Leboncoin, eBay/.test(tx.body) && /reste à faire : Vestiaire/.test(tx.body) && !/Vendue|retirée|Retirée/.test(tx.title + tx.body), 'N3 « Vendu sur Vinted · retiré sur Leboncoin, eBay · reste à faire : Vestiaire » (29 déc. : le mot « article », masculin)', tx);
    // N3b (29 déc., revue api) la même vente rédigée dans la langue du vendeur (sorte `retraitBilan`) : en anglais, aucun mot français.
    { const RD = await import(path.join(RACINE, 'api/_lib/notif-redaction.js')).catch(() => null);
      const en = RD && tx && tx.redaction ? RD.rediger(tx.redaction, { langue: 'en' }) : null;
      dit(en && /Sold on Vinted/.test(en.title) && /removed from Leboncoin, eBay/.test(en.body) && !/retir|Vendu|reste/.test(en.title + en.body), 'N3t le bilan porte sa rédaction : traduit (anglais) avec les mêmes faits', en); }
    const s3 = servir({ liste, registre: {}, ebay: [] });
    const n3 = await avec(() => R.nt.notifierRetraitsBilan({ maintenant: t0 }));
    dit(n3.status === 200 && n3.n === 0 && bil(s3).length === 0, 'N3b rien de fait, retrait encore en cours (< 30 min) ⇒ pas de bilan', n3);

    // X — le vrai fond.
    const lv = R.rp.listeRetirerPartout(donnees(), Date.now() - MN);
    const x1 = fond({ src, liste: lv, reglage: undefined, items: itemsLbc() });
    await x1.f.ctx.retirerPartoutTick('banc');
    dit(x1.gestes.length === 1 && x1.gestes[0].quoi === 'pause' && x1.gestes[0].id === idL(17), 'X1 aucun réglage posé ⇒ la pause Leboncoin de la N° 17 part seule (allumé par défaut)', x1.gestes);
    await new Promise((r) => setTimeout(r, 30));
    const nb1 = bilans(x1.f).length;
    await x1.f.ctx.retirerPartoutTick('banc');
    await new Promise((r) => setTimeout(r, 30));
    dit(nb1 === 1 && bilans(x1.f).length === 1 && Object.keys(bilans(x1.f)[0].corps).sort().join() === 'action,bilan', 'X2 le bilan est demandé UNE fois (rien d’autre dans le corps), pas au passage suivant', { nb1, n: bilans(x1.f).length });
    const x2 = fond({ src, liste: lv, reglage: undefined, items: itemsLbc(), store: { vrmRpBilan: { at: Date.now() - H, dits: { 17: Date.now() - H } } } });
    await x2.f.ctx.retirerPartoutTick('banc');
    await new Promise((r) => setTimeout(r, 30));
    dit(bilans(x2.f).length === 0, 'X2b un N° déjà dit ⇒ le serveur n’est plus appelé pour lui', bilans(x2.f).length);
    const x3 = fond({ src, liste: lv, reglage: { leboncoin: false }, items: itemsLbc() });
    await x3.f.ctx.retirerPartoutTick('banc');
    dit(x3.gestes.length === 0, 'X3 SON « false » ⇒ rien ne part', x3.gestes);
  } catch (e) { dit(false, 'les contrôles ont tourné', String(e && e.stack).slice(0, 500)); }
  finally { try { fs.rmSync(R.dir, { recursive: true, force: true }); } catch (_) {} }
  return res;
}

(async () => {
  const res = await controles();
  for (const r of res) console.log(`${r.ok ? '✅' : '❌'} ${r.m}${r.ok ? '' : ' — ' + r.d}`);
  const rouges = res.filter((r) => !r.ok).length;
  if (process.argv.includes('--prouve')) {
    const remplace = (a, b) => (t) => { if (!t.includes(a)) throw new Error('mutation introuvable : ' + a.slice(0, 70)); return t.split(a).join(b); };
    const MUT = [
      ['pas sûr traité comme sûr (guide)', { 'retrait-guide.js': remplace("if (pasSur) return { etat: 'pasSur', raison: 'pasSur' };", '') }],
      ['pas sûr mis dans items', { 'retirerPartout.js': remplace("if (!site || l.id == null || l.aConfirmer) continue;", 'if (!site || l.id == null) continue;') }],
      ['« envoyé » coché', { 'retrait-guide.js': remplace("if (r && (r.etat === 'envoye' || r.etat === 'incertain')) return { etat: 'verifier', raison: 'envoye' };", "if (r && (r.etat === 'envoye' || r.etat === 'incertain')) return { etat: 'vu', mot: 'pause' };") }],
      ['pause eBay remise restée cochée', { 'retrait-guide.js': remplace("if (j && j.mode === 'pause' && !j.remisAt)", "if (j && j.mode === 'pause')") }],
      ['marque jamais démentie', { 'retrait-guide.js': remplace("if (lu != null && lu > marqueAt) return { etat: 'aToi', raison: 'encore' };", '') }],
      ['quantité 0 sans l’option lue', { 'ebay-pause.js': (t) => remplace('const quantites = rupture === true && xml', 'const quantites = xml')(remplace('return rupture === true && quantites', 'return rupture !== false && quantites')(t)) }],
      ['déjà à 0 renvoyé', { 'ebay-pause.js': remplace("if (quantites && quantites.total - quantites.vendus <= 0) return", 'if (false) return') }],
      ['réseau coupé compté fait', { 'ebay-pause.js': remplace("if (!r || r.status === 0 || (!r.ok && !r.ack)) return { ok: false, incertain: true, mode, rupture };", '') }],
      ['remise sur liste pas complète', { 'retrait-guide.js': remplace("liste.complet !== true || !Array.isArray(liste.items) || !vues", "!Array.isArray(liste.items) || !vues") }],
      ['remise d’une annonce pas vue', { 'retrait-guide.js': remplace(" || !Object.prototype.hasOwnProperty.call(vues, String(id))) continue;", ') continue;') }],
      ['réglage eBay absent = éteint', { 'ebay-pause.js': remplace("return String(v == null ? '' : v).trim() !== 'false';", "return String(v == null ? '' : v).trim() === 'true';") }],
      ['Vinted oubliée de la feuille', { 'retrait-guide.js': remplace("export const SITES_GUIDE = ['leboncoin', 'ebay', 'vestiaire', 'vinted'];", "export const SITES_GUIDE = ['leboncoin', 'ebay', 'vestiaire'];") }],
      ['bilan redit', { 'retraits-retard-notif.js': remplace("if (!v || !v.num || d[v.num]) continue;", 'if (!v || !v.num) continue;') }],
      ['bilan malgré une lecture ratée', { 'retraits-retard-notif.js': remplace("if (m === null || reg === null || mq === null || ej === null || bi === null) return", 'if (false) return') }],
    ];
    const bg = fs.readFileSync(BG, 'utf8');
    const MUTF = [
      ['Leboncoin éteint par défaut', bg.replace('return { leboncoin: o.leboncoin !== false, vestiaire: o.vestiaire === true };', 'return { leboncoin: o.leboncoin === true, vestiaire: o.vestiaire === true };')],
      ['bilan à chaque passage', bg.replace('if (Number(o.at) > t - RP_BILAN_ESPACE_MS && Number(o.at) <= t) return { saute: \'espace\' };', '')],
      ['bilan redemandé pour un N° dit', bg.replace("if (!nums.some((n) => !dits[n])) return { saute: 'rien' };", '')],
    ];
    let tenu = 0;
    for (const [nom, mut] of MUT) {
      let r2; try { r2 = await controles({ mut }); } catch (e) { r2 = [{ ok: false }]; }
      const rouge = r2.some((x) => !x.ok);
      console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ${rouge ? 'rougit' : 'NE ROUGIT PAS'}`);
      if (rouge) tenu++;
    }
    for (const [nom, texte] of MUTF) {
      if (texte === bg) { console.log(`❌ mutation « ${nom} » introuvable`); continue; }
      const p = path.join(os.tmpdir(), `bg-retirer-auto-${process.pid}.js`); fs.writeFileSync(p, texte);
      let r2; try { r2 = await controles({ src: p }); } catch (e) { r2 = [{ ok: false }]; } finally { fs.rmSync(p, { force: true }); }
      const rouge = r2.some((x) => !x.ok);
      console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ${rouge ? 'rougit' : 'NE ROUGIT PAS'}`);
      if (rouge) tenu++;
    }
    if (tenu !== MUT.length + MUTF.length) { console.log(`❌ ${MUT.length + MUTF.length - tenu} mutation(s) ne rougissent pas`); process.exit(1); }
  }
  console.log(rouges ? `❌ ${rouges} contrôle(s) rouge(s)` : '✅ vendue ⇒ retirée seule des autres sites, guide « Retirée partout » : tout est vert');
  process.exit(rouges ? 1 : 0);
})();
