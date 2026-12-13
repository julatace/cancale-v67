#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « L'ACHETEUR A ANNULÉ », LU DANS L'E-MAIL (13 déc., annulation-email) — EXÉCUTÉ.
//  docs/passation/2026-12-13-annulation-email.md
//  node scripts/audit-annulation-email.cjs [--prouve : chaque mutation doit rougir]
// ════════════════════════════════════════════════════════════════════════════
// Julien (13 déc.) : « Regarde l'acheteur a annulé je veux que ça soit mis à jour avant de capter sur Vinted ».
// Valeurs INVENTÉES à la FORME de sa capture (le dépôt est public) : sujet « Commande mise à jour pour <titre> »,
// corps « La transaction a été annulée. L'acheteur va recevoir un remboursement. », lien « Aller sur la
// conversation » = `links.vinted.com/t/<base64>` ⇒ `vinted.fr/inbox/<conversation>`.
//   L  la lecture : constatée ⇒ lue ; conditionnelle / au futur ⇒ rien ; un de SES achats ⇒ rien ; expéditeur imité ⇒ rien ;
//   E  la VRAIE route api/email-inbound.js (fetch simulé, forme projetée) :
//      E1 annulation constatée ⇒ UNE ligne `vente_annulee_email_{tx}` (tx, uid, conversation, emailAt, messageId) ;
//      E2 « sera annulée si… » ⇒ rien ; E3 conversation inconnue ⇒ rien, l'e-mail gardé « connu, sans action » ;
//      E4 deux ventes au MÊME titre, conversations différentes ⇒ seulement la bonne transaction ;
//      E5 lecture ratée ⇒ 503, rien d'écrit ; E6 rejeu ⇒ la même ligne, inchangée ; E7 jamais `select=data` ;
//   A  la règle de l'app : liste relue AVANT l'e-mail ⇒ annulée (hors « à expédier », pas une vente) ; relue APRÈS
//      avec un état actif ⇒ la liste gagne ; et l'app l'applique là où elle bâtit les commandes.
'use strict';
require(require('path').join(__dirname, '_horloge-notif.cjs'));
process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'cle-service-audit';
const path = require('path');
const fs = require('fs');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { prouver, sansCommentaires } = require('./_mutations-audit.cjs');

const AE = 'api/_lib/annulation-email.js', AR = 'api/_lib/annulation-email-regle.js', EI = 'api/email-inbound.js';
const MUTATIONS = {
  'condition-acceptee': [[AE, "  if (familleDuCorps(corps) !== 'annulation') return null;", "  if (!/annul/i.test(corps)) return null;"]],
  'achat-accepte': [[AE, '  if (!ACHETEUR_REMBOURSE.test(plat(corps))) return null;\n', '']],
  'expediteur-ignore': [[AE, "  if (v.site !== 'vinted' || !EXPEDITEURS_OK.includes(v.verdict)) return null;", '']],
  'ambigu-choisi': [[AE, "  if (trouvees.size === 1) { const [[tx, uid]] = [...trouvees]; return { tx, uid }; }", "  if (trouvees.size >= 1) { const [[tx, uid]] = [...trouvees]; return { tx, uid }; }"]],
  'detail-acheteur': [[AE, "    if (!m || String((d && d.side) || '') !== 'seller') continue;", '    if (!m) continue;']],
  'lecture-ko-ignoree': [[EI, "          if (l === null) { await ko503(); return; }", '          if (l === null) continue;']],
  'route-sans-ligne': [[EI, '        const ecrit = await modifierCas(rowId, (cur) => (cur && String(cur.tx) === v.tx ? undefined : ligne));', '        const ecrit = false;']],
  'rejeu-ecrase': [[EI, '(cur) => (cur && String(cur.tx) === v.tx ? undefined : ligne)', '(cur) => ({ ...ligne, rejoue: Date.now() })']],
  'liste-fraiche-ignoree': [[AR, '  if (cap != null && cap > a.at) return null;\n', '']],
  'app-sans-annulation': [['src/App.jsx', '  if (uidVentes) l = annulerParEmail(l, _annuleesEmail, cap, uidVentes);', '']],
};
if (process.argv.includes('--prouve')) { prouver(__filename, R, MUTATIONS); return; }

