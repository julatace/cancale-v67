#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LES DATES DE VERSEMENT ONT LEUR BUDGET DE LECTURE À PART (v18, 28 déc. 2026)
//
//  Julien, à qui l'on proposait « 40 lectures par heure réservées aux dates, en plus des autres, seulement onglet
//  Vinted ouvert, protections gardées » : « je te laisse gérer ça ». Le rattrapage (`capterDatesVersement`) lit sur
//  SON compte (classe 'dates', 'dat{uid}', 40/h), comme l'essentiel (5.806, `lecturesAPart`) : il ne prend rien au
//  commun (20/h) et le commun plein ne l'arrête plus.
//
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`) et on COMPTE ce qui part chez Vinted :
//   B1. le commun ÉPUISÉ (20/20) : les dates lisent encore, jusqu'à 40 dans l'heure, pas une de plus (3 passages) ;
//       le commun reste à 20 ; une requête à la fois ; pauses au hasard entre deux lectures ;
//   B2. un 403 : arrêt net, pause posée (`vrmPauseVinted`), plus rien ne part ensuite, l'arrêt est publié ;
//   B3. aucun onglet vinted.fr ouvert : rien n'est lu (visite ni fond), l'arrêt « sans-onglet » est publié ;
//   B4. une vente déjà datée (détail 450, ou date de la conversation) n'est JAMAIS relue, même quand la liste
//       contredit son détail (« une date lue gagne ») ;
//   B5. tout est daté : il s'arrête seul (« fini »), et le passage de fond ne lit plus rien ;
//   B6. prudence (refus de Vinted < 24 h) : aucune lecture de fond (la garde commune, plus stricte qu'une moitié) ;
//   B7. l'état publié dit « N sur M datées » et SON compte de l'heure (lues / 40), aucun n° ni texte.
//  §6.1 : rouge sur l'arbre d'avant (`--src <copie>`) et par MUTATION (`--mutations`). Données INVENTÉES.
//  Usage : node scripts/audit-dates-budget-a-part.cjs [--src f] [--mutations]
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const UID = '111';
const FINALISEE = "Commande finalisée - l'acheteur a validé la commande";
const ventes = (n, base = 8100) => Array.from({ length: n }, (_, i) => ({ transaction_id: base + i, title: 'Article ' + i, status: FINALISEE, date: '2026-03-01T10:00:00+01:00' }));
const lignesDe = (v, plus = {}) => Object.assign({ [`harvest_${UID}_orders_sold`]: { capturedAt: new Date().toISOString(), payload: { my_orders: v } } }, plus);
const vintedAvec = (stat) => (r) => {
  const m = /\/api\/v2\/transactions\/(\d+)$/.exec(r.chemin);
  if (!m) return { status: 404, body: {} };
  const s = stat ? stat(m[1]) : 200;
  if (s !== 200) return { status: s, body: {} };
  return { status: 200, body: { transaction: { id: Number(m[1]), status: 450, status_title: 'Commande finalisée', status_updated_at: '2026-03-05T10:00:00Z' } } };
};
const txLus = (j) => j.vinted.map((x) => (/\/transactions\/(\d+)$/.exec(x.chemin) || [])[1]).filter(Boolean);
const commun = (store) => ((store.vrmLectures || {})[UID] || []).length;
const dat = (store) => ((store.vrmLectures || {})['dat' + UID] || []).length;
const autresRien = () => { const at = Date.now(); return { vrmLecturesDues: { [UID]: { preuve: { reste: 0, at }, retrait: { reste: 0, at }, releve: { reste: 0, at }, suivi: { reste: 0, at } } } }; };
const communPlein = () => Object.assign(autresRien(), { vrmLectures: { [UID]: Array.from({ length: 20 }, () => Date.now()) } });

async function controles(SRC, dit) {
  const essaie = async (quoi, fn) => { try { await fn(); } catch (e) { dit(false, quoi + ' — a levé : ' + (e && e.message)); } };
  const fond = (o = {}) => { const f = faireFond(Object.assign({ src: SRC, lignes: lignesDe(ventes(60)), vinted: vintedAvec() }, o)); f.ctx.__vrmPausesVues = []; return f; };

  await essaie('B1', async () => {
    const f = fond({ store: communPlein() });
    for (let i = 0; i < 3; i++) { Object.assign(f.store, autresRien()); await f.ctx.capterDatesVersement(UID); }
    const n = txLus(f.j).length;
    dit(n === 40, 'B1 le commun épuisé (20/20) : les dates lisent encore, 40 dans l’heure, pas une de plus', `${n} lue(s)`);
    dit(dat(f.store) === 40 && commun(f.store) === 20, 'B1 comptées sur SON compte (dat = 40), le commun ne bouge pas (20)', `dat ${dat(f.store)}, commun ${commun(f.store)}`);
    dit(f.j.maxEnVol === 1 && f.j.vinted.every((x) => x.methode === 'GET'), 'B1 une requête à la fois, des GET seulement', `vol ${f.j.maxEnVol}`);
    const p = (f.ctx.__vrmPausesVues || []).filter((x) => x[0] === 'versement').map((x) => x[1]);
    dit(p.length >= 30 && p.every((ms) => ms >= 2000 && ms <= 5000) && new Set(p).size > p.length / 2, 'B1 une pause AU HASARD (2 à 5 s) entre deux lectures', JSON.stringify(p.slice(0, 6)));
    const e = f.lignes[`ext_dates_${UID}`] || {};
    dit(e.arret === 'plafond-heure' || e.arret === 'trop-de-lectures', 'B1 l’arrêt au plafond est publié', JSON.stringify(e.arret));
  });

  await essaie('B2', async () => {
    let k = 0;
    const f = fond({ store: communPlein(), vinted: vintedAvec(() => (++k === 2 ? 403 : 200)) });
    await f.ctx.capterDatesVersement(UID);
    dit(txLus(f.j).length === 2 && f.store.vrmPauseVinted && f.store.vrmPauseVinted.statut === 403, 'B2 un 403 : arrêt net, pause posée', `${txLus(f.j).length} lue(s), pause ${JSON.stringify(f.store.vrmPauseVinted)}`);
    const e = f.lignes[`ext_dates_${UID}`] || {};
    dit(e.arret === 'vinted-403', 'B2 l’arrêt est publié (`vinted-403`)', JSON.stringify(e.arret));
    const avant = f.j.vinted.length;
    await f.ctx.capterDatesVersement(UID); await f.ctx.tickVersements();
    dit(f.j.vinted.length === avant, 'B2 pendant la pause : plus rien (SON budget s’arrête aussi)', `${f.j.vinted.length - avant} requête(s)`);
  });

  await essaie('B3', async () => {
    const f = fond({ store: communPlein(), onglets: [] });
    await f.ctx.capterDatesVersement(UID); await f.ctx.tickVersements();
    dit(txLus(f.j).length === 0 && f.j.vinted.length === 0, 'B3 aucun onglet vinted.fr : rien lu (visite ni fond)', `${f.j.vinted.length} requête(s)`);
    const e = f.lignes[`ext_dates_${UID}`] || {};
    dit(e.arret === 'sans-onglet' && e.lus === 0 && !(Number(e.dernierLuMs) > 0), 'B3 l’état le dit (`sans-onglet`), rien « en cours »', JSON.stringify(e));
  });

  await essaie('B4', async () => {
    // 9100000 : détail 450 rangé ; 9100001 : détail resté à 230 (la liste le dit finalisé : « désaccord », relu en priorité
    // d'habitude), date lue dans la conversation ; 9100002 : rien — la seule à lire. (Les n° prioritaires ont 6 chiffres au moins.)
    const v = ventes(3, 9100000);
    const vieux = new Date(Date.now() - 3 * 86400000).toISOString();
    const plus = {
      [`harvest_${UID}_txn_9100000`]: { capturedAt: vieux, payload: { transaction: { id: 9100000, status: 450, status_updated_at: '2026-03-05T10:00:00Z' } } },
      [`harvest_${UID}_txn_9100001`]: { capturedAt: vieux, payload: { transaction: { id: 9100001, status: 230 } } },
      [`harvest_${UID}_versement_9100001`]: { tx: '9100001', at: '2026-03-05T10:00:00Z' },
    };
    const f = fond({ store: autresRien(), lignes: lignesDe(v, plus) });
    dit(f.ctx.detailsPrioritaires(v, new Map([['9100001', { s: '230', ss: null, cap: Date.parse(vieux) }]]), Date.now(), []).length === 1, 'B4 (témoin) la 9100001 est bien « à relire en priorité » pour son état');
    await f.ctx.capterDatesVersement(UID);
    const l = txLus(f.j);
    dit(l.join() === '9100002', 'B4 une vente déjà datée (détail 450 ou conversation) n’est jamais relue ; seule la non datée part', l.join() || 'rien');
  });

  await essaie('B5', async () => {
    const v = ventes(5);
    const f = fond({ store: autresRien(), lignes: lignesDe(v) });
    await f.ctx.capterDatesVersement(UID);
    const n1 = txLus(f.j).length;
    const e = f.lignes[`ext_dates_${UID}`] || {};
    dit(n1 === 5 && e.arret === 'fini' && e.nonDatees === 0, 'B5 tout daté : il s’arrête seul (« fini »)', `${n1} lue(s), ${JSON.stringify(e.arret)}`);
    Object.assign(f.store, autresRien());
    await f.ctx.tickVersements(); await f.ctx.capterDatesVersement(UID);
    dit(txLus(f.j).length === 5, 'B5 ensuite : plus aucune lecture (fond ni visite)', `${txLus(f.j).length - 5} de plus`);
  });

  await essaie('B6', async () => {
    const t = Date.now();
    const f = fond({ store: Object.assign(autresRien(), { vrmPrudence: { [UID]: { depuis: t, jusqua: t + 3600000, statut: 429, quoi: 'api' } } }) });
    await f.ctx.capterDatesVersement(UID); await f.ctx.tickVersements();
    dit(txLus(f.j).length === 0, 'B6 compte en prudence : aucune lecture de fond des dates', `${txLus(f.j).length} lue(s)`);
  });

  await essaie('B7', async () => {
    const f = fond({ store: autresRien() });
    await f.ctx.capterDatesVersement(UID);
    const e = f.lignes[`ext_dates_${UID}`] || {};
    dit(e.finalisees === 60 && e.datees === 20 && e.nonDatees === 40 && e.lus === 20, 'B7 l’état dit « 20 sur 60 datées », 40 restantes, 20 lues', JSON.stringify(e));
    dit(e.heure && e.heure.lues === 20 && e.heure.max === 40, 'B7 et SON compte de l’heure (20 / 40)', JSON.stringify(e.heure));
    dit(!/(^|[^0-9])81[0-5][0-9]([^0-9]|$)|Article|Commande/.test(JSON.stringify(e)), 'B7 aucun n°, aucun texte', JSON.stringify(e));
  });
}

async function lancer(SRC) {
  let ko = 0, ok = 0;
  await controles(SRC, (bon, quoi, det) => { if (bon) { ok++; console.log(`✅ ${quoi}`); } else { ko++; console.log(`❌ ${quoi}${det ? ' — ' + det : ''}`); } });
  return { ko, ok };
}

const MUTATIONS = [
  ['dates remises sur le commun', "const refus = await gardeLecture(uid, acc, 'dates');", "const refus = await gardeLecture(uid, acc, 'argent');"],
  ['SON plafond monté', 'const LECTURES_DATES_MAX_HEURE = 40;', 'const LECTURES_DATES_MAX_HEURE = 99;'],
  ['compte à part retiré', "dates: { cle: 'dat', max: LECTURES_DATES_MAX_HEURE },", ''],
  ['onglet pas exigé', "if (!Array.isArray(onglets) || !onglets.length) arret = 'sans-onglet';", ''],
  ['vente datée relue', 'if (!/^\\d+$/.test(tx) || datees.has(tx)) return false;', 'if (!/^\\d+$/.test(tx) || (datees.has(tx) && !o._prio)) return false;'],
  ['pause retirée', "      if (n > 0) await pauseLectureArgent();\n      // 5.162 : lire le détail de SA vente est une LECTURE. v18", "      // 5.162 : lire le détail de SA vente est une LECTURE. v18"],
  ['« N sur M » muet', 'finalisees: Math.max(0, Math.round(Number(e && e.finalisees) || 0)),', 'finalisees: 0,'],
];

(async () => {
  const SRC = cheminSource();
  const r = await lancer(SRC);
  console.log(r.ko ? `\n❌ dates : budget à part : ${r.ok} vert(s), ${r.ko} rouge(s)` : `\n✅ dates : budget à part : ${r.ok} vert(s), 0 rouge(s)`);
  let koMut = 0;
  if (process.argv.includes('--mutations')) {
    const texte = fs.readFileSync(SRC, 'utf8');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-mut-dates-part-'));
    for (const [nom, de, vers] of MUTATIONS) {
      if (!texte.includes(de)) { koMut++; console.log(`❌ mutation « ${nom} » : la ligne est introuvable — le contrôle ne prouve rien`); continue; }
      const f = path.join(dir, 'background.js');
      fs.writeFileSync(f, texte.replace(de, vers));
      const log = console.log; console.log = () => {};
      let m; try { m = await lancer(f); } finally { console.log = log; }
      if (m.ko > 0) console.log(`✅ mutation « ${nom} » : ${m.ko} rouge(s) — le contrôle mord`);
      else { koMut++; console.log(`❌ mutation « ${nom} » : tout reste vert`); }
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
  process.exit(r.ko || koMut ? 1 : 0);
})();
