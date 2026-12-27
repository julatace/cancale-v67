// ════════════════════════════════════════════════════════════════════════════
//  LES GESTES DU 23 DÉC. (ext. 5.778.0, Julien : « Les 8 ») — `repub30j`, `pausetout`, `annulergeste`
//
//  On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs : base, Vinted, `chrome.storage.local` inventés).
//   R. Programmer sur 30 jours : plusieurs créneaux, le plafond du jour du compte (SA cadence), « Décaler » (SA
//      confirmation, jamais par-dessus un autre), un créneau « pas parti » pendant la pause (dit, « Réessayer »
//      refusé tant que tout est en pause), la forme d'avant (v1, un programme par compte) relue et partie à l'heure.
//   P. « Tout mettre en pause » : UN toucher ⇒ plus rien n'entre dans la file (noté « sauté »), les moteurs attendent,
//      la pause survit au worker tué (tout est dans chrome.storage.local) ; la reprise de la file seule et un « Envoyer »
//      des favoris NE la lèvent PAS ; « Reprendre » remet la file comme AVANT (SA pause d'avant reste) et liste ce qui
//      a été sauté ; rien n'est relancé ; une commande de l'app attend (« pause-tout ») ; le geste à distance est validé.
//   A. « Annuler » 10 min : l'inverse part par le MÊME chemin (remise au prix d'origine, masquer ↔ afficher,
//      modification aux champs d'avant), marqué « annulation » (jamais lui-même annulable) ; l'annonce relue a changé
//      (autre prix, vendue, visibilité) ⇒ on n'y touche pas, dit ; après 10 min ⇒ rien ; une fois seulement ;
//      pas relue ⇒ rien ne part et le geste reste offert ; aucune suppression, aucun message, aucune offre noté.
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
  jour: ["if (proches + s.ids.length > plafond) return", "if (false) return"],
  decaleChev: ["    { const rf = await creneauRefus(st, n, s.id); if (rf) return rf; }\n", ''],
  decaleConf: ["if (msg.confirme !== true) return { ok: false, code: 'confirmation', raison: 'Rien n’a changé sans ta confirmation.' };", ''],
  progPause: ["    if (await pauseToutActive()) return atelierProgPasPartie(st, p, 'pause', maintenant);\n", ''],
  legacy: ["  if (v.v === 1 && v.progs && typeof v.progs === 'object') {", "  if (false) {"],
  fileTout: ["const d = await modifierFile((f) => { if (f.pause) { if (f.tout) { poserSautee(f, e0); return 'pause-tout'; } return 'pause'; }", "const d = await modifierFile((f) => { if (f.pause) { return 'pause'; }"],
  avant: ["    if (tout.avant === 'oui') { f.pause = 'oui'; } else { f.pause = ''; f.pauseAt = 0; }", "    f.pause = ''; f.pauseAt = 0;"],
  repriseFile: ["if (quoi === 'reprendre') { if (f.tout) return 'tout';", "if (quoi === 'reprendre') {"],
  leverFav: ["const r = await modifierFile((f) => { if (f.tout) return 'tout'; if (f.pause) {", "const r = await modifierFile((f) => { if (f.pause) {"],
  distAttend: ["  if (await pauseToutActive()) return { attend: 'pause-tout' };", ''],
  annDix: ["if (Date.now() - Number(rec.at) >= ANNULER_MS) return", "if (false) return"],
  annChange: ["  if (rec.sorte === 'prix') return Math.round(lue.prix * 100) === Number(rec.apres.prixC) ? null : 'changee';", "  if (rec.sorte === 'prix') return null;"],
  annVendue: ["  if (it.is_closed === true || it.is_draft === true", "  if (false && it.is_closed === true || it.is_draft === true"],
  annRemise: ["remise: true, prixOrigine: rec.avant.prixC / 100,", "prixOrigine: rec.avant.prixC / 100,"],
  annMarque: ["noterAnnulable({ sorte: 'prix', uid, item: id, num: msg.num, dom: acc.domain, avant: { prixC: avant }, apres: { prixC: voulu } }), 'annulable');   // 23 déc. (`annulergeste`)\n        return", "noterAnnulable({ sorte: 'prix', uid, item: id, num: msg.num, dom: acc.domain, avant: { prixC: avant }, apres: { prixC: voulu } }), 'annulable');\n        return"],
};
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let rouge = false;
    try { execFileSync(process.execPath, [__filename, `--mutation=${m}`], { stdio: 'pipe', timeout: 240000 }); } catch (e) { rouge = e.status === 1; }
    console.log(`${rouge ? '✅' : '❌'} mutation ${m} ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`);
    if (!rouge) rates++;
  }
  process.exit(rates ? 1 : 0);
}
let SRC = SRC0;
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut) {
  const [a, b] = MUTATIONS[mut]; const s = fs.readFileSync(SRC0, 'utf8');
  if (!s.includes(a)) { console.log('mutation introuvable : ' + mut); process.exit(2); }
  // `annMarque` : la mutation retire le garde `annulation` de l'enregistrement (l'annulation deviendrait annulable).
  const s2 = mut === 'annMarque' ? s.split("if (msg.annulation !== true) sansRejet(noterAnnulable({ sorte: 'prix'").join("sansRejet(noterAnnulable({ sorte: 'prix'") : s.split(a).join(b);
  SRC = path.join(os.tmpdir(), `bg-ext-gestes-${mut}-${process.pid}.js`); fs.writeFileSync(SRC, s2);
}
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 600) : ''}`); } };
const UID = '111';
const IDS = ['5000000001', '5000000002', '5000000003'];
const vinted = { tab: { id: 7, url: 'https://www.vinted.fr/member/111' } };
const ESP = { mode: 'fixe', min: 4, max: 4 };
const lireStore = (f, k) => JSON.parse(JSON.stringify(f.store[k] === undefined ? null : f.store[k]));
const creneaux = (f) => { const v = lireStore(f, 'vrmAtelierProg'); return v && v.v === 2 ? Object.values(v.slots).filter((s) => s.uid === UID).sort((a, b) => a.at - b.at) : []; };
function monter(store = {}) {
  const f = faireFond({ src: SRC, connecte: UID, lignes: {}, store });
  const reveils = [], retires = [];
  f.ctx.chrome.alarms = { create: (n, o) => { reveils.push({ n, o: JSON.parse(JSON.stringify(o || {})) }); }, clear: async (n) => { retires.push(n); return true; }, onAlarm: { addListener() {} } };
  const cmds = [];
  f.ctx.executerCommande = async (m) => { cmds.push(JSON.parse(JSON.stringify(m))); return { accepte: true, etape: 'fait', nouvelId: 'n' + m.id }; };
  f.ctx.lireMain = async () => ({ vinted_annonce_numeros: {}, vinted_buyprice_by_num: {} });
  return { f, reveils, retires, cmds };
}
const fonctions = ['atelierProgrammer', 'atelierProgDecaler', 'poserPauseTout', 'pauseToutVue', 'noterAnnulable', 'annulerGeste', 'gestesAnnulables', 'pauseToutActive'];
(async () => {
  {
    const t = monter();
    const manque = fonctions.filter((n) => typeof t.f.ctx[n] !== 'function');
    if (manque.length) { dit(false, 'les fonctions existent', manque.join(', ')); console.log(`\n❌ audit-ext-gestes : ${ok} vert(s), ${ko} rouge(s)`); process.exit(1); }
  }
  const prog = (m, at, ids = IDS, extra = {}) => m.f.ctx.atelierProgrammer(Object.assign({ ids: ids.slice(), espacement: ESP, at, confirme: true }, extra), vinted);
  const H = 3600e3;

  console.log('\nR. Programmer sur 30 jours');
  {
    const m = monter();
    const at1 = Math.ceil((Date.now() + 2 * H) / 60000) * 60000;
    const r1 = await prog(m, at1), r2 = await prog(m, at1 + 3 * H), r3 = await prog(m, at1 + 20 * 864e5);
    dit(r1.ok && r2.ok && r3.ok && creneaux(m.f).length === 3 && m.reveils.length === 3 && new Set(m.reveils.map((r) => r.n)).size === 3, 'trois créneaux sur le même compte (dans 2 h, 5 h, 20 jours) : trois réveils distincts', JSON.stringify([r1.code, r2.code, r3.code]));
    // Le plafond du jour du compte (SA cadence) : 4 ⇒ 3 + 3 à moins de 24 h est refusé, dit.
    m.f.ctx.plafondRepubJour = async () => 4;
    const r4 = await prog(m, at1 + 10 * H);
    dit(r4 && !r4.ok && r4.code === 'jour' && r4.plafond === 4 && creneaux(m.f).length === 3, 'au-delà de SON plafond du jour (4) à moins de 24 h : refusé, dit', JSON.stringify(r4));
    const r5 = await prog(m, at1 + 10 * 864e5, IDS.slice(0, 2));
    dit(r5 && r5.ok, 'le même nombre dix jours plus tard : posé', JSON.stringify(r5 && r5.code));
    m.f.ctx.plafondRepubJour = async () => 50;
    // Décaler : sans confirmation rien ; par-dessus un autre refusé ; ailleurs posé, réveil à la nouvelle heure, au journal.
    const c0 = creneaux(m.f)[0];
    const d0 = await m.f.ctx.atelierProgDecaler({ id: c0.id, at: at1 + 6 * H }, vinted);
    const d1 = await m.f.ctx.atelierProgDecaler({ id: c0.id, at: at1 + 3 * H + 5 * 60000, confirme: true }, vinted);
    const nRev = m.reveils.length;
    const d2 = await m.f.ctx.atelierProgDecaler({ id: c0.id, at: at1 + 6 * H, confirme: true }, vinted);
    const c0b = creneaux(m.f).find((s) => s.id === c0.id);
    const jr = lireStore(m.f, 'vrmAtelierProg').journal;
    dit(d0 && !d0.ok && d0.code === 'confirmation' && d1 && !d1.ok && d1.code === 'chevauche' && c0b.at === at1 + 6 * H && d2.ok, 'Décaler : sans SA confirmation rien, par-dessus un autre créneau refusé, ailleurs posé', JSON.stringify([d0 && d0.code, d1 && d1.code, d2 && d2.code]));
    dit(m.reveils.length === nRev + 1 && m.reveils[m.reveils.length - 1].n === 'vrm-atelier-prog:' + c0.id && m.reveils[m.reveils.length - 1].o.when === at1 + 6 * H && jr.some((x) => x.quoi === 'decale' && x.slot === c0.id), 'le réveil suit la nouvelle heure ; « décalé » au journal', JSON.stringify(jr.map((x) => x.quoi)));
    const d3 = await m.f.ctx.atelierProgDecaler({ id: c0.id, at: Date.now() + 31 * 864e5, confirme: true }, vinted);
    dit(d3 && !d3.ok && d3.code === 'heure', 'Décaler au-delà de 30 jours : refusé', JSON.stringify(d3));
  }
  {
    // Un créneau dû PENDANT la pause : « pas parti » (pause), noté parmi ce qui a été sauté ; « Réessayer » refusé.
    const m = monter();
    const at = Date.now() + 3 * 60000 + 5000;
    await prog(m, at);
    await m.f.ctx.poserPauseTout(true, 'panneau');
    const sid = creneaux(m.f)[0].id;
    const r = await m.f.ctx.atelierProgDepart(sid, at + 1000);
    await new Promise((o) => setTimeout(o, 30));
    const v = await m.f.ctx.pauseToutVue();
    dit(r && r.etat === 'pas-partie' && r.code === 'pause' && !m.f.store.vrmAtelierRepub && !m.cmds.length, 'un créneau dû pendant la pause : rien ne part, « pas parti (pause) »', JSON.stringify(r));
    dit(v && v.on && v.sautees.some((x) => x.quoi === 'programme' && x.n === 3), 'il est listé dans ce que VRM a sauté', JSON.stringify(v && v.sautees));
    const rr = await m.f.ctx.atelierProgRelancer({ id: sid, confirme: true }, vinted);
    dit(rr && !rr.ok && rr.code === 'pause' && !m.f.store.vrmAtelierRepub, '« Réessayer » pendant la pause : refusé, dit', JSON.stringify(rr));
    await m.f.ctx.poserPauseTout(false, 'panneau');
    dit(!m.f.store.vrmAtelierRepub && !m.cmds.length && creneaux(m.f)[0].etat === 'pas-partie', '« Reprendre » ne relance PAS le créneau sauté (il attend SON « Réessayer »)');
  }
  {
    // La forme d'avant (v1, un programme par compte, réveil nommé par le compte) : relue, part à l'heure, une fois.
    const at = Date.now() - 60e3;
    const v1 = { v: 1, progs: { [UID]: { v: 1, uid: UID, ids: IDS.slice(), espacement: ESP, photo: {}, at, etat: 'attente', creeLe: at - H } } };
    const m = monter({ vrmAtelierProg: v1 });
    const r = await m.f.ctx.atelierProgDepart(UID, Date.now());
    const r2 = await m.f.ctx.atelierProgDepart(UID, Date.now() + 1000);
    dit(r && r.etat === 'partie' && m.f.store.vrmAtelierRepub && m.f.store.vrmAtelierRepub.etat === 'cours' && JSON.stringify(m.f.store.vrmAtelierRepub.ids) === JSON.stringify(IDS) && r2.etat === 'rien', 'un programme d’avant le 23 déc. (v1) part à son heure avec SES articles, une seule fois', JSON.stringify([r, r2]));
  }

  console.log('\nP. « Tout mettre en pause »');
  {
    const m = monter();
    const p = await m.f.ctx.poserPauseTout(true, 'panneau');
    dit(p && p.ok && p.etat === 'pause' && (await m.f.ctx.pauseToutActive()), 'UN toucher : tout est en pause', JSON.stringify(p));
    // Une écriture qui veut entrer dans la file : refusée, notée « sautée », fn jamais appelée.
    let appele = 0;
    const r = await m.f.ctx.dansFile({ sorte: 'baisse', site: 'vinted', uid: UID, num: '12', itemId: '5000000009' }, async () => { appele++; return { accepte: true }; });
    const r2 = await m.f.ctx.auPassageFile({ sorte: 'masquer', site: 'vinted', uid: UID, itemId: '5000000008' }, async () => { appele++; return { accepte: true }; });
    const v = await m.f.ctx.pauseToutVue();
    dit(!appele && r && r.accepte === false && r.code === 'file-pause' && r2 && r2.code === 'file-pause', 'une baisse, un masquage : rien ne part (la file les refuse)', JSON.stringify([r, r2]));
    dit(v.sautees.length === 2 && v.sautees.some((x) => x.sorte === 'baisse' && x.itemId === '5000000009') && v.sautees.some((x) => x.sorte === 'masquer'), 'les deux sont listés dans ce qui a été sauté', JSON.stringify(v.sautees));
    // Un moteur (porte de discrétion) attend.
    const pd = await m.f.ctx.porteDiscretion(UID, 'favoris', {}).catch((e) => ({ err: String(e) }));
    dit(pd && pd.code === 'discretion' && pd.quoi === 'file-pause', 'un moteur automatique attend (porte « file-pause »)', JSON.stringify(pd));
    // Le worker tué : un fond neuf sur le MÊME stockage est toujours en pause.
    const m2 = monter(m.f.store);
    dit(await m2.f.ctx.pauseToutActive(), 'le worker tué puis relancé : toujours en pause (rien en mémoire de module)');
    // La reprise de la file seule et un « Envoyer » des favoris ne lèvent pas la pause.
    const fg = await m.f.ctx.fileGeste({ quoi: 'reprendre' }, null);
    const lv = await m.f.ctx.leverPauseFile();
    dit(fg && !fg.ok && fg.code === 'tout' && lv && !lv.ok && (await m.f.ctx.pauseToutActive()) && lireStore(m.f, 'vrmFile').pause === 'oui', '« Reprendre » de la file, « Envoyer » des favoris : la pause reste', JSON.stringify([fg, lv]));
    // Une commande de l'app (à distance) attend, sans être prise.
    const dp = await m.f.ctx.distPeutPartir({ site: 'vinted', geste: 'baisser', compte: UID, args: {} }, [{ site: 'vinted', id: UID }]);
    dit(dp && dp.attend === 'pause-tout', 'une commande de l’app attend (« pause-tout »), rien n’est pris', JSON.stringify(dp));
    const dq = await m.f.ctx.distPeutPartir({ site: 'vinted', geste: 'pauseTout', compte: UID, args: { on: false } }, [{ site: 'vinted', id: UID }]);
    dit(dq && !dq.attend, '« Reprendre » depuis l’app passe, lui', JSON.stringify(dq));
    // Reprendre : la file repart (elle n'était pas en pause avant), la liste reste à lire jusqu'à « OK ».
    const rp = await m.f.ctx.poserPauseTout(false, 'app');
    const f = lireStore(m.f, 'vrmFile');
    const v2 = await m.f.ctx.pauseToutVue();
    dit(rp.ok && rp.etat === 'repris' && !f.pause && !f.tout && v2.reprise && v2.reprise.sautees.some((x) => x.sorte === 'baisse') && v2.reprise.sautees.some((x) => x.sorte === 'masquer') && v2.reprise.sautees.some((x) => x.quoi === 'moteur'), '« Reprendre » : la file comme avant, la liste de ce qui a été sauté', JSON.stringify([f.pause, v2]));
    dit(!m.cmds.length && !(f.entrees || []).length, 'rien n’est relancé tout seul');
    await m.f.ctx.pauseToutVu();
    const v3 = await m.f.ctx.pauseToutVue();
    dit(v3 && v3.on === false && !v3.reprise, '« OK » efface la liste');
  }
  {
    // SA « Pause » de la file posée AVANT reste après « Reprendre ».
    const m = monter();
    await m.f.ctx.fileGeste({ quoi: 'pause' }, null);
    await m.f.ctx.poserPauseTout(true, 'panneau');
    await m.f.ctx.poserPauseTout(false, 'panneau');
    const f = lireStore(m.f, 'vrmFile');
    dit(f.pause === 'oui' && !f.tout && (await m.f.ctx.pauseToutVue()).reprise.filePause === true, 'SA pause de la file d’avant reste posée après « Reprendre » (et c’est dit)', JSON.stringify(f.pause));
  }
  {
    // Le geste à distance : `on` booléen seulement.
    const t = monter();
    const dem = Date.now();
    const d = (args0) => { const x = { v: 1, geste: 'pauseTout', site: 'vinted', compte: UID, args: args0, pour: '00000000-0000-4000-8000-0000000000aa', demandeLe: dem, expire: dem + 3600e3, etat: 'attente', reports: 0, par: 'app' }; x.empreinte = t.f.ctx.adistEmpreinte(x); return t.f.ctx.adistCommande(x); };
    const a = d({ on: true }), b = d({ on: 'oui' }), c = d({});
    dit(a && !a.refus && a.args.on === true && b.refus === 'arguments' && c.refus === 'arguments', 'le geste « pauseTout » de l’app : `on` vrai ou faux, rien d’autre', JSON.stringify([a, b, c]));
  }

  console.log('\nA. « Annuler » 10 min');
  const ITEM = '5000000042';
  function monterAnnul(item) {
    const m = monter();
    const c = { item: Object.assign({ id: Number(ITEM), price: { amount: '72.0', currency_code: 'EUR' }, title: 'Article', is_hidden: false, is_closed: false, is_draft: false }, item || {}) };
    m.lu = 0;
    m.f.ctx.vintedPage = async (acc, meth, chemin) => { if (meth === 'GET' && chemin === `/api/v2/item_upload/items/${ITEM}`) { m.lu++; return m.pasSu ? { ok: false, status: 0 } : { ok: true, status: 200, json: JSON.parse(JSON.stringify(c)) }; } return { ok: false, status: 404 }; };
    m.f.ctx.gardeStricte = async () => null;
    m.f.ctx.getStoredAccounts = async () => [{ vinted_user_id: UID, domain: 'www.vinted.fr' }];
    m.f.ctx.compteConnecte = async () => UID;
    m.masq = [];
    m.f.ctx.masquerCoeur = async (dom, ids, voulu, opts) => { m.masq.push({ dom, ids, voulu, opts }); return { faits: [{ id: ids[0], ok: true, relu: true }] }; };
    m.c = c;
    return m;
  }
  const liste = async (m) => (await m.f.ctx.gestesAnnulables(UID)) || [];
  {
    const m = monterAnnul();
    await m.f.ctx.noterAnnulable({ sorte: 'prix', uid: UID, item: ITEM, num: '7', avant: { prixC: 8000 }, apres: { prixC: 7200 } });
    const l = await liste(m);
    dit(l.length === 1 && l[0].etat === 'offert' && l[0].jusqua - l[0].at === 600000, 'une baisse prouvée : « Annuler » offert 10 min', JSON.stringify(l));
    const r = await m.f.ctx.annulerGeste({ id: l[0].id });
    const cmd = m.cmds[0] || {};
    dit(r.ok && m.cmds.length === 1 && cmd.cmd === 'baisserPrixVinted' && cmd.remise === true && cmd.prix === 80 && cmd.prixOrigine === 80 && cmd.prixAvant === 72 && cmd.annulation === true && cmd.confirme === true && cmd.id === ITEM && cmd.uid === UID, 'l’inverse part par le MÊME chemin : remise au prix d’origine (80 €), marquée « annulation »', JSON.stringify([r, cmd]));
    const r2 = await m.f.ctx.annulerGeste({ id: l[0].id });
    dit(!r2.ok && m.cmds.length === 1, 'une seule fois : un second « Annuler » ne renvoie rien', JSON.stringify(r2));
    dit((await liste(m))[0].etat === 'annule', '« Annulé » se lit dans la liste');
  }
  {
    const m = monterAnnul({ price: { amount: '65.0', currency_code: 'EUR' } });
    await m.f.ctx.noterAnnulable({ sorte: 'prix', uid: UID, item: ITEM, avant: { prixC: 8000 }, apres: { prixC: 7200 } });
    const r = await m.f.ctx.annulerGeste({ id: (await liste(m))[0].id });
    dit(!r.ok && r.code === 'changee' && !m.cmds.length && /a changé/.test(r.raison), 'le prix a changé ailleurs depuis (65 €) : on n’y touche pas, et c’est dit', JSON.stringify(r));
  }
  {
    const m = monterAnnul({ is_closed: true });
    await m.f.ctx.noterAnnulable({ sorte: 'prix', uid: UID, item: ITEM, avant: { prixC: 8000 }, apres: { prixC: 7200 } });
    const r = await m.f.ctx.annulerGeste({ id: (await liste(m))[0].id });
    dit(!r.ok && r.code === 'vendue' && !m.cmds.length, 'vendue (fermée) depuis : on n’y touche pas, dit', JSON.stringify(r));
  }
  {
    const m = monterAnnul();
    await m.f.ctx.noterAnnulable({ sorte: 'prix', uid: UID, item: ITEM, avant: { prixC: 8000 }, apres: { prixC: 7200 } });
    m.pasSu = true;
    const id = (await liste(m))[0].id;
    const r = await m.f.ctx.annulerGeste({ id });
    dit(!r.ok && !m.cmds.length && (await liste(m))[0].etat === 'offert', 'l’annonce pas relue : rien ne part, le geste reste offert', JSON.stringify(r));
    m.f.store.vrmAnnulables[0].at = Date.now() - 11 * 60000;
    m.pasSu = false; m.lu = 0;
    const r2 = await m.f.ctx.annulerGeste({ id });
    dit(!r2.ok && r2.code === 'expire' && !m.cmds.length && !m.lu, 'après 10 minutes : rien, pas même une lecture', JSON.stringify(r2));
  }
  {
    const m = monterAnnul({ is_hidden: true });
    await m.f.ctx.noterAnnulable({ sorte: 'masquer', uid: UID, item: ITEM, avant: { cachee: false }, apres: { cachee: true } });
    const r = await m.f.ctx.annulerGeste({ id: (await liste(m))[0].id });
    dit(r.ok && m.masq.length === 1 && m.masq[0].voulu === false && m.masq[0].opts && m.masq[0].opts.annulation === true, 'un masquage : « Annuler » ré-affiche, par le même chemin (marqué « annulation »)', JSON.stringify([r, m.masq]));
    const m2 = monterAnnul({ is_hidden: false });
    await m2.f.ctx.noterAnnulable({ sorte: 'masquer', uid: UID, item: ITEM, avant: { cachee: false }, apres: { cachee: true } });
    const r2 = await m2.f.ctx.annulerGeste({ id: (await liste(m2))[0].id });
    dit(!r2.ok && r2.code === 'changee' && !m2.masq.length, 'ré-affichée ailleurs depuis : on n’y touche pas', JSON.stringify(r2));
  }
  {
    const m = monterAnnul({ title: 'Nouveau titre', price: { amount: '70.0', currency_code: 'EUR' } });
    await m.f.ctx.noterAnnulable({ sorte: 'modif', uid: UID, item: ITEM, avant: { titre: 'Ancien titre', prix: 75 }, apres: { titre: 'Nouveau titre', prix: 70 } });
    const r = await m.f.ctx.annulerGeste({ id: (await liste(m))[0].id });
    const c = m.cmds[0] || {};
    dit(r.ok && c.cmd === 'modifierAnnonceVinted' && c.titre === 'Ancien titre' && c.prix === 75 && c.prixAvant === 70 && c.annulation === true && c.description === undefined, 'une modification : les champs d’AVANT (titre, prix) et eux seuls, par le même chemin', JSON.stringify(c));
  }
  {
    const m = monterAnnul();
    const n = await Promise.all(['supprimer', 'message', 'offre', 'publier'].map((s) => m.f.ctx.noterAnnulable({ sorte: s, uid: UID, item: ITEM, avant: {}, apres: {} })));
    dit(n.every((x) => x === false) && !(await liste(m)).length, 'une suppression, un message, une offre, une mise en ligne : jamais annulables (rien n’est noté)', JSON.stringify(n));
    const src = fs.readFileSync(SRC, 'utf8');
    const appels = src.split('noterAnnulable({').length - 1;
    const gardes = src.split('noterAnnulable({').slice(0, -1).filter((avant) => /annulation(?: !== true| === true\))[^;\n]{0,700}sansRejet\($/.test(avant.slice(-900))).length;
    dit(appels === 4 && gardes === 4, 'quatre points d’enregistrement (deux baisses, une modification, un masquage), chacun gardé contre l’annulation elle-même', JSON.stringify([appels, gardes]));
  }

  console.log(`\n${ko ? '❌' : '✅'} audit-ext-gestes : ${ok} vert(s), ${ko} rouge(s)`);
  if (mut) try { fs.unlinkSync(SRC); } catch (_) {}
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); if (mut) try { fs.unlinkSync(SRC); } catch (_) {} process.exit(1); });
