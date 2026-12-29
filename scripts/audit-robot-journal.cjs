// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LE ROBOT DIT CE QUE FAIT VRM, DE LA MÊME SOURCE QUE LE FAIT (16 déc., ext. 5.670 `robotjournal`)
//         node scripts/audit-robot-journal.cjs [--prouve] [--src <background.js>]
// ═══════════════════════════════════════════════════════════════════════════
// Julien (16 déc.) : « on doit avoir beaucoup plus d'informations avec le robot. On doit tout comprendre parfaitement. »
// Cet audit EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs), sans navigateur (le rendu : scripts/bancs/robot-journal.cjs) :
//   J1  Vinted répond 429 (`poserPauseVinted`) ⇒ UN fait `pause` dont l'heure EST celle de la pause posée ; la même pause
//       reposée ne fait pas un second fait (×2, même id) ;
//   J2  « Maintenant » (`robotEtat`) ⇒ « En pause jusqu'à HH:MM · trop de requêtes · rien à faire, ça reprend seul » (l'heure de
//       la pause) ; au journal, plus à voix haute (26 déc., <robot-parle-vrai>) ;
//   J3  une action de la file refusée PENDANT la pause (la porte dit `plafond`) ⇒ fait `action` {refusee, N°, pause} — la raison
//       vient de la même source que la pause (revue #2128), jamais « limite de l'heure » ; jamais à dire ;
//   J4  santé illisible, file lue et vide ⇒ « Rien en cours » (jamais « tout va bien », jamais 0) ; (27 déc., Julien) « pas su » ne
//       s'affiche JAMAIS : la ligne pas lue se tait ;
//   J5  journal illisible ⇒ journal `null` (rien d’inventé), aucun fait inventé ;
//   J6  la présence (`robotPourPresence`) se relit par la règle de l'app (`rjPresenceLue`) SANS rien perdre : la phrase du
//       compte en pause (clé à chiffres « m_pause_429 ») et ses chiffres ;
//   J7  « Tout arrêter » ⇒ fait `arret` au journal (26 déc. : plus à voix haute, c'est SON geste), et « Tout est arrêté : touche Reprendre ».
// `--prouve` : chaque mutation doit rendre l'audit ROUGE.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : null; };
let BG = arg('src') || process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  'pause-muette': ["sansRejet(noterRobot('pause',", "if (false) sansRejet(noterRobot('pause',"],
  // (indépendant du nom que l'empaqueteur donne aux variables : « s », « s2 »…)
  'tout-va-bien': ['if (!fi || x.relie == null || x.ta == null || x.site === "vinted" && (', 'if (!fi || false && ('],
  // Le refus pendant la pause redevient « limite de l'heure » (revue #2128).
  'refus-pause-oublie': ["e.site === 'vinted' && pauseIci === true", 'false'],
  // 20 déc. : la raison posée au dépôt n'est plus gardée par la file ⇒ le robot ne dit plus pourquoi (J8 rouge).
  'raison-perdue': ["...(pqEntree(m.pq) ? { pq: pqEntree(m.pq) } : {})", '...{}'],
  'parle-tout': ['if (!e || !RJ_PARLE.includes(e.k)) return false;', 'if (!e) return false;'],
  // La règle de l'APP (src/robotJournal.js, celle qui relit la présence) : une clé à chiffres (« m_pause_429 ») refusée.
  'cle-sans-chiffre': ["/^[a-z][a-z0-9_]{1,40}$/.test(String(p.cle || ''))", "/^[a-z_]{2,40}$/.test(String(p.cle || ''))", 'src'],
};
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation', m, ...(arg('src') ? ['--src', arg('src')] : [])], { encoding: 'utf8' });
    const rouge = r.status === 1 && /❌ J\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
