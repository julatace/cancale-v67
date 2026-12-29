// ═════════════════════════════════════════════════════════════════
//  BANC « LE BILAN D'UNE LECTURE, DIT PAR LE ROBOT » (29 déc., v18-bilanrobot, <robot-bilan-regle>)
//
//  Julien, sur vinted.fr (Messages → Détails d'une vente) : une carte sombre en bas à droite « VRM. Vinted · shop ✕ / 1 /
//  nouvelle annonce dans VRM / [Détails] [Voir dans VRM] », l'ancien mot « VRM. ». « Vraiment trop moche, c'est horrible avec
//  l'ancien logo… Ça devrait être le robot qui le dit quand tu captes. »
//  Le VRAI vrm-bilan.js et le VRAI vrm-capte.js dans une FAUSSE page Vinted (tout inventé), pilotés par le message du fond
//  (forme de background.js <bilan-lecture>). Les ombres sont fermées : le banc garde une main dessus (attachShadow).
//   RB1  aucune carte « Ajouté à VRM » (ni pastille, ni contour) sur la page Vinted
//   RB2  le robot dit UNE ligne « +1 annonce dans VRM », avec le lien « Voir dans VRM » (→ vrm.center, Annonces), une fois :
//        le même bilan renvoyé n'est pas redit ; elle repart seule
//   RB3  « pas su » (nouveaux = null) ⇒ rien n'est dit, aucune carte
//   RB4  une ligne « Lu » de la même lecture PREND le bilan : UNE bulle (« 1 vente captée · +1 annonce dans VRM »), la vente pas redite
//   RB5  mouvement réduit ⇒ la bulle n'a qu'un fondu (opacité)
//   RB6  plus jamais l'ancien mot « VRM. » dessiné par vrm-bilan.js : la marque du panneau (logo-vrm-96.png)
//  Captures 1512 et 390 px dans `captures/robot-bilan`. `BANC_EXT=<arbre d'avant>/vinted-sync-extension` ⇒ rouge attendu.
// ═════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
let pw; try { require('./_porte-banc.cjs'); pw = require('playwright'); } catch (_) { pw = require(path.join(process.env.PW_RACINE || '/home/user/v18', 'node_modules', 'playwright')); }
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'robot-bilan') : path.join(__dirname, 'captures', 'robot-bilan');
fs.mkdirSync(SORTIE, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 400) : '')); } };
const lire = (f) => { try { return fs.readFileSync(path.join(EXT, f), 'utf8'); } catch (_) { return ''; } };
const BILAN = lire('vrm-bilan.js'), ROBOT = lire('vrm-capte.js');

