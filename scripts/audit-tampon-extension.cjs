#!/usr/bin/env node
// audit-tampon-extension (28 déc. 2026, lot tampon) — L'EXTENSION TAMPONNE LE BORDEREAU COMME L'APP, VENTES ET RETOURS.
// Julien : « l'extension, il n'y a pas de tamponnage de bordereau, je crois. Et même pour les retours […] Dans l'application, il y a. »
// Le VRAI background.js (scripts/_fond-vm.cjs), le vrai assembleur (vrm-pdf.js + pdf-lib) ; tout est inventé (le dépôt est public).
//   A. VENTES, par offre : Pro avec N° · Pro sans N° (« <titre> · N° ? ») · Starter sans choix (le titre) · Starter « titre » ·
//      Starter « dernier mot de la description » (avec un mot · description vide) · offre pas lue (le titre, dit, aucun N°) ;
//      le N° vient de l'annonce par SON identifiant, jamais du titre (deux annonces au même titre).
//   B. N° DOUTEUX : deux articles sous un N°, un N° « à vérifier » ⇒ la question d'abord, rien d'ouvert ; SA réponse ⇒ tamponné.
//   C. RETOURS : le cartouche RETOUR, le N° de l'article relié à CET achat (Pro), aucun N° (Starter, offre pas lue, achat pas relié).
//   D. LE PDF : chaque cas assemblé, la page gardée, le texte écrit ; rendu en PNG (`--captures <dossier>`) pour le regarder.
// `--mutations` : chaque règle réaffaiblie doit rougir.   `--src <background.js>` : une autre copie (preuve sur le code d'avant).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), { spawnSync } = require('child_process');
const R = path.join(__dirname, '..'), EXT = path.join(R, 'vinted-sync-extension');
const parPage = require('./_imprimer-page.cjs');   // (2 janv. 2027) le chemin d'« Imprimer » : imprimerOuvrir, puis la page
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const SRC = cheminSource(), lireExt = (f) => fs.readFileSync(path.join(path.dirname(SRC), f), 'utf8');
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
// (30 déc., v18-tampon) Le moteur du tampon (vrm-tampon-app.js) est l'app recopiée, et pdf.js la copie officielle retouchée sans
// eval : une dérive de l'un ou de l'autre est rouge ici (les deux recopieurs en mode --verifie).
if (!process.argv.includes('--court') && !process.argv.includes('--src')) for (const g of ['recopier-pdfjs-extension.cjs', 'recopier-moteur-tampon-extension.cjs']) {
  const r = spawnSync(process.execPath, [path.join(__dirname, g), '--verifie'], { encoding: 'utf8', timeout: 300000 });
  if (r.status !== 0) { console.log(`❌ ${g} --verifie : ${String(r.stderr || r.stdout || '').trim().slice(0, 300)}`); process.exit(1); }
  console.log(`✅ ${g} --verifie`);
}
if (process.argv.includes('--mutations')) {
  const M = [
    ['background.js', "const ctx = await etiquetteContexte().catch(() => null), pose = !!ctx;", "const ctx = await etiquetteContexte().catch(() => null), pose = !!(ctx && ctx.vu);", 'jamais choisi ⇒ rien d’écrit (l’ancien défaut)'],
    ['background.js', "offreLue: ctx.offreLue !== false, numeroEcrit:", "offreLue: true, numeroEcrit:", 'offre pas lue vaut « lue »'],
    ['background.js', "if (dt) { try { noterDiag('bordereaux_numero_douteux'); } catch (_) {} return", "if (false) { try { noterDiag('bordereaux_numero_douteux'); } catch (_) {} return", 'un N° douteux ne demande plus'],
    ['background.js', "const dt = msg.numerosVerifies === true ? null : douteDesNumeros([n], ctx.fiches);", "const dt = null;", 'un N° douteux de retour ne demande plus'],
    ['background.js', "num = String(GARDES_APP.numerosParAchat(ctx.fiches)[tx] || '');", "num = '';", 'le retour perd le N° de son achat'],
    // (28 déc.) Le paquet des gardes renomme la variable du N° au gré de la recopie (num2 → num3) : la mutation vise la RÈGLE, quel que soit ce nom.
    ['background.js', /const n = vrmPermis \? net\((num\d*)\) : offreLue === false \? "" : net\(numeroEcrit\);/, 'const n = net($1);', 'le N° de VRM sur un retour à 9,99 €'],
    ['background.js', "const n = net(vrmPermis ? numeroVrm : numeroEcrit);", "const n = net(numeroVrm);", 'le N° de VRM à 9,99 €'],
    ['background.js', 'return q ? { choix, grand: q, petit: "", repli: "numero-vrm-absent" } : auTitre("numero-vrm-absent");', 'return auTitre("numero-vrm-absent");', 'sans N° : le titre seul, plus « N° ? »'],
    ['background.js', "const item = !lot && vus.length === 1 ? vus[0] : '';", "const item = vus[0] || '';", 'deux annonces : la première'],
    ['background.js', "if (k && cles.has(k)) (parCle[k] = parCle[k] || []).push", "if (false) (parCle[k] = parCle[k] || []).push", 'deux articles sous un N° ne comptent plus'],
    ['background.js', "if (c) { r.contexteTampon = c; for (const p of pdfs) { const x = brut[p.tx]; if (x) p.tampon = tamponDeVente(x); } }", "if (c) { r.contexteTampon = c; }", 'le moteur ne reçoit plus la vente'],
    ['background.js', "o.etat === 'lu' && o.plan ? { abonnement: { ok: true, plan: o.plan } } : { abonnement: null };", "{ abonnement: null };", 'l’offre lue n’est plus donnée au moteur'],
    ['background.js', "if (cR) { rep0.contexteTampon = cR; p.tampon = { retour: true, numero: nRetour, title: titre }; }", "if (cR) { rep0.contexteTampon = cR; }", 'le retour n’est plus donné au moteur'],
  ];
  let rate = 0;
  for (const [f, a, b, nom] of M) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'tamp-'));
    let trouve = true;
    for (const x of ['background.js', 'vrm-pdf.js', 'pdf-lib.min.js']) { const s = fs.readFileSync(path.join(EXT, x), 'utf8'); const re = a instanceof RegExp; if (x === f && !(re ? a.test(s) : s.includes(a))) trouve = false; fs.writeFileSync(path.join(d, x), x === f ? (re ? s.replace(a, b) : s.split(a).join(b)) : s); }
    if (!trouve) { console.log('❌ mutation introuvable : ' + nom); rate++; fs.rmSync(d, { recursive: true, force: true }); continue; }
    const r = spawnSync(process.execPath, [__filename, '--src', path.join(d, 'background.js'), '--court'], { encoding: 'utf8' }); fs.rmSync(d, { recursive: true, force: true });
    console.log(`${r.status ? '✅ rouge' : '❌ VERT'} · ${nom}`); if (!r.status) rate++;
  }
  process.exit(rate ? 1 : 0);
}
let ko = 0, n = 0; const sansPdf = (k, v) => (k === 'b64' || k === 'octets' ? '…' : v);
const dit = (ok, nom, det) => { n++; if (!ok) { ko++; console.log(`❌ ${nom}${det !== undefined ? ' — ' + (typeof det === 'string' ? det : JSON.stringify(det, sansPdf)).slice(0, 600) : ''}`); } else if (!process.argv.includes('--court')) console.log('✅ ' + nom); };
const U = '111', J = 86400000, T0 = Date.now(), iso = (t) => new Date(t).toISOString();
const ongletV = { tab: { id: 7, url: 'https://www.vinted.fr/' }, url: 'https://www.vinted.fr/', frameId: 0 };
const vente = (tx, item, titre) => ({ transaction_id: Number(tx), item_id: item, conversation_id: Number('9' + tx), title: titre, status: 'Le paiement a été validé', transaction_user_status: 'needs_action', date: iso(T0 - J), price: { amount: '30.0', currency_code: 'EUR' } });
// Un bordereau inventé : une page A4 (ou 10×15), un faux code-barres, une fausse adresse.
async function pdfInvente(L, w, h, quoi, c) {
  const d = await L.PDFDocument.create(), p = d.addPage(vm.runInContext('(a, b) => [a, b]', c)(w, h)), f = await d.embedFont(L.StandardFonts.Helvetica);   // un tableau du MÊME monde que pdf-lib
  p.drawRectangle({ x: 10, y: 10, width: w - 20, height: h - 20, borderColor: L.rgb(0, 0, 0), borderWidth: 1 });
  for (let i = 0; i < 40; i++) p.drawRectangle({ x: 30 + i * 5, y: h * 0.55, width: i % 3 ? 2 : 3.5, height: 60, color: L.rgb(0, 0, 0) });
  p.drawText(quoi, { x: 30, y: h * 0.55 + 80, size: 14, font: f });
  ['DESTINATAIRE INVENTE', '1 rue de l’Exemple', '00000 Nulle-Part'].forEach((t, i) => p.drawText(t.replace('’', "'"), { x: 30, y: h * 0.4 - i * 16, size: 12, font: f }));
  return Buffer.from(await d.save()).toString('base64');
}
// Le monde : 5001 (N° 204) et 5002 (aucun N°) portent LE MÊME titre ; 5003 a une description vide ; l'achat 7001 est relié au N° 330.
function monde({ ventes = [], plan = 'pro', tampons = null, fiches = null, plus = {}, pdf }) {
  const F = fiches || { 5001: { numero: '204', accountId: U, title: 'Nike Air Max 90 blanches 42' }, 6001: { numero: '330', accountId: U, buyFromId: '7001', title: 'Veste en jean' } };
  const lignes = { main: { vinted_annonce_numeros: F, ...(tampons ? { vrm_tampons: tampons } : {}) },
    [`harvest_${U}_orders_sold`]: { capturedAt: iso(T0 - 60000), nItems: ventes.length, payload: { my_orders: ventes } },
    [`harvest_${U}_listings`]: { capturedAt: iso(T0 - 60000), nItems: 3, payload: { items: [{ id: 5001, title: 'Nike Air Max 90 blanches 42' }, { id: 5002, title: 'Nike Air Max 90 blanches 42' }, { id: 5003, title: 'Veste en jean bleue' }] } },
    vinted_item_details: { 5001: { description: 'Très bon état, avec boîte. N°117' }, 5002: { description: 'Portées trois fois, sans boîte' }, 5003: { description: '' } }, vinted_listing_dates: {},
    email_bordretour_7001: { pdfB64: pdf }, email_bordretour_7002: { pdfB64: pdf }, ...plus };
  for (const v of ventes) lignes[`harvest_${U}_label_${v.transaction_id}`] = { pdfB64: pdf, tx: String(v.transaction_id), item: String(v.item_id), items: [String(v.item_id)] };
  if (lignes[`harvest_${U}_label_804`]) Object.assign(lignes[`harvest_${U}_label_804`], { item: '5002', items: ['5002'] });   // la vente dit 5001, le bordereau 5002 : deux identités
  const f = faireFond({ src: SRC, lignes, store: { vrmCloisonne: true }, connecte: U, vinted: () => ({ status: 200, body: { code: 0 } }) });
  f.ctx.attendreEcriture = async () => ({ ok: true }); f.ctx.chrome.scripting.executeScript = async () => [];
  f.ctx.offrePanneau = async () => (plan === null ? { etat: 'pas-su', plan: null } : { etat: 'lu', plan, droits: { numerosVrm: plan === 'pro', ia: plan === 'pro', compta: plan === 'pro', stock: plan === 'pro' } });
  return f;
}
(async () => {
  const c = { console, atob, btoa, Uint8Array, ArrayBuffer, TextEncoder, TextDecoder, setTimeout }; c.globalThis = c; c.window = c; c.self = c; vm.createContext(c);
  vm.runInContext(lireExt('pdf-lib.min.js'), c); let pdfOk = true; try { vm.runInContext(lireExt('vrm-pdf.js'), c); } catch (_) { pdfOk = false; }
  const L = c.PDFLib, A4 = await pdfInvente(L, 595, 842, 'COLIS INVENTE A4', c), PETIT = await pdfInvente(L, 283, 425, 'ETIQUETTE 10x15', c);
  const { reglageTampons, aEcrire } = await import(path.join(R, 'src/impression/tampons.js'));
  const { avecChoixEtiquette } = await import(path.join(R, 'src/etiquetage/etiquetteBordereau.js'));
  const choix = (k, m) => avecChoixEtiquette(aEcrire(reglageTampons(null)), k, m);
  const V = [vente('801', 5001, 'Nike Air Max 90 blanches 42'), vente('802', 5002, 'Nike Air Max 90 blanches 42'), vente('803', 5003, 'Veste en jean bleue'), vente('804', 5001, 'Nike Air Max 90 blanches 42')];
  const imprime = async (o = {}, txs = ['801', '802', '803'], extra = {}) => { const f = monde({ ventes: V, pdf: o.pdf || A4, ...o }); const r = await parPage(f, { txs, ...extra }, ongletV); return { f, r, e: Object.fromEntries(((r && r.pdfs) || []).map((x) => [x.tx, x.etiquette || null])) }; };
  const gr = (e) => (e && e.grand) || '';
  const sortie = {};
  // ── A. LES VENTES, PAR OFFRE
  try {
    let x = await imprime({ plan: 'pro' });
    dit(gr(x.e[801]) === 'N° 204' && x.e[801].petit === 'Nike Air Max 90 blanches 42', 'Pro, N° connu par SON annonce ⇒ « N° 204 » et le titre (jamais choisi : le réglage de l’app)', x.e[801]);
    dit(gr(x.e[802]) === 'Nike Air Max 90 blanches 42 · N° ?' && x.e[802].repli === 'numero-vrm-absent', 'Pro, même titre mais AUTRE annonce sans N° ⇒ « <titre> · N° ? », jamais le 204', x.e[802]);
    sortie.pro = x.r;
    x = await imprime({ plan: 'pro' }, ['804']);
    dit(gr(x.e[804]) === 'Nike Air Max 90 blanches 42 · N° ?', 'deux n° d’annonce pour une vente ⇒ aucun choisi : « N° ? », jamais le N° de l’une', x.e[804]);
    x = await imprime({ plan: 'extension' });
    dit(gr(x.e[802]) === 'Nike Air Max 90 blanches 42' && !/N°/.test(JSON.stringify(x.e[802])) && x.e[802].repli === 'offre', 'Starter sans choix ⇒ le titre seul, aucun N° de VRM', x.e[802]);
    // L'app (numeroDuTampon + lireNumeroEcrit, exécutés ici) : à 9,99 €, SON numéro marqué dans SON annonce (« N°117 ») s'écrit — l'extension aussi.
    { const { numeroDuTampon } = await import(path.join(R, 'src/abonnement/numerosOffre.js')), { lireNumeroEcrit, lireReglageNumeroEcrit } = await import(path.join(R, 'src/numeroEcrit.js'));
      const rg = lireReglageNumeroEcrit(null), app = (titre, description) => numeroDuTampon({ plan: 'extension', numero: '204', moi: false, numeroEcrit: (() => { const l = lireNumeroEcrit({ titre, description, ou: rg.ou, motif: rg.motif }); return l.etat === 'lu' ? l.cle : ''; })() });
      const a1 = app('Nike Air Max 90 blanches 42', 'Très bon état, avec boîte. N°117'), a2 = app('Nike Air Max 90 blanches 42', 'Portées trois fois, sans boîte');
      dit(a1.numero === '117' && gr(x.e[801]) === 'N° 117' && x.e[801].petit === 'Nike Air Max 90 blanches 42' && a2.numero === '' && gr(x.e[802]) === 'Nike Air Max 90 blanches 42', 'Starter : SON numéro marqué dans SA description s’écrit, comme dans l’app ; jamais le 204 de VRM', [a1, x.e[801], a2]); }
    sortie.starter = x.r;
    x = await imprime({ plan: 'extension', tampons: choix('titre') });
    dit(gr(x.e[801]) === 'Nike Air Max 90 blanches 42' && gr(x.e[803]) === 'Veste en jean bleue', 'Starter, choix « titre » ⇒ le titre', [x.e[801], x.e[803]]);
    x = await imprime({ plan: 'extension', tampons: choix('mots_desc', 1) });
    dit(gr(x.e[801]) === 'N°117' && gr(x.e[802]) === 'boîte', 'Starter, choix « dernier mot de la description » ⇒ CE mot, par l’annonce (deux annonces au même titre)', [x.e[801], x.e[802]]);
    dit(gr(x.e[803]) === 'Veste en jean bleue' && x.e[803].repli, 'Starter, description vide ⇒ le titre, dit, rien d’inventé', x.e[803]);
    x = await imprime({ plan: null });
    dit(gr(x.e[801]) === 'Nike Air Max 90 blanches 42' && x.e[801].repli === 'offre-pas-lue' && !Object.values(x.e).some((e) => /N° (204|\?)/.test(JSON.stringify(e))), 'offre pas lue ⇒ le titre seul, aucun N°, et c’est dit', x.e);
    x = await imprime({ plan: 'pro', tampons: choix('rien') });
    // (30 déc., v18-tampon — Julien, Elite : « je n'ai plus les numéros sur mes bordereaux ») À 19,99 € et plus, le N° s'écrit TOUJOURS : « Rien » rangé n'enlève plus le N°.
    dit(gr(x.e[801]) === 'N° 204' && gr(x.e[802]) === 'Nike Air Max 90 blanches 42 · N° ?', 'Pro, choix « rien » ⇒ le N° quand même (« N° 204 », sinon « titre · N° ? »)', x.e);
  } catch (e) { dit(false, 'A — exception', e && e.stack); }
  // ── B. LES N° DOUTEUX
  try {
    const deux = { 5001: { numero: '204', accountId: U, title: 'Nike Air Max 90 blanches 42' }, 5999: { numero: '204', accountId: U, title: 'Adidas Samba' } };
    let x = await imprime({ plan: 'pro', fiches: deux }, ['801']);
    dit(x.r && x.r.ok === false && x.r.code === 'douteux' && x.r.douteux.doubles[0].num === '204' && !x.r.pdfs, 'deux articles sous le N° 204 ⇒ la question d’abord, aucun PDF rendu', x.r);
    x = await imprime({ plan: 'pro', fiches: deux }, ['801'], { numerosVerifies: true });
    dit(x.r && x.r.ok && gr(x.e[801]) === 'N° 204', 'SA réponse « c’est le bon article » ⇒ tamponné', x.r && x.r.code);
    const rep = { 5001: { numero: '204', accountId: U, title: 'A' }, 5888: { numero: '204', accountId: U, title: 'A', recreeDe: 5001 } };
    x = await imprime({ plan: 'pro', fiches: rep }, ['801']);
    dit(x.r && x.r.ok && gr(x.e[801]) === 'N° 204', 'une annonce republiée et sa reprise : UN article, aucune question', x.r && x.r.code);
    const panne = { 5001: { numero: '204', accountId: U, title: 'Nike', numberedAt: '2026-10-14T10:00:00.000Z' } };
    x = await imprime({ plan: 'pro', fiches: panne }, ['801']);
    dit(x.r && x.r.code === 'douteux' && x.r.douteux.doute[0].num === '204', 'un N° donné pendant la panne, pas vérifié ⇒ la question', x.r);
    x = await imprime({ plan: 'pro', fiches: { 5001: { ...panne[5001], cartonVerifie: iso(T0) } } }, ['801']);
    dit(x.r && x.r.ok, 'vérifié sur son carton ⇒ aucune question', x.r && x.r.code);
    x = await imprime({ plan: 'extension', fiches: deux }, ['801']);
    dit(x.r && x.r.ok, 'Starter : aucun N° de VRM tamponné ⇒ aucune question', x.r && x.r.code);
  } catch (e) { dit(false, 'B — exception', e && e.stack); }
  // ── C. LES RETOURS
  try {
    const retour = async (plan, tx, o = {}) => { const f = monde({ plan, pdf: o.pdf || A4, ...o }); return parPage(f, { retour: { tx, compte: U, titre: 'Veste en jean' } }, ongletV); };
    const lg = (r) => (r && r.pdfs && r.pdfs[0] && r.pdfs[0].etiquette && r.pdfs[0].etiquette.lignes || []).map((x) => x.t);
    let r = await retour('pro', '7001');
    dit(r && r.ok && lg(r).join('|') === 'RETOUR|N° 330|Veste en jean|Achat renvoyé · pas une vente' && r.pdfs[0].etiquette.cadre === true, 'Pro, achat relié ⇒ « RETOUR », « N° 330 », le titre, « pas une vente », cerné', lg(r));
    sortie.retour = r;
    r = await retour('pro', '7002');
    dit(r && r.ok && lg(r).join('|') === 'RETOUR|Veste en jean|Achat renvoyé · pas une vente', 'achat pas relié ⇒ RETOUR sans N°, rien d’inventé (jamais par le titre)', lg(r));
    r = await retour('extension', '7001');
    dit(r && r.ok && !lg(r).some((t) => /330/.test(t)) && lg(r)[0] === 'RETOUR', 'Starter ⇒ RETOUR et le titre, aucun N° de VRM', lg(r));
    r = await retour(null, '7001');
    dit(r && r.ok && !lg(r).some((t) => /330/.test(t)) && r.pdfs[0].etiquette.repli === 'offre-pas-lue', 'offre pas lue ⇒ aucun N°, et c’est dit', r && r.pdfs && r.pdfs[0].etiquette);
    r = await retour('pro', '7001', { fiches: { 6001: { numero: '330', accountId: U, buyFromId: '7001', title: 'Veste' }, 6002: { numero: '330', accountId: U, title: 'Autre' } } });
    dit(r && r.ok === false && r.code === 'douteux', 'retour : le N° 330 porté par deux articles ⇒ la question d’abord', r);
    sortie.retourPetit = await retour('pro', '7001', { pdf: PETIT });
  } catch (e) { dit(false, 'C — exception', e && e.stack); }
  // ── D. LE PDF (30 déc., v18-tampon) : le DESSIN est celui de l'app, par son code (vrm-tampon-app.js, recopié par
  //    scripts/recopier-moteur-tampon-extension.cjs) — rendu et comparé pixel pour pixel dans Chromium par scripts/bancs/
  //    tampon-extension-pareil.cjs, le N° et le détail du lot lus par scripts/bancs/tampon-lot-numeros.cjs. Ici : ce que le fond
  //    DONNE au moteur (le N° par SON identité, le titre, l'offre lue, les réglages relus), et l'assembleur sans moteur rend le
  //    bordereau tel quel (jamais un bordereau perdu, jamais le dessin d'une autre règle).
  try {
    dit(pdfOk && typeof c.__vrmAssemblerPdf === 'function', 'l’assembleur se charge');
    const tp = (r, tx) => { const p = r && r.pdfs && r.pdfs.find((x) => String(x.tx) === tx); return p ? p.tampon || null : undefined; };
    dit(tp(sortie.pro, '801') && tp(sortie.pro, '801').numero === '204' && tp(sortie.pro, '801').title === 'Nike Air Max 90 blanches 42', 'D — Pro : le moteur reçoit le N° 204 de SON annonce et le titre', tp(sortie.pro, '801'));
    dit(tp(sortie.pro, '802') && tp(sortie.pro, '802').numero === '', 'D — même titre, AUTRE annonce sans N° : aucun N° donné (le moteur écrit « N° ? »)', tp(sortie.pro, '802'));
    const ab = (r) => r && r.contexteTampon && r.contexteTampon.abonnement;
    dit(ab(sortie.pro) && ab(sortie.pro).plan === 'pro' && ab(sortie.starter) && ab(sortie.starter).plan === 'extension', 'D — l’offre lue est donnée au moteur (Pro, Starter)', [ab(sortie.pro), ab(sortie.starter)]);
    dit(sortie.pro && sortie.pro.contexteTampon && sortie.pro.contexteTampon.main && typeof sortie.pro.contexteTampon.main === 'object', 'D — les réglages de l’app (main) sont relus pour le moteur', sortie.pro && Object.keys((sortie.pro.contexteTampon || {}).main || {}));
    const rt = tp(sortie.retour, '7001');
    dit(rt && rt.retour === true, 'D — un retour est donné comme tel (le cartouche RETOUR de l’app)', rt);
    const p = sortie.pro && sortie.pro.pdfs && sortie.pro.pdfs.find((x) => String(x.tx) === '801');
    const out = p ? await c.__vrmAssemblerPdf([{ tx: '801', b64: p.b64, tampon: p.tampon }], {}) : null;
    const d = out && out.ok ? await L.PDFDocument.load(out.octets) : null, src = p ? await L.PDFDocument.load(Buffer.from(p.b64, 'base64')) : null;
    dit(!!d && out.tampon === 'aucun' && d.getPageCount() === src.getPageCount() && d.getPages()[0].getWidth() === src.getPages()[0].getWidth(), 'D — sans moteur ni réglages lus : le bordereau tel quel, rien d’autre dessiné', out && { tampon: out.tampon, inclus: out.inclus });
  } catch (e) { dit(false, 'D — exception', e && e.stack); }
  console.log(ko ? `❌ audit-tampon-extension : ${ko} rouge(s) sur ${n}` : `✅ audit-tampon-extension : ${n} verts`); process.exit(ko ? 1 : 0);
})();
