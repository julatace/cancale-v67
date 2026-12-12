'use strict';
// ═══════════════════════════════════════════════════════════════════════════
// BANC « UNE VÉRITÉ » (12 déc., lot une-verite) — un nom par écran, un verbe, un nombre partout
// ═══════════════════════════════════════════════════════════════════════════
// Le regard extérieur du 12 déc. : trois « Mes comptes », un « Prêt » vert à côté de « mets à jour », trois nombres « à régler »,
// « Rien pour l'instant » sous une alerte, Automatismes = une feuille sur une page vide, la loupe qui propose « Baisser » sur un
// article vendu, la fiche ouverte DERRIÈRE la loupe, les commandes du studio en haut, l'île « Mis à jour » sur le titre, les vues
// d'un site sans le site. Chaque contrôle lit des data-* et des nombres, jamais un libellé (§6.4). Il ÉCHOUE sur le code d'avant
// (BANC_DIST=<dist d'avant>), et par mutation (docs/passation/2026-12-12-une-verite.md).
//   node scripts/bancs/une-verite.cjs                    (dist/ ; LARGEURS=390,1512 ; SHOTS=<dossier des captures>)
// Base : la démo v4 (_base-demo-v4.cjs), sombre ; une seule Chromium à la fois.
const path = require('path');
const fs = require('fs');
process.env.VIGNETTES_V4 = '1';
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));

const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-une-verite');
fs.mkdirSync(SHOTS, { recursive: true });
const LARGEURS = (process.env.LARGEURS || '390,1512').split(',').map(Number);
const SEULS = (process.env.SEULS || '').split(',').filter(Boolean);
let verts = 0, rouges = 0;
const dit = (ok, quoi, detail) => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''}`); };
const EXT_ATTENDUE = (() => { const m = /(?:export )?const EXT_ATTENDUE\s*=\s*['"]([\d.]+)['"]/.exec(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8')); return m ? m[1] : '0.0.0'; })();
const cmpV = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; };

function demo() { const b = fabriquerDemo(); b.main[0].data.vrm_plateformes_affichees = { sites: ['vinted', 'leboncoin', 'ebay', 'vestiaire'], at: '2026-11-01T10:00:00.000Z' }; return b; }
// Les versions d'extension que la démo déclare (lignes `ext_appareil_*`) : la règle « toutes en retard ⇒ jamais Prêt » se juge dessus.
function versionsDemo(b) { const out = []; for (const [k, v] of Object.entries(b)) { if (!Array.isArray(v)) continue; for (const r of v) { if (r && /^ext_appareil_/.test(String(r.id || '')) && r.data) out.push(String(r.data.ver || r.data.version || '')); } } return out.filter(Boolean); }

async function ouvrir(nav, W, q, attente = 2500) {
  const o = await P.ouvrir(nav, { W, sombre: true, b: demo(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: 1,
    ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
  await o.pg.goto(`http://localhost:${P.PORT}/${q}`, { waitUntil: 'domcontentloaded' });
  await P.pret(o.pg); await o.pg.waitForTimeout(attente);
  return o;
}
const vis = `(e)=>!!e&&e.getClientRects().length>0&&!e.closest('[hidden],[inert]')&&getComputedStyle(e).visibility!=='hidden'`;
const capt = async (o, nom) => { await o.pg.screenshot({ path: path.join(SHOTS, `${nom}.png`) }).catch(() => {}); };
const veut = (k) => !SEULS.length || SEULS.includes(k);

