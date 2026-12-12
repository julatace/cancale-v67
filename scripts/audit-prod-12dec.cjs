#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  audit-prod-12dec — CE QUE L'AUDIT DE PROD DU 12 DÉC. A TROUVÉ, EXÉCUTÉ
//  (docs/passation/2026-12-12-prod-lent-csp.md)
// ════════════════════════════════════════════════════════════════════════════
//  M  Les lectures des e-mails gardés filtrent sur `meta`, pas sur `data`. La fausse base sert la FORME de PostgREST
//     et de Postgres : `meta` = ce que le déclencheur `vrm_meta` (migration 004) y met (scalaires de premier niveau
//     dont le texte JSON tient en 600 octets) ; les conditions sont rangées comme Postgres les range (les arbres
//     `or=`/`and=` d'abord comme PostgREST les écrit, puis tri STABLE par coût : `->>` + opérateur = 2, `is null` = 1),
//     évaluées en court-circuit ; `limit`, `order`, `in.(…)` appliqués. Elle COMPTE les lignes dont `data` a dû être
//     lu par un filtre (= décompressé). Vraies fonctions exécutées : arriveesRelues (src/arriveesRelues.js),
//     lireRecuesAcheteur (src/recuesAcheteur.js), reclasserRetours (api/_lib/reclasser-retours.js),
//     lireEmailsLitiges (src/litiges.js).
//       M1/M3/M5  `data` n'est lu par un filtre QUE sur les lignes que `meta` n'a pas pu écarter ;
//       M2/M4/M6  une ligne au sujet de plus de 600 octets (absent de `meta`) est quand même trouvée, une qui ne
//                 répond pas à la règle ne l'est pas ;
//       M7/M8     la relecture « sans meta » des litiges est BORNÉE (`limit`), et pleine ⇒ « pas su » (`null`).
//  C  La page ne demande plus rien hors de `connect-src` (src/lisibleParLaPage.js `poserGardeConnexion`, posée par
//     src/main.jsx) : les 4 hôtes du journal des plantages ⇒ `TypeError` sans requête ; une adresse permise part.
//  E  Les en-têtes de 058 et 060 disent « APPLIQUÉE le 10 déc. » ; le brouillon 061 (famille) reste HORS de
//     supabase/migrations/.
//    node scripts/audit-prod-12dec.cjs            la règle du dépôt
//    node scripts/audit-prod-12dec.cjs --prouve   chaque mutation doit rougir
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');

const RACINE = path.resolve(process.env.AUDIT_RACINE || path.join(__dirname, '..'));

// ── Les mutations (chacune doit rendre l'audit rouge) ────────────────────────
const MUTATIONS = {
  'arrivees-filtre-data': ['src/arriveesRelues.js', 'meta->>receivedAt=gte.${encodeURIComponent(depuis)}&meta->>subject=ilike.*Commande%20mise*`', 'data->>receivedAt=gte.${encodeURIComponent(depuis)}&data->>subject=ilike.*Commande%20mise*`'],
  'arrivees-sans-sujet-oublie': ['src/arriveesRelues.js', '...sansSujet.filter((r) => r && !vus.has(r.id) && arriveeSansSujetRetenue(r, maintenant))', ''],
  'recues-brut-avant-sujet': ['src/recuesAcheteur.js', '&meta->>subject=ilike.*Commande%20mise*&data->>brut=ilike.*re%C3%A7u%20sa%20commande*', '&data->>brut=ilike.*re%C3%A7u%20sa%20commande*&meta->>subject=ilike.*Commande%20mise*'],
  'recues-sans-sujet-oublie': ['src/recuesAcheteur.js', '...sansSujet.filter((r) => r && !vus.has(r.id) && recueSansSujetRetenue(r, maintenant))', ''],
  'reclasser-filtre-data': ['api/_lib/reclasser-retours.js', "'&meta->>subject=match.' + enc(SUJETS_RETOUR)", "'&data->>subject=match.' + enc(SUJETS_RETOUR)"],
  'reclasser-sans-sujet-oublie': ['api/_lib/reclasser-retours.js', '...sansSujet.filter((r) => r && !vus.has(r.id) && aReclasser(r))', ''],
  'litiges-sans-borne': ['src/litiges.js', '&order=id.asc&limit=${MAX_SANS_META}`;', '&order=id.asc`;'],
  'litiges-pleine-acceptee': ['src/litiges.js', ' || b.length >= MAX_SANS_META) return null;', ') return null;'],
  'garde-pas-posee': ['src/main.jsx', '\nposerGardeConnexion();', '\n'],
  'garde-laisse-tout-passer': ['src/lisibleParLaPage.js', "if (u && page && page !== 'null' && !lisibleParLaPage(u, page)) {", 'if (false) {'],
  'en-tete-058-ment': ['supabase/migrations/058-jetons-ebay-serveur.sql', '--       APPLIQUÉE le 10 déc. 2026', '--       PAS ENCORE APPLIQUÉE. le 10 déc. 2026'],
  'en-tete-060-ment': ['supabase/migrations/060-journal-purge-nuit.sql', '-- APPLIQUÉE le 10 déc. 2026', '-- PAS APPLIQUÉE. le 10 déc. 2026'],
};

