// ═══════════════════════════════════════════════════════════════════════════
// LEBONCOIN — REPUBLIER UNE ANNONCE SANS SOURCE VINTED (12 déc., ext. 5.640.0, `lbcrepubseul`)
//   node scripts/audit-lbc-repub-seul.cjs [--src background.js] [--lbc lbc.js] [--inject lbc-inject.js] [--relay lbc-relay.js]
//   node scripts/audit-lbc-repub-seul.cjs --prouve   (réaffaiblit chaque garde : chacune doit rougir)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (19 nov.) : « Vinted n'est pas la plateforme principale des autres vendeurs ». Un vendeur qui ne vend QUE sur
// Leboncoin doit pouvoir republier : la copie se prend sur l'annonce Leboncoin ELLE-MÊME, relue sur Leboncoin.
// On EXÉCUTE le VRAI background.js (scripts/_fond-vm.cjs) : `republierLbcLot` → `copieRepubLbc` → `copieRepubLbcSeule`
// → la suppression (témoin) → `remettreRepubLbc` → `remettreCopieSeuleLbc` → `deposerCopieLbc`, puis le VRAI message
// `markPosted` de lbc.js (page de confirmation). Remplacés : la file Vinted (`buildLbcData`, vide : il n'a pas de Vinted),
// la lecture par la page (`lbcLecture`, gardée et jugée par les audits de parité — ici elle rend la page d'annonce),
// `lireMain` (la projection de `main`), la suppression elle-même (jugée par audit-lbc-supprimer).
// Ce qui doit rester vrai :
//   A  sans N° et sans Vinted : la copie vient de l'annonce RELUE (texte ENTIER, photos, prix, catégorie, critères),
//      rangée AVANT la suppression ; la remise part sans booster, sans « VRM- » inventé ; aucune marque Vinted posée ;
//   B  un N° par identité (référence VRM), inconnu de Vinted : il suit l'annonce créée (`lbc_publiees`, par identifiant) ;
//   C  un champ obligatoire illisible, une annonce d'un AUTRE compte, une lecture ratée ⇒ RIEN n'est supprimé, le champ nommé ;
//   D  la source Vinted existe (N° connu d'une fiche Vinted) ⇒ le chemin d'avant, inchangé (jamais la copie Leboncoin) ;
//   E  vendue sur Leboncoin, ou une autre annonce Leboncoin porte ce N° ⇒ rien n'est supprimé ;
//   F  la page : l'adresse lue est bâtie de l'identifiant seul ; lbc.js n'écrit jamais « VRM- » sans N°.
// Identifiants INVENTÉS (le dépôt est public).
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const EXT = path.join(RACINE, 'vinted-sync-extension');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? path.resolve(process.argv[i + 1]) : d; };
const F = {
  src: arg('--src', path.join(EXT, 'background.js')),
  lbc: arg('--lbc', path.join(EXT, 'lbc.js')),
  inject: arg('--inject', path.join(EXT, 'lbc-inject.js')),
  relay: arg('--relay', path.join(EXT, 'lbc-relay.js')),
};

