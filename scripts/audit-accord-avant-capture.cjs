#!/usr/bin/env node
// audit-accord-avant-capture (1er janv. 2027, Chrome Web Store : l'accord AVANT la collecte) <accord-avant-capture>
// Exécute le VRAI background.js (scripts/_fond-vm.cjs), source et paquet de la boutique (`boutiquer`).
//  C1 boutique, pas répondu : aucune ligne du compte Vinted ne part (captures, photos, suivi, journal, compte lui-même) ;
//  C2 boutique, pas répondu : « ce Chrome est allumé » (presence_, relais_ext) part SANS le n° ni le pseudo du compte ;
//  C3 boutique, « non » : pareil ; C4 boutique, « oui » : tout part, rien n'est changé ;
//  C5 une autre ligne (ses réglages, Leboncoin, le compteur d'actions qui protège le compte) n'est jamais touchée ;
//  C6 le zip installé à la main : rien ne change.
// « --mutation=<nom> » réaffaiblit la règle : l'audit DOIT devenir rouge. Données inventées.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const R = path.join(__dirname, '..'), { faireFond } = require('./_fond-vm.cjs'), { boutiquer } = require('./zip-extension.cjs');
const iSrc = process.argv.indexOf('--src'), SRC = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(R, 'vinted-sync-extension/background.js');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
const MUTATIONS = {
  silence: ["(await choixCompte(uid)) !== 'oui'; }", "(await choixCompte(uid)) === 'non'; }"],
  porte: ['if (PAQUET_BOUTIQUE === true && list.length) { list = await sansLignesNonAccordees(table, list);', 'if (false) { list = await sansLignesNonAccordees(table, list);'],
  presence: ['LIGNE_DU_NAVIGATEUR.test(String((r && r.id) || \'\'))', 'false'],
  pseudo: ['if (nom) noms.add(String(nom));', ''],
};
let ok = 0, ko = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d != null ? ' — ' + d : '')); };
(async () => {
  let src = fs.readFileSync(SRC, 'utf8');
  if (MUT) { const m = MUTATIONS[MUT]; if (!m || src.split(m[0]).length !== 2) { console.log('❌ mutation introuvable : ' + MUT); process.exit(3); } src = src.replace(m[0], m[1]); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'accord-')), fS = path.join(tmp, 's.js'), fB = path.join(tmp, 'b.js'); fs.writeFileSync(fS, src); fs.writeFileSync(fB, boutiquer(src));
  const U = '11122233', NOM = 'vendeur_invente';
  const DU_COMPTE = [`harvest_${U}_listings`, `photo_emprunte_${U}`, `photo_vrm_${U}`, `vinted_suivi_${U}`, `courbes_annonces_${U}_nav`, `journal_vrm_${U}_nav`, `ext_dates_${U}`, `refus_vinted_${U}_nav`];
  const AUTRES = [['vrm_reglages_auto', { [U]: { on: true } }], ['lbc_listings', { uid: U, n: 3 }], [`actions_compte_${U}_nav`, { uid: U, ts: [1] }]];
  const NAV = [['relais_ext', { atMs: 5, ver: '9', vUid: U, vLogin: NOM }], ['presence_abc', { atMs: 5, comptes: [{ site: 'vinted', id: U, nom: NOM }, { site: 'leboncoin', id: '77', nom: 'x' }], lus: { vinted: { [U]: 5 } }, heure: { [U]: { r: 4 } }, relecture: { s: { ['vinted:' + U]: { lu: 1 } } } }]];
  const jouer = async (f, choix) => {
    const F = faireFond({ src: f }), C = F.ctx, parti = []; const session = { access_token: 'a.b.c', refresh_token: 'r', expires_at: Date.now() + 3.6e6, user_id: 'aaaaaaaa-0000-4000-8000-000000000001' };
    C.authToken = async () => session; C.loadSession = async () => session; C.vendeurCourant = async () => session.user_id; C.compteConnecte = async () => U;
    const faux = async (u, o) => { if (o && o.method === 'POST' && /\/rest\/v1\//.test(u)) for (const r of JSON.parse(o.body)) parti.push(Object.assign({ table: /v1\/(\w+)/.exec(u)[1] }, r)); return { ok: true, status: 201, text: async () => '', json: async () => [], headers: { get: () => null } }; };
    C.fetch = faux; C.__faux = faux; try { require('vm').runInContext('if (typeof fetchBase === "function") fetchBase = __faux', C); } catch (_) {}
    await C.chrome.storage.local.set({ vrmLoginsVus: { [U]: { login: NOM } }, vrmComptesVus: { vinted: { [U]: Date.now() } }, vrmChoixComptes: choix ? { [U]: { choix, at: 1, par: { [session.user_id]: { choix, at: 1 } } } } : {} });
    const err = []; for (const [id, data] of [...DU_COMPTE.map((id) => [id, { uid: U, capturedAt: new Date().toISOString() }]), ...AUTRES, ...NAV]) await C.supabaseUpsert('app_data', [{ id, data: JSON.parse(JSON.stringify(data)) }], 'id').catch((e) => err.push(e.message));
    await C.supabaseUpsert('vinted_accounts', [{ vinted_user_id: U, login: NOM }], 'vinted_user_id').catch((e) => err.push(e.message));
    return { ids: parti.map((x) => x.id || x.table), parti, err };
  };
  const juger = async (nom, f, choix, accord) => {
    const r = await jouer(f, choix), mon = r.ids.filter((x) => DU_COMPTE.includes(x) || x === 'vinted_accounts'), nav = JSON.stringify(r.parti.filter((x) => NAV.some((n) => n[0] === x.id)).map((x) => x.data));
    if (accord) { dit(mon.length === DU_COMPTE.length + 1, `${nom} : tout part`, mon.join(', ') + ' ' + r.err.join()); dit(nav.includes(U) && nav.includes(NOM), `${nom} : la présence nomme le compte`, nav); }
    else { dit(!mon.length, `${nom} : aucune ligne du compte ne part`, mon.join(', ')); dit(r.ids.includes('relais_ext') && r.ids.includes('presence_abc') && !nav.includes(U) && !nav.includes(NOM) && nav.includes('leboncoin'), `${nom} : la présence part sans le compte ni le pseudo`, nav); }
    const intact = AUTRES.every(([id, d]) => r.parti.some((x) => x.id === id && JSON.stringify(x.data) === JSON.stringify(d))); dit(intact, `${nom} : les autres lignes sont intactes`, r.ids.join(', '));
  };
  await juger('boutique, pas répondu', fB, null, false); await juger('boutique, « non »', fB, 'non', false); await juger('boutique, « oui »', fB, 'oui', true); await juger('zip à la main, pas répondu', fS, null, true);
  // C7 chaque clé de texte du panneau existe UNE fois (une seconde, du même nom, remplace la première sans rien dire).
  { const n = {}; for (const m of fs.readFileSync(path.join(R, 'vinted-sync-extension/vrm-ui.js'), 'utf8').matchAll(/^    ([a-z]\w*): \{ fr:/gm)) n[m[1]] = (n[m[1]] || 0) + 1; const d = Object.keys(n).filter((k) => n[k] > 1); dit(Object.keys(n).length > 1500 && !d.length, 'aucune clé de texte en double', Object.keys(n).length + ' ' + d.join(', ')); }
  console.log(`\n${ko ? '❌' : '✅'} audit-accord-avant-capture : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack)); process.exit(1); });
