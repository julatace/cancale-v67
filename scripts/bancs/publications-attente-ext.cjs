// ════════════════════════════════════════════════════════════════════════════
//  BANC — « PUBLICATIONS EN ATTENTE » DANS LE PANNEAU DE L'EXTENSION (27 déc., lot publications)
//  Le VRAI panneau et le VRAI fond (_pont-panneau.cjs), base inventée : deux comptes, shop_sophie ouvert.
//   A1  la carte « 3 articles attendent ce compte » : Publier tout · Voir ; la liste dit le compte et l'état de chaque article ;
//   A2  « ⋯ » : le compte, l'heure, pause, monter / descendre, publier, retirer — chacun écrit dans la file ;
//   A3  la sélection : plusieurs articles changés de compte d'un coup ;
//   A4  « Publier tout » : seules les tâches de CE compte reçoivent leur départ, espacées, aucune d'un autre compte ;
//   A5  cibles ≥ 44 px, rien ne déborde, aucune erreur de page ; iPhone : aucun « Publier ».
//  `BANC_EXT=<arbre>/vinted-sync-extension` : le code d'avant ⇒ rouge. Images : 390 et 1512, clair et sombre.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const P = require('./_pont-panneau.cjs');
const { photosDessinees } = require('./_photos-dessinees.cjs');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SORTIE = arg('sortie') || path.join(process.env.BANC_CAPTURES || path.join(__dirname, 'captures'), 'publications-attente-ext');
const TAILLES = (arg('tailles') || '390,1512').split(','), THEMES = (arg('themes') || 'clair,sombre').split(',');
let ko = 0, ok = 0;
const dit = (bon, quoi, d) => { if (bon) { ok++; console.log('  ✅ ' + quoi); } else { ko++; console.log('  ❌ ' + quoi + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 500) : '')); } };
const ARBRE = { catalogs: [{ id: 5, title: 'Hommes', catalogs: [{ id: 76, title: 'Vestes', catalogs: [] }] }, { id: 1904, title: 'Femmes', catalogs: [{ id: 10, title: 'Robes', catalogs: [] }, { id: 20, title: 'Sacs', catalogs: [] }] }] };
const ART = [['31', 'Veste en jean bleue', 'veste', '#4d6d92', 42, 'M', '111'], ['32', 'Robe midi à fleurs', 'robe', '#a4574e', 25, 'M', '111'], ['33', 'Sac à main en cuir', 'sac', '#7b5a3c', 60, 'M', '111'], ['34', 'Blouson court noir', 'veste', '#2d2f33', 55, 'M', '222'], ['35', 'Robe longue verte', 'robe', '#4f7a5b', 38, '', '222'], ['36', 'Sac bandoulière beige', 'sac', '#b9a27f', 30, 'M', '']];
const LIRE = () => {
  const h = document.getElementById('vrm-badge'), r = h && h.shadowRoot; if (!r) return null;
  const s = r.querySelector('[data-fa]'); const carte = r.querySelector('.carte');
  const vis = (e) => e.getClientRects().length > 0;
  return { fa: s ? s.getAttribute('data-fa') : null, n: ((r.querySelector('[data-fa-n]') || {}).textContent || ''), carte: ((r.querySelector('[data-fa-carte]') || {}).textContent || '').trim(), dit: ((r.querySelector('[data-fa-dit]') || {}).textContent || ''),
    lignes: [...r.querySelectorAll('[data-fa-l]')].map((l) => ({ cle: l.getAttribute('data-fa-l'), etat: l.getAttribute('data-fa-etat'), t: l.querySelector('.pb-txt').innerText.replace(/\s*\n\s*/g, ' | ') })),
    gestes: [...r.querySelectorAll('[data-fa-pan] [data-fa-geste]')].map((b) => b.getAttribute('data-fa-geste')), pret: (r.querySelector('[data-pret]') || { getAttribute: () => '' }).getAttribute('data-pret'),
    petits: s ? [...s.querySelectorAll('button, select, input:not([type=checkbox]), a')].filter(vis).filter((b) => b.getBoundingClientRect().height < 44).map((b) => (b.textContent || b.className).trim().slice(0, 20) + ':' + Math.round(b.getBoundingClientRect().height)) : [],
    debord: document.documentElement.scrollWidth > innerWidth || !!(carte && carte.scrollWidth > carte.clientWidth + 1) || (s ? [...s.querySelectorAll('.pb-txt, .fa-pan, .fa-ici')].some((e) => { const a = e.getBoundingClientRect(), b = s.getBoundingClientRect(); return a.right > b.right + 1; }) : false) };
};
const attendre = async (pg, cond, max = 9000) => { const fin = Date.now() + max; let e = null; while (Date.now() < fin) { e = await pg.evaluate(LIRE).catch(() => null); if (e && cond(e)) return e; await pg.waitForTimeout(80); } return e; };
const agir = async (pg, sel, code = 'el.click()') => { const r = await pg.evaluate(({ sel, code }) => { const h = document.getElementById('vrm-badge'); const el = h.shadowRoot.querySelector(sel); if (!el) return false; new Function('el', code)(el); return true; }, { sel, code }); await pg.waitForTimeout(350); return r; };