if (process.argv.includes('--prouve')) {
  const MUT = [
    ['proprietairePasVerifie', 'src', "  if (!own || idCompteLbc(own).toLowerCase() !== String(compte).toLowerCase()) manque.push('compte');\n", ''],
    ['descriptionPasExigee', 'src', "  if (!description.trim()) manque.push('description');\n", ''],
    ['vintedIgnore', 'src', [["  if (cle && Object.values(numeros).some((e) => e && String(e.numero || '').trim() && cleNum(e.numero) === cle)) return null;\n", ''],
      ["  if (ident[0] && Object.values(numeros).some((e) => e && String(e.numero || '').trim() && cleNum(e.numero) === ident[0])) return null;\n", '']]],
    ['copieDeLaBase', 'src', "  const c = copieDepuisAnnonceLbc(l.annonce, id, compte);", "  const c = copieDepuisAnnonceLbc(JSON.stringify(Object.assign({ list_id: id, owner: { user_id: compte }, category_name: 'Chaussures', images: { urls: ad.images } }, ad)), id, compte);"],
    ['marqueVintedPosee', 'src', "            const marque = jobMp && jobMp.repubSeul === true ? true : await markLbcPosted(msg.id);", "            const marque = await markLbcPosted(msg.id);"],
    ['numeroDuTitre', 'src', "  cle = ident[0] || '';\n", ''],
    ['venduePasLue', 'src', "  if (vendues.has(String(id))) return { ok: false, code: 'vendue', raison: RAISONS_REPUB_LBC.vendue };\n", ''],
    ['refInventee', 'lbc', "  function refAd(ad) { return String((ad && ad.ref) || (ad && String(ad.numero || '').trim() ? 'VRM-' + String(ad.numero).trim() : '')); }", "  function refAd(ad) { return String((ad && ad.ref) || ('VRM-' + ad.numero)); }"],
    ['adresseRecue', 'inject', "adresse = 'https://www.leboncoin.fr/ad/x/' + String(d.uuid);", "adresse = String(d.url || 'https://www.leboncoin.fr/ad/x/' + d.uuid);"],
  ];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lbc-repub-seul-prouve-'));
  let tous = true;
  for (const [nom, cle, avant, apres] of MUT) {
    let txt = fs.readFileSync(F[cle], 'utf8');
    const paires = Array.isArray(avant) ? avant : [[avant, apres]];
    if (!paires.every(([a]) => txt.includes(a))) { console.log(`❌ mutation ${nom} : texte introuvable`); tous = false; continue; }
    for (const [a, c] of paires) txt = txt.replace(a, c);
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
const dit = (bon, nom, det) => { if (bon) ok++; else ko++; console.log(`${bon ? '✅' : '❌'} ${nom}${!bon && det !== undefined ? ' — ' + (typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 900) : ''}`); };
const essaie = async (nom, fn) => { try { return await fn(); } catch (e) { dit(false, nom, 'a levé : ' + (e && e.message)); return null; } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

const MON = '8442aaaa-0000-4000-8000-000000000001';
const AUTRE = '8442bbbb-0000-4000-8000-000000000002';
const SANS_NUM = '2000000001', AVEC_B7 = '2000000002', AVEC_12 = '2000000003', AUTRE_B7 = '2000000004';
const CREEE = '2999999999';
// Un texte LONG (plus de 400 caractères : la base n'en garde que 400 — la copie doit venir de la page relue).
const TEXTE = 'Baskets montantes portées trois fois, semelle intacte, lacets d’origine. ' + 'Détail. '.repeat(70) + 'Fin du texte.';
const annonceBase = (id, extra = {}) => Object.assign({ id, status: 'active', subject: 'Baskets montantes T42', price: 80, body: TEXTE.slice(0, 400), images: ['https://img.leboncoin.fr/api/v1/lbcpb1/images/' + id + '-p.jpg'], account: 'lbc-account:' + MON, lbcUser: MON, url: 'https://www.leboncoin.fr/ad/chaussures/' + id }, extra);
// La page d'annonce (`__NEXT_DATA__` → pageProps.ad), réduite comme lbc-inject.js la réduit.
const pageAnnonce = (id, extra = {}) => Object.assign({
  list_id: Number(id), subject: 'Baskets montantes T42', body: TEXTE, price: [80], status: 'active', category_id: '53', category_name: 'Chaussures',
  images: { urls_large: ['https://img.leboncoin.fr/api/v1/lbcpb1/images/' + id + '-1.jpg?rule=ad-large', 'https://img.leboncoin.fr/api/v1/lbcpb1/images/' + id + '-2.jpg?rule=ad-large'], urls: [] },
  attributes: [{ key: 'shoe_type', value: 'homme', value_label: 'Homme' }, { key: 'shoe_size', value: '42', value_label: '42' }, { key: 'condition', value: '2', value_label: 'Très bon état' }, { key: 'shoe_brand', value: 'x', value_label: 'Marque' }],
  owner: { user_id: MON, type: 'private' }, location: { city: 'Vannes', zipcode: '56000' },
}, extra);
const GRILLE_53 = require('./_grille-lbc-fixture.cjs').configGrille([
  { cle: 'shoe_type', label: 'Univers', obligatoire: true, choix: [['femme', 'Femme'], ['homme', 'Homme']] },
  { cle: 'shoe_size', label: 'Pointure', obligatoire: true, choix: [['41', '41'], ['42', '42']] },
  { cle: 'shoe_brand', label: 'Marque', choix: [['x', 'Marque']] },
]);
const ONGLET_DEPOT = (tabId) => ({ tab: { id: tabId, url: 'https://www.leboncoin.fr/deposer-une-annonce/confirmation' }, frameId: 0, id: 'ext' });

function banc({ items = null, numeros = {}, lost = {}, page = (id) => ({ ok: true, annonce: JSON.stringify(pageAnnonce(id)) }), queue = [], ventes = {}, suppr = () => ({ accepte: true, etape: 'fait' }) } = {}) {
  const lignes = {
    lbc_listings: { items: items || { [SANS_NUM]: annonceBase(SANS_NUM), [AVEC_B7]: annonceBase(AVEC_B7, { ref: 'B7', body: 'Réf. VRM-B7 ' + TEXTE.slice(0, 300) }), [AVEC_12]: annonceBase(AVEC_12, { ref: '12' }) } },
    lbc_ventes: { ventes },
    vinted_lbc_posted: { ids: ['5550001', '12'] },
    lbc_publiees: { publiees: {} },
  };
  const b = faireFond({ src: F.src, lignes, store: {}, onglets: [] });
  const { ctx, store } = b;
  const evts = [];
  ctx.chargerCataloguesPlateformes = async () => {};
  ctx.viderFiches = async () => {};
  ctx.compteConnecte = async () => null;
  ctx.secuRobotDit = async () => null;
  ctx.secuGeste = async () => null;
  ctx.lbcRepubPause = async () => { await attendre(2); };
  ctx.lbcRepubAttendre = async () => { await attendre(3); };
  ctx.lireMain = async () => ({ vinted_annonce_numeros: numeros, vinted_pairs_lost: lost, vrm_ville: '', vrm_lbc_liens: {}, vrm_numerotation: null });
  ctx.unmarkLbcPosted = async (k) => { evts.push({ quoi: 'unmark', k: String(k) }); return true; };
  // La file Vinted : vide (il n'a pas de Vinted) sauf ce que le banc pose ; `repub.cles` = le N° de l'annonce PAR IDENTITÉ.
  ctx.buildLbcData = async (opts = {}) => {
    const rid = opts && opts.repubLbc ? String(opts.repubLbc) : '';
    const out = { queue: JSON.parse(JSON.stringify(queue)), removals: [], unlinked: [], stats: {}, postedList: [] };
    if (rid) { const ad = lignes.lbc_listings.items[rid]; out.repub = { id: rid, vue: true, cles: ad && ad.ref ? [String(ad.ref)] : [] }; }
    return out;
  };
  // 5.662 (`lbcgrille`) : la grille de la catégorie (forme mesurée, contenu inventé) — Univers et Pointure obligatoires.
  ctx.lbcLecture = async (compte, quoi, id) => { if (quoi === 'grille') return { ok: true, grille: JSON.stringify(GRILLE_53) }; evts.push({ quoi: 'lecture', compte, sorte: quoi, id }); return page(id); };
  ctx.supprimeLbcDepuisApp = async (m) => {
    const x = (store.vrmLbcRepub || {})[m.id] || null;
    evts.push({ quoi: 'supprime', id: m.id, copie: x && x.copie ? JSON.parse(JSON.stringify(x.copie)) : null });
    return suppr(m);
  };
  // lbc.js : la page de dépôt se remplit, publie, et la page de confirmation envoie `markPosted` (le vrai message).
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
  return { ...b, evts, fin: () => clearInterval(vieDepot) };
}
const lot = (b, ids) => b.ctx.republierLbcLot({ ids, confirme: true, sansRetour: true, attendre: true });

(async () => {
  // ── A : sans N°, sans Vinted ──
  await essaie('A', async () => {
    const b = banc();
    const c0 = await b.ctx.republierLbcLot({ ids: [SANS_NUM], confirme: true });
    dit(c0 && c0.code === 'sans-retour' && !b.evts.length, 'A sans « sans retour » : SA confirmation d’abord, rien ne part', c0);
    const r = await lot(b, [SANS_NUM]);
    await attendre(40); b.fin();
    const q = b.evts.map((e) => e.quoi);
    const sup = b.evts.find((e) => e.quoi === 'supprime');
    const dep = b.evts.find((e) => e.quoi === 'depot');
    const etat = (b.store.vrmLbcRepub || {})[SANS_NUM] || {};
    dit(r && r.etape === 'fait' && etat.etape === 'fait', 'A un vendeur Leboncoin seul (sans N°, sans Vinted) peut republier : « fait »', { r, etat, q });
    dit(q.indexOf('lecture') >= 0 && q.indexOf('lecture') < q.indexOf('supprime') && b.evts.find((e) => e.quoi === 'lecture').id === SANS_NUM && b.evts.find((e) => e.quoi === 'lecture').compte === MON,
      'A l’annonce est RELUE sur Leboncoin (son identifiant, son compte) AVANT la suppression', b.evts.filter((e) => e.quoi !== 'depot'));
    dit(sup && sup.copie && sup.copie.source === 'lbc' && sup.copie.description === TEXTE && sup.copie.photos.length === 2 && sup.copie.prix === 80 && sup.copie.categorie === 'Chaussures',
      'A la copie (texte ENTIER, pas les 400 caractères de la base ; photos, prix, catégorie) est RANGÉE avant la suppression', sup && sup.copie);
    dit(dep && dep.ad.id === SANS_NUM && dep.ad.description === TEXTE && dep.ad.title === 'Baskets montantes T42' && dep.ad.price === '80' && dep.ad.category === 'Chaussures'
      && dep.ad.photos.length === 2 && dep.ad.photos.every((u) => /^https:\/\/img\.leboncoin\.fr\//.test(u)) && dep.ad.criteres && dep.ad.criteres.taille === '42' && dep.ad.criteres.etat === 'Très bon état',
      'A la remise est LA COPIE relue (titre, texte, prix, catégorie, photos Leboncoin, critères de Leboncoin)', dep && dep.ad);
    dit(dep && dep.ad.publier === true && !dep.ad.ref && !dep.ad.numero && !Object.keys(dep.ad).some((k) => /boost|urgent|option|remonte|vitrine|a_la_une/i.test(k)),
      'A sans booster, et sans « VRM- » inventé (aucun N°)', dep && dep.ad);
    const posted = (b.lignes.vinted_lbc_posted || {}).ids || [];
    dit(!posted.includes(SANS_NUM) && !q.includes('unmark'), 'A aucune marque « publiée » Vinted posée ni retirée (l’identifiant est celui de l’ancienne annonce Leboncoin)', posted);
    dit(b.lignes.lbc_publiees && !Object.keys(b.lignes.lbc_publiees.publiees || {}).length, 'A sans N°, rien n’est rangé sous un N° dans `lbc_publiees`', b.lignes.lbc_publiees);
  });

  // ── B : un N° par identité (référence VRM), inconnu de Vinted ──
  await essaie('B', async () => {
    const b = banc();
    const r = await lot(b, [AVEC_B7]);
    await attendre(40); b.fin();
    const dep = b.evts.find((e) => e.quoi === 'depot');
    dit(r && r.etape === 'fait' && dep && dep.ad.numero === 'B7' && dep.ad.ref === 'VRM-B7', 'B le N° (référence VRM, identité) part avec la remise', { r, ad: dep && dep.ad });
    const pub = (b.lignes.lbc_publiees || {}).publiees || {};
    dit(pub[CREEE] && pub[CREEE].numero === 'B7' && pub[CREEE].source === AVEC_B7, 'B l’annonce CRÉÉE garde le N° (`lbc_publiees`, par son identifiant)', pub);
    // Un « n°55 » écrit dans le TITRE n'est pas une identité : la remise part sans N° (jamais deviné du titre, §5).
    const b2 = banc({ items: { [SANS_NUM]: annonceBase(SANS_NUM, { subject: 'Baskets montantes n°55' }) } });
    b2.ctx.buildLbcData = async (opts = {}) => ({ queue: [], removals: [], unlinked: [], stats: {}, postedList: [], repub: { id: String(opts.repubLbc || ''), vue: true, cles: ['55'] } });
    const r2 = await lot(b2, [SANS_NUM]);
    await attendre(40); b2.fin();
    const dep2 = b2.evts.find((e) => e.quoi === 'depot');
    dit(r2 && r2.etape === 'fait' && dep2 && !dep2.ad.numero && !dep2.ad.ref && !Object.keys((b2.lignes.lbc_publiees || {}).publiees || {}).length,
      'B un « n°55 » de TITRE ne suit pas l’annonce (aucun N° deviné d’un titre)', { r2, ad: dep2 && dep2.ad, pub: b2.lignes.lbc_publiees });
  });

  // ── C : un champ illisible, un autre compte, une lecture ratée ⇒ rien n'est supprimé ──
  await essaie('C', async () => {
    const cas = [
      ['sans texte', (id) => ({ ok: true, annonce: JSON.stringify(pageAnnonce(id, { body: '' })) }), /description/],
      ['sans photos', (id) => ({ ok: true, annonce: JSON.stringify(pageAnnonce(id, { images: { urls_large: [], urls: [] } })) }), /photos/],
      ['sans catégorie', (id) => ({ ok: true, annonce: JSON.stringify(pageAnnonce(id, { category_name: '' })) }), /categorie/],
      ['sans prix', (id) => ({ ok: true, annonce: JSON.stringify(pageAnnonce(id, { price: [0] })) }), /prix/],
      ['une autre annonce', (id) => ({ ok: true, annonce: JSON.stringify(pageAnnonce('2000000999')) }), /annonce/],
      ['un autre compte', (id) => ({ ok: true, annonce: JSON.stringify(pageAnnonce(id, { owner: { user_id: AUTRE } })) }), /compte/],
      ['lecture ratée', () => ({ ok: false, code: 'onglet' }), /relire l'annonce sur Leboncoin/],
    ];
    for (const [nom, page, re] of cas) {
      const b = banc({ page });
      const r = await lot(b, [SANS_NUM]);
      await attendre(15); b.fin();
      const e = (b.store.vrmLbcRepub || {})[SANS_NUM] || {};
      dit(r && r.etape !== 'fait' && !b.evts.some((x) => x.quoi === 'supprime' || x.quoi === 'depot') && e.etape === 'refuse' && re.test(e.raison || ''),
        `C ${nom} : RIEN n’est supprimé, la raison nomme ce qui manque`, { e, q: b.evts.map((x) => x.quoi) });
    }
  });

  // ── D : la source Vinted existe ⇒ le chemin d'avant ──
  await essaie('D', async () => {
    const fiche = { id: '5550001', numero: '12', ref: 'VRM-12', account: '111', title: 'Baskets T42', description: 'Fiche Vinted.', price: '80', category: 'Chaussures', photos: ['https://images1.vinted.net/t/5550001-1.jpg'], aDescription: true };
    const b = banc({ numeros: { 5550001: { numero: '12' } }, queue: [fiche] });
    const r = await lot(b, [AVEC_12]);
    await attendre(40); b.fin();
    const dep = b.evts.find((e) => e.quoi === 'depot');
    dit(r && r.etape === 'fait' && !b.evts.some((x) => x.quoi === 'lecture') && dep && dep.id === '5550001' && dep.ad.description === 'Fiche Vinted.',
      'D N° connu de Vinted et en ligne : la remise vient de la fiche VINTED (chemin d’avant), Leboncoin n’est pas relu', { r, q: b.evts.map((x) => x.quoi), dep: dep && dep.id });
    const b2 = banc({ numeros: { 5550001: { numero: '12' } }, queue: [] });
    const r2 = await lot(b2, [AVEC_12]);
    await attendre(15); b2.fin();
    const e2 = (b2.store.vrmLbcRepub || {})[AVEC_12] || {};
    dit(r2 && e2.code === 'pas-sur-vinted' && !b2.evts.some((x) => x.quoi === 'lecture' || x.quoi === 'supprime'),
      'D N° connu de Vinted mais pas en ligne (vendue là-bas ?) : refus d’avant, jamais la copie Leboncoin', { e2, q: b2.evts.map((x) => x.quoi) });
  });

  // ── E : vendue sur Leboncoin ; une autre annonce porte ce N° ; retirée du stock ──
  await essaie('E', async () => {
    const b = banc({ ventes: { t1: { isSeller: true, itemId: SANS_NUM, stepStatus: 'paid' } } });
    await lot(b, [SANS_NUM]); await attendre(15); b.fin();
    const e = (b.store.vrmLbcRepub || {})[SANS_NUM] || {};
    dit(e.code === 'vendue' && !b.evts.some((x) => x.quoi === 'supprime'), 'E vendue sur Leboncoin (sa vente, par identifiant) : rien n’est supprimé', e);
    const items = { [AVEC_B7]: annonceBase(AVEC_B7, { ref: 'B7' }), [AUTRE_B7]: annonceBase(AUTRE_B7, { ref: 'B7' }) };
    const b2 = banc({ items });
    await lot(b2, [AVEC_B7]); await attendre(15); b2.fin();
    const e2 = (b2.store.vrmLbcRepub || {})[AVEC_B7] || {};
    dit(e2.code === 'deux-lbc' && !b2.evts.some((x) => x.quoi === 'supprime'), 'E une autre annonce Leboncoin porte ce N° : VRM ne choisit pas', e2);
    const b3 = banc({ lost: { B7: { at: '2026-12-01' } } });
    await lot(b3, [AVEC_B7]); await attendre(15); b3.fin();
    const e3 = (b3.store.vrmLbcRepub || {})[AVEC_B7] || {};
    dit(e3.code === 'retiree' && !b3.evts.some((x) => x.quoi === 'supprime'), 'E article retiré du stock : rien n’est supprimé', e3);
  });

  // ── F : la page et lbc.js ──
  await essaie('F', async () => {
    const inj = fs.readFileSync(F.inject, 'utf8'), rel = fs.readFileSync(F.relay, 'utf8'), lbc = fs.readFileSync(F.lbc, 'utf8');
    dit(/else if \(d\.quoi === 'annonce' && \/\^\\d\{6,12\}\$\/\.test\(String\(d\.uuid \|\| ''\)\)\) adresse = 'https:\/\/www\.leboncoin\.fr\/ad\/x\/' \+ String\(d\.uuid\);/.test(inj),
      'F l’adresse lue est ÉCRITE dans la page à partir de l’identifiant seul (jamais une adresse reçue)');
    const f = /function annonceDePageLbc\(html, id\) \{[\s\S]*?\n  \}/.exec(inj);
    let rendu = null;
    if (f) { try { const fn = new Function(f[0] + '; return annonceDePageLbc;')(); const nd = { props: { pageProps: { ad: Object.assign(pageAnnonce(SANS_NUM), { owner: { user_id: MON, name: 'Personne', phone: '0600000000' } }) } } }; rendu = fn('<html><script id="__NEXT_DATA__" type="application/json">' + JSON.stringify(nd) + '</script></html>', SANS_NUM); } catch (e) { rendu = { erreur: String(e) }; } }
    const o = rendu && rendu.annonce ? JSON.parse(rendu.annonce) : null;
    dit(o && o.body === TEXTE && String(o.list_id) === SANS_NUM && o.owner && o.owner.user_id === MON && !('name' in o.owner) && !('phone' in o.owner),
      'F la page rend l’annonce de CET identifiant, réduite (texte entier ; ni nom ni téléphone)', rendu);
    const autre = f ? new Function(f[0] + '; return annonceDePageLbc;')()('<script id="__NEXT_DATA__">' + JSON.stringify({ props: { pageProps: { ad: pageAnnonce('2000000999') } } }) + '</script>', SANS_NUM) : null;
    dit(autre && autre.erreur === 'forme' && !autre.annonce, 'F la page d’une AUTRE annonce ne rend rien (la forme seulement)', autre);
    dit(/msg\.quoi==='annonce'&&\/\^\\d\{6,12\}\$\/\.test\(String\(msg\.uuid\|\|''\)\)/.test(rel), 'F le relais n’accepte « annonce » qu’avec un identifiant');
    const rf = /function refAd\(ad\) \{[^\n]*\}/.exec(lbc);
    let refs = null; if (rf) { const fn = new Function(rf[0] + '; return refAd;')(); refs = [fn({ numero: '' }), fn({ numero: 'B7' }), fn({ ref: 'VRM-3', numero: '3' })]; }
    dit(refs && refs[0] === '' && refs[1] === 'VRM-B7' && refs[2] === 'VRM-3' && !/ad\.ref \|\| \('VRM-' \+ ad\.numero\)/.test(lbc), 'F lbc.js : jamais « VRM- » sans N° (référence de la fiche)', refs);
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-lbc-repub-seul : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
