#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — FACTURES PRO, 18 DÉC. : SEULE LA VENTE DONT L'E-MAIL VIENT D'ARRIVER PART SEULE
//        node scripts/audit-factures-seulement-nouvelle.cjs [--prouve] [--avant <commit>]
// ════════════════════════════════════════════════════════════════════════════
// Décision de Julien (18 déc.) : en automatique, la facture d'une vente Pro NOUVELLE part seule dès son e-mail de vente.
// JAMAIS seule une facture d'ancienne vente, d'un arriéré, d'un lot — ni un avoir. (Le 17 déc. : 5 factures d'un coup ;
// le 18 déc. à 05:13 : FA-0041 et FA-0042, ventes du 29 nov. et du 2 déc., par le passage complet de 30 min.)
//
// On EXÉCUTE le vrai api/_lib/factures-auto.js (et la vraie route api/email-inbound.js pour l'arrivée d'un e-mail),
// contre la fausse base à état et le FAUX SERVEUR SMTP de audit-factures-pro-11dec (forme réelle). On COMPTE les
// messages reçus par le serveur d'envoi. Données INVENTÉES.
//   S1 ancienne vente « pas prouvée » dont la preuve est là ⇒ 0 envoi (passage complet, passage de la route, `seulement`)
//   S2 arriéré de 5 ventes (arrivées en « Me demander », puis automatique allumé) ⇒ 0 envoi par le passage complet
//   S3 avoir à faire (vente annulée, facture partie) ⇒ 0 envoi, aucun avoir émis
//   S4 vente NOUVELLE, `seulement`, dans la fenêtre ⇒ 1 envoi (par la route, puis appel direct)
//   S5 la même vente, hors de la fenêtre ⇒ 0 envoi
//   S6 un VIEIL e-mail renvoyé aujourd'hui (date d'origine ancienne) ⇒ 0 envoi
// `--prouve` : mutations (garde `seulement` retirée, fenêtre retirée, avoirs automatiques rétablis) ⇒ ROUGE.
// `--avant <commit>` : l'audit lancé sur l'arbre de ce commit (git archive) DOIT être rouge.
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const tls = require('tls');
const { execFileSync, spawnSync } = require('child_process');
const RACINE_DEPOT = path.resolve(__dirname, '..');
const racine = process.env.AUDIT_RACINE || RACINE_DEPOT;
const MUET = !!process.env.AUDIT_RACINE;
const { execSync } = require('child_process');

let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; if (!MUET) console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' (planté)', String((e && e.stack) || e).slice(0, 400)); } };

const luhn = (s) => { let t = 0; for (let i = 0; i < s.length; i++) { let n = +s[s.length - 1 - i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } t += n; } return t % 10 === 0; };
const SIREN = (() => { for (let k = 0; k < 10; k++) if (luhn('90012345' + k)) return '90012345' + k; })();
const SIRET = (() => { for (let k = 0; k < 100000; k++) { const s = SIREN + String(k).padStart(5, '0'); if (luhn(s)) return s; } })();

