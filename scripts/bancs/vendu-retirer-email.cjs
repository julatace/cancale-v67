require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour ce banc
// ═══════════════════════════════════════════════════════════════════════════
// BANC : « VENDU SUR UN SITE ⇒ À RETIRER SUR LES AUTRES, DÈS L'E-MAIL » (18 déc. 2026, lot vendue-retirer-partout)
//        node scripts/bancs/vendu-retirer-email.cjs [--mutation=prouve|lues|email|bilan|verifier|identite]
// ═══════════════════════════════════════════════════════════════════════════
// Julien (18 déc.) : « dès qu'un article est vendu sur un site, il faut le retirer sur les autres », et recevoir « attention,
// j'ai remarqué que le N°125 est vendu (vu par e-mail) : va vérifier, et retire-le sur Leboncoin / eBay ». Cas réel : une
// vente Vinted arrivée SEULEMENT par e-mail (l'extension ne l'avait pas captée) n'a déclenché ni retrait ni alerte.
//
// §4.10 : on EXÉCUTE la VRAIE route (api/email-inbound.js + api/_lib/push.js) contre une fausse base À ÉTAT, et un faux
// Web Push ; puis l'APP (la vraie fonction `fusionnerVenduEmail`) joint la ligne du serveur à SA liste, et le VRAI moteur
// de l'extension (règle `<retirer-partout-regle>`, src/retirerPartout.js `rpPlan`) et le VRAI guide de la feuille
// (api/_lib/retrait-guide.js) la lisent. Données inventées.
// §6.1 : copié dans un arbre d'avant (origin/main du 18 déc.) et lancé DEPUIS cet arbre, il est rouge (module absent).
// --mutation=… réaffaiblit une règle dans une copie temporaire (api/ et src/) : le banc DOIT sortir rouge.
const path = require('path');
const fs = require('fs');
const os = require('os');
let RACINE = path.join(__dirname, '..', '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (MUT) {
  const MUTS = {
    // une vente vue par e-mail SEULEMENT serait « prouvée » (l'extension retirerait seule)
    email: ['api/email-inbound.js', "let prouve = venduSur !== 'vinted' && v.prouve === true;", 'let prouve = true;'],
    // l'app mettrait une vente pas prouvée dans `items` (que lit l'extension)
    prouve: ['api/_lib/vendu-retirer.js', 'if (v.prouve === true) items.push(x); else', 'items.push(x); if (false)'],
    // la vente que l'app a lue elle-même ne ferait plus foi
    lues: ['api/_lib/vendu-retirer.js', '|| L.has(String(v.cle)) ', ''],
    // le N° ne serait plus noté comme dit : le bilan de l'extension redirait la même vente
    bilan: ['api/email-inbound.js', 'if (envoye === true) {', 'if (false) {'],
    // « à vérifier » (en ligne pas prouvé) redeviendrait le silence d'avant
    verifier: ['api/_lib/vendu-retirer.js', "aVerifier.add('leboncoin');", ';'],
    // le N° d'une vente Leboncoin pris dans le TITRE de l'annonce
    identite: ['api/_lib/double-vente.js', "if (ad.customRef) ext(refVRMDe(ad.customRef));", "if (ad.customRef) ext(refVRMDe(ad.customRef)); { const t = /n(\\d{1,5})\\b/i.exec(String(ad.subject || '')); if (t) push(t[1]); }"],
  };
  const m = MUTS[MUT];
  if (!m) { console.log('mutation inconnue : ' + MUT); process.exit(2); }
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-vr-'));
  process.on('exit', () => { try { fs.rmSync(dest, { recursive: true, force: true }); } catch (_) {} });   // la copie de src/ pèse : jamais laissée
  fs.cpSync(path.join(RACINE, 'api'), path.join(dest, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src'), path.join(dest, 'src'), { recursive: true });
  fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(dest, 'package.json'));
  fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(dest, 'node_modules'));
  const f = path.join(dest, m[0]);
  const s = fs.readFileSync(f, 'utf8');
  if (!s.includes(m[1])) { console.log('mutation « ' + MUT + ' » : motif introuvable'); process.exit(2); }
  fs.writeFileSync(f, s.replace(m[1], m[2]));
  RACINE = dest;
  console.log('⚠️  MUTATION « ' + MUT + ' » — ce banc DOIT sortir rouge.');
}