if (process.argv.includes('--prouve')) {
  let ok = 0;
  const noms = Object.keys(MUTATIONS);
  for (const nom of noms) {
    const [fichier, de, vers] = MUTATIONS[nom];
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prod-12dec-'));
    for (const x of ['src', 'api', 'supabase', 'vercel.json', 'package.json']) fs.cpSync(path.join(RACINE, x), path.join(dir, x), { recursive: true });
    try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(dir, 'node_modules')); } catch (_) {}
    const f = path.join(dir, fichier);
    const t = fs.readFileSync(f, 'utf8');
    if (!t.includes(de)) { console.log(`❌ mutation « ${nom} » : ancre introuvable`); fs.rmSync(dir, { recursive: true, force: true }); continue; }
    fs.writeFileSync(f, t.replace(de, vers));
    const r = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, AUDIT_RACINE: dir } });
    const rouges = ((r.stdout || '').match(/^❌.*$/gm) || []);
    const attrapee = r.status !== 0 && rouges.length > 0;
    console.log(`${attrapee ? '✅' : '❌'} mutation « ${nom} » : ${rouges.length} rouge(s)${rouges[0] ? ' — ' + rouges[0].slice(2, 110) : ''}`);
    if (attrapee) ok++;
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log(`\n${ok}/${noms.length} mutations attrapées.`);
  process.exit(ok === noms.length ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + String(d).slice(0, 400) : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String((e && e.stack) || e).slice(0, 500)); } };
const importer = (p) => import(pathToFileURL(path.join(RACINE, p)).href);

