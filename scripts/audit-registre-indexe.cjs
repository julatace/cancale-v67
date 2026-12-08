#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE REGISTRE DES ADRESSES E-MAIL, LU PAR ADRESSE (5 déc. 2026, lot 3
//  du chantier « VRM prêt pour des milliers de vendeurs », côté route)
// ════════════════════════════════════════════════════════════════════════════
// Avant : chaque e-mail relisait le registre de TOUS les vendeurs
// (`vrm_email_owners`, `select=owner,data`) et toutes les preuves — à 5 000
// vendeurs, des Mo par e-mail. Maintenant, quand la base a rempli la table
// `email_adresses` (migration de R8, marqueur `email_adresses_pret`) : UNE lecture
// indexée par les adresses de CET e-mail.
//
//   E  ÉQUIVALENCE : pour des centaines d'adresses (prouvées, déclarées sans
//      preuve, propriétaire de l'installation, « +étiquette », déclarées par
//      deux vendeurs, inconnues), la résolution par la table = celle de
//      l'ancienne lecture complète, exactement ;
//   R  la vraie route `api/email-inbound.js`, 5 000 vendeurs inventés : l'e-mail
//      va chez le bon vendeur avec UNE lecture de `email_adresses` et AUCUNE de
//      `vrm_email_owners` ni des preuves ; octets lus comptés ;
//   F  replis : marqueur absent ⇒ l'ancienne lecture ; table absente (404) ⇒
//      l'ancienne lecture ; lecture de la table ratée ⇒ 503 (rien rangé).
// La table du banc est construite par `tableDepuis` = ce que les déclencheurs de
// R8 doivent produire (le contrat écrit dans api/email-inbound.js). Aucune donnée
// réelle : identifiants et adresses inventés.
'use strict';
const path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { fauxInbound } = require(path.join(__dirname, '_faux-inbound.cjs'));
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };
const NEUTRE = '00000000-0000-0000-0000-000000000000';