// ── La fausse base ─────────────────────────────────────────────────────────
const A = '11111111-2222-4333-8444-555555555555';   // le vendeur Pro (propriétaire de l'installation)
const UID = '4040';
let base = new Map();
let pannes = [];                                      // prédicats (méthode, url décodée) ⇒ 522
const cle = (o, i) => `${o}|${i}`;
const val = (data, chemin) => { let v = { data }; for (const seg of chemin.split(/->>?/)) v = v == null ? undefined : v[seg]; return v; };
const contient = (a, b) => (Array.isArray(b) ? Array.isArray(a) && b.every((x) => a.some((y) => contient(y, x))) : b && typeof b === 'object' ? a && typeof a === 'object' && Object.entries(b).every(([k, v]) => contient(a[k], v)) : a === b);
const projeter = (r, selBrut) => {
  const sel = (selBrut || 'data').split(',');
  return Object.fromEntries(sel.map((x) => {
    const [al, src] = x.includes(':') ? x.split(':') : [x.split(/->>?/).pop(), x];
    if (src === 'id') return [al, r.id]; if (src === 'owner') return [al, r.owner]; if (src === 'data') return [al, r.data];
    const v = val(r.data, src);
    return [al, v == null ? null : /->>[A-Za-z_0-9]+$/.test(src) && typeof v !== 'string' ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v];
  }));
};
const likeRe = (p) => new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/%/g, '.*') + '$');
const rep = (code, corps) => ({ ok: code >= 200 && code < 300, status: code, json: async () => corps, text: async () => (typeof corps === 'string' ? corps : JSON.stringify(corps)), headers: { get: () => null } });
global.fetch = async (u, o = {}) => {
  const url = new URL(String(u));
  const methode = (o.method || 'GET').toUpperCase();
  const dec = decodeURIComponent(url.search);
  if (pannes.some((p) => p(methode, url.pathname + dec))) return rep(522, '<html>522</html>');
  if (url.pathname === '/rest/v1/vinted_accounts') return rep(200, [{ vinted_user_id: Number(UID), login: 'boutique_banc' }]);
  if (url.pathname.startsWith('/rest/v1/rpc/')) return rep(200, true);
  if (!url.pathname.endsWith('/rest/v1/app_data')) return rep(200, []);
  const q = url.searchParams;
  const idq = q.get('id') || '';
  const owner = (q.get('owner') || '').replace(/^eq\./, '');
  const autres = [...q.entries()].filter(([k]) => !['id', 'owner', 'select', 'on_conflict', 'order', 'limit', 'offset'].includes(k));
  const filtrer = (lignes) => {
    if (owner) lignes = lignes.filter((r) => r.owner === owner);
    if (idq.startsWith('eq.')) lignes = lignes.filter((r) => r.id === idq.slice(3));
    else if (idq.startsWith('like.')) { const re = likeRe(idq.slice(5)); lignes = lignes.filter((r) => re.test(r.id)); }
    else if (idq.startsWith('in.(')) { const ids = idq.slice(4, -1).split(',').map((x) => x.replace(/^"|"$/g, '')); lignes = lignes.filter((r) => ids.includes(r.id)); }
    for (const [k, v] of autres) {
      if (!/^data/.test(k)) continue;
      const x = val(lignes.length ? lignes[0].data : {}, k) === undefined ? undefined : null; void x;
      const m = /^(eq|cs|gte|is|like|lt|lte|gt|neq)\.(.*)$/.exec(v);
      if (!m) continue;
      const [, op, w] = m;
      lignes = lignes.filter((r) => {
        const y = val(r.data, k); const s = y == null ? null : typeof y === 'object' ? JSON.stringify(y) : String(y);
        if (op === 'eq') return s === w; if (op === 'neq') return s !== w;
        if (op === 'gte') return s != null && s >= w; if (op === 'gt') return s != null && s > w;
        if (op === 'lt') return s != null && s < w; if (op === 'lte') return s != null && s <= w;
        if (op === 'is') return w === 'null' ? y == null : true;
        if (op === 'like') return s != null && likeRe(w).test(s);
        return contient(y, JSON.parse(w));
      });
    }
    return lignes;
  };
  const toutes = () => [...base.entries()].map(([k, d]) => { const i = k.indexOf('|'); return { owner: k.slice(0, i), id: k.slice(i + 1), data: d }; });
  if (methode === 'GET') {
    if (q.get('select') === 'owner' && q.get('limit') === '1') return rep(200, [{ owner: A }]);
    return rep(200, filtrer(toutes()).map((r) => projeter(r, q.get('select'))));
  }
  if (methode === 'POST') {
    const lignes = JSON.parse(o.body || '[]');
    const pref = String((o.headers || {}).Prefer || (o.headers || {}).prefer || '');
    const fusion = /merge-duplicates/.test(pref); const ignore = /ignore-duplicates/.test(pref);
    for (const l of lignes) { if (!l.owner) return rep(400, {}); if (base.has(cle(l.owner, l.id)) && !fusion && !ignore) return rep(409, { message: 'doublon' }); }
    for (const l of lignes) { if (ignore && base.has(cle(l.owner, l.id))) continue; base.set(cle(l.owner, l.id), JSON.parse(JSON.stringify(l.data))); }
    return rep(201, /return=representation/.test(pref) ? lignes : null);
  }
  if (methode === 'PATCH') {
    const cibles = filtrer(toutes());
    const corps = JSON.parse(o.body || '{}');
    for (const r of cibles) base.set(cle(r.owner, r.id), JSON.parse(JSON.stringify(corps.data)));
    return rep(200, cibles.map((r) => ({ id: r.id })));
  }
  if (methode === 'DELETE') { for (const r of filtrer(toutes())) base.delete(cle(r.owner, r.id)); return rep(204, null); }
  return rep(405, {});
};

