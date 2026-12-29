#!/usr/bin/env node
// audit-bordereau-extension (26 déc.) — L'ACCUEIL À 9,99 € SANS MONTANT, CE QUI S'ÉCRIT SUR LE BORDEREAU, LES MOTS QUI L'ARRÊTENT.
// Le VRAI background.js (scripts/_fond-vm.cjs), le vrai assembleur (vrm-pdf.js + pdf-lib), le vrai dessin (vrm-accueil.js). Tout est inventé.
//   A. le texte exact de chaque choix, par identité, la porte de l'offre ;  B. le PDF : page gardée, texte dans SA bande, au mot ;
//   C. chaque formulation de la liste arrête (≥ 10 000), aucune phrase ordinaire n'arrête ; date lue, 48 h, familles, SES mots ;
//   D. génération seule : arrêtée, pas lue, permise, jamais deux fois, « Générer quand même » ;  E. l'accueil Starter / Pro.
// `--mutations` : chaque règle réaffaiblie doit rougir.   `--src <background.js>` : une autre copie (preuve sur le code d'avant).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { spawnSync } = require('child_process');
const R = path.join(__dirname, '..'), EXT = path.join(R, 'vinted-sync-extension');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const { ouvrirPanneau } = require('./_panneau-impression.cjs');
const { liste, NORMALES } = require('./mots-bordereau.cjs');
const SRC = cheminSource(), lireExt = (f) => fs.readFileSync(path.join(path.dirname(SRC), f), 'utf8');
if (process.argv.includes('--mutations')) {
  const os = require('os'), M = [
    ['background.js', "if (gd.etat !== 'ok') {", "if (gd.etat === 'jamais') {", 'la garde ne bloque plus'],
    ['background.js', "if (!r || !r.ok) return poser({ etat: 'passu'", "if (!r || !r.ok) return poser({ etat: 'ok'", 'pas lue vaut oui'],
    ['background.js', "memo[tx].ok === true || ", '', 'une génération réussie peut se rejouer'],
    ['background.js', "const item = !lot && vus.length === 1 ? vus[0] : '';", "const item = vus[0] || '';", 'deux annonces : la première'],
    ['background.js', "if (k === 'vrm' && !ctx.vrmPermis)", "if (k === 'vrm' && false)", 'le N° de VRM à 9,99 €'],
    ['background.js', "if (!(f && f.tx", "if (!(f && f.tx", ''],
    ['vrm-pdf.js', 'page.scaleContent(s, s);', '', 'la bande recouvre le bordereau'],
    ['vrm-accueil.js', "${d.pro && pj.n ? `<i>${esc(eur(pj.eur))}</i>` : ''}", "${pj.n ? `<i>${esc(eur(pj.eur))}</i>` : ''}", 'le chiffre d’affaires à 9,99 €'],
  ].filter((m) => m[3]);
  let rate = 0;
  for (const [f, a, b, nom] of M) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'bext-'));
    // (29 déc.) tout le dossier : le panneau injecte aussi pdf.js et le moteur de l'app.
    for (const x of fs.readdirSync(EXT).filter((y) => /\.(js|json)$/.test(y) && fs.statSync(path.join(EXT, y)).isFile())) { const s = fs.readFileSync(path.join(EXT, x), 'utf8'); if (x === f && !s.includes(a)) { console.log('❌ mutation introuvable : ' + nom); rate++; } fs.writeFileSync(path.join(d, x), x === f ? s.replace(a, b) : s); }
    const r = spawnSync(process.execPath, [__filename, '--src', path.join(d, 'background.js'), '--court'], { encoding: 'utf8' }); fs.rmSync(d, { recursive: true, force: true });
    console.log(`${r.status ? '✅ rouge' : '❌ VERT'} · ${nom}`); if (!r.status) rate++;
  }
  process.exit(rate ? 1 : 0);
}
let ko = 0, n = 0; const dit = (ok, nom, det) => { n++; if (!ok) { ko++; console.log(`❌ ${nom}${det !== undefined ? ' — ' + (typeof det === 'string' ? det : JSON.stringify(det)) : ''}`); } else if (!process.argv.includes('--court')) console.log('✅ ' + nom); };
const U = '111', J = 86400000, T0 = Date.now(), iso = (t) => new Date(t).toISOString(), PDF = 'JVBERi0' + 'A'.repeat(200);
const ongletV = { tab: { id: 7, url: 'https://www.vinted.fr/' }, url: 'https://www.vinted.fr/', frameId: 0 };
const vente = (tx, item, titre, o = {}) => ({ transaction_id: Number(tx), item_id: item, conversation_id: Number('9' + tx), title: titre, status: 'Le paiement a été validé', transaction_user_status: 'needs_action', date: iso(T0 - J), price: { amount: '40', currency_code: 'EUR' }, ...o });
function monde({ ventes = [], messages = {}, lirePas = false, bleam = { actif: true }, tampons = null, plan = 'extension', plus = {}, main = {} } = {}) {
  const lignes = { main: { vinted_annonce_numeros: { 5001: { numero: '204', accountId: U } }, vinted_buyprice_by_num: {}, ...(tampons ? { vrm_tampons: tampons } : {}), vinted_bleam: { v: 1, comptes: { [U]: { bordereau: bleam } } }, ...main },
    [`harvest_${U}_orders_sold`]: { capturedAt: iso(T0 - 60000), nItems: ventes.length, payload: { my_orders: ventes } },
    [`harvest_${U}_listings`]: { capturedAt: iso(T0 - 60000), nItems: 2, payload: { items: [{ id: 5001, title: 'Nike Air Max 90 blanches 42' }, { id: 5002, title: 'Nike Air Max 90 blanches 42' }] } },
    vinted_item_details: { 5001: { description: 'Très bon état, avec boîte. N°117' }, 5002: { description: 'Portées trois fois, sans boîte' } }, vinted_listing_dates: {},
    [`harvest_${U}_wreq_api_v2_transactions_id_shipment_order`]: { body: JSON.stringify({ seller_address_id: 42, drop_off_type: null, label_type: null }) }, ...plus };
  for (const v of ventes) lignes[`harvest_${U}_conv_9${v.transaction_id}`] = { capturedAt: iso(T0 - J), payload: { conversation: { id: Number('9' + v.transaction_id), transaction: { id: v.transaction_id }, opposite_user: { id: 7000 } } } };
  const f = faireFond({ src: SRC, lignes, store: { vrmCloisonne: true }, connecte: U, vinted: (q) => {
    const c = /\/api\/v2\/conversations\/(9\d+)$/.exec(String(q.chemin || '')), M = String(q.methode || 'GET').toUpperCase();
    if (c && M === 'GET') { const tx = c[1].slice(1); if (lirePas) return { status: 500, body: {} }; return { status: 200, body: { code: 0, conversation: { id: Number(c[1]), transaction: { id: Number(tx) }, opposite_user: { id: 7000 }, messages: (messages[tx] || []).map((m) => ({ entity_type: 'message', entity: { user_id: m.moi ? Number(U) : 7000, body: m.t }, created_at_ts: Math.floor((m.at || T0) / 1000) })) } } }; }
    return { status: 200, body: { code: 0 } };
  } });
  f.ctx.attendreEcriture = async () => ({ ok: true }); f.ctx.porteDiscretion = async () => null; f.ctx.secuGeste = async () => null; f.ctx.garde = async () => null; f.ctx.recupererLabelInsiste = async () => ({ ok: false, raison: 'banc' });
  // (29 déc.) La capture range la lecture de SON numéro écrit (`numEcrit`), comme la vraie ; l'abonnement est la réponse du serveur.
  for (const it of lignes[`harvest_${U}_listings`].payload.items) { const dsc = (lignes.vinted_item_details[it.id] || {}).description || ''; if (dsc.trim()) it.numEcrit = f.ctx.lectureNumeroDescription(dsc); }
  f.ctx.abonnementBrut = async () => (plan === null ? undefined : { ok: true, plan, statut: 'active', acces: true, droits: { numerosVrm: plan === 'pro', plateformes: ['vinted'] } });
  const pro = plan === 'pro'; f.ctx.offrePanneau = async () => (plan === null ? { etat: 'pas-su', plan: null } : { etat: 'lu', plan, droits: { numerosVrm: pro, ia: pro, compta: pro, stock: pro } });
  return f;
}
const commandes = (f) => f.j.vinted.filter((x) => /\/shipment\/order$/.test(x.chemin) && String(x.methode).toUpperCase() !== 'GET').map((x) => (/transactions\/(\d+)/.exec(x.chemin) || [])[1]);
const G = (f) => f.store.vrmBordGarde && f.store.vrmBordGarde[U] ? f.store.vrmBordGarde[U] : {};
(async () => {
  const { jugerConversation, dateDite } = await import(path.join(R, 'src/bordereaux/gardeConversation.js'));
  // ── A. LE TEXTE
  try {
    const V = [vente('801', 5001, 'Nike Air Max 90 blanches 42'), vente('802', 5002, 'Nike Air Max 90 blanches 42'), vente('803', 5999, 'Veste en jean bleue'), vente('804', 5001, 'Lot de 2 articles')];
    // (29 déc.) Un VRAI PDF inventé (une page A4, une fausse adresse) : le moteur de l'app le lit pour y poser le tampon.
    const VRAI = await (async () => { const PL = require(path.join(R, 'node_modules', 'pdf-lib')), d = await PL.PDFDocument.create(), pg = d.addPage([595.28, 841.89]), fo = await d.embedFont(PL.StandardFonts.Helvetica);
      pg.drawRectangle({ x: 10, y: 380, width: 283, height: 420, borderColor: PL.rgb(0, 0, 0), borderWidth: 1 }); pg.drawText('COLIS INVENTE A4', { x: 30, y: 700, size: 12, font: fo }); pg.drawText('DESTINATAIRE INVENTE', { x: 30, y: 520, size: 10, font: fo });
      return Buffer.from(await d.save()).toString('base64'); })();
    const plus = { [`harvest_${U}_txn_804`]: { payload: { transaction: { id: 804, item_id: 5001, is_bundle: true } } } }; for (const v of V) plus[`harvest_${U}_label_${v.transaction_id}`] = { pdfB64: VRAI, tx: String(v.transaction_id), item: String(v.item_id), items: [String(v.item_id)] };
    // (29 déc., bordereaux pareils) Le texte est jugé sur le bordereau IMPRIMÉ : la réponse du fond passe par la vraie fonction du
    //   panneau (`unSeulPdf` + le moteur de l'app, Chromium) et l'on lit la page de chaque vente (scripts/_panneau-impression.cjs).
    const P = await ouvrirPanneau(path.dirname(SRC)), voir = process.argv.includes('--voir');
    const imprime = async (choix, mots, plan) => { const f = monde({ ventes: V, plus, plan }); f.ctx.chrome.scripting.executeScript = async () => []; const p = await f.envoyer({ from: 'vrm-badge', action: 'etiquetteBordereau', quoi: 'poser', choix, mots }, ongletV); const r = await f.envoyer({ from: 'vrm-badge', action: 'bordereauxUnPdf', txs: ['801', '802', '803', '804'] }, ongletV); const x = r && r.ok ? await P.imprimer(r) : null; if (voir) console.log(choix, mots, plan, JSON.stringify(x && x.parTx)); return { p, f, x, e: Object.fromEntries(Object.entries((x && x.parTx) || {}).map(([k, v]) => [k, v.replace(/^COLIS INVENTE A4 DESTINATAIRE INVENTE ?(Créé par vrm\.center ?)?/, '')])) }; };
    const f0 = monde({ ventes: V, plus }), l0 = await f0.envoyer({ from: 'vrm-badge', action: 'etiquetteBordereau', quoi: 'lire' }, ongletV);
    dit(l0 && l0.ok && l0.vu === false, 'jamais choisi ⇒ l’extension demande', l0);
    // (28 déc., lot tampon — Julien : « dans l'extension, il n'y a pas de tamponnage » ; « si je choisis pas, juste le titre ») jamais
    //    choisi ⇒ le réglage de l'app par défaut, comme l'app : à 9,99 € (le monde de ce banc) SON numéro écrit dans SON annonce (lireNumeroEcrit, comme l'app), sinon le titre ; jamais un N° de VRM. Détail : audit-tampon-extension.
    { const r = await f0.envoyer({ from: 'vrm-badge', action: 'bordereauxUnPdf', txs: ['801'] }, ongletV), x = r && r.ok ? await P.imprimer(r) : null, e = (x && x.parTx && x.parTx[801]) || ''; dit(x && x.moteur && /N° 117/.test(e) && e.includes('Nike Air Max 90 blanches 42') && !/204/.test(e), 'jamais choisi ⇒ le réglage de l’app : à 9,99 €, SON numéro marqué dans SON annonce (« N°117 ») et le titre, jamais le N° de VRM', e); }
    { const a = await f0.envoyer({ from: 'vrm-badge', action: 'etiquetteBordereau', quoi: 'apercu', tx: '801' }, ongletV); dit(a && a.apercu && a.apercu.mots_titre[2].grand === '90 blanches 42' && a.apercu.titreSeul.grand === 'Nike Air Max 90 blanches 42' && a.apercu.vrm === null, 'aperçu de chaque choix sur la vraie vente ; le N° de VRM n’est pas montré à 9,99 €', a && a.apercu); }
    let r = await imprime('titre'); dit(r.p && r.p.ok && r.p.vu === true && r.e[801] === 'Nike Air Max 90 blanches 42', 'choix « titre » retenu et écrit', [r.p, r.e[801]]);
    { const l = await r.f.envoyer({ from: 'vrm-badge', action: 'etiquetteBordereau', quoi: 'lire' }, ongletV); dit(l && l.vu === true && l.choix === 'titre', 'le choix est relu, plus jamais redemandé', l); }
    dit(r.e[803] === 'Veste en jean bleue', 'annonce pas lue ⇒ le titre de la vente (comme l’app)', r.e[803]);
    r = await imprime('mots_titre', 2); dit(/^blanches 42\b/.test(r.e[801] || ''), 'les 2 derniers mots du titre', r.e[801]);
    r = await imprime('mots_desc', 3); dit(/^avec boîte\. N°117\b/.test(r.e[801] || '') && /^fois, sans boîte\b/.test(r.e[802] || ''), 'les 3 derniers mots de la description de SON annonce (deux annonces au même titre)', [r.e[801], r.e[802]]);
    dit(/^Lot de 2 articles\b/.test(r.e[804] || '') && !/N°117|boîte/.test(r.e[804] || ''), 'un lot ⇒ le titre de la vente, jamais une annonce prise au hasard', r.e[804]);
    // (29 déc.) « Son numéro » suit la règle de l'APP (`lireSku` : SON numéro vendeur, réglé dans l'app) — l'ancienne règle propre à
    //   l'extension lisait « 117 » dans la description ; l'app, sans règle de numéro vendeur posée, n'écrit rien de plus. Jamais le N° de VRM à 9,99 €.
    r = await imprime('numero'); dit(r.x && r.x.moteur && !/204|117/.test(r.e[801] || '') && (r.e[802] || '').startsWith('Nike Air Max 90 blanches 42') && !/\d{3}/.test((r.e[802] || '').replace('Nike Air Max 90 blanches 42', '')), 'SON numéro selon la règle de l’app ; aucun ⇒ rien d’inventé, le titre si rien d’autre', [r.e[801], r.e[802]]);
    r = await imprime('rien'); dit(r.p.ok && r.x && r.e[801] === '', 'rien ⇒ rien', r.e[801]);
    r = await imprime('vrm', 3, 'extension'); dit(r.p && r.p.ok === false && r.p.code === 'offre', 'le N° donné par VRM : refusé à 9,99 €', r.p);
    r = await imprime('vrm', 3, null); dit(r.p && r.p.ok === false && r.p.code === 'lecture', 'offre pas lue ⇒ refusé aussi (pas su ne vaut pas oui)', r.p);
    r = await imprime('vrm', 3, 'pro'); dit(r.p.ok && /N° 204/.test(r.e[801] || '') && (r.e[802] || '').includes('Nike Air Max 90 blanches 42 · N° ?'), 'à 19,99 € : « N° 204 », et « <titre> · N° ? » si l’article n’a pas de N°', [r.e[801], r.e[802]]);
    await P.fermer();
  } catch (e) { dit(false, 'A — exception', e && e.stack); }
  // ── B. LE PDF
  try {
    const c = { console, atob, Uint8Array, ArrayBuffer, TextEncoder, TextDecoder, setTimeout }; c.globalThis = c; c.window = c; c.self = c; vm.createContext(c);
    vm.runInContext(lireExt('pdf-lib.min.js'), c); vm.runInContext(lireExt('vrm-pdf.js'), c); const L = c.PDFLib;
    const source = async (w, h, rot) => { const d = await L.PDFDocument.create(), p = d.addPage(vm.runInContext('(a, b) => [a, b]', c)(w, h)); p.drawRectangle({ x: 1, y: 1, width: w - 2, height: h - 2 }); if (rot) p.setRotation(L.degrees(rot)); return Buffer.from(await d.save()).toString('base64'); };
    const long = 'Nike Air Max 90 blanches taille 42 très bon état avec boîte d’origine facture et lacets de rechange jamais portés';
    const r = await c.__vrmAssemblerPdf([{ tx: '1', b64: await source(595, 842), etiquette: { grand: 'N° 117', petit: 'Nike' } }, { tx: '2', b64: await source(283, 425), etiquette: { grand: long, petit: '' } }, { tx: '3', b64: await source(425, 283, 90), etiquette: { grand: '😀 blanches 42 😀' } }, { tx: '4', b64: await source(595, 842), etiquette: { grand: '' } }]);
    const d = await L.PDFDocument.load(r.octets), pg = d.getPages();
    dit(r.ok && pg.length === 4 && r.inclus[0].ecrit === 'N° 117', 'le texte est écrit, une page par bordereau', r.inclus);
    dit(pg[0].getWidth() === 595 && pg[0].getHeight() === 842 && pg[1].getHeight() === 425 && pg[2].getRotation().angle === 90, 'la page garde sa taille et son sens');
    dit(/\.\.\.$/.test(r.inclus[1].ecrit) && long.replace(/’/g, "'").startsWith(r.inclus[1].ecrit.slice(0, -3) + ' '), 'trop long ⇒ raccourci au mot, jamais coupé dedans', r.inclus[1].ecrit);
    dit(r.inclus[2].ecrit === 'blanches 42', 'un émoji ne casse rien', r.inclus[2].ecrit); dit(r.inclus[3].ecrit === '', 'rien à écrire ⇒ bordereau tel quel');
    const zlib = require('zlib'), flux = (p) => { const x = d.context.lookup(p.node.get(L.PDFName.of('Contents'))); return x.asArray().map((ref) => { const s = d.context.lookup(ref); const o = Buffer.from(s.contents); try { return zlib.inflateSync(o).toString('latin1'); } catch (_) { return o.toString('latin1'); } }).join('\n'); };
    const cm = /(0\.\d+) 0 0 (0\.\d+) 0 0 cm/.exec(flux(pg[0])), re = [...flux(pg[0]).matchAll(/1 0 0 1 (-?[\d.]+) (-?[\d.]+) cm/g)].map((m) => Number(m[2])), bas = re.find((y) => y > 700);
    dit(!!cm && cm[1] === cm[2] && Number(cm[1]) > 0.93 && Number(cm[1]) < 1 && bas && 842 * Number(cm[1]) <= bas + 0.01, 'le bordereau est réduit d’autant que la bande : jamais recouvert, jamais déformé', { cm: cm && cm[0], bas });
    dit(!/ 0 0 0\.\d+ 0 0 cm/.test(flux(pg[3])), 'sans texte, aucune réduction');
  } catch (e) { dit(false, 'B — exception', e && e.stack); }
  // ── C. LES MOTS
  try {
    const l = liste(), un = (x, at) => jugerConversation([{ deMoi: x.qui === 'v', texte: x.t, at: at || T0 }], null, { achatLe: T0 - 3600000 });
    const passe = process.argv.includes('--court') ? [] : l.filter((x) => !un(x));
    dit(l.length >= 10000 && !passe.length, `${l.length} formulations, chacune arrête`, passe.slice(0, 5).map((x) => x.t));
    const faux = NORMALES.filter((x) => un(x)); dit(NORMALES.length >= 300 && !faux.length, `${NORMALES.length} phrases ordinaires, aucune n’arrête`, faux.slice(0, 5).map((x) => x.t));
    const j = (t, o = {}, reg = null) => jugerConversation([{ deMoi: o.moi === true, texte: t, at: o.at || T0 }], reg, { achatLe: T0 - 3600000 });
    for (const [t, f] of [['Pas envoyer avant lundi svp', 'attendre'], ['je me suis tromper de taille', 'annuler'], ['on peut changer de point relais ?', 'adresse'], ['pouvez-vous vérifier la semelle avant d’envoyer', 'question'], ['c’est une ARNAQUE', 'mefiance']]) { const r = j(t); dit(r && r.famille === f, `famille ${f}`, r); }
    dit(!!j('je ne peux pas envoyer cette semaine', { moi: true }) && (j('désolé, il est abîmé', { moi: true }) || {}).famille === 'vendeur' && !j('il est abîmé'), 'un message du VENDEUR arrête aussi', j('je ne peux pas envoyer cette semaine', { moi: true }));
    for (const t of ['pas d’erreur', 'vous pouvez envoyer', 'annulé puis racheté', 'n’annulez pas']) dit(!j(t), `fausse alerte : « ${t} »`, j(t));
    dit(!j('je veux annuler', { at: T0 - 5 * J }) && !!j('je veux annuler', { at: T0 - J }), 'seuls comptent les messages d’après l’achat et des 48 h d’avant');
    dit(!j('on peut annuler', {}, { coupees: ['annuler'] }) && !!j('remise en main propre possible', {}, { plus: ['main propre'] }) && !j('en vacances', {}, { moins: ['en vacances'] }), 'famille coupée, mot ajouté, mot retiré');
    const le = Date.parse('2026-12-26T12:00:00Z'); dit(dateDite('pas avant le 3 janvier', le) === '2027-01-03' && dateDite('après lundi', le) === '2026-12-28' && dateDite('le 3 ou le 5 janvier', le) === null && dateDite('bientôt', le) === null, 'la date est lue ; ambiguë ⇒ aucune');
  } catch (e) { dit(false, 'C — exception', e && e.stack); }
  // ── D. LA GÉNÉRATION SEULE
  try {
    const V = [vente('901', 5001, 'Nike'), vente('902', 5002, 'Adidas')];
    let f = monde({ ventes: V, messages: { 901: [{ t: 'Bonjour, ne pas envoyer avant le 3 janvier svp' }], 902: [{ t: 'Merci, bonne journée' }] } });
    await f.ctx.genererBordereauxEnAttente(U);
    dit(!commandes(f).includes('901') && G(f)[901] && G(f)[901].etat === 'arrete' && G(f)[901].famille === 'attendre' && !!G(f)[901].date, 'un message dit d’attendre ⇒ rien n’est généré, la raison et la date sont gardées', [commandes(f), G(f)[901]]);
    dit(commandes(f).filter((x) => x === '902').length === 1 && !G(f)[902], 'conversation ordinaire ⇒ générée une fois', commandes(f));
    if (f.store.vrmBordFaits && f.store.vrmBordFaits[902]) f.store.vrmBordFaits[902].t = 1;
    await f.ctx.genererBordereauxEnAttente(U); dit(commandes(f).filter((x) => x === '902').length === 1, 'jamais deux générations pour une vente, même des heures plus tard', commandes(f));
    const li = [{ tx: '901', etat: 'a_expedier', bordereau: false }, { tx: '902', etat: 'a_expedier', bordereau: false }]; if (f.ctx.poserGardeVentes) await f.ctx.poserGardeVentes(U, li);
    dit(li[0].garde && /3 janvier/.test(li[0].garde.texte) && li[0].garde.qui === 'acheteur' && !li[1].garde, 'la ligne dit pourquoi, avec le message', li[0]);
    { const r = await f.envoyer({ from: 'vrm-badge', action: 'gardeBordereau', quoi: 'rappeler', tx: '901' }, ongletV); dit(r && r.ok && r.date === G(f)[901].date && G(f)[901].rappel === r.date, 'le rappel prend la date LUE', r); }
    { let vu = null; f.ctx.bordereauxCommanderCarte = async (m) => { vu = m; return { ok: true, acceptes: [{ tx: m.txs[0] }], refus: [] }; }; await f.envoyer({ from: 'vrm-badge', action: 'gardeBordereau', quoi: 'forcer', tx: '901', confirme: true }, ongletV); dit(vu && vu.txs.join() === '901' && vu.confirme === true && G(f)[901].force === true, '« Générer quand même » passe par la commande confirmée de toujours', vu); }
    f = monde({ ventes: V, lirePas: true }); await f.ctx.genererBordereauxEnAttente(U); dit(!commandes(f).length && G(f)[901] && G(f)[901].etat === 'passu', 'conversation pas lue ⇒ rien n’est généré', [commandes(f), G(f)]);
    f = monde({ ventes: V, bleam: { actif: false } }); await f.ctx.genererBordereauxEnAttente(U); dit(!commandes(f).length && !Object.keys(G(f)).length, 'éteint (par défaut) ⇒ rien');
    f = monde({ ventes: V, bleam: { actif: true, garde: { coupees: ['attendre'] } }, messages: { 901: [{ t: 'pas envoyer avant lundi' }] } }); await f.ctx.genererBordereauxEnAttente(U); dit(commandes(f).includes('901'), 'SA famille coupée est respectée', commandes(f));
  } catch (e) { dit(false, 'D — exception', e && e.stack); }
  // ── E. L'ACCUEIL
  try {
    const c = { console, setTimeout, clearTimeout, Intl, Date, URL, navigator: { language: 'fr-FR' }, chrome: { runtime: { getURL: (x) => x }, storage: { local: { get() {}, set() {} }, onChanged: { addListener() {} } } }, document: { documentElement: {}, addEventListener() {}, createElement: () => ({ style: {}, setAttribute() {} }) }, addEventListener() {} }; c.window = c; c.globalThis = c; c.self = c; vm.createContext(c);
    vm.runInContext(lireExt('vrm-ui.js'), c); vm.runInContext(lireExt('vrm-accueil.js'), c); const A = c.VRM_ACCUEIL, TU = (k, v) => c.VRM_UI.T(k, v), esc = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    const { IA_EN_LIGNE } = await import(path.join(R, 'api/_lib/plan-offres.js'));
    const eur = (x) => x + ' €', page = (pro) => { const ia = IA_EN_LIGNE[pro ? 'pro' : 'extension'].annonces; return A.page({ TU, esc, H: { vignette: () => '', avatar: () => '', depuis: () => '1 h', euros: eur, transporteur: () => '', etat: () => '', bouton: () => '', ecrit: '', auto: null, parrainage: '' },
      d: { maintenant: T0, langue: 'fr-FR', jours: 7, pro, offre: { plan: pro ? 'pro' : 'extension', nom: pro ? 'Pro' : 'Starter', comptes: null, ia: { reste: ia, total: ia } }, ventes: { lu: T0, total: 2, liste: [{ tx: '1', titre: 'A', prix: 31, date: T0 - 1000, vendue: true, etat: 'a_expedier' }, { tx: '2', titre: 'B', prix: 46, date: T0 - 2000, vendue: true, etat: 'a_expedier' }] },
        nombres: { ventesJour: 2, aExpedier: 2, nonLus: 0, enVente: 1, offres: 0, aRetirer: 0 }, afaire: { su: true, prets: [], sansBordereau: 0, arretes: 0, offres: 0, nonLus: 0, aRetirer: 0, rappels: [] }, nouvelles: 0, jauge: null, semaine: null, lus: [],
        automatisations: [{ id: 'agent', titre: 'Agent VRM', on: false, verrou: !pro }, { id: 'offres', titre: 'Accepter les offres', on: true }],
        chiffres: pro ? { benefice: { n: 2, nCout: 2, net: 612, jours: [] }, stock: null, achats: { paye: 1, expedie: 1, relais: 1, relies: 2 }, acheteurs: null } : null } }); };
    const net = (h) => h.replace(/[\u00a0\u202f]/g, ' '), s = net(page(false)), p = net(page(true)), sansVentes = (h) => h.replace(/<ul class="mz-v"[\s\S]*?<\/ul>/, '');
    dit(/data-mz-offre="starter"/.test(s) && !/\d\s?€/.test(sansVentes(s)) && !s.includes('77 €'), 'Starter : aucun total en euros, aucun bénéfice chiffré', (/.{40}\d\s?€.{10}/.exec(sansVentes(s)) || [])[0]);
    dit(p.includes('612') && p.includes('77 €'), 'Pro : le bénéfice et le total sont là');
    dit((s.match(/<button type="button" data-offres-ouvrir="pro" (?:data-offres-sujet="[a-z]+" )?data-mz-avec-case=/g) || []).length === 4, 'les quatre cases « Avec Pro » sont des boutons vers Pro');
    dit(/data-mz-auto="agent" data-on="offre"><button type="button" data-offres-ouvrir="pro"/.test(s) && !/data-on="offre"/.test(p), 'une automatisation hors offre : cadenas vers Pro ; aucune en Pro');
    dit(/<button type="button" class="mz-ca" data-offres-ouvrir="pro" data-mz-verrou="ca"/.test(s) && (s.match(/class="mz-vr"/g) || []).length === 4 && !/mz-vr|mz-ca/.test(p), 'Starter : cadenas à la place du chiffre d’affaires et sur les quatre cases ; aucun en Pro');
    { const m = /data-mz-pro="achats"[\s\S]*?<p class="mz-gros"><b>(\d+)<\/b>[\s\S]*?<\/section>/.exec(p), b = m ? [...m[0].matchAll(/<\/i><\/i><b>(\d+)<\/b>/g)].map((x) => Number(x[1])) : []; dit(m && b.length === 3 && b.reduce((x, y) => x + y, 0) === Number(m[1]), '« Achats en cours » = la somme des barres', [m && m[1], b]); }
    dit(IA_EN_LIGNE.pro.annonces === 25 && !/\b(25|100|300)\b/.test(((/function page[\s\S]*?\n  \}/.exec(lireExt('vrm-accueil.js')) || [''])[0].match(/ia[^\n]*o_reste[^\n]*/) || [''])[0].replace(/<[^>]*>/g, '')), 'le quota IA de Pro est 25 dans la source unique, lu du serveur par l’accueil');
    // (28 déc., panneau dans sa langue) « Ce mois : » vient de la clé `mo_ca` (gras('mo_ca', ca)) : même règle, la case du CA et son
    // attribut data-mois-ca restent vides en Starter.
    const badge = lireExt('vrm-badge.js'); dit(/offreBasse6\(\) \? '' : `<span class="seg">\$\{gras\('mo_ca', ca\)\}/.test(badge) && /data-mois-ca="\$\{m\.ca == null \|\| offreBasse6\(\) \? '' :/.test(badge) && /offreBasse6\(\) \? null : ecart5/.test(badge) && /\$\{bas \? '' : `<div class="ls7-ca">/.test(badge), 'Starter : ni CA du mois, ni CA du lundi, ni écart achat / vente');
    // Les acheteurs (Pro) : une vente PROUVÉE seulement, par identifiant ; toucher ⇒ SA conversation.
    { const q = A.page({ TU, esc, H: { vignette: () => '', avatar: () => '', depuis: () => '1 h', euros: eur, transporteur: () => '', etat: () => '', bouton: () => '', ecrit: '', auto: null, parrainage: '' }, d: { maintenant: T0, langue: 'fr-FR', jours: 7, pro: true, offre: null, ventes: null, nombres: {}, afaire: { su: true, prets: [], rappels: [] }, lus: [], automatisations: [], chiffres: { acheteurs: [{ qui: 'a_ici', conv: '81001', ici: true }, { qui: 'b_vinted', conv: '81002', ici: false }] } } }); dit(/data-mz-conv="81001"/.test(q) && /\/inbox\/81002"[^>]*data-mz-conv-vinted="81002"/.test(q), 'toucher un acheteur ouvre SA conversation'); }
    { const f = monde(); const r = f.ctx.compterAcheteurs({ commandes: [{ transaction_id: 1, conversation_id: 11, date: iso(T0), price: { amount: '10', currency_code: 'EUR' } }, { transaction_id: 2, conversation_id: 12, date: iso(T0) }], prouvees: new Set(['1']), txs: [{ id: `harvest_${U}_txn_1`, ach: '7001', login: 'achete' }], convs: [{ cid: '11', opp: '7001', login: 'achete' }, { cid: '12', opp: '7002', login: 'ecrit' }], litiges: new Set(), notes: {} }); dit(Object.keys(r.gens).join() === '7001', 'une personne sans vente prouvée n’est pas un acheteur', r.gens); }
    dit(/acheteurs: acheteursAccueil9\(5\)/.test(badge) && /ach9\.gens\)\.sort/.test(badge), 'l’accueil lit les acheteurs prouvés, jamais la boîte');
  } catch (e) { dit(false, 'E — exception', e && e.stack); }
  console.log(ko ? `❌ audit-bordereau-extension : ${ko} rouge(s) sur ${n}` : `✅ audit-bordereau-extension : ${n} verts`); process.exit(ko ? 1 : 0);
})();
