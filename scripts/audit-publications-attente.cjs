#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// AUDIT — « PUBLICATIONS EN ATTENTE » (27 déc., lot publications)
// Julien : « tu la publies que quand l'extension est allumée sur ce compte précis […] ça attend que ça soit connecté sur le compte
// […] je veux voir en liste d'attente ce que j'ai. Et après je peux modifier sur quel compte publier. »
// ════════════════════════════════════════════════════════════════════════════
//  1. LA RÈGLE (src/enAttente/publications.js, exécutée) : l'état en un mot, les gestes, l'ordre, le nombre du menu ;
//  2. LE VRAI FOND (background.js en vm) :
//     · une tâche d'un AUTRE compte, plus ancienne, ne bloque plus celles du compte ouvert — et ne part pas ;
//     · une tâche Vinted SANS compte ne part jamais, et n'est proposée à aucun compte ouvert ;
//     · en pause : ni prise, ni proposée ; changée de compte : l'accord tombe, elle part au nom du nouveau compte seulement ;
//     · « publier seule » : éteint ⇒ rien sans SON accord ; allumé ⇒ les prêtes du compte ouvert partent, jamais celles d'un autre ;
//     · « Plus tard » ce jour-là ou l'iPhone ⇒ rien ne part tout seul ;
//     · la liste du panneau dit quel compte chaque article attend ; ses gestes ne touchent que ce qui n'est pas parti ;
//  3. la file pleine (200 vieilles tâches) garde la NOUVELLE.
//  Rejoué sous MUTATION : au moins un rouge par mutation. Comptes et articles inventés.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..');
const BG = path.join(R, 'vinted-sync-extension/background.js'), PB = path.join(R, 'src/enAttente/publications.js'), FAF = path.join(R, 'src/enAttente/fileAussi.js');
const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); return s; };
const MIN = 60000, H = 3600000;

