// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  banc filigrane-visible (30 déc. 2026, lot v18-filigrane) — LES PIXELS du filigrane visible, dans un vrai Chromium
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  La règle exécutée est la COPIE de l'extension (bloc <filigrane-visible-regle> de background.js : ce qui part vraiment),
//  sur une vraie toile (OffscreenCanvas), des photos DESSINÉES (aucune photo réelle : le dépôt est public).
//   P1 le filigrane est posé : la zone change, le reste de la photo est intact au pixel près (avant JPEG) ;
//   P2 « déjà posé » : la photo publiée (JPEG 0,95), puis relue comme Vinted la sert (réduite à 800 px, JPEG 0,85),
//      est reconnue — le filigrane n'est PAS reposé à la republication ; des photos SANS filigrane ne le sont jamais
//      (mesuré : la plus haute corrélation sans filigrane est dite, sous FV_SEUIL_DEJA) ;
//   P3 la marque INVISIBLE de VRM (src/enAttente/filigraneCle.js) se lit encore sur la photo filigranée ;
//   P4 le même réglage sur deux photos de même taille ⇒ les mêmes pixels du filigrane (aucune variation, CLAUDE.md §3).
//  `--sortie dossier` : y range les photos rendues (à regarder). `--mutation=seuil` : FV_SEUIL_DEJA à 2 ⇒ P2 rouge.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const RACINE = path.join(__dirname, '..', '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const iS = process.argv.indexOf('--sortie'); const SORTIE = iS > 0 ? path.resolve(process.argv[iS + 1]) : '';
const bg = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'background.js'), 'utf8');
const a = bg.indexOf('// <filigrane-visible-regle>'), z = bg.indexOf('// </filigrane-visible-regle>');
if (a < 0 || z < 0) { console.log('❌ bloc <filigrane-visible-regle> absent de background.js'); process.exit(1); }
let regle = bg.slice(a, z).replace('const FV = __fvRegle;', 'window.FV = __fvRegle;');
if (MUT === 'seuil') regle = regle.replace(/FV_SEUIL_DEJA = [0-9.]+/, 'FV_SEUIL_DEJA = 2');
const cleSrc = fs.readFileSync(path.join(RACINE, 'src/enAttente/filigraneCle.js'), 'utf8').replace(/^export /gm, '');
const CLE = crypto.createHash('sha256').update('banc-filigrane-visible').digest('hex');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? '  → ' + JSON.stringify(d).slice(0, 500) : '')); } };

