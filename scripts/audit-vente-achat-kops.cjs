// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « RELIER UNE VENTE À UN ACHAT KOPS » (21 déc. 2026, lot vente-achat-kops, ext. 5.745 `achatsliens`)
//  node scripts/audit-vente-achat-kops.cjs [--mutations] [--racine <arbre>]
// ════════════════════════════════════════════════════════════════════════════
// Julien (21 déc.) : « Je veux qu'on ait aussi la possibilité de relier une vente à un achat Kops. » Ce que l'audit tient, en
// EXÉCUTANT les vrais modules (src/venteAchatKops.js, src/importAchatsCsv.js, src/abonnement/kopsOffre.js,
// src/relierAutreAchat.js) et le VRAI background.js (`_fond-vm.cjs`), données inventées :
//   O  l'offre : Kops seulement à 20 € (`pro`, `droits.kops`, propriétaire) ; Gratuit / Extension / fin ⇒ non ; rien lu ⇒ « pas su » ;
//   U  UNE rangée par achat : même n° de transaction ⇒ l'achat Vinted porte Kops ; relié par SON toucher dans l'onglet Achats
//      (liens recopiés) ⇒ une seule rangée ; 50 achats identiques sans identité commune ⇒ rien fusionné (§5) ;
//   C  la feuille : hors offre / pas lue ⇒ achats seulement Kops retirés, nombre et raison dits ;
//   P  le prix : montant LU dans Kops pour CET achat seulement ; incertain / absent ⇒ vide et « — » (jamais 0) ; une saisie
//      à la main n'est JAMAIS écrasée ; un lot n'est jamais divisé ;
//   D  une 2e vente : l'achat Kops déjà relié a un détenteur ⇒ la question « détacher » (`ecrituresDeplacer`) ;
//   A  l'affichage « Acheté via Kops · 80 € · le 12/12 », « — » + raison ;
//   S  le branchement dans l'app (source) : liens lus et passés, feuille filtrée, écriture avec l'entrée LUE, relier = SON toucher ;
//   E  l'extension 5.745 : SON toucher « Relier » est recopié dans `harvest_{owner}_achats_liens` (relu-fusionné), « Non » jamais,
//      base muette ⇒ rien écrit ; capacité `achatsliens` déclarée.
// `--mutations` : chaque règle affaiblie dans une copie doit rendre l'audit ROUGE.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const iR = process.argv.indexOf('--racine');
const RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

const MUTS = {
  // auto-lien par ressemblance : fusionner un achat Kops à un achat Vinted du MÊME titre
  'auto-ressemblance': ['src/importAchatsCsv.js', "    let par = i != null ? 'identite' : '';", "    if (i == null) { const k = C.findIndex((o) => o && o.title === rec.titre); if (k >= 0) i = k; }\n    let par = i != null ? 'identite' : '';"],
  // une saisie à la main écrasée
  'ecrase-saisie': ['src/venteAchatKops.js', '  if (prixSaisiMain(entree)) out.buyPrice = String(entree.buyPrice);', ''],
  // doublon Kops + Vinted dans la feuille : le lien de SON toucher ignoré
  'doublon': ['src/importAchatsCsv.js', "if (j != null) { i = j; par = 'toi'; }", 'if (false) { i = j; par = \'toi\'; }'],
  // 0 montré pour un montant inconnu
  'zero': ['src/venteAchatKops.js', "  const prix = p != null && p > 0 ?", "  const prix = p != null && p >= 0 ? 0 + '\\u00a0€' : p != null && p > 0 ?"],
  'zero-ecriture': ['src/venteAchatKops.js', "    else { out.buyPrice = ''; out.buyFrom.price = null; out.buyFrom.prixPasSu = m.pasSu; }", "    else { out.buyPrice = '0'; out.buyFrom.price = 0; }"],
  // montant incertain posé
  'incertain': ['src/venteAchatKops.js', "  if (a._montantIncertain) return { pasSu: 'incertain' };", ''],
  // l'offre : Kops ouvert à l'offre Extension
  'offre-extension': ['src/abonnement/kopsOffre.js', "const PLANS_SANS_KOPS = new Set(['gratuit', 'extension', 'solo']);", "const PLANS_SANS_KOPS = new Set(['gratuit', 'solo']);"],
  // offre pas lue ⇒ Kops montré
  'pas-su-montre': ['src/venteAchatKops.js', "  if (etat === 'oui') return { achats: L, caches: 0, raison: null };", "  if (etat !== 'non') return { achats: L, caches: 0, raison: null };"],
  // la feuille ne filtre plus (branchement)
  'branche-feuille': ['src/ecrans/Comptabilite.jsx', 'tousAchatsLibresDetail({ achats: achatsPick.achats,', 'tousAchatsLibresDetail({ achats: purchasesPick.items,'],
  // l'extension recopie aussi un « Non »
  'miroir-non': ['vinted-sync-extension/background.js', "const miroir = quoi === 'relier' ?", 'const miroir = true ?'],
  // l'extension écrit sur une lecture ratée
  // l'écran Ventes tombe dès qu'un achat importé (Kops) est proposé : la ventilation d'import n'a pas de lignes
  'ventilation-lignes': ['src/prixAchatPropose.js', '(Array.isArray(v.lignes) ? v.lignes : []).map(', 'v.lignes.map('],
  // un montant incertain compté dans la marge d'une suggestion
  'incertain-marge': ['src/ecrans/Comptabilite.jsx', '    if (a && a._montantIncertain) return null;', ''],
  // le prix tapé sur la vente oublié quand le lien s'écrit sur la fiche
  'saisie-vente': ['src/ecrans/Comptabilite.jsx', '    return ov && prixSaisiMain(ov) ? { ...(e || {}), buyPrice: ov.buyPrice } : e;', '    return e;'],
  'miroir-lecture': ['vinted-sync-extension/background.js', "  if (!Array.isArray(lu)) { noterDiag('achats_liens_lecture_ratee'); return false; }", '  if (!Array.isArray(lu)) lu = [];'],
};

