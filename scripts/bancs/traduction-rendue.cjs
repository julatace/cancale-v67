// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA TRADUCTION RENDUE » (17 déc., audit des traductions — docs/audits/2026-12-17-traductions.md, S1-6).
//
//  Mesuré le 17 déc. : le dictionnaire était complet et les audits verts, mais chaque langue montrait 300 à 470
//  textes FRANÇAIS à l'écran (titres en dur, modules .js qui fabriquent des phrases, propriétés `l=` / `desc=`,
//  formats). Les gardes lisaient le CODE ; celui-ci lit l'ÉCRAN RENDU, dans chaque langue.
//
//  Pour chaque langue (en, es, it, de) et chaque écran principal (Aujourd'hui, la semaine, Annonces et ses quatre
//  sites, Ventes, Achats, Messages, E-mails, Argent, Paramètres et CHAQUE sous-page, lues dans la page), à 390 px
//  tactile en sombre (et quelques écrans à 1512) :
//    · tous les textes visibles, plus `placeholder`, `aria-label`, `title` ;
//    · un texte est FRANÇAIS s'il est égal à une valeur du dictionnaire français dont la traduction diffère, ou si
//      ses mots sont du français que la langue cible n'emploie jamais (lexique DÉDUIT des dictionnaires : les mots
//      des valeurs françaises absents des valeurs de la langue cible et de l'anglais) ;
//    · les DONNÉES inventées de la base (titres, pseudos, états Vinted, objets d'e-mails) sont écartées.
//  Le compte de textes français distincts, écran par écran, ne peut que BAISSER : plafonds dans
//  `scripts/traduction-rendue-plafonds.json` (un écran qui monte ⇒ rouge ; `TRAD_RELEVER=1` réécrit les plafonds :
//  chaque écran garde le PLUS PETIT de l'ancien plafond et de la mesure — le cliquet ne fait que descendre ; un écran sans
//  plafond vaut 0). Un écran pas joignable est dit, jamais
//  compté vert.
//
//  Réglages : `LANGUES=en,es,it,de` · `LARGEURS=390` (1512 : les écrans marqués `ordi`) · `ECRANS=journee,param*` ·
//  `SOUSPAGES=non` · `SHOTS=<dossier>` (une capture par écran, à REGARDER) · `BANC_DIST=<dist>` (juger un autre arbre :
//  celui d'avant doit être ROUGE) · `TRAD_DETAIL=n` (exemples par écran) · `TRAD_JSON=<fichier>` (les textes relevés).
//  Mutation : `MUTATION=titre` pose un titre « Achats » en français dans l'écran ⇒ rouge.
//  Base INVENTÉE (dépôt public) : la base légère de design-passe (3 comptes, ~40 annonces). Garde réseau : rien ne sort.
//  `BANC_DESIGN_V2=defaut` est posé ici (le DOM d'aujourd'hui, pas celui d'avant le 17 nov.).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const { fabriquer } = require('./_base-volume.cjs');
const { pasVersReglage } = require('./_reglages-compat.cjs');

const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LANGUES = liste('LANGUES', 'en,es,it,de');
const LARGEURS = liste('LARGEURS', '390').map(Number);
const VOULUS = liste('ECRANS', '');
const SOUSPAGES = process.env.SOUSPAGES !== 'non';
const SHOTS = process.env.SHOTS || '';
const DETAIL = Number(process.env.TRAD_DETAIL || 4);
const MUT = process.env.MUTATION || '';
const RELEVER = process.env.TRAD_RELEVER === '1';
const PLAFONDS_F = path.join(__dirname, '..', 'traduction-rendue-plafonds.json');   // hors de scripts/bancs/ (aucun .json n'y est commité : audit-bancs)
const RACINE = path.join(__dirname, '..', '..');