const A = '11111111-2222-3333-4444-555555555555';   // propriétaire de l'installation
const B = '99999999-8888-7777-6666-555555555555';   // second vendeur
process.env.VRM_OWNER_UID = A;
process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
process.env.EMAIL_INBOUND_SECRET='cle-banc-notifications';

const webpush = require(path.join(RACINE, 'node_modules', 'web-push'));
const pushes = [];
webpush.setVapidDetails = () => {};
webpush.sendNotification = async (sub, body) => { pushes.push({ endpoint: sub.endpoint, ...JSON.parse(body) }); return { statusCode: 201 }; };

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (m, f) => { try { await f(); } catch (e) { ko++; console.log(`❌ ${m} — a levé : ${String((e && e.stack) || e).split('\n').slice(0, 2).join(' ')}`); } };

// ── Fausse base à état, cloisonnée (owner, id) ─────────────────────────────
const base = new Map();                          // `${owner}|${id}` → data
let pannes = [];                                 // prédicats (url décodée) → la LECTURE répond 522
let acces = {};                                  // owner → booléen (abonnement)
const HTML522 = '<!DOCTYPE html><title>522</title>';
const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
const chemin = (data, expr) => {                 // data->a->b · data->>a
  const txt = expr.includes('->>');
  const ks = expr.replace(/^data/, '').split(/->>?/).filter(Boolean);
  let v = data;
  for (const k of ks) v = v && typeof v === 'object' ? v[k] : undefined;
  if (txt) return v == null ? null : (typeof v === 'object' ? JSON.stringify(v) : String(v));
  return v === undefined ? null : v;
};
const projeter = (sel, own, id, data) => {
  if (!sel || sel === '*') return { owner: own, id, data };
  const o = {};
  for (const part of sel.split(',')) {
    const [alias, expr] = part.includes(':') ? part.split(':') : [null, part];
    const e = expr.trim();
    const nom = alias || (e.startsWith('data') ? (e.split(/->>?/).pop()) : e);
    o[nom] = e === 'id' ? id : e === 'owner' ? own : e === 'data' ? data : chemin(data, e);
  }
  return o;
};
const lignes = (u) => {
  const f = [];
  for (const [k, v] of u.searchParams) if (!['select', 'on_conflict', 'limit', 'order'].includes(k)) f.push([k, v]);
  return [...base.entries()].filter(([cle, data]) => {
    const [own, id] = cle.split('|');
    return f.every(([k, v]) => {
      const val = k === 'id' ? id : k === 'owner' ? own : k.startsWith('data->>') ? chemin(data, k) : undefined;
      if (v === 'is.null') return val == null;
      if (v.startsWith('eq.')) return val === v.slice(3);
      if (v.startsWith('like.')) { const re = require('../_like.cjs').likeRegex(v.slice(5)); return re.test(String(val)); }
      return true;
    });
  });
};
global.fetch = async (url, opts = {}) => {
  const brut = String(url);
  const u = new URL(brut);
  const dec = decodeURIComponent(brut);
  const m = (opts.method || 'GET').toUpperCase();
  const prefer = String((opts.headers && (opts.headers.Prefer || opts.headers.prefer)) || '');
  if (u.pathname === '/rest/v1/rpc/vrm_acces_pour') { const q = JSON.parse(opts.body || '{}'); return rep(acces[q.u] !== false); }
  if (u.pathname === '/rest/v1/vinted_accounts') return rep([]);
  if (u.pathname !== '/rest/v1/app_data') return rep([]);
  const owner = (u.searchParams.get('owner') || '').replace(/^eq\./, '');
  if (m === 'POST') {
    const rows = JSON.parse(opts.body || '[]');
    const sansEcraser = /ignore-duplicates/.test(prefer);
    const rendus = [];
    for (const r of rows) { const cle = `${r.owner || A}|${r.id}`; if (sansEcraser && base.has(cle)) continue; base.set(cle, r.data); rendus.push(r); }
    return /return=representation/.test(prefer) ? rep(rendus, 201) : new Response('', { status: 201 });
  }
  if (m === 'PATCH') {
    const corps = JSON.parse(opts.body || '{}');
    const t = lignes(u);
    for (const [cle] of t) base.set(cle, corps.data);
    return /return=representation/.test(prefer) ? rep(t.map(([cle]) => ({ id: cle.split('|')[1], data: base.get(cle) }))) : new Response('', { status: 204 });
  }
  const sel = u.searchParams.get('select') || '';
  if (sel === 'owner' && u.searchParams.get('limit') === '1') return rep([]);   // la base sait séparer les vendeurs
  if (pannes.some((p) => p(dec))) return new Response(HTML522, { status: 522, headers: { 'content-type': 'text/html' } });
  let out = lignes(u).map(([cle, d]) => projeter(sel, cle.split('|')[0], cle.split('|')[1], d));
  void owner;
  const range = /^(\d+)-(\d+)$/.exec(String((opts.headers && opts.headers.Range) || ''));
  if (range) out = out.slice(+range[1], +range[2] + 1);
  return rep(out);
};
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {}; r.end = () => r; return r; };
const pose = (own, id, data) => base.set(`${own}|${id}`, data);

