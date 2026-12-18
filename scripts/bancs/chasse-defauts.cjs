process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  CHASSE AUX DÉFAUTS (18 déc., Julien : « un bouton pas beau, des bugs visuels, des incohérences, deux boutons qui font
//  la même chose avec des noms différents ») — les défauts SÛRS corrigés, jugés sur l'app RENDUE : réglage « comme
//  Julien » (_comme-julien.cjs : sa barre, sombre, trois comptes Vinted, données inventées), vrai `dist/`, 390 tactile
//  et 1512 ; `BANC_DIST` (avant/après), `LARGEURS=390,1512`, `SHOTS=<dossier>`. Récit : docs/passation/2026-12-18-chasse-defauts.md.
//
//    F1 Favoris PAS LUS (aucune extension) : la phrase du vide « Favoris pas lus », et AUCUN « 0 favori · 0 à écrire » à côté
//       (« rien lu ne vaut pas rien », §5) — avant : les deux à la fois, l'un contredisant l'autre ;
//    V1 (390) le même mot pour le même geste : la rangée d'Aujourd'hui qui OUVRE les ventes à envoyer dit le mot du groupe qu'elle
//       ouvre dans Ventes (« À envoyer »), jamais « À expédier » d'un côté et « À envoyer » de l'autre ;
//    P1 Prix du marché : un montant de 1 000 € ou plus sépare ses milliers comme partout (« 21 634,60 € », jamais « 21634,60 »),
//       sur UNE ligne avec son « € » (jamais « € » seul dessous), sans déborder de la carte ;
//    A1 Connexions de l'extension : le titre (et chaque texte de l'écran) porte l'apostrophe typographique « ’ », comme le reste ;
//    L1 la pilule Vinted ALLUMÉE de la rangée des sites (Ventes, Annonces) : le V se dessine — la boîte de la marque sans fond, et
//       dans sa capture l'encre couvre moins de 85 % de la boîte (le V mesuré : 64 %) ; avant : un rectangle plein « ▮ 30 » (100 %).
//  SUITE (18 déc. soir, « fais tout bien ») :
//    M1 (les textes) le même mot partout : aucun texte français visible ne dit « à expédier » (on dit « à envoyer », le mot de
//       Ventes) ; le Stock vide dit « meuble » comme l'ordinateur et « Mes meubles », jamais « étagère » ;
//    S2 Ventes · eBay : la ligne « Ventes en cours de lecture » (qui parle des comptes VINTED) ne s'y montre pas — elle doublait le
//       « pas encore lu » du site ; sur Ventes (« Tous ») elle est toujours là (sinon le contrôle ne jugerait rien) ;
//    S3 (1512) Aujourd'hui : jamais l'île « Mis à jour à hh:mm » à côté de « ● Mis à jour à l'instant » de l'en-tête ;
//    S4 (1512) Paramètres : la carte du compte CHOISIE (son détail « Mon compte » à droite) se voit choisie, comme une catégorie ;
//    S5 (390) Automatismes : les titres de toutes les rangées (à chevron ou à interrupteur à part) commencent au même pixel ;
//    S6 Prix du marché : les modèles s'écrivent comme leur marque (« XT-6 », « Gel-Kayano », jamais « Xt 6 », « Gel Kayano ») ;
//       la carte, le titre « Top ventes » et « Par modèle » commencent au même bord que le grand titre.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const B = require('./_base-messages-stock.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const URL = () => `http://localhost:${P.PORT}`;
let ko = 0;
const dire = (ok, l) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}`); };
const cap = async (o, nom) => { if (process.env.SHOTS) await o.pg.screenshot({ path: path.join(process.env.SHOTS, nom + '.png') }).catch(() => {}); };
// Échelle 1 (la machine des bancs est partagée) : la même mise en page que l'iPhone, moins de mémoire.
const ouvrir = (nav, W) => { const cx = J.contexte(W); if (cx) cx.deviceScaleFactor = 1; return P.ouvrir(nav, { W, sombre: true, dsf: 1, b: J.base(), url: '/manifest.webmanifest', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: cx }); };
const aller = async (o, tab) => { await o.pg.goto(`${URL()}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }).catch(() => {}); await P.pret(o.pg); };
const texte = (o, sel) => o.pg.evaluate((s) => { const e = document.querySelector(s); return e && e.getClientRects().length ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, sel);

// ── M1 les textes (la source, une fois) : le mot de Ventes partout ──
{ const fs = require('fs'); const dos = path.join(__dirname, '..', '..', 'src', 'i18n', 'langues', 'fr'); const fautes = []; let vide = null;
  // `vt.expedier` n'est rendu nulle part : c'est l'ancien mot que la mutation d'audit-statut-commandes remet dans la liste native.
  const SAUF = new Set(['vt.expedier']);
  const valeurs = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(valeurs) : []);
  for (const f of fs.readdirSync(dos).filter((x) => x.endsWith('.js'))) {
    let src = fs.readFileSync(path.join(dos, f), 'utf8').replace(/^export default /m, 'module.exports = ').replace(/^export const \w+ = /m, 'module.exports = ');
    let o = null; try { const m = { exports: {} }; new Function('module', 'exports', src)(m, m.exports); o = m.exports; } catch (_) { o = null; }
    if (!o || typeof o !== 'object') continue;
    for (const [k, v] of Object.entries(o)) { if (SAUF.has(k)) continue; for (const t of valeurs(v)) if (/(^|[^’'\p{L}])à expédier/iu.test(t)) fautes.push(k); if (/^v4st\.vide\./.test(k)) vide = (vide || '') + ' ' + valeurs(v).join(' '); }
  }
  dire(!fautes.length, `M1 aucun texte visible ne dit « à expédier » (le mot de Ventes : « à envoyer ») (${fautes.slice(0, 8).join(', ')})`);
  dire(!!vide && /meuble/i.test(vide) && !/étagère/i.test(vide), `M1 le Stock vide dit « meuble » comme l'ordinateur (« ${(vide || '').trim()} »)`); }

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) {
      const v = `${W} sombre`;
      // ── F1 Favoris pas lus ──
      { const o = await ouvrir(nav, W); await aller(o, 'favoris');
        await o.pg.waitForFunction(() => /Favoris pas lus/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
        const r = await o.pg.evaluate(() => { const c = document.querySelector('[data-fc-compte]'); return { pasLu: /Favoris pas lus/.test(document.body.innerText), compte: c && c.getClientRects().length ? c.innerText.trim() : null }; });
        dire(r.pasLu && !(r.compte && /\b0 favori/.test(r.compte)), `${v} · F1 Favoris pas lus : aucun « 0 favori » à côté (${JSON.stringify(r)})`);
        await cap(o, `${W}-favoris`); await o.ctx.close().catch(() => {}); }
      // ── V1 le même mot : Aujourd'hui ⇒ Ventes (au téléphone : à 1512, Ventes est un tableau, sans titre de groupe) ──
      if (W < 600) { const o = await ouvrir(nav, W); await aller(o, 'journee');
        await o.pg.waitForSelector('[data-v4-info="expedier"]', { timeout: 20000 }).catch(() => {});
        const lib = await texte(o, '[data-v4-info="expedier"]');
        await aller(o, 'ventes');
        await o.pg.waitForFunction(() => /À (envoyer|expédier) ·/.test(document.querySelector('.vrm-main') ? document.querySelector('.vrm-main').innerText : ''), null, { timeout: 20000 }).catch(() => {});
        const grp = await o.pg.evaluate(() => { const m = /(À (?:envoyer|expédier)) ·/.exec((document.querySelector('.vrm-main') || document.body).innerText); return m ? m[1] : null; });
        const mot = lib ? lib.replace(/\s*[\d\s]+$/, '').trim() : null;
        dire(!!mot && !!grp && mot === grp, `${v} · V1 Aujourd'hui « ${mot} » ouvre Ventes « ${grp} » : le même mot`);
        await o.ctx.close().catch(() => {}); }
      // ── P1 Prix du marché ──
      { const o = await ouvrir(nav, W); await aller(o, 'prixmarche');
        await o.pg.waitForSelector('[data-pm-chiffre]', { timeout: 20000 }).catch(() => {});
        const t = await texte(o, '[data-pm-chiffre]');
        const val = await o.pg.evaluate(() => { const c = document.querySelector('[data-pm-valeur]'); return c ? Number(c.getAttribute('data-pm-valeur')) / 100 : null; });
        dire(t != null && val != null && val >= 1000 && !/\d{4}/.test(t) && /\d{1,3}[\s\u00a0\u202f]\d{3}/.test(t), `${v} · P1 Prix du marché : milliers séparés (« ${t} », valeur ${val})`);
        // … et le montant ne se casse pas : « € » jamais seul sur sa ligne, rien ne déborde de la carte.
        const g = await o.pg.evaluate(() => { const c = document.querySelector('[data-pm-chiffre]'); if (!c) return null; const r = document.createRange(); r.selectNodeContents(c); const lignes = new Set([...r.getClientRects()].filter((q) => q.width > 1).map((q) => Math.round(q.top))); const carte = c.closest('[data-pm-valeur]'); const rc = c.getBoundingClientRect(), rk = carte ? carte.getBoundingClientRect() : rc;
          const nb = c.querySelector('.n-pm-nb'); const ligneNb = nb ? new Set([...nb.getClientRects()].map((q) => Math.round(q.top))).size : null; return { lignes: lignes.size, ligneNb, deborde: rc.right > rk.right + 1 || c.scrollWidth > c.clientWidth + 1 }; });
        dire(!!g && !g.deborde && (g.ligneNb === 1 || (g.ligneNb == null && g.lignes === 1)), `${v} · P1 le montant et son € sur une ligne, sans déborder (${JSON.stringify(g)})`);
        await cap(o, `${W}-prix-marche`); await o.ctx.close().catch(() => {}); }
      // ── L1 la pilule Vinted allumée ──
      let vusL1 = 0;
      for (const tab of ['ventes', 'annonces']) {
        const o = await ouvrir(nav, W); await aller(o, tab);
        await o.pg.waitForSelector('[data-fsc-site="vinted"][aria-pressed="true"] .vrm-marque-site', { timeout: 20000 }).catch(() => {});
        const r = await o.pg.evaluate(() => { const m = document.querySelector('[data-fsc-site="vinted"][aria-pressed="true"] .vrm-marque-site'); if (!m) return null; const b = m.getBoundingClientRect(); return { fond: getComputedStyle(m).backgroundColor, x: b.left, y: b.top, w: b.width, h: b.height }; });
        let encre = null;
        if (r && r.w > 2) {
          const png = await o.pg.screenshot({ clip: { x: r.x - 3, y: r.y, width: r.w + 3, height: r.h } }).catch(() => null);
          if (png) encre = await o.pg.evaluate(async (u) => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data;
            // la référence : le fond de la pilule, 3 px à GAUCHE de la boîte ; l'encre : les pixels de la boîte loin de ce fond
            const o0 = Math.floor(c.height / 2) * c.width * 4; const ref = [d[o0], d[o0 + 1], d[o0 + 2]]; let n = 0, t = 0;
            for (let y = 0; y < c.height; y++) for (let xx = 3; xx < c.width; xx++) { const i = (y * c.width + xx) * 4; t++; if (Math.abs(d[i] - ref[0]) + Math.abs(d[i + 1] - ref[1]) + Math.abs(d[i + 2] - ref[2]) > 120) n++; }
            return t ? Math.round((n / t) * 100) : null; }, 'data:image/png;base64,' + png.toString('base64'));
        }
        if (!r) { console.log(`·  ${v} · L1 ${tab} : aucune pilule Vinted allumée sur cet écran (rien à juger)`); await o.ctx.close().catch(() => {}); continue; }
        vusL1++;
        dire(!!r && /rgba\(0, 0, 0, 0\)|transparent/.test(r.fond) && encre != null && encre < 85, `${v} · L1 ${tab} : la pilule Vinted allumée dessine son V (fond ${r && r.fond}, encre ${encre} %)`);
        await cap(o, `${W}-${tab}-pilule`); await o.ctx.close().catch(() => {});
      }
      dire(vusL1 > 0, `${v} · L1 au moins un écran montre la pilule Vinted allumée (${vusL1})`);
      // ── A1 Connexions de l'extension ──
      { const o = await ouvrir(nav, W); await aller(o, 'connexions');
        await o.pg.waitForFunction(() => /Connexions de l/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
        const r = await o.pg.evaluate(() => { const m = document.querySelector('.vrm-main') || document.body; const droites = (m.innerText.match(/\p{L}'\p{L}/gu) || []); return { titre: /Connexions de l’extension/.test(m.innerText), droites }; });
        dire(r.titre && !r.droites.length, `${v} · A1 Connexions : « ’ » partout (${JSON.stringify(r)})`);
        await o.ctx.close().catch(() => {}); }
      // ── S2 la ligne de lecture Vinted : sur Ventes (Tous) oui, sur Ventes · eBay non ──
      { const o = await ouvrir(nav, W); await aller(o, 'ventes');
        const vu = (o2) => o2.pg.evaluate(() => [...document.querySelectorAll('[data-etat-lecture]')].some((e) => e.getClientRects().length));
        await o.pg.waitForFunction(() => [...document.querySelectorAll('[data-etat-lecture]')].some((e) => e.getClientRects().length), null, { timeout: 15000 }).catch(() => {});
        const tous = await vu(o);
        await aller(o, 'plat_ebay'); await o.pg.waitForTimeout(4000);
        const ebay = await vu(o);
        dire(tous, `${v} · S2 Ventes (Tous) : la ligne « Ventes en cours de lecture » est là (ce que S2 juge existe)`);
        dire(tous && !ebay, `${v} · S2 Ventes · eBay : pas de ligne de lecture VINTED (${JSON.stringify({ tous, ebay })})`);
        await cap(o, `${W}-ventes-ebay`); await o.ctx.close().catch(() => {}); }
      // ── S3 Aujourd'hui (1512) : une seule heure de mise à jour ──
      if (W >= 1024) { const o = await ouvrir(nav, W); await aller(o, 'journee');
        let deux = 0, tete = 0; const t0 = Date.now();
        while (Date.now() - t0 < 9000) { const r = await o.pg.evaluate(() => ({ ile: [...document.querySelectorAll('[data-temps-reel-neuf]')].some((e) => e.getClientRects().length), tete: [...document.querySelectorAll('[data-tete-lu]:not(html)')].some((e) => e.getClientRects().length) })); if (r.tete) tete++; if (r.ile && r.tete) deux++; await o.pg.waitForTimeout(150); }
        dire(tete > 0 && deux === 0, `${v} · S3 Aujourd'hui : jamais l'île « Mis à jour à » à côté de l'heure de l'en-tête (${JSON.stringify({ tete, deux })})`);
        await o.ctx.close().catch(() => {}); }
      // ── S4 Paramètres (1512) : la carte du compte choisie se voit choisie ──
      if (W >= 1024) { const o = await ouvrir(nav, W); await aller(o, 'settings');
        await o.pg.waitForSelector('.vrm-pm-sommaire .vrm-pm-moi', { timeout: 15000 }).catch(() => {}); await o.pg.waitForTimeout(600);
        const r = await o.pg.evaluate(() => { const fond = (e) => { while (e) { const c = getComputedStyle(e).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; e = e.parentElement; } return null; };
          const moi = document.querySelector('.vrm-pm-sommaire .vrm-pm-moi'); const autre = document.querySelector('.vrm-pm-sommaire .vrm-set-ligne:not(.vrm-pm-moi):not([aria-current="true"])');
          const droite = document.querySelector('.vrm-pm-contenu .vrm-pm-cat-h'); return { choisie: moi ? moi.getAttribute('aria-current') : null, droite: droite ? droite.textContent.trim() : null, fondMoi: fond(moi), fondAutre: fond(autre) }; });
        dire(r.choisie === 'true' && !!r.fondMoi && r.fondMoi !== r.fondAutre, `${v} · S4 Paramètres : la carte du compte choisie se distingue (${JSON.stringify(r)})`);
        await cap(o, `${W}-parametres`); await o.ctx.close().catch(() => {}); }
      // ── S5 Automatismes (390) : un seul retrait de titre ──
      if (W < 600) { const o = await ouvrir(nav, W); await aller(o, 'automatisations');
        await o.pg.waitForSelector('.n-rangee .n-rangee-titre', { timeout: 15000 }).catch(() => {}); await o.pg.waitForTimeout(600);
        const r = await o.pg.evaluate(() => { const l = [...document.querySelectorAll('.n-rangee')].filter((x) => x.getClientRects().length && x.querySelector('.n-rangee-icone')).map((x) => ({ ouvre: !!x.querySelector('.n-rangee-ouvre'), t: Math.round(x.querySelector('.n-rangee-titre').getBoundingClientRect().left * 10) / 10 }));
          return { n: l.length, ouvre: l.filter((x) => x.ouvre).length, gauches: [...new Set(l.map((x) => x.t))] }; });
        dire(r.n >= 4 && r.ouvre > 0 && r.ouvre < r.n && r.gauches.length === 1, `${v} · S5 Automatismes : titres alignés, chevron ou interrupteur (${JSON.stringify(r)})`);
        await cap(o, `${W}-automatismes`); await o.ctx.close().catch(() => {}); }
      // ── S6 Prix du marché : noms des modèles, un seul bord ──
      { const o = await ouvrir(nav, W); await aller(o, 'prixmarche');
        await o.pg.waitForSelector('[data-pm-chiffre]', { timeout: 20000 }).catch(() => {}); await o.pg.waitForTimeout(600);
        const r = await o.pg.evaluate(() => { const L = (e) => (e && e.getClientRects().length ? Math.round(e.getBoundingClientRect().left) : null);
          const noms = [...document.querySelectorAll('.n-pm-graphe-nom, .n-pm-top-nom, .n-pm-modele-nom')].map((e) => e.textContent.trim());
          const h1 = [...document.querySelectorAll('.vrm-main h1')].find((e) => e.getClientRects().length);
          const sections = [...document.querySelectorAll('.n-pm .n-pm-section')].map(L);
          return { noms: noms.filter((t) => /\bXt 6\b|\bGel (Kayano|Nimbus|Lyte|Resolution)\b|\bP 6000\b|\bSl 72\b/.test(t)), xt: noms.some((t) => /XT-6/.test(t)), titre: L(h1), carte: L(document.querySelector('[data-pm-valeur]')), sections }; });
        dire(r.xt && !r.noms.length, `${v} · S6 Prix du marché : les modèles s'écrivent comme leur marque (${JSON.stringify(r.noms)})`);
        const bords = [r.titre, r.carte, ...r.sections].filter((x) => x != null);
        dire(r.titre != null && r.carte != null && r.sections.length > 0 && bords.every((x) => Math.abs(x - r.titre) <= 1), `${v} · S6 Prix du marché : un seul bord à gauche (${JSON.stringify({ titre: r.titre, carte: r.carte, sections: r.sections })})`);
        await cap(o, `${W}-prix-marche-suite`); await o.ctx.close().catch(() => {}); }
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(ko ? `\n❌ chasse-defauts : ${ko} rouge(s)` : '\n✅ chasse-defauts : tout est vert');
  process.exit(ko ? 1 : 0);
})();