const mut = arg('mutation');
let REGLE = path.join(__dirname, '..', 'src', 'robotJournal.js');
if (mut && MUTATIONS[mut] && MUTATIONS[mut][2] === 'src') {
  const M = MUTATIONS[mut]; const s = fs.readFileSync(REGLE, 'utf8');
  if (!s.includes(M[0])) { console.log('mutation introuvable : ' + mut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `regle-robot-journal-${mut}-${process.pid}.mjs`); fs.writeFileSync(dest, s.split(M[0]).join(M[1]).replace(/from '\.\//g, `from '${require('url').pathToFileURL(path.dirname(REGLE)).href}/`)); REGLE = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
} else if (mut) {
  const M = MUTATIONS[mut]; const s = fs.readFileSync(BG, 'utf8');
  if (!M || !s.includes(M[0])) { console.log('mutation introuvable : ' + mut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `bg-robot-journal-${mut}-${process.pid}.js`); fs.writeFileSync(dest, s.split(M[0]).join(M[1])); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const UID = '4242';
// L'heure dite : « HH:MM » le même jour, « jeu. 00:10 » si la pause finit le lendemain (jamais rouge à minuit).
const { heureAttendue: hm } = require('./_heure-attendue.cjs');
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
function monter() {
  const T0 = Date.now();
  const f = faireFond({ src: BG, lignes: { main: {} }, store: { vrmChoixComptes: { [UID]: { choix: 'oui', login: 'banc_sophie', at: T0 } }, vrmCaptureComplete: { [UID]: T0 - 25 * 60000 } } });
  // L'onglet : un compte Vinted, relié (le lien et le compte de l'onglet sont jugés ailleurs : audit-robot-relie).
  f.ctx.compteOngletCapte = async () => ({ p: 'vinted', id: UID });
  f.ctx.lienVrmRobot = async () => ({ relie: true });
  return f;
}
const journal = async (f) => { for (let i = 0; i < 30; i++) { const j = await f.ctx.lireJournalRobot(); if (Array.isArray(j) && j.length) return j; await attendre(20); } return f.ctx.lireJournalRobot(); };

(async () => {
  if (typeof monter().ctx.robotEtat !== 'function') { dit(false, 'J0 `robotEtat` existe dans l’extension (capacité robotjournal)'); console.log(`\n❌ robot-journal : ${ko} rouge(s)`); process.exit(1); }
  console.log('J1–J3 · une pause, une action refusée');
  { const f = monter();
    await f.ctx.poserPauseVinted(429, 'api');
    const p = (await f.ctx.chrome.storage.local.get('vrmPauseVinted')).vrmPauseVinted || {};
    const j = await journal(f);
    const e = (j || []).filter((x) => x.k === 'pause');
    dit(e.length === 1 && e[0].v.st === 429 && Number(e[0].v.h) === Number(p.jusqua), 'J1 429 ⇒ UN fait « pause », son heure = celle de la pause posée', { e, jusqua: p.jusqua });
    await f.ctx.poserPauseVinted(429, 'api');
    await attendre(80);
    const j2 = (await f.ctx.lireJournalRobot()).filter((x) => x.k === 'pause');
    dit(j2.length === 1 && j2[0].id === (e[0] || {}).id, 'J1 la même pause reposée ⇒ même fait (même id : jamais redit)', j2);
    const r = await f.ctx.robotEtat('https://www.vinted.fr/member/' + UID, 1, 'fr');
    const pp = await f.ctx.pauseVinted();
    dit(r && r.maintenant && r.maintenant.texte === `Pause de discrétion jusqu’à ${hm(pp.jusqua)} · Vinted a demandé de ralentir, je laisse passer un peu de temps · rien à faire, je reprends seul`, 'J2 « Maintenant » ⇒ « Pause de discrétion jusqu’à HH:MM · Vinted a demandé de ralentir, je laisse passer un peu de temps · rien à faire, je reprends seul » (28 déc. : au calme ; 29 déc. : rassurant)', r && r.maintenant);
    // 26 déc. (<robot-parle-vrai>) : « rien à faire, ça reprend seul » ⇒ dans la fiche et le journal, plus à voix haute.
    dit(r && r.aDire.length === 0 && (r.journal || []).some((x) => x.texte === `Pause de prudence jusqu’à ${hm(Number(e[0] && e[0].v.h))} · Vinted a demandé de ralentir · ça reprend seul`), 'J2 la pause se lit dans son journal, sans être dite', r && { aDire: r.aDire, journal: r.journal });
    await f.ctx.dansFile({ sorte: 'republier', site: 'vinted', uid: UID, num: 'B12' }, async () => ({ ok: false, code: 'plafond', error: 'limite' }));
    const j3 = await f.ctx.lireJournalRobot();
    const a = j3.find((x) => x.k === 'action');
    dit(!!a && a.v.s === 'republier' && a.v.i === 'refusee' && a.v.n === 'B12' && a.v.r === 'pause', 'J3 action refusée pendant la pause ⇒ fait « action » {republier, refusee, B12, pause}', a);
    const r3 = await f.ctx.robotEtat('https://www.vinted.fr/member/' + UID, 1, 'fr');
    dit(!!r3 && !r3.aDire.some((x) => x.k === 'action') && r3.journal.some((x) => x.texte === 'Refusé : Republier · N° B12 · pause Vinted'), 'J3 jamais à dire, mais dans « Ce qu’il a fait » (« pause Vinted »)', r3 && { aDire: r3.aDire, journal: r3.journal.map((x) => x.texte) });
    // J6 la présence relue par la règle de l'app.
    const pres = await f.ctx.robotPourPresence([{ site: 'vinted', id: UID, nom: 'banc_sophie' }]);
    const { rjPresenceLue } = await import(REGLE);
    const lu = rjPresenceLue(JSON.parse(JSON.stringify(pres)), Date.now());
    const c = lu && lu.comptes[0];
    dit(!!c && c.m.cle === 'm_pause_429' && c.d.some((d) => d.cle === 'd_pause_429') && lu.j.length >= 2, 'J6 la présence se relit dans l’app sans rien perdre (m_pause_429, d_pause_429, faits)', { pres: pres && pres.comptes, lu }); }
  console.log('J4–J5 · pas su');
  { const f = monter(); f.ctx.santeComptes = async () => null;
    const r = await f.ctx.robotEtat('https://www.vinted.fr/member/' + UID, 1, 'fr');
    dit(r && r.maintenant.cle === 'm_rien' && r.maintenant.texte === 'Rien en cours' && !/tout va bien/i.test(r.maintenant.texte), 'J4 santé illisible ⇒ « Rien en cours », jamais « tout va bien »', r && r.maintenant);
    dit(r && r.details.length > 0 && !r.details.some((d) => /pas sue?\b|0\/50|^Actions cette heure/.test(d.texte)), 'J4 les actions de l’heure pas lues : la ligne se tait (jamais « pas su », jamais 0/50)', r && r.details); }
  { const f = monter(); const g0 = f.ctx.chrome.storage.local.get;
    f.ctx.chrome.storage.local.get = (k, cb) => { if ([].concat(k).includes('vrmRobotJournal') && typeof cb !== 'function') return Promise.reject(new Error('stockage')); return g0(k, cb); };
    const r = await f.ctx.robotEtat('https://www.vinted.fr/member/' + UID, 1, 'fr');
    dit(r && r.journal === null && r.aDire.length === 0, 'J5 journal illisible ⇒ null (rien d’inventé), rien à dire', r && { journal: r.journal, aDire: r.aDire }); }
  console.log('J7 · Tout arrêter');
  { const f = monter();
    await f.ctx.poserToutArrete(true);
    await journal(f);
    const r = await f.ctx.robotEtat('https://www.vinted.fr/member/' + UID, 1, 'fr');
    dit(r && r.maintenant.texte === 'Tout est arrêté : touche Reprendre' && !r.aDire.length && (r.journal || []).some((x) => x.k === 'arret' && x.texte === 'Tout arrêté (ton choix)'), 'J7 « Tout arrêté (ton choix) » au journal (son geste, pas redit) ; « Tout est arrêté : touche Reprendre »', r && { m: r.maintenant, aDire: r.aDire }); }
  // J8 (20 déc., Julien : « le petit robot dise ce qu'il a fait … parce que … ») : une action de la file faite SEULE dit POURQUOI,
  //   avec les valeurs posées au dépôt (baisse de SA règle, vendue ailleurs, série Republier, envoi aux favoris) ; une action
  //   sans raison connue garde la ligne de toujours ; un montant pas su se dit « — ».
  console.log('J8 · ce qu’il a fait seul, et pourquoi');
  { const f = monter();
    const tx = async () => { const r = await f.ctx.robotEtat('https://www.vinted.fr/member/' + UID, 1, 'fr'); return r ? r.journal.map((x) => x.texte) : []; };
    await f.ctx.dansFile({ sorte: 'baisse', site: 'vinted', uid: UID, num: '12', titre: 'Nike Air Max 90', manuel: false, pq: { pq: 'regle', pc: 10, j: 14, b: 5000, a: 4500 } }, async () => ({ ok: true }));
    await f.ctx.dansFile({ sorte: 'republier', site: 'vinted', uid: UID, num: '7', pq: { pq: 'atelier' } }, async () => ({ ok: true }));
    await f.ctx.dansFile({ sorte: 'favori', site: 'vinted', uid: UID, titre: 'Air Force 1', manuel: false }, async () => ({ ok: true }));
    await f.ctx.dansFile({ sorte: 'baisse', site: 'vinted', uid: UID, num: '13', manuel: false, pq: { pq: 'regle', pc: 10, j: 14 } }, async () => ({ ok: true }));
    await f.ctx.dansFile({ sorte: 'masquer', site: 'vinted', uid: UID, num: '9' }, async () => ({ ok: true }));
    f.ctx.robotMasqueAilleurs(UID, true, '21', 'Leboncoin', { title: 'Dunk Low' });
    await attendre(80);
    const t = await tx();
    const a = (re) => t.some((x) => re.test(x));
    dit(a(/^J’ai baissé Nike Air Max 90 \(N° 12\) de 50\s€ à 45\s€, parce que ta règle baisse de 10 % après 14 jours sans vente\.$/), 'J8 baisse de SA règle : « J’ai baissé … (N° 12) de 50 € à 45 €, parce que ta règle baisse de 10 % après 14 jours sans vente. »', t);
    dit(a(/^J’ai baissé N° 13 de — à —, parce que ta règle/), 'J8 prix pas sus ⇒ « — », jamais inventés', t);
    dit(a(/^J’ai republié N° 7, parce que tu l’as mis dans Republier\.$/), 'J8 série Republier : « … parce que tu l’as mis dans Republier. »', t);
    dit(a(/^J’ai écrit à une personne qui a mis Air Force 1 en favori, parce que ton envoi automatique aux favoris est allumé\.$/), 'J8 favori automatique : « … parce que ton envoi automatique aux favoris est allumé. »', t);
    dit(a(/^J’ai masqué Dunk Low \(N° 21\) sur Vinted, parce qu’il s’est vendu sur Leboncoin\.$/), 'J8 vendue ailleurs : « J’ai masqué … sur Vinted, parce qu’il s’est vendu sur Leboncoin. »', t);
    dit(a(/^Fait : Masquer · N° 9$/), 'J8 sans raison connue : la ligne de toujours (« Fait : Masquer · N° 9 »)', t); }
  console.log(ko ? `\n❌ robot-journal : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ robot-journal : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ J? ' + (e && e.stack || e)); process.exit(1); });