// ── Le faux serveur d'envoi (TLS + SMTP) ───────────────────────────────────
const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-smtp-18dec-'));
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', path.join(dossier, 'k.pem'), '-out', path.join(dossier, 'c.pem'), '-days', '1', '-subj', '/CN=banc.local'], { stdio: 'ignore' });
const CERT = fs.readFileSync(path.join(dossier, 'c.pem'));
const smtp = { recus: [] };
const serveur = tls.createServer({ key: fs.readFileSync(path.join(dossier, 'k.pem')), cert: CERT }, (s) => {
  let tampon = ''; let enData = false; let msg = { rcpt: [], from: '', data: '' };
  s.write('220 banc ESMTP\r\n');
  s.on('data', (d) => {
    tampon += d.toString('utf8');
    for (;;) {
      if (enData) { const fin = tampon.indexOf('\r\n.\r\n'); if (fin < 0) return; msg.data = tampon.slice(0, fin); tampon = tampon.slice(fin + 5); enData = false; smtp.recus.push(msg); msg = { rcpt: [], from: '', data: '' }; s.write('250 2.0.0 OK\r\n'); continue; }
      const i = tampon.indexOf('\r\n'); if (i < 0) return;
      const l = tampon.slice(0, i); tampon = tampon.slice(i + 2);
      if (/^EHLO/i.test(l)) s.write('250-banc\r\n250-AUTH PLAIN LOGIN\r\n250 8BITMIME\r\n');
      else if (/^AUTH PLAIN /i.test(l)) s.write('235 ok\r\n');
      else if (/^MAIL FROM:/i.test(l)) { msg.from = l.slice(10); s.write('250 ok\r\n'); }
      else if (/^RCPT TO:/i.test(l)) { msg.rcpt.push(l.slice(8)); s.write('250 ok\r\n'); }
      else if (/^DATA/i.test(l)) { enData = true; s.write('354 vas-y\r\n'); }
      else if (/^QUIT/i.test(l)) { s.write('221 bye\r\n'); s.end(); }
      else s.write('502 ?\r\n');
    }
  });
  s.on('error', () => {});
});
const faireRes = () => { const r = { code: 0, corps: null }; r.setHeader = () => {}; r.status = (c) => { r.code = c; return { json: (j) => { r.corps = j; return r; }, end: () => r, send: (j) => { r.corps = j; return r; } }; }; r.json = (j) => { r.corps = j; return r; }; r.end = () => r; return r; };