const CAS = {
  // 1. UN « Mes comptes » : vintedaccounts = la liste (et son « Ajouter ») ; adistance = un autre écran qui y renvoie.
  async comptes(nav, W) {
    const a = await ouvrir(nav, W, '?tab=vintedaccounts'); await capt(a, `comptes-${W}`);
    const ra = await a.pg.evaluate(() => ({ e: (document.querySelector('[data-ecran-comptes]') || {}).getAttribute?.('data-ecran-comptes') || null, ajout: document.querySelectorAll('[data-aj-ajouter]').length }));
    await a.ctx.close();
    const d = await ouvrir(nav, W, '?tab=adistance'); await capt(d, `adistance-${W}`);
    const rd = await d.pg.evaluate(() => ({ e: (document.querySelector('[data-ecran-comptes]') || {}).getAttribute?.('data-ecran-comptes') || null, vers: document.querySelectorAll('[data-adist-vers-comptes]').length, ajout: document.querySelectorAll('[data-aj-ajouter]').length }));
    await d.ctx.close();
    dit(ra.e === 'liste' && ra.ajout === 1, `[${W}] 1 « Mes comptes » (vintedaccounts) porte LA liste et UN « Ajouter »`, ra);
    dit(rd.e === 'distance' && rd.vers === 1 && rd.ajout === 0, `[${W}] 1 « À distance » n'est pas une 2e liste : une rangée vers Mes comptes, aucun « Ajouter »`, rd);
  },
  // 2. Brancher VRM : jamais « prêt » avec une extension seulement trop ancienne ; une étape requise jamais « fait » après une « à faire ».
  async brancher(nav, W) {
    const o = await ouvrir(nav, W, '?tab=extension', 4000); await capt(o, `brancher-${W}`);
    const r = await o.pg.evaluate(() => ({ g: (document.querySelector('[data-br-global]') || {}).getAttribute?.('data-br-global') || null,
      e: [...document.querySelectorAll('[data-br-etape]')].map((x) => [x.getAttribute('data-br-etape'), x.getAttribute('data-br-etat'), x.getAttribute('data-br-raison')]) }));
    await o.ctx.close();
    const req = ['installer', 'connecter', 'comptes'].map((k) => (r.e.find((x) => x[0] === k) || [k, null, null]));
    let ordre = true; for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (req[i][1] !== 'fait' && req[j][1] === 'fait') ordre = false;
    dit(!!r.g && req.every((x) => x[1]) && ordre, `[${W}] 2 une étape requise n'est jamais « Fait » après une étape « À faire »`, r.e);
    const vers = versionsDemo(demo()); const toutesVieilles = vers.length > 0 && vers.every((v) => cmpV(v, EXT_ATTENDUE) < 0);
    const ici = req[0][2] === 'ici' || req[0][2] === 'maj';
    dit(!toutesVieilles || ici || (r.g !== 'pret' && req[0][1] !== 'fait'), `[${W}] 2 extension(s) d'ailleurs toutes trop anciennes (${vers.join(',')} < ${EXT_ATTENDUE}) ⇒ ni « Prêt » ni « Extension · Fait »`, { global: r.g, installer: req[0] });
  },
  // 3. « N choses à régler » : le nombre d'Aide = celui de « Tout va bien ? » (un propriétaire).
  async aregler(nav, W) {
    const o = await ouvrir(nav, W, '?tab=settings&reglage=toutvabien', 3000);
    await o.pg.waitForSelector('[data-tvb-a-faire]', { timeout: 45000 }).catch(() => {});
    await o.pg.waitForTimeout(6000);   // les sondes répondent
    const nTvb = await o.pg.evaluate(() => { const e = document.querySelector('[data-tvb-a-faire]'); return e ? Number(e.getAttribute('data-tvb-a-faire')) : null; });
    await capt(o, `toutvabien-${W}`);
    await o.pg.goto(`http://localhost:${P.PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg);
    await o.pg.waitForSelector('[data-categorie-ouvrir]', { timeout: 60000 }).catch(() => {}); await o.pg.waitForTimeout(1200);
    await o.pg.evaluate(`(()=>{const v=${vis};const e=[...document.querySelectorAll('[data-categorie-ouvrir="aide"]')].find(v);e&&e.click()})()`);
    await o.pg.waitForTimeout(2500); await capt(o, `aide-${W}`);
    const aide = await o.pg.evaluate(`(()=>{const v=${vis};const e=[...document.querySelectorAll('[data-reglages-alerte]')].find(v);return e?{n:e.getAttribute('data-a-regler')}:null})()`);
    await o.ctx.close();
    const nAide = aide ? aide.n : null;
    dit(nTvb !== null && (nTvb === 0 ? !aide : !!aide && nAide === String(nTvb)), `[${W}] 3 Aide dit le MÊME nombre « à régler » que « Tout va bien ? »`, { toutVaBien: nTvb, aide: nAide });
  },
  // 4. La cloche : sous une alerte réelle (l'en-tête), jamais « Rien pour l'instant ».
  async cloche(nav, W) {
    const o = await ouvrir(nav, W, '?tab=journee', 4000);
    await o.pg.evaluate(`(()=>{const v=${vis};const e=[...document.querySelectorAll('[data-tete-cloche]')].find(v);e&&e.click()})()`);
    await o.pg.waitForSelector('[data-centre-notifs]', { timeout: 15000 }).catch(() => {}); await o.pg.waitForTimeout(4000); await capt(o, `cloche-${W}`);
    const r = await o.pg.evaluate(`(()=>{const v=${vis};const t=[...document.querySelectorAll('[data-centre-fraicheur]')].find(v);return {tete:!!(t&&t.innerText.trim()),vide:[...document.querySelectorAll('[data-centre-vide]')].filter(v).length,etat:(document.querySelector('[data-centre-notifs]')||{getAttribute:()=>null}).getAttribute('data-centre-etat')}})()`);
    await o.ctx.close();
    dit(!(r.tete && r.vide), `[${W}] 4 pas de « vide » sous une alerte réelle de la cloche${r.tete ? '' : ' (pas d’alerte dans cette base : rien à juger)'}`, r);
  },
  // 5. Automatismes : un VRAI écran (la liste, l'état de chacun), plus une feuille sur une page vide.
  async automatismes(nav, W) {
    const o = await ouvrir(nav, W, '?tab=automatisations', 3000); await capt(o, `automatismes-${W}`);
    const r = await o.pg.evaluate(`(()=>{const v=${vis};return {ecran:[...document.querySelectorAll('[data-ecran-automatismes]')].filter(v).length,types:[...document.querySelectorAll('[data-auto-type]')].filter(v).map(e=>e.getAttribute('data-auto-type')+':'+e.getAttribute('data-auto-etat')),feuille:document.querySelectorAll('[data-auto-redirige]').length,geste:[...document.querySelectorAll('[data-auto-regler]')].filter(v).length}})()`);
    await o.ctx.close();
    dit(r.ecran === 1 && r.types.length === 3 && r.feuille === 0 && r.geste === 1, `[${W}] 5 Automatismes : un écran, 3 automatismes et leur état, UN geste`, r);
  },
  // 6. La loupe sur un article VENDU : ni Baisser, ni Republier, ni Publier partout, ni Au Stock ; Entrée ⇒ la fiche SEULE.
  async loupe(nav, W) {
    const o = await ouvrir(nav, W, '?tab=journee', 3000);
    await o.pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:fiche-article', { detail: '12' })));
    await o.pg.waitForSelector('[data-recherche-panneau][data-recherche-pret="1"]', { timeout: 20000 }).catch(() => {}); await o.pg.waitForTimeout(3000); await capt(o, `loupe-${W}`);
    const r = await o.pg.evaluate(() => ({ ventes: [...document.querySelectorAll('[data-tout-vente]')].map((e) => e.getAttribute('data-tout-vente')),
      vendu: (document.querySelector('[data-recherche-vendu]') || { getAttribute: () => null }).getAttribute('data-recherche-vendu'),
      actions: [...document.querySelectorAll('[data-recherche-groupe="action"] [data-recherche-action]')].map((e) => e.getAttribute('data-recherche-action')) }));
    const VENTE = ['baisser-prix', 'republier-num', 'partout-num', 'stock-num'];
    dit(r.ventes.includes('vinted') && !!r.vendu && !r.actions.some((a) => VENTE.includes(a)) && r.actions.includes('vente-num'), `[${W}] 6 N°12 vendu : « Voir la vente » (et « Imprimer » s'il a un bordereau), aucune action d'article en vente`, r);
    // Entrée ⇒ la première ligne (la fiche) : la loupe se ferme, la fiche est seule.
    await o.pg.evaluate(() => { const l = document.querySelector('[data-tout-parcours], [data-tout-annonce], [data-tout-vente]'); if (l) l.click(); });
    await o.pg.waitForSelector('[data-fiche-paire]', { timeout: 15000 }).catch(() => {}); await o.pg.waitForTimeout(1500); await capt(o, `loupe-fiche-${W}`);
    const f = await o.pg.evaluate(`(()=>{const v=${vis};return {fiche:[...document.querySelectorAll('[data-fiche-paire]')].filter(v).length,loupe:[...document.querySelectorAll('[data-recherche-panneau]')].filter(v).length}})()`);
    await o.ctx.close();
    dit(f.fiche >= 1 && f.loupe === 0, `[${W}] 6 la fiche ouverte depuis la loupe est SEULE (la liste fermée, son Retour visible)`, f);
  },
  // 7. Le studio : commandes EN BAS (sous le milieu de l'écran), « Terminer » éteint à 0 photo.
  async studio(nav, W) {
    const o = await ouvrir(nav, W, '?tab=menu', 2500);
    await o.pg.evaluate(`(()=>{const v=${vis};const e=[...document.querySelectorAll('button,[role="button"],a')].filter(v).find(e=>e.matches('[data-n-plus-entree="photos"],[data-nav-entree="photos"],[data-menu-entree="photos"]'));if(e){e.click();return}const t=[...document.querySelectorAll('button,[role="button"],a')].filter(v).find(e=>/^Photos$/i.test((e.innerText||'').trim()));t&&t.click()})()`);
    await o.pg.waitForSelector('[data-stu-viseur]', { timeout: 20000 }).catch(() => {}); await o.pg.waitForTimeout(2500); await capt(o, `studio-${W}`);
    const r = await o.pg.evaluate(() => { const h = innerHeight; const q = (s) => document.querySelector(s); const t = q('[data-stu-terminer]'), d = q('[data-stu-declencheur]'), g = q('[data-stu-galerie]');
      const y = (e) => (e ? Math.round(e.getBoundingClientRect().top) : null);
      return { viseur: !!q('[data-stu-viseur]'), h, terminer: y(t), declencheur: y(d), galerie: y(g), n: t ? t.getAttribute('data-stu-terminer') : null, eteint: t ? t.disabled : null,
        fond: t ? getComputedStyle(t).backgroundColor : null }; });
    await o.ctx.close();
    const bas = r.viseur && [r.terminer, r.declencheur, r.galerie].every((v) => v !== null && v > r.h / 2);
    dit(bas, `[${W}] 7 studio : déclencheur, galerie et Terminer sous le milieu de l'écran (jamais sur le cadre, en haut)`, r);
    dit(r.n === '0' && r.eteint === true && !/rgb\(255, 255, 255\)/.test(String(r.fond)), `[${W}] 7 « Terminer » à 0 photo : éteint et sans l'aplat blanc d'un bouton actif`, { n: r.n, eteint: r.eteint, fond: r.fond });
  },
  // 8. L'île « Mis à jour » : jamais sur le titre ; jamais une capsule vide qui reste en se refermant.
  async ile(nav, W) {
    const o = await ouvrir(nav, W, '?tab=ventes', 500);
    const r = await o.pg.evaluate(async () => {
      const out = { vue: 0, surTitre: 0, capsuleVide: 0, prendToucher: 0 }; const t0 = performance.now(); let depuisFerme = null;
      while (performance.now() - t0 < 30000) {
        const ile = document.querySelector('.n-ile[data-temps-reel-neuf]');
        if (ile) { out.vue++;
          const ri = ile.getBoundingClientRect(); const cs = getComputedStyle(ile);
          if (cs.pointerEvents !== 'none' && Number(cs.opacity) > 0.05) out.prendToucher++;
          for (const h of document.querySelectorAll('h1')) { if (!h.getClientRects().length) continue; const rh = h.getBoundingClientRect();
            if (Math.min(ri.right, rh.right) - Math.max(ri.left, rh.left) > 4 && Math.min(ri.bottom, rh.bottom) - Math.max(ri.top, rh.top) > 4 && Number(cs.opacity) > 0.2) out.surTitre++; }
          if (ile.getAttribute('data-n-ile-phase') === 'ferme') { if (depuisFerme === null) depuisFerme = performance.now(); if (performance.now() - depuisFerme > 250 && Number(cs.opacity) > 0.3) out.capsuleVide++; } else depuisFerme = null;
        }
        await new Promise((x) => setTimeout(x, 40));
      }
      return out;
    });
    await capt(o, `ile-${W}`); await o.ctx.close();
    dit(r.surTitre === 0, `[${W}] 8 l'île « Mis à jour » ne couvre jamais le titre${r.vue ? '' : ' (pas apparue)'}`, r);
    dit(r.prendToucher === 0, `[${W}] 8 l'île « Mis à jour » ne prend aucun toucher (les boutons du haut restent touchables)`, r);
    dit(r.capsuleVide === 0, `[${W}] 8 en se refermant, l'île ne laisse pas de capsule grise vide`, r);
  },
  // 11. Le robot ne dit « Tout est à jour » que sur Aujourd'hui : ailleurs, la liste dit l'état de SA lecture.
  async robot(nav, W) {
    for (const t of ['ventes', 'achats', 'messages']) {
      const o = await ouvrir(nav, W, `?tab=${t}`, 9000); await capt(o, `robot-${t}-${W}`);
      const r = await o.pg.evaluate(`(()=>{const v=${vis};return [...document.querySelectorAll('[data-robot-ligne]')].filter(v).map(e=>e.getAttribute('data-robot-etat'))})()`);
      await o.ctx.close();
      dit(!r.includes('ajour'), `[${W}] 11 ${t} : le robot ne dit pas « Tout est à jour » au-dessus de la liste`, r);
    }
  },
  // 9. Les vues d'un site : l'écran demandé (plat_*) dit SON site et le filtre ; eBay sans compte : quoi + un geste.
  async sites(nav, W) {
    for (const s of ['leboncoin', 'vestiaire', 'ebay']) {
      const o = await ouvrir(nav, W, `?tab=plat_${s}`, 6000); await capt(o, `plat_${s}-${W}`);
      const r = await o.pg.evaluate(`(()=>{const v=${vis};return {tache:[...document.querySelectorAll('[data-tache-site]')].filter(v).map(e=>e.getAttribute('data-tache-site')),vue:[...document.querySelectorAll('[data-tache-vue-site]')].filter(v).map(e=>e.getAttribute('data-tache-vue-site'))}})()`);
      await o.ctx.close();
      dit(r.tache.length > 0 && r.tache.every((x) => x === s) && r.vue.includes(s), `[${W}] 9 ?tab=plat_${s} montre ${s} (et le dit)`, r);
    }
    const o = await ouvrir(nav, W, '?tab=ebay', 5000); await capt(o, `ebay-${W}`);
    const r = await o.pg.evaluate(`(()=>{const v=${vis};const z=document.querySelector('[data-ebe-relie]');return {relie:z?z.getAttribute('data-ebe-relie'):null,vide:[...document.querySelectorAll('[data-ebe-etat="pas-relie"] .n-vide')].filter(v).length,geste:[...document.querySelectorAll('[data-ebe-relier]')].filter(v).length}})()`);
    await o.ctx.close();
    dit(r.relie !== '0' || (r.vide === 1 && r.geste === 1), `[${W}] 9 eBay sans compte : une phrase vide claire et UN geste`, r);
  },
};

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const lancer = () => pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage', '--use-angle=swiftshader'] });
  let nav = await lancer();
  for (const W of LARGEURS) for (const [k, f] of Object.entries(CAS)) {
    if (!veut(k)) continue;
    if (!nav.isConnected()) nav = await lancer();   // une machine chargée peut tuer le navigateur : le cas suivant repart
    try { await f(nav, W); } catch (e) { dit(false, `[${W}] ${k} : le banc a planté`, String(e && e.message || e).slice(0, 200)); }
  }
  await nav.close().catch(() => {}); P.srv.close();
  console.log(`\n${verts} verts, ${rouges} rouges. Captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
