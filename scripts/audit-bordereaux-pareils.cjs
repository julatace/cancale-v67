#!/usr/bin/env node
// audit-bordereaux-pareils (29 déc. 2026) — LE BORDEREAU IMPRIMÉ PAR L'EXTENSION EST CELUI DE L'APP, OCTET POUR OCTET.
// Julien (29 déc.) : « Il faut que le tamponnage des bordereaux et l'impression des bordereaux soient exactement pareils dans
// l'extension que dans l'application. Ce n'est pas encore le cas. Bien sûr, il faut respecter les abonnements. »
// Les mêmes ventes inventées (le dépôt est public), le même réglage, la même réponse d'abonnement :
//   · L'APP : `composerBordereaux` de l'app (empaqueté À NEUF depuis le code de l'app, scripts/recopier-moteur-bordereaux.cjs
//     --sortie, jamais la copie de l'extension), avec les lignes que l'app lui donne (le N° de la fiche par SON identité, le titre
//     de la vente) ;
//   · L'EXTENSION : le VRAI background.js (scripts/_fond-vm.cjs, `bordereauxUnPdf` / `bordereauRetour`), puis la VRAIE fonction du
//     panneau (`unSeulPdf`, lue dans vrm-badge.js) dans Chromium, avec les fichiers injectés par le fond (pdf-lib, pdf.js, le moteur).
// Exigé : les MÊMES octets (dates de création mises à zéro), le même nom de fichier, les mêmes décisions — « N° 204 » par identité,
// « <titre> · N° ? » sans N° sûr, le titre seul à 9,99 €, l'offre pas lue (« pas su ») = le titre seul, l'accès offert = les N°,
// l'abonnement fini = rien d'imprimé, deux articles sous un N° = la question d'abord, le retour cerné « RETOUR ».
// `--captures <dossier>` : chaque PDF (app, extension) rendu en PNG page par page (pdftoppm) pour les regarder.
// `--src <background.js>` : l'extension d'un autre arbre (preuve sur le code d'avant). `--mutations` : chaque règle réaffaiblie rougit.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const R = path.join(__dirname, '..'), NM = path.join(R, 'node_modules');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const SRC = cheminSource(), EXT = path.dirname(SRC);
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const COURT = process.argv.includes('--court');

if (process.argv.includes('--mutations')) {
  const M = [
    ['background.js', "if (GARDES_APP.lectureSeuleDe(abo)) { try { noterDiag('bordereaux_abonnement_fini'); } catch (_) {} return { ok: false, code: 'abonnement' }; }", '', 'abonnement fini : l’extension imprime quand même'],
    ['background.js', "numero: String(x.numeroVrm || ''), title:", "numero: '', title:", 'le N° de la vente perdu en route'],
    ['background.js', "const dt = msg.numerosVerifies === true ? null : douteDesNumeros(items.map((it) => it.numero), m.vinted_annonce_numeros || {});", 'const dt = null;', 'deux articles sous un N° : plus de question'],
    ['background.js', "abonnement: abo === undefined ? null : abo, langue: langueFond(), items };", "abonnement: { ok: true, plan: 'pro' }, langue: langueFond(), items };", 'l’offre décidée par l’extension (« pas su » vaut « oui »)'],
    ['vrm-badge.js', "if (r.moteur && M && typeof M.imprimerPourExtension === 'function') {", 'if (false) {', 'le panneau garde son ancien tampon'],
    ['vrm-bordereaux-app.js', 'mx: 14, my: 10', 'mx: 4, my: 4', 'la copie de l’extension retouchée à la main (marges du tampon)'],
  ];
  let rate = 0;
  for (const [f, a, b, nom] of M) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'bp-'));
    for (const x of fs.readdirSync(EXT)) { const p = path.join(EXT, x); if (fs.statSync(p).isFile() && /\.(js|json)$/.test(x)) fs.copyFileSync(p, path.join(d, x)); }
    const s = fs.readFileSync(path.join(d, f), 'utf8');
    if (!s.includes(a)) { console.log('❌ mutation introuvable : ' + nom); rate++; fs.rmSync(d, { recursive: true, force: true }); continue; }
    fs.writeFileSync(path.join(d, f), s.split(a).join(b));
    const r = spawnSync(process.execPath, [__filename, '--src', path.join(d, 'background.js'), '--court'], { encoding: 'utf8' });
    fs.rmSync(d, { recursive: true, force: true });
    console.log(`${r.status ? '✅ rouge' : '❌ VERT'} · ${nom}`); if (!r.status) rate++;
  }
  // La copie de l'extension n'est jamais retouchée à la main : `--verifie` rougit sur un octet changé.
  { const F = path.join(R, 'vinted-sync-extension', 'vrm-bordereaux-app.js'), s0 = fs.readFileSync(F, 'utf8');
    try { fs.writeFileSync(F, s0.replace('mx: 14, my: 10', 'mx: 14, my: 11')); const r = spawnSync(process.execPath, [path.join(__dirname, 'recopier-moteur-bordereaux.cjs'), '--verifie'], { encoding: 'utf8' }); console.log(`${r.status ? '✅ rouge' : '❌ VERT'} · recopier-moteur-bordereaux --verifie sur une copie retouchée`); if (!r.status) rate++; }
    finally { fs.writeFileSync(F, s0); } }
  process.exit(rate ? 1 : 0);
}

