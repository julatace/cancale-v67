#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LE PANNEAU DE L'EXTENSION DANS LES QUATRE AUTRES LANGUES (28 déc., lot langues)
//
//  Julien : « tout doit être parfait ». Un vendeur anglais, espagnol, italien ou allemand ne doit lire AUCUN mot
//  français dans le grand panneau. Le banc REND le vrai panneau (vrm-badge.js + vrm-ui.js, l'outil vue-ext.cjs et
//  ses données INVENTÉES), navigateur réglé sur la langue, puis lit le texte VISIBLE (texte, aria-label, title,
//  placeholder) de chaque page de la barre latérale, du « ? » de chaque page et de chaque page de Paramètres :
//   F1. aucun mot de la liste « français seulement » (MOTS_FR) — hors données inventées (titres, pseudos, messages) ;
//   F2. aucune clé brute (un nom de clé de MOTS affiché tel quel) ;
//   F3. aucune espace avant « : » (la typographie française) ;
//   F4. en anglais, aucun montant écrit à la française (« 19,99 € ») ;
//   F5. en anglais et en allemand, aucun guillemet français (« … ») : “…” et „…“.
//  `--prouve` : trois mutations sur une COPIE de l'extension (un texte remis en français, le deux-points français,
//  la catégorie de dépense brute) ⇒ le banc doit être ROUGE à chaque fois.
//  Variables : LANGUES=en,es,it,de (défaut) · W=1280 (largeur ; 390 = iPhone) · CLAIR=1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { execFileSync, spawnSync } = require('child_process');
const B = __dirname, EXT0 = path.join(B, '..', '..', 'vinted-sync-extension');
const args = process.argv.slice(2);

// Les mots qu'aucune des quatre autres langues n'écrit (bornés aux mots entiers ; jamais un mot qu'une autre langue partage).
const MOTS_FR = ['tes données', 'ton compte', 'ton offre', 'à jour', 'aujourd’hui', 'réessaie', 'touche', 'ouvre', 'envoyée?s?', 'relevée?s?', 'déjà',
  'pas su', 'pas encore', 'il y a', 'par mois', 'par an', 'annonces?', 'ventes?', 'achats?', 'colis', 'bordereaux?', 'paramètres', 'réglages', 'compte vrm',
  'utilisé', 'connectée?', 'navigateur', 'avec', 'dans', 'pour', 'cette', 'toujours', 'rien', 'maintenant', 'mois', 'jours', 'heures', 'matériel',
  'emballage', 'fournitures', 'réduire', 'agrandir', 'changer', 'envoyer', 'rapport', 'reprendre', 'gestes?', 'attention', 'bloquée?s?', 'suspendue?s?'];
const RE_FR = new RegExp(`(^|[^\\p{L}_])(${MOTS_FR.join('|')})(?=$|[^\\p{L}_])`, 'iu');
// Les données INVENTÉES de vue-ext.cjs et des bancs du panneau (en français exprès : ce sont les annonces, les acheteurs et
// les messages d'un vendeur) : retirées de la ligne avant de juger (jamais la ligne entière : un mot de l'interface à côté reste jugé).
const DONNEES = [/Nike Air Max 90 blanches( \d+)?/g, /Adidas Samba OG noires( \d+)?/g, /New Balance 550 crème( \d+)?/g, /Puma Suede( bleues)?( \d+)?/g,
  /Asics Gel-Kayano 14 argent( \d+)?/g, /Veste en jean[^·\n]*/g, /Robe midi à fleurs[^·\n]*/g, /Sac bandoulière cuir[^·\n]*/g, /Pull en laine[^·\n]*/g,
  /Ensemble veste et pantalon gris/g, /Blazer croisé[^·\n]*/g, /Nike Dunk Low Panda( \d+)?/g, /Salomon XT-6( \d+)?/g, /Bonjour[^\n]*/g, /Merci[^\n]*/g,
  /« [^»]*»/g, /“[^”]*”/g, /\b[\w.]*(acheteu[rs]e?|sophie|membre|compte_achats|achat_kops)[\w.]*/gi, /Trois ventes proches[^\n]*/g, /Portées[^\n]*/g,
  /Très bon état[^\n]*/g, /Envoi soigné[^\n]*/g, /Commande (en préparation|livrée|annulée)[^\n]*/g, /Achat réalisé avec succès/g, /Transaction suspendue[^\n]*/g,
  /Litige en cours/g, /Retour initié/g, /Rembours\S*/g, /remise en main propre/g, /pas envoyer avant[^\n]*/g, /(Tabac|Relais Pickup|Pressing|Épicerie|Librairie|Consigne|Superette|SUPERETTE|ACCUEIL SUPER U|Laverie)[^·\n]*/g,
  /\d+,? (rue|RUE|Rue|place|Place)[^·\n]*/g, /(Place du Marche|Vannes|Rennes|Vitré|Pontivy|Saint-Malo|Cesson-Sévigné|Sézane|Longchamp)[^·\n]*/g,
  /Enveloppes et cartons|Imprimante[^·\n]*/g, /sophie@exemple\.fr/g];