let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + String(d).slice(0, 400) : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String((e && e.stack) || e).slice(0, 400)); } };
const importer = (p) => import('file://' + path.join(R, p));
const charge = async (p) => { try { return await importer(p); } catch (e) { dit(false, 'chargement de ' + p, String((e && e.message) || e).slice(0, 200)); return {}; } };

// ── La forme, valeurs inventées ─────────────────────────────────────────────
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
const CONV = (n) => String(17000000000 + n);
const lienConv = (c) => `https://links.vinted.com/t/${b64(`https://www.vinted.fr/inbox/${c}?l=email.body.view&login=true&source=email|inv_00000000-0000-4000-8000-000000000000|SIGBANC000000000000000=`)}`;
const PHRASE = "La transaction a été annulée. L'acheteur va recevoir un remboursement.";
const TEXTE = ({ conv = CONV(1), phrase = PHRASE, salut = 'banc_vendeur' } = {}) => ` E-mail Vinted \n  \nBonjour ${salut},\n\n${phrase}\n\nAller sur la conversation \n<${lienConv(conv)}>\n  \nCet e-mail t'a été envoyé par Vinted, UAB, Švitrigailos g. 13, LT-03228, \nVilnius, Lituanie \n`;
const TITRE = 'Baskets Banc grises taille 41';
const SUJET = (t = TITRE) => `Commande mise à jour pour ${t}`;
const DE = `"Vinted" <no-reply@vinted.fr>`;
const AUTH = 'mx.google.com; dkim=pass header.i=@vinted.fr; dmarc=pass header.from=vinted.fr';
const UID = '40000001';
const TX = (n) => String(9100000000 + n);

