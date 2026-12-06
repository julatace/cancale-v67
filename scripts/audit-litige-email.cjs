#!/usr/bin/env node
// ── audit-litige-email — UN LITIGE OUVERT PAR L'ACHETEUR SONNE (1er déc., bug-litige-email) ──
// Mesuré dans sa base (lecture seule, 1er déc.) : 3 e-mails Vinted de novembre « L'acheteur a signalé un
// problème avec la commande … : réponds d'ici le … » et « Action requise : problème avec la commande « … » »,
// tous rangés « aucune règle ne le reconnaît » : AUCUNE notification, alors que Vinted SUSPEND la vente et
// donne 48 h. Et l'écran « Retours et litiges » (src/litiges.js) ne connaissait que la seconde forme.
// Exécute la VRAIE route (api/email-inbound.js) sur une fausse base, avec des e-mails INVENTÉS à la forme
// mesurée (aucune vraie donnée), et la vraie règle de l'écran. Exige :
//   L1–L3 la forme « a signalé un problème » : classée « action », notifiée UNE fois, e-mail gardé « connu, notifié » ;
//   L4    la notification : « Litige ouvert », l'article, l'échéance LUE (heure de Paris), le lien vers SA conversation ;
//   L5    la forme « Action requise : problème » : notifiée, SANS échéance inventée ;
//   L6    « Action requise : le colis semble avoir été perdu » n'est pas un litige (sa règle à lui) ;
//   L7    5 langues ; L8 l'écran « Retours et litiges » lit la nouvelle forme avec son échéance, et sa requête la demande.
//   node scripts/audit-litige-email.cjs
'use strict';
require(require('path').join(__dirname, '_horloge-notif.cjs'));
process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'cle-service-audit';
const path = require('path');
const R = path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.stack || e).slice(0, 400)); } };
const J = '11111111-1111-4111-8111-111111111111';
const ADR = 'ventes-banc_9z@icloud.com';
let base = new Map();
const pushs = [];
const k = (o, i) => o + '|' + i;
const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
global.fetch = async (url, o = {}) => {
  const u = new URL(String(url));
  if (!u.pathname.endsWith('/rest/v1/app_data')) return rep([]);
  const q = u.searchParams;
  const methode = (o.method || 'GET').toUpperCase();
  const id = (q.get('id') || '').replace(/^eq\./, '');
  const owner = (q.get('owner') || '').replace(/^eq\./, '');
  if (methode === 'GET') {
    if (q.get('select') === 'owner' && q.get('limit') === '1') return rep([{ owner: J }]);
    if (id === 'vrm_email_owners') return rep([{ owner: J, data: { adresses: { [ADR]: { owner: J } } } }]);
    if (/vrm_email_preuve_/.test(u.search)) {
      const { idPreuve } = await import(path.join(R, 'api/_lib/preuve-adresse.js'));
      return rep([{ id: idPreuve(J, ADR), owner: J, adresse: ADR, etat: 'prouvee' }]);
    }
    if (!id || !owner) return rep([]);
    const d = base.get(k(owner, id));
    return rep(d === undefined ? [] : [{ id, data: d }]);
  }
  if (methode === 'POST') {
    const lignes = JSON.parse(o.body || '[]');
    const ignore = /ignore-duplicates/.test(((o.headers || {}).Prefer) || '');
    const out = [];
    for (const l of lignes) {
      if (!l.owner) return rep({ message: 'sans vendeur' }, 400);
      if (ignore && base.has(k(l.owner, l.id))) continue;
      base.set(k(l.owner, l.id), JSON.parse(JSON.stringify(l.data))); out.push({ id: l.id });
    }
    return rep(ignore ? out : '', 201);
  }
  if (methode === 'PATCH') {
    const kk = k(owner, id);
    if (!owner || !base.has(kk)) return rep([]);
    base.set(kk, JSON.parse(o.body).data);
    return rep([{ id }]);
  }
  return rep([]);
};
const faireRes = () => { const x = { code: null, corps: null }; x.status = (c) => { x.code = c; return x; }; x.json = (b) => { x.corps = b; return x; }; x.setHeader = () => {}; x.end = () => x; return x; };
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
const CONV = '0a1b2c3d-1111-7222-8333-000000000042';
const lienLitige = `https://links.vinted.com/t/${b64(`https://www.vinted.fr/inbox/${CONV}|inv_00000000-0000-4000-8000-000000000000|SIGBANC000000000000000000000000000000=`)}`;
const FROM = `"L'équipe Vinted" <no-reply_at_vinted_fr_banc000_abc@icloud.com>`;
const ART = 'baskets banc noir taille 38';
const TXT_SIGNALE = ` E-mail Vinted \n \n\nL'acheteur a signalé que la commande ${ART} \na été endommagée pendant le transport. Examine le problème et propose une \nsolution dans les 48 heures.\n\nBonjour vendeurbanc,\n\nL'acheteur a signalé que la commande ${ART} \na été endommagée pendant le transport. Examine le problème et propose une \nsolution dans les 48 heures. Nous avons suspendu la commande pour te \nlaisser le temps de le faire.\n\nVoir le litige \n<${lienLitige}> \n------------------------------\n\nTes options\n`;
const TXT_ACTION = ` E-mail Vinted \n \n\nL'acheteur a signalé un problème avec la commande « ${ART} ». Consulte les détails et propose une solution.\n\nvendeurbanc,\n\nL'acheteur a signalé un problème avec la commande « ${ART} ». Consulte les détails et propose-lui une solution. \nNous avons suspendu la commande jusqu'à ce que tu le fasses.\n\nVoir le litige \n<${lienLitige}> \n`;
let n = 0;
const mail = (subject, text) => ({ messageId: `<litige-${++n}@banc>`, from: FROM, to: ADR, subject, text, html: '', attachments: [], source: 'gmail-v2', authentification: 'mx.google.com; dkim=pass header.i=@icloud.com; dmarc=pass header.from=icloud.com', sourceDate: '2026-11-13T12:22:33.000Z' });
const SUJET_SIGNALE = `L'acheteur a signalé un problème avec la commande ${ART} : réponds d'ici le novembre 15, 13:21`;
const SUJET_ACTION = `Action requise : problème avec la commande « ${ART} »`;