function charger(ext) {
  const ctx = { navigator: { language: 'fr' }, chrome: { i18n: { getUILanguage: () => 'fr' } }, document: { createElement: () => ({ setAttribute() {}, appendChild() {} }) } };
  ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ext, 'vrm-ui.js'), 'utf8'), ctx);
  return new Set(Object.keys(ctx.VRM_UI.MOTS).filter((k) => k.includes('_')));
}

// vue-ext.cjs, réglé sur la langue (contexte du navigateur) et lu page par page : seulement du texte, aucune capture.
function outil() {
  let s = fs.readFileSync(path.join(B, 'outils', 'vue-ext.cjs'), 'utf8');
  const a = "const GP = fs.readFileSync(path.join(B, 'grand-panneau.cjs'), 'utf8').replace(";
  const b = "  for (const p of (quoi || 'accueil,favoris,annonces,ventes,achats,messages,";
  if (!s.includes(a) || !s.includes(b)) throw new Error('vue-ext.cjs a changé : le banc ne sait plus le régler');
  s = s.replace(a, a + `"colorScheme: scheme,", "colorScheme: scheme, locale: process.env.LOCALE || 'fr-FR',").replace(`);
  const lireTout = `
  if (process.env.TEXTES_LANGUE) {
    const DUMP = () => { const r = document.getElementById('vrm-badge').shadowRoot; const o = []; const vis = (e) => { const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return b.width > 0 && b.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
      const w = (n) => { for (const c of n.childNodes) { if (c.nodeType === 3) { const t = c.textContent.trim(); if (t && c.parentElement && vis(c.parentElement)) o.push(t); } else if (c.nodeType === 1) { if (!vis(c)) continue; for (const a of ['aria-label', 'title', 'placeholder']) { const v = c.getAttribute(a); if (v) o.push(v); } w(c); } } }; w(r); return o.join('\\n'); };
    const navs = () => R(() => document.getElementById('vrm-badge').shadowRoot.querySelectorAll('.side6 .nav6').length);
    const clic = (i) => R((i) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelectorAll('.side6 .nav6')[i]; if (b) b.click(); }, i);
    const aide = () => R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const q = [...r.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || '').length && b.innerText.trim() === '?'); if (q) q.click(); return !!q; });
    const N = await navs(), sortie = {};
    for (let i = 0; i < N; i++) { await clic(i); await t.pg.waitForTimeout(500); sortie['page-' + i] = await R(DUMP);
      if (await aide()) { await t.pg.waitForTimeout(350); sortie['aide-' + i] = await R(DUMP); await aide(); await t.pg.waitForTimeout(150); } }
    const reglages = async () => { await clic(N - 2); await t.pg.waitForTimeout(400); };
    await reglages(); const nr = await R(() => document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-par-groupe] button').length);
    for (let i = 0; i < nr; i++) { await reglages(); await R((i) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-par-groupe] button')[i]; if (b) b.click(); }, i); await t.pg.waitForTimeout(500); sortie['reglage-' + i] = await R(DUMP); }
    fs.writeFileSync(path.join(dos, 'textes.json'), JSON.stringify({ navs: N, reglages: nr, pages: sortie, erreurs: err }));
    await nav.close(); return; }
`;
  return s.replace(b, lireTout + b);
}

// Sous une machine chargée, un rendu peut manquer son délai : un second essai, puis rouge (jamais vert sans lecture).
function rendre(ext, langue) { try { return rendre1(ext, langue); } catch (e) { console.log(`  (${langue} : second essai — ${String(e.message).slice(0, 120)})`); return rendre1(ext, langue); } }
function rendre1(ext, langue) {
  const f = path.join(B, 'outils', `.vue-ext-langues-${process.pid}.cjs`), dos = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-langues-'));
  fs.writeFileSync(f, outil());
  try {
    const r = spawnSync(process.execPath, [f, dos], { env: Object.assign({}, process.env, { TEXTES_LANGUE: '1', LOCALE: langue + '-' + langue.toUpperCase(), W: process.env.W || '1280', BANC_EXT: ext }), encoding: 'utf8', timeout: 900000 });
    const j = path.join(dos, 'textes.json');
    if (!fs.existsSync(j)) throw new Error('le panneau n’a pas été lu (' + langue + ') : ' + String(r.stdout || '').slice(-400) + String(r.stderr || '').slice(-400));
    return JSON.parse(fs.readFileSync(j, 'utf8'));
  } finally { try { fs.unlinkSync(f); } catch (_) {} fs.rmSync(dos, { recursive: true, force: true }); }
}

