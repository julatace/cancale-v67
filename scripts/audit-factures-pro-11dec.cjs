#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — FACTURES PRO, 11 DÉC. : la facture part DÈS L'E-MAIL de vente Pro
//        node scripts/audit-factures-pro-11dec.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// Julien (11 déc.) : « Ça doit capter toutes les informations de l'acheteur et pouvoir
// envoyer la facture à l'acheteur sans avoir même vu la vente sur Vinted. Tout doit être
// en automatique, parfaitement fait. » — et « si ce n'est pas mis en automatique, demander ».
//
// On EXÉCUTE la vraie route `api/email-inbound.js` (§4.10 : → api/_lib/factures-auto.js →
// api/_lib/facture-pro.js) contre une fausse base à état (forme réelle : app_data
// owner/id/data, projections `alias:data->>x`, filtres, PATCH comparer-et-échanger, POST
// 409) et un FAUX SERVEUR SMTP en TLS. Données INVENTÉES (acheteurs, adresses, SIRET).
//
//   M  le mode par compte (src/facturePro/modeEnvoi.js) : défaut automatique depuis le
//      11 déc. ; « Me demander » général ou par compte ; compte inconnu + un « demander » ;
//   P  la preuve par l'e-mail SIGNÉ (rattachement.js) : signé ⇒ prouvé ; non signé,
//      imité, sans compte, deux acheteurs ⇒ jamais ;
//   D  ce que l'app DEMANDE (pop-up) : une fois, « Me demander » ou repli seulement ;
//   I  la vraie route : e-mail Vinted Pro signé ⇒ facture émise ET envoyée à l'acheteur
//      LU dans l'e-mail, une fois ; rejoué ⇒ rien ne repart, même n° ; suivante ⇒ n°
//      suivant ; e-mail forgé (non signé, imité) ⇒ rien ne part, aucun n° pris ;
//      « Me demander » ⇒ rien ne part ; adresse de l'acheteur absente ⇒ rien ne part,
//      gardée ; écriture ratée ⇒ 503, rien ne part ; journal de chaque envoi.
// `--prouve` : chaque mutation (double envoi, envoi sur e-mail forgé, n° sauté,
// « envoyée » sans preuve, « Me demander » ignoré) DOIT rendre l'audit ROUGE.
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const tls = require('tls');
const { execFileSync, spawnSync } = require('child_process');
const RACINE_DEPOT = path.resolve(__dirname, '..');
const racine = process.env.AUDIT_RACINE || RACINE_DEPOT;
const MUET = !!process.env.AUDIT_RACINE;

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
const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-smtp-11dec-'));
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