// ── L'e-mail de vente Vinted Pro (FORME réelle relevée le 11 déc., données INVENTÉES) ──
const SIGNE = 'mx.google.com; dkim=pass header.i=@vinted.fr header.s=s1; spf=pass smtp.mailfrom=vinted.fr; dmarc=pass (p=REJECT) header.from=vinted.fr';
const venteePro = (tx, { acheteur = 'Camille Inventée', email = `acheteur${tx}@exemple.test`, from = "\"L'équipe Vinted\" <no-reply@vinted.fr>", auth = SIGNE, prix = '49,00', sansEmail = false, source = 'gmail-v2' } = {}) => ({
  messageId: `<vente-${tx}@banc.vinted.test>`, from, to: 'pro@vrm.test', subject: "Ton article s'est vendu !",
  ...(source ? { source } : {}), ...(auth != null ? { authentification: auth } : {}),
  text: [
    'Bonjour boutique_banc,', '', `pseudo_acheteur_banc a acheté`, 'Baskets du banc n12', `${prix} €`, '',
    "Tu dois envoyer à l'acheteur 2 documents :",
    '- Formulaire-retour-commande.pdf',
    "- Une facture. Veille à inclure une facture dans le colis ou envoie une facture séparée par e-mail en utilisant les coordonnées de l'acheteur ci-dessous.",
    '', "Coordonnées de l'acheteur",
    `Adresse : ${acheteur}, 12 rue du Banc d'Essai, Rennes, 35000, France / France`,
    ...(sansEmail ? [] : [`Adresse e-mail : ${email}`]), '',
  ].join('\n'),
  html: '',
  attachments: [{ filename: `Formulaire-retour-commande-${tx}.pdf`, contentType: 'application/pdf', contentB64: Buffer.from('%PDF-1.4\n% formulaire de retour du banc\n%%EOF').toString('base64') }],
});


const COMMIT_AVANT = 'd54d2a71da';   // origin/main avant le lot (18 déc.)