function juger(ext, langues) {
  const cles = charger(ext), defauts = [];
  let lues = 0;
  for (const l of langues) {
    const t = rendre(ext, l);
    if (t.navs < 10) defauts.push(`${l} · le panneau n’a que ${t.navs} pages`);
    if (t.erreurs && t.erreurs.length) defauts.push(`${l} · erreur de page : ${t.erreurs[0]}`);
    for (const [page, texte] of Object.entries(t.pages)) for (const ligne0 of String(texte).split('\n')) {
      lues++;
      let ligne = ligne0; for (const d of DONNEES) ligne = ligne.replace(d, ' ');
      const m = RE_FR.exec(ligne);
      if (m) defauts.push(`${l} · ${page} · F1 mot français « ${m[2]} » : ${ligne0.slice(0, 140)}`);
      for (const mot of ligne.split(/[^\w]+/)) if (mot.includes('_') && cles.has(mot)) defauts.push(`${l} · ${page} · F2 clé brute « ${mot} »`);
      if (/\S [:](\s|$)/.test(ligne) && !/\d [:] \d/.test(ligne)) defauts.push(`${l} · ${page} · F3 espace avant « : » : ${ligne0.slice(0, 140)}`);
      if ((l === 'en' || l === 'de') && /[«»]/.test(ligne0)) defauts.push(`${l} · ${page} · F5 guillemets français : ${ligne0.slice(0, 140)}`);
      if (l === 'en' && /\d,\d\d\s?€/.test(ligne)) defauts.push(`${l} · ${page} · F4 montant à la française : ${ligne0.slice(0, 140)}`);
    }
    console.log(`  ${l} : ${Object.keys(t.pages).length} vues lues (${t.navs} pages, ${t.reglages} réglages)`);
  }
  return { defauts: [...new Set(defauts)], lues };
}

// ── Mutations : sur une COPIE de l'extension, jamais sur le dépôt ──
const MUTATIONS = {
  texte: ['vrm-ui.js', 'en: "Your data", es: "Tus datos"', 'en: "Tes données", es: "Tus datos"'],
  deuxpoints: ['vrm-ui.js', "dp: { fr: ' : ', en: ': ',", "dp: { fr: ' : ', en: ' : ',"],
  categorie: ['vrm-gestion.js', "catD(k.slice(1))", "k.slice(1)"],
};
if (args.includes('--prouve')) {
  let rates = 0;
  for (const [nom, [f, a, b]] of Object.entries(MUTATIONS)) {
    const copie = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-ext-mut-'));
    try {
      fs.cpSync(EXT0, copie, { recursive: true });
      const s = fs.readFileSync(path.join(copie, f), 'utf8');
      if (!s.includes(a)) { console.log(`❌ mutation ${nom} introuvable`); rates++; continue; }
      fs.writeFileSync(path.join(copie, f), s.split(a).join(b));
      const { defauts } = juger(copie, ['en']);
      const rouge = defauts.length > 0;
      console.log(`${rouge ? '✅' : '❌'} mutation ${nom} ⇒ ${rouge ? 'rouge (' + defauts[0].slice(0, 120) + ')' : 'RESTE VERT'}`);
      if (!rouge) rates++;
    } finally { fs.rmSync(copie, { recursive: true, force: true }); }
  }
  console.log(rates ? `\n❌ ${rates} mutation(s) non détectée(s)` : `\n✅ ${Object.keys(MUTATIONS).length}/${Object.keys(MUTATIONS).length} mutations détectées`);
  process.exit(rates ? 1 : 0);
}

const langues = String(process.env.LANGUES || 'en,es,it,de').split(',').map((x) => x.trim()).filter((x) => ['en', 'es', 'it', 'de'].includes(x));
console.log(`Le panneau en ${langues.join(', ')} (largeur ${process.env.W || 1280}) :`);
// PANNEAU_EXT=<dossier> : juger une AUTRE extension (l'arbre d'avant, pour prouver que le banc échoue sur le code d'avant).
const { defauts, lues } = juger(process.env.PANNEAU_EXT ? path.resolve(process.env.PANNEAU_EXT) : EXT0, langues);
const MAX = process.env.TOUT ? Infinity : 60;   // TOUT=1 : chaque défaut
for (const d of defauts.slice(0, MAX)) console.log('  ❌ ' + d);
if (defauts.length > MAX) console.log(`  … et ${defauts.length - 60} autres`);
console.log(defauts.length ? `\n❌ panneau-langues : ${defauts.length} défaut(s) sur ${lues} lignes lues` : `\n✅ panneau-langues : aucun mot français, aucune clé brute, ${lues} lignes lues`);
process.exit(defauts.length ? 1 : 0);
