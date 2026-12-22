// ════════════════════════════════════════════════════════════════════════════
//  BANC « APERÇU : LE CACHÉ AUSSI » — la règle de l'aperçu sans abonnement (src/abonnement/apercu.js), RENDUE dans
//  Chromium, sur un écran inventé qui porte, comme l'app, un ancien rendu monté mais caché (`CacheSiV2` :
//  `.v2-cache` hidden display:none ; Compta : `.v2-cache-ancienne` ; tout `[hidden]`).
//  CLAUDE.md §3 « Sans abonnement » — ⚠️ 21 déc. (Julien : « tout sera flouté, quoi ») : AUCUNE donnée lisible, les
//  3 premières lignes non plus (remplace l'extrait du 8 nov.) ; seuls les titres sans chiffre restent nets ; `inert`.
//   C1 un bloc caché n'a AUCUN texte net (liste, chiffres, texte libre), et il est `inert` + `aria-hidden` ;
//   C2 pareil pour `.v2-cache-ancienne` et pour un `[hidden]` quelconque ;
//   C3 la liste visible : AUCUNE ligne nette, la 1re non plus ; un titre sans chiffre (h2) reste net, un « titre » en gras
//      qui n'est pas un titre de structure (« Bénéfice » en gras) ne l'est plus, ni un montant ;
//   C4 un élément gardé (`data-apercu-garde`) ou une ligne datée d'avant la fin (ancien abonné) DANS un bloc caché
//      ne le rend pas lisible ;
//   C5 rien n'est flouté hors de l'écran.
//  Preuve : BANC_APERCU=<fichier> juge une autre version de apercu.js ; `--prouve` retire la règle et exige ROUGE.
//  Aucune donnée réelle : tout est inventé ici.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const { spawnSync } = require('child_process');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer } = require('./_navigateur.cjs');

const SRC = path.join(__dirname, '..', '..', 'src', 'abonnement', 'apercu.js');

if (process.argv.includes('--prouve')) {
  const base = fs.readFileSync(SRC, 'utf8');
  const mutations = {
    'bloc caché visité comme le reste': [base.replace("if (el.matches && el.matches(CACHE_JAMAIS_MONTRE)) { flouter(el); return; }", ''), /❌ C1\/C2/],
    '3 premières lignes nettes (l’extrait du 8 nov.)': [base.replace('i < LIGNES_NETTES_APERCU', 'i < 3'), /❌ C3/],
    'garde caché qui défloute': [base.replace(".filter((e) => !(e.closest && e.closest(CACHE_JAMAIS_MONTRE)))", ''), /❌ C4/],
  };
  let tous = true;
  for (const [nom, [mut, attendu]] of Object.entries(mutations)) {
    if (mut === base) { console.log(`❌ mutation « ${nom} » : la règle visée est introuvable`); tous = false; continue; }
    const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-apercu-mut-')), 'apercu.js');
    fs.writeFileSync(f, mut);
    const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, BANC_APERCU: f }, encoding: 'utf8' });
    const rouge = r.status !== 0 && attendu.test(r.stdout || '') && !/exception/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE (attendu)' : 'vert'}`);
    if (!rouge) tous = false;
  }
  process.exit(tous ? 0 : 1);
}

const source = fs.readFileSync(process.env.BANC_APERCU || SRC, 'utf8').replace(/^export /gm, '');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };

const lignes = (n, c, ts) => Array.from({ length: n }, (_, i) => `<div class="${c}"${ts ? ` data-vrm-ts="${ts}"` : ''}><span>Article inventé ${i + 1}</span> <b>${40 + i},00 €</b></div>`).join('');
const blocCache = (classe, attrs) => `<div class="${classe}" ${attrs}>
  <div class="hero"><div style="font-weight:700">Bénéfice</div><div>1 234,56 €</div></div>
  <div class="liste-cachee">${lignes(6, 'ligne-cachee')}</div>
  <p>Encaissé ce mois 987 € <span>sur 12 ventes</span></p>
  <button data-apercu-garde="nav">Toutes</button>
  <div class="liste-datee">${lignes(5, 'ligne-datee', '1000')}</div>
</div>`;
const PAGE = `<!doctype html><meta charset="utf-8"><body>
<div id="hors"><p>Hors écran 77 €</p></div>
<div id="ecran" data-attente-ecran="ventes">
  <h2>Ventes</h2>
  <div class="carte-visible"><div style="font-weight:700">Bénéfice</div><div>1 234,56 €</div></div>
  <div class="liste-visible">${lignes(7, 'ligne-visible')}</div>
  ${blocCache('v2-cache', 'hidden style="display:none"')}
  <div id="ancienne">${blocCache('v2-cache-ancienne', 'hidden style="display:none"')}</div>
  <div id="attr">${blocCache('vieux-rendu', 'hidden')}</div>
</div>
<script>${source}
window.__marquer = () => marquerApercu(document.getElementById('ecran'), undefined, (e) => e.hasAttribute('data-vrm-ts') && Number(e.getAttribute('data-vrm-ts')) < 5000);
</script></body>`;

(async () => {
  const nav = await lancer(PW, { executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    const page = await nav.newPage({ viewport: { width: 390, height: 844 } });
    await page.setContent(PAGE);
    const r = await page.evaluate(() => {
      const bilan = window.__marquer();
      const net = (e) => !e.closest('[data-apercu-floute]');
      const textesNets = (sel) => [...document.querySelectorAll(sel + ' *')].filter((e) => e.children.length === 0 && /\S/.test(e.textContent) && net(e)).map((e) => e.textContent.trim());
      const blocs = {};
      for (const [nom, sel] of [['v2-cache', '#ecran > .v2-cache'], ['v2-cache-ancienne', '#ancienne .v2-cache-ancienne'], ['hidden', '#attr .vieux-rendu']]) {
        const b = document.querySelector(sel);
        const f = b && b.closest('[data-apercu-floute]');
        blocs[nom] = { nets: textesNets(sel), inert: !!(f && f.hasAttribute('inert') && f.getAttribute('aria-hidden') === 'true') };
      }
      const vis = [...document.querySelectorAll('.liste-visible > .ligne-visible')].map((e) => net(e));
      const carte = textesNets('.carte-visible');
      const titre = net(document.querySelector('#ecran > h2'));
      return { bilan, blocs, vis, carte, titre, hors: !document.querySelector('#hors [data-apercu-floute], #hors[data-apercu-floute]') };
    });
    for (const [nom, b] of Object.entries(r.blocs)) {
      dit(b.nets.length === 0, `C1/C2 « ${nom} » : aucun texte net`, b.nets.length ? b.nets.slice(0, 6).join(' | ') : '');
      dit(b.inert, `C1/C2 « ${nom} » : inert et aria-hidden`);
    }
    dit(r.vis.length === 7 && r.vis.every((v) => !v), 'C3 liste visible : AUCUNE ligne nette (les 3 premières non plus)', JSON.stringify(r.vis));
    dit(r.carte.length === 0 && r.titre, 'C3 le titre « Ventes » reste net ; « Bénéfice » en gras et son montant floutés', JSON.stringify({ carte: r.carte, titre: r.titre }));
    dit(r.blocs['v2-cache'].nets.every((t) => t !== 'Toutes') && r.blocs['v2-cache'].nets.every((t) => !/inventé/.test(t)), 'C4 un garde ou une ligne datée DANS un bloc caché ne le rend pas lisible');
    dit(r.hors, 'C5 rien n\'est flouté hors de l\'écran');
  } catch (e) { dit(false, 'exception', String(e && e.message || e).slice(0, 300)); }
  await nav.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