(async () => {
  const AEm = await charge(AE), ARm = await charge(AR);

  // ── L : la lecture ─────────────────────────────────────────────────────────
  await essaie('L — lecture', async () => {
    const lire = (o = {}, m = {}) => AEm.lireAnnulationVente({ subject: SUJET(), from: DE, authentification: AUTH, text: TEXTE(o), html: '', ...m });
    const lu = lire();
    dit(lu && lu.conv === CONV(1) && lu.titre === TITRE, 'L1 « La transaction a été annulée. L’acheteur va recevoir un remboursement. » : conversation du lien, titre en libellé', JSON.stringify(lu));
    dit(lire({ phrase: "Si tu n'expédies pas l'article, la transaction sera annulée. L'acheteur va recevoir un remboursement." }) === null, 'L2 une condition au futur (« sera annulée si… ») ne constate rien');
    dit(lire({ phrase: "La transaction a été annulée. Tu vas recevoir un remboursement." }) === null, 'L3 un de SES achats annulé (« Tu vas recevoir un remboursement ») n’est pas une vente');
    dit(lire({}, { from: '"Vinted" <no-reply@vinted-securite.example>' }) === null, 'L4 un expéditeur qui imite Vinted ⇒ rien');
    dit(lire({}, { subject: 'Ton article s’est vendu !' }) === null, 'L5 un autre sujet ⇒ rien');
    const deux = AEm.lireAnnulationVente({ subject: SUJET(), from: DE, authentification: AUTH, text: TEXTE() + `\n<${lienConv(CONV(2))}>`, html: '' });
    dit(deux && deux.conv === '' && deux.nConv === 2, 'L6 deux conversations dans le même e-mail ⇒ aucune (on ne choisit pas)', JSON.stringify(deux));
  });

  // ── E : la vraie route ─────────────────────────────────────────────────────
  const J = '11111111-1111-4111-8111-111111111111';
  const ADR = 'ventes-banc_8r@icloud.com';
  const base = new Map(); let etat = {}; const lues = [];
  const k = (o, i) => o + '|' + i;
  const rep = (c, s = 200) => new Response(typeof c === 'string' ? c : JSON.stringify(c), { status: s, headers: { 'content-type': s >= 500 ? 'text/html' : 'application/json' } });
  // Les ventes (deux au MÊME titre, conversations différentes) et un détail de transaction côté vendeur.
  const ventes = [
    { transaction_id: Number(TX(1)), conversation_id: Number(CONV(1)), title: TITRE, status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action', date: '2026-12-10T09:00:00Z' },
    { transaction_id: Number(TX(2)), conversation_id: Number(CONV(2)), title: TITRE, status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action', date: '2026-12-10T09:05:00Z' },

    // Deux ventes à la MÊME conversation (forme jamais mesurée, posée pour la garde) : on ne choisit pas.
    { transaction_id: Number(TX(5)), conversation_id: Number(CONV(5)), title: TITRE, status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action', date: '2026-12-10T09:06:00Z' },
    { transaction_id: Number(TX(6)), conversation_id: Number(CONV(5)), title: TITRE, status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action', date: '2026-12-10T09:07:00Z' },
  ];
  const poserBase = () => {
    base.clear();
    base.set(k(J, `harvest_${UID}_orders_sold`), { capturedAt: '2026-12-10T10:00:00Z', payload: { my_orders: ventes } });
    base.set(k(J, `harvest_${UID}_txn_${TX(3)}`), { payload: { transaction: { id: Number(TX(3)), user_side: 'seller', user_msg_thread_id: Number(CONV(3)) } } });
    base.set(k(J, `harvest_${UID}_txn_${TX(4)}`), { payload: { transaction: { id: Number(TX(4)), user_side: 'buyer', user_msg_thread_id: Number(CONV(4)) } } });
  };
  const motif = (f) => { if (!f) return () => true; if (f.startsWith('eq.')) return (id) => id === f.slice(3); if (f.startsWith('like.')) { const re = new RegExp('^' + f.slice(5).replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/%25|%/g, '.*') + '$'); return (id) => re.test(id); } if (f.startsWith('in.(')) { const l = f.slice(4, -1).split(','); return (id) => l.includes(id); } return () => false; };
  const contient = (a, b) => Array.isArray(a) && Array.isArray(b) && b.every((x) => a.some((y) => y && Object.entries(x).every(([kk, vv]) => y[kk] === vv)));
  const projeter = (id, d, sel) => {
    const o = {};
    for (const champ of String(sel || 'data').split(',')) {
      const [alias, chemin] = champ.includes(':') ? champ.split(':') : [champ, champ];
      if (chemin === 'id') o[alias] = id;
      else if (chemin === 'data') o[alias] = d;
      else if (chemin === 'data->payload->my_orders') o[alias] = d && d.payload ? d.payload.my_orders : null;
      else if (chemin === 'meta->>id') o[alias] = d && d.payload && d.payload.transaction ? String(d.payload.transaction.id) : null;
      else if (chemin === 'data->payload->transaction->>user_side') o[alias] = d && d.payload && d.payload.transaction ? d.payload.transaction.user_side : null;
      else if (/^meta->>/.test(chemin)) { const v = d ? d[chemin.slice(7)] : null; o[alias] = v == null ? null : String(v); }
      else o[alias] = null;
    }
    return o;
  };
  global.fetch = async (url, o = {}) => {
    const u = new URL(String(url));
    const methode = (o.method || 'GET').toUpperCase();
    if (u.pathname.endsWith('/rest/v1/vinted_accounts')) return rep([{ vinted_user_id: Number(UID), login: 'banc_vendeur' }]);
    if (!u.pathname.endsWith('/rest/v1/app_data')) return rep([]);
    const q = u.searchParams;
    const idF = q.get('id') || '', owner = (q.get('owner') || '').replace(/^eq\./, '');
    if (methode === 'GET') {
      if (q.get('select') === 'owner' && q.get('limit') === '1') return rep([{ owner: J }]);
      if (idF === 'eq.vrm_email_owners') return rep([{ owner: J, data: { adresses: { [ADR]: { owner: J } } } }]);
      if (/vrm_email_preuve_/.test(u.search)) { const { idPreuve } = await importer('api/_lib/preuve-adresse.js'); return rep([{ id: idPreuve(J, ADR), owner: J, adresse: ADR, etat: 'prouvee' }]); }
      if (/harvest_/.test(idF)) lues.push(decodeURIComponent(u.search));
      if (etat.lectureKO && etat.lectureKO.test(decodeURIComponent(u.search))) return rep('<html>503</html>', 503);
      if (!owner) return rep([]);
      const est = motif(idF), cs = q.get('data->payload->my_orders'), th = q.get('data->payload->transaction->>user_msg_thread_id');
      const out = [];
      for (const [kk, d] of base) {
        const [ow, id] = kk.split('|');
        if (ow !== owner || !est(id)) continue;
        if (cs && !(cs.startsWith('cs.') && contient(d && d.payload && d.payload.my_orders, JSON.parse(cs.slice(3))))) continue;
        if (th && !(th.startsWith('eq.') && d && d.payload && d.payload.transaction && String(d.payload.transaction.user_msg_thread_id) === th.slice(3))) continue;
        out.push(projeter(id, d, q.get('select')));
      }
      return rep(out);
    }
    if (methode === 'POST') {
      const lignes = JSON.parse(o.body || '[]');
      if (etat.ecritureKO && lignes.some((l) => etat.ecritureKO.test(String(l.id)))) return rep('<html>503</html>', 503);
      const res = [];
      for (const l of lignes) { if (!l.owner) return rep({ message: 'sans vendeur' }, 400); const kk = k(l.owner, l.id); if (/ignore-duplicates/.test(String(o.headers && o.headers.Prefer)) && base.has(kk)) continue; base.set(kk, JSON.parse(JSON.stringify(l.data))); res.push({ id: l.id }); }
      return /return=representation/.test(String(o.headers && o.headers.Prefer)) ? rep(res, 201) : rep('', 201);
    }
    if (methode === 'PATCH') { const kk = k(owner, idF.replace(/^eq\./, '')); if (!owner || !base.has(kk)) return rep([]); base.set(kk, JSON.parse(o.body).data); return rep([{ id: idF.slice(3) }]); }
    return rep([]);
  };
  process.env.VRM_OWNER_UID = J; process.env.EMAIL_INBOUND_SECRET = 'cle-banc-annul';
  let route = null;
  try { route = await import('file://' + path.join(R, EI) + '?annulation'); } catch (e) { dit(false, 'chargement de la route', String((e && e.message) || e).slice(0, 200)); }
  const faireRes = () => { const x = { code: null, corps: null }; x.status = (c) => { x.code = c; return x; }; x.json = (b) => { x.corps = b; return x; }; x.setHeader = () => {}; x.end = () => x; return x; };
  let n = 0;
  const corps = (o = {}, m = {}) => ({ messageId: `<annul-${++n}@banc>`, from: DE, to: ADR, subject: SUJET(), text: TEXTE(o), html: '', attachments: [], source: 'gmail-v2', authentification: AUTH, sourceDate: '2026-12-13T08:30:00.000Z', ...m });
  const envoyer = async (body, e = {}) => { etat = e; const res = faireRes(); await route.default({ method: 'POST', query: {}, headers: { 'x-vrm-email-key': 'cle-banc-annul' }, body }, res); return res; };
  const lignesAnnul = () => [...base.keys()].filter((x) => x.startsWith(J + '|vente_annulee_email_'));
  const inconnus = () => [...base.entries()].filter(([x]) => x.startsWith(J + '|email_inconnu_')).map(([, d]) => d);

  if (route) await essaie('E — route', async () => {
    poserBase();
    const r = await envoyer(corps({ conv: CONV(1) }, { messageId: '<annul-tx1@banc>' }));
    const d = base.get(k(J, `vente_annulee_email_${TX(1)}`));
    dit(r.code === 200 && r.corps && r.corps.type === 'vente-annulee' && r.corps.transaction === TX(1), 'E1 annulation constatée ⇒ 200, type « vente-annulee », SA transaction', JSON.stringify(r.corps));
    dit(d && d.tx === TX(1) && d.uid === UID && d.conv === CONV(1) && d.emailAt === '2026-12-13T08:30:00.000Z' && d.messageId === '<annul-tx1@banc>' && d.type === 'vente-annulee-email', 'E1b UNE ligne `vente_annulee_email_{tx}` : tx, uid, conversation, emailAt, messageId', JSON.stringify(d));
    dit(lignesAnnul().length === 1 && !base.has(k(J, `vente_annulee_email_${TX(2)}`)), 'E4 deux ventes au MÊME titre : seule la transaction de LA conversation est annulée', JSON.stringify(lignesAnnul()));

    const r2 = await envoyer(corps({ conv: CONV(2), phrase: "Si tu n'expédies pas l'article avant le 16 déc., la transaction sera annulée. L'acheteur va recevoir un remboursement." }));
    dit(r2.code === 200 && r2.corps.type !== 'vente-annulee' && !base.has(k(J, `vente_annulee_email_${TX(2)}`)), 'E2 « sera annulée si… » ⇒ rien n’est annulé', JSON.stringify(r2.corps));

    const avant = inconnus().length;
    const r3 = await envoyer(corps({ conv: CONV(77) }));
    const g = inconnus().slice(avant)[0] || inconnus().find((x) => /annulation : aucune-vente/.test(String(x.raison)));
    dit(r3.code === 200 && r3.corps.type === 'connu-sans-action' && r3.corps.annulation && r3.corps.annulation.raison === 'aucune-vente' && lignesAnnul().length === 1, 'E3 conversation inconnue ⇒ rien n’est changé, réponse « connu, sans action » avec la raison', JSON.stringify(r3.corps));
    dit(g && g.type === 'connu-sans-action' && /aucune-vente/.test(String(g.raison)), 'E3b l’e-mail est GARDÉ (jamais jeté), étiqueté avec la raison', JSON.stringify(g && { type: g.type, raison: g.raison }));

    const r3b = await envoyer(corps({ conv: CONV(3) }));
    dit(r3b.code === 200 && r3b.corps.transaction === TX(3), 'E3c une conversation connue par le DÉTAIL de la transaction (côté vendeur) relie aussi', JSON.stringify(r3b.corps));
    const r3c = await envoyer(corps({ conv: CONV(4) }));
    dit(r3c.corps.type === 'connu-sans-action' && !base.has(k(J, `vente_annulee_email_${TX(4)}`)), 'E3d un détail côté ACHETEUR (un de ses achats) n’est jamais une vente', JSON.stringify(r3c.corps));

    const r4b = await envoyer(corps({ conv: CONV(5) }));
    dit(r4b.corps.type === 'connu-sans-action' && r4b.corps.annulation && r4b.corps.annulation.raison === 'ambigu' && !base.has(k(J, `vente_annulee_email_${TX(5)}`)) && !base.has(k(J, `vente_annulee_email_${TX(6)}`)), 'E4b deux ventes à la même conversation ⇒ aucune annulée (on ne choisit pas), raison dite', JSON.stringify(r4b.corps));
    const nAvant = base.size;
    const r5 = await envoyer(corps({ conv: CONV(2) }), { lectureKO: /orders_sold/ });
    dit(r5.code === 503 && !base.has(k(J, `vente_annulee_email_${TX(2)}`)), 'E5 lecture des ventes ratée ⇒ 503 (le collecteur rejoue), rien d’écrit', JSON.stringify({ c: r5.code, corps: r5.corps }));
    const r5b = await envoyer(corps({ conv: CONV(2) }), { lectureKO: /_txn_/ });
    dit(r5b.code === 503 && !base.has(k(J, `vente_annulee_email_${TX(2)}`)), 'E5b lecture du détail ratée ⇒ 503, rien d’écrit', JSON.stringify({ c: r5b.code }));
    const r5c = await envoyer(corps({ conv: CONV(2) }), { ecritureKO: /^vente_annulee_email_/ });
    dit(r5c.code === 503 && !base.has(k(J, `vente_annulee_email_${TX(2)}`)), 'E5c écriture ratée ⇒ 503', JSON.stringify({ c: r5c.code }));
    void nAvant;

    const copie = JSON.stringify(base.get(k(J, `vente_annulee_email_${TX(1)}`)));
    const r6 = await envoyer(corps({ conv: CONV(1) }, { messageId: '<annul-tx1-rejeu@banc>', sourceDate: '2026-12-13T09:45:00.000Z' }));
    dit(r6.code === 200 && r6.corps.transaction === TX(1) && r6.corps.deja === true && JSON.stringify(base.get(k(J, `vente_annulee_email_${TX(1)}`))) === copie && lignesAnnul().filter((x) => x.endsWith(TX(1))).length === 1, 'E6 rejeu ⇒ la MÊME ligne, inchangée (la première date gardée)', JSON.stringify(r6.corps));

    dit(lues.length > 0 && lues.every((x) => !/select=data(&|$)/.test(x)) && lues.some((x) => /my_orders=cs\./.test(x) && /select=id(&|$)/.test(x)), 'E7 lectures projetées : la conversation cherchée par `cs` (select=id), jamais `select=data`', lues.join(' | ').slice(0, 400));
  });

  // ── A : la règle de l'app ──────────────────────────────────────────────────
  await essaie('A — app', async () => {
    const idx = ARm.indexAnnulees([{ tx: TX(1), at: '2026-12-13T08:30:00.000Z', uid: UID }, { tx: 'x', at: '2026-12-13T08:30:00Z' }]);
    dit(idx instanceof Map && idx.size === 1, 'A0 l’index ne garde que les lignes à n° et date lisibles');
    dit(ARm.indexAnnulees(null) === null, 'A0b lignes pas lues ⇒ null (pas su)');
    const l1 = ARm.annulerParEmail(ventes, idx, '2026-12-10T10:00:00Z', UID);
    const o1 = l1.find((o) => String(o.transaction_id) === TX(1)), o2 = l1.find((o) => String(o.transaction_id) === TX(2));
    dit(o1 && /annul/i.test(o1.status) && o1.transaction_user_status === 'failed' && o1.statut_avant_annulation_email === 'Bordereau envoyé au vendeur', 'A1 liste relue AVANT l’e-mail ⇒ la vente est annulée (état lu gardé à côté)', JSON.stringify(o1));
    dit(o2 && o2.status === 'Bordereau envoyé au vendeur', 'A2 l’autre vente au même titre ne bouge pas', JSON.stringify(o2));
    const l2 = ARm.annulerParEmail(ventes, idx, '2026-12-13T11:00:00Z', UID);
    dit(l2 === ventes, 'A3 liste relue APRÈS l’e-mail avec un état actif ⇒ la liste gagne (l’état le plus frais)');
    dit(ARm.annulerParEmail(ventes, idx, '2026-12-10T10:00:00Z', '40000999') === ventes, 'A4 un autre compte que celui rangé par le serveur ⇒ rien (identité douteuse)');
    dit(ARm.annulerParEmail(ventes, null, null, UID) === ventes, 'A5 annulations pas lues ⇒ rien ne change');
    // Les règles EXISTANTES de l'app la voient revenue (texte de `PAS_UNE_VENTE` et de `aExpedier`, lus dans App.jsx).
    const app = fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8');
    const pasUneVente = new RegExp((/const PAS_UNE_VENTE = \/(.+)\/i;/.exec(app) || [])[1] || 'x^', 'i');
    dit(pasUneVente.test(o1.status), 'A6 l’état posé est « pas une vente » pour la règle de l’app (`PAS_UNE_VENTE` : vendue, CA, compta)');
    dit(/if \(t === 'waiting' \|\| t === 'completed' \|\| t === 'failed'\) return false;/.test(app) && /const PAS_UN_ENVOI = \/annul/.test(app), 'A7 `aExpedier` la sort (« annul » et `failed`) : ni bordereau, ni Colis');
    const sc = sansCommentaires(app);
    dit(/if \(uidVentes\) l = annulerParEmail\(l, _annuleesEmail, cap, uidVentes\);/.test(sc) && /payloadStatutFr\(r\.payload, r\.cap, r\.id\)/.test(sc), 'A8 l’app l’applique là où elle bâtit CHAQUE liste de ventes (`ligneCommandes`), avec la date de lecture');
    dit(/rows\.map\(ligneCommandes\)/.test(sc) && /await annuleesEmailPretes\(\); return rows\.map\(ligneCommandes\);/.test(sc), 'A9 les annulations sont lues AVANT que les commandes soient bâties');
    dit(/REQ_ANNULEES = `id=like\.\$\{PREFIXE_ANNULEE_EMAIL\}\*&select=\$\{SELECT_ANNULEES\}`/.test(fs.readFileSync(path.join(R, AR), 'utf8')) && /lireTout\(REQ_ANNULEES, \{ strict: true \}\)/.test(sc), 'A10 lecture légère : trois scalaires de `meta`, toutes les pages (`lireTout`), « pas su » = null');
    dit(/v: annulerParEmail\(r\.v, _annuleesEmail, r\.cap, u\)/.test(sc), 'A11 la preuve de vente (`lirePreuvesVenteVinted`) lit les ventes avec la même annulation');
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-annulation-email : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
