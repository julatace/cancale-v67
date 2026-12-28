#!/usr/bin/env node
// 5.440.2 (Julien, 24 nov. : « traite d'abord les favoris dont la ligne est visible, puis va chercher les plus anciens »)
// La file part des favoris les PLUS RÉCENTS (date de leur notification chez Vinted), puis les plus anciens ; une date
// inconnue garde sa place, après les datés ; tri stable. La route `lancer` (`api/_lib/favoris.js`) l'applique aux cibles
// résolues, avant `lancerFile`. `--mutation=sans-tri` : la route ne trie plus ⇒ rouge.
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const mut = (process.argv.find((x) => x.startsWith('--mutation=')) || '').slice(11);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + d : '')); } };
(async () => {
  const F = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'favoris-file.js')).href);
  const t = (n) => ({ notificationId: n });
  const dates = { a: '2026-11-22T10:00:00Z', b: '2026-11-24T00:58:13Z', c: null, d: '2026-11-23T21:30:21Z', e: '2026-11-23T21:30:21Z' };
  const o = F.ordreRecents([t('a'), t('b'), t('c'), t('d'), t('e')], (x) => dates[x.notificationId]).map((x) => x.notificationId).join('');
  dit(o === 'bdeac', 'du plus récent au plus ancien ; à date égale l’ordre d’avant ; sans date à la fin', o);
  dit(F.ordreRecents([], () => null).length === 0 && F.ordreRecents(null, () => null).length === 0, 'liste vide ou absente ⇒ vide, sans erreur');
  // La route applique le tri aux cibles résolues, juste avant `lancerFile` (lecture du code : la fonction serverless a son propre chemin).
  let src = fs.readFileSync(path.join(RACINE, 'api', '_lib', 'favoris.js'), 'utf8');
  if (mut === 'sans-tri') src = src.replace(/targets=ordreRecents\([^\n]*\n/, '\n');
  const iTri = src.indexOf('targets=ordreRecents(targets,'), iLancer = src.indexOf('decision=d=>lancerFile(d,{owner,targets,');
  dit(iTri > 0 && iLancer > iTri && /parId\.get\(t\.notificationId\)/.test(src.slice(iTri, iTri + 200)), 'la route « lancer » trie les cibles par la date de LEUR notification avant de créer la file');
  // ── 5.818 (Julien, 27 déc. : « tu traites tout le temps les derniers en priorité, et après tu descends petit à petit ») ──
  // Exécuté sur une copie de api/_lib et src (les mutations y sont posées, jamais dans le dépôt).
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'fav-ordre-')); fs.mkdirSync(path.join(base, 'api'));
  fs.cpSync(path.join(RACINE, 'api', '_lib'), path.join(base, 'api', '_lib'), { recursive: true }); fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(base, 'node_modules'));
  fs.cpSync(path.join(RACINE, 'src'), path.join(base, 'src'), { recursive: true }); fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(base, 'package.json'));
  const muter = (f, a, b) => { const p = path.join(base, 'api', '_lib', f), s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { ko++; console.log('  ❌ mutation introuvable'); } fs.writeFileSync(p, s.replace(a, b)); };
  if (mut === 'ancien-d-abord') muter('favoris-auto.js', '(Date.parse(y.date)||0)-(Date.parse(x.date)||0)', '(Date.parse(x.date)||0)-(Date.parse(y.date)||0)');
  if (mut === 'garde-la-tete') muter('favoris-auto.js', 'if(garde.length===g.jobs.length)return false;', 'return false;');
  if (mut === 'nouveau-ne-retient-pas') muter('favoris-auto.js', '    if(plusRecentAttend)continue;', '');
  if (mut === 'ajout-derriere') muter('favoris-file.js', 'jobs:recentsDevant([...anciens,...nouveaux])', 'jobs:[...anciens,...nouveaux]');
  const A = await import(pathToFileURL(path.join(base, 'api', '_lib', 'favoris-auto.js')).href), G = await import(pathToFileURL(path.join(base, 'api', '_lib', 'favoris-file.js')).href);
  const T = Date.parse('2026-12-27T20:00:00Z'), MIN = 60000, O = 'proprio', iso = (m) => new Date(T - m * MIN).toISOString();
  const cible = (id) => ({ notificationId: id, itemId: String(1000 + Number(id.slice(1))), recipientId: String(2000 + Number(id.slice(1))), initiator: 'x' });
  const FA = await import(pathToFileURL(path.join(base, 'src', 'favorisAuto.js')).href);
  const allume = () => A.reglerAuto(null, { owner: O, reglages: { ...FA.AUTO_DEFAUT, actif: true, heureDebut: 0, heureFin: 24, attenteMin: 10, attenteMax: 60 }, confirme: true, maintenant: T - 86400000 }).data;
  const l = (id, m) => ({ id, nom: id, date: iso(m) }), trier = (d, lignes, t = T) => A.trierFavorisAuto({ lignes, d, owner: O, maintenant: t, resoudre: cible }).prets.map((x) => x.l.id).join();
  dit(trier(allume(), [l('n1', 600), l('n2', 5), l('n3', 90)]) === 'n2,n3,n1', 'automatique : le dernier favori d’abord, puis on descend', trier(allume(), [l('n1', 600), l('n2', 5), l('n3', 90)]));
  // 5.818 (Julien, 28 déc. : « il y en a un qui vient d'arriver : tu donnes priorité à celui qui vient d'arriver ») : il fait ses 20 à 60 s,
  //    les plus anciens l'ATTENDENT (avant : ils partaient pendant son attente) ; le robot le nomme, à l'heure où son attente finit.
  { const tr6 = A.trierFavorisAuto({ lignes: [l('n1', 600), l('n4', 0.1), l('n3', 90)], d: allume(), owner: O, maintenant: T, resoudre: cible });
    dit(tr6.prets.length === 0 && tr6.retenuPar === 'n4' && tr6.prochaineLigne.id === 'n4' && tr6.prochainFavori === T - 6000 + FA.attenteFavoriMs('n4') && tr6.prochainFavori - T <= 60000,
      'un favori d’il y a 6 s fait ses 20 à 60 s : les plus anciens l’attendent, c’est lui le prochain', JSON.stringify([tr6.prets.map((x) => x.l.id), tr6.retenuPar, tr6.prochainFavori - T]));
    dit(trier(allume(), [l('n1', 600), l('n4', 0.1), l('n3', 90)], T + 61000) === 'n4,n3,n1', 'son attente finie : lui d’abord, puis on redescend');
    const dj = allume(); dj.groupes[O].traites = { [cible('n4').itemId + ':' + cible('n4').recipientId]: [T - MIN, 'e'] };
    dit(trier(dj, [l('n1', 600), l('n4', 0.1), l('n3', 90)]) === 'n3,n1', 'un nouveau favori déjà traité (il ne partira pas) ne retient personne', trier(dj, [l('n1', 600), l('n4', 0.1), l('n3', 90)])); }
  { const d0 = allume(), r = A.ajouterAuto(d0, { owner: O, maintenant: T, choisi: { l: l('n1', 600), cible: cible('n1') }, message: 'x', offre: null }), d = r.data, j = d.groupes[O].jobs[0];
    dit(r.valeur.ajoute && j.le === T - 600 * MIN, 'le message posé garde l’heure de SON favori', JSON.stringify([r.valeur.etat, r.valeur.jusqua, j && j.le]));
    dit(!A.rendreAutoAncien(d, O, T + 2 * MIN) && d.groupes[O].jobs.length === 1, 'posé depuis 2 min : il part, on n’y touche pas');
    const c = JSON.parse(JSON.stringify(d)); c.groupes[O].jobs[0].offreFaite = true;
    dit(!A.rendreAutoAncien(c, O, T + 60 * MIN) && c.groupes[O].jobs.length === 1, 'son offre est déjà faite : jamais rendu, son message part');
    const v = JSON.parse(JSON.stringify(d)); v.enCours = { owner: O, id: j.id, jeton: 'j', at: T };
    dit(!A.rendreAutoAncien(v, O, T + 60 * MIN), 'une tentative en vol : jamais rendu');
    dit(A.rendreAutoAncien(d, O, T + 60 * MIN) && trier(d, [l('n1', 600), l('n2', 5)], T + 60 * MIN) === 'n2,n1', 'posé il y a 1 h, Chrome fermé : le choix se refait, le plus récent d’abord, l’ancien n’est pas perdu'); }
  { const cb = (id, m) => ({ ...cible(id), le: T - m * MIN }), lancer = (d, t) => G.lancerFile(d, { owner: O, targets: t, message: 'Bonjour', intervalleMinutes: 1, maintenant: T }).data;
    let d = lancer(allume(), [cb('n5', 30), cb('n6', 60), cb('n7', 90)]); d.groupes[O].jobs[0].etat = 'reserve';
    d = lancer(d, [cb('n8', 1), cb('n9', 70)]);
    const o = d.groupes[O].jobs.map((j) => j.notificationId).join();
    dit(o === 'n5,n8,n6,n9,n7', 'ajoutés à une série en cours : les plus récents passent devant, celui en train de partir ne bouge pas', o);
    d.groupes[O].jobs[3].offreFaite = true; d = lancer(d, [cb('n10', 0)]);
    dit(d.groupes[O].jobs.map((j) => j.notificationId).join() === 'n5,n9,n10,n8,n6,n7', 'une offre déjà faite garde la tête : son message d’abord', d.groupes[O].jobs.map((j) => j.notificationId)); }
  if (process.argv.includes('--mutation')) for (const m of ['sans-tri', 'ancien-d-abord', 'garde-la-tete', 'ajout-derriere', 'nouveau-ne-retient-pas']) { const x = require('child_process').spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' }); dit(x.status === 1 && !/introuvable/.test(x.stdout), `mutation « ${m} » ⇒ rouge`, x.stdout.slice(-200)); }
  fs.rmSync(base, { recursive: true, force: true });
  console.log(ko ? `❌ audit-favoris-ordre : ${ko} rouge(s)` : `✅ audit-favoris-ordre : ${ok} vert(s), 0 rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