(async () => {
  const F = fauxInbound(R);
  F.filtresMeta(true);
  const route = await F.charger();
  if (typeof route.lireRegistrePourAdresses !== 'function') { dit(false, 'R0 la route sait lire le registre par adresse (`lireRegistrePourAdresses`)'); console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); }
  const PA = await import('file://' + path.join(R, 'api', '_lib', 'preuve-adresse.js'));
  const PE = await import('file://' + path.join(R, 'api', '_lib', 'proprietaire-email.js'));

  // ── La base inventée : 5 000 vendeurs ──
  const N = 5000;
  const own = (i) => `${String(i).padStart(8, '0')}-aaaa-4bbb-8ccc-${String(i).padStart(12, '0')}`;
  const INSTALL = F.A;
  const reg = new Map();          // owner → { adresses: {...} }
  const preuves = [];             // { owner, adresse }
  F.base.clear();
  for (let i = 0; i < N; i++) {
    const o = own(i), a = `vendeur${i}@exemple.test`;
    const adresses = { [a]: { owner: o } };
    if (i % 7 === 0) adresses[`second${i}@exemple.test`] = { owner: o };        // une 2e adresse, jamais prouvée
    reg.set(o, adresses);
    if (i % 3 !== 0) preuves.push({ owner: o, adresse: a });                     // 2 sur 3 prouvées
  }
  // Disputes : deux vendeurs déclarent ET prouvent la même adresse.
  for (const i of [10, 20, 30]) { const a = `vendeur${i + 1}@exemple.test`; reg.get(own(i))[a] = { owner: own(i) }; preuves.push({ owner: own(i), adresse: a }); }
  // Le propriétaire de l'installation déclare sans preuve (retenu : la transition).
  reg.set(INSTALL, { 'patron@exemple.test': { owner: INSTALL } });
  for (const [o, adresses] of reg) F.base.set(`${o}|vrm_email_owners`, { adresses });
  for (const p of preuves) F.base.set(`${NEUTRE}|${PA.idPreuve(p.owner, p.adresse)}`, { etat: 'prouvee', owner: p.owner, adresse: p.adresse });
  // Ce que les déclencheurs de R8 doivent produire.
  const tableDepuis = () => {
    const t = [];
    const prouvee = new Set(preuves.map((p) => p.owner + '|' + PE.normAdresse(p.adresse)));
    for (const [o, adresses] of reg) for (const k of Object.keys(adresses)) { const a = PE.normAdresse(k); if (a.includes('@')) t.push({ adresse: a, owner: o, prouvee: prouvee.has(o + '|' + a) }); }
    return t;
  };
  let table = tableDepuis();
  let marqueur = true, tablePresente = true, pannesTable = false, versionMarqueur = 1, pretMarqueur = null;
  const compte = { table: 0, registre: 0, preuves: 0, octets: 0 };
  const base = F.fauxFetch;
  global.fetch = async (url, opts = {}) => {
    const u = new URL(String(url));
    if (u.pathname === '/rest/v1/email_adresses') {
      compte.table++;
      if (!tablePresente) return new Response(JSON.stringify({ code: 'PGRST205', message: 'table absente' }), { status: 404 });
      if (pannesTable) return new Response('<html>522</html>', { status: 522 });
      const voulues = new Set(decodeURIComponent((u.searchParams.get('adresse') || '').replace(/^in\.\(|\)$/g, '')).split(',').map((x) => x.replace(/^"|"$/g, '')));
      const corps = JSON.stringify(table.filter((l) => voulues.has(l.adresse)));
      compte.octets += corps.length;
      return new Response(corps, { status: 200 });
    }
    if (u.pathname === '/rest/v1/app_data' && (u.searchParams.get('id') || '') === 'eq.email_adresses_pret') {
      // La VRAIE forme (7 déc.) : la migration 055 écrit `jsonb_build_object('version', 1, 'depuis', now())` — aucun `pret`.
      // Projeté par `pret:data->>pret,version:data->>version`, PostgREST rend donc `{ pret: null, version: '1' }`.
      // (Le banc servait un `pret: 'true'` que rien n'écrit : la route passait ici et relisait tout en production.)
      return new Response(JSON.stringify(marqueur ? [{ pret: pretMarqueur, version: String(versionMarqueur) }] : []), { status: 200 });
    }
    const id = u.searchParams.get('id') || '';
    if (id === 'eq.vrm_email_owners') compte.registre++;
    if (/^like\.preuve|^like\.vrm_preuve|^like\./.test(id) && (u.searchParams.get('owner') || '') === 'eq.' + NEUTRE) compte.preuves++;
    // La fausse base sert tout d'un coup : on y pose la pagination `Range` de PostgREST.
    const r = await base(url, opts);
    const h = (opts && opts.headers) || {};
    const m = /^(\d+)-(\d+)$/.exec(String(h.Range || ''));
    if (!m || (opts.method && opts.method !== 'GET') || !r.ok) return r;
    const tout = await r.json();
    if (!Array.isArray(tout)) return new Response(JSON.stringify(tout), { status: r.status });
    const d = Number(m[1]), f = Number(m[2]);
    const part = tout.slice(d, f + 1);
    compte.octets += JSON.stringify(part).length;
    if (d >= tout.length && d > 0) return new Response('[]', { status: 416, headers: { 'content-range': `*/${tout.length}` } });
    return new Response(JSON.stringify(part), { status: 200, headers: { 'content-range': part.length ? `${d}-${d + part.length - 1}/${tout.length}` : `*/${tout.length}` } });
  };
  process.env.VRM_OWNER_UID = INSTALL;
  // La route, appelée comme `F.recoit` mais SANS réinstaller la fausse base (qui écraserait ce `fetch`).
  const recevoir = async (mail) => {
    const res = { code: null, corps: null }; res.status = (n) => { res.code = n; return res; }; res.json = (o) => { res.corps = o; return res; }; res.setHeader = () => {}; res.send = () => res; res.end = () => res;
    await route.default({ method: 'POST', query: {}, headers: { 'x-vrm-email-key': 'cle-banc-inbound' }, body: { html: '', attachments: [], ...mail } }, res);
    return res;
  };

  // ── E : équivalence ──
  const echantillon = [];
  for (let i = 0; i < 300; i++) { echantillon.push(`vendeur${i}@exemple.test`, `Vendeur${i}+vinted@Exemple.test`, `second${i}@exemple.test`); }
  echantillon.push('vendeur11@exemple.test', 'vendeur21+x@exemple.test', 'patron@exemple.test', 'patron+essai@exemple.test', 'inconnu@exemple.test', `vendeur${N - 1}@exemple.test`);
  marqueur = false;
  const complet = await route.lireRegistreEmails(true);
  marqueur = true;
  let ecarts = 0; const exemples = [];
  for (const a of echantillon) {
    const indexe = await route.lireRegistreEmails(true, [a]);
    const r1 = PE.resoudreProprietaire([a], complet.registre, '', complet.conflits);
    const r2 = indexe ? PE.resoudreProprietaire([a], indexe.registre, '', indexe.conflits) : { owner: 'ECHEC' };
    if (r1.owner !== r2.owner || (r1.cause || '') !== (r2.cause || '')) { ecarts++; if (exemples.length < 3) exemples.push({ a, r1, r2 }); }
  }
  dit(complet && Object.keys(complet.registre).length > 3000, 'E0 l’ancienne lecture complète voit tout le registre (référence)', complet && String(Object.keys(complet.registre).length));
  dit(ecarts === 0, `E1 ${echantillon.length} adresses : la table donne EXACTEMENT la même résolution que l’ancienne lecture (prouvée, sans preuve, installation, +étiquette, disputée, inconnue)`, JSON.stringify(exemples));
  const disp = await route.lireRegistreEmails(true, ['vendeur11@exemple.test']);
  dit(disp && PE.resoudreProprietaire(['vendeur11@exemple.test'], disp.registre, '', disp.conflits).cause === 'disputee', 'E2 une adresse prouvée par deux vendeurs reste à PERSONNE');

  // ── R : la vraie route, 5 000 vendeurs ──
  for (const k of Object.keys(compte)) compte[k] = 0;
  const cible = own(4243);
  let r = await recevoir({ to: 'vendeur4243@exemple.test', from: 'Vinted <no-reply@vinted.fr>', subject: "Ton article s'est vendu", text: 'acheteur_banc a acheté Paire de banc 30,00 €', messageId: '<reg-1@banc>' });
  const chezCible = [...F.base.keys()].some((k) => k.startsWith(cible + '|email_sale_'));
  dit(r.code === 200 && chezCible, 'R1 l’e-mail va chez SON vendeur (adresse prouvée, 4 244e vendeur)', `code ${r.code}`);
  dit(compte.table === 1 && compte.registre === 0, 'R2 UNE lecture indexée, AUCUNE lecture du registre de tous les vendeurs', JSON.stringify(compte));
  dit(compte.octets < 2000, 'R3 moins de 2 Ko lus pour décider (avant : tout le registre)', `${compte.octets} octets`);

  // ── F : replis ──
  marqueur = false; for (const k of Object.keys(compte)) compte[k] = 0;
  r = await recevoir({ to: 'vendeur4244@exemple.test', from: 'Vinted <no-reply@vinted.fr>', subject: "Ton article s'est vendu", text: 'acheteur_banc a acheté Paire de banc 31,00 €', messageId: '<reg-2@banc>' });
  dit(r.code === 200 && compte.registre > 0 && compte.table === 0 && [...F.base.keys()].some((k) => k.startsWith(own(4244) + '|email_sale_')), 'F1 marqueur absent (table pas encore remplie) : l’ancienne lecture, même résultat', JSON.stringify(compte));
  marqueur = true; tablePresente = false; for (const k of Object.keys(compte)) compte[k] = 0;
  r = await recevoir({ to: 'vendeur4247@exemple.test', from: 'Vinted <no-reply@vinted.fr>', subject: "Ton article s'est vendu", text: 'acheteur_banc a acheté Paire de banc 32,00 €', messageId: '<reg-3@banc>' });
  dit(r.code === 200 && compte.registre > 0 && [...F.base.keys()].some((k) => k.startsWith(own(4247) + '|email_sale_')), 'F2 table absente (404) : l’ancienne lecture', JSON.stringify(compte));
  // F2b : un marqueur d'une AUTRE version (table d'une autre forme) : jamais lue.
  tablePresente = true; versionMarqueur = 2; for (const k of Object.keys(compte)) compte[k] = 0;
  r = await recevoir({ to: 'vendeur4250@exemple.test', from: 'Vinted <no-reply@vinted.fr>', subject: "Ton article s'est vendu", text: 'acheteur_banc a acheté Paire de banc 34,00 €', messageId: '<reg-5@banc>' });
  dit(r.code === 200 && compte.table === 0 && compte.registre > 0, 'F2b marqueur d’une autre version : la table n’est pas lue, l’ancienne lecture', JSON.stringify(compte));
  versionMarqueur = 1;
  // F2c : un `pret` posé et différent de 'true' garde l'ancienne lecture.
  pretMarqueur = 'false'; for (const k of Object.keys(compte)) compte[k] = 0;
  r = await recevoir({ to: 'vendeur4251@exemple.test', from: 'Vinted <no-reply@vinted.fr>', subject: "Ton article s'est vendu", text: 'acheteur_banc a acheté Paire de banc 35,00 €', messageId: '<reg-6@banc>' });
  dit(r.code === 200 && compte.table === 0 && compte.registre > 0, 'F2c marqueur `pret: false` : la table n’est pas lue, l’ancienne lecture', JSON.stringify(compte));
  pretMarqueur = null;
  tablePresente = true; pannesTable = true;
  const avant = [...F.base.keys()].length;
  r = await recevoir({ to: 'vendeur4246@exemple.test', from: 'Vinted <no-reply@vinted.fr>', subject: "Ton article s'est vendu", text: 'acheteur_banc a acheté Paire de banc 33,00 €', messageId: '<reg-4@banc>' });
  dit(r.code === 503 && ![...F.base.keys()].some((k) => k.startsWith(own(4246) + '|email_sale_')), 'F3 lecture de la table ratée : 503, rien rangé (le collecteur rejoue)', `code ${r.code} · lignes ${avant}→${[...F.base.keys()].length}`);
  pannesTable = false;

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
