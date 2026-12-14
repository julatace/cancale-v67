// ════════════════════════════════════════════════════════════════════════════
//  BANC « ONGLETS PAR SITE » (14 déc.) — la rangée « Tous les sites · Vinted · Leboncoin · eBay · Vestiaire » se TOUCHE et FILTRE.
//  Julien : « je veux que tu fasses pour les onglets Vinted, Leboncoin, eBay et Vestiaire Collective […] là on ne peut pas cliquer
//  sur les onglets, ça ne marche pas… des personnes peuvent utiliser que pour Vinted » ; « l'utilisateur choisit de trier les onglets
//  par app ou non […] ça ne doit pas casser les liens entre les annonces du même article sur plusieurs plateformes ».
//
//  Vrai `dist/`, base INVENTÉE (Vinted + Leboncoin + eBay + Vestiaire, la base de filtre-plateformes.cjs ; rien de réel).
//  Pour chaque écran (Annonces, Ventes, Achats, Colis à l'ordinateur) au téléphone (390 tactile) et à l'ordinateur (1512) :
//    S1 · la rangée est là avec au moins deux sites ;
//    S2 · chaque pilule de site, touchée AU DOIGT/À LA SOURIS à son centre (jamais un clic de programme), reçoit le toucher
//         (`elementFromPoint` dans la pilule) et devient le choix de l'écran (`data-fp-choix`) ;
//    S3 · la liste CHANGE et ne montre plus que ce site : aucune ligne visible ne porte le logo d'un autre site, au moins une ligne ;
//    S4 · rien ne glisse : les pilules sont à la même place 0,4 s après leur arrivée et 4 s plus tard (un toucher sur eBay qui
//         choisissait Vestiaire : Ventes à l'ordinateur posait ses pilules avant Vinted) ;
//    S5 · le choix est retenu PAR ÉCRAN (Annonces sur Leboncoin n'emmène pas Ventes) ;
//  puis :
//    S6 · un vendeur d'UN seul site (Vinted seul) : pas de pilule « Tous les sites » (rien d'inutile) ;
//    S7 · « Tout ensemble » (Paramètres) : aucune pilule de site, la liste montre TOUS les sites (même avec un choix retenu),
//         les logos de site restent sur les lignes (le lien entre sites n'est pas cassé) ; « Ranger par site » rend le choix retenu ;
//    S8 · Paramètres porte l'interrupteur (`data-reglage-onglets-site`) et il bascule le rangement.
//  Captures : SORTIE (défaut /tmp/banc-onglets-sites) `<ecran>-<fen>-<theme>-<site>.png`. `FENETRES`, `THEMES`, `ECRANS`, `BANC_DIST`.
//  Rouge avant : sur un build d'avant (BANC_DIST), S1 rougit au téléphone (Annonces, Ventes : la rangée n'était que dans une feuille),
//  S4 à l'ordinateur (Ventes) et S6/S7/S8 (ni rangée réduite ni réglage).
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const E = require('./ecrans-verre-2.cjs');
const { baseSite } = require('./minimaliste.cjs');

const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'banc-onglets-sites');
fs.mkdirSync(SORTIE, { recursive: true });
const FENETRES = liste('FENETRES', '390,1512');
const THEMES = liste('THEMES', 'clair,sombre');
const ECRANS = liste('ECRANS', 'annonces,ventes,achats,colis');
const URL = { annonces: '/?tab=annonces', ventes: '/?tab=ventes', achats: '/?tab=achats', colis: '/?tab=colis' };
const CLE = { annonces: 'annonces', ventes: 'ventes', achats: 'achats', colis: 'ventes' };

