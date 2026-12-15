// ═══════════════════════════════════════════════════════════════════════════
// LEBONCOIN — REPUBLIER, TOUTES LES CATÉGORIES : LA GRILLE LUE CHEZ LEBONCOIN (15 déc., ext. 5.662.0, `lbcgrille`)
//   node scripts/audit-lbc-grille.cjs [--src background.js] [--lbc lbc.js] [--inject lbc-inject.js] [--relay lbc-relay.js] [--badge vrm-badge.js]
//   node scripts/audit-lbc-grille.cjs --prouve   (réaffaiblit chaque garde : chacune doit rougir)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (15 déc.) : « La republication sur Leboncoin avec toutes les catégories […] absolument parfait. »
// Ce qui doit rester vrai (et qui était faux avant : 6 critères gardés, le dépôt s'arrêtait APRÈS la suppression) :
//   P  la règle (bloc <repub-grille-lbc-regle>) est la MÊME dans l'app et l'extension, et EXÉCUTÉE : forme mesurée de la
//      configuration du dépôt (15 déc., `lbc_catalogue`) ; option par IDENTIFIANT, sinon libellé exact unique ; obligatoire
//      pas sûr ⇒ demandé ; réponse hors grille ⇒ refusée ; espacement au hasard dans SA plage, jamais deux fois le même ;
//   V  le VRAI background.js : la grille se lit sur la catégorie DE L'ANNONCE ; toutes les catégories (meuble, téléphone,
//      console…) gardent TOUS leurs critères ; un critère obligatoire pas sûr, une grille illisible, une réponse hors
//      grille ⇒ RIEN n'est supprimé ; SA réponse ⇒ supprimée puis remise avec SON option ; ordre = le sien ; espacement
//      = sa plage ; compteur et « Reprendre » (jamais relancé tout seul) ;
//   L  lbc.js pose chaque critère sur le champ au libellé EXACT et ne publie pas tant qu'un critère manque ;
//   I  lbc-inject.js bâtit l'adresse de la grille de l'identifiant de catégorie seul (jamais une adresse reçue).
// Identifiants, comptes, catégories et options INVENTÉS (le dépôt est public) ; la FORME est celle mesurée.
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { spawnSync } = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const { configGrille } = require('./_grille-lbc-fixture.cjs');
const RACINE = path.join(__dirname, '..');
const EXT = path.join(RACINE, 'vinted-sync-extension');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? path.resolve(process.argv[i + 1]) : d; };
const F = {
  src: arg('--src', path.join(EXT, 'background.js')),
  lbc: arg('--lbc', path.join(EXT, 'lbc.js')),
  inject: arg('--inject', path.join(EXT, 'lbc-inject.js')),
  relay: arg('--relay', path.join(EXT, 'lbc-relay.js')),
  badge: arg('--badge', path.join(EXT, 'vrm-badge.js')),
  app: arg('--app', path.join(RACINE, 'src', 'republierSites', 'grilleLbc.js')),
};

