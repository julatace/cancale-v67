#!/usr/bin/env node
// audit-tampon-extension (28 déc. 2026, lot tampon) — L'EXTENSION TAMPONNE LE BORDEREAU COMME L'APP, VENTES ET RETOURS.
// Julien : « l'extension, il n'y a pas de tamponnage de bordereau, je crois. Et même pour les retours […] Dans l'application, il y a. »
// Le VRAI background.js (scripts/_fond-vm.cjs), le vrai assembleur (vrm-pdf.js + pdf-lib) ; tout est inventé (le dépôt est public).
//   A. VENTES, par offre : Pro avec N° · Pro sans N° (« <titre> · N° ? ») · Starter sans choix (le titre) · Starter « titre » ·
//      Starter « dernier mot de la description » (avec un mot · description vide) · offre pas lue (le titre, dit, aucun N°) ;
//      le N° vient de l'annonce par SON identifiant, jamais du titre (deux annonces au même titre).
//   B. N° DOUTEUX : deux articles sous un N°, un N° « à vérifier » ⇒ la question d'abord, rien d'ouvert ; SA réponse ⇒ tamponné.
//   C. RETOURS : le cartouche RETOUR, le N° de l'article relié à CET achat (Pro), aucun N° (Starter, offre pas lue, achat pas relié).
//   D. LE PDF : chaque cas assemblé, la page gardée ; rendu en PNG (`--captures <dossier>`) pour le regarder.
// (29 déc.) Le bordereau est jugé IMPRIMÉ : la réponse du fond passe par la vraie fonction du panneau (`unSeulPdf`, Chromium, les fichiers
//   que le fond injecte, dont le moteur de l'app vrm-bordereaux-app.js) et l'on lit les pages (scripts/_panneau-impression.cjs).
// `--mutations` : chaque règle réaffaiblie doit rougir.   `--src <background.js>` : une autre copie (preuve sur le code d'avant).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), { spawnSync } = require('child_process');
const R = path.join(__dirname, '..'), EXT = path.join(R, 'vinted-sync-extension');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const { ouvrirPanneau } = require('./_panneau-impression.cjs');
const SRC = cheminSource(), lireExt = (f) => fs.readFileSync(path.join(path.dirname(SRC), f), 'utf8');
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
if (process.argv.includes('--mutations')) {
  // (29 déc., bordereaux pareils) Le texte du tampon n'est plus écrit par l'extension : c'est le moteur de l'app (vrm-bordereaux-app.js,
  //   recopié, jamais retouché) qui décide. Les mutations visent donc ce qui RESTE à l'extension (ce qu'elle donne au moteur, les
  //   questions, l'abonnement) et une copie du moteur qui ne serait plus celle de l'app (offre, « N° ? », retour).
  const M = [
    ['background.js', "abonnement: abo === undefined ? null : abo, langue: langueFond(), items };", "abonnement: { ok: true, plan: 'pro', acces: true, droits: { numerosVrm: true } }, langue: langueFond(), items };", 'offre pas lue vaut « lue » (l’extension décide l’abonnement)'],
    ['background.js', "if (dt) { try { noterDiag('bordereaux_numero_douteux'); } catch (_) {} return", "if (false) { try { noterDiag('bordereaux_numero_douteux'); } catch (_) {} return", 'un N° douteux ne demande plus'],
    ['background.js', "const dt = msg.numerosVerifies === true ? null : douteDesNumeros([num], m.vinted_annonce_numeros || {});", "const dt = null;", 'un N° douteux de retour ne demande plus'],
    ['background.js', "num = String(GARDES_APP.numerosParAchat(m.vinted_annonce_numeros || {})[tx] || '');", "num = '';", 'le retour perd le N° de son achat'],
    ['background.js', "if (GARDES_APP.lectureSeuleDe(abo)) { try { noterDiag('bordereaux_abonnement_fini'); } catch (_) {} return { ok: false, code: 'abonnement' }; }", '', 'abonnement fini : les ventes s’impriment quand même'],
    ['background.js', "if (GARDES_APP.lectureSeuleDe(abo)) { noterDiag('bordereau_retour_abonnement_fini'); return { ok: false, code: 'abonnement' }; }", '', 'abonnement fini : le retour s’imprime quand même'],
    ['background.js', "if (it && it.numEcrit && typeof it.numEcrit === 'object') x.lecture = it.numEcrit;", '', 'Starter : SON numéro écrit n’arrive plus au moteur'],
    ['background.js', "const item = !lot && vus.length === 1 ? vus[0] : '';", "const item = vus[0] || '';", 'deux annonces : la première'],
    ['background.js', "if (k && cles.has(k)) (parCle[k] = parCle[k] || []).push", "if (false) (parCle[k] = parCle[k] || []).push", 'deux articles sous un N° ne comptent plus'],
    ['vrm-badge.js', "if (r.moteur && M && typeof M.imprimerPourExtension === 'function') {", 'if (false) {', 'le panneau garde son ancien assembleur'],
    ['vrm-bordereaux-app.js', 'if (numerosVrmPermis(plan)) return { numero: n, sansNumVrm: false };', 'return { numero: n, sansNumVrm: false };', 'copie du moteur : le N° de VRM à 9,99 €'],
    ['vrm-bordereaux-app.js', 'if (offreLue === false && plan == null) return { numero: "", sansNumVrm: true, offrePasLue: true };', '', 'copie du moteur : offre pas lue vaut « lue »'],
    ['vrm-bordereaux-app.js', 'var sansNumTampon = (site, titre = "") => etiquetteSansNum(titre, { avec: (t) => tr("tampons.apx.titreNumQ", { titre: t }), seul: tr("tampons.apx.numQ") });', 'var sansNumTampon = (site, titre = "") => titre;', 'copie du moteur : sans N°, le titre seul (plus « N° ? »)'],
  ];
  let rate = 0;
  for (const [f, a, b, nom] of M) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'tamp-'));
    let trouve = true;
    for (const x of fs.readdirSync(EXT).filter((y) => /\.(js|json)$/.test(y) && fs.statSync(path.join(EXT, y)).isFile())) { const s = fs.readFileSync(path.join(EXT, x), 'utf8'); const re = a instanceof RegExp; if (x === f && !(re ? a.test(s) : s.includes(a))) trouve = false; fs.writeFileSync(path.join(d, x), x === f ? (re ? s.replace(a, b) : s.split(a).join(b)) : s); }
    if (!trouve) { console.log('❌ mutation introuvable : ' + nom); rate++; fs.rmSync(d, { recursive: true, force: true }); continue; }
    const r = spawnSync(process.execPath, [__filename, '--src', path.join(d, 'background.js'), '--court'], { encoding: 'utf8' }); fs.rmSync(d, { recursive: true, force: true });
    console.log(`${r.status ? '✅ rouge' : '❌ VERT'} · ${nom}`); if (!r.status) rate++;
  }
  process.exit(rate ? 1 : 0);
}
let ko = 0, n = 0; const sansPdf = (k, v) => (k === 'b64' || k === 'octets' ? '…' : v);
const dit = (ok, nom, det) => { n++; if (!ok && process.argv.includes('--court')) { console.log('❌ ' + nom); process.exit(1); } if (!ok) { ko++; console.log(`❌ ${nom}${det !== undefined ? ' — ' + (typeof det === 'string' ? det : JSON.stringify(det, sansPdf)).slice(0, 600) : ''}`); } else if (!process.argv.includes('--court')) console.log('✅ ' + nom); };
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
  // La capture du dressing range la lecture de SON numéro écrit (`numEcrit`, la règle de l'extension), jamais le texte : comme la vraie capture.
  for (const it of lignes[`harvest_${U}_listings`].payload.items) { const dsc = (lignes.vinted_item_details[it.id] || {}).description || ''; if (dsc.trim()) it.numEcrit = f.ctx.lectureNumeroDescription(dsc); }
  // La réponse du serveur (/api/compte?mode=abonnement) telle que l'app la lit : la règle de l'app décide (lecture seule, N° de VRM).
  f.ctx.abonnementBrut = async () => (plan === null ? undefined : plan === 'fini' ? { ok: true, plan: null, statut: 'canceled', acces: false, lecture: true } : { ok: true, plan, statut: 'active', acces: true, droits: { numerosVrm: plan === 'pro', plateformes: ['vinted'] } });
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
  // (29 déc., bordereaux pareils) LE BORDEREAU QUI SORT, pas un texte intermédiaire : la réponse du VRAI fond passe par la VRAIE
  //   fonction du panneau (`unSeulPdf`, dans Chromium, avec les fichiers que le fond injecte), et l'on LIT les pages imprimées.
  const P = await ouvrirPanneau(path.dirname(SRC));
  const imprime = async (o = {}, txs = ['801', '802', '803'], extra = {}) => { const f = monde({ ventes: V, pdf: o.pdf || A4, ...o }); const r = await f.envoyer({ from: 'vrm-badge', action: 'bordereauxUnPdf', txs, ...extra }, ongletV);
    const x = r && r.ok ? await P.imprimer(r) : null; return { f, r, x, e: (x && x.parTx) || {} }; };
  const gr = (e) => e || '';
  const sortie = {};
  if (process.argv.includes('--voir')) for (const [nom, o, t] of [['pro', { plan: 'pro' }], ['804', { plan: 'pro' }, ['804']], ['ext', { plan: 'extension' }], ['titre', { plan: 'extension', tampons: choix('titre') }], ['mots', { plan: 'extension', tampons: choix('mots_desc', 1) }], ['passu', { plan: null }], ['rien', { plan: 'pro', tampons: choix('rien') }]]) { const x = await imprime(o, t); console.log(nom, JSON.stringify(x.e), x.x && x.x.moteur); }
  // ── A. LES VENTES, PAR OFFRE
  try {
    let x = await imprime({ plan: 'pro' });
    dit(x.x && x.x.moteur === true, 'le panneau imprime par le moteur de l’app (vrm-bordereaux-app.js)', x.x && { ok: x.x.ok, code: x.x.code });
    dit(/N° 204/.test(gr(x.e[801])) && gr(x.e[801]).includes('Nike Air Max 90 blanches 42'), 'Pro, N° connu par SON annonce ⇒ « N° 204 » et le titre (jamais choisi : le réglage de l’app)', x.e[801]);
    dit(gr(x.e[802]).includes('Nike Air Max 90 blanches 42 · N° ?') && !/204/.test(gr(x.e[802])), 'Pro, même titre mais AUTRE annonce sans N° ⇒ « <titre> · N° ? », jamais le 204', x.e[802]);
    sortie.pro = x;
    x = await imprime({ plan: 'pro' }, ['804']);
    dit(gr(x.e[804]).includes('Nike Air Max 90 blanches 42 · N° ?') && !/204/.test(gr(x.e[804])), 'deux n° d’annonce pour une vente ⇒ aucun choisi : « N° ? », jamais le N° de l’une', x.e[804]);
    x = await imprime({ plan: 'extension' });
    dit(gr(x.e[802]).includes('Nike Air Max 90 blanches 42') && !/N°/.test(gr(x.e[802])), 'Starter sans choix ⇒ le titre seul, aucun N° de VRM', x.e[802]);
    // L'app (numeroDuTampon + lireNumeroEcrit, exécutés ici) : à 9,99 €, SON numéro marqué dans SON annonce (« N°117 ») s'écrit — l'extension aussi
    //   (la lecture rangée à la capture, `numEcrit`, par l'identifiant de l'annonce, comme `mapWardrobeItem` de l'app).
    { const { numeroDuTampon } = await import(path.join(R, 'src/abonnement/numerosOffre.js')), { lireNumeroEcrit, lireReglageNumeroEcrit } = await import(path.join(R, 'src/numeroEcrit.js'));
      const rg = lireReglageNumeroEcrit(null), app = (titre, description) => numeroDuTampon({ plan: 'extension', numero: '204', moi: false, numeroEcrit: (() => { const l = lireNumeroEcrit({ titre, description, ou: rg.ou, motif: rg.motif }); return l.etat === 'lu' ? l.cle : ''; })() });
      const a1 = app('Nike Air Max 90 blanches 42', 'Très bon état, avec boîte. N°117'), a2 = app('Nike Air Max 90 blanches 42', 'Portées trois fois, sans boîte');
      dit(a1.numero === '117' && /N° 117/.test(gr(x.e[801])) && a2.numero === '' && !/N°/.test(gr(x.e[802])), 'Starter : SON numéro marqué dans SA description s’écrit, comme dans l’app', [a1, a2, x.e[801], x.e[802]]); }
    sortie.starter = x;
    x = await imprime({ plan: 'extension', tampons: choix('titre') });
    dit(gr(x.e[801]).includes('Nike Air Max 90 blanches 42') && gr(x.e[803]).includes('Veste en jean bleue') && !/N° 117/.test(gr(x.e[801])), 'Starter, choix « titre » ⇒ le titre', [x.e[801], x.e[803]]);
    x = await imprime({ plan: null });
    dit(gr(x.e[801]).includes('Nike Air Max 90 blanches 42') && !Object.values(x.e).some((e) => /N° (204|117|\?)/.test(e)) && x.x && x.x.offrePasLue > 0, 'offre pas lue ⇒ le titre seul, aucun N°, et c’est dit', [x.e, x.x && x.x.offrePasLue]);
    x = await imprime({ plan: 'pro', tampons: choix('rien') });
    dit(!/Nike|N°/.test(gr(x.e[801]).replace(/COLIS INVENTE A4|DESTINATAIRE INVENTE|1 rue de l'Exemple|00000 Nulle-Part/g, '')), 'choix « rien » ⇒ rien', x.e);
    // Abonnement fini (lecture seule de l'app) : rien ne s'imprime.
    x = await imprime({ plan: 'fini' });
    dit(x.r && x.r.ok === false && x.r.code === 'abonnement' && !x.x, 'abonnement fini ⇒ rien n’est imprimé, comme dans l’app', x.r);
  } catch (e) { dit(false, 'A — exception', e && e.stack); }
  // ── B. LES N° DOUTEUX
  try {
    const deux = { 5001: { numero: '204', accountId: U, title: 'Nike Air Max 90 blanches 42' }, 5999: { numero: '204', accountId: U, title: 'Adidas Samba' } };
    let x = await imprime({ plan: 'pro', fiches: deux }, ['801']);
    dit(x.r && x.r.ok === false && x.r.code === 'douteux' && x.r.douteux.doubles[0].num === '204' && !x.r.pdfs, 'deux articles sous le N° 204 ⇒ la question d’abord, aucun PDF rendu', x.r);
    x = await imprime({ plan: 'pro', fiches: deux }, ['801'], { numerosVerifies: true });
    dit(x.r && x.r.ok && /N° 204/.test(gr(x.e[801])), 'SA réponse « c’est le bon article » ⇒ tamponné', x.e);
    const rep = { 5001: { numero: '204', accountId: U, title: 'A' }, 5888: { numero: '204', accountId: U, title: 'A', recreeDe: 5001 } };
    x = await imprime({ plan: 'pro', fiches: rep }, ['801']);
    dit(x.r && x.r.ok && /N° 204/.test(gr(x.e[801])), 'une annonce republiée et sa reprise : UN article, aucune question', x.r && x.r.code);
    const panne = { 5001: { numero: '204', accountId: U, title: 'Nike', numberedAt: '2026-10-14T10:00:00.000Z' } };
    x = await imprime({ plan: 'pro', fiches: panne }, ['801']);
    dit(x.r && x.r.code === 'douteux' && x.r.douteux.doute[0].num === '204', 'un N° donné pendant la panne, pas vérifié ⇒ la question', x.r);
    x = await imprime({ plan: 'pro', fiches: { 5001: { ...panne[5001], cartonVerifie: iso(T0) } } }, ['801']);
    dit(x.r && x.r.ok, 'vérifié sur son carton ⇒ aucune question', x.r && x.r.code);
  } catch (e) { dit(false, 'B — exception', e && e.stack); }
  // ── C. LES RETOURS
  try {
    const retour = async (plan, tx, o = {}) => { const f = monde({ plan, pdf: o.pdf || A4, ...o }); const r = await f.envoyer({ from: 'vrm-badge', action: 'bordereauRetour', tx, compte: U, titre: 'Veste en jean' }, ongletV); const x = r && r.ok ? await P.imprimer(r) : null; return { r, x, t: (x && x.textes || []).join(' | ') }; };
    let r = await retour('pro', '7001');
    dit(r.x && r.x.moteur && /RETOUR/.test(r.t) && /N° 330/.test(r.t) && /Veste en jean/.test(r.t) && /pas une vente/.test(r.t), 'Pro, achat relié ⇒ « RETOUR », « N° 330 », le titre, « pas une vente »', r.t);
    sortie.retour = r;
    r = await retour('pro', '7002');
    dit(r.x && /RETOUR/.test(r.t) && !/N° \d/.test(r.t) && /Veste en jean/.test(r.t), 'achat pas relié ⇒ RETOUR sans N°, rien d’inventé (jamais par le titre)', r.t);
    r = await retour('extension', '7001');
    dit(r.x && /RETOUR/.test(r.t) && !/330/.test(r.t), 'Starter ⇒ RETOUR et le titre, aucun N° de VRM', r.t);
    r = await retour(null, '7001');
    dit(r.x && /RETOUR/.test(r.t) && !/330/.test(r.t) && r.x.offrePasLue > 0, 'offre pas lue ⇒ aucun N°, et c’est dit', [r.t, r.x && r.x.offrePasLue]);
    r = await retour('fini', '7001');
    dit(r.r && r.r.ok === false && r.r.code === 'abonnement' && !r.x, 'retour, abonnement fini ⇒ rien n’est imprimé', r.r);
    r = await retour('pro', '7001', { fiches: { 6001: { numero: '330', accountId: U, buyFromId: '7001', title: 'Veste' }, 6002: { numero: '330', accountId: U, title: 'Autre' } } });
    dit(r.r && r.r.ok === false && r.r.code === 'douteux', 'retour : le N° 330 porté par deux articles ⇒ la question d’abord', r.r);
    sortie.retourPetit = await retour('pro', '7001', { pdf: PETIT });
    dit(sortie.retourPetit.x && /RETOUR/.test(sortie.retourPetit.t), 'retour sur une étiquette 10×15 ⇒ le cartouche RETOUR', sortie.retourPetit.t);
  } catch (e) { dit(false, 'C — exception', e && e.stack); }
  // ── D. LE PDF : chaque cas, la première page garde la taille du bordereau ; rendu en PNG (`--captures`).
  try {
    const dossier = arg('--captures');
    // Un bordereau A4 garde sa page ; une étiquette 10×15 sur l'imprimante classique (le réglage de l'app par défaut) est posée sur une A4, comme dans l'app.
    const cas = [['ventes-pro', sortie.pro && sortie.pro.x, A4, 'sa taille'], ['ventes-starter', sortie.starter && sortie.starter.x, A4, 'sa taille'], ['retour-pro', sortie.retour && sortie.retour.x, A4, 'sa taille'], ['retour-pro-10x15', sortie.retourPetit && sortie.retourPetit.x, PETIT, 'A4']];
    for (const [nom, x, src, attendu] of cas) {
      if (!x || !x.octets) { dit(false, `D — ${nom} : pas de PDF`); continue; }
      const d = await L.PDFDocument.load(Uint8Array.from(x.octets)), s = await L.PDFDocument.load(Buffer.from(src, 'base64')), pg = d.getPages()[0], ps = s.getPages()[0];
      const [w, h] = attendu === 'A4' ? [595, 842] : [ps.getWidth(), ps.getHeight()];
      dit(Math.round(pg.getWidth()) === Math.round(w) && Math.round(pg.getHeight()) === Math.round(h), `D — ${nom} : la page ${attendu === 'A4' ? 'est une A4 (étiquette posée dessus, comme l’app)' : 'garde sa taille'}`, [pg.getWidth(), pg.getHeight()]);
      if (dossier) { fs.mkdirSync(dossier, { recursive: true }); const f = path.join(dossier, nom + '.pdf'); fs.writeFileSync(f, Buffer.from(x.octets)); const z = spawnSync('pdftoppm', ['-png', '-r', '80', f, path.join(dossier, nom)], { encoding: 'utf8' }); if (z.status) console.log('⚠️ rendu PNG impossible : ' + (z.stderr || '').slice(0, 200)); }
    }
  } catch (e) { dit(false, 'D — exception', e && e.stack); }
  await P.fermer();
  console.log(ko ? `❌ audit-tampon-extension : ${ko} rouge(s) sur ${n}` : `✅ audit-tampon-extension : ${n} verts`); process.exit(ko ? 1 : 0);
})();