// La fausse page « Messages → Détails » de Vinted (inventée).
const PAGE = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vinted (banc)</title>
<style>body{margin:0;font:14px/1.45 system-ui,sans-serif;background:#fff;color:#171717}header{display:flex;align-items:center;gap:12px;height:56px;padding:0 20px;border-bottom:1px solid #e8e8e8}
header b{color:#007782;font-size:22px}.lay{display:flex;min-height:calc(100vh - 57px)}aside{width:320px;border-right:1px solid #e8e8e8;padding:12px}aside div{padding:12px 8px;border-bottom:1px solid #f0f0f0}
main{flex:1;padding:20px}h1{font-size:18px;margin:0 0 12px}.d{border:1px solid #e8e8e8;border-radius:8px;padding:14px;margin:0 0 10px;display:flex;justify-content:space-between}
@media (max-width:700px){aside{display:none}}</style></head><body><header><b>Vinted</b><span>Messages</span></header>
<div class="lay"><aside>${Array.from({ length: 6 }, (_, i) => `<div>acheteur_inv_${i + 1} · Article inventé ${i + 1}</div>`).join('')}</aside>
<main><h1>Détails de la commande</h1><div class="d"><span>Article inventé · taille 42</span><b>45,00 €</b></div><div class="d"><span>Frais de port</span><span>2,88 €</span></div>
<div class="d"><span>Statut</span><span>Vendu · Emballe et envoie</span></div></main></div></body></html>`;

const FAUX_CHROME = `(() => {
  const ec = [], ch = []; const st = {};
  const rep = (m) => m && m.action === 'capteIci' ? { ok: true, site: 'vinted', compte: '5011', nom: 'shop_inventee', relie: true, premier: false, garde: null, coupe: false }
    : m && m.action === 'capteLot' ? { ok: true, lot: null } : null;
  const get = (k, cb) => { const ks = k == null ? Object.keys(st) : Array.isArray(k) ? k : typeof k === 'string' ? [k] : Object.keys(k); const o = {}; for (const x of ks) if (x in st) o[x] = JSON.parse(JSON.stringify(st[x])); if (cb) { cb(o); return undefined; } return Promise.resolve(o); };
  const set = (o, cb) => { const c = {}; for (const [k, v] of Object.entries(o || {})) { c[k] = { oldValue: st[k], newValue: v }; st[k] = v; } setTimeout(() => { for (const f of ch) try { f(c, 'local'); } catch (_) {} }, 0); if (cb) { cb(); return undefined; } return Promise.resolve(); };
  window.chrome = { runtime: { id: 'banc', lastError: null, onMessage: { addListener: (f) => ec.push(f) }, sendMessage: (m, cb) => { setTimeout(() => cb && cb(rep(m)), 5); }, getURL: (x) => 'https://ext.banc/' + x },
    i18n: { getUILanguage: () => 'fr' }, storage: { local: { get, set, remove: (k, cb) => { cb && cb(); return Promise.resolve(); } }, onChanged: { addListener: (f) => ch.push(f) } } };
  window.__envoyer = (m) => { for (const f of ec) f(m, { id: 'banc' }); };
  window.__poser = (o) => set(o);
  window.__ombres = {}; const a = Element.prototype.attachShadow; Element.prototype.attachShadow = function (o) { const r = a.call(this, o); window.__ombres[this.tagName] = r; return r; };
})();`;
const BIL = (o) => Object.assign({ source: 'vinted', compte: 'shop_inventee', vue: 'ventes', lus: 3, nouveaux: { ventes: 0, achats: 0, annonces: 1 }, maj: 0, ecartes: {}, anomalies: [], pasSu: '', at: Date.now(), premier: false, montrer: true }, o || {});
const LIGNES = [{ v: 'nouveau', items: ['8100000999'] }];

async function ouvrir(nav, { largeur = 1512, hauteur = 900, mouvement = 'no-preference' } = {}) {
  const tactile = largeur < 500;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: tactile ? 2 : 1, reducedMotion: mouvement });
  const pg = await ctx.newPage();
  await pg.route('https://www.vinted.fr/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: PAGE }));
  await pg.route('https://ext.banc/**', (r) => { const f = path.join(EXT, new URL(r.request().url()).pathname.slice(1)); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, contentType: 'image/png', body: fs.readFileSync(f) }); });
  await pg.addInitScript(FAUX_CHROME);
  await pg.goto('https://www.vinted.fr/inbox/5011100001', { waitUntil: 'domcontentloaded' });
  if (BILAN) await pg.addScriptTag({ content: BILAN });
  if (ROBOT) await pg.addScriptTag({ content: ROBOT });
  await pg.waitForTimeout(1600);   // le bonjour (900 ms après le réglage, capteIci) a répondu
  // Le relevé : ce que le robot dit, et tout ce que vrm-bilan.js montre (carte, pastille, contour).
  await pg.evaluate(() => {
    window.__dits = [];
    setInterval(() => { const r = window.__ombres['VRM-ROBOT']; if (!r) return; const c = r.querySelector('[data-coin]'), d = r.querySelector('[data-dit]'); const t = c && c.hasAttribute('data-parle') && d ? d.textContent.trim() : ''; const der = window.__dits[window.__dits.length - 1]; if (t && der && !der.fin && t !== der.t && t.startsWith(der.t)) { der.t = t; return; } if (t && (!der || der.fin || der.t !== t)) { if (der && !der.fin) der.fin = true; window.__dits.push({ t }); } if (!t && der && !der.fin) der.fin = true; }, 40);
  });
  return { ctx, pg };
}
const carte = (pg) => pg.evaluate(() => { const r = window.__ombres['VRM-BILAN']; if (!r) return { hote: !!document.querySelector('vrm-bilan'), vus: [] }; const vus = [...r.querySelectorAll('.boite,.contour,.jeton')].filter((e) => { const q = e.getBoundingClientRect(); return q.width && q.height; }).map((e) => e.className); return { hote: true, vus, texte: [...r.querySelectorAll('.boite')].map((e) => e.textContent).join(' ') }; });
const robot = (pg) => pg.evaluate(() => { const r = window.__ombres['VRM-ROBOT']; if (!r) return null; const c = r.querySelector('[data-coin]'), d = r.querySelector('[data-dit]'), l = r.querySelector('[data-robot-bilan-voir]'), b = r.querySelector('.bulle');
  const q = l ? l.getBoundingClientRect() : null;
  return { parle: !!(c && c.hasAttribute('data-parle')), dit: d ? d.textContent.trim() : '', lien: l ? { texte: l.textContent.trim(), href: l.href, cible: l.target, h: Math.round(q.height) } : null, bilan: c && c.getAttribute('data-robot-bilan'), transition: b ? getComputedStyle(b).transitionProperty : '', dits: window.__dits.map((x) => x.t) }; });
const attendre = async (pg, f, ms = 6000) => { const t = Date.now(); let v = null; while (Date.now() - t < ms) { v = await robot(pg); if (v && f(v)) return v; await pg.waitForTimeout(60); } return v; };

(async () => {
  const nav = await pw.chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    dit(!!BILAN && !!ROBOT, 'vrm-bilan.js et vrm-capte.js sont livrés', EXT);
    for (const largeur of [1512, 390]) {
      const L = largeur + ' px';
      // RB1 + RB2 : « +1 annonce dans VRM », une fois, aucune carte
      {
        const { ctx, pg } = await ouvrir(nav, { largeur, hauteur: largeur < 500 ? 844 : 900 });
        const b = BIL();
        await pg.evaluate(({ b, l }) => window.__envoyer({ from: 'vrm-bilan-fond', action: 'bilan', bilan: b, lignes: l }), { b, l: LIGNES });
        const r1 = await attendre(pg, (v) => v.parle && /annonce dans VRM/.test(v.dit) && !!v.lien);
        await pg.waitForTimeout(500);
        const c1 = await carte(pg);
        await pg.screenshot({ path: path.join(SORTIE, `robot-bilan-${largeur}.png`) });
        dit(!c1.vus.length && !/nouvelle annonce dans VRM|Ajouté à VRM/.test(c1.texte || ''), `RB1 ${L} : aucune carte « Ajouté à VRM » en bas à droite (ni pastille, ni contour)`, JSON.stringify(c1));
        dit(r1 && r1.dit === '+1 annonce dans VRM', `RB2 ${L} : le robot dit « +1 annonce dans VRM »`, JSON.stringify(r1));
        dit(r1 && r1.lien && r1.lien.texte === 'Voir dans VRM' && r1.lien.href === 'https://vrm.center/?tab=annonces' && r1.lien.cible === '_blank' && r1.lien.h >= 44, `RB2 ${L} : « Voir dans VRM » est un lien de la bulle (Annonces, nouvel onglet, 44 px au doigt)`, JSON.stringify(r1 && r1.lien));
        await pg.evaluate(({ b, l }) => window.__envoyer({ from: 'vrm-bilan-fond', action: 'bilan', bilan: b, lignes: l }), { b, l: LIGNES });   // le même bilan, renvoyé
        await pg.waitForTimeout(6500);
        const r2 = await robot(pg), c2 = await carte(pg);
        const fois = (r2 ? r2.dits : []).filter((t) => /annonce dans VRM/.test(t)).length;
        dit(r2 && fois === 1 && !r2.parle && !c2.vus.length, `RB2 ${L} : dit UNE fois (le même bilan n'est pas redit), puis la bulle repart ; toujours aucune carte`, JSON.stringify({ dits: r2 && r2.dits, parle: r2 && r2.parle, c2 }));
        await ctx.close();
      }
    }
    // RB3 : pas su ⇒ rien
    {
      const { ctx, pg } = await ouvrir(nav);
      await pg.evaluate((b) => window.__envoyer({ from: 'vrm-bilan-fond', action: 'bilan', bilan: b, lignes: [] }), BIL({ nouveaux: { ventes: null, achats: null, annonces: null }, pasSu: 'ecriture-ratee', anomalies: [{ code: 'ecriture-ratee', type: 'annonces' }] }));
      await pg.waitForTimeout(3000);
      const r = await robot(pg), c = await carte(pg);
      dit(r && !r.dits.length && !c.vus.length, 'RB3 « pas su » : le robot ne dit aucun nombre, aucune carte', JSON.stringify({ r, c }));
      await ctx.close();
    }
    // RB4 : la ligne « Lu » de la même lecture prend le bilan (une bulle)
    {
      const { ctx, pg } = await ouvrir(nav);
      const t = Date.now();
      await pg.evaluate(({ b, t }) => { window.__poser({ vrmRobotLus: [{ id: 'lbanc1', at: t, p: 'vinted', c: '5011', s: 'ventes', lus: 3, nv: 1 }] }); window.__envoyer({ from: 'vrm-bilan-fond', action: 'bilan', bilan: b, lignes: [] }); }, { b: BIL({ nouveaux: { ventes: 1, achats: 0, annonces: 1 } }), t });
      const r = await attendre(pg, (v) => v.parle && /annonce dans VRM/.test(v.dit));
      await pg.screenshot({ path: path.join(SORTIE, 'robot-bilan-fusion-1512.png') });
      await pg.waitForTimeout(5500);
      const r2 = await robot(pg);
      dit(r && /^1 vente captée · \+1 annonce dans VRM$/.test(r.dit) && !!r.lien, 'RB4 « Lu » et le bilan de la même lecture : UNE bulle, la vente pas redite', JSON.stringify(r));
      dit(r2 && r2.dits.length === 1, 'RB4 une seule phrase pour cette lecture', JSON.stringify(r2 && r2.dits));
      await ctx.close();
    }
    // RB5 : mouvement réduit ⇒ fondu
    {
      const { ctx, pg } = await ouvrir(nav, { largeur: 390, hauteur: 844, mouvement: 'reduce' });
      await pg.evaluate((b) => window.__envoyer({ from: 'vrm-bilan-fond', action: 'bilan', bilan: b, lignes: [] }), BIL());
      const r = await attendre(pg, (v) => v.parle && /annonce dans VRM/.test(v.dit));
      dit(r && r.dit === '+1 annonce dans VRM' && r.transition === 'opacity', 'RB5 mouvement réduit : la ligne est dite, la bulle n’a qu’un fondu', JSON.stringify(r && { dit: r.dit, tr: r.transition }));
      await ctx.close();
    }
    // RB6 : plus l'ancien « VRM. »
    dit(!!BILAN && !/M2 2 8 18 14 2/.test(BILAN) && /logo-vrm-96\.png/.test(BILAN), 'RB6 vrm-bilan.js ne dessine plus l’ancien « VRM. » : la marque du panneau (logo-vrm-96.png)');
  } finally { await nav.close(); }
  console.log(`\nrobot-bilan : ${ok} ✅, ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