if (process.argv.includes('--prouve')) {
  const MUT = [
    ['obligatoireIgnore', 'src', "    else if (q.obligatoire || raison === 'reponse') manque.push(", "    else if (raison === 'reponse') manque.push("],
    ['optionVoisine', 'src', "        c = parId || (parLib.length === 1 ? parLib[0] : null);", "        c = parId || parLib[0] || q.choix[0];"],
    ['reponseHorsGrille', 'src', "      c = q.choix.find((x) => x.id === String(rep[q.cle])) || null;", "      c = q.choix.find((x) => x.id === String(rep[q.cle])) || { id: String(rep[q.cle]), label: String(rep[q.cle]) };"],
    ['grillePasLue', 'src', "    const g = lg && lg.ok ? grilleDepotLbc(lg.grille) : null;", "    const g = lg && lg.ok ? grilleDepotLbc(lg.grille) : { questions: [] };"],
    ['manqueSupprimeQuandMeme', 'src', "    if (r.manque.length) return { ok: false, code: 'grille',", "    if (false) return { ok: false, code: 'grille',"],
    ['espacementFixe', 'src', "  const attentes = espacementLotLbc(o.espacement || 'court', ids.length);", "  const attentes = ids.map(() => 20000);"],
    ['grilleNonPosee', 'lbc', "    if (!cr) return grillePasPosee(ad);", "    if (!cr) return [];"],
    ['champVoisin', 'lbc', "    if (boxes.length !== 1) return false;", "    if (!boxes.length) return false;"],
    ['adresseRecue', 'inject', "'&ad_type=sell&account_type=private&category=' + String(d.uuid) +", "'&ad_type=sell&account_type=private&category=' + String(d.categorie || d.uuid) +"],
    ['reprendreSeul', 'src', "  const coupe = !!(prog && lot.fini !== true && !LBC_REPUB_EN_VOL);", "  const coupe = false;"],
  ];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lbc-grille-prouve-'));
  let tous = true;
  for (const [nom, cle, avant, apres] of MUT) {
    let txt = fs.readFileSync(F[cle], 'utf8');
    if (!txt.includes(avant)) { console.log(`❌ mutation ${nom} : texte introuvable`); tous = false; continue; }
    txt = txt.split(avant).join(apres);
    const fichier = path.join(tmp, nom + '-' + path.basename(F[cle]));
    fs.writeFileSync(fichier, txt);
    const args = [__filename, '--' + cle, fichier];
    for (const k of Object.keys(F)) if (k !== cle) args.push('--' + k, F[k]);
    const r = spawnSync(process.execPath, args, { encoding: 'utf8', timeout: 240000 });
    const rouges = ((r.stdout || '').match(/^❌/gm) || []).length;
    const ok = r.status !== 0 && rouges > 0;
    if (!ok) tous = false;
    console.log(`${ok ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouges} contrôle(s) rouge(s)${ok ? '' : ' — LA GARDE N’EST PAS PROTÉGÉE'}`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(tous ? '\n✅ chaque garde réaffaiblie fait rougir l’audit' : '\n❌ une mutation passe inaperçue');
  process.exit(tous ? 0 : 1);
}

let ko = 0, ok = 0;
const dit = (bon, nom, det) => { if (bon) ok++; else ko++; console.log(`${bon ? '✅' : '❌'} ${nom}${!bon && det !== undefined ? ' — ' + (typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 700) : ''}`); };
const essaie = async (nom, fn) => { try { return await fn(); } catch (e) { dit(false, nom, 'a levé : ' + (e && e.message)); return null; } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const lire = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch (_) { return ''; } };
const SRC = lire(F.src), APP = lire(F.app), LBC = lire(F.lbc), INJ = lire(F.inject), RELAY = lire(F.relay), BADGE = lire(F.badge);

// ── P : LA RÈGLE, IDENTIQUE ET EXÉCUTÉE ──
const bloc = (t) => { const m = /\/\/ <repub-grille-lbc-regle>[^\n]*\n([\s\S]*?)\/\/ <\/repub-grille-lbc-regle>/.exec(t); return m ? m[1] : ''; };
const B = bloc(SRC);
dit(!!B && B === bloc(APP), 'P1 la règle de la grille est la MÊME dans l\'app et l\'extension');
const R = {};
try { vm.runInNewContext((B || bloc(APP)) + '\nthis.R = { grilleDepotLbc, remplirGrilleLbc, espacementLotLbc, progressionLotLbc, ficheRepubLbc };', R); } catch (e) { dit(false, 'P1b la règle s\'exécute', e.message); }
const r = R.R || {};
// Les catégories du banc (inventées, la FORME est celle mesurée) : chaussures, meuble, téléphone, console.
const CAT = {
  '53': configGrille([
    { cle: 'shoe_type', label: 'Univers', obligatoire: true, choix: [['femme', 'Femme'], ['homme', 'Homme'], ['enfant', 'Enfant']] },
    { cle: 'shoe_size', label: 'Pointure', obligatoire: true, choix: [['41', '41'], ['42', '42'], ['43', '43']] },
    { cle: 'shoe_brand', label: 'Marque', choix: [['nike', 'Nike'], ['autre', 'Autre']] },
  ]),
  '19': configGrille([
    { cle: 'furniture_type', label: 'Type de meuble', obligatoire: true, choix: [['canape', 'Canapé'], ['table', 'Table'], ['chaise', 'Chaise']] },
    { cle: 'furniture_material', label: 'Matière', choix: [['bois', 'Bois'], ['metal', 'Métal']] },
    { cle: 'item_condition', label: 'État', obligatoire: true, choix: [['5', 'Très bon état'], ['4', 'Bon état']] },
  ]),
  '17': configGrille([
    { cle: 'phone_brand', label: 'Marque', obligatoire: true, choix: [['apple', 'Apple'], ['samsung', 'Samsung']] },
    { cle: 'phone_memory', label: 'Capacité de stockage', obligatoire: true, choix: [['64go', '64 Go'], ['128go', '128 Go'], ['256go', '256 Go']] },
    { cle: 'phone_color', label: 'Couleur', choix: [['noir', 'Noir'], ['blanc', 'Blanc']] },
  ]),
  '43': configGrille([
    { cle: 'console_brand', label: 'Marque', obligatoire: true, choix: [['sony', 'Sony'], ['nintendo', 'Nintendo']] },
    { cle: 'console_model', label: 'Modèle', obligatoire: true, choix: [['ps5', 'PS5'], ['ps4', 'PS4'], ['switch', 'Switch']] },
  ]),
};
if (r.grilleDepotLbc) {
  const g = r.grilleDepotLbc(CAT['53']);
  dit(g && g.questions.length === 3 && g.questions.map((q) => q.cle).join() === 'shoe_type,shoe_size,shoe_brand', 'P2 la grille garde les menus d\'attributs (cachés, bascules, titre, prix écartés)', g && g.questions.map((q) => q.cle));
  dit(g && g.questions[0].obligatoire === true && g.questions[2].obligatoire === false, 'P3 « obligatoire » vient de static_rules.mandatory', g && g.questions.map((q) => q.obligatoire));
  dit(r.grilleDepotLbc('{pas du json') === null && r.grilleDepotLbc({ items: [] }) === null, 'P4 une forme inconnue ⇒ null (rien ne sera supprimé sur elle)');
  const g19 = r.grilleDepotLbc(CAT['19']);
  const a = r.remplirGrilleLbc(g19, [{ key: 'furniture_type', value: 'canape', value_label: 'Canapé' }, { key: 'furniture_material', value: 'zzz', value_label: 'Métal' }, { key: 'item_condition', value: '5', value_label: 'Très bon état' }], {});
  dit(a.manque.length === 0 && a.remplie.map((x) => x.champ + '=' + x.option).join() === 'Type de meuble=Canapé,Matière=Métal,État=Très bon état', 'P5 un meuble : chaque critère par identifiant, sinon par libellé exact', a);
  const b = r.remplirGrilleLbc(r.grilleDepotLbc(CAT['17']), [{ key: 'phone_brand', value: 'apple', value_label: 'Apple' }], {});
  dit(b.manque.length === 1 && b.manque[0].cle === 'phone_memory' && b.manque[0].choix.length === 3, 'P6 un téléphone sans capacité : la capacité est DEMANDÉE avec les options de Leboncoin', b.manque);
  const c = r.remplirGrilleLbc(r.grilleDepotLbc(CAT['17']), [{ key: 'phone_brand', value: 'apple' }], { phone_memory: '512go' });
  dit(c.manque.some((q) => q.cle === 'phone_memory' && q.raison === 'reponse'), 'P7 une réponse qui n\'est pas une option de la grille ⇒ refusée', c.manque);
  const d = r.remplirGrilleLbc(r.grilleDepotLbc(CAT['17']), [{ key: 'phone_brand', value: 'apple' }], { phone_memory: '128go' });
  dit(d.manque.length === 0 && d.remplie.some((x) => x.champ === 'Capacité de stockage' && x.option === '128 Go'), 'P8 SA réponse (une option de la grille) est posée', d);
  const e = r.remplirGrilleLbc({ questions: [{ cle: 'x_type', libelle: 'Type', obligatoire: true, choix: [{ id: 'a', label: 'Pareil' }, { id: 'b', label: 'Pareil' }] }] }, [{ key: 'x_type', value: 'zz', value_label: 'Pareil' }], {});
  dit(e.manque.length === 1, 'P9 deux options au même libellé : aucune n\'est choisie (demandée)', e);
  const h = (() => { const v = [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]; let i = 0; return () => v[i++ % v.length]; })();
  const esp = r.espacementLotLbc('long', 4, h);
  dit(esp.length === 3 && esp.every((ms) => ms >= 300000 && ms <= 600000) && esp.every((ms, i) => !i || ms !== esp[i - 1]), 'P10 espacement « 5 à 10 min » : dans la plage, jamais deux fois le même d\'affilée', esp);
  const esp2 = r.espacementLotLbc('nimporte', 3);
  dit(esp2.every((ms) => ms >= 15000 && ms <= 40000), 'P11 plage inconnue ⇒ la plus courte (15 à 40 s), jamais sous 15 s', esp2);
  const pr = r.progressionLotLbc({ at: 100, ids: ['1', '2', '3'], fini: false }, { 1: { etape: 'fait', at: 200 }, 2: { etape: 'refuse', at: 300 }, 3: { etape: 'fait', at: 50 } });
  dit(pr.total === 3 && pr.faites === 1 && pr.arretees === 1 && pr.restantes.join() === '3', 'P12 le compteur : une faite, une arrêtée, une jamais touchée (une ancienne trace ne compte pas)', pr);
  const fi = r.ficheRepubLbc({ titre: 'T', description: 'D', categorie: 'Téléphones', prix: 120 }, d.remplie);
  dit(fi && fi.titre === 'T' && fi.marque === 'Apple' && fi.prix === 120 && Array.isArray(fi.attributs) && fi.attributs.length === 2, 'P13 la fiche porte les champs de la fiche « En attente » + tous les attributs', fi);
}

// ── V : LE VRAI background.js ──
const MON = '8442aaaa-0000-4000-8000-000000000001';
const ID = { meuble: '2100000001', tel: '2100000002', console: '2100000003', basket: '2100000004', tel2: '2100000005' };
const CREEE = '2999999998';
const TEXTE = 'Objet en bon état, peu servi. ' + 'Détail. '.repeat(10);
const ANN = {
  [ID.meuble]: { cat: '19', nom: 'Ameublement', attrs: [{ key: 'furniture_type', value: 'canape', value_label: 'Canapé' }, { key: 'furniture_material', value: 'bois', value_label: 'Bois' }, { key: 'item_condition', value: '4', value_label: 'Bon état' }] },
  [ID.tel]: { cat: '17', nom: 'Téléphones & Objets connectés', attrs: [{ key: 'phone_brand', value: 'apple', value_label: 'Apple' }, { key: 'phone_color', value: 'noir', value_label: 'Noir' }] },
  [ID.tel2]: { cat: '17', nom: 'Téléphones & Objets connectés', attrs: [{ key: 'phone_brand', value: 'samsung', value_label: 'Samsung' }, { key: 'phone_memory', value: '128go', value_label: '128 Go' }] },
  [ID.console]: { cat: '43', nom: 'Consoles', attrs: [{ key: 'console_brand', value: 'sony', value_label: 'Sony' }, { key: 'console_model', value: 'ps5', value_label: 'PS5' }] },
  [ID.basket]: { cat: '53', nom: 'Chaussures', attrs: [{ key: 'shoe_type', value: 'homme', value_label: 'Homme' }, { key: 'shoe_size', value: '42', value_label: '42' }] },
};
const pageAnnonce = (id) => ({ list_id: Number(id), subject: 'Objet ' + id, body: TEXTE, price: [60], status: 'active', category_id: ANN[id].cat, category_name: ANN[id].nom,
  images: { urls_large: ['https://img.leboncoin.fr/api/v1/lbcpb1/images/' + id + '-1.jpg'], urls: [] }, attributes: ANN[id].attrs, owner: { user_id: MON, type: 'private' }, location: { city: 'Vannes', zipcode: '56000' } });
const ONGLET_DEPOT = (tabId) => ({ tab: { id: tabId, url: 'https://www.leboncoin.fr/deposer-une-annonce/confirmation' }, frameId: 0, id: 'ext' });

function banc({ grille = (cat) => ({ ok: true, grille: JSON.stringify(CAT[cat]) }) } = {}) {
  const items = {};
  for (const id of Object.values(ID)) items[id] = { id, status: 'active', subject: 'Objet ' + id, price: 60, body: TEXTE.slice(0, 100), images: ['https://img.leboncoin.fr/api/v1/lbcpb1/images/' + id + '-p.jpg'], account: 'lbc-account:' + MON, lbcUser: MON, url: 'https://www.leboncoin.fr/ad/x/' + id };
  const lignes = { lbc_listings: { items }, lbc_ventes: { ventes: {} }, vinted_lbc_posted: { ids: [] }, lbc_publiees: { publiees: {} } };
  const b = faireFond({ src: F.src, lignes, store: {}, onglets: [] });
  const { ctx, store } = b;
  const evts = [], pauses = [];
  ctx.chargerCataloguesPlateformes = async () => {};
  ctx.viderFiches = async () => {};
  ctx.compteConnecte = async () => null;
  ctx.secuRobotDit = async () => null;
  ctx.secuGeste = async () => null;
  ctx.lbcRepubPause = async (ms) => { pauses.push(ms); await attendre(2); };
  ctx.lbcRepubAttendre = async () => { await attendre(3); };
  ctx.lireMain = async () => ({ vinted_annonce_numeros: {}, vinted_pairs_lost: {}, vrm_ville: '', vrm_lbc_liens: {}, vrm_numerotation: null });
  ctx.buildLbcData = async (opts = {}) => ({ queue: [], removals: [], unlinked: [], stats: {}, postedList: [], ...(opts && opts.repubLbc ? { repub: { id: String(opts.repubLbc), vue: true, cles: [] } } : {}) });
  ctx.lbcLecture = async (compte, quoi, id) => { evts.push({ quoi: 'lecture', sorte: quoi, id: String(id) }); return quoi === 'grille' ? grille(String(id)) : { ok: true, annonce: JSON.stringify(pageAnnonce(String(id))) }; };
  ctx.supprimeLbcDepuisApp = async (m) => { evts.push({ quoi: 'supprime', id: m.id }); return { accepte: true, etape: 'fait' }; };
  const vieDepot = setInterval(async () => {
    const p = store.vrmPendingAd;
    if (!p || !p.ad || p.__vu) return;
    p.__vu = true;
    const ad = JSON.parse(JSON.stringify(p.ad));
    evts.push({ quoi: 'depot', id: String(ad.id), ad });
    const job = (await ctx.lireCmds())['lbc:' + ad.id] || {};
    store.vrmLbcCreee = { adId: CREEE, at: Date.now(), tabId: job.tabId };
    await b.envoyer({ from: 'cancale-lbc', action: 'markPosted', id: ad.id, numero: ad.numero || '' }, ONGLET_DEPOT(job.tabId));
  }, 5);
  return { ...b, evts, pauses, fin: () => clearInterval(vieDepot) };
}
const lot = (b, ids, plus = {}) => b.ctx.republierLbcLot(Object.assign({ ids, confirme: true, sansRetour: true, attendre: true }, plus));

(async () => {
  await essaie('V1', async () => {
    const b = banc();
    const res = await lot(b, [ID.meuble, ID.console, ID.basket]);
    b.fin();
    const lec = b.evts.filter((e) => e.quoi === 'lecture' && e.sorte === 'grille').map((e) => e.id);
    dit(lec.join() === '19,43,53', 'V1 la grille se lit sur la catégorie DE CHAQUE annonce (meuble, console, chaussures)', lec);
    const dep = b.evts.filter((e) => e.quoi === 'depot');
    const g = (id) => ((dep.find((e) => e.id === id) || {}).ad || {}).grille || [];
    dit(res && res.etape === 'fait' && dep.length === 3, 'V2 trois catégories différentes republiées', res);
    dit(g(ID.meuble).map((x) => x.champ + '=' + x.option).join() === 'Type de meuble=Canapé,Matière=Bois,État=Bon état', 'V3 le meuble garde TOUS ses critères, aux libellés de Leboncoin', g(ID.meuble));
    dit(g(ID.console).map((x) => x.option).join() === 'Sony,PS5', 'V4 la console garde marque et modèle', g(ID.console));
    const ordre = b.evts.filter((e) => e.quoi === 'supprime').map((e) => e.id);
    dit(ordre.join() === [ID.meuble, ID.console, ID.basket].join(), 'V5 SON ordre : supprimées dans l\'ordre donné', ordre);
    const st = (b.store.vrmLbcRepub || {})[ID.meuble] || {};
    dit(st.copie && st.copie.fiche && st.copie.fiche.titre && Array.isArray(st.copie.fiche.attributs) && st.copie.fiche.attributs.length === 3, 'V6 la copie porte la fiche (mêmes champs que « En attente ») et ses attributs', st.copie && st.copie.fiche);
  });
  await essaie('V7', async () => {
    const b = banc();
    const res = await lot(b, [ID.tel]);
    b.fin();
    dit(!b.evts.some((e) => e.quoi === 'supprime'), 'V7 téléphone sans capacité : RIEN n\'est supprimé', b.evts);
    const etat = await b.ctx.etatRepubLbc();
    const a = (etat.annonces || []).find((x) => x.id === ID.tel) || {};
    dit(a.code === 'grille' && Array.isArray(a.questions) && a.questions.length === 1 && a.questions[0].libelle === 'Capacité de stockage' && a.questions[0].choix.length === 3, 'V8 la question part au panneau avec les options de Leboncoin', a);
    // SA réponse : une option de la grille ⇒ supprimée puis remise avec SON option.
    const b2 = banc();
    const r2 = await lot(b2, [ID.tel], { reponses: { [ID.tel]: { phone_memory: '256go' } } });
    b2.fin();
    const dep = b2.evts.find((e) => e.quoi === 'depot');
    dit(r2 && r2.etape === 'fait' && b2.evts.some((e) => e.quoi === 'supprime') && dep && dep.ad.grille.some((x) => x.champ === 'Capacité de stockage' && x.option === '256 Go'), 'V9 SA réponse ⇒ republiée avec SON option', dep && dep.ad.grille);
    const b3 = banc();
    await lot(b3, [ID.tel], { reponses: { [ID.tel]: { phone_memory: '1to' } } });
    b3.fin();
    dit(!b3.evts.some((e) => e.quoi === 'supprime'), 'V10 une réponse hors grille ⇒ rien n\'est supprimé', b3.evts.map((e) => e.quoi));
  });
  await essaie('V11', async () => {
    const b = banc({ grille: () => ({ ok: false, code: 'lbc-pause' }) });
    const res = await lot(b, [ID.tel2]);
    b.fin();
    const etat = await b.ctx.etatRepubLbc();
    const a = (etat.annonces || []).find((x) => x.id === ID.tel2) || {};
    dit(!b.evts.some((e) => e.quoi === 'supprime') && a.code === 'grille-lecture', 'V11 grille illisible ⇒ rien n\'est supprimé, la raison est dite', a);
    const b2 = banc({ grille: () => ({ ok: true, grille: '{"autre":1}' }) });
    await lot(b2, [ID.tel2]);
    b2.fin();
    dit(!b2.evts.some((e) => e.quoi === 'supprime'), 'V12 grille d\'une forme inconnue ⇒ rien n\'est supprimé');
  });
  await essaie('V13', async () => {
    const b = banc();
    await lot(b, [ID.meuble, ID.basket], { espacement: 'long' });
    b.fin();
    dit(b.pauses.some((ms) => ms >= 300000 && ms <= 600000), 'V13 SA plage « 5 à 10 min » entre deux annonces', b.pauses);
    const etat = await b.ctx.etatRepubLbc();
    dit(etat.lot && etat.lot.total === 2 && etat.lot.faites === 2 && etat.lot.coupe === false, 'V14 le compteur : 2 / 2', etat.lot);
    // Un lot COUPÉ (le service tué entre deux) : « Reprendre » propose les jamais touchées ; rien ne repart tout seul.
    await b.ctx.chrome.storage.local.set({ vrmLbcRepubLot: { at: Date.now() - 1000, ids: [ID.console, ID.tel2], fini: false, espacement: 'court' } });
    const e2 = await b.ctx.etatRepubLbc();
    dit(e2.lot && e2.lot.coupe === true && e2.lot.restantes.join() === [ID.console, ID.tel2].join(), 'V15 lot coupé : « Reprendre » nomme les annonces pas encore faites', e2.lot);
    await attendre(30);
    dit(!b.evts.some((e) => e.quoi === 'supprime' && (e.id === ID.console || e.id === ID.tel2)), 'V16 rien n\'est relancé tout seul');
  });

  // ── L : lbc.js — le champ au libellé EXACT, et pas de « Publier » tant qu'un critère manque ──
  dit(LBC.indexOf('  function libellesCombobox(el)') > 0, 'L1 lbc.js reconnaît le champ par ses libellés, un à un');
  // Le résultat de L2 (asynchrone)
  await essaie('L2', async () => {
    const a0 = LBC.indexOf('  function libellesCombobox(el)'); const a1 = LBC.indexOf('  async function choisirComposant(motif, valeurExacte)');
    if (!(a0 > 0 && a1 > a0)) { dit(false, 'L2 choisirSurChampExact existe'); return; }
    const essai = async (champ, option, defs) => {
      const clics = []; let cur = [];
      const boxes = defs.map(([lab, opts]) => ({ value: '', textContent: '', getAttribute: (k) => (k === 'aria-label' ? lab : null), closest: () => null, focus() {}, blur() {}, click() { cur = opts; } }));
      const document = { querySelectorAll: (sel) => (sel === '[role="combobox"]' ? boxes : sel === '[role="option"]' ? cur.map((t) => ({ textContent: t, click() { clics.push(t); } })) : []), getElementById: () => null, querySelector: () => null };
      const c = { document, setTimeout, window: {}, String, Array };
      vm.createContext(c);
      vm.runInContext('const DANS_ENTETE = () => false;\n' + LBC.slice(a0, a1) + '\nthis.f = choisirSurChampExact;', c);
      const ok2 = await c.f(champ, option);
      return { ok: ok2, clics };
    };
    const x = await essai('Type de meuble', 'Canapé', [['Type', ['Canapé']], ['Type de meuble *', ['Canapé', 'Table']]]);
    dit(x.ok && x.clics.join() === 'Canapé', 'L2 le critère va sur le champ au libellé EXACT (pas « Type »)', x);
    const y = await essai('Marque', 'Apple', [['Marque', ['Apple']], ['Marque', ['Apple']]]);
    dit(!y.ok && !y.clics.length, 'L3 deux champs au même libellé : rien n\'est choisi', y);
    const z = await essai('Couleur', 'Noir', [['Couleur', ['Noir mat', 'Gris']]]);
    dit(!z.ok && !z.clics.length, 'L4 aucune option exacte : rien n\'est choisi', z);
  });
  dit(/if \(!cr\) return grillePasPosee\(ad\);/.test(LBC) && /\.concat\(grillePasPosee\(ad\)\)/.test(LBC), 'L5 « Publier » attend que chaque critère de la grille soit posé');

  // ── I : l'adresse de la grille, bâtie ici ──
  dit(/d\.quoi === 'grille' && \/\^\\d\{1,5\}\$\/\.test\(String\(d\.uuid \|\| ''\)\)\) adresse = 'https:\/\/api\.leboncoin\.fr\/api\/adsubmit\/dynamic-deposit\/config\?user_id=' \+ encodeURIComponent\(moi\)/.test(INJ)
    && /'&ad_type=sell&account_type=private&category=' \+ String\(d\.uuid\) \+/.test(INJ), 'I1 lbc-inject.js bâtit l\'adresse de la grille (forme mesurée) de l\'identifiant de catégorie et du compte de CE document');
  dit(/msg\.quoi==='grille'&&\/\^\\d\{1,5\}\$\/\.test/.test(RELAY), 'I2 lbc-relay.js n\'accepte qu\'un identifiant de catégorie en chiffres');
  dit(/data-lbc-esp=/.test(BADGE) && /data-lbc-reprendre=/.test(BADGE) && /data-lbc-q=/.test(BADGE) && /data-lbc-repub-compteur=/.test(BADGE), 'I3 le panneau : espacement, compteur, « Reprendre », questions');

  console.log(`\n${ko ? '❌' : '✅'} audit-lbc-grille : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