async function controles({ bg = BG, pb = PB, bavard = false } = {}) {
  let ok = 0, ko = 0; const rouges = [];
  const dit = (c, m, d) => { if (c) { ok++; if (bavard) console.log('✅ ' + m); } else { ko++; rouges.push(m); if (bavard) console.log('❌ ' + m + (d !== undefined ? `\n   ${JSON.stringify(d).slice(0, 320)}` : '')); } };
  const P = await import('file://' + pb + '?v=' + Math.random()).catch(() => null);
  const FA = await import('file://' + FAF).catch(() => null);
  if (!P || !FA) { dit(false, 'src/enAttente/publications.js existe (la liste « Publications en attente »)'); return { ok, ko, rouges }; }
  const t = Date.now();
  const tache = (o = {}) => ({ site: 'vinted', brouillon: 'eabc1', numero: '1', compte: '222', etat: 'attente', attendre: true, at: t - H, maj: t - H, reponses: {}, pct: 0, ...o });
  const code = (j, x) => P.pbEtat(j, { maintenant: t, prete: true, ...x }).code;

  // ── 1. L'état, en un mot ──
  dit(code(tache(), { ouvert: false }) === 'attend' && code(tache(), { ouvert: null }) === 'attend', 'autre compte ouvert (ou pas su) ⇒ « Attend le compte »', code(tache(), { ouvert: null }));
  dit(code(tache(), { ouvert: true }) === 'accord' && code(tache({ confirme: t }), { ouvert: true }) === 'part', 'le bon compte est ouvert ⇒ l’extension demande ; accord donné ⇒ elle part');
  dit(code(tache({ compte: '' }), { ouvert: true }) === 'compte', 'une tâche Vinted sans compte ⇒ « Choisis le compte », jamais « part »');
  dit(code(tache({ prog: { a: t + H, e: 0, j: 0 } }), { ouvert: true }) === 'heure' && code(tache({ prog: { a: t - 1, e: 0, j: 0 } }), { ouvert: false }) === 'attend', 'à une heure ⇒ « Part à… » ; l’heure passée et le compte fermé ⇒ « Attend le compte »');
  dit(code(tache({ pause: true }), { ouvert: true }) === 'pause' && code(tache({ etat: 'en-cours' })) === 'cours', 'en pause, en cours');
  dit(P.pbEtat(tache(), { manque: 'taille', ouvert: true }).champ === 'taille' && code(tache({ etat: 'a-choisir', questions: [{ champ: 'taille' }] }), { manque: 'taille', prete: false }) === 'completer', '« À compléter : taille » nomme le champ');
  dit(code(tache({ etat: 'a-choisir', questions: [{ champ: 'taille' }] }), {}) === 'complete' && code(tache({ etat: 'a-choisir', questions: [{ champ: 'taille' }] }), { prete: false }) === 'completer', 'la fiche complétée depuis ⇒ à relancer ; « pas su » ne vaut pas « complétée »');
  dit(code(tache({ etat: 'fait', id: '77' })) === 'ligne' && code(tache({ etat: 'fait', id: '' })) === 'pas-su' && code(tache({ etat: 'pas-su' })) === 'pas-su', '« En ligne » seulement avec l’identifiant rendu par le site');
  dit(P.pbEtat(tache({ etat: 'arrete', raison: 'refus X', code: 'refus' })).raison === 'refus X' && code(tache({ etat: 'annule', raison: 'vendue-vinted' })) === 'vendue', '« Pas publié » porte sa raison ; vendu entre-temps ⇒ dit');

  // ── Ses gestes ──
  const J = { a: tache({ numero: '1', at: 1000 }), b: tache({ numero: '2', at: 1000 }), c: tache({ numero: '3', at: 3000 }), d: tache({ numero: '4', compte: '111', at: 500 }), e: tache({ numero: '5', etat: 'en-cours' }), f: tache({ numero: '6', etat: 'fait', id: '9', maj: t }) };
  const ordre = (jobs) => P.pbListe(jobs, { maintenant: t, ouvert: (j) => j.compte === '222' }).filter((x) => x.job.compte === '222' && x.job.etat === 'attente').map((x) => x.job.numero).join('');
  const m1 = P.pbGeste(J, 'monter', ['c'], {}, t);
  dit(ordre(J) === '123' && m1.ok && ordre(m1.jobs) === '132' && ordre(P.pbGeste(m1.jobs, 'monter', ['c'], {}, t).jobs) === '312', 'monter : une place à la fois, même entre deux tâches de la même milliseconde', { o: ordre(J), m: m1.ok && ordre(m1.jobs) });
  const L1 = { v: 1, jobs: P.pbGeste(m1.jobs, 'monter', ['c'], {}, t).jobs }; for (const k of 'abc') L1.jobs[k] = { ...L1.jobs[k], attendre: undefined };
  dit(FA.faProchaine(L1, 'vinted', t, '222').job.numero === '3', 'l’extension suit SON ordre (la montée part la première)');
  dit(P.pbGeste(J, 'monter', ['a'], {}, t).code === 'bout' && P.pbGeste(J, 'monter', ['d'], {}, t).code === 'bout', 'en tête de SON compte : rien ne bouge (jamais mélangée avec un autre compte)');
  const g = { x: tache({ numero: '7', prog: { a: t + H, e: 0, j: 0, id: 'p' } }), y: tache({ numero: '8', prog: { a: t + 2 * H, e: MIN, j: 0, id: 'p' } }) };
  const gx = P.pbGeste(g, 'descendre', ['x'], {}, t).jobs;
  dit(gx.x.prog.a === t + 2 * H && gx.y.prog.a === t + H, 'à une heure : descendre échange les deux créneaux');
  const c1 = P.pbGeste({ a: tache({ confirme: t, confirmePar: 'robot', prog: { a: t + H, e: 0, j: 0 } }) }, 'compte', ['a'], { compte: '333' }, t);
  dit(c1.ok && c1.jobs.a.compte === '333' && !c1.jobs.a.confirme && c1.jobs.a.attendre === true && c1.jobs.a.prog.a === t + H, 'changer de compte : l’accord d’avant tombe, l’heure choisie reste', c1.jobs && c1.jobs.a);
  dit(!P.pbGeste(J, 'compte', ['a'], { compte: '' }, t).ok && !P.pbGeste({ a: tache({ compte: '' }) }, 'maintenant', ['a'], {}, t).ok, 'aucun compte choisi ⇒ refusé, « Maintenant » compris');
  const pz = P.pbGeste({ a: tache({ prog: { a: t + H, e: 0, j: 0 }, confirme: 5 }) }, 'pause', ['a'], {}, t).jobs;
  dit(pz.a.pause === true && !pz.a.prog && !pz.a.confirme && pz.a.attendre === true, 'pause : ni heure ni accord sur la tâche (une extension d’avant ne la prend pas non plus)', pz.a);
  const rp = P.pbGeste(pz, 'reprendre', ['a'], {}, t + MIN).jobs, rt = P.pbGeste(pz, 'reprendre', ['a'], {}, t + 2 * H).jobs;
  dit(!rp.a.pause && rp.a.prog.a === t + H && !rt.a.prog && rt.a.attendre === true, 'reprendre : son heure revient ; passée ⇒ elle attend l’ouverture (jamais un départ surprise)');
  const mt = P.pbGeste({ a: tache(), b: tache({ numero: '2' }), c: tache({ numero: '3' }) }, 'maintenant', ['a', 'b', 'c'], { ecarts: [0, 70000, 80000] }, t).jobs;
  dit(mt.a.prog.a === t && mt.b.prog.a === t + 70000 && mt.c.prog.a === t + 150000 && mt.b.prog.e === 70000, '« Publier maintenant » en lot : jamais tout d’un coup (au moins 1 min entre deux)', [mt.a.prog, mt.b.prog, mt.c.prog]);
  const lot = P.pbGeste(J, 'retirer', ['a', 'e', 'f'], {}, t);
  dit(lot.ok && lot.n === 1 && lot.refuses === 2 && lot.jobs.e.etat === 'en-cours' && lot.jobs.f.etat === 'fait', 'en lot : ce qui est parti n’est pas touché, et le nombre refusé est rendu', lot);
  dit(P.pbGeste(J, 'retirer', ['e'], {}, t).code === 'trop-tard' && P.pbGeste({ a: tache({ etat: 'pas-su' }) }, 'maintenant', ['a'], {}, t).code === 'trop-tard', 'en cours ou « pas su » : jamais relancée ni retirée (jamais deux annonces)');
  dit(!P.pbGeste({ a: tache({ etat: 'arrete', code: 'brouillon-arret' }) }, 'maintenant', ['a'], {}, t).ok && P.pbGeste({ a: tache({ etat: 'arrete', code: 'refus' }) }, 'ouverture', ['a'], {}, t).jobs.a.etat === 'attente', 'arrêtée avant tout envoi ⇒ peut repartir ; un brouillon déjà chez Vinted ⇒ non');
  dit(P.pbNombre(J) === 5 && P.pbNombre({ a: tache({ etat: 'annule', code: 'lui' }) }) === 0, 'le nombre du menu : tout ce qui n’est pas fini, rien de plus', P.pbNombre(J));

  // ── La file pleine ──
  const plein = {}; for (let i = 1; i <= 230; i++) plein['vinted:' + i] = tache({ numero: String(i), etat: 'fait', id: String(i), maj: t - (300 - i) * MIN });
  plein['vinted:999'] = tache({ numero: '999' });
  const lp = FA.faLigne({ jobs: plein }).jobs;
  dit(!!lp['vinted:999'] && Object.keys(lp).length === 200 && !lp['vinted:1'] && !!lp['vinted:230'], 'file pleine : la NOUVELLE tâche reste, les plus vieilles terminées sortent', Object.keys(lp).length);

  // ── 2. LE VRAI FOND ──
  const complet = { titre: 'Veste en jean bleue', description: 'Portée deux fois, très propre.', categorie: 'Hommes > Vêtements > Vestes', marque: 'Levi’s', taille: 'M', etat: 'Très bon état', couleurs: ['Bleu'], colis: 'moyen', prix: 40, depot: { photos: ['p1'], couverture: 'p1' }, origine: 'en-attente' };
  const F1 = (id, numero, o = {}) => ({ id, numero, ...complet, ...o });
  const monter = ({ jobs, fiches, compte, reglages = null, store = {} }) => {
    const F = faireFond({ src: bg, connecte: compte || '111', store, lignes: { main: { vrm_fiches_neuves: fiches, vinted_annonce_numeros: {}, vinted_buyprice_by_num: {}, ...(reglages ? { vrm_publier_reglages: reglages } : {}) }, vrm_aussi_file: { v: 1, rev: 1, jobs } }, onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }] });
    const C = F.ctx; C.ici = compte;
    const session = {}; C.chrome.storage.session = { get: async (k) => ({ [k]: session[k] }), set: async (o) => { Object.assign(session, JSON.parse(JSON.stringify(o))); }, remove: async (k) => { delete session[k]; } };
    C.relaisSessionOwner = async () => 'owner-banc'; C.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() });
    C.compteConnecte = async () => C.ici; C.compteOngletCapte = async () => ({ p: 'vinted', id: C.ici });
    C.prGrillePour = async () => ({ cat: '1', grille: { options: [{ id: 1, t: 'M' }], sansTaille: false } });
    C.fichesDepotLues = async () => Object.values(fiches).map((f) => ({ id: f.id, numero: f.numero, titre: f.titre, depose: '', draftId: '', fiche: f }));
    C.photosStudioToutes = async () => [{ id: 'p1', img: 'data:image/jpeg;base64,' + Buffer.from('photo-inventee').toString('base64') }];
    C.pbComptes = async () => [{ uid: '111', nom: 'boutique_un' }, { uid: '222', nom: 'boutique_deux' }];
    const depots = [];
    C.depotTick = async () => { const a = (await C.chrome.storage.local.get('vrmDepotLot')).vrmDepotLot; depots.push(a.uid + ':' + a.fiches[a.ids[0]].numero); a.fiches[a.ids[0]] = { etape: 'fait', enLigne: true, itemId: '70000000' + a.fiches[a.ids[0]].numero }; a.etat = 'fini'; await C.chrome.storage.local.set({ vrmDepotLot: a }); };
    const lus = () => { const l = F.lignes.vrm_aussi_file; return (l.data || l).jobs || {}; };
    return { F, C, depots, session, lus };
  };
  const fiches = { ea1aaaaa: F1('ea1aaaaa', '1'), ea2aaaaa: F1('ea2aaaaa', '2'), ea3aaaaa: F1('ea3aaaaa', '3') };
  const job = (n, compte, o = {}) => ({ site: 'vinted', brouillon: `ea${n}aaaaa`, numero: String(n), compte, reponses: {}, pct: 0, etat: 'attente', at: t - (10 - n) * MIN, maj: t - H, ...o });
  const sender = { id: 'x', tab: { id: 7, url: 'https://www.vinted.fr/' }, url: 'https://www.vinted.fr/' };
  if (typeof monter({ jobs: {}, fiches, compte: '111' }).C.aussiFileTick !== 'function') { dit(false, 'le fond se charge'); return { ok, ko, rouges }; }

  // A. La plus ancienne vise 222 ; 111 est ouvert, avec SA tâche derrière.
  const A = monter({ jobs: { 'vinted:1': job(1, '222'), 'vinted:2': job(2, '111') }, fiches, compte: '111' });
  await A.C.aussiFileTick('banc');
  dit(A.depots.join() === '111:2' && A.lus()['vinted:1'].etat === 'attente', 'la tâche d’un AUTRE compte attend le sien et ne bloque pas celle du compte ouvert', { d: A.depots, e: A.lus()['vinted:1'].etat });
  A.C.ici = '222'; await A.C.aussiFileTick('banc');
  dit(A.depots.join() === '111:2,222:1', 'son compte s’ouvre ⇒ elle part, au nom de CE compte', A.depots);
  // B. Sans compte.
  const B = monter({ jobs: { 'vinted:1': job(1, ''), 'vinted:2': job(2, '', { attendre: true }) }, fiches, compte: '111' });
  await B.C.aussiFileTick('banc');
  const rB = await B.C.prRobotEtat('https://www.vinted.fr/', 7);
  dit(!B.depots.length && rB.ok && !rB.prets.length, 'sans compte choisi : rien ne part, rien n’est proposé au compte ouvert', { d: B.depots, p: rB.prets });
  // C. En pause, puis reprise.
  const Cc = monter({ jobs: { 'vinted:1': job(1, '111', { pause: true, attendre: true }), 'vinted:2': job(2, '111', { pause: true, confirme: t }) }, fiches, compte: '111' });
  await Cc.C.aussiFileTick('banc'); const rC = await Cc.C.prRobotEtat('https://www.vinted.fr/', 7);
  dit(!Cc.depots.length && !rC.prets.length, 'en pause : ni prise, ni proposée', { d: Cc.depots, p: rC.prets });
  // D. « Publier seule » : éteint, allumé, autre compte, plus tard, iPhone.
  const jobsD = () => ({ 'vinted:1': job(1, '222', { attendre: true }), 'vinted:2': job(2, '111', { attendre: true }), 'vinted:3': job(3, '111', { attendre: true }) });
  const D0 = monter({ jobs: jobsD(), fiches, compte: '111' }); await D0.C.aussiFileTick('banc');
  dit(!D0.depots.length, 'réglage d’origine (« me demander ») : rien ne part sans SON accord', D0.depots);
  const D1 = monter({ jobs: jobsD(), fiches: { ...fiches, ea3aaaaa: F1('ea3aaaaa', '3', { taille: '' }) }, compte: '111', reglages: { ouverture: 'seule' } });
  await D1.C.aussiFileTick('banc'); await D1.C.aussiFileTick('banc');
  dit(D1.depots.join() === '111:2' && D1.lus()['vinted:1'].etat === 'attente' && !D1.lus()['vinted:1'].confirme && !D1.lus()['vinted:3'].confirme, '« publier seule » : l’article prêt du compte ouvert part ; l’autre compte et l’article incomplet attendent', { d: D1.depots, l: D1.lus() });
  const D2 = monter({ jobs: jobsD(), fiches, compte: '111', reglages: { ouverture: 'seule' } });
  await D2.C.aussiFileTick('banc'); await D2.C.aussiFileTick('banc');
  dit(D2.depots.length === 1, '… une à la fois, 1 à 3 min entre deux (la même série que le robot)', D2.depots);
  const D3 = monter({ jobs: jobsD(), fiches, compte: '111', reglages: { ouverture: 'seule' } }); D3.session.vrmRobotPubPlusTard = { 'vinted:111': t }; await D3.C.aussiFileTick('banc');
  dit(!D3.depots.length, '« Plus tard » touché : rien ne part tout seul', D3.depots);
  const D4 = monter({ jobs: jobsD(), fiches, compte: '111', reglages: { ouverture: 'seule' } }); D4.C.__vrmOrionCompat = true; await D4.C.aussiFileTick('banc');
  dit(!D4.depots.length, 'iPhone : rien ne part tout seul', D4.depots);
  // E. La liste du panneau et ses gestes.
  const E = monter({ jobs: { ...jobsD(), 'vinted:9': { ...job(3, '111'), numero: '9', etat: 'en-cours' } }, fiches, compte: '111' });
  E.C.ongletCarte = (s) => (s && s.tab ? { url: s.tab.url } : null);
  if (typeof E.C.pbListePanneau !== 'function') { dit(false, 'le panneau lit la liste (`pbListePanneau`)'); return { ok, ko, rouges }; }
  const l = await E.C.pbListePanneau({}, sender);
  const de = (n) => (l.liste || []).find((x) => x.numero === String(n)) || {};
  dit(l.ok && de(1).nom === 'boutique_deux' && de(1).ici === false && de(1).etat.code === 'attend' && de(2).ici === true && de(2).etat.code === 'accord' && l.n === 4, 'la liste dit le compte que chaque article attend', { n: l.n, un: de(1), deux: de(2) });
  const x1 = await E.C.pbGestePanneau({ geste: 'compte', cles: ['vinted:1'], compte: '111' });
  dit(x1.ok && E.lus()['vinted:1'].compte === '111', 'changer le compte depuis le panneau', x1);
  dit((await E.C.pbGestePanneau({ geste: 'compte', cles: ['vinted:1'], compte: '444' })).ok === false && E.lus()['vinted:1'].compte === '111', 'un compte qui n’est pas à lui : refusé');
  dit((await E.C.pbGestePanneau({ geste: 'retirer', cles: ['vinted:9'] })).code === 'trop-tard', 'ce qui est en cours ne se retire pas');
  return { ok, ko, rouges };
}

