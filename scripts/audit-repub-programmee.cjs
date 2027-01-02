// ════════════════════════════════════════════════════════════════════════════
//  « LANCER MAINTENANT » OU « PROGRAMMER À … » DANS L'ATELIER REPUBLIER (21 nov., ext. 5.422, `repubprogramme`)
//
//  On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs, base et Vinted inventés ; `chrome.alarms`
//  noté ; `executerCommande` noté — le chemin de « Lancer »). CLAUDE.md §3 : la republication n'est
//  permise que quand C'EST LUI qui choisit les paires, l'ordre, l'espacement ET qui lance ; jamais à
//  l'aveugle, jamais répétée.
//   P1. sans SA confirmation, hors vinted.fr, heure passée ou à moins de 2 min, au-delà de 30 jours (23 déc., `repub30j`) :
//       rien n'est programmé, aucun réveil ;
//   P2. programmée : SES paires dans SON ordre, SON espacement, figés ; UN réveil `when` = SON heure par créneau,
//       jamais `periodInMinutes` ; 23 déc. : plusieurs créneaux par compte, jamais deux qui se chevauchent ;
//   P3. avant l'heure : rien ne part ;
//   P4. à l'heure : la file posée est EXACTEMENT celle de « Lancer » (mêmes paires, même ordre, même
//       espacement, même réglage photo) et les commandes envoyées sont les MÊMES que
//       celles d'un « Lancer » (`recreerVinted`, une à la fois, dans son ordre) ;
//   P5. jamais répétée : après le départ, ni le réveil ni le filet de 30 s ne relancent, même le
//       lendemain ; aucun réveil reposé ;
//   P6. navigateur fermé à l'heure dite (réveil plus de 10 min après) : rien ne part, « pas partie »
//       (`ferme`) ; « Réessayer » (SON toucher) lance la MÊME sélection ;
//   P7. sans onglet vinted.fr, onglet sur un autre compte, un atelier déjà en cours : rien ne part, dit ;
//   P8. annulée : réveil retiré, rien ne part à l'heure ;
//   P9. un réveil perdu : le filet de 30 s (`vrm-relais`) part à l'heure, une seule fois.
//  §6.1 : `--src <ancien background.js>` ⇒ rouge. `--prouve` : chaque mutation rend l'audit rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const args = process.argv.slice(2);
const iSrc = args.indexOf('--src');
const SRC0 = iSrc >= 0 ? path.resolve(args[iSrc + 1]) : path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  fenetre: ["if (maintenant - Number(p.at) > ATELIER_PROG_FENETRE_MS) return atelierProgPasPartie(st, p, 'ferme', maintenant);", ''],
  repete: ["const s = Object.assign({}, p, { etat: 'partie', partieLe: maintenant });", "const s = Object.assign({}, p, { partieLe: maintenant });"],
  periode: ["chrome.alarms.create(ATELIER_PROG_ALARME + id, { when: at })", "chrome.alarms.create(ATELIER_PROG_ALARME + id, { when: at, periodInMinutes: 1440 })"],
  onglet: ["  if (!(tabs || []).length) return { code: 'onglet' };\n", ''],
  compte: ["  if (String(uidOnglet || '') !== uid) return { code: 'compte' };\n", ''],
  confirme: ["if (msg.confirme !== true) return { ok: false, code: 'confirmation', raison: 'Rien n’est programmé sans ta confirmation.' };", ''],
  chevauche: ["const chev = autres.find((o) => deb < Number(o.at) + dureeCreneau(o) && Number(o.at) < fin);", "const chev = null;"],
  annuler: ["if (etaitAttente) { st.slots[s.id] = Object.assign({}, s, { etat: 'annulee', finLe: Date.now() }); atelierProgNoter(st, 'annule', s); }", "if (etaitAttente) { atelierProgNoter(st, 'annule', s); }"],
  ordre: ["const s = Object.assign({ id: now.toString(36) + Math.floor(Math.random() * 1e6).toString(36), uid: String(uid), at, etat: 'attente', creeLe: now }, prep.prep);", "const s = Object.assign({ id: now.toString(36) + Math.floor(Math.random() * 1e6).toString(36), uid: String(uid), at, etat: 'attente', creeLe: now }, prep.prep, { ids: prep.prep.ids.slice().reverse() });"],
  avant: ["if (maintenant < Number(p.at)) { atelierProgAlarme(p.id, Number(p.at)); return { etat: 'attente' }; }", ''],
  trente: ["const ATELIER_PROG_AVANCE_MAX_MS = 30 * 86400000;", "const ATELIER_PROG_AVANCE_MAX_MS = 40 * 86400000;"],
};
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let rouge = false;
    try { execFileSync(process.execPath, [__filename, `--mutation=${m}`], { stdio: 'pipe', timeout: 180000 }); } catch (e) { rouge = e.status === 1; }
    console.log(`${rouge ? '✅' : '❌'} mutation ${m} ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`);
    if (!rouge) rates++;
  }
  process.exit(rates ? 1 : 0);
}
let SRC = SRC0;
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut) { const [a, b] = MUTATIONS[mut]; const s = fs.readFileSync(SRC0, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + mut); process.exit(2); } SRC = path.join(os.tmpdir(), `bg-repub-prog-${mut}-${process.pid}.js`); fs.writeFileSync(SRC, s.split(a).join(b)); }
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 500) : ''}`); } };
const UID = '111';
const IDS = ['5000000001', '5000000002', '5000000003'];
const vinted = { tab: { id: 7, url: 'https://www.vinted.fr/member/111' } };
const ESP = { mode: 'aleatoire', min: 4, max: 8 };
const PHOTO = { rot: 2, bright: 1.1, contrast: 1, sat: 1, zoom: 1 };
function monter({ onglets } = {}) {
  const f = faireFond({ src: SRC, connecte: UID, lignes: {}, ...(onglets ? { onglets } : {}) });
  const reveils = [], retires = [];
  f.ctx.chrome.alarms = { create: (n, o) => { reveils.push({ n, o: JSON.parse(JSON.stringify(o || {})) }); }, clear: async (n) => { retires.push(n); return true; }, onAlarm: { addListener() {} } };
  const cmds = [];
  f.ctx.executerCommande = async (m) => { cmds.push(JSON.parse(JSON.stringify(m))); return { accepte: true, etape: 'fait', nouvelId: 'n' + m.id }; };
  f.ctx.lireMain = async () => ({ vinted_annonce_numeros: {}, vinted_buyprice_by_num: {} });
  return { f, reveils, retires, cmds };
}
const lireStore = (f, k) => JSON.parse(JSON.stringify(f.store[k] === undefined ? null : f.store[k]));
// 23 déc. (`repub30j`) : les créneaux du compte (v2), le plus proche d'abord.
const creneaux = (f) => { const v = lireStore(f, 'vrmAtelierProg'); return v && v.v === 2 ? Object.values(v.slots).filter((s) => s.uid === UID).sort((a, b) => a.at - b.at) : []; };
const sansDates = (a) => { const x = JSON.parse(JSON.stringify(a || {})); for (const k of ['prochain', 'lanceLe', 'programme', 'paires', 'finVers']) delete x[k]; return x; };
// Déroule l'atelier jusqu'au bout (l'espacement est sauté : `prochain` remis à 0 à chaque tour).
async function derouler(m) {
  for (let i = 0; i < 10; i++) {
    const a = m.f.store.vrmAtelierRepub; if (!a || a.etat !== 'cours') break;
    a.prochain = 0;
    const r = await m.f.ctx.atelierRepubTick(Date.now());
    // Le tour lancé par « Lancer » lui-même peut être encore en vol (5.433 : il passe par la file) : on l'attend, sans le compter.
    if (r && r.etat === 'en-vol') { i--; await new Promise((ok) => setTimeout(ok, 30)); }
  }
}
(async () => {
  {
    const t = monter();
    if (typeof t.f.ctx.atelierProgrammer !== 'function' || typeof t.f.ctx.atelierProgDepart !== 'function') { dit(false, 'atelierProgrammer / atelierProgDepart existent'); console.log(`\n❌ audit-repub-programmee : ${ok} vert(s), ${ko + 1} rouge(s)`); process.exit(1); }
  }
  const prog = (m, at, extra = {}) => m.f.ctx.atelierProgrammer(Object.assign({ ids: IDS.slice(), espacement: ESP, photo: PHOTO, lettre: true, at, confirme: true }, extra), vinted);

  console.log('\nP1. Rien sans SA confirmation, hors vinted.fr, ni à une heure impossible');
  {
    const m = monter(); const at = Date.now() + 3600e3;
    const r0 = await prog(m, at, { confirme: false });
    const r1 = await m.f.ctx.atelierProgrammer({ ids: IDS, espacement: ESP, at, confirme: true }, { tab: { id: 8, url: 'https://www.leboncoin.fr/' } });
    const r2 = await prog(m, Date.now() + 30e3);
    const r3 = await prog(m, Date.now() - 60e3);
    const r4 = await prog(m, Date.now() + 31 * 864e5);
    dit(![r0, r1, r2, r3, r4].some((r) => r && r.ok) && !m.reveils.length && !creneaux(m.f).length, 'sans confirmation, hors vinted.fr, dans 30 s, passée, dans 31 jours : rien n’est programmé, aucun réveil', JSON.stringify([r0, r1, r2, r3, r4].map((r) => r && r.code)));
    const r5 = await prog(m, Date.now() + 29 * 864e5);
    dit(r5 && r5.ok && creneaux(m.f).length === 1, 'dans 29 jours : programmé (23 déc., `repub30j` : jusqu’à 30 jours)', JSON.stringify(r5));
  }

  console.log('\nP2. Programmée : SA sélection figée, UN réveil à SON heure, plusieurs par compte sans chevauchement');
  const AT = Math.ceil((Date.now() + 2 * 3600e3) / 60000) * 60000;
  const m = monter();
  {
    const r = await prog(m, AT);
    const p = creneaux(m.f)[0];
    dit(r && r.ok && p && p.etat === 'attente' && p.at === AT && JSON.stringify(p.ids) === JSON.stringify(IDS) && p.espacement.mode === 'aleatoire' && p.espacement.min === 4 && p.espacement.max === 8 && !('lettre' in p), 'ses paires dans SON ordre, son espacement 4–8 min : figés — une « lettre » demandée n’est plus gardée (retirée le 1er déc.)', JSON.stringify(p));
    dit(m.reveils.length === 1 && m.reveils[0].n === 'vrm-atelier-prog:' + p.id && m.reveils[0].o.when === AT && m.reveils[0].o.periodInMinutes === undefined && m.reveils[0].o.delayInMinutes === undefined, 'UN réveil `when` = son heure, sans `periodInMinutes`', JSON.stringify(m.reveils));
    const r2 = await prog(m, AT + 10 * 60000);
    dit(r2 && !r2.ok && r2.code === 'chevauche' && m.reveils.length === 1, 'une seconde programmation PENDANT la première (3 articles, 4–8 min) : refusée, dite', JSON.stringify(r2));
    const r3 = await prog(m, AT + 3600e3);
    const l2 = creneaux(m.f);
    dit(r3 && r3.ok && l2.length === 2 && m.reveils.length === 2 && m.reveils[1].o.when === AT + 3600e3, 'une seconde programmation une heure plus tard : posée, avec SON réveil', JSON.stringify([r3 && r3.code, l2.length]));
    const ra = await m.f.ctx.atelierProgAnnuler({ id: l2[1].id }, vinted);
    dit(ra && ra.ok && creneaux(m.f).filter((s) => s.etat === 'attente').length === 1, 'annuler celle-là (par SON identifiant) laisse la première', JSON.stringify(ra));
  }

  console.log('\nP3. Avant l’heure : rien ne part');
  {
    const r = await m.f.ctx.atelierProgDepart(creneaux(m.f)[0].id, AT - 1000);
    dit(r && r.etat === 'attente' && !m.f.store.vrmAtelierRepub && !m.cmds.length, 'une seconde avant : aucune file, aucune commande', JSON.stringify(r));
    await m.f.ctx.atelierProgTick(AT - 1000);
    dit(!m.f.store.vrmAtelierRepub && !m.cmds.length, 'le filet de 30 s non plus');
  }

  console.log('\nP4. À l’heure : EXACTEMENT « Lancer »');
  const l = monter();
  {
    const rL = await l.f.ctx.atelierLancer({ ids: IDS.slice(), espacement: ESP, photo: PHOTO, lettre: true, confirme: true }, vinted);
    const aL = lireStore(l.f, 'vrmAtelierRepub');
    await derouler(l);
    const SID = creneaux(m.f)[0].id;
    const r = await m.f.ctx.atelierProgDepart(SID, AT + 5000);
    const aP = lireStore(m.f, 'vrmAtelierRepub');
    dit(rL && rL.ok && r && r.etat === 'partie' && aP && aP.etat === 'cours', 'la programmation part à l’heure', JSON.stringify(r));
    dit(JSON.stringify(sansDates(aP)) === JSON.stringify(sansDates(aL)), 'la file posée est celle de « Lancer » (paires, ordre, espacement, photo, lettre)', JSON.stringify([sansDates(aP), sansDates(aL)]));
    await derouler(m);
    const net = (c) => c.map((x) => { const y = Object.assign({}, x); delete y.lettre; if (typeof y.serie === 'string') y.serie = y.serie.replace(/:\d+$/, ':…'); return y; });   // (intégration 5.429) la série porte l'heure de SON lancement (5.423) : la date diffère, la forme est la même
    dit(m.cmds.length === 3 && m.cmds.every((c) => c.cmd === 'recreerVinted' && c.confirme === true && c.uid === UID) && JSON.stringify(m.cmds.map((c) => c.id)) === JSON.stringify(IDS), 'trois `recreerVinted`, une à la fois, dans SON ordre (coffre → brouillon → suppression → mise en ligne : le chemin de « Lancer »)', JSON.stringify(m.cmds.map((c) => [c.cmd, c.id])));
    dit(JSON.stringify(net(m.cmds)) === JSON.stringify(net(l.cmds)) && m.cmds.every((c) => !('lettre' in c)) && l.cmds.every((c) => !('lettre' in c)), 'les MÊMES commandes qu’un « Lancer » (aucune lettre, dans les deux : retirée le 1er déc.)', JSON.stringify(net(m.cmds).map((x, i) => { const y = net(l.cmds)[i] || {}; return Object.keys(Object.assign({}, x, y)).filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k])).map((k) => k + ':' + JSON.stringify(x[k]) + '≠' + JSON.stringify(y[k])); }).concat([m.cmds.length, l.cmds.length])));
    dit(m.retires.includes('vrm-atelier-prog:' + SID), 'le réveil est retiré au départ');
  }

  console.log('\nP5. Jamais répétée');
  {
    const n0 = m.cmds.length, rv0 = m.reveils.length;
    const SID = creneaux(m.f).find((s) => s.etat === 'partie').id;
    const r1 = await m.f.ctx.atelierProgDepart(SID, AT + 6000);
    const r2 = await m.f.ctx.atelierProgTick(AT + 864e5);
    const r3 = await m.f.ctx.atelierProgDepart(SID, AT + 864e5 + 1000);
    const a = lireStore(m.f, 'vrmAtelierRepub');
    dit(r1.etat === 'rien' && r3.etat === 'rien' && m.cmds.length === n0 && a.etat === 'finie' && m.reveils.length === rv0, 'le réveil qui resonne, le filet du lendemain : rien ne repart, aucun réveil reposé', JSON.stringify([r1, r2, r3, a.etat, m.cmds.length - n0, m.reveils.length - rv0]));
    const src = fs.readFileSync(SRC, 'utf8');
    const bloc = src.slice(src.indexOf('const ATELIER_PROG ='), src.indexOf('// 3. TRANCHER UNE OFFRE'));
    dit(bloc.length > 1000 && !/periodInMinutes|setInterval|delayInMinutes/.test(bloc), 'aucune période, aucun intervalle dans le code de la programmation');
  }

  console.log('\nP6. Navigateur fermé à l’heure dite ⇒ rien, dit ; « Relancer maintenant »');
  {
    const n = monter(); const at = Date.now() + 3 * 3600e3;
    await prog(n, at);
    const r = await n.f.ctx.atelierProgDepart(creneaux(n.f)[0].id, at + 30 * 60000);
    const p = creneaux(n.f)[0];
    dit(r.etat === 'pas-partie' && p.etat === 'pas-partie' && p.code === 'ferme' && !n.f.store.vrmAtelierRepub && !n.cmds.length, 'réveillé 30 min après (navigateur fermé) : rien ne part, « pas partie » (fermé)', JSON.stringify([r, p.code]));
    const r0 = await n.f.ctx.atelierProgRelancer({}, vinted);
    dit(r0 && !r0.ok && !n.f.store.vrmAtelierRepub, '« Relancer » sans SON toucher confirmé : rien');
    const rr = await n.f.ctx.atelierProgRelancer({ confirme: true }, vinted);
    const a = lireStore(n.f, 'vrmAtelierRepub');
    const p2 = creneaux(n.f)[0];
    dit(rr && rr.ok && a && a.etat === 'cours' && JSON.stringify(a.ids) === JSON.stringify(IDS) && p2 && p2.etat === 'partie', '« Réessayer » : la MÊME sélection part, le créneau est « parti » (au journal)', JSON.stringify([rr && rr.code, a && a.ids, p2 && p2.etat]));
  }

  console.log('\nP7. Sans onglet, autre compte, atelier en cours ⇒ rien, dit');
  {
    const n = monter(); const at = Date.now() + 3600e3;
    await prog(n, at);
    n.f.ctx.chrome.tabs.query = async () => [];
    const ra = await n.f.ctx.atelierProgDepart(creneaux(n.f)[0].id, at + 1000), rc = { ...creneaux(n.f)[0] };   // 2 janv. (<coupures-regle>) : dans les 10 min, il attend et le dit
    await n.f.ctx.atelierProgTick(at + 11 * 60000); const r = creneaux(n.f)[0];
    dit(ra.etat === 'attend' && rc.etat === 'attente' && rc.attend.code === 'onglet' && r.etat === 'pas-partie' && r.code === 'onglet' && !n.f.store.vrmAtelierRepub, 'aucun onglet vinted.fr : rien ne part (« onglet »)', JSON.stringify(r));
    const n2 = monter(); await prog(n2, at);
    n2.f.ctx.activeAccountId = async () => '999';
    const r2a = await n2.f.ctx.atelierProgDepart(creneaux(n2.f)[0].id, at + 1000), r2c = { ...creneaux(n2.f)[0] };   // 2 janv. (<coupures-regle>) : dans les 10 min, il attend et le dit
    await n2.f.ctx.atelierProgTick(at + 11 * 60000); const r2 = creneaux(n2.f)[0];
    dit(r2a.etat === 'attend' && r2c.etat === 'attente' && r2c.attend.code === 'compte' && r2.etat === 'pas-partie' && r2.code === 'compte' && !n2.f.store.vrmAtelierRepub, 'l’onglet sur un AUTRE compte : rien ne part (« compte »)', JSON.stringify(r2));
    const n3 = monter(); await prog(n3, at);
    n3.f.store.vrmAtelierRepub = { v: 1, uid: UID, ids: ['5000000009'], i: 0, etat: 'cours', espacement: { mode: 'fixe', min: 3, max: 3 }, paires: {} };
    const r3a = await n3.f.ctx.atelierProgDepart(creneaux(n3.f)[0].id, at + 1000), r3c = { ...creneaux(n3.f)[0] };   // 2 janv. (<coupures-regle>) : dans les 10 min, il attend et le dit
    await n3.f.ctx.atelierProgTick(at + 11 * 60000); const r3 = creneaux(n3.f)[0];
    dit(r3a.etat === 'attend' && r3c.etat === 'attente' && r3c.attend.code === 'en-cours' && r3.etat === 'pas-partie' && r3.code === 'en-cours' && JSON.stringify(n3.f.store.vrmAtelierRepub.ids) === '["5000000009"]', 'un atelier déjà en cours : rien ne part, il n’est pas remplacé', JSON.stringify(r3));
  }

  console.log('\nP8. Annulée ⇒ rien à l’heure');
  {
    const n = monter(); const at = Date.now() + 3600e3;
    await prog(n, at);
    const sid = creneaux(n.f)[0].id;
    const ra = await n.f.ctx.atelierProgAnnuler({}, vinted);
    const r = await n.f.ctx.atelierProgDepart(sid, at + 1000);
    dit(ra && ra.ok && ra.annulee === true && n.retires.includes('vrm-atelier-prog:' + sid) && r.etat === 'rien' && !n.f.store.vrmAtelierRepub && !n.cmds.length, 'annulée : réveil retiré, rien ne part à l’heure', JSON.stringify([ra, r]));
    const r2 = await prog(n, at + 600e3);
    dit(r2 && r2.ok, 'une nouvelle programmation est ensuite possible');
  }

  console.log('\nP9. Un réveil perdu : le filet de 30 s part à l’heure, une fois');
  {
    const n = monter(); const at = Date.now() + 3600e3;
    await prog(n, at);
    const r = await n.f.ctx.atelierProgTick(at + 20e3);
    const r2 = await n.f.ctx.atelierProgTick(at + 50e3);
    const a = lireStore(n.f, 'vrmAtelierRepub');
    dit(r.faits.length === 1 && r.faits[0].etat === 'partie' && r2.faits.length === 0 && a && a.etat === 'cours', 'le filet : parti une fois, pas deux', JSON.stringify([r, r2]));
  }

  console.log(`\n${ko ? '❌' : '✅'} audit-repub-programmee : ${ok} vert(s), ${ko} rouge(s)`);
  if (mut) try { fs.unlinkSync(SRC); } catch (_) {}
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });
