// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LA GÉOMÉTRIE DE MAIN (4 déc. 2026, chantier R1 « noir partout ») — seules les COULEURS changent.
//
//  La consigne : « Les FORMES restent celles de main (rayons, tailles, espacements, mise en page) : seules les couleurs
//  changent. » Ce banc rend la MÊME base inventée (design-passe, rien de réel) avec deux builds — celui de main (la
//  référence) et celui de la branche — sur chaque écran et chacun de ses sous-onglets, et compare, élément par élément
//  (clé = chemin dans le DOM), la BOÎTE rendue (x, y, largeur, hauteur, au pixel près) et la FORME qui ne se voit pas dans
//  la boîte (rayons des coins, épaisseur des bordures). Une différence ⇒ rouge, avec l'élément, l'avant et l'après.
//
//  Le bruit (horloge, liste virtualisée, image arrivée tard) : main est rendu DEUX fois ; ce qui diffère entre ses deux
//  passages n'est pas jugé (compté et dit). Un élément présent sur la branche et dans AUCUN passage de main est une forme
//  neuve ⇒ rouge ; un élément stable de main absent de la branche ⇒ rouge.
//
//  Lancer :  npm run build ; node scripts/bancs/geometrie-main.cjs
//    GEOMETRIE_REFERENCE=<dist de main>  (sinon : `git archive origin/main`, construit une fois dans le dossier temporaire)
//    BANC_DIST=<dist de la branche>      (sinon : dist/)
//    ONGLETS=journee,ventes  LARGEURS=390,1512  THEMES=sombre,clair  SOUS=0 (sans les sous-onglets)
//    GEOMETRIE_REPRENDRE=1 (reprend les deux passages de main déjà mesurés)  ⚠️ jamais pendant un `npm run build` (dist/ servi)
//  Mutations (rouges attendus) : MUTATION=marge (6 px de plus au-dessus d'un bloc), MUTATION=rayon (coins d'une carte à
//  999 px : la boîte ne bouge pas, la forme oui), MUTATION=hauteur (une rangée de 8 px plus haute).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const RACINE = path.join(__dirname, '..', '..');
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);

// ── L'enfant : rend UN build et écrit ses mesures ──────────────────────────────────────────────────────────────
if (process.argv[2] === '--mesure') {
  if (!process.env.BANC_DESIGN_V2) process.env.BANC_DESIGN_V2 = 'defaut';
  const SORTIE = process.argv[3];
  const MUT = process.env.GEOMETRIE_MUTER || '';
  const { ouvrir, base, srv, PORT, chromium } = require('./design-passe.cjs');
  const ONGLETS = liste('ONGLETS', 'journee,annonces,ventes,achats,compta,garage,messages,favoris,emails,notifications,settings');
  const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
  const THEMES = liste('THEMES', 'sombre');
  const SOUS = process.env.SOUS !== '0';
  const attendre = async (pg, f, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };

  // Tout ce qui est rendu sous l'écran, la barre d'onglets, la barre du haut et la latérale : clé = chemin (balise:rang),
  // boîte au pixel, rayons et bordures. Les éléments cachés, les animations en cours et le défilement ne comptent pas.
  const MESURE = () => {
    const sel = '.vrm-main, .vrm-main *, .n-onglets, .n-onglets *, .n-laterale, .n-laterale *';
    const cle = (e) => { const p = []; for (let x = e; x && x !== document.body; x = x.parentElement) { let i = 1; for (let s = x.previousElementSibling; s; s = s.previousElementSibling) if (s.tagName === x.tagName) i++; p.push(x.tagName.toLowerCase() + i); } return p.reverse().join('/'); };
    const out = {};
    for (const e of document.querySelectorAll(sel)) {
      if (!e.getClientRects().length || e.closest('.vrm-neuf')) continue;   // « Mis à jour à 14:01 » : un avis qui passe, pas une forme
      const s = getComputedStyle(e);
      if (s.visibility === 'hidden' || s.display === 'none') continue;
      const r = e.getBoundingClientRect();
      if (r.width < 1 && r.height < 1) continue;
      const rond = (v) => Math.round(parseFloat(v) || 0);
      const nom = (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + (e.id ? '#' + e.id : '');
      out[cle(e)] = { n: e.tagName.toLowerCase() + nom, t: (e.childElementCount ? '' : (e.textContent || '').trim().slice(0, 24)),
        b: [Math.round(r.left), Math.round(r.top + scrollY), Math.round(r.width), Math.round(r.height)],
        f: [rond(s.borderTopLeftRadius), rond(s.borderTopRightRadius), rond(s.borderBottomLeftRadius), rond(s.borderBottomRightRadius),
          rond(s.borderTopWidth), rond(s.borderRightWidth), rond(s.borderBottomWidth), rond(s.borderLeftWidth)] };
    }
    return out;
  };
  const signature = (m) => Object.entries(m).map(([k, v]) => k + v.b.join(',')).join('|').length + ':' + Object.keys(m).length;
  async function stable(pg) {
    let avant = '', m = null;
    for (let i = 0; i < 14; i++) {
      await pg.waitForTimeout(700);
      m = await pg.evaluate(MESURE).catch(() => ({}));
      const s = signature(m); if (s === avant) break; avant = s;
    }
    return m;
  }
  async function muter(pg) {
    if (!MUT) return;
    await pg.evaluate((mut) => {
      const e = document.querySelector('.vrm-main .n-groupe-carte, .vrm-main .n-carte-corps, .vrm-main .n-rangee, .vrm-main section');
      if (!e) return;
      if (mut === 'marge') e.style.setProperty('margin-top', '6px', 'important');
      if (mut === 'rayon') e.style.setProperty('border-radius', '999px', 'important');
      if (mut === 'hauteur') { const r = document.querySelector('.vrm-main :is(.n-rangee-corps, .n-rangee, li, [class*="ligne"], button)') || e; r.style.setProperty('min-height', (r.getBoundingClientRect().height + 8) + 'px', 'important'); }
    }, MUT);
    await pg.waitForTimeout(300);
  }

  (async () => {
    await new Promise((r) => srv.listen(PORT, r));
    const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
    const res = {};
    try {
      for (const th of THEMES) for (const W of LARGEURS) for (const id of ONGLETS) {
        const { ctx, pg } = await ouvrir(nav, { W, sombre: th === 'sombre', b: base(), url: '/?tab=' + id });
        await pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); } catch (_) {} });
        await pg.emulateMedia({ reducedMotion: 'reduce' });
        await pg.reload({ waitUntil: 'domcontentloaded' });
        await attendre(pg, () => { const m = document.querySelector('.vrm-main'); return !!m && m.querySelectorAll('*').length > 30; });
        await pg.waitForTimeout(1500);
        const vue = `${id}·${W}·${th}`;
        await muter(pg);
        res[vue] = await stable(pg);
        if (SOUS) {
          // les sous-onglets : chaque choix d'un segmenté ou d'une rangée d'onglets de l'écran, par sa POSITION (jamais un libellé)
          const SEL = '.vrm-main .n-segmente-choix, .vrm-main [role="tab"]';
          const n = await pg.evaluate((s) => document.querySelectorAll(s).length, SEL);
          for (let i = 0; i < Math.min(n, 8); i++) {
            const ok = await pg.evaluate(([s, i]) => { const e = document.querySelectorAll(s)[i]; if (!e || e.getAttribute('aria-checked') === 'true' || e.getAttribute('aria-selected') === 'true') return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, [SEL, i]).catch(() => false);
            if (!ok) continue;
            await pg.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
            await muter(pg);
            res[`${vue}·sous${i + 1}`] = await stable(pg);
          }
        }
        process.stderr.write('.');
        await ctx.close();
      }
    } finally { await nav.close(); srv.close(); }
    fs.writeFileSync(SORTIE, JSON.stringify(res));
    process.exit(0);
  })().catch((e) => { console.error(e); process.exit(1); });
  return;
}

// ── Le parent : la référence de main, deux passages ; la branche, un passage ; la comparaison ──────────────────────
const TMP = process.env.GEOMETRIE_TMP || path.join(os.tmpdir(), 'banc-geometrie-main');
fs.mkdirSync(TMP, { recursive: true });
function referenceMain() {
  if (process.env.GEOMETRIE_REFERENCE) return process.env.GEOMETRIE_REFERENCE;
  const arbre = path.join(TMP, 'arbre-main');
  const dist = path.join(arbre, 'dist');
  const tete = cp.execSync('git rev-parse origin/main', { cwd: RACINE }).toString().trim();
  const marque = path.join(arbre, '.tete');
  if (fs.existsSync(path.join(dist, 'index.html')) && fs.existsSync(marque) && fs.readFileSync(marque, 'utf8') === tete) return dist;
  fs.rmSync(arbre, { recursive: true, force: true }); fs.mkdirSync(arbre, { recursive: true });
  console.log(`(construction de main ${tete.slice(0, 9)} dans ${arbre} …)`);
  cp.execSync(`git archive ${tete} | tar -x -C ${JSON.stringify(arbre)}`, { cwd: RACINE, stdio: 'inherit', shell: '/bin/bash' });
  fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(arbre, 'node_modules'));
  cp.execSync('npx vite build', { cwd: arbre, stdio: 'ignore' });
  fs.writeFileSync(marque, tete);
  return dist;
}
const mesurer = (dist, nom, muter = '') => {
  const out = path.join(TMP, nom + '.json');
  // GEOMETRIE_REPRENDRE=1 : les mesures de MAIN déjà faites (même tête) sont reprises (la branche est toujours remesurée)
  if (process.env.GEOMETRIE_REPRENDRE === '1' && nom.startsWith('main') && fs.existsSync(out)) { console.log(` ${nom} repris`); return JSON.parse(fs.readFileSync(out, 'utf8')); }
  const r = cp.spawnSync(process.execPath, [__filename, '--mesure', out], { env: { ...process.env, BANC_DIST: dist, BANC_PORT: '', GEOMETRIE_MUTER: muter }, stdio: ['ignore', 'inherit', 'inherit'] });
  if (r.status !== 0 || !fs.existsSync(out)) { console.error(`\n❌ la mesure « ${nom} » n'a pas abouti (code ${r.status})`); process.exit(1); }
  console.log(` ${nom} mesuré`);
  return JSON.parse(fs.readFileSync(out, 'utf8'));
};

const REF = referenceMain();
const BRANCHE = process.env.BANC_DIST || path.join(RACINE, 'dist');
const m1 = mesurer(REF, 'main-1'), m2 = mesurer(REF, 'main-2');
const br = mesurer(BRANCHE, 'branche', process.env.MUTATION || '');
// Les SEULES différences permises, nommées une par une avec leur raison (un défaut de main corrigé, jamais un goût) :
const EXCEPTIONS = [
  // la barre du haut au téléphone : sur main, quatre ronds (scanner, loupe, messages, profil) débordent de leur colonne et passent
  // SUR le petit titre (« Aujourd'h[scanner]i », capture de Julien) ; la colonne fait au moins ses boutons (banc titre-sous-icones).
  { motif: /^div\.n-barre-(gauche|centre|droite)\b/, raison: 'titre jamais sous les icônes (banc titre-sous-icones)' },
];
const excuse = (n) => EXCEPTIONS.find((x) => x.motif.test(n));
const excusees = new Map();
let ok = 0, ko = 0, bruit = 0;
const egal = (a, b) => a && b && a.b.every((v, i) => Math.abs(v - b.b[i]) <= 1) && a.f.every((v, i) => v === b.f[i]);
for (const vue of Object.keys(m1)) {
  const a = m1[vue], c = m2[vue] || {}, b = br[vue];
  if (!b) { ko++; console.log(`  ❌ ${vue} : la branche n'a pas rendu cette vue (sous-onglet absent ?)`); continue; }
  const diffs = [];
  for (const k of Object.keys(a)) {
    if (!egal(a[k], c[k])) { bruit++; continue; }   // instable sur main lui-même : pas jugé
    if (b[k] && !egal(a[k], b[k]) && excuse(a[k].n)) { const r = excuse(a[k].n).raison; excusees.set(r, (excusees.get(r) || 0) + 1); continue; }
    if (!b[k]) diffs.push(`absent sur la branche : ${a[k].n} ${a[k].t ? '« ' + a[k].t + ' »' : ''} ${a[k].b.join(',')}`);
    else if (!egal(a[k], b[k])) diffs.push(`${a[k].n} ${a[k].t ? '« ' + a[k].t + ' »' : ''} boîte ${a[k].b.join(',')} → ${b[k].b.join(',')}${a[k].f.join() !== b[k].f.join() ? ` · forme ${a[k].f.join(',')} → ${b[k].f.join(',')}` : ''}`);
  }
  for (const k of Object.keys(b)) if (!a[k] && !c[k]) diffs.push(`neuf sur la branche : ${b[k].n} ${b[k].t ? '« ' + b[k].t + ' »' : ''} ${b[k].b.join(',')}`);
  if (diffs.length) { ko++; console.log(`  ❌ ${vue} : ${diffs.length} différence(s) de forme avec main\n      ` + diffs.slice(0, 6).join('\n      ')); }
  else { ok++; console.log(`  ✅ ${vue} : la géométrie de main (${Object.keys(a).length} éléments)`); }
}
for (const vue of Object.keys(br)) if (!m1[vue]) { ko++; console.log(`  ❌ ${vue} : vue neuve sur la branche (absente de main)`); }
for (const [r, n] of excusees) console.log(`  ⚠️ exception déclarée (${n}×) : ${r}`);
console.log(`\n${ok} vert(s), ${ko} rouge(s) — ${bruit} mesure(s) instables sur main lui-même, pas jugées.`);
process.exit(ko ? 1 : 0);