const MUT = [
  ['le fond ne regarde plus le compte ouvert d’abord', 'bg', 'faDues(ligne, site, undefined, c.compte)', 'faDues(ligne, site)'],
  ['une tâche sans compte part', 'bg', "!!job && job.site !== 'vinted' && !!faCompte(compte)", '!!job && !!faCompte(compte)'],
  ['la pause n’arrête rien', 'bg', "j.pause !== true && (compte === undefined", '(compte === undefined'],
  ['« seule » sans son réglage', 'bg', "if (main.vrm_publier_reglages && main.vrm_publier_reglages.ouverture === 'seule' && (await", 'if ((await'],
  ['« seule » accorde une fiche incomplète', 'bg', '.grille).prete) cles.push(cle);', '.grille)) cles.push(cle);'],
  ['« seule » passe outre « Plus tard »', 'bg', "if (!compte || tard[site + ':' + compte]) continue;", 'if (!compte) continue;'],
  ['l’accord survit au changement de compte', 'pb', "L[k] = { ...sans(j, 'confirme', 'confirmePar'), compte: c, attendre: true,", 'L[k] = { ...j, compte: c,'],
  ['« pas su » se relance', 'pb', "(j.etat === 'attente' ||", "(j.etat === 'attente' || j.etat === 'pas-su' ||"],
  ['tout part d’un coup', 'pb', 'Math.max(60000, Number.isFinite(E[i]) ? E[i] : 90000)', '0'],
  ['l’heure passée repart seule', 'pb', 'g && Number(g.a) > t', 'g'],
];
(async () => {
  const r = await controles({ bavard: true });
  let manque = 0;
  if (!process.argv.includes('--sans-mutations')) {
    const dir = fs.mkdtempSync(path.join(R, 'src/enAttente/.mut-'));   // à côté de fileAussi.js (import relatif)
    try {
      for (const [nom, ou, de, vers] of MUT) {
        const src = fs.readFileSync(ou === 'bg' ? BG : PB, 'utf8');
        if (!src.includes(de)) { console.log(`❌ mutation introuvable : ${nom}`); manque++; continue; }
        const f = path.join(dir, ou + '.js'); fs.writeFileSync(f, src.replace(de, () => vers).replace("'./fileAussi.js'", "'../fileAussi.js'"));
        const m = await controles(ou === 'bg' ? { bg: f } : { pb: f });
        if (m.ko) console.log(`✅ mutation « ${nom} » ⇒ ${m.ko} rouge(s) (${m.rouges[0].slice(0, 80)}…)`); else { console.log(`❌ mutation « ${nom} » : aucun contrôle ne la voit`); manque++; }
      }
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }
  console.log(`\n${r.ko || manque ? '❌' : '✅'} audit-publications-attente : ${r.ok} verts, ${r.ko} rouge(s) ; ${MUT.length - manque}/${MUT.length} mutations vues`);
  process.exit(r.ko || manque ? 1 : 0);
})();
void os;