function ajouterSite(b, site) {
  const x = baseSite(site);
  const ids = new Set(x.rows.filter((r) => /^(lbc_|ebay_|vc_)/.test(r.id)).map((r) => r.id));
  b.rows = b.rows.filter((r) => !ids.has(r.id)); b.rows.push(...x.rows.filter((r) => ids.has(r.id)));
  return b;
}
// Des ACHATS inventés sur Leboncoin et Vestiaire (la même forme que filtre-plateformes.cjs `avecAchats`).
function avecAchats(b) {
  const iso = (j) => new Date(Date.now() - j * 86400000).toISOString();
  const lbc = b.rows.find((r) => r.id === 'lbc_ventes');
  if (lbc) for (let i = 0; i < 3; i++) lbc.data.ventes['A' + i] = { txId: 'A' + i, itemId: String(3300000000 + i), isSeller: false, price: (40 + i) * 100, stepStatus: i ? 'done' : 'shipped', dateVente: iso(i + 2), title: 'Achat Leboncoin banc ' + i };
  const achats = {}; for (let i = 0; i < 2; i++) achats['VA' + i] = { nom: 'Achat Vestiaire banc ' + i, montant: { valeur: 60 + i }, etat: i ? 'Livré' : 'En cours', date: iso(i + 3), compte: 'vcA' };
  b.rows = b.rows.filter((r) => r.id !== 'vc_achats'); b.rows.push({ id: 'vc_achats', data: { achats, lecture: { at: iso(0.02) } } });
  return b;
}
const base = (sites) => avecAchats(sites.reduce((b, s) => ajouterSite(b, s), E.baseFiches()));

let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) verts++; else rouges++; console.log((ok ? '  ✅ ' : '  ❌ ') + quoi + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 600))); return ok; };