let ko = 0, n = 0;
const dit = (ok, nom, det) => { n++; if (!ok) { ko++; console.log(`❌ ${nom}${det !== undefined ? ' — ' + (typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 500) : ''}`); } else if (!COURT) console.log('✅ ' + nom); };
const U = '111', J = 86400000, T0 = Date.now(), iso = (t) => new Date(t).toISOString();
const ongletV = { tab: { id: 7, url: 'https://www.vinted.fr/' }, url: 'https://www.vinted.fr/', frameId: 0 };
const TITRE = 'Nike Air Max 90 blanches 42';
const vente = (tx, item, titre) => ({ transaction_id: Number(tx), item_id: item, conversation_id: Number('9' + tx), title: titre, status: 'Le paiement a été validé', transaction_user_status: 'needs_action', date: iso(T0 - J), price: { amount: '30.0', currency_code: 'EUR' } });
const V = [vente('801', 5001, TITRE), vente('802', 5002, TITRE), vente('803', 5003, 'Veste en jean bleue')];
const FICHES = { 5001: { numero: '204', accountId: U, title: TITRE }, 6001: { numero: '330', accountId: U, buyFromId: '7001', title: 'Veste en jean' } };
// Les réponses du serveur (/api/compte?mode=abonnement), telles que l'app les publie.
const ABO = {
  actif: { ok: true, plan: 'pro', statut: 'active', acces: true, droits: { numerosVrm: true, plateformes: ['vinted'] } },
  extension: { ok: true, plan: 'extension', statut: 'active', acces: true, droits: { numerosVrm: false, plateformes: ['vinted'] } },
  passu: undefined,
  offert: { ok: true, obligatoire: false, acces: true },
  fini: { ok: true, plan: null, statut: 'canceled', acces: false, lecture: true, peutGerer: true },
};