(async () => {
  process.env.VRM_OWNER_UID = J;
  process.env.EMAIL_INBOUND_SECRET = 'cle-banc-litige';
  const route = await import('file://' + path.join(R, 'api', 'email-inbound.js') + '?litige');
  const envoyer = async (body) => { const res = faireRes(); await route.default({ method: 'POST', query: {}, headers: { 'x-vrm-email-key': 'cle-banc-litige' }, body }, res); return res; };
  const gardes = () => [...base.entries()].filter(([x]) => x.startsWith(J + '|email_inconnu_')).map(([x, d]) => ({ id: x.split('|')[1], d }));
  const journal = () => { const j = base.get(k(J, 'push_journal')); return j && Array.isArray(j.entrees) ? j.entrees : []; };
  const notifsAction = () => journal().filter((e) => e && /litige/i.test(String(e.cle || '') + String(e.titre || '')));

  await essaie('L — « L’acheteur a signalé un problème … : réponds d’ici le … »', async () => {
    base = new Map();
    const r = await envoyer(mail(SUJET_SIGNALE, TXT_SIGNALE));
    dit(r.code === 200 && r.corps && r.corps.type === 'action', 'L1 classé « action » (plus « ignoré »), 200', JSON.stringify(r.corps).slice(0, 200));
    const g = gardes();
    dit(g.length === 1 && g[0].d.raison === 'connu, notifié' && /litige/.test(String(g[0].d.famille || '')), 'L2 l’e-mail est GARDÉ (on ne jette rien), famille « litige », « connu, notifié »', JSON.stringify(g.map((x) => [x.d.raison, x.d.famille])));
    const nt = notifsAction();
    dit(nt.length === 1, 'L3 UNE notification au journal des notifications', JSON.stringify(journal().map((e) => e.titre)).slice(0, 300));
    const e = nt[0] || {};
    dit(/^Litige ouvert/.test(String(e.titre || '')) && /banc/.test(String(e.titre || '') + String(e.texte || '')), 'L4a le titre dit le fait et l’article', String(e.titre));
    dit(/15 nov\.? 13 h 21/.test(String(e.texte || '')) && /suspendue/i.test(String(e.texte || '')), 'L4b l’échéance LUE (15 nov. 13 h 21, heure de Paris) et « vente suspendue »', String(e.texte));
    dit(String(e.url || '').includes(`conv=${CONV}`) && /tab=messages/.test(String(e.url || '')), 'L4c le toucher ouvre SA conversation (identité du lien « Voir le litige », jamais le titre)', String(e.url));
    await envoyer(mail(SUJET_SIGNALE, TXT_SIGNALE));
    dit(notifsAction().length === 1, 'L3b le même e-mail rejoué : pas de deuxième notification', String(notifsAction().length));
  });
  await essaie('A — « Action requise : problème avec la commande « … » »', async () => {
    base = new Map();
    const r = await envoyer(mail(SUJET_ACTION, TXT_ACTION));
    const e = notifsAction()[0] || {};
    dit(r.corps && r.corps.type === 'action' && notifsAction().length === 1, 'L5a notifiée (une fois)', JSON.stringify(r.corps).slice(0, 160));
    dit(!/avant|sous \d+ h/.test(String(e.texte || '')), 'L5b aucune échéance inventée (Vinted n’en écrit pas ici)', String(e.texte));
  });
  await essaie('P — un colis perdu n’est pas un litige', async () => {
    base = new Map();
    await envoyer(mail('Action requise : le colis semble avoir été perdu — Baskets banc', 'Le colis semble avoir été perdu. Voir la conversation.'));
    dit(notifsAction().length === 0, 'L6 « colis perdu » garde sa règle (aucune notification « litige »)', JSON.stringify(journal().map((x) => x.titre)));
  });
  await essaie('T — 5 langues', async () => {
    const A = await import(path.join(R, 'api/_lib/notif-apercus.js'));
    const D = await import(path.join(R, 'api/_lib/notif-redaction.js'));
    const t = A.texteLitige({ article: ART, limite: '2026-11-15T12:21:00.000Z', delaiH: 48 });
    const titres = ['fr', 'en', 'es', 'it', 'de'].map((l) => D.rediger(t.redaction, { langue: l, maintenant: Date.parse('2026-11-13T13:00:00Z') }));
    dit(titres.every((x) => x && x.title && x.body) && new Set(titres.map((x) => x.title.split(' · ')[0])).size === 5, 'L7 un titre et un corps dans chacune des 5 langues', JSON.stringify(titres.map((x) => x && x.title)));
  });
  await essaie('E — l’écran « Retours et litiges »', async () => {
    const L = await import(path.join(R, 'src/litiges.js'));
    const l = L.litigeDEmail({ id: 'email_inconnu_banc', subject: SUJET_SIGNALE, receivedAt: '2026-11-13T12:22:33.000Z', brut: JSON.stringify({ text: TXT_SIGNALE }) });
    dit(l && l.genre === 'probleme' && l.limite === '2026-11-15T12:21:00.000Z' && l.conv === CONV, 'L8a la nouvelle forme est un litige, échéance lue (13:21 Paris = 12:21 UTC), sa conversation', JSON.stringify(l));
    dit(/a(?:%20| )signal/.test(decodeURIComponent(L.requeteEmailsLitiges(Date.parse('2026-11-20T00:00:00Z')))), 'L8b la requête de l’écran demande aussi cette forme', '');
    dit(L.limiteDuSignalement('novembre 31, 10:00', '2026-11-13T12:22:33Z') === null && L.limiteDuSignalement('bidule', '2026-11-13T12:22:33Z') === null, 'L8c une date impossible ou illisible ⇒ aucune échéance (jamais devinée)', '');
  });
  console.log(`\n${ko ? '❌' : '✅'} ${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