// La rangée MONTRÉE d'un écran : ses pilules (clé, centre, nombre).
const rangee = (pg, e) => pg.evaluate((e) => {
  // La rangée MONTRÉE : visible, et celle qui reçoit le doigt (Achats au téléphone garde la rangée de sa vitrine montée sous la
  // tête d'Achats quand Vinted n'est pas coché — l'autre rangée, au-dessus, est celle qu'on touche).
  const q = (b) => b.getBoundingClientRect();
  const vis = [...document.querySelectorAll(`[data-fsc="${e}"]`)].filter((x) => x.getClientRects().length && !x.closest('[hidden],[inert]'));
  const touche = (x) => { const b = x.querySelector('button[data-fsc-site], [data-fsc-choix]') || x; const k = q(b); if (k.bottom < 0 || k.top > innerHeight) return false; const el = document.elementFromPoint(Math.max(1, Math.min(innerWidth - 1, k.x + k.width / 2)), k.y + k.height / 2); return !!el && x.contains(el); };
  const r = vis.find(touche) || vis[0];
  if (!r) return null;
  const nT = (String(r.getAttribute('data-fsc-options') || '').match(/(?:^|\|)toutes:(\d+)/) || [])[1];
  return { choix: r.getAttribute('data-fp-choix'), toutes: !!r.querySelector('[data-fsc-choix="toutes"]'), nToutes: nT == null ? null : Number(nT),
    sites: [...r.querySelectorAll('button[data-fsc-site]')].map((b) => ({ cle: b.getAttribute('data-fsc-site'), n: Number(b.getAttribute('data-fsc-n')), x: Math.round(q(b).x + q(b).width / 2), y: Math.round(q(b).y + q(b).height / 2) })) };
}, e);
// Les lignes visibles de la liste (hors rangée) et les logos de site qu'elles portent.
const lignes = (pg) => pg.evaluate(() => {
  const vis = (e) => { if (!e.getClientRects().length || e.closest('[hidden],[inert],[aria-hidden="true"]')) return false; const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  const SEL = '[data-achats-morceau]:not([data-achats-morceau-vitrine="1"]),[data-tt-ligne],[data-eg-article],[data-vn-rang],[data-vn-route],[data-toutes-vente],[data-av-tuile-site],.n-ar,.n-v4a-liste .n-v3-ligne,[data-ad-v4-article]';
  const L = [...document.querySelectorAll(SEL)].filter(vis).filter((e) => !e.parentElement.closest(SEL) && !e.closest('[data-fsc]'));
  const sites = L.map((e) => { const s = new Set([...e.querySelectorAll('.n-logo-site[data-site],[data-vt-logo-site]')].map((x) => x.getAttribute('data-site') || x.getAttribute('data-vt-logo-site'))); if (e.getAttribute('data-av-tuile-site')) s.add(e.getAttribute('data-av-tuile-site'));
    if (e.getAttribute('data-achats-morceau')) { s.clear(); s.add(e.getAttribute('data-achats-morceau')); }   // Achats : un morceau par site
    // Annonces : un ARTICLE porte les sites de SES annonces (`data-eg-sites`, ses pastilles) — un article sur deux sites reste lié.
    for (const x of String(e.getAttribute('data-eg-sites') || '').split(',').filter(Boolean)) s.add(x); return [...s]; });
  return { n: L.length, sites };
});
async function aller(o, ecran) {
  await o.pg.goto(`http://localhost:${P.PORT}${URL[ecran]}`, { waitUntil: 'domcontentloaded' });
  await P.pret(o.pg);
}
// S4 : les pilules à leur arrivée, puis 4 s plus tard.
async function arrivee(o, e) {
  let r = null;
  for (let i = 0; i < 100 && !(r && r.sites.length); i++) { await o.pg.waitForTimeout(150); r = await rangee(o.pg, e); }
  if (!r || !r.sites.length) return { avant: r, apres: r };
  await o.pg.waitForTimeout(400); const avant = await rangee(o.pg, e);
  await o.pg.waitForTimeout(4000); const apres = await rangee(o.pg, e);
  return { avant, apres };
}

async function principal() {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const fen of FENETRES) for (const th of THEMES) {
      const W = Number(fen), tel = W < 600;
      const o = await P.ouvrir(nav, { W, sombre: th === 'sombre', b: base(['leboncoin', 'ebay', 'vestiaire']), url: '/?tab=journee', api: B.apiVolume });
      await o.pg.evaluate(() => { try { localStorage.removeItem('vrm_filtre_plateformes'); localStorage.removeItem('vrm_onglets_rangement'); } catch (_) {} });
      const pris = {}, totaux = {};
      for (const ecran of ECRANS) {
        if (ecran === 'colis' && tel) continue;   // au téléphone, Colis = Ventes · À envoyer
        const ou = `${fen} ${th} ${ecran}`, e = CLE[ecran];
        await aller(o, ecran);
        const { avant, apres } = await arrivee(o, e);
        if (!dit(!!(apres && apres.sites.length >= 2), `S1 ${ou} : la rangée des sites est là (${apres ? apres.sites.map((s) => s.cle + ' ' + s.n).join(', ') : 'absente'})`, apres)) continue;
        // Le critère du doigt : à l'endroit où chaque pilule est APPARUE, c'est toujours ELLE qui reçoit le toucher 4 s plus tard.
        // Seules comptent les pilules VISIBLES à leur arrivée (dans la partie montrée de la rangée qui défile de côté, sous le fondu
        // exclu) ; une île de notification posée par-dessus à ce moment n'est pas un glissement (elle se renvoie d'un geste).
        const vues = await o.pg.evaluate(([pts, e]) => { const r = [...document.querySelectorAll(`[data-fsc="${e}"] .n-fsc-defile`)].find((x) => x.getClientRects().length); if (!r) return pts; const q = r.getBoundingClientRect(); return pts.filter((p) => p.x > q.left && p.x < q.right - 24); }, [avant.sites, e]);
        const sous = await o.pg.evaluate(([pts, e]) => pts.map((p) => { const el = document.elementFromPoint(p.x, p.y); if (el && el.closest('.n-ile-zone')) return p.cle + '→' + p.cle; const b = el && el.closest('button[data-fsc-site]'); return p.cle + '→' + (b && b.closest(`[data-fsc="${e}"]`) ? b.getAttribute('data-fsc-site') : (el ? (el.className && typeof el.className === 'string' ? el.className.split(' ')[0] : el.tagName) : '?')); }), [vues, e]);
        dit(vues.length >= 1 && sous.every((x) => { const [a, b] = x.split('→'); return a === b; }), `S4 ${ou} : rien ne glisse sous le doigt après l'arrivée des pilules (${sous.join(' ')})`, sous);
        await o.pg.waitForTimeout(1500);
        if (apres.choix !== 'toutes') { const t = await o.pg.locator(`[data-fsc="${e}"] [data-fsc-choix="toutes"]`).filter({ visible: true }).first(); if (await t.count()) await t.click(); await o.pg.waitForTimeout(800); }
        const L0 = await lignes(o.pg);
        await o.pg.screenshot({ path: path.join(SORTIE, `${ecran}-${fen}-${th}-toutes.png`) }).catch(() => {});
        // S10 (revue du 14 déc.) : au téléphone, « Tous » + les sites tiennent dans la largeur, logos et nombres, sans défiler de côté.
        if (tel) { const t = await o.pg.evaluate((e) => { const d = [...document.querySelectorAll(`[data-fsc="${e}"] .n-fsc-defile`)].find((x) => x.getClientRects().length); return d ? { sw: d.scrollWidth, cw: d.clientWidth } : null; }, e);
          dit(!!t && t.sw <= t.cw + 1, `S10 ${ou} : la rangée tient à ${W} px (${t ? t.sw + ' ≤ ' + t.cw : 'absente'})`, t); }
        for (const s of apres.sites) {
          // Un écran posé : la rangée à la même place deux fois de suite (3 s au plus). Au téléphone, Achats d'un autre site que Vinted
          // rend la tête d'Achats d'avant (déjà sur main, hors de ce chantier : dit dans la passation) — le doigt touche l'écran posé.
          let r = await rangee(o.pg, e);
          for (let i = 0, pareil = 0; i < 20 && pareil < 4; i++) { await o.pg.waitForTimeout(300); const r2 = await rangee(o.pg, e); const pos = (x) => x ? x.sites.map((y) => y.cle + y.x + ',' + y.y).join('|') : ''; pareil = pos(r2) === pos(r) ? pareil + 1 : 0; r = r2; }
          const p = r && r.sites.find((x) => x.cle === s.cle);
          if (!p) { dit(false, `S2 ${ou} · ${s.cle} : pilule disparue`); continue; }
          const dessus = await o.pg.evaluate(([x, y, c, e]) => { const el = document.elementFromPoint(x, y); const b = el && el.closest('button[data-fsc-site]'); return b && b.closest(`[data-fsc="${e}"]`) ? b.getAttribute('data-fsc-site') : (el ? el.tagName + '.' + String(el.className).slice(0, 40) : 'rien'); }, [p.x, p.y, s.cle, e]);
          // Au téléphone, une pilule hors de l'écran (la rangée défile de côté) : ramenée par le défilement de la rangée, comme le doigt.
          if (dessus !== s.cle) { await o.pg.locator(`[data-fsc="${e}"] button[data-fsc-site="${s.cle}"]`).filter({ visible: true }).first().scrollIntoViewIfNeeded().catch(() => {}); }
          const r2 = await rangee(o.pg, e); const p2 = r2.sites.find((x) => x.cle === s.cle);
          const dessus2 = await o.pg.evaluate(([x, y, e]) => { const el = document.elementFromPoint(x, y); const b = el && el.closest('button[data-fsc-site]'); return b && b.closest(`[data-fsc="${e}"]`) ? b.getAttribute('data-fsc-site') : (el ? el.tagName + '.' + String(el.className).slice(0, 40) : 'rien'); }, [p2.x, p2.y, e]);
          if (!dit(dessus2 === s.cle, `S2 ${ou} · ${s.cle} : la pilule reçoit le toucher à son centre`, { dessus, dessus2, p, p2 })) await o.pg.screenshot({ path: path.join(SORTIE, `echec-S2-${ecran}-${fen}-${th}-${s.cle}.png`) }).catch(() => {});
          if (tel) await o.pg.touchscreen.tap(p2.x, p2.y); else await o.pg.mouse.click(p2.x, p2.y);
          await o.pg.waitForFunction(([e, c]) => { const r = [...document.querySelectorAll(`[data-fsc="${e}"]`)].find((x) => x.getClientRects().length); return r && r.getAttribute('data-fp-choix') === c; }, [e, s.cle], { timeout: 6000 }).catch(() => {});
          await o.pg.waitForTimeout(900);
          const r3 = await rangee(o.pg, e);
          dit(r3 && r3.choix === s.cle, `S2 ${ou} · ${s.cle} : choisi (data-fp-choix = ${r3 && r3.choix})`);
          // S9 · (14 déc., revue des captures) le fondu de droite ne couvre jamais la pilule choisie.
          const fondu = await o.pg.evaluate(([e, c]) => { const r = [...document.querySelectorAll(`[data-fsc="${e}"]`)].find((x) => x.getClientRects().length); const d = r && r.querySelector('.n-fsc-defile'); const b = r && r.querySelector(`button[data-fsc-site="${c}"]`);
            if (!d || !b) return null; if (r.getAttribute('data-fsc-deborde') !== 'milieu') return { ok: true, sans: true };
            const m = getComputedStyle(d).maskImage || getComputedStyle(d).webkitMaskImage || ''; const debut = parseFloat(getComputedStyle(d).getPropertyValue('--n-fsc-fondu')); const rd = d.getBoundingClientRect(), rb = b.getBoundingClientRect();
            const debutPx = Number.isFinite(debut) ? debut : rd.width - 28; return { ok: rb.right - rd.left <= debutPx + 0.6, fin: Math.round(rb.right - rd.left), debut: debutPx, m: m.slice(0, 60) }; }, [e, s.cle]);
          dit(!!fondu && fondu.ok, `S9 ${ou} · ${s.cle} : le fondu ne couvre pas la pilule choisie`, fondu);
          const L = await lignes(o.pg);
          const autres = L.sites.filter((x) => x.length && !x.includes(s.cle));
          dit(L.n > 0 && !autres.length, `S3 ${ou} · ${s.cle} : la liste ne montre que ${s.cle} (${L.n} lignes visibles)`, { n: L.n, autres: autres.slice(0, 5) });
          // La liste change quand « Tous » montrait d'autres sites que celui-ci (sous Vinted, les premières lignes de « Tous » peuvent être Vinted).
          if (L0.sites.some((x) => x.length && !x.includes(s.cle))) dit(JSON.stringify(L) !== JSON.stringify(L0), `S3 ${ou} · ${s.cle} : la liste a changé`);
          await o.pg.screenshot({ path: path.join(SORTIE, `${ecran}-${fen}-${th}-${s.cle}.png`) }).catch(() => {});
          // décocher (choix multiples) : retour à « toutes »
          // … là où la pilule EST maintenant (Achats au téléphone : la rangée descend sous la tête d'Achats quand Vinted n'est pas
          // coché — défaut d'avant ce chantier, dit dans la passation ; à l'ancienne place on touchait « ? »).
          { const r4 = await rangee(o.pg, e); const p4 = (r4 && r4.sites.find((x) => x.cle === s.cle)) || p2;
            if (tel) await o.pg.touchscreen.tap(p4.x, p4.y); else await o.pg.mouse.click(p4.x, p4.y); }
          await o.pg.waitForTimeout(700);
        }
        pris[e] = pris[e] || apres.sites[1].cle;
        const rT = await rangee(o.pg, e); totaux[ecran] = rT && rT.nToutes;
      }
      // S5 : le choix est retenu PAR ÉCRAN.
      if (th === THEMES[0]) {
        await aller(o, 'annonces'); await arrivee(o, 'annonces');
        const r = await rangee(o.pg, 'annonces'); const lbc = r && r.sites.find((x) => x.cle === 'leboncoin');
        if (lbc) { if (tel) await o.pg.touchscreen.tap(lbc.x, lbc.y); else await o.pg.mouse.click(lbc.x, lbc.y); await o.pg.waitForTimeout(900); }
        await aller(o, 'ventes'); await arrivee(o, 'ventes');
        const v = await rangee(o.pg, 'ventes');
        await aller(o, 'annonces'); await arrivee(o, 'annonces');
        const a = await rangee(o.pg, 'annonces');
        dit(v && v.choix === 'toutes' && a && a.choix === 'leboncoin', `S5 ${fen} : choix par écran (Annonces ${a && a.choix}, Ventes ${v && v.choix})`);
        // S7 : « Tout ensemble » — aucun site dans la rangée, tout montré, logos gardés ; puis retour au choix retenu.
        await o.pg.goto(`http://localhost:${P.PORT}/?tab=settings&reglage=onglets-par-site`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg);
        const sw = o.pg.locator('[data-reglage-onglets-site]').filter({ visible: true }).first();
        await sw.waitFor({ timeout: 10000 }).catch(() => {});
        const avantSw = await sw.getAttribute('data-reglage-onglets-site').catch(() => null);
        dit(avantSw === 'site', `S8 ${fen} : Paramètres porte « Ranger les onglets par site » (${avantSw})`);
        await sw.scrollIntoViewIfNeeded().catch(() => {}); await o.pg.waitForTimeout(300);
        await o.pg.screenshot({ path: path.join(SORTIE, `parametres-${fen}-${th}.png`) }).catch(() => {});
        if (avantSw) { await sw.click().catch(() => {}); await o.pg.waitForTimeout(600); }
        const ls = await o.pg.evaluate(() => { try { return localStorage.getItem('vrm_onglets_rangement'); } catch (_) { return null; } });
        dit(ls === 'ensemble', `S8 ${fen} : l'interrupteur pose « Tout ensemble » (${ls})`);
        if (ls !== 'ensemble') await o.pg.evaluate(() => { try { localStorage.setItem('vrm_onglets_rangement', 'ensemble'); } catch (_) {} });
        for (const ecran of ['annonces', 'ventes'].filter((x) => ECRANS.includes(x))) {
          await aller(o, ecran);
          // On attend un ÉTAT (§6.5) : la rangée porte son total et la liste a des lignes (20 s au plus).
          await o.pg.waitForFunction((e) => { const r = [...document.querySelectorAll(`[data-fsc="${e}"]`)].find((x) => x.getClientRects().length); return r && /toutes:\d/.test(r.getAttribute('data-fsc-options') || '') && document.querySelector('[data-tt-ligne],[data-eg-article],[data-vn-rang]'); }, CLE[ecran], { timeout: 20000 }).catch(() => {});
          // Puis le total STABLE (les sites arrivent l'un après l'autre sur une machine chargée) : 2 s sans changer, 20 s au plus.
          { let av = null, stable = 0; for (let i = 0; i < 80 && stable < 8; i++) { await o.pg.waitForTimeout(250); const x = await rangee(o.pg, CLE[ecran]); const n = x && x.nToutes; if (n != null && n === av) stable++; else stable = 0; av = n; } }
          const r = await rangee(o.pg, CLE[ecran]); const L = await lignes(o.pg);
          const s = new Set(L.sites.flat());
          dit(!!r && r.sites.length === 0 && (!r.choix || r.choix === 'toutes'), `S7 ${fen} ${ecran} : « Tout ensemble » — aucune pilule de site (${r ? r.sites.length : 'pas de rangée'})`, r);
          // Tout montré : le total de la rangée = celui de « Tous les sites » rangé par site (la liste n'est pas filtrée par le choix retenu).
          dit(r && totaux[ecran] != null && r.nToutes === totaux[ecran], `S7 ${fen} ${ecran} : tout est montré (${r && r.nToutes} = « Tous les sites » ${totaux[ecran]}, choix retenu leboncoin ignoré)`);
          dit(s.size >= 1 && L.n > 0, `S7 ${fen} ${ecran} : les lignes gardent leur pastille de site (${[...s].join(', ')})`);
          await o.pg.screenshot({ path: path.join(SORTIE, `ensemble-${ecran}-${fen}-${th}.png`) }).catch(() => {});
        }
        await o.pg.evaluate(() => { try { localStorage.setItem('vrm_onglets_rangement', 'site'); } catch (_) {} });
        await aller(o, 'annonces'); await arrivee(o, 'annonces');
        const a2 = await rangee(o.pg, 'annonces');
        dit(a2 && a2.choix === 'leboncoin', `S7 ${fen} : « Ranger par site » rend le choix retenu (${a2 && a2.choix})`);
        await o.pg.evaluate(() => { try { localStorage.removeItem('vrm_filtre_plateformes'); } catch (_) {} });
      }
      await o.ctx.close().catch(() => {});
    }
    // S6 : un vendeur Vinted seul.
    for (const fen of FENETRES) {
      const W = Number(fen);
      const o = await P.ouvrir(nav, { W, sombre: false, b: E.baseFiches(), url: '/?tab=journee', api: B.apiVolume });
      await o.pg.evaluate(() => { try { localStorage.removeItem('vrm_filtre_plateformes'); localStorage.removeItem('vrm_onglets_rangement'); } catch (_) {} });
      await aller(o, 'annonces'); await o.pg.waitForTimeout(6000);
      const r = await rangee(o.pg, 'annonces');
      dit(!r || (!r.toutes && r.sites.length <= 1), `S6 ${fen} : Vinted seul — pas de « Tous les sites » qui redit le même nombre (${r ? (r.toutes ? 'Tous + ' : '') + r.sites.map((s) => s.cle).join(',') : 'pas de rangée'})`, r);
      await o.pg.screenshot({ path: path.join(SORTIE, `vinted-seul-annonces-${fen}.png`) }).catch(() => {});
      await o.ctx.close().catch(() => {});
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${rouges ? '❌' : '✅'} onglets-sites : ${verts} vert(s), ${rouges} rouge(s) — captures : ${SORTIE}`);
  process.exit(rouges ? 1 : 0);
}
principal().catch((e) => { console.error(e); process.exit(1); });