async function pdfInvente(PL, w, h, quoi) {
  const d = await PL.PDFDocument.create(); d.setCreationDate(new Date(0)); d.setModificationDate(new Date(0));
  const p = d.addPage([w, h]), f = await d.embedFont(PL.StandardFonts.Helvetica);
  p.drawRectangle({ x: 10, y: h * 0.45, width: Math.min(283, w - 20), height: h * 0.5, borderColor: PL.rgb(0, 0, 0), borderWidth: 1 });
  for (let i = 0; i < 40; i++) p.drawRectangle({ x: 30 + i * 5, y: h * 0.75, width: i % 3 ? 2 : 3.5, height: 50, color: PL.rgb(0, 0, 0) });
  p.drawText(quoi, { x: 30, y: h * 0.75 + 60, size: 12, font: f });
  ['DESTINATAIRE INVENTE', '1 rue de l Exemple', '00000 Nulle-Part'].forEach((t, i) => p.drawText(t, { x: 30, y: h * 0.62 - i * 14, size: 10, font: f }));
  return Buffer.from(await d.save()).toString('base64');
}
function monde({ fiches = FICHES, abo, pdf }) {
  const lignes = { main: { vinted_annonce_numeros: fiches },
    [`harvest_${U}_orders_sold`]: { capturedAt: iso(T0 - 60000), nItems: V.length, payload: { my_orders: V } },
    [`harvest_${U}_listings`]: { capturedAt: iso(T0 - 60000), nItems: 3, payload: { items: [{ id: 5001, title: TITRE }, { id: 5002, title: TITRE }, { id: 5003, title: 'Veste en jean bleue' }] } },
    vinted_item_details: { 5001: { description: 'Très bon état, avec boîte.' }, 5002: { description: 'Portées trois fois' }, 5003: { description: '' } }, vinted_listing_dates: {},
    email_bordretour_7001: { pdfB64: pdf } };
  for (const v of V) lignes[`harvest_${U}_label_${v.transaction_id}`] = { pdfB64: pdf, tx: String(v.transaction_id), item: String(v.item_id), items: [String(v.item_id)] };
  const f = faireFond({ src: SRC, lignes, store: { vrmCloisonne: true }, connecte: U, vinted: () => ({ status: 200, body: { code: 0 } }) });
  f.ctx.attendreEcriture = async () => ({ ok: true }); f.ctx.chrome.scripting.executeScript = async () => [];
  f.ctx.abonnementBrut = async () => abo;
  f.ctx.offrePanneau = async () => (abo === undefined ? { etat: 'pas-su', plan: null } : abo.obligatoire === false ? { etat: 'libre', plan: null } : { etat: 'lu', plan: abo.plan, droits: { numerosVrm: !!(abo.droits && abo.droits.numerosVrm) } });
  return f;
}
// Les lignes que l'APP donne à composerBordereaux (« Imprimer N bordereaux ») : le N° de la fiche par l'IDENTITÉ de l'annonce vendue
// (CE compte), le titre de la vente ; un retour : le N° de l'article relié à CET achat (`buyFromId`), site « retour ».
const lignesApp = (txs, fiches = FICHES) => txs.map((tx) => {
  if (tx === '7001') return { tx, numero: Object.values(fiches).find((f) => String(f.buyFromId) === '7001')?.numero || '', title: 'Veste en jean', retour: true, site: 'retour' };
  const v = V.find((x) => String(x.transaction_id) === tx), f = fiches[v.item_id];
  return { tx, numero: f && String(f.accountId) === U ? String(f.numero) : '', title: v.title, site: 'vinted', itemId: String(v.item_id) };
});
// Les octets, flux compressés DÉCOMPRESSÉS (pdf-lib range la date dans un flux d'objets), dates de création et de modification à zéro.
const zlib = require('zlib');
const sansDates = (b) => { const d = Buffer.from(b), out = []; let i = 0;
  for (const m of d.toString('latin1').matchAll(/(?<!end)stream\r?\n/g)) { const s0 = m.index + m[0].length; if (s0 < i) continue; const e = d.indexOf('endstream', s0, 'latin1'); if (e < 0) break;
    out.push(d.subarray(i, s0).toString('latin1')); let corps; try { corps = zlib.inflateSync(d.subarray(s0, e), { finishFlush: zlib.constants.Z_SYNC_FLUSH }).toString('latin1'); } catch (_) { corps = d.subarray(s0, e).toString('latin1'); } out.push(corps); i = e; }
  out.push(d.subarray(i).toString('latin1'));
  return out.join('').replace(/\/(CreationDate|ModDate) \(D:[^)]*\)/g, '/$1 (D:0)').replace(/\/Length \d+/g, '/Length _')
    // La table des positions (flux XRef, startxref) suit la taille des flux COMPRESSÉS : elle seule peut bouger ; le contenu, non.
    .replace(/(\/Type \/XRef[\s\S]*?stream\r?\n)[\s\S]*?endstream/g, '$1_endstream').replace(/startxref\s+\d+/g, 'startxref _'); };