const ECRANS = [
  { id: 'journee', etapes: [{ aller: '?tab=journee' }], ordi: true },
  { id: 'semaine', etapes: [{ aller: '?tab=semaine' }], ordi: true },
  { id: 'annonces', etapes: [{ aller: '?tab=annonces&site=vinted' }], ordi: true },
  { id: 'annonces-leboncoin', etapes: [{ aller: '?tab=annonces&site=leboncoin' }] },
  { id: 'annonces-ebay', etapes: [{ aller: '?tab=annonces&site=ebay' }] },
  { id: 'annonces-vestiaire', etapes: [{ aller: '?tab=annonces&site=vestiaire' }] },
  { id: 'ventes', etapes: [{ aller: '?tab=ventes' }], ordi: true },
  { id: 'achats', etapes: [{ aller: '?tab=achats' }], ordi: true },
  { id: 'messages', etapes: [{ aller: '?tab=messages' }] },
  { id: 'emails', etapes: [{ aller: '?tab=emails' }] },
  { id: 'argent', etapes: [{ aller: '?tab=argent' }], ordi: true },
  { id: 'parametres', etapes: [{ aller: '?tab=settings' }, { reglage: '@racine' }] },
];

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && det ? ' — ' + String(det).slice(0, 700) : ''}`); };

// ── Les dictionnaires et le lexique ──────────────────────────────────────────
const norm = (s) => String(s).replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/[’]/g, "'").replace(/\s+/g, ' ').trim();
const valeurs = (v) => (v && typeof v === 'object' ? Object.values(v).filter((x) => typeof x === 'string') : typeof v === 'string' ? [v] : []);
const mots = (s) => (norm(s).toLowerCase().match(/[a-zà-ÿœæ]+(?:'[a-zà-ÿœæ]+)?/g) || []);
async function dico(l) {
  const imp = async (n) => (await import('file://' + path.join(RACINE, 'src', 'i18n', 'langues', n))).default || {};
  return { ...(await imp(`${l}-accueil.js`)), ...(await imp(`${l}.js`)) };
}
async function preparer() {
  const fr = await dico('fr'); const en = await dico('en');
  const par = {};
  for (const l of LANGUES) {
    const d = l === 'en' ? en : await dico(l);
    const exacts = new Set(); const gabarits = [];
    const motsCible = new Set();
    for (const v of Object.values(d)) for (const s of valeurs(v)) for (const m of mots(s)) motsCible.add(m);
    // les mots que la langue cible emploie VRAIMENT (5 fois au moins dans ses valeurs : « mails » en espagnol, pas « achats »
    // cité deux fois comme nom d'écran français)
    const freq = new Map(); for (const v of Object.values(d)) for (const s of valeurs(v)) for (const m of mots(s)) freq.set(m, (freq.get(m) || 0) + 1);
    const motsLangue = new Set([...freq].filter(([, n]) => n >= 5).map(([m]) => m));
    for (const v of Object.values(en)) for (const s of valeurs(v)) for (const m of mots(s)) motsCible.add(m);
    const motsFr = new Map();
    for (const [k, v] of Object.entries(fr)) {
      const fv = valeurs(v), tv = valeurs(d[k]);
      for (const s of fv) for (const m of mots(s)) motsFr.set(m, (motsFr.get(m) || 0) + 1);
      fv.forEach((s, i) => {
        const n = norm(s); if (n.length < 3 || !/[a-zà-ÿ]{2}/i.test(n)) return;
        if (tv.some((t) => norm(t) === n)) return;   // la langue garde le même mot (« Messages », « Vinted ») : pas du français
        if (/\{\w+\}/.test(n)) { const morceaux = n.split(/\{\w+\}/); if (morceaux.join('').replace(/[^a-zà-ÿ]/gi, '').length >= 6) { const re = new RegExp('^' + morceaux.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.{1,40}?') + '$', 'i'); re.mots = mots(morceaux.join(' ')); gabarits.push(re); } }
        else exacts.add(n);
      });
    }
    // Les mots FRANÇAIS : dans les valeurs françaises, jamais dans celles de la langue cible ni de l'anglais, 4 lettres
    // au moins (« le », « de », « la » existent en espagnol, italien… : ils ne jugent rien seuls).
    const lexique = new Set([...motsFr.keys()].filter((m) => m.length >= 4 && !motsCible.has(m)));
    // Ce que la langue cible écrit elle-même (« Messages · 9 » est aussi de l'anglais) : jamais compté français.
    const cibleExacts = new Set(), cibleGabarits = [];
    for (const v of Object.values(d)) for (const s of valeurs(v)) { const n = norm(s); if (/\{\w+\}/.test(n)) { const m = n.split(/\{\w+\}/); if (m.join('').replace(/[^a-zà-ÿ]/gi, '').length >= 3) cibleGabarits.push(new RegExp('^' + m.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.{1,40}?') + '$', 'i')); } else cibleExacts.add(n); }
    par[l] = { exacts, gabarits, lexique, cibleExacts, cibleGabarits, motsLangue };
  }
  return par;
}
// LA LISTE BLANCHE : ce qui reste en français À DESSEIN, chacun avec sa raison. Rien d'autre n'est écarté (les données
// inventées de la base mises à part). Un texte ajouté ici se justifie : nom propre, texte légal, nom d'une langue.
const LISTE_BLANCHE = {
  'Français': 'le sélecteur de langue nomme chaque langue DANS sa langue (pour qui ne lit pas la langue courante)',
  'English': 'idem', 'Español': 'idem', 'Italiano': 'idem', 'Deutsch': 'idem',
};
const NOMS_LANGUES = new Set(Object.keys(LISTE_BLANCHE));
function francais(texte, D, donnees) {
  const n = norm(texte);
  if (n.length < 3 || !/[a-zà-ÿ]{3}/i.test(n)) return false;
  if (donnees.has(n) || donnees.has(n.toLowerCase())) return false;
  if (NOMS_LANGUES.has(n)) return false;   // LISTE_BLANCHE (raison écrite à côté de chaque texte)
  if (D.cibleExacts.has(n)) return false;
  // un texte dont chaque mot est un mot que la langue cible écrit elle-même (« e-mails » en espagnol) n'est pas du français
  { const ms = mots(n); if (ms.length && ms.length <= 3 && ms.every((m) => D.motsLangue.has(m))) return false; }
  if (D.exacts.has(n)) return true;
  const court = n.length <= 160;
  // un gabarit dont les mots fixes sont tous des mots des DONNÉES (« {titre} taille {taille} ») ne juge rien
  if (court && D.gabarits.some((re) => re.test(n) && re.mots.some((m) => !donnees.mots.has(m)))) return !D.cibleGabarits.some((re) => re.test(n));
  const ms = mots(n); if (!ms.length) return false;
  const fr = ms.filter((m) => D.lexique.has(m) && !donnees.mots.has(m));
  return fr.length >= 2 || (fr.length === 1 && ms.length <= 3) || (fr.length && fr.length / ms.length >= 0.34);
}

// ── La base inventée : légère + colis au point relais ────────────────────────
function base(l) {
  const b = P.base();
  const ch = fabriquer({ comptes: 3, qr: true }).rows.filter((r) => /^email_track_chronopost_/.test(r.id));
  b.rows.push(...ch.slice(0, 12));
  b.main[0].data.vrm_langue = l;
  return b;
}
// Les textes des DONNÉES (titres, pseudos, états, objets d'e-mails…) : jamais jugés.
function textesDonnees(b) {
  const out = new Set();
  const marche = (v) => { if (typeof v === 'string') { const n = norm(v); if (n.length >= 3 && n.length < 300) { out.add(n); out.add(n.toLowerCase()); } } else if (Array.isArray(v)) v.forEach(marche); else if (v && typeof v === 'object') Object.values(v).forEach(marche); };
  marche(b.rows); marche(b.accounts || []);
  // les MOTS des données (« taille » d'un titre « Nike samba taille 37 ») ne jugent rien non plus
  out.mots = new Set(); for (const t of out) for (const m of mots(t)) out.mots.add(m);
  return out;
}

// ── Dans la page ─────────────────────────────────────────────────────────────
// MUTATION=titre : un titre français (« Achats », le défaut de S1-1) posé dans l'écran, juste avant la lecture ⇒ rouge.
function muterTitre() {
  const h = document.createElement('h2'); h.textContent = 'Achats'; h.setAttribute('data-banc-mutation', '');
  (document.querySelector('.vrm-main') || document.body).prepend(h);
}
function collecter() {
  const out = new Set();
  const vis = (e) => { if (!e || !e.getClientRects().length) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05; };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = n.nodeValue && n.nodeValue.trim(); if (!t) continue;
    const e = n.parentElement; if (!e || e.closest('script, style, noscript, [translate="no"], [aria-hidden="true"], [data-banc-ignorer]')) continue;
    if (!vis(e)) continue;
    const r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight * 3) continue;
    out.add(t);
  }
  for (const e of document.querySelectorAll('[placeholder], [aria-label], [title]')) {
    if (!vis(e) || e.closest('[translate="no"]')) continue;
    for (const a of ['placeholder', 'aria-label', 'title']) { const v = e.getAttribute(a); if (v && v.trim()) out.add(v.trim()); }
  }
  return [...out];
}
async function jouer(o, etapes) {
  const pg = o.pg;
  for (const e of etapes) {
    if (e.aller) { await pg.evaluate((q) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: q })), e.aller); await pg.waitForTimeout(1300); }
    else if (e.reglage) { for (let i = 0; i < 6; i++) { const r = await pg.evaluate(pasVersReglage, e.reglage).catch(() => 'rien'); if (r !== 'retour' && r !== 'categorie') break; await pg.waitForTimeout(300); } await pg.waitForTimeout(500); }
    else if (e.clic) {
      const l = pg.locator(e.clic).locator('visible=true').first();
      try { await l.waitFor({ state: 'visible', timeout: 5000 }); await l.scrollIntoViewIfNeeded({ timeout: 1500 }).catch(() => {}); if (o.tel) await l.tap({ timeout: 2500 }); else await l.click({ timeout: 2500 }); } catch (_) { return false; }
      await pg.waitForTimeout(900);
    }
  }
  return true;
}
async function sousPages(o) {
  const pg = o.pg; const out = [];
  await jouer(o, [{ aller: '?tab=settings' }, { reglage: '@racine' }]);
  const cats = await pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-categorie-ouvrir]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-categorie-ouvrir')))]).catch(() => []);
  for (const cat of cats) {
    out.push({ id: 'param-cat-' + cat, etapes: [{ aller: '?tab=settings' }, { reglage: '@racine' }, { clic: `[data-categorie-ouvrir="${cat}"]` }] });
    await jouer(o, [{ aller: '?tab=settings' }, { reglage: '@racine' }, { clic: `[data-categorie-ouvrir="${cat}"]` }]);
    const sous = await pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-sous-ouvrir]')].filter((e) => e.getClientRects().length && !e.disabled).map((e) => e.getAttribute('data-sous-ouvrir')))]).catch(() => []);
    for (const s of sous) out.push({ id: 'param-' + s, etapes: [{ aller: '?tab=settings' }, { reglage: s }, { clic: `[data-sous-ouvrir="${s}"]` }] });
  }
  const vus = new Set(); return out.filter((e) => !vus.has(e.id) && vus.add(e.id));
}
const voulu = (id) => !VOULUS.length || VOULUS.some((v) => (v.endsWith('*') ? id.startsWith(v.slice(0, -1)) : id === v));

(async () => {
  const D = await preparer();
  // Sans le fichier des plafonds, le banc est ROUGE (jamais un vert faute de mesure) ; un écran sans plafond vaut 0 (le cliquet tend vers 0).
  const plafonds = (() => { try { return JSON.parse(fs.readFileSync(PLAFONDS_F, 'utf8')); } catch (_) { return null; } })();
  if (!plafonds && !RELEVER) { console.log('❌ ' + path.relative(RACINE, PLAFONDS_F) + ' illisible : aucun plafond, rien n\'est jugé'); process.exit(1); }
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const mesures = {}; const releves = {};
  for (const l of LANGUES) for (const W of LARGEURS) {
    const tel = W < 600, cle = `${l}-${W}`;
    const b = base(l); const donnees = textesDonnees(b);
    let o = null;
    const ouvrir = async () => {
      if (o) await o.pg.context().close().catch(() => {});
      o = await P.ouvrir(nav, { W, sombre: true, b, url: '/manifest.webmanifest', ls: { vrm_langue: JSON.stringify(l) } });
      o.tel = tel; o.pg.on('dialog', (d) => d.dismiss().catch(() => {}));
      await o.pg.evaluate(() => { try { sessionStorage.setItem('banc_defaut_v2', '1'); localStorage.removeItem('vrm_design_v2'); localStorage.removeItem('vrm_style'); } catch (_) {} });
      await o.pg.goto(`http://localhost:${P.PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
      await P.pret(o.pg);
    };
    await ouvrir();
    let ecrans = ECRANS.filter((e) => (tel || e.ordi));
    if (tel && SOUSPAGES && (!VOULUS.length || VOULUS.some((v) => v.startsWith('param-')))) ecrans = ecrans.concat(await sousPages(o));
    ecrans = ecrans.filter((e) => voulu(e.id));
    mesures[cle] = {}; releves[cle] = {};
    for (const e of ecrans) {
      // Un écran figé (une page tuée faute de mémoire) ne fige pas le banc : passé 60 s, « pas joignable », page rouverte.
      const delai = (p) => { let t; return Promise.race([p, new Promise((r) => { t = setTimeout(() => r(null), 60000); })]).finally(() => clearTimeout(t)); };
      let lu = null;
      try { lu = await delai((async () => { if (!(await jouer(o, e.etapes))) return null; return { lang: await o.pg.evaluate(() => document.documentElement.lang).catch(() => ''), textes: await (MUT === 'titre' ? o.pg.evaluate(muterTitre).catch(() => {}) : Promise.resolve()).then(() => o.pg.evaluate(collecter)).catch(() => []) }; })()); } catch (_) { lu = null; }
      if (!lu) { console.log(`   ${cle} ${e.id} : pas joignable (dit, pas compté)`); await ouvrir(); continue; }
      const { lang, textes } = lu;
      const fr = [...new Set(textes.filter((t) => francais(t, D[l], donnees)).map(norm))];
      mesures[cle][e.id] = fr.length; releves[cle][e.id] = fr;
      const pl = plafonds && plafonds[cle] && plafonds[cle][e.id] != null ? plafonds[cle][e.id] : 0;
      const bon = lang === l && fr.length <= pl;
      console.log(`${bon ? '✅' : '❌'} ${cle} ${e.id} — ${fr.length} texte(s) français${pl != null ? ` (plafond ${pl})` : ''}${lang !== l ? ` · <html lang="${lang}">` : ''}${fr.length ? ' : « ' + fr.slice(0, DETAIL).join(' » · « ').slice(0, 400) + ' »' : ''}`);
      if (!RELEVER) { if (bon) ok++; else ko++; }
      if (SHOTS) { const dos = path.join(SHOTS, cle); fs.mkdirSync(dos, { recursive: true }); await o.pg.screenshot({ path: path.join(dos, e.id + '.jpg'), type: 'jpeg', quality: 70 }).catch(() => {}); }
    }
    if (o) await o.pg.context().close().catch(() => {});
  }
  await nav.close(); P.srv.close();
  const total = (c) => Object.values(mesures[c] || {}).reduce((a, x) => a + x, 0);
  console.log('\nTextes français distincts, par écran additionnés :');
  for (const c of Object.keys(mesures)) console.log(`  ${c} : ${total(c)} sur ${Object.keys(mesures[c]).length} écrans`);
  if (process.env.TRAD_JSON) fs.writeFileSync(process.env.TRAD_JSON, JSON.stringify({ mesures, releves }, null, 1));
  if (RELEVER) {
    // Le cliquet ne fait que DESCENDRE : un écran garde le plus petit des deux (TRAD_FORCER=1 pour vouloir monter, dit dans le commit).
    const P0 = plafonds || {}; const force = process.env.TRAD_FORCER === '1';
    for (const c of Object.keys(mesures)) { P0[c] = { ...(P0[c] || {}) }; for (const [id, n] of Object.entries(mesures[c])) P0[c][id] = force || P0[c][id] == null ? n : Math.min(P0[c][id], n); }
    fs.writeFileSync(PLAFONDS_F, JSON.stringify(P0, null, 1) + '\n');
    console.log('plafonds réécrits : ' + path.relative(RACINE, PLAFONDS_F));
    process.exit(0);
  }
  // Un plafond sans mesure (écran devenu injoignable) est DIT : on ne l'efface pas en silence.
  for (const c of Object.keys(mesures)) for (const id of Object.keys(plafonds[c] || {})) if (voulu(id) && mesures[c][id] == null) console.log(`   ⚠️ ${c} ${id} : plafond posé mais écran pas mesuré`);
  console.log(`\n${ko ? '❌' : '✅'} traduction rendue : ${ok} écran(s) dans leur plafond, ${ko} au-dessus`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