(async () => {
  const FA = await import('file://' + path.join(P.RACINE, 'src/enAttente/fileAussi.js'));
  const cleNum = (v) => String(v).trim();
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const ph = await photosDessinees(nav, ART.map((a) => [a[0], a[2], a[3]]));
  for (const larg of TAILLES) for (const theme of THEMES) {
    const nom = `${larg} ${theme}`; console.log('— ' + nom);
    const fiches = {}, jobs = {}, lignes = { vinted_catalogue: { corps: JSON.stringify(ARBRE) } }, T0 = Date.now();
    ART.forEach(([n, titre, forme, , prix, taille, compte], i) => {
      const id = `ea${n}aaaaa`;
      fiches[id] = { id, numero: n, origine: 'en-attente', titre, description: 'Très bon état, propre, envoi soigné.', categorie: forme === 'veste' ? 'Hommes > Vestes' : forme === 'robe' ? 'Femmes > Robes' : 'Femmes > Sacs', marque: 'Sans marque', taille, etat: 'Très bon état', couleurs: ['Bleu'], colis: 'petit', prix, creeAt: new Date(T0 - i * 60000).toISOString(), depot: { photos: ['p1', 'p2'], couverture: 'p1' } };
      const d = FA.faDemande({ site: 'vinted', brouillon: id, numero: n, compte, attendre: true }, null, T0 - (10 - i) * 60000, cleNum); jobs[d.cle] = d.job;
      lignes[`studio_photos_${n}`] = { numero: n, photos: [{ id: 'p1', img: ph[n] }] };
    });
    lignes.vrm_aussi_file = { v: 1, rev: 1, jobs };
    for (const [c, t] of [[76, 0], [10, 0]]) lignes['vinted_tailles_' + c] = { v: 1, cat: c, options: [{ id: 1, t: 'S' }, { id: 2, t: 'M' }], at: new Date(T0 + t).toISOString() };
    lignes.vinted_tailles_20 = { v: 1, cat: 20, sansTaille: true, options: [] };
    const m = await P.monde({ lignes, store: { vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: Date.now() - P.J } } } });
    (m.f.lignes.main.data || m.f.lignes.main).vrm_fiches_neuves = fiches;
    const C = m.f.ctx; C.relaisSessionOwner = async () => P.OWNER; C.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() });
    const departs = []; C.faVintedTache = async (p) => { departs.push(p.job.numero + '@' + p.job.compte); return null; };
    const J = () => { const l = m.f.lignes.vrm_aussi_file; return (l.data || l).jobs; };
    const tel = larg === '390';
    const t = await P.ouvrir(nav, m, { ...(tel ? { largeur: 390, hauteur: 844, mobile: true } : { largeur: 1512, hauteur: 900 }), scheme: theme === 'sombre' ? 'dark' : 'light', url: 'https://www.vinted.fr/catalog?vrm=panneau&page=publier' });
    const photo = async (n) => { fs.mkdirSync(SORTIE, { recursive: true }); await t.pg.waitForTimeout(250); await t.pg.screenshot({ path: path.join(SORTIE, `${larg}-${theme}-${n}.png`) }); };
    try {
      let e = await attendre(t.pg, (x) => x.fa === 'ferme', 9000); if (!e || !e.fa) { await t.montrer(); e = await attendre(t.pg, (x) => !!x.fa, 6000); }
      dit(e && e.fa === 'ferme' && /3 articles attendent ce compte/.test(e.carte) && /Publier tout/.test(e.carte) && /Voir/.test(e.carte) && e.n === '6', `${nom} · A1 « 3 articles attendent ce compte » : Publier tout, Voir`, e);
      await photo('1-carte');
      await agir(t.pg, '[data-fa-voir]'); e = await attendre(t.pg, (x) => x.fa === 'liste' && x.lignes.length === 6);
      const L = (n) => ((e && e.lignes) || []).find((l) => l.cle === 'vinted:' + n) || {};
      dit(e && L(31).etat === 'accord' && /shop_sophie/.test(L(31).t) && /Attend le compte julien_kicks/.test(L(34).t) && /À compléter : la taille/.test(L(35).t) && /Choisis le compte/.test(L(36).t), `${nom} · A1 chaque article dit son compte et ce qu’il attend`, e && e.lignes);
      await photo('2-liste');
      await agir(t.pg, '[data-fa-plus="vinted:34"]'); e = await attendre(t.pg, (x) => x.gestes.length > 0);
      dit(e && ['heure', 'maintenant', 'pause', 'retirer'].every((g) => e.gestes.includes(g)) && !e.petits.length && !e.debord, `${nom} · A2 « ⋯ » : compte, heure, pause, publier, retirer ; cibles ≥ 44, rien ne déborde`, e && { g: e.gestes, p: e.petits, d: e.debord });
      await photo('3-gestes');
      await agir(t.pg, '[data-fa-pan] [data-fa-compte]', "el.value = '111'; el.dispatchEvent(new Event('change', { bubbles: true }))"); await t.pg.waitForTimeout(500);
      dit(J()['vinted:34'].compte === '111', `${nom} · A2 changer de compte : écrit dans la file`, J()['vinted:34']);
      await agir(t.pg, '[data-fa-plus="vinted:34"]'); await agir(t.pg, '[data-fa-pan] [data-fa-compte]', "el.value = '222'; el.dispatchEvent(new Event('change', { bubbles: true }))"); await t.pg.waitForTimeout(500);
      await agir(t.pg, '[data-fa-plus="vinted:33"]'); await agir(t.pg, '[data-fa-geste="monter"]'); await t.pg.waitForTimeout(500);
      e = await attendre(t.pg, (x) => x.lignes.length === 6 && x.lignes[1].cle === 'vinted:33');
      dit(e && e.lignes[1].cle === 'vinted:33', `${nom} · A2 monter : il passe devant`, e && e.lignes.map((l) => l.cle));
      await agir(t.pg, '[data-fa-geste="pause"]'); e = await attendre(t.pg, (x) => x.lignes.some((l) => l.etat === 'pause'));
      dit(J()['vinted:33'].pause === true && /En pause/.test(((e.lignes.find((l) => l.cle === 'vinted:33')) || {}).t), `${nom} · A2 pause : dite, écrite`, J()['vinted:33']);
      await agir(t.pg, '[data-fa-plus="vinted:32"]'); await agir(t.pg, '[data-fa-heure]', "const d = new Date(Date.now() + 5 * 3600000); const p = (x) => String(x).padStart(2, '0'); el.value = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); el.dispatchEvent(new Event('input', { bubbles: true }))");
      await agir(t.pg, '[data-fa-geste="heure"]'); e = await attendre(t.pg, (x) => x.lignes.some((l) => l.etat === 'heure'));
      dit(J()['vinted:32'].prog && J()['vinted:32'].prog.a > Date.now() + 4 * 3600000 && /\| Part /.test((e.lignes.find((l) => l.cle === 'vinted:32') || {}).t), `${nom} · A2 l’heure : « Part à … »`, J()['vinted:32']);
      await photo('4-apres');
      await agir(t.pg, '[data-fa-select]'); for (const n of ['35', '36']) await agir(t.pg, `[data-fa-coche="vinted:${n}"]`);
      e = await attendre(t.pg, (x) => x.gestes.length > 0); await photo('5-selection');
      await agir(t.pg, '[data-fa-pan] [data-fa-compte]', "el.value = '111'; el.dispatchEvent(new Event('change', { bubbles: true }))"); await t.pg.waitForTimeout(600);
      dit(J()['vinted:35'].compte === '111' && J()['vinted:36'].compte === '111', `${nom} · A3 deux articles changés de compte d’un coup`, { a: J()['vinted:35'].compte, b: J()['vinted:36'].compte });
      dit(!departs.length, `${nom} · A3 rien n’est parti sans « Publier »`, departs);
      e = await attendre(t.pg, (x) => /2 articles attendent/.test(x.carte)); await agir(t.pg, '[data-fa-tout]'); await t.pg.waitForTimeout(700);
      const p = Object.values(J()).filter((j) => j.prog && j.numero !== '32').map((j) => j.numero + '@' + j.compte).sort();
      dit(p.join() === '31@111,36@111' && !J()['vinted:34'].prog && departs.every((d) => /@111$/.test(d)), `${nom} · A4 « Publier tout » : les 2 prêts de CE compte, rien d’un autre`, { p, departs });
      dit(!t.erreurs.length, `${nom} · A5 aucune erreur de page`, t.erreurs);
    } catch (x) { dit(false, `${nom} · scène`, String(x && x.stack).slice(0, 400)); } finally { await t.fermer(); }
    if (tel) {   // iPhone (paquet Orion) : la liste se lit et se range, rien ne se publie
      m.f.ctx.__vrmOrionCompat = true; const r = await m.f.ctx.pbGestePanneau({ geste: 'maintenant', cles: ['vinted:34'] });
      dit(r && r.code === 'telephone' && !J()['vinted:34'].prog, `${nom} · A5 iPhone : « Publier » refusé, rien d’écrit`, r);
    }
  }
  await nav.close();
  console.log(`\n${ko ? '❌' : '✅'} banc publications-attente-ext : ${ok} verts, ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