// ── Les e-mails (inventés) ───────────────────────────────────────────────
let tx = 61000000;
const bordereau = (to, article) => {
  const t = String(++tx);
  return { from: "\"L'équipe Vinted\" <no-reply@vinted.fr>", to, subject: `Bordereau d'envoi pour ${article}`,
    text: `Ton bordereau d'envoi est prêt.\nArticle : ${article}\nN° de transaction : ${t}\nÀ envoyer avant le 20/12/2026 pour`,
    html: '', attachments: [{ filename: `Bordereau-Vinted-${t}.pdf`, contentType: 'application/pdf', contentB64: 'JVBERi0xLjQK' }] };
};
const vente = (to, article, prix = '60,00') => ({ from: "\"L'équipe Vinted\" <no-reply@vinted.fr>", to, subject: 'Ton article s\'est vendu',
  text: `Bonne nouvelle !\nacheteur_banc a acheté ${article} ${prix} €\nPrépare ton colis.`, html: '', attachments: [] });
const AUTH = (d) => `mx.google.com; dkim=pass header.i=@${d} header.s=s1 header.b=abc; spf=pass smtp.mailfrom=${d}; dmarc=pass (p=REJECT) header.from=${d}`;
const LB = { tx: '2600123456', ad: '2789012345' };
const venteLbc = (to) => ({ messageId: '<banc-vr-lbc@vr>', from: 'leboncoin <no-reply@leboncoin.fr>', to, subject: 'Vous avez une nouvelle vente', text: '', attachments: [], sourceDate: new Date().toISOString(), authentification: AUTH('leboncoin.fr'),
  html: `<table><tr><td><h1>Vous avez vendu « Adidas Samba noire »</h1></td></tr><tr><td>Prix de vente : 65,00 €</td></tr><tr><td><a href="https://www.leboncoin.fr/compte/part/transaction/${LB.tx}?utm_source=email">Voir la transaction</a></td></tr><tr><td><a href="https://www.leboncoin.fr/ad/chaussures/${LB.ad}">Voir l'annonce</a></td></tr></table>` });