(async () => {
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-gpu'] });
  try {
    const page = await nav.newPage();
    await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
    await page.addScriptTag({ content: regle });
    await page.addScriptTag({ content: cleSrc + '\nwindow.K = { poserMarqueCle, lireMarqueCle };' });
    const res = await page.evaluate(async ([CLE]) => {
      const FV = window.FV, K = window.K;
      let g = 5; const rnd = () => { g = (g * 1103515245 + 12345) & 0x7fffffff; return g / 0x7fffffff; };
      // Une photo dessinée : fond, formes, grain — différente à chaque `k`.
      const photo = (k, W, H) => {
        const c = new OffscreenCanvas(W, H), x = c.getContext('2d');
        const gr = x.createLinearGradient(0, 0, W * rnd(), H); gr.addColorStop(0, `hsl(${(k * 47) % 360},${20 + rnd() * 40}%,${30 + rnd() * 50}%)`); gr.addColorStop(1, `hsl(${(k * 47 + 120) % 360},${20 + rnd() * 30}%,${20 + rnd() * 60}%)`);
        x.fillStyle = gr; x.fillRect(0, 0, W, H);
        for (let i = 0; i < 14; i++) { x.fillStyle = `hsla(${rnd() * 360},${rnd() * 70}%,${rnd() * 100}%,${0.3 + rnd() * 0.6})`; x.beginPath(); x.ellipse(rnd() * W, rnd() * H, 20 + rnd() * W / 3, 20 + rnd() * H / 4, rnd() * 3, 0, 7); x.fill(); }
        if (k % 3 === 0) { x.fillStyle = '#fff'; x.font = `700 ${Math.round(W / 14)}px sans-serif`; x.fillText('NIKE AIR', W * rnd() * 0.5, H * (0.2 + rnd() * 0.6)); }
        const id = x.getImageData(0, 0, W, H); for (let i = 0; i < id.data.length; i += 4) { const n = (rnd() - 0.5) * 18; id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n; } x.putImageData(id, 0, 0);
        return c;
      };
      // Un logo dessiné (rond, lettre), réduit comme le panneau le fait.
      const lc = document.createElement('canvas'); lc.width = 200; lc.height = 200; const lx = lc.getContext('2d');
      lx.fillStyle = '#0B0B0D'; lx.beginPath(); lx.arc(100, 100, 96, 0, 7); lx.fill(); lx.fillStyle = '#5EC8CF'; lx.font = '800 120px sans-serif'; lx.textAlign = 'center'; lx.textBaseline = 'middle'; lx.fillText('J', 100, 108);
      const logo = lc.toDataURL('image/png');
      const R = {
        texte: { actif: true, texte: 'Julien Sneakers', position: 'bas-droite', opacite: 70, taille: 10, couleur: 'blanc' },
        logoTexte: { actif: true, texte: 'JS Shop', logo, position: 'centre', opacite: 55, taille: 14, couleur: 'noir' },
        logo: { actif: true, logo, position: 'haut-gauche', opacite: 80, taille: 12, couleur: 'blanc' },
        petit: { actif: true, texte: 'js', position: 'bas-gauche', opacite: 40, taille: 6, couleur: 'blanc' },
      };
      const out = { logoOk: FV.fvNormalise({ logo }).logo === logo, cas: {}, sans: [], images: {} };
      const enJpeg = async (c, q) => c.convertToBlob({ type: 'image/jpeg', quality: q });
      const lire = async (blob, W) => { const bm = await createImageBitmap(blob); const w = W || bm.width, h = Math.round(bm.height * w / bm.width); const c = new OffscreenCanvas(w, h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bm, 0, 0, w, h); return c; };
      const b64 = async (blob) => { const u8 = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let k = 0; k < u8.length; k += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(k, k + 0x8000)); return btoa(s); };
      let k = 0;
      for (const [nom, r] of Object.entries(R)) {
        const prep = await FV.fvPreparer(r);
        const l = [];
        for (const [W, H] of [[800, 1000], [900, 900], [720, 1280]]) {
          k++;
          const c = photo(k, W, H), x = c.getContext('2d');
          // La marque invisible de VRM d'abord (comme une photo du studio), puis le filigrane visible à l'envoi.
          const id0 = x.getImageData(0, 0, W, H); const marque = K.poserMarqueCle(id0.data, W, H, { cle: CLE, id: 4242 }); x.putImageData(id0, 0, 0);
          const avant = x.getImageData(0, 0, W, H).data.slice();
          const p1 = FV.fvPoserSurToile(x, W, H, prep);
          const apres = x.getImageData(0, 0, W, H).data;
          const d = FV.fvDessiner(new OffscreenCanvas(W, H).getContext('2d'), W, H, prep.r, { logo: prep.logo }), zn = FV.fvZone(d, W, H);
          let dedans = 0, dehors = 0;
          for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const i = (y * W + xx) * 4; if (avant[i] !== apres[i] || avant[i + 1] !== apres[i + 1] || avant[i + 2] !== apres[i + 2]) { if (xx >= zn.x && xx < zn.x + zn.w && y >= zn.y && y < zn.y + zn.h) dedans++; else dehors++; } }
          const publiee = await enJpeg(c, 0.95);
          const relue = await lire(publiee);   // relue en entier (republication depuis le coffre)
          const vinted = await lire(await enJpeg(await lire(publiee, 800), 0.85));   // comme Vinted la sert
          const rx = relue.getContext('2d'), vx = vinted.getContext('2d');
          const p2a = FV.fvPoserSurToile(rx, relue.width, relue.height, prep), p2b = FV.fvPoserSurToile(vx, vinted.width, vinted.height, prep);
          const m = W === 800 ? K.lireMarqueCle(rx.getImageData(0, 0, relue.width, relue.height).data, relue.width, relue.height, CLE) : null;
          l.push({ W, H, marque: !!marque, pose: p1.pose, dedans, dehors, dejaPleine: p2a.deja === true, scorePleine: p2a.score, dejaVinted: p2b.deja === true, scoreVinted: p2b.score, scoreNeuve: p1.score, marqueLue: W !== 800 ? 'non lue ici' : m && m.etat === 'lu' ? m.id : null });
          if (W === 800) out.images[nom] = await b64(publiee);
        }
        // P4 : deux photos différentes, même taille, même réglage ⇒ même calque de filigrane.
        const calque = (c) => { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); FV.fvDessiner(x, c.width, c.height, prep.r, { logo: prep.logo }); return x.getImageData(0, 0, c.width, c.height).data; };
        const c1 = calque(new OffscreenCanvas(800, 1000)), c2 = calque(new OffscreenCanvas(800, 1000));
        let ecarts = 0; for (let i = 0; i < c1.length; i++) if (c1[i] !== c2[i]) ecarts++;
        out.cas[nom] = { l, ecarts };
        // P2 témoins : des photos SANS filigrane ne sont jamais vues « déjà posées ».
        for (let t = 0; t < 30; t++) { const W = 640, H = 800; const c = photo(100 + t * 7 + k, W, H); const v = FV.fvPoserSurToile(c.getContext('2d'), W, H, prep, { verifier: true });
          out.sans.push({ nom, deja: v.deja === true, score: v.score }); }
      }
      out.seuil = FV.FV_SEUIL_DEJA;
      return out;
    }, [CLE]);
    dit(res.logoOk, 'P0 le logo du panneau (PNG réduit) est un logo valide pour la règle');
    for (const [nom, c] of Object.entries(res.cas)) {
      dit(c.l.every((x) => x.pose && x.dedans > 200 && x.dehors === 0), `P1 ${nom} : posé dans SA zone, le reste de la photo intact au pixel près`, c.l.map(({ W, H, dedans, dehors }) => ({ W, H, dedans, dehors })));
      dit(c.l.every((x) => x.dejaPleine && x.dejaVinted), `P2 ${nom} : la photo publiée, relue (et réduite par Vinted), est reconnue « déjà posée » — pas de second filigrane`, c.l.map(({ W, scorePleine, scoreVinted }) => ({ W, scorePleine, scoreVinted })));
      dit(c.l.every((x) => x.marque && (x.marqueLue === 4242 || x.marqueLue === 'non lue ici')) && c.l.some((x) => x.marqueLue === 4242), `P3 ${nom} : la marque invisible de VRM se lit encore (id 4242)`, c.l.map(({ W, marqueLue }) => ({ W, marqueLue })));
      dit(c.ecarts === 0, `P4 ${nom} : deux photos, le même calque de filigrane au pixel près`, c.ecarts);
    }
    const maxSans = Math.max(...res.sans.map((s) => s.score));
    dit(res.sans.every((s) => !s.deja) && maxSans < res.seuil, `P2 ${res.sans.length} photos SANS filigrane : aucune vue « déjà posée » (corrélation la plus haute ${maxSans}, seuil ${res.seuil})`, res.sans.filter((s) => s.deja));
    const minAvec = Math.min(...Object.values(res.cas).flatMap((c) => c.l.flatMap((x) => [x.scorePleine, x.scoreVinted]).filter((x) => x != null)));
    const maxNeuve = Math.max(...Object.values(res.cas).flatMap((c) => c.l.map((x) => x.scoreNeuve)));
    console.log(`   mesure : sans filigrane ≤ ${Math.max(maxSans, maxNeuve)} · avec filigrane ≥ ${minAvec} · seuil ${res.seuil}`);
    if (SORTIE) { fs.mkdirSync(SORTIE, { recursive: true }); for (const [nom, b] of Object.entries(res.images)) fs.writeFileSync(path.join(SORTIE, `filigrane-${nom}.jpg`), Buffer.from(b, 'base64')); console.log('   photos rendues : ' + SORTIE); }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} banc filigrane-visible : ${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ banc planté : ' + (e && e.stack || e)); process.exit(1); });