(async () => {
  const PL = require(path.join(NM, 'pdf-lib'));
  const A4 = await pdfInvente(PL, 595.28, 841.89, 'COLIS INVENTE A4'), PETIT = await pdfInvente(PL, 283.46, 425.2, 'ETIQUETTE 10x15');
  // La référence de l'APP, empaquetée à neuf depuis son code (jamais la copie de l'extension).
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bp-app-')), refApp = path.join(tmp, 'app.js');
  const g = spawnSync(process.execPath, [path.join(__dirname, 'recopier-moteur-bordereaux.cjs'), '--sortie', refApp], { encoding: 'utf8' });
  if (g.status) { console.log('❌ la référence de l’app ne se fabrique pas : ' + g.stdout + g.stderr); process.exit(1); }
  // La copie de l'extension EST celle que le script fabrique aujourd'hui depuis l'app (une app changée sans recopie rougit ici, en CI).
  if (!process.argv.includes('--src')) { const v = spawnSync(process.execPath, [path.join(__dirname, 'recopier-moteur-bordereaux.cjs'), '--verifie'], { encoding: 'utf8' });
    dit(v.status === 0, 'vrm-bordereaux-app.js = le moteur de l’app recopié aujourd’hui (recopier-moteur-bordereaux --verifie)', (v.stdout + v.stderr).slice(-300)); }
  const { chromium } = require(path.join(NM, 'playwright'));
  const CHROME = process.env.VRM_CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  const nav = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const lire = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch (_) { return null; } };
  // Le panneau : SA fonction `unSeulPdf`, telle qu'écrite dans vrm-badge.js.
  const badge = lire(path.join(EXT, 'vrm-badge.js')) || '';
  const mU = /\n  async function unSeulPdf\(r\) \{[\s\S]*?\n  \}\n/.exec(badge);
  const unSeul = mU ? mU[0] : 'async function unSeulPdf() { return null; }';
  // Une page = le monde isolé de l'onglet : les fichiers que le fond injecte (FICHIERS_PDF de CE background.js), dans l'ordre.
  const bg = lire(SRC) || '', mF = /const FICHIERS_PDF = (\[[^\]]*\]);/.exec(bg), fichiers = mF ? JSON.parse(mF[1].replace(/'/g, '"')) : [];
  async function page(avecExtension) {
    const p = await nav.newPage(); await p.setContent('<!doctype html><html><body></body></html>');
    if (avecExtension) { for (const f of fichiers) { const t = lire(path.join(EXT, f)); if (t) await p.addScriptTag({ content: t }); } await p.addScriptTag({ content: `window.__unSeulPdf = ${unSeul.trim().replace(/^async function unSeulPdf/, 'async function')};` }); }
    else for (const t of [lire(path.join(R, 'vinted-sync-extension', 'pdf-lib.min.js')), lire(path.join(R, 'vinted-sync-extension', 'pdfjs-3.11.174.min.js')), lire(path.join(R, 'vinted-sync-extension', 'pdfjs-3.11.174.worker.min.js')), lire(refApp)]) await p.addScriptTag({ content: t });
    return p;
  }
  // Une page NEUVE par impression, des deux côtés : le fond injecte les fichiers à CHAQUE impression (un moteur neuf), l'app démarre
  // avec SA réponse d'abonnement (aucune règle d'une impression d'avant ne reste).
  let pApp = null, pExt = null;
  const neuves = async () => { if (pApp) await pApp.close(); if (pExt) await pExt.close(); pApp = await page(false); pExt = await page(true); };
  // L'APP : composerBordereaux avec ses lignes, son réglage (vide : le défaut), la réponse publiée.
  const imprimerApp = (lignes, b64, abo, fiches = FICHES) => pApp.evaluate(async ({ lignes, b64, abo, fiches }) => {
    const A = globalThis.__vrmBordereauxApp; A.poserContexte({ donnees: { vinted_annonce_numeros: fiches } }); A.poserAbonnement(abo || undefined); A.poserLangue('fr');
    if (A.lectureSeuleActive()) return { ferme: true };
    const oct = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
    const r = await A.composerBordereaux(lignes.map((l) => ({ numero: l.numero, title: l.title, pdfBuf: oct(b64), cle: l.tx, site: l.site, ...(l.itemId ? { itemId: l.itemId } : {}), retour: !!l.retour })), () => null, { apercu: false });
    return { octets: Array.from(r.bytes), nom: r.filename, offrePasLue: r.offrePasLue, dits: A.ditsDuContexte() };
  }, { lignes, b64, abo: abo === undefined ? null : abo, fiches });
  const imprimerExt = (r) => pExt.evaluate(async (r) => { const x = await window.__unSeulPdf(r); return x ? { ok: x.ok, code: x.code || '', octets: x.octets ? Array.from(x.octets) : null, nom: x.nom || '', moteur: !!x.moteur, offrePasLue: x.offrePasLue || 0 } : null; }, r);
  const textes = (p, oct) => p.evaluate(async (oct) => { const L = globalThis.pdfjsLib; const d = await L.getDocument({ data: new Uint8Array(oct), isEvalSupported: false }).promise; const out = []; for (let i = 1; i <= d.numPages; i++) { const t = await (await d.getPage(i)).getTextContent(); out.push(t.items.map((x) => x.str).join(' ').replace(/\s+/g, ' ')); } return out; }, oct);
  const dossier = arg('--captures');
  const capter = (nom, oct) => { if (!dossier || !oct) return; fs.mkdirSync(dossier, { recursive: true }); const f = path.join(dossier, nom + '.pdf'); fs.writeFileSync(f, Buffer.from(oct)); const z = spawnSync('pdftoppm', ['-png', '-r', '80', f, path.join(dossier, nom)], { encoding: 'utf8' }); if (z.status) console.log('⚠️ pdftoppm : ' + (z.stderr || '').slice(0, 200)); };
  // UN CAS : l'extension (fond + panneau) contre l'app, mêmes ventes, même réponse d'abonnement.
  async function cas(nom, { abo, txs = ['801', '802', '803'], pdf = A4, fiches = FICHES, retour = false, extra = {} }) {
    await neuves();
    const f = monde({ fiches, abo, pdf });
    const r = await f.envoyer(retour ? { from: 'vrm-badge', action: 'bordereauRetour', tx: txs[0], compte: U, titre: 'Veste en jean', ...extra } : { from: 'vrm-badge', action: 'bordereauxUnPdf', txs, ...extra }, ongletV);
    const app = await imprimerApp(lignesApp(txs, fiches), pdf, abo, fiches);
    const ext = r && r.ok ? await imprimerExt(r) : null;
    if (app && app.octets) capter(`${nom}-app`, app.octets); if (ext && ext.octets) capter(`${nom}-extension`, ext.octets);
    const tApp = app && app.octets ? await textes(pApp, app.octets) : null;
    return { r, app, ext, tApp };
  }
  const memes = (x) => !!(x.app && x.app.octets && x.ext && x.ext.octets && sansDates(x.app.octets) === sansDates(x.ext.octets));
  try {
    // ── 1. ABONNEMENT ACTIF (N° de VRM) : « N° 204 » par identité ; l'autre annonce au même titre : « <titre> · N° ? ».
    let x = await cas('actif', { abo: ABO.actif });
    dit(x.ext && x.ext.moteur === true, 'actif : le panneau imprime par le moteur de l’app', x.ext && { ok: x.ext.ok, code: x.ext.code });
    dit(memes(x), 'actif : le PDF de l’extension = celui de l’app (mêmes objets, seules les dates de création diffèrent)', x.ext && x.app && [x.ext.octets && x.ext.octets.length, x.app.octets && x.app.octets.length]);
    dit(x.ext && x.app && x.ext.nom === x.app.nom && /^bordereaux-3/.test(x.app.nom), 'actif : le même nom de fichier', [x.ext && x.ext.nom, x.app && x.app.nom]);
    dit(x.tApp && /N° 204/.test(x.tApp[0]) && x.tApp.some((t) => /Nike Air Max 90.*N° \?/.test(t)) && !x.tApp.slice(1).some((t) => /204/.test(t)), 'actif : « N° 204 » sur SA vente ; même titre, autre annonce : « … · N° ? », jamais le 204', x.tApp);
    dit(x.tApp && x.tApp.length >= 3 && /COLIS INVENTE/.test(x.tApp[0]), 'actif : un PDF, un bordereau après l’autre, dans l’ordre de la sélection', x.tApp && x.tApp.length);
    // ── 2. EXTENSION (9,99 €) : aucun N° de VRM.
    x = await cas('extension', { abo: ABO.extension });
    dit(memes(x), 'offre Extension : le PDF de l’extension = celui de l’app');
    dit(x.tApp && !x.tApp.some((t) => /N° 204|N° \?/.test(t)) && /Nike Air Max 90/.test(x.tApp[0]), 'offre Extension : le titre, aucun N° de VRM, jamais « N° ? »', x.tApp);
    // ── 3. PAS SU (aucune réponse) : le titre seul, dit.
    x = await cas('pas-su', { abo: ABO.passu });
    dit(memes(x), '« pas su » : le PDF de l’extension = celui de l’app');
    dit(x.tApp && !x.tApp.some((t) => /204/.test(t)) && x.app.offrePasLue > 0 && x.ext && x.ext.offrePasLue === x.app.offrePasLue, '« pas su » : le titre seul, aucun N°, et c’est dit (comme l’app)', [x.tApp, x.app && x.app.offrePasLue, x.ext && x.ext.offrePasLue]);
    // ── 4. ACCÈS OFFERT (paiement fermé, `obligatoire: false`) : les N°, comme l'app.
    x = await cas('acces-offert', { abo: ABO.offert });
    dit(memes(x), 'accès offert : le PDF de l’extension = celui de l’app');
    dit(x.tApp && /N° 204/.test(x.tApp[0]), 'accès offert : « N° 204 », comme dans l’app', x.tApp && x.tApp[0]);
    // ── 5. ABONNEMENT FINI (lecture seule) : rien d'imprimé, comme l'app (chaque clic arrêté).
    x = await cas('fini', { abo: ABO.fini });
    dit(x.app && x.app.ferme === true && x.r && x.r.ok === false && x.r.code === 'abonnement' && !x.r.pdfs, 'abonnement fini : l’app est en lecture seule, l’extension n’imprime rien (aucun PDF rendu)', x.r);
    // ── 6. DEUX ARTICLES SOUS UN N° : la question d'abord ; SA réponse ⇒ le même PDF que l'app.
    const deux = { ...FICHES, 5999: { numero: '204', accountId: U, title: 'Adidas Samba' } };
    x = await cas('doubles', { abo: ABO.actif, fiches: deux, txs: ['801'] });
    dit(x.r && x.r.ok === false && x.r.code === 'douteux' && x.r.douteux && x.r.douteux.doubles[0].num === '204' && !x.r.pdfs, 'deux articles sous le N° 204 : la question d’abord, aucun PDF', x.r);
    x = await cas('doubles-confirme', { abo: ABO.actif, fiches: deux, txs: ['801'], extra: { numerosVerifies: true } });
    dit(memes(x) && /N° 204/.test(x.tApp[0]), 'SA réponse « c’est le bon article » : le même PDF que l’app, « N° 204 »', x.tApp);
    // ── 7. RETOUR : le cartouche RETOUR de l'app.
    x = await cas('retour', { abo: ABO.actif, txs: ['7001'], retour: true });
    dit(memes(x), 'retour : le PDF de l’extension = celui de l’app');
    dit(x.tApp && /RETOUR/.test(x.tApp[0]) && /N° 330/.test(x.tApp[0]) && /pas une vente/.test(x.tApp[0]), 'retour : « RETOUR », « N° 330 » (l’article de CET achat), « pas une vente »', x.tApp && x.tApp[0]);
    // ── 8. ÉTIQUETTE 10×15 sur imprimante classique : la même pose que l'app.
    x = await cas('etiquette-10x15', { abo: ABO.actif, txs: ['801'], pdf: PETIT });
    dit(memes(x), 'étiquette 10×15 : le PDF de l’extension = celui de l’app');
  } catch (e) { dit(false, 'exception', e && e.stack); }
  await nav.close(); fs.rmSync(tmp, { recursive: true, force: true });
  console.log(ko ? `❌ audit-bordereaux-pareils : ${ko} rouge(s) sur ${n}` : `✅ audit-bordereaux-pareils : ${n} verts`); process.exit(ko ? 1 : 0);
})();