(async () => {
  const inbound = await import('file://' + path.join(RACINE, 'api', 'email-inbound.js'));
  const libPush = await import('file://' + path.join(RACINE, 'api', '_lib', 'push.js'));
  // Un banc ne meurt pas, il rapporte (§6) : sur un arbre d'avant, le module manque et chaque contrôle qui le lit est rouge.
  let VR = { LIGNE_VENDU_EMAIL: 'vrm_vendu_email', fusionnerVenduEmail: () => { throw Error('api/_lib/vendu-retirer.js absent'); } };
  try { VR = await import('file://' + path.join(RACINE, 'api', '_lib', 'vendu-retirer.js')); } catch (e) { ko++; console.log('❌ api/_lib/vendu-retirer.js introuvable — ' + String(e && e.code)); }
  const RP = await import('file://' + path.join(RACINE, 'src', 'retirerPartout.js'));
  const G = await import('file://' + path.join(RACINE, 'api', '_lib', 'retrait-guide.js'));
  const RED = await import('file://' + path.join(RACINE, 'api', '_lib', 'notif-redaction.js'));
  let libPreuve = null; try { libPreuve = await import('file://' + path.join(RACINE, 'api', '_lib', 'preuve-adresse.js')); } catch (_) {}
  let libAcces = {}; try { libAcces = await import('file://' + path.join(RACINE, 'api', '_lib', 'abonnement.js')); } catch (_) {}
  const recoit = async (mail) => { const res = faireRes(); await inbound.default({ method: 'POST', query: {}, headers: { 'x-vrm-email-key': 'cle-banc-notifications' }, body: JSON.parse(JSON.stringify(mail)) }, res); return res; };
  const reset = () => {
    base.clear(); pannes = []; acces = {}; pushes.length = 0;
    if (typeof libPush.oublierPrefsVues === 'function') libPush.oublierPrefsVues();
    if (typeof inbound.oublierMemoEnAttente === 'function') inbound.oublierMemoEnAttente();
    if (typeof libAcces.oublierAcces === 'function') libAcces.oublierAcces();
    pose(A, 'vrm_email_owners', { adresses: { 'a@vrm.test': { owner: A } } });
    pose(B, 'vrm_email_owners', { adresses: { 'b@vrm.test': { owner: B } } });
    if (libPreuve) pose(libPreuve.PROPRIETAIRE_NEUTRE, libPreuve.idPreuve(B, 'b@vrm.test'), { owner: B, adresse: 'b@vrm.test', etat: 'prouvee' });
    pose(A, 'push_subs', { subs: [{ endpoint: 'https://fcm.googleapis.com/A-iphone' }] });
    pose(B, 'push_subs', { subs: [{ endpoint: 'https://fcm.googleapis.com/B-iphone' }] });
    pose(A, 'main', { vinted_annonce_numeros: {} });
    pose(B, 'main', { vinted_annonce_numeros: {} });
  };
  const vr = (qui) => pushes.filter((p) => /^vr-/.test(String(p.tag || '')) && (!qui || p.endpoint.includes('/' + qui + '-')));
  const ligne = (qui = A) => base.get(`${qui}|${VR.LIGNE_VENDU_EMAIL}`) || null;
  // Leboncoin : son annonce L5 (référence VRM-125), lue en entier il y a 2 h (en ligne prouvé) ; 50 annonces au MÊME titre sans
  // référence (« Nike Air Max 90 n125 » dans le titre : une ressemblance, jamais une identité).
  const lecture = (heures, ids) => ({ 84420: { at: new Date(Date.now() - heures * 3600e3).toISOString(), total: ids.length, n: ids.length, ids } });
  const L5 = { id: '3100000005', subject: 'Nike Air Max 90 blanche', customRef: 'VRM-125', status: 'active', account: 'lbc-account:84420' };
  const sosies = {};
  for (let i = 0; i < 50; i++) sosies['31000001' + String(i).padStart(2, '0')] = { id: '31000001' + String(i).padStart(2, '0'), subject: 'Nike Air Max 90 blanche n125', status: 'active', account: 'lbc-account:84420' };
  const posePartout = (heuresLbc = 2) => {
    pose(A, 'lbc_listings', { items: { [L5.id]: L5, ...sosies }, lectures: lecture(heuresLbc, [L5.id, ...Object.keys(sosies)]) });
    pose(A, 'lbc_ventes', { ventes: {} });
    // SON compte Leboncoin est prouvé (session vue) : les 50 sosies sont bien À LUI et en ligne — seul leur N° manque.
    pose(A, 'lbc_accounts', { accounts: { 'lbc-account:84420': { id: 'lbc-account:84420', name: 'Banc', sessionAt: new Date().toISOString() } } });
    pose(A, 'ebay_listings', { items: [{ itemId: '254400000125', sku: 'VRM-125', title: 'Nike Air Max 90 blanche' }, { itemId: '254400000999', sku: '', title: 'Nike Air Max 90 blanche n125' }] });
  };

  // ══ 1. Le cas réel : vente Vinted vue SEULEMENT par e-mail ═════════════════
  console.log('\n── 1. Vente Vinted N°125 vue SEULEMENT par e-mail (transaction pas captée), en ligne sur Leboncoin et eBay');
  await essaie('email-seul', async () => {
    reset(); posePartout();
    const r = await recoit(bordereau('a@vrm.test', 'Nike Air Max 90 blanche n125'));
    dit(r.code === 200, 'le bordereau est rangé', `HTTP ${r.code}`);
    const n = vr('A');
    dit(n.length === 1, 'UNE notification « à retirer » part vers SON téléphone', `${n.length}`);
    const p = n[0] || {};
    console.log(`     ce que lit le téléphone : « ${p.title} » / « ${p.body} »`);
    dit(/^Vendu : N°125/.test(p.title || ''), 'le titre dit « Vendu : N°125 »', p.title);
    dit(/^À retirer sur Leboncoin, eBay/.test(p.body || ''), 'le corps dit où la retirer (Leboncoin, eBay)', p.body);
    dit(/vu par e-mail : ouvre Vinted pour confirmer/.test(p.body || ''), 'et qu’elle n’est vue QUE par e-mail, avec le geste (ouvrir Vinted)', p.body);
    dit(p.url === '/?tab=journee&cible=retirerpartout&num=125', 'elle ouvre la feuille « Retirée partout » de la N°125', p.url);
    dit(vr('B').length === 0, 'le vendeur B ne reçoit rien');
    const L = ligne();
    const v0 = L && Array.isArray(L.ventes) ? L.ventes[0] : null;
    dit(!!v0 && v0.prouve === false && /^vinted-\d+$/.test(v0.cle), 'la ligne du serveur garde la vente, NON prouvée (vue par e-mail seulement)', JSON.stringify(v0 && { cle: v0.cle, prouve: v0.prouve }));
    const ids = (v0 ? v0.retirer : []).map((x) => x.site + ':' + x.id).sort();
    dit(JSON.stringify(ids) === JSON.stringify(['ebay:254400000125', 'leboncoin:' + L5.id]), 'elle nomme ses DEUX annonces par identité — aucune des 50 au même titre, ni l’annonce eBay sans SKU', JSON.stringify(ids));
    const bi = base.get(`${A}|vrm_retraits_bilans`);
    dit(!!(bi && bi.items && bi.items['125']), 'la N°125 est notée « dite » (le bilan de l’extension ne la redira pas)', JSON.stringify(bi));
    dit(!base.has(`${A}|ebay_retraits_auto`), 'eBay n’est PAS touché (vente pas prouvée : rien d’automatique)');

    // L'APP joint la ligne à SA liste : « pas sûr » seulement.
    const rp0 = { v: RP.RP_V, at: Date.now(), items: [], complet: true, pasSurs: [] };
    const f = VR.fusionnerVenduEmail({ v: 1, at: Date.now(), items: [] }, rp0, { ventes: L.ventes }, new Set());
    dit(f.rp.items.length === 0 && f.rp.pasSurs.length === 2 && f.rp.pasSurs.every((x) => x.raison === 'email'), 'l’app la range dans « pas sûr » (raison e-mail), jamais dans `items`', JSON.stringify(f.rp));
    const plan = RP.rpPlan({ liste: f.rp, registre: {}, site: 'leboncoin', compte: 'lbc-account:84420', etats: { [L5.id]: { compte: 'lbc-account:84420', enLigne: true } }, maintenant: Date.now() });
    dit(plan.retirer.length === 0, 'le moteur de l’extension n’a RIEN à retirer seul (pas su ne vaut pas oui)', JSON.stringify(plan));
    const guide = G.guideRetraits({ liste: f.rp, registre: {}, masquees: {}, ebay: {}, marques: {}, reglage: {} }) || [];
    const g = guide.find((x) => x.num === '125');
    dit(!!g && g.lignes.length === 2 && g.lignes.every((l) => l.etat === 'pasSur' && l.raison === 'email'), 'la feuille de la N°125 montre ses 2 annonces « vente vue par e-mail », avec le pas à pas', JSON.stringify(g && g.lignes.map((l) => [l.site, l.etat, l.raison])));
    // Dès que l'app a LU la vente elle-même, SA liste fait foi.
    const f2 = VR.fusionnerVenduEmail({ v: 1, at: Date.now(), items: [] }, rp0, { ventes: L.ventes }, new Set([v0.cle]));
    dit(f2.ajoutes === 0, 'vente lue par l’app (sa transaction) : la ligne du serveur n’ajoute plus rien', `${f2.ajoutes}`);
    const f3 = VR.fusionnerVenduEmail({ v: 1, at: Date.now(), items: [] }, rp0, { ventes: L.ventes }, new Set(), Date.now() + 49 * 3600e3);
    dit(f3.ajoutes === 0, 'plus de 48 h : rien n’est ajouté', `${f3.ajoutes}`);
  });

  // ══ 2. Rejoué, puis l'e-mail « vendu » de la même vente ═══════════════════
  console.log('\n── 2. Le même bordereau rejoué, puis l’e-mail « vendu » : une seule notification');
  await essaie('une-fois', async () => {
    reset(); posePartout();
    const m = bordereau('a@vrm.test', 'Nike Air Max 90 blanche n125');
    await recoit(m); await recoit(m);
    await recoit(vente('a@vrm.test', 'Nike Air Max 90 blanche n125'));
    dit(vr('A').length === 1, 'UNE seule notification pour la vente', `${vr('A').length}`);
    dit((ligne().ventes || []).length === 1, 'UNE seule vente dans la ligne du serveur (rejouable)', `${(ligne().ventes || []).length}`);
  });

  // ══ 3. « En ligne » pas prouvé ⇒ « à vérifier », jamais « à retirer » ═══════
  console.log('\n── 3. Leboncoin lu il y a 30 h (en ligne pas prouvé), pas d’eBay');
  await essaie('verifier', async () => {
    reset(); posePartout(30); pose(A, 'ebay_listings', { items: [] });
    await recoit(bordereau('a@vrm.test', 'Nike Air Max 90 blanche n125'));
    const p = vr('A')[0] || {};
    dit(vr('A').length === 1 && /^À vérifier sur Leboncoin/.test(p.body || '') && !/retirer/i.test(p.body || ''), '« À vérifier sur Leboncoin » (avant : le silence, le cas réel)', JSON.stringify(p.body));
    dit(!ligne(), 'rien d’« en ligne » ⇒ aucune annonce rangée pour l’app', JSON.stringify(ligne()));
  });

  // ══ 4. Rien ailleurs ⇒ rien de plus que la vente ═════════════════════════════
  console.log('\n── 4. Le N° n’est nulle part ailleurs ; puis aucun N° dans l’e-mail');
  await essaie('rien', async () => {
    reset();
    pose(A, 'lbc_listings', { items: { ...sosies }, lectures: lecture(1, Object.keys(sosies)) }); pose(A, 'lbc_ventes', { ventes: {} });
    await recoit(bordereau('a@vrm.test', 'Nike Air Max 90 blanche n125'));
    dit(vr().length === 0 && !ligne(), '50 annonces au même titre, aucune à SA référence : aucune notification, rien rangé', `${vr().length}`);
    reset(); posePartout();
    await recoit(bordereau('a@vrm.test', 'Nike Air Max 90 blanche'));
    dit(vr().length === 0 && !ligne(), 'aucun N° dans l’e-mail : rien (jamais deviné par le titre)', `${vr().length}`);
  });

  // ══ 5. Vente Leboncoin SÛRE par e-mail ⇒ prouvée, eBay dans `items` ═════════
  console.log('\n── 5. Vente Leboncoin sûre (expéditeur signé), annonce VRM-231, encore sur eBay');
  await essaie('lbc', async () => {
    reset();
    pose(A, 'lbc_listings', { items: { [LB.ad]: { id: LB.ad, subject: 'Adidas Samba noire', customRef: 'VRM-231', status: 'active', account: 'lbc-account:84420' } }, lectures: lecture(1, [LB.ad]) });
    pose(A, 'lbc_ventes', { ventes: {} });
    pose(A, 'ebay_listings', { items: [{ itemId: '254400000231', sku: 'VRM-231', title: 'Adidas Samba noire' }] });
    const r = await recoit(venteLbc('a@vrm.test'));
    dit(r.code === 200 && r.corps && r.corps.type === 'vente-site', 'la vente Leboncoin est rangée', JSON.stringify(r.corps).slice(0, 120));
    const p = vr('A')[0] || {};
    console.log(`     ce que lit le téléphone : « ${p.title} » / « ${p.body} »`);
    dit(vr('A').length === 1 && /^Vendu : N°231/.test(p.title || '') && /^À retirer sur eBay/.test(p.body || '') && !/e-mail/.test(p.body || ''), '« Vendu : N°231 » / « À retirer sur eBay » (vente prouvée : pas de « vu par e-mail »)', JSON.stringify([p.title, p.body]));
    const v0 = (ligne() || {}).ventes ? ligne().ventes[0] : null;
    dit(!!v0 && v0.prouve === true && v0.cle === 'leboncoin-' + LB.ad && v0.retirer.some((x) => x.site === 'ebay' && x.id === '254400000231'), 'ligne : vente PROUVÉE, son annonce eBay par identité', JSON.stringify(v0));
    const rp0 = { v: RP.RP_V, at: Date.now(), items: [], complet: true, pasSurs: [] };
    const f = VR.fusionnerVenduEmail({ v: 1, at: Date.now(), items: [] }, rp0, ligne(), new Set());
    dit(f.rp.items.length === 1 && f.rp.items[0].site === 'ebay' && f.rp.items[0].venduSur === 'Leboncoin' && !f.rp.pasSurs.length, 'l’app la met dans `items` (le chemin existant agit, ses gardes)', JSON.stringify(f.rp.items));
    const f2 = VR.fusionnerVenduEmail({ v: 1, at: Date.now(), items: [] }, rp0, ligne(), new Set(['leboncoin-' + LB.ad]));
    dit(f2.ajoutes === 0, 'vente Leboncoin lue par l’extension : SA liste fait foi', `${f2.ajoutes}`);
  });

  // ══ 6. Les cinq langues, aucun identifiant ═══════════════════════════════════
  console.log('\n── 6. Le texte dans les cinq langues');
  await essaie('langues', async () => {
    const d = { sorte: 'venduRetirer', venduSur: 'vinted', numeros: ['125'], titre: 'Nike Air Max 90 blanche', enLigne: ['leboncoin'], retires: ['ebay'], aVerifier: [], email: true };
    for (const l of RED.LANGUES_NOTIF) {
      const t = RED.rediger(d, { langue: l });
      dit(!!t && /N°125/.test(t.title) && /Leboncoin/.test(t.body) && /eBay/.test(t.body) && t.title.length <= RED.TITRE_MAX && t.body.length <= RED.CORPS_MAX, `${l} : « ${t && t.title} » / « ${t && t.body} »`);
    }
    dit(RED.rediger({ ...d, enLigne: [], retires: [], aVerifier: [] }) === null, 'rien ailleurs : aucun texte');
  });

  console.log(`\n${ok} contrôle(s) OK, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