async function lancer(R, bavard = true) {
  let ok = 0, ko = 0;
  const dit = (c, m, d) => { if (c) ok++; else ko++; if (bavard) console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 400))); };
  const imp = async (f) => { try { return await import(pathToFileURL(path.join(R, f)).href + '?' + Math.random()); } catch (e) { return { __erreur: String(e.message || e) }; } };
  const V = await imp('src/venteAchatKops.js'), I = await imp('src/importAchatsCsv.js'), K = await imp('src/abonnement/kopsOffre.js'), RA = await imp('src/relierAutreAchat.js');
  if (V.__erreur || K.__erreur) { dit(false, 'les modules existent (src/venteAchatKops.js, src/abonnement/kopsOffre.js)', V.__erreur || K.__erreur); return { ok, ko: ko + 30 }; }

  console.log('— O : l’offre');
  const o = K.kopsDansOffreApp;
  dit(o({ plan: 'pro', acces: true, statut: 'active' }).etat === 'oui', 'O plan à 20 € (pro) ⇒ Kops');
  dit(o({ proprietaire: true, acces: true }).etat === 'oui', 'O propriétaire de l’installation ⇒ Kops');
  dit(['gratuit', 'extension', 'solo'].every((p) => o({ plan: p, acces: true, statut: 'active' }).etat === 'non'), 'O Gratuit, Extension (10 €), Solo ⇒ pas de Kops');
  dit(o({ plan: 'pro', acces: true, statut: 'active', droits: { kops: false } }).etat === 'non' && o({ plan: 'x', acces: true, statut: 'active', droits: { kops: true } }).etat === 'oui', 'O `droits.kops` du serveur décide quand il est lu');
  dit(o(undefined).etat === 'pas-su' && o(null).etat === 'pas-su' && o({ acces: true }).etat === 'pas-su', 'O rien de lu ⇒ « pas su » (jamais oui)');
  dit(o({ plan: 'pro', acces: false, lecture: true, statut: 'canceled', peutGerer: true }).etat === 'non', 'O abonnement fini ⇒ pas de Kops');

  console.log('— U : une seule rangée par achat (identité ou SON toucher)');
  const cmd = (tx, titre, prix) => ({ transaction_id: tx, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, status: 'Commande finalisée', date: '2026-12-10T10:00:00Z', _acc: { vinted_user_id: '111', login: 'shop' } });
  const rec = (cle, extra) => ({ cle, via: 'kops', titre: 'Nike Dunk Low Panda 42', compte: 'achat1', prixC: 8000, totalC: 8500, commandee: '2026-12-09T10:00:00Z', ...extra });
  const C = [cmd(5001001, 'Nike Dunk Low Panda 42', 80), cmd(5001002, 'Adidas Samba 41', 65)];
  const recs = { 'tx:5001002': rec('tx:5001002', { tx: '5001002', titre: 'Samba 41' }), 'item:88001': rec('item:88001', { items: ['88001'] }), 'tx:5009999': rec('tx:5009999', { tx: '5009999' }) };
  const f0 = I.fusionAchatsImportes(C, recs, {});
  const samba = f0.filter((a) => String(a.transaction_id) === '5001002');
  dit(samba.length === 1 && samba[0]._kopsCle === 'tx:5001002' && samba[0]._kopsPar === 'identite' && !samba[0]._importe, 'U même n° de transaction ⇒ UNE rangée Vinted qui porte Kops', samba);
  dit(f0.length === 4 && !f0.find((a) => String(a.transaction_id) === '5001001')._kopsCle, 'U sans lien, le même TITRE ne fusionne rien (deux rangées honnêtes)', f0.map((a) => a.transaction_id));
  const f1 = I.fusionAchatsImportes(C, recs, { liensKops: { 'item:88001': '5001001' } });
  const dunk = f1.filter((a) => /Dunk/.test(a.title || a.titre || ''));
  dit(f1.length === 3 && f1.find((a) => String(a.transaction_id) === '5001001')._kopsPar === 'toi' && !f1.some((a) => a._cleImport === 'item:88001'), 'U relié par SON toucher (onglet Achats) ⇒ l’achat Kops n’apparaît qu’UNE fois', f1.map((a) => [a.transaction_id, a._kopsPar || '']));
  dit(dunk.length === 2 && dunk.some((a) => String(a.transaction_id) === '5009999'), 'U … et le Kops au même titre non relié reste à part (jamais deviné)', dunk.map((a) => a.transaction_id));
  // 50 achats identiques : aucun lien ⇒ aucune fusion ; un lien ⇒ exactement CELUI-LÀ.
  const C50 = Array.from({ length: 50 }, (_, i) => cmd(6000000 + i, 'Nike Dunk Low Panda 42', 80));
  const R50 = Object.fromEntries(Array.from({ length: 50 }, (_, i) => ['item:' + (70000 + i), rec('item:' + (70000 + i), { items: [String(70000 + i)] })]));
  const g50 = I.fusionAchatsImportes(C50, R50, {});
  dit(g50.length === 100 && !g50.some((a) => a._kopsCle && !a._importe), '« Même avec 50 articles identiques » : 100 rangées, aucune fusion par ressemblance', g50.length);
  const g51 = I.fusionAchatsImportes(C50, R50, { liensKops: { 'item:70007': '6000031' } });
  dit(g51.length === 99 && g51.filter((a) => a._kopsPar === 'toi').map((a) => String(a.transaction_id)).join() === '6000031', '… SON lien relie CET achat-là et aucun autre', g51.filter((a) => a._kopsPar).map((a) => a.transaction_id));
  dit(V.liensKopsDeLignes(null) === null && JSON.stringify(V.liensKopsDeLignes([{ id: 'harvest_u_achats_liens', liens: { 'item:1234': { tx: '5001001' }, 'tx:99': { tx: '1' }, bad: { tx: '5' } } }])) === '{"item:1234":"5001001"}', 'U liens lus : ratés ⇒ null ; clés et n° revérifiés');
  dit(!('item:1234' in (V.liensKopsDeLignes([{ id: 'a_achats_liens', liens: { 'item:1234': { tx: '5001001' } } }, { id: 'b_achats_liens', liens: { 'item:1234': { tx: '5001009' } } }]) || { 'item:1234': 1 })), 'U une clé portée vers deux achats (deux appareils) ne relie rien');

  console.log('— C : la feuille selon l’offre');
  const kSeul = f0.find((a) => a._cleImport === 'tx:5009999');
  const non = V.achatsSelonOffreKops(f0, { etat: 'non' }), pasSu = V.achatsSelonOffreKops(f0, { etat: 'pas-su' }), oui = V.achatsSelonOffreKops(f0, { etat: 'oui' });
  dit(oui.achats.length === 4 && oui.caches === 0, 'C offre à 20 € : les achats Kops sont dans la feuille');
  dit(non.achats.length === 2 && non.caches === 2 && non.raison === 'offre' && !non.achats.some((a) => a._kopsCle), 'C hors offre : achats seulement Kops retirés (2, dit), l’achat Vinted reste sans la marque Kops', non);
  dit(pasSu.caches === 2 && pasSu.raison === 'pas-su' && !pasSu.achats.includes(kSeul), 'C offre pas lue : Kops caché, raison « pas su »');

  console.log('— P : le prix');
  const kOk = I.commandeDeRec(rec('tx:5009999', { tx: '5009999' }));
  const kInc = I.commandeDeRec(rec('tx:5009997', { tx: '5009997', montantIncertain: true, prixC: 7900, totalC: undefined }));
  const kSans = I.commandeDeRec(rec('tx:5009996', { tx: '5009996', prixC: undefined, totalC: undefined }));
  dit(V.montantKops(kOk).centimes === 8500, 'P montant payé LU (total Kops) de CET achat', V.montantKops(kOk));
  dit(V.montantKops(kInc).pasSu === 'incertain' && V.montantKops(kSans).pasSu === 'absent' && !V.montantKops(kSans).centimes, 'P incertain / absent ⇒ « pas su » (jamais 0)', [V.montantKops(kInc), V.montantKops(kSans)]);
  const w = { buyPrice: '79', buyFromId: '5009999', buyFrom: { title: 'x', price: 79, date: '2026-12-12T10:00:00Z' } };
  const e1 = V.ecritureLienKops(w, kOk, null);
  dit(e1.buyPrice === '85,00' && e1.buyFromKops === 'tx:5009999' && e1.buyFrom.kopsCle === 'tx:5009999' && e1.buyFromId === '5009999' && e1.buyFrom.via === 'kops', 'P lien : identité (n° + clé Kops, aussi dans l’instantané `buyFrom` que les écritures gardent) et prix = montant Kops lu', e1);
  const e2 = V.ecritureLienKops({ ...w, buyFromId: '5009997' }, kInc, null);
  dit(e2.buyPrice === '' && e2.buyFrom.price === null && e2.buyFrom.prixPasSu === 'incertain', 'P montant incertain ⇒ aucun prix posé (vide, jamais 0)', e2);
  const e3 = V.ecritureLienKops(w, kOk, { buyPrice: '55' });
  dit(e3.buyPrice === '55', 'P une saisie à la main n’est JAMAIS écrasée', e3.buyPrice);
  const e4 = V.ecritureLienKops(w, kOk, { buyPrice: '60', buyFromId: '123456', buyFrom: { price: 60 } });
  dit(e4.buyPrice === '85,00', 'P … un prix posé par un ancien lien (pas une saisie) est remplacé', e4.buyPrice);
  const lot = I.commandeDeRec(rec('tx:5009995', { tx: '5009995', nb: 2 }));
  dit(V.montantKops(lot).pasSu === 'lot' && V.ecritureLienKops({ ...w, buyPrice: '', buyFrom: { aSaisir: true } }, lot, null).buyPrice === '', 'P un lot n’est jamais divisé (prix à saisir)');
  dit(V.ecritureLienKops(w, cmd(5001001, 'x', 80), null) === w, 'P un achat Vinted sans Kops : l’écriture d’avant, intacte');

  console.log('— D : une 2e vente');
  const saleOv = { 7001: { buyFromId: 'item-88001', buyFromKops: 'item:88001', buyPrice: '' } };
  const kItem = { transaction_id: 'item-88001', _importe: true, _via: 'kops' };
  const dep = RA.ecrituresDeplacer(kItem, { numeros: {}, saleOv, ici: { ou: 'vente', cle: '7002' } });
  dit(dep.length === 1 && dep[0].cle === '7001', 'D l’achat Kops déjà relié à une vente a son détenteur ⇒ la question « détacher » avant toute 2e vente', dep);

  console.log('— A : la fiche de la vente');
  const a1 = V.acheteViaKops({ buyFromId: '5009999', buyFromKops: 'tx:5009999', buyFrom: { price: 80, date: '2026-12-12T10:00:00', via: 'kops' } });
  dit(a1 && a1.prix === '80\u00a0€' && a1.date === '12/12' && !a1.raison, 'A « Acheté via Kops · 80 € · le 12/12 »', a1);
  const a2 = V.acheteViaKops({ buyFromId: '5009997', buyFromKops: 'tx:5009997', buyFrom: { price: null, prixPasSu: 'incertain', via: 'kops' } });
  dit(a2 && a2.prix === '—' && a2.raison === 'incertain' && !/\b0\b/.test(a2.prix), 'A montant pas lu ⇒ « — » et la raison, jamais 0', a2);
  dit(V.acheteViaKops({ buyFromId: '5001001', buyFrom: { price: 80 } }) === null, 'A un achat Vinted ⇒ pas de ligne Kops');

  console.log('— S : le branchement (source)');
  const CPT = sansCommentaires(fs.readFileSync(path.join(R, 'src/ecrans/Comptabilite.jsx'), 'utf8'));
  const APP = sansCommentaires(fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8'));
  dit(/fusionAchatsImportes\(out, imp, \{ exclus: achatsMasques\(\), liensKops \}\)/.test(CPT) && /lireLiensKops\(\)/.test(CPT), 'S les liens de SON toucher sont lus et passés à la fusion');
  dit(/lireTout\('id=like\.harvest_\*_achats_liens&select=id,liens:data->liens'\)/.test(APP), 'S la ligne des liens est PROJETÉE (jamais select=data)');
  dit(/tousAchatsLibresDetail\(\{ achats: achatsPick\.achats,/.test(CPT) && /achats=\{purchasesPick\.loading \? null : achatsPick\.achats\}/.test(CPT), 'S la feuille et « Filtres et lots » montrent la liste selon l’offre');
  dit(/achatsSelonOffreKops\(purchasesPick\.items, offreKops\)/.test(CPT) && /kopsDansOffreApp\(aboKops\)/.test(CPT), 'S LA porte `kopsDansOffreApp` décide');
  const rel = CPT.slice(CPT.indexOf('const relierAchat = async (a, opts = {}) => {'), CPT.indexOf('const relierAchat = async (a, opts = {}) => {') + 700);
  dit(/detacherAvantRelier\(a, cible, opts\)[\s\S]*ecritureRelierAchat\(a, entreeVuePicker\(cible\)\)/.test(rel), 'S relier : la question « détacher » d’abord, puis l’écriture avec l’entrée LUE (saisie protégée)');
  dit(/const entreeVuePicker = \(cible\) => \{[\s\S]{0,400}saleOv\[String\(o\.transaction_id\)\][\s\S]{0,120}prixSaisiMain\(ov\)/.test(CPT), 'S le prix tapé sur la VENTE (qui gagne à l’écran) est protégé aussi quand le lien s’écrit sur la fiche de l’annonce');
  dit(/ecritureLienKops\(await ecritureRelierAchatBrute\(a\), a, entree\)/.test(CPT), 'S toute liaison passe par `ecritureLienKops`');
  dit(/prix: kSeul \? \(mk\.centimes \? mk\.centimes \/ 100 : null\)/.test(CPT), 'S la rangée d’un achat Kops : le montant LU, sinon « — » (null)');
  const FR = sansCommentaires(fs.readFileSync(path.join(R, 'src/relier/FeuilleRelier.jsx'), 'utf8'));
  dit((FR.match(/onRelier\(/g) || []).length === 1 && /onClick=\{\(\) => relier\(el\)\}/.test(FR) && !/useEffect\([^)]*relier\(/.test(FR), 'S la feuille ne relie que sur SON toucher (aucun lien automatique)');
  dit(/const prixPayeAchat = \(a\) => \{\s*if \(a && a\._montantIncertain\) return null;/.test(CPT), 'S un montant incertain n’entre dans aucune marge de suggestion (`prixPayeAchat`)');
  { const PP = await imp('src/prixAchatPropose.js'); let r = null, err = '';
    try { r = PP.montantPropose({ price: { amount: '80.0', currency_code: 'EUR' } }, I.ventilationImport({ _importe: true, _totalImporteC: 8000, price: { amount: '80.0' } })); } catch (e) { err = String(e.message || e); }
    dit(!err && r && r.centimes === 8000, 'S un achat importé (Kops) proposé dans « Relier » ne fait pas tomber l’écran (ventilation sans lignes)', err || r); }
  dit(/data-fr-kops=\{el\.kops \|\| undefined\}/.test(FR) && /data-fr-note=/.test(FR), 'S la rangée porte « Kops », la note dit ce qui est caché');
  const VEN = fs.readFileSync(path.join(R, 'src/natif/ecrans/Ventes.jsx'), 'utf8');
  dit((VEN.match(/'data-vak-achat'/g) || []).length >= 2, 'S la fiche de vente (téléphone et « ⋯ ») dit « Acheté via Kops »');

  console.log('— E : l’extension 5.745');
  try {
    const { fondAchats } = require(path.join(R, 'scripts/bancs/_onglet-achats-donnees.cjs'));
    const BG = path.join(R, 'vinted-sync-extension/background.js');
    const p = await fondAchats({ src: BG, plan: 'pro' });
    const r1 = p.f.ctx.achatsLier ? await p.f.ctx.achatsLier({ kops: 'tx:5009998', tx: '5001004', decision: 'relier' }) : null;
    const L = p.f.lignes['harvest_owner-banc_achats_liens'];
    dit(r1 && r1.ok && L && L.liens && L.liens['tx:5009998'] && L.liens['tx:5009998'].tx === '5001004', 'E SON « Relier » est recopié dans harvest_{owner}_achats_liens', L);
    p.f.lignes['harvest_owner-banc_achats_liens'] = { liens: { 'item:88001': { tx: '5002001', at: 1 } } };
    await p.f.ctx.achatsLier({ kops: 'item:88002', tx: '5002002', decision: 'relier' });
    const L2 = p.f.lignes['harvest_owner-banc_achats_liens'];
    dit(L2 && L2.liens['item:88001'] && L2.liens['item:88002'] && L2.liens['tx:5009998'], 'E relu-fusionné : le lien d’un autre appareil reste', L2 && Object.keys(L2.liens));
    const q = await fondAchats({ src: BG, plan: 'pro' });
    await q.f.ctx.achatsLier({ kops: 'tx:5009998', tx: '5001004', decision: 'non' });
    dit(!q.f.lignes['harvest_owner-banc_achats_liens'], 'E « Non » reste sur l’appareil (rien recopié)');
    const k = await fondAchats({ src: BG, plan: 'pro', baseKO: true });
    const rk = await k.f.ctx.achatsLier({ kops: 'tx:5009998', tx: '5001004', decision: 'relier' });
    dit(!k.f.lignes['harvest_owner-banc_achats_liens'] && rk && rk.ok && rk.miroir === false, 'E base muette ⇒ rien écrit (le lien reste rangé ici, et c’est dit)', rk);
  } catch (e) { dit(false, 'E le fond se monte', String(e && e.message || e)); }
  dit(/achatsliens: '5\.747\.0'/.test(APP) && (() => { const m = /EXT_ATTENDUE = '(\d+)\.(\d+)\.\d+'/.exec(APP); return !!m && (Number(m[1]) > 5 || (Number(m[1]) === 5 && Number(m[2]) >= 747)); })()   /* (24 déc.) au moins 5.747, 5.800 compris (l'ancienne forme s'arrêtait à 5.799) */ && /achatsliens:'achatsLiensMiroir'/.test(fs.readFileSync(path.join(R, 'scripts/audit-coherence.cjs'), 'utf8')), 'E capacité `achatsliens` (5.747.0) déclarée (App, cohérence)');
  return { ok, ko };
}

(async () => {
  if (process.argv.includes('--mutations')) {
    let tues = 0;
    for (const [nom, [fich, av, ap]] of Object.entries(MUTS)) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vak-mut-'));
      // une copie légère : src/, scripts/ (sans les bancs lourds), l'extension, api/_lib (importé par src)
      for (const d of ['src', 'api/_lib', 'vinted-sync-extension', 'scripts']) fs.cpSync(path.join(RACINE, d), path.join(tmp, d), { recursive: true, filter: (s) => !/\/captures(\/|$)|\/node_modules(\/|$)/.test(s) });
      fs.writeFileSync(path.join(tmp, 'package.json'), fs.readFileSync(path.join(RACINE, 'package.json')));
      const f = path.join(tmp, fich), t = fs.readFileSync(f, 'utf8');
      if (!t.includes(av)) { console.log(`  ⚠️ mutation « ${nom} » : motif introuvable`); fs.rmSync(tmp, { recursive: true, force: true }); continue; }
      fs.writeFileSync(f, t.replace(av, ap));
      const r = await lancer(tmp, false);
      const rouge = r.ko > 0; if (rouge) tues++;
      console.log(`  ${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${r.ko} rouge(s)`);
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    console.log(`\n${tues}/${Object.keys(MUTS).length} mutations tuées`);
    process.exit(tues === Object.keys(MUTS).length ? 0 : 1);
  }
  const r = await lancer(RACINE);
  console.log(`\n${r.ok} vert(s), ${r.ko} rouge(s)`);
  process.exit(r.ko ? 1 : 0);
})();
