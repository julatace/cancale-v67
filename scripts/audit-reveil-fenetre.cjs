#!/usr/bin/env node
// Audit du 29 déc. — LE RÉVEIL DIT LA VRAIE FENÊTRE (api/_lib/reveil-calme.js).
// Julien : « c'est marqué ce qui s'est passé pendant ta nuit, j'ai eu 4 codes de retrait, mais ils sont arrivés
// pendant la journée d'hier, pas pendant la nuit, donc c'est pas vrai ». Le récapitulatif du réveil titrait
// « Cette nuit : n notifications » sur toute entrée `calme`, même née l'après-midi (attente du résumé vidée la
// nuit, jour calme, e-mail traité en retard).
// Ce banc EXÉCUTE la vraie règle (`resumeReveil`) et le vrai journal (`ajouterEntree`) avec des entrées datées :
// hier 14 h 00, hier 23 h 30, aujourd'hui 3 h 00, et une sans heure (Paris, heures calmes 22 h → 8 h, réveil 8 h 20).
//   F1 nuit seule (23 h 30 + 3 h 00 + sans heure) : « Cette nuit : 2 notifications » — la sans-heure n'est pas comptée ;
//   F2 avec 14 h 00 : jamais « Cette nuit » ; « Depuis hier 14 h 00 : 3 notifications », et la fenêtre dite contient
//      CHAQUE entrée comptée (le début dit ≤ la plus ancienne) ;
//   F3 un e-mail de 14 h 00 rangé à 2 h 00 (traité en retard) : son heure est celle de l'E-MAIL (`fait`) ;
//   F4 une `quand` dans le futur de son rangement n'est pas crue (l'heure de rangement reste) ;
//   F5 heures calmes de l'après-midi : « Pendant tes heures calmes », jamais « Cette nuit » ;
//   F6 un week-end : « Depuis sam. 9 h 12 » (le jour dit) ;
//   F7 nuit du changement d'heure (29 mars) : 22 h 30 la veille reste « Cette nuit » ;
//   F8 le journal garde `quand` (l'heure de l'e-mail) et refuse une `quand` dans le futur.
// Données inventées (dépôt public). Mutation : `--muter` (la fenêtre n'est plus jugée) doit finir en rouge.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const R = path.join(__dirname, '..');
const MUTER = process.argv.includes('--muter');
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };

(async () => {
  // La mutation se pose dans une COPIE voisine (mêmes imports), effacée à la fin : le disque reste léger.
  let fichierRegle = path.join(R, 'api/_lib/reveil-calme.js'), copie = null;
  if (MUTER) {
    const s = fs.readFileSync(fichierRegle, 'utf8');
    const m = s.replace('if (fait < nuitDebut)', 'if (false)');
    if (m === s) { console.log('❌ mutation introuvable'); process.exit(1); }
    copie = path.join(R, 'api/_lib', `.reveil-calme-mute-${process.pid}.js`);
    fs.writeFileSync(copie, m); fichierRegle = copie;
    process.on('exit', () => { try { fs.unlinkSync(copie); } catch (_) {} });
  }
  const RC = await import('file://' + fichierRegle);
  const J = await import('file://' + path.join(R, 'api/_lib/journal-notifs.js'));
  const iso = (t) => new Date(t).toISOString();
  // Mardi 29 déc. 2026, 8 h 20 à Paris (UTC+1).
  const t0 = Date.parse('2026-12-29T07:20:00Z');
  const prefs = { calme: { actif: true, debut: '22:00', fin: '08:00' } };
  const H14 = Date.parse('2026-12-28T13:00:00Z'), H2330 = Date.parse('2026-12-28T22:30:00Z'), H3 = Date.parse('2026-12-29T02:00:00Z');
  const e = (seq, at, extra = {}) => ({ seq, famille: 'arrives', cat: 'colis', titre: 'Ton colis t’attend', texte: 'code', url: '/?tab=achats', etat: 'calme', ...(at == null ? {} : { at: iso(at) }), ...extra });
  const sansHeure = e(9, null);
  const nb = (r) => (/(\d+) notifications?$/.exec(r.title || '') || [])[1];

  {
    const r = RC.resumeReveil({ prefs, journal: { entrees: [e(2, H2330), e(3, H3), sansHeure] }, lu: {}, dejaJour: null, maintenant: t0 });
    dit(r.envoyer && r.n === 2 && r.title === 'Cette nuit : 2 notifications', 'F1 23 h 30 + 3 h 00 + une sans heure : « Cette nuit : 2 notifications » (la sans-heure n’est pas comptée)', JSON.stringify(r));
  }
  {
    const r = RC.resumeReveil({ prefs, journal: { entrees: [e(1, H14), e(2, H2330), e(3, H3), sansHeure] }, lu: {}, dejaJour: null, maintenant: t0 });
    dit(r.envoyer && !/nuit/i.test(r.title || ''), 'F2 un code de 14 h 00 hier : le titre ne dit JAMAIS « cette nuit »', r.title);
    dit(r.title === 'À ton réveil : 3 notifications' && r.n === 3 && nb(r) === '3' && /\(1 hier\)/.test(r.body || '') && Date.parse(r.depuis) === H14, 'F2 « À ton réveil : 3 notifications », « (1 hier) », `depuis` = 14 h 00 — le nombre dit = les entrées datées dans la fenêtre dite', r.title);
    dit(r.depuis && Date.parse(r.depuis) <= Math.min(H14, H2330, H3), 'F2 la fenêtre dite commence au plus tard à la plus ancienne comptée', r.depuis);
  }
  {
    const tard = e(4, H3 , { fait: H14 });   // l'e-mail de 14 h 00, rangé à 3 h 00
    const r = RC.resumeReveil({ prefs, journal: { entrees: [tard, e(5, H3 + 60e3)] }, lu: {}, dejaJour: null, maintenant: t0 });
    dit(r.envoyer && r.title === 'À ton réveil : 2 notifications' && /\(1 hier\)/.test(r.body || '') && Date.parse(r.depuis) === H14, 'F3 un e-mail de 14 h 00 traité à 3 h 00 : l’heure est celle de l’E-MAIL', r.title);
  }
  {
    const futur = e(6, H3, { fait: t0 + 3600e3 });
    const r = RC.resumeReveil({ prefs, journal: { entrees: [futur, e(7, H2330)] }, lu: {}, dejaJour: null, maintenant: t0 });
    dit(r.envoyer && r.title === 'Cette nuit : 2 notifications', 'F4 une heure d’objet après son rangement n’est pas crue (l’heure de rangement reste)', r.title);
  }
  {
    const t = Date.parse('2026-12-29T14:20:00Z');   // 15 h 20 à Paris
    const p = { calme: { actif: true, debut: '13:00', fin: '15:00' } };
    const r = RC.resumeReveil({ prefs: p, journal: { entrees: [e(1, Date.parse('2026-12-29T12:30:00Z')), e(2, Date.parse('2026-12-29T13:30:00Z'))] }, lu: {}, dejaJour: null, maintenant: t });
    dit(r.envoyer && r.title === 'Pendant tes heures calmes : 2 notifications', 'F5 heures calmes de l’après-midi : « Pendant tes heures calmes », jamais « Cette nuit »', r.title);
  }
  {
    const r = RC.resumeReveil({ prefs, journal: { entrees: [e(1, Date.parse('2026-12-26T08:12:00Z')), e(2, H3)] }, lu: {}, dejaJour: null, dejaSeq: 0, maintenant: t0 });
    dit(r.envoyer && r.title === 'Pendant ta pause : 2 notifications' && Date.parse(r.depuis) === Date.parse('2026-12-26T08:12:00Z'), 'F6 gardées depuis samedi : « Pendant ta pause », `depuis` = samedi 9 h 12', r.title);
  }
  {
    const t = Date.parse('2026-03-29T06:20:00Z');   // 8 h 20 heure d'été, la nuit du changement d'heure
    const r = RC.resumeReveil({ prefs, journal: { entrees: [e(1, Date.parse('2026-03-28T21:30:00Z')), e(2, Date.parse('2026-03-29T03:00:00Z'))] }, lu: {}, dejaJour: null, maintenant: t });
    dit(r.envoyer && r.title === 'Cette nuit : 2 notifications', 'F7 nuit du changement d’heure : 22 h 30 la veille reste « Cette nuit »', r.title);
  }
  {
    const a = J.ajouterEntree(null, { cat: 'colis', titre: 'x', texte: '', url: '/', etat: 'calme', fait: H14 }, H3);
    dit(a.entree.fait === H14 && a.entree.at === iso(H3), 'F8 le journal garde l’heure de l’e-mail (`fait`) à côté de l’heure de rangement', JSON.stringify(a.entree));
    const b = J.ajouterEntree(null, { cat: 'colis', titre: 'x', texte: '', url: '/', etat: 'calme', fait: H3 + 86400e3 }, H3);
    dit(!('fait' in b.entree), 'F8 une heure d’objet dans le futur n’est pas rangée', JSON.stringify(b.entree));
  }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((err) => { console.error(err); process.exit(2); });