// ── La fausse base : la FORME de PostgREST + l'ordre d'évaluation de Postgres ─
const metaDe = (d) => (d && typeof d === 'object' ? Object.fromEntries(Object.entries(d).filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v) && Buffer.byteLength(JSON.stringify(v)) <= 600)) : null);
const enTexte = (v) => (v == null ? null : typeof v === 'string' ? v : JSON.stringify(v));
// Les éléments de premier niveau d'une liste « a,b,or(c,d) » (les virgules entre parenthèses restent).
function decouper(s) {
  const out = []; let prof = 0, cur = '';
  for (const ch of s) {
    if (ch === '(') prof++;
    if (ch === ')') prof--;
    if (ch === ',' && prof === 0) { out.push(cur); cur = ''; } else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}
const RE_COL = /^(id|owner|(?:data|meta)->>[A-Za-z_0-9]+)$/;
function atome(col, opv) {
  if (!RE_COL.test(col)) throw new Error('colonne inconnue du banc : ' + col);
  const m = /^(eq|gte|gt|lt|lte|ilike|like|match|is|in)\.([\s\S]*)$/.exec(opv);
  if (!m) throw new Error('opérateur inconnu du banc : ' + col + '=' + opv);
  const [, op, v] = m;
  const surData = col.startsWith('data->>');
  const cout = col === 'id' || col === 'owner' ? 1 : op === 'is' ? 1 : 2;
  return { type: 'atome', col, op, v, surData, cout };
}
function noeud(txt) {
  const m = /^(and|or)\(([\s\S]*)\)$/.exec(txt);
  if (m) { const kids = decouper(m[2]).map(noeud); return { type: m[1], kids, cout: kids.reduce((a, k) => a + k.cout, 0) }; }
  const a = /^(id|owner|(?:data|meta)->>[A-Za-z_0-9]+)\.([\s\S]*)$/.exec(txt);
  if (!a) throw new Error('condition illisible du banc : ' + txt);
  return atome(a[1], a[2]);
}
const motif = (v, flags) => new RegExp('^' + v.split('*').map((x) => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[\\s\\S]*') + '$', flags);
function evaluer(n, row, touche) {
  if (n.type === 'and') { for (const k of n.kids) if (!evaluer(k, row, touche)) return false; return true; }
  if (n.type === 'or') { for (const k of n.kids) if (evaluer(k, row, touche)) return true; return false; }
  let x;
  if (n.col === 'id') x = row.id;
  else if (n.col === 'owner') x = row.owner;
  else {
    const [src, k] = n.col.split('->>');
    if (src === 'data') touche.add(row.id);
    const o = src === 'data' ? row.data : metaDe(row.data);
    x = o ? enTexte(o[k]) : null;
  }
  switch (n.op) {
    case 'eq': return x != null && x === n.v;
    case 'gte': return x != null && x >= n.v;
    case 'gt': return x != null && x > n.v;
    case 'lt': return x != null && x < n.v;
    case 'lte': return x != null && x <= n.v;
    case 'ilike': return x != null && motif(n.v, 'i').test(x);
    case 'like': return x != null && motif(n.v, '').test(x);
    case 'match': return x != null && new RegExp(n.v).test(x);
    case 'is': return n.v === 'null' ? x == null : x != null;
    case 'in': return x != null && n.v.replace(/^\(|\)$/g, '').split(',').includes(x);
    default: throw new Error('op ' + n.op);
  }
}
function chemin(row, src) {
  if (src === 'id') return row.id;
  const segs = src.split(/(->>|->)/);
  let v = { data: row.data, meta: metaDe(row.data) }[segs[0]];
  let dernier = '';
  for (let i = 1; i < segs.length; i += 2) { dernier = segs[i]; v = v == null ? undefined : v[segs[i + 1]]; }
  return dernier === '->>' ? enTexte(v) : (v === undefined ? null : v);
}
function base(lignes) {
  const journal = [];   // { q, touche:Set, rendues }
  const lire = async (qBrut) => {
    const q = String(qBrut).replace(/^app_data\?/, '');
    const p = new URLSearchParams(q);
    const arbres = [], simples = [];
    let select = 'id', order = '', limit = 0;
    for (const [k, v] of p.entries()) {
      if (k === 'select') select = v; else if (k === 'order') order = v; else if (k === 'limit') limit = Number(v);
      else if (k === 'offset') { /* première page */ }
      else if (k === 'or' || k === 'and') arbres.push(noeud(`${k}${v}`));
      else simples.push(atome(k, v));
    }
    const quals = [...arbres, ...simples].map((x, i) => ({ x, i })).sort((a, b) => a.x.cout - b.x.cout || a.i - b.i).map((o) => o.x);
    const touche = new Set();
    let rows = lignes.filter((r) => quals.every((n) => evaluer(n, r, touche)));
    if (order) {
      const cles = order.split(',').map((o) => { const m = /^(.+?)\.(asc|desc)(\.nullslast|\.nullsfirst)?$/.exec(o); return m ? { src: m[1], desc: m[2] === 'desc' } : null; }).filter(Boolean);
      rows = rows.slice().sort((a, b) => { for (const c of cles) { const x = chemin(a, c.src), y = chemin(b, c.src); if (x === y) continue; if (x == null) return 1; if (y == null) return -1; return (String(x) < String(y) ? -1 : 1) * (c.desc ? -1 : 1); } return 0; });
    }
    if (limit) rows = rows.slice(0, limit);
    const rendues = rows.map((r) => Object.fromEntries(select.split(',').map((s) => { const i = s.indexOf(':'); const al = i > 0 ? s.slice(0, i) : s.split(/->>?/).pop(); const src = i > 0 ? s.slice(i + 1) : s; return [al, chemin(r, src)]; })));
    journal.push({ q, touche, rendues });
    return rendues;
  };
  return { lire, journal };
}

// ── Les données : la FORME mesurée (lecture seule, 12 déc.), valeurs INVENTÉES ──
const NOW = Date.parse('2026-12-12T09:00:00Z');
const isoJ = (j, h = 0) => new Date(NOW - j * 86400000 + h * 60000).toISOString();
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
const CONV = (n) => `0a1b2c3d-1111-7222-8333-${String(n).padStart(12, '0')}`;
const lienConv = (c) => `https://links.vinted.com/t/${b64(`https://www.vinted.fr/inbox/${c}?l=email.body.new_msg.view&login=true&source=email&t=in|inv_00000000-0000-4000-8000-000000000000|SIGBANC000000000000000=`)}`;
const LONG = 'Baskets Banc ' + 'tres longue description '.repeat(30);   // > 600 octets dans le sujet
const corps = (texte, sujet, n, at) => JSON.stringify({ messageId: `<p12-${n}@banc>`, from: '"L\'équipe Vinted" <no-reply_at_vinted_fr_banc000_abc@icloud.com>', to: 'banc@exemple.test', subject: sujet, text: texte, html: '', attachments: [], source: 'gmail-v2', sourceDate: at }).slice(0, 2000);
const texteArrivee = (n) => ` E-mail Vinted \n\nBonjour, \n\nTon achat t'attend au point relais TABAC DU QUAI, 12 RUE DES MOUETTES, \n99990 PORTVILLE\n\nAller sur la conversation \n<${lienConv(CONV(n))}>\n  \nCet e-mail t'a été envoyé par Vinted, UAB\n`;
const texteRecue = (n) => ` E-mail Vinted \n\nBonjour, \n\nacheteuse_banc${n} a bien reçu sa commande.\n\nTu recevras le paiement avant 28 déc. 19:07, sauf si l'acheteur signale un \nproblème avant cette date.\n\nAller sur la conversation \n<${lienConv(CONV(n))}>\n  \nCet e-mail t'a été envoyé par Vinted, UAB\n`;
const OWNER = 'o1';
const lignes = [];
const poser = (id, data) => lignes.push({ id, owner: OWNER, data });
// 60 e-mails gardés « bruit » DANS les fenêtres (sujets autres) : ceux que `data` ne doit jamais faire lire.
for (let i = 0; i < 60; i++) poser(`email_inconnu_bruit${String(i).padStart(3, '0')}`, { type: 'inconnu', subject: `Ton article a été vendu ${i}`, receivedAt: isoJ(2, i), brut: 'x'.repeat(1500) });
// Arrivées au point relais (21 j de fenêtre au moins) : deux normales, une au sujet très long, une très longue hors règle.
const arr = (n, sujet, j, texte = texteArrivee(n)) => poser(`email_inconnu_arr${n}`, { type: 'inconnu', subject: sujet, receivedAt: isoJ(j), brut: corps(texte, sujet, n, isoJ(j)) });
arr(1, 'Commande mise à jour pour Baskets Banc 42', 3);
arr(2, 'Commande mise à jour pour Baskets Banc 43', 4);
arr(3, 'Commande mise à jour pour ' + LONG, 5);
arr(4, 'Commande mise à jour pour ' + LONG, 5, ' Ta commande est en cours d\'acheminement ! ');
// « A reçu sa commande » (14 j de fenêtre) : une normale, une au sujet très long.
const rec = (n, sujet, j) => poser(`email_inconnu_rec${n}`, { type: 'inconnu', subject: sujet, receivedAt: isoJ(j), brut: corps(texteRecue(n), sujet, n, isoJ(j)) });
rec(21, 'Commande mise à jour pour Chaussures Banc 40', 2);
rec(22, 'Commande mise à jour pour ' + LONG, 3);
// Bordereaux de retour gardés « inconnu » : un normal, un au sujet très long.
poser('email_inconnu_ret1', { type: 'inconnu', subject: 'Bordereau de retour pour ta commande', receivedAt: isoJ(1), brut: JSON.stringify({ n: 31 }) });
poser('email_inconnu_ret2', { type: 'inconnu', subject: 'Bordereau de retour ' + LONG, receivedAt: isoJ(1, 5), brut: JSON.stringify({ n: 32 }) });

(async () => {
  // ── M1/M2 : les arrivées ───────────────────────────────────────────────────
  await essaie('M arrivées', async () => {
    const A = await importer('src/arriveesRelues.js');
    const B = base(lignes);
    const out = await A.arriveesRelues([], B.lire, NOW);
    const touchees = new Set(B.journal.flatMap((j) => [...j.touche]));
    const permis = (id) => /^email_inconnu_(arr|rec)/.test(id);   // les « Commande mise à jour » de la fenêtre : `meta` ne peut pas les écarter
    const hors = [...touchees].filter((id) => !permis(id));
    dit(B.journal.length > 0 && hors.length === 0, `M1 arrivées : \`data\` lu par un filtre sur ${touchees.size} ligne(s), aucune écartable par \`meta\``, `${hors.length} ligne(s) décompressée(s) pour rien : ${hors.slice(0, 3).join(', ')}`);
    const convs = new Set((out || []).map((t) => t && t.conv));
    dit(convs.has(CONV(1)) && convs.has(CONV(2)) && convs.has(CONV(3)) && !convs.has(CONV(4)), 'M2 arrivées : la ligne au sujet de plus de 600 octets (absent de `meta`) est trouvée, la hors-règle non', JSON.stringify([...convs]));
  });
  // ── M3/M4 : « a reçu sa commande » ───────────────────────────────────────────
  await essaie('M reçues', async () => {
    const R = await importer('src/recuesAcheteur.js');
    const B = base(lignes);
    const lu = await R.lireRecuesAcheteur(B.lire, NOW);
    const touchees = new Set(B.journal.flatMap((j) => [...j.touche]));
    // `meta` écarte tout ce qui n'est pas « Commande mise à jour » de la fenêtre : restent rec*, arr* (même sujet).
    const hors = [...touchees].filter((id) => !/^email_inconnu_(rec|arr)/.test(id));
    dit(B.journal.length > 0 && hors.length === 0, `M3 reçues : \`data\` lu par un filtre sur ${touchees.size} ligne(s), aucune écartable par \`meta\``, `${hors.length} ligne(s) décompressée(s) pour rien : ${hors.slice(0, 3).join(', ')}`);
    const convs = new Set(((lu && lu.lignes) || []).map((l) => l && l.conv));
    dit(convs.has(CONV(21)) && convs.has(CONV(22)), 'M4 reçues : la ligne au sujet de plus de 600 octets est trouvée', JSON.stringify([...convs]));
  });
  // ── M5/M6 : le reclassement des retours (serveur) ─────────────────────────────
  await essaie('M reclasser', async () => {
    const C = await importer('api/_lib/reclasser-retours.js');
    const copie = lignes.map((r) => ({ ...r, data: JSON.parse(JSON.stringify(r.data)) }));
    const B = base(copie);
    const rejoues = [];
    const r = await C.reclasserRetours({
      owner: OWNER, lire: (q) => B.lire(q), maintenant: () => new Date(NOW).toISOString(),
      lireLigne: async (id) => { const x = copie.find((l) => l.id === id); return x ? JSON.parse(JSON.stringify(x.data)) : null; },
      ecrire: async (id, d) => { const x = copie.find((l) => l.id === id); if (x) x.data = d; return true; },
      prevoir: () => ({ ok: true, famille: 'bordereau-retour' }),
      rejouer: async (c) => { rejoues.push(c.n); return { code: 200, corps: { ok: true, type: 'bordereau-retour', transaction: String(c.n) } }; },
    });
    const touchees = new Set(B.journal.flatMap((j) => [...j.touche]));
    dit(B.journal.length > 0 && touchees.size === 0, `M5 reclasser : aucun filtre ne lit \`data\` (${B.journal.length} lecture(s))`, [...touchees].slice(0, 3).join(', '));
    dit(r && rejoues.includes(31) && rejoues.includes(32), 'M6 reclasser : le bordereau au sujet de plus de 600 octets est reclassé aussi', JSON.stringify({ rejoues, r: r && { ok: r.ok, passu: r.passu } }));
  });
  // ── M7/M8 : la relecture « sans meta » des litiges, bornée ───────────────────
  await essaie('M litiges', async () => {
    const L = await importer('src/litiges.js');
    const B = base(lignes);
    const v = await L.lireEmailsLitiges(B.lire, NOW);
    const q = B.journal.map((j) => j.q).find((x) => /meta->>subject\.is\.null/.test(x)) || '';
    const lim = Number((/(?:^|&)limit=(\d+)/.exec(q) || [])[1] || 0);
    dit(Array.isArray(v) && !!q && lim > 0 && lim <= 500, `M7 litiges : la relecture sans \`meta\` est bornée (limit=${lim || 'aucune'})`, q.slice(0, 200));
    // 600 lignes de litige dont `meta` n'a pas le sujet : la borne atteinte ⇒ « pas su », jamais une demi-liste.
    const beaucoup = lignes.concat(Array.from({ length: 600 }, (_, i) => ({ id: `email_achat_long${String(i).padStart(4, '0')}`, owner: OWNER, data: { type: 'achat', subject: 'a signalé un problème ' + LONG, receivedAt: isoJ(1, i) } })));
    const B2 = base(beaucoup);
    const v2 = await L.lireEmailsLitiges(B2.lire, NOW);
    dit(v2 === null, 'M8 litiges : relecture sans `meta` pleine ⇒ null (« pas su »)', Array.isArray(v2) ? `${v2.length} ligne(s) rendues comme si c'était tout` : String(v2));
  });

  // ── C : la garde posée sur fetch ──────────────────────────────────────────────
  await essaie('C garde', async () => {
    const G = await importer('src/lisibleParLaPage.js');
    const appels = [];
    const win = { location: { origin: 'https://vrm.center' }, fetch: async (u) => { appels.push(String(u && u.url ? u.url : u)); return { ok: true, status: 200 }; } };
    dit(typeof G.poserGardeConnexion === 'function' && G.poserGardeConnexion(win) === true, 'C1 la garde se pose sur `fetch`');
    // Les quatre refus du journal des plantages (22 nov. → 10 déc.), adresses de la même forme.
    const refuses = ['https://img.leboncoin.fr/api/v1/lbcpb1/images/ab/cd/ef.jpg?rule=ad-large', 'https://images.vestiairecollective.com/images/resized/w=256,q=75,f=auto,/produit/1-1.jpg', 'https://p.vintedgo.com/qr/banc.png', 'https://avisageng-colis-webexternal.pickup-services.com/qr/banc.png'];
    for (const u of refuses) {
      let err = null;
      try { await win.fetch(u, { mode: 'cors' }); } catch (e) { err = e; }
      dit(err instanceof TypeError && !appels.includes(u), `C2 ${new URL(u).host} : rien demandé, la même erreur que le navigateur (TypeError)`, err ? String(err) : 'requête partie');
    }
    const permis = ['/api/compte?mode=x', 'https://lgonxzrzjcqthjtbdpzo.supabase.co/rest/v1/app_data?id=eq.x', 'https://images1.vinted.net/t/01/f800/1.jpeg', 'data:image/png;base64,AAAA', 'blob:https://vrm.center/abc', 'https://api-adresse.data.gouv.fr/search/?q=x'];
    for (const u of permis) await win.fetch(u);
    await win.fetch({ url: 'https://vrm.center/hl-qr?u=x' });
    dit(permis.every((u) => appels.includes(u)) && appels.includes('https://vrm.center/hl-qr?u=x'), 'C3 une adresse permise (même origine, base, vinted.net, data:, blob:, Request) part telle quelle', JSON.stringify(appels));
    dit(G.poserGardeConnexion(win) === false, 'C4 posée une fois (pas d’enveloppes empilées)');
    const main = fs.readFileSync(path.join(RACINE, 'src', 'main.jsx'), 'utf8').replace(/\/\/[^\n]*/g, '');
    dit(/import\s*\{\s*poserGardeConnexion\s*\}\s*from\s*'\.\/lisibleParLaPage\.js'/.test(main) && /^poserGardeConnexion\(\);/m.test(main), 'C5 src/main.jsx pose la garde au démarrage');
    // La décision : ces hôtes ne sont PAS ajoutés à connect-src (aucune lecture voulue).
    const v = fs.readFileSync(path.join(RACINE, 'vercel.json'), 'utf8');
    dit(!/connect-src[^;"]*(leboncoin|vestiairecollective|vintedgo|pickup-services)/.test(v), 'C6 connect-src n’est pas élargi à ces hôtes (lectures non voulues)');
  });

  // ── E : les en-têtes de migration ───────────────────────────────────────────
  await essaie('E en-têtes', async () => {
    for (const [f, reg] of [['058-jetons-ebay-serveur.sql', '20261210223533'], ['060-journal-purge-nuit.sql', '20261210223620']]) {
      const tete = fs.readFileSync(path.join(RACINE, 'supabase', 'migrations', f), 'utf8').split('\n').slice(0, 8).join('\n');
      dit(/APPLIQUÉE le 10 déc\. 2026/.test(tete) && tete.includes(reg) && !/PAS (ENCORE )?APPLIQUÉE\./.test(tete), `E1 ${f} : l’en-tête dit « appliquée le 10 déc. » (registre ${reg})`, tete.slice(0, 300));
    }
    const migr = fs.readdirSync(path.join(RACINE, 'supabase', 'migrations')).filter((x) => x.endsWith('.sql'));
    const coupable = migr.filter((x) => /^\s*alter function public\.famille\(public\.app_data\)\s+set\s+search_path/im.test(fs.readFileSync(path.join(RACINE, 'supabase', 'migrations', x), 'utf8')));
    dit(coupable.length === 0 && fs.existsSync(path.join(RACINE, 'supabase', 'brouillons', '061-famille-search-path.sql')), 'E2 le SET search_path de famille reste un BROUILLON (il casserait l’index, audit-conseils-supabase C7)', coupable.join(', '));
  });

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