(async () => {
  // ── --avant : l'arbre d'avant DOIT rougir ──
  const iAv = process.argv.indexOf('--avant');
  if (iAv > 0) {
    const ref = process.argv[iAv + 1] || COMMIT_AVANT;
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'fsn-avant-'));
    execSync(`git -C ${JSON.stringify(RACINE_DEPOT)} archive ${ref} api src package.json | tar -x -C ${JSON.stringify(d)}`);
    fs.symlinkSync(fs.realpathSync(path.join(RACINE_DEPOT, 'node_modules')), path.join(d, 'node_modules'));
    const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: d }, encoding: 'utf8', timeout: 300000 });
    const rouges = (r.stdout || '').split('\n').filter((l) => l.startsWith('❌ ') && !/audit-factures-seulement-nouvelle/.test(l));
    console.log(rouges.join('\n'));
    console.log(`\n${r.status !== 0 && rouges.length ? '✅' : '❌'} arbre de ${ref} : ${rouges.length} rouge(s) (attendu : rouge)`);
    fs.rmSync(d, { recursive: true, force: true });
    process.exit(r.status !== 0 && rouges.length ? 0 : 1);
  }
  if (process.argv.includes('--prouve')) return prouver();

  await new Promise((okc) => serveur.listen(0, '127.0.0.1', okc));
  const port = serveur.address().port;
  process.env.VRM_OWNER_UID = A;
  process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc';
  process.env.EMAIL_INBOUND_SECRET = 'cle-banc-18dec';
  process.env.VRM_COFFRE_CLE = 'cle-de-coffre-du-banc';
  process.env.SMTP_DELAI_MS = '3000';
  Object.assign(process.env, { RELANCES_SMTP_HOTE: 'smtp.banc.test', RELANCES_SMTP_PORT: '465', RELANCES_SMTP_UTILISATEUR: 'vrm-banc', RELANCES_SMTP_MOT_DE_PASSE: 'mdp-vrm-banc', RELANCES_EXPEDITEUR: 'factures@vrm.banc.test' });
  const imp = (p) => import(path.join(racine, p));
  const smtpMod = await imp('api/_lib/smtp.js');
  if (smtpMod._banc) smtpMod._banc.connecter = () => new Promise((okc, koc) => { const s = tls.connect({ host: '127.0.0.1', port, ca: CERT, servername: 'banc.local' }, () => okc(s)); s.once('error', koc); });
  const inbound = await imp('api/email-inbound.js');
  const FA = await imp('api/_lib/factures-auto.js');
  const iso = (t) => new Date(t).toISOString();
  const H = 3600e3, J = 24 * H, MIN = 60e3;
  const T0 = Date.now();
  // Automatique ALLUMÉ par lui il y a 40 jours (toutes les ventes du banc sont « après »).
  const CFG = { nom: 'Boutique Banc', forme: 'EI', siret: SIRET, adresse: '1 rue du Banc', codePostal: '35000', ville: 'Rennes', tva_regime: 'franchise', prefixe: 'FA', couleur: '#0071e3', email: 'boutique@banc.test', envoiPar: 'vrm', envoiAuto: true, envoiAutoDepuis: iso(T0 - 40 * J) };
  const DEMANDER = { ...CFG, envoiAutoChoix: 'demander' };
  const reset = (cfg = CFG) => {
    base = new Map(); pannes = []; smtp.recus = [];
    if (typeof inbound.oublierMemoEnAttente === 'function') inbound.oublierMemoEnAttente();
    base.set(cle(A, 'vrm_email_owners'), { adresses: { 'pro@vrm.test': { owner: A } } });
    base.set(cle(A, 'main'), { vinted_account_emails: {}, vinted_annonce_numeros: {} });
    base.set(cle(A, 'vrm_pro_facture'), { ...cfg });
  };
  const fiche = (cfg) => base.set(cle(A, 'vrm_pro_facture'), { ...cfg });
  const recoit = async (mail, recuLe = null) => { const res = faireRes(); await inbound.default({ method: 'POST', query: {}, headers: { 'x-vrm-email-key': 'cle-banc-18dec' }, body: JSON.parse(JSON.stringify(mail)), ...(recuLe ? { __recuLe: recuLe } : {}) }, res); return res; };
  const facture = (tx) => base.get(cle(A, 'email_invoice_tx' + tx));
  const avoirs = () => [...base.keys()].filter((k) => k.startsWith(A + '|email_invoice_av'));
  const journal = () => base.get(cle(A, 'vrm_facture_auto')) || { essais: {} };
  const passageComplet = (maintenant) => FA.factureAutoVendeur(A, { maintenant });
  const passageRoute = (maintenant) => FA.passageFacturesAuto({ lire: async () => [{ owner: A }], maintenant, budgetMs: 60000 });

  // ══ S1 : ancienne vente « pas prouvée », sa preuve revenue ═══════════════
  await essaie('S1', async () => {
    reset();
    const tx = '9811000001';
    await recoit(venteePro(tx), iso(T0 - 5 * J));   // l'e-mail arrivé il y a 5 jours (rejoué : sa date de réception d'origine)
    const n0 = smtp.recus.length;
    // Notée « pas prouvée » pendant sa fenêtre (la liste des ventes Vinted n'était pas relue) ; la preuve est là aujourd'hui.
    base.set(cle(A, 'vrm_facture_auto'), { v: 1, at: iso(T0 - 4 * J), pause: null, essais: { [tx]: { issue: 'pas-prouvee', raison: 'tes ventes Vinted n’ont pas pu être lues', at: iso(T0 - 4 * J), premier: iso(T0 - 5 * J) } }, rev: 'r1' });
    const r = await passageComplet(T0);
    dit(n0 === 0 && smtp.recus.length === 0, 'S1a ancienne vente « pas prouvée », preuve revenue : passage complet ⇒ 0 envoi', JSON.stringify({ n0, envois: smtp.recus.length, r }));
    await passageRoute(T0 + MIN);
    dit(smtp.recus.length === 0, 'S1b … le passage de la route (?moment=factures) ⇒ 0 envoi', `${smtp.recus.length} envoi(s)`);
    await FA.factureAutoVendeur(A, { seulement: [tx], maintenant: T0 + 2 * MIN });
    dit(smtp.recus.length === 0 && !(facture(tx) && facture(tx).emiseLe), 'S1c … même appelée seule (`seulement`), une vente de 5 jours ⇒ 0 envoi, aucun n° pris', `${smtp.recus.length} envoi(s)`);
  });

  // ══ S2 : arriéré de 5 ════════════════════════════════════════════════════
  await essaie('S2', async () => {
    reset(DEMANDER);
    const txs = ['9812000001', '9812000002', '9812000003', '9812000004', '9812000005'];
    for (const tx of txs) await recoit(venteePro(tx));
    const n0 = smtp.recus.length;
    fiche(CFG);   // il passe en automatique : l'arriéré ne part pas seul
    await passageComplet(Date.now() + MIN);
    await passageRoute(Date.now() + 2 * MIN);
    const emises = txs.filter((tx) => facture(tx) && facture(tx).emiseLe).length;
    dit(n0 === 0 && smtp.recus.length === 0 && emises === 0, 'S2 arriéré de 5 ventes, automatique allumé ensuite : passage complet ⇒ 0 envoi, aucun n° pris', JSON.stringify({ n0, envois: smtp.recus.length, emises }));
    dit(txs.every((tx) => facture(tx) && facture(tx).status === 'draft'), 'S2 … les 5 brouillons restent (« À envoyer », son toucher)');
  });

  // ══ S3 : l'avoir n'est jamais envoyé seul ════════════════════════════════
  await essaie('S3', async () => {
    reset();
    const tx = '9813000001';
    await recoit(venteePro(tx));
    const n0 = smtp.recus.length;
    // La vente est ANNULÉE (la liste des ventes Vinted de CE n° le dit) : un avoir est à faire.
    base.set(cle(A, `harvest_${UID}_orders_sold`), { capturedAt: iso(Date.now()), payload: { my_orders: [{ transaction_id: Number(tx), status: 'Commande annulée', title: 'Baskets du banc n12', date: iso(Date.now() - H), price: { amount: '49.00', currency_code: 'EUR' } }] } });
    await passageComplet(Date.now() + H);
    await passageRoute(Date.now() + H + MIN);
    dit(n0 === 1, 'S3 (la facture de la vente nouvelle est partie seule : 1 envoi)', `${n0}`);
    dit(smtp.recus.length === n0 && avoirs().length === 0, 'S3 avoir à faire (vente annulée) ⇒ 0 envoi, aucun avoir émis seul', JSON.stringify({ envois: smtp.recus.length - n0, avoirs: avoirs().length }));
  });

  // ══ S4 / S5 : la vente nouvelle, dans et hors de la fenêtre ══════════════
  await essaie('S4', async () => {
    reset();
    const tx = '9814000001';
    const r = await recoit(venteePro(tx));
    dit(smtp.recus.length === 1 && r.corps && r.corps.factureEnvoi && r.corps.factureEnvoi.envoyees === 1 && facture(tx) && facture(tx).envoi && facture(tx).envoi.auto === true, 'S4a vente NOUVELLE : dès son e-mail (la route) ⇒ 1 envoi', JSON.stringify({ envois: smtp.recus.length, fe: r.corps && r.corps.factureEnvoi }));
    reset(DEMANDER);
    const tx2 = '9814000002';
    await recoit(venteePro(tx2));
    fiche(CFG);
    const recu = Date.parse(base.get(cle(A, 'email_sale_tx' + tx2)).receivedAt);
    const r2 = await FA.factureAutoVendeur(A, { seulement: [tx2], maintenant: recu + 5 * MIN });
    dit(smtp.recus.length === 1 && r2 && r2.envoyees === 1, 'S4b `seulement` = CETTE vente, 5 min après son e-mail ⇒ 1 envoi', JSON.stringify({ envois: smtp.recus.length, r2 }));
  });
  await essaie('S5', async () => {
    for (const [ecart, nom] of [[20 * MIN, '20 min'], [3 * H, '3 h']]) {
      reset(DEMANDER);
      const tx = '9815000001';
      await recoit(venteePro(tx));
      fiche(CFG);
      const recu = Date.parse(base.get(cle(A, 'email_sale_tx' + tx)).receivedAt);
      const r = await FA.factureAutoVendeur(A, { seulement: [tx], maintenant: recu + ecart });
      dit(smtp.recus.length === 0 && !(facture(tx) && facture(tx).emiseLe), `S5 la même vente, ${nom} après son e-mail (hors fenêtre) ⇒ 0 envoi, aucun n° pris`, JSON.stringify({ envois: smtp.recus.length, r }));
    }
  });

  // ══ S6 : un vieil e-mail renvoyé aujourd'hui ═════════════════════════════
  await essaie('S6', async () => {
    reset();
    const tx = '9816000001';
    await recoit({ ...venteePro(tx), sourceDate: iso(Date.now() - 5 * J) });
    dit(smtp.recus.length === 0 && !(facture(tx) && facture(tx).emiseLe), 'S6 e-mail de vente vieux de 5 jours renvoyé aujourd’hui (script relancé) ⇒ 0 envoi', `${smtp.recus.length} envoi(s)`);
    dit(facture(tx) && facture(tx).status === 'draft', 'S6 … le brouillon est gardé (« À envoyer », son toucher)');
  });

  serveur.close();
  console.log(`\n${ko ? '❌' : '✅'} audit-factures-seulement-nouvelle : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ audit planté : ' + ((e && e.stack) || e)); process.exit(1); });

// ── --prouve ──────────────────────────────────────────────────────────────
function prouver() {
  const FAP = 'api/_lib/factures-auto.js';
  // Les avoirs automatiques d'AVANT (le commit d'avant le lot), remis tels quels et rappelés par le passage complet.
  let ancienAvoirs = '';
  try {
    const avant = execSync(`git -C ${JSON.stringify(RACINE_DEPOT)} show ${COMMIT_AVANT}:${FAP}`, { encoding: 'utf8' });
    const a = avant.indexOf('export const AVOIR_FENETRE_MS'); const b = avant.indexOf('// Le passage : les vendeurs');
    if (a > 0 && b > a) ancienAvoirs = avant.slice(a, b);
  } catch (_) { ancienAvoirs = ''; }
  const MUTATIONS = {
    'garde `seulement` retirée (le passage complet relit les ventes et envoie)': [[FAP,
      '  if (!Array.isArray(seulement)) {',
      "  if (!Array.isArray(seulement)) { seulement = ((await lireListe('id=like.email_sale_*&data->>pro=eq.true&select=transaction:data->>transaction', owner)) || []).map((m) => m.transaction); }\n  if (false) {"]],
    'fenêtre de réception retirée': [['src/facturePro/registre.js', '  if (!receptionFraiche(recuLe, maintenant)) return false;\n', '']],
    'avoirs automatiques rétablis': [
      [FAP, '    // (18 déc.) Les avoirs : proposés dans l\'app, jamais émis ni envoyés seuls.\n', "    { const r = await avoirsAuto(owner, cfg, journal, { maintenant, env, at, reste: MAX_PAR_VENDEUR }); if (r) await ecrireJournal(owner, journal, { at, pause: null, essais: r.essais }); }\n"],
      [FAP, "// (18 déc., décision de Julien) Plus d'`avoirsAuto`", (ancienAvoirs ? "import { avoirPiece } from './facture-pro.js';\n" + ancienAvoirs : '/* ancien code introuvable */') + "// (18 déc., décision de Julien) Plus d'`avoirsAuto`"]],
  };
  require('./_mutations-audit.cjs').prouver(__filename, RACINE_DEPOT, MUTATIONS);
}