(async () => {
  await new Promise((okc) => serveur.listen(0, '127.0.0.1', okc));
  const port = serveur.address().port;
  process.env.VRM_OWNER_UID = A;
  process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc';
  process.env.EMAIL_INBOUND_SECRET = 'cle-banc-11dec';
  process.env.VRM_COFFRE_CLE = 'cle-de-coffre-du-banc';
  process.env.SMTP_DELAI_MS = '3000';
  Object.assign(process.env, { RELANCES_SMTP_HOTE: 'smtp.banc.test', RELANCES_SMTP_PORT: '465', RELANCES_SMTP_UTILISATEUR: 'vrm-banc', RELANCES_SMTP_MOT_DE_PASSE: 'mdp-vrm-banc', RELANCES_EXPEDITEUR: 'factures@vrm.banc.test' });
  const imp = (p) => import(path.join(racine, p));
  const smtpMod = await imp('api/_lib/smtp.js');
  if (smtpMod._banc) smtpMod._banc.connecter = () => new Promise((okc, koc) => { const s = tls.connect({ host: '127.0.0.1', port, ca: CERT, servername: 'banc.local' }, () => okc(s)); s.once('error', koc); });
  // Le code d'avant n'a pas la règle du mode : M et D rougissent, la route (I) est jugée quand même.
  const ME = await imp('src/facturePro/modeEnvoi.js').catch(() => ({}));
  const RAT = await imp('src/facturePro/rattachement.js');
  const REGLE = await imp('src/facturePro/regle.js');
  const REG = await imp('src/facturePro/registre.js');
  const inbound = await imp('api/email-inbound.js');
  const maintenant = Date.now();
  const iso = (t) => new Date(t).toISOString();
  const CFG = { nom: 'Boutique Banc', forme: 'EI', siret: SIRET, adresse: '1 rue du Banc', codePostal: '35000', ville: 'Rennes', tva_regime: 'franchise', prefixe: 'FA', couleur: '#0071e3', email: 'boutique@banc.test', envoiPar: 'vrm' };

  // ══ M : le mode par compte ══════════════════════════════════════════════════
  await essaie('M', async () => {
    const m0 = ME.modeEnvoiCompte({}, 'vinted', UID);
    dit(m0.mode === 'auto' && m0.depuis === ME.DEFAUT_AUTO_DEPUIS && m0.source === 'defaut', 'M1 rien de choisi ⇒ AUTOMATIQUE, depuis le 11 déc. seulement', JSON.stringify(m0));
    dit(ME.modeEnvoiCompte({ envoiAutoChoix: 'demander' }, 'vinted', UID).mode === 'demander', 'M2 « Me demander » (général) ⇒ demander');
    const parCompte = { envoiAuto: true, envoiAutoDepuis: iso(maintenant - 864e5), envoiComptes: { ['vinted:' + UID]: { mode: 'demander' } } };
    dit(ME.modeEnvoiCompte(parCompte, 'vinted', UID).mode === 'demander' && ME.modeEnvoiCompte(parCompte, 'vinted', '999').mode === 'auto', 'M3 « Me demander » sur CE compte seulement ; l’autre compte reste automatique');
    dit(ME.modeEnvoiCompte(parCompte, 'vinted', '').mode === 'demander', 'M4 compte pas su + un compte en « Me demander » ⇒ demander (jamais deviné)');
  });

  // ══ P : la preuve par l'e-mail signé ═══════════════════════════════════════
  await essaie('P', async () => {
    const tx = '9800000001';
    const mail = (x = {}) => ({ transaction: tx, receivedAt: iso(maintenant - 60e3), prix: '49.00', email: 'p@exemple.test', nom: 'Camille Inventée', adresse: "12 rue du Banc d'Essai, Rennes, 35000, France / France", uid: UID, designation: 'Baskets du banc', expediteur: 'authentifie', ...x });
    const P = (mails) => RAT.preuveAcheteur({ tx, mails, commandes: [], transactions: [], adresseLisible: REGLE.adresseVintedLisible });
    const p1 = P([mail()]);
    dit(p1 && p1.prouve === true && p1.par === 'email-signe' && p1.acheteur.email === 'p@exemple.test', 'P1 e-mail Vinted SIGNÉ ⇒ l’acheteur lu dans l’e-mail est prouvé', JSON.stringify(p1).slice(0, 200));
    dit(P([mail({ expediteur: 'relais' })]).prouve === true, 'P2 relais d’Apple signé ⇒ prouvé');
    for (const e of ['domaine', '', 'imite', 'transfert']) dit(!P([mail({ expediteur: e })]).prouve, `P3 e-mail « ${e || 'sans verdict'} » ⇒ JAMAIS prouvé`);
    dit(!P([mail({ uid: '' })]).prouve, 'P4 compte vendeur pas reconnu ⇒ jamais prouvé');
    dit(!P([mail(), mail({ email: 'autre@exemple.test', nom: 'Autre Personne' })]).prouve, 'P5 deux acheteurs au même n° ⇒ jamais choisi');
    dit(!P([mail({ email: '' })]).prouve, 'P6 pas d’adresse e-mail d’acheteur ⇒ pas prouvé (rien ne partira)');
  });

  // ══ D : ce que l'app demande ════════════════════════════════════════════════
  await essaie('D', async () => {
    const it = (tx, x = {}) => ({ tx, etat: 'a-envoyer', uid: UID, venteLe: iso(maintenant - 3600e3), preuve: { acheteur: { email: `d${tx}@exemple.test` } }, ...x });
    const liste = [it('1'), it('2', { etat: 'envoyee' }), it('3', { venteLe: iso(maintenant - 30 * 864e5) })];
    const dem = { envoiAutoChoix: 'demander' };
    const a = ME.aDemander(liste, { cfg: dem, demandes: {}, maintenant });
    dit(a.map((x) => x.tx).join() === '1', 'D1 « Me demander » : seule la vente prouvée, pas partie, récente est demandée', a.map((x) => x.tx).join());
    dit(ME.aDemander(liste, { cfg: dem, demandes: { 1: { at: iso(maintenant) } }, maintenant }).length === 0, 'D2 déjà demandée ⇒ jamais redemandée');
    dit(ME.aDemander(liste, { cfg: {}, demandes: {}, maintenant }).length === 0, 'D3 compte automatique ⇒ rien demandé (le serveur envoie)');
    dit(ME.aDemander(liste, { cfg: {}, demandes: {}, maintenant, repli: new Set(['1']) }).map((x) => x.tx).join() === '1', 'D4 repli (il manquait quelque chose) ⇒ demandée');
    dit(ME.issueEnvoi({ issue: 'incertain' }).etat !== 'envoyee' && ME.issueEnvoi({ ok: true }).etat !== 'envoyee' && ME.issueEnvoi({ issue: 'envoye' }).etat === 'envoyee', 'D5 « envoyée » seulement sur la réponse du serveur d’envoi');
  });

  // ══ I : la vraie route ══════════════════════════════════════════════════════
  const reset = (cfg = CFG) => {
    base = new Map(); pannes = []; smtp.recus = [];
    if (typeof inbound.oublierMemoEnAttente === 'function') inbound.oublierMemoEnAttente();
    base.set(cle(A, 'vrm_email_owners'), { adresses: { 'pro@vrm.test': { owner: A } } });
    base.set(cle(A, 'main'), { vinted_account_emails: {}, vinted_annonce_numeros: {} });
    base.set(cle(A, 'vrm_pro_facture'), { ...cfg });
  };
  const recoit = async (mail) => { const res = faireRes(); await inbound.default({ method: 'POST', query: {}, headers: { 'x-vrm-email-key': 'cle-banc-11dec' }, body: JSON.parse(JSON.stringify(mail)) }, res); return res; };
  const facture = (tx) => base.get(cle(A, 'email_invoice_tx' + tx));
  const journal = () => base.get(cle(A, 'vrm_facture_auto')) || { essais: {} };
  const pour = (adr) => smtp.recus.filter((m) => m.rcpt.some((r) => r.includes(adr)));

  await essaie('I', async () => {
    reset();
    const r1 = await recoit(venteePro('9876543210'));
    const f1 = facture('9876543210');
    const vente = base.get(cle(A, 'email_sale_tx9876543210'));
    dit(r1.code === 200 && vente && vente.pro === true && vente.expediteur === 'authentifie' && vente.uid === UID && vente.email === 'acheteur9876543210@exemple.test', 'I1 e-mail Vinted Pro signé : vente rangée, Pro, compte reconnu, acheteur LU', JSON.stringify({ code: r1.code, exp: vente && vente.expediteur, uid: vente && vente.uid }));
    dit(vente && vente.adresseReception === 'pro@vrm.test', 'I1 … l’adresse de RÉCEPTION (le compte Pro) est gardée avec la vente', vente && vente.adresseReception);
    dit(f1 && f1.contenu && /^FA-\d{4}-0001$/.test(f1.number) && f1.envoi && f1.envoi.etat === 'envoyee' && f1.envoi.auto === true, 'I2 facture ÉMISE (n° 0001) ET envoyée, sans l’app ni l’extension', JSON.stringify({ n: f1 && f1.number, envoi: f1 && f1.envoi && f1.envoi.etat }));
    const m = pour('acheteur9876543210@exemple.test');
    dit(m.length === 1 && smtp.recus.length === 1 && m[0].rcpt.length === 2 && m[0].rcpt.some((x) => /boutique@banc\.test/.test(x)), 'I3 UN message, à l’acheteur lu dans l’e-mail (le vendeur en copie), personne d’autre', smtp.recus.map((x) => x.rcpt.join(' ')).join(' | '));
    dit(m[0] && /Formulaire-retour-commande-9876543210\.pdf/.test(m[0].data) && /application\/pdf/.test(m[0].data), 'I3 … avec le formulaire de retour de Vinted joint');
    const j1 = journal().essais['9876543210'];
    dit(j1 && j1.issue === 'envoyee' && j1.numero === f1.number && !JSON.stringify(journal()).includes('@exemple.test'), 'I4 journal : « envoyée », SON n°, aucune adresse d’acheteur', JSON.stringify(j1));
    dit(r1.corps && r1.corps.factureEnvoi && r1.corps.factureEnvoi.envoyees === 1, 'I4 … la réponse le dit en nombres', JSON.stringify(r1.corps && r1.corps.factureEnvoi));
    const adr = base.get(cle(A, 'vrm_facture_adresses'));
    dit(adr && adr.adresses && adr.adresses['pro@vrm.test'] && adr.adresses['pro@vrm.test'].uids[UID], 'I5 « E-mail de ce compte pro » appris de l’e-mail authentique', JSON.stringify(adr));
    // Rejoué (le script Gmail renvoie le fil) : rien ne repart, le même n°.
    await recoit(venteePro('9876543210'));
    dit(smtp.recus.length === 1 && facture('9876543210').number === f1.number, 'I6 e-mail rejoué ⇒ rien ne repart, le MÊME n°', `${smtp.recus.length} message(s)`);
    // Un second envoi demandé à la route (deux appareils, un clic pendant l'envoi seul) : refusé, rien ne repart.
    const FP = await imp('api/_lib/facture-pro.js');
    const r6 = faireRes(); await FP.routeFacturePro({ method: 'POST' }, r6, { vendeur: { id: A }, corps: { action: 'envoyer', confirme: true, tx: '9876543210' }, acces: true, cloisonnee: true });
    dit(r6.code === 409 && smtp.recus.length === 1 && (facture('9876543210').envois || []).length === 1, 'I6 … et un envoi redemandé à la route ⇒ 409 « déjà partie », rien ne repart', `${r6.code} · ${smtp.recus.length} message(s)`);
    // La vente suivante : le n° suivant, sans trou.
    await recoit(venteePro('9876543211', { acheteur: 'Dominique Fictif', prix: '30,00' }));
    const f2 = facture('9876543211');
    dit(f2 && /0002$/.test(f2.number) && pour('acheteur9876543211@exemple.test').length === 1 && smtp.recus.length === 2, 'I7 vente suivante ⇒ n° 0002 (continu), un message à SON acheteur', f2 && f2.number);
    const rows = [...base.entries()].filter(([k]) => k.startsWith(A + '|email_invoice_')).map(([k, d]) => ({ id: k.split('|')[1], numero: d.number, type: d.type, emiseLe: d.emiseLe }));
    const t = REG.trousNumerotation(rows);
    dit(t.facture.manquants.length === 0 && t.facture.max === 2, 'I7 … le registre ne voit aucun trou', JSON.stringify(t.facture));
  });

  await essaie('I-forge', async () => {
    // E-mail FORGÉ : la bonne adresse Vinted dans « De », mais aucune signature.
    reset();
    // Par la boîte collective (script Gmail) : la porte d'entrée la met déjà en quarantaine NEUTRE.
    const rq = await recoit(venteePro('9876543223', { auth: 'mx.google.com; spf=softfail smtp.mailfrom=pirate.test' }));
    dit(rq.corps && rq.corps.quarantaine === true && smtp.recus.length === 0 && !base.has(cle(A, 'email_sale_tx9876543223')), 'I8 boîte collective : e-mail non signé ⇒ quarantaine neutre, jamais chez le vendeur', JSON.stringify(rq.corps).slice(0, 120));
    // Livré DIRECTEMENT à son adresse (transfert iCloud, adresse propre) : il atteint la lecture des ventes — la facture ne part pas.
    reset();
    await recoit(venteePro('9876543220', { auth: 'mx.google.com; spf=softfail smtp.mailfrom=pirate.test', source: '' }));
    const f = facture('9876543220');
    const v = base.get(cle(A, 'email_sale_tx9876543220'));
    dit(smtp.recus.length === 0 && !(f && f.contenu) && !base.has(cle(A, 'vrm_invoice_counter')), 'I8 e-mail NON signé (« De » Vinted imité) ⇒ rien ne part, aucun n° pris', JSON.stringify({ smtp: smtp.recus.length, n: f && f.number }));
    dit(v && v.pro === true && v.expediteur !== 'authentifie', 'I8 … la vente est rangée (rien n’est jeté), jamais marquée authentique', v && v.expediteur);
    dit(!base.has(cle(A, 'vrm_facture_adresses')), 'I8 … et l’adresse de réception n’est rien apprise');
    // Imitation : nom affiché Vinted, autre domaine, signé par SON domaine.
    reset();
    await recoit(venteePro('9876543221', { source: '', from: '"Vinted" <ventes@vinted-pro-factures.test>', auth: 'mx.google.com; dkim=pass header.i=@vinted-pro-factures.test; dmarc=pass header.from=vinted-pro-factures.test' }));
    const g = facture('9876543221');
    dit(smtp.recus.length === 0 && !(g && g.contenu) && !base.has(cle(A, 'vrm_invoice_counter')), 'I9 imitation (autre domaine signé) ⇒ rien ne part, aucun n° pris');
    // DMARC en échec pour vinted.fr.
    reset();
    await recoit(venteePro('9876543222', { source: '', auth: 'mx.google.com; dkim=fail header.i=@vinted.fr; dmarc=fail (p=REJECT) header.from=vinted.fr' }));
    dit(smtp.recus.length === 0 && !(facture('9876543222') && facture('9876543222').contenu), 'I10 DMARC en échec pour vinted.fr ⇒ rien ne part');
  });

  await essaie('I-demander', async () => {
    reset({ ...CFG, envoiAutoChoix: 'demander' });
    await recoit(venteePro('9876543230'));
    const f = facture('9876543230');
    dit(smtp.recus.length === 0 && !(f && f.contenu) && !base.has(cle(A, 'vrm_invoice_counter')), 'I11 « Me demander » ⇒ rien ne part seul, aucun n° pris', JSON.stringify({ smtp: smtp.recus.length }));
    dit(f && f.status === 'draft' && f.buyerEmail === 'acheteur9876543230@exemple.test', 'I11 … le brouillon est gardé (l’app le DEMANDE)');
    reset({ ...CFG, envoiComptes: { ['vinted:' + UID]: { mode: 'demander', depuis: null } } });
    await recoit(venteePro('9876543231'));
    dit(smtp.recus.length === 0, 'I12 « Me demander » sur CE compte ⇒ rien ne part seul');
  });

  await essaie('I-manque', async () => {
    reset();
    await recoit(venteePro('9876543240', { sansEmail: true }));
    dit(smtp.recus.length === 0 && !base.has(cle(A, 'vrm_invoice_counter')), 'I13 adresse e-mail de l’acheteur absente de CET e-mail ⇒ rien ne part, aucun n° pris');
    reset({ ...CFG, siret: '' });
    await recoit(venteePro('9876543241'));
    const j = journal();
    const e = j.essais['9876543241'];
    dit(smtp.recus.length === 0 && !base.has(cle(A, 'vrm_invoice_counter')) && ((j.pause && /SIRET/.test(j.pause.texte)) || (e && /SIRET/.test(e.raison))), 'I14 « Ma facture » incomplète ⇒ rien ne part, le manque NOMMÉ (repli « Me demander »)', JSON.stringify({ pause: j.pause, e }));
    dit(e && e.repli === true, 'I14 … la vente notée « repli » : l’app la demandera', JSON.stringify(e));
  });

  await essaie('I-panne', async () => {
    reset();
    pannes = [(m, u) => m === 'POST' && /\/app_data/.test(u)];
    const r = await recoit(venteePro('9876543250'));
    dit(r.code === 503 && smtp.recus.length === 0, 'I15 écriture ratée ⇒ 503 (le collecteur rejoue), rien ne part', String(r.code));
    pannes = [];
    // Lecture de la fiche ratée pendant l'envoi : rien ne part, rien n'est numéroté, et le passage de 30 min reprendra.
    reset();
    pannes = [(m, u) => m === 'GET' && /id=eq\.vrm_pro_facture/.test(u)];
    await recoit(venteePro('9876543251'));
    dit(smtp.recus.length === 0 && !base.has(cle(A, 'vrm_invoice_counter')), 'I16 « Ma facture » illisible ⇒ rien ne part, aucun n° pris (pas su ≠ oui)');
    pannes = [];
  });

  serveur.close();
  console.log(`\n${ko ? '❌' : '✅'} audit-factures-pro-11dec : ${ok} vert(s), ${ko} rouge(s)`);
  if (!process.argv.includes('--prouve') || ko) process.exit(ko ? 1 : 0);

  // ── --prouve : chaque mutation doit rendre l'audit rouge ──────────────────
  const MUTATIONS = [
    ['src/facturePro/rattachement.js', 'e-mail forgé accepté (non signé = signé)', "export const EXPEDITEURS_SURS = ['authentifie', 'relais'];", "export const EXPEDITEURS_SURS = ['authentifie', 'relais', 'domaine', '', 'imite'];"],
    ['api/email-inbound.js', 'signature pas lue (toute vente « De » Vinted crue authentique)', "expediteur = v.site === 'vinted' ? String(v.verdict || '') : (v.site ? 'autre-site' : '');", "expediteur = v.site === 'vinted' ? 'authentifie' : (v.site ? 'autre-site' : '');"],
    ['api/_lib/facture-pro.js', 'double envoi (« déjà partie » ignoré)', "  if (e && (e.etat === 'envoyee' || e.etat === 'incertaine') && corps.renvoyer !== true) return", '  if (false) return'],
    ['api/_lib/facture-pro.js', 'numéro sauté', '    const n = repris ? der.n : c.n + 1;', '    const n = repris ? der.n : c.n + 2;'],
    ['src/facturePro/modeEnvoi.js', '« envoyée » sans preuve', "  if (r && r.issue === 'envoye') return { etat: 'envoyee' };", "  if (r && (r.issue === 'envoye' || r.ok)) return { etat: 'envoyee' };"],
    ['src/facturePro/modeEnvoi.js', '« Me demander » ignoré', "  if (cfg && cfg.envoiAutoChoix === 'demander') return { mode: 'demander', depuis: null, source: 'general' };", ''],
    ['src/facturePro/modeEnvoi.js', 'redemandée à chaque ouverture', "export function aDemander(", "export function aDemander_("],
  ];
  let rates = 0;
  for (const [fichier, nom, avant, apres] of MUTATIONS) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-fp11-'));
    for (const x of ['src', 'api']) fs.cpSync(path.join(RACINE_DEPOT, x), path.join(d, x), { recursive: true });
    fs.writeFileSync(path.join(d, 'package.json'), fs.readFileSync(path.join(RACINE_DEPOT, 'package.json')));
    fs.symlinkSync(path.dirname(path.dirname(require.resolve('web-push/package.json', { paths: [RACINE_DEPOT] }))), path.join(d, 'node_modules'));
    const p = path.join(d, fichier); const brut = fs.readFileSync(p, 'utf8');
    if (!brut.includes(avant)) { console.log(`KO  mutation introuvable : ${nom}`); rates++; fs.rmSync(d, { recursive: true, force: true }); continue; }
    let apresTexte = apres;
    if (nom === 'redemandée à chaque ouverture') apresTexte = "export function aDemander(liste, o = {}) { return aDemander_(liste, { ...o, demandes: {} }); }\nexport function aDemander_(";
    fs.writeFileSync(p, brut.replace(avant, apresTexte));
    const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: d }, encoding: 'utf8', timeout: 180000 });
    const rouge = r.status !== 0;
    const premier = ((r.stdout || '').split('\n').find((l) => l.startsWith('❌ ') && !/audit-factures-pro-11dec/.test(l)) || '').slice(0, 120);
    console.log(`${rouge ? 'OK  rouge' : 'KO  VERT'} sous mutation : ${nom}${rouge ? ` (${premier})` : ''}`);
    if (!rouge) rates++;
    fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(rates ? `❌ ${rates} mutation(s) pas attrapée(s)` : `✅ ${MUTATIONS.length}/${MUTATIONS.length} mutations attrapées`);
  process.exit(rates ? 1 : 0);
})().catch((e) => { console.log('❌ audit planté : ' + ((e && e.stack) || e)); process.exit(1); });
