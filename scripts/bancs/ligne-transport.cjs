// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA LIGNE DU TRANSPORT » (13 déc.) — Julien, capture de Kops : « il met le logo Mondial Relay … comme ici », puis
//  « pour les ventes, simplement Mondial Relay, Chronopost, pas le point relais … c'est plutôt pour les colis qui vont arriver,
//  donc pour les achats », et « en route, litige, annulé … sur une seule ligne ».
//
//    node scripts/bancs/ligne-transport.cjs     (BANC_DIST=<dist> · SHOTS=<dossier> · VUES=390-sombre,390-clair)
//
//  Vrai `dist/`, base de démonstration INVENTÉE (`_base-demo-v4`). Jugé par les attributs, jamais un libellé :
//    T1 · Ventes : chaque rangée (À envoyer, En route) porte SA ligne du transport ; le logo est celui de SON bordereau
//         (`transporteurPdf` de SA ligne `email_bord_{tx}`) ; AUCUN point relais sur une vente ;
//    T2 · Achats en route : chaque rangée porte sa ligne ; le point montré est celui du suivi de SA transaction
//         (`harvest_{uid}_suivi_{tx}`.relaisNom), jamais celui d'une autre ; sans point relevé, le transporteur seul (aucun « — ») ;
//    T3 · Ventes et Achats : les quatre statuts sur UNE ligne (même haut, ordre gauche → droite), pilules de 44 au moins.
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const { lancer } = require('./_navigateur.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS || '';
const VUES = String(process.env.VUES || '390-sombre,390-clair').split(',').filter(Boolean);
const IPHONE = (pw.devices && pw.devices['iPhone 13']) || {};
const cleTr = (n) => { const s = String(n || '').toLowerCase(); return /mondial/.test(s) ? 'mondialrelay' : /chrono/.test(s) ? 'chronopost' : /relais ?colis/.test(s) ? 'relaiscolis' : /vinted/.test(s) ? 'vinted' : ''; };
const txDe = (cle) => { const m = String(cle || '').match(/(\d{6,20})/g); return m ? m[m.length - 1] : ''; };

const deroulerTout = async (pg) => pg.evaluate(async () => { for (let i = 0; i < 30; i++) { document.scrollingElement.scrollBy(0, 700); document.querySelectorAll('.vrm-main, .n-page').forEach((x) => { x.scrollTop += 700; }); await new Promise((r) => setTimeout(r, 100)); } });
// (20 déc., train 4) La ligne des statuts peut porter en tête la puce des sites (onglets-sites, `avant`) : les statuts sont alors dans
// un groupe `display: contents` (`.stc-radios`) — on juge les STATUTS (role="radio"), pas les enfants directs. Achats (refonte du
// 19 déc.) : sa ligne est `.av3-onglets` (À retirer · En livraison · À confirmer · Terminés · Annulés).
const pilules = (pg, sel = '.n-cases4.vq-une-ligne') => pg.evaluate((s) => { const l = document.querySelector(s); if (!l) return null;
  return [...l.querySelectorAll('[role="radio"]')].map((c) => { const r = c.getBoundingClientRect(); return { y: Math.round(r.top), x: Math.round(r.left + l.scrollLeft), h: Math.round(r.height) }; }); }, sel);

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await lancer(pw, { executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage', '--renderer-process-limit=1', '--disable-features=site-per-process'] });
  let defauts = 0;
  const dire = (ok, l) => { console.log(`${ok ? '✅' : '❌'} ${l}`); if (!ok) defauts++; };
  const dico = (await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'src', 'i18n', 'langues', 'fr', 'ongletsV3.js')).href)).default;
  if (!dico || !dico['ra.pasDit'] || !dico['ra.domicile']) { console.log('❌ les textes de la rangée d’Achats (ra.pasDit, ra.domicile) sont introuvables'); process.exit(1); }
  const base = `${process.env.BANC_URL || `http://localhost:${P.PORT}`}`;
  try {
    for (const vue of VUES) {
      const [Ws, theme] = vue.split('-'); const W = Number(Ws); const sombre = theme !== 'clair';
      const b = fabriquerDemo();
      const bordTr = new Map(b.rows.filter((r) => /^email_bord_/.test(r.id) && r.data.transporteurPdf).map((r) => [String(r.data.transaction), cleTr(r.data.transporteurPdf)]));
      const arrivee = new Map(b.rows.filter((r) => /^harvest_\d+_suivi_\d+$/.test(r.id)).map((r) => [String(r.data.tx), r.data.relaisNom || '']));
      const o = await P.ouvrir(nav, { W, sombre, b, url: '/manifest.webmanifest', api: B.apiVolume, dsf: 2, contexte: { userAgent: IPHONE.userAgent, deviceScaleFactor: 2 },
        ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
      // ── Ventes
      await o.pg.goto(`${base}/?tab=ventes`, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await P.pret(o.pg); await o.pg.waitForTimeout(2500);
      const pv = await pilules(o.pg);
      // (29 déc.) Depuis le 27 déc. (« litiges, retirés, annulés dans l'app, mêmes noms que l'extension ») la ligne porte aussi Annulées,
      // Retours… : au moins les quatre statuts, TOUS sur UNE ligne qui défile (même haut, de gauche à droite, 44 px au doigt).
      dire(!!pv && pv.length >= 4 && new Set(pv.map((x) => x.y)).size === 1 && pv.every((x, i) => i === 0 || x.x > pv[i - 1].x) && pv.every((x) => x.h >= 44),
        `${vue} · T3 Ventes : les statuts (au moins quatre) sur une ligne (${pv ? pv.map((x) => x.y + '/' + x.h).join(' ') : 'absente'})`);
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await o.pg.screenshot({ path: path.join(SHOTS, `transport-ventes-${vue}.png`) }).catch(() => {}); }
      await deroulerTout(o.pg); await o.pg.waitForTimeout(600);
      const V = await o.pg.evaluate(() => [...document.querySelectorAll('[data-vn-rang], [data-vn-route]')].map((el) => { const t = el.querySelector('[data-vr-transport]');
        return { cle: el.getAttribute('data-vn-rang') || el.getAttribute('data-vn-route'), ligne: !!t, cle_tr: t ? t.getAttribute('data-vr-transport') : null, point: !!el.querySelector('[data-vr-relais], [data-av-relais]') }; }));
      const sansLigne = V.filter((x) => !x.ligne), avecPoint = V.filter((x) => x.point);
      const fauxTr = V.filter((x) => { const a = bordTr.get(txDe(x.cle)); return x.cle_tr ? x.cle_tr !== a : !!a; });
      dire(V.length >= 30 && !sansLigne.length && !avecPoint.length, `${vue} · T1 Ventes : ligne du transport sur ${V.length - sansLigne.length}/${V.length}, aucun point relais (${avecPoint.length})`);
      dire(V.some((x) => x.cle_tr) && !fauxTr.length, `${vue} · T1 le logo est celui de SON bordereau (${V.filter((x) => x.cle_tr).length} logos${fauxTr.length ? ' · faux : ' + fauxTr.slice(0, 3).map((x) => x.cle + '=' + x.cle_tr).join(', ') : ''})`);
      // ── Achats
      await o.pg.goto(`${base}/?tab=achats`, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await P.pret(o.pg); await o.pg.waitForTimeout(2500);
      const pa = await pilules(o.pg, '.av3-onglets');
      // (22 déc., Achats au téléphone — capture de Julien : statuts « coupés des deux côtés ») une GRILLE de tuiles, toutes à l'écran :
      // une ligne, ou des lignes alignées colonne par colonne (même haut par ligne, même hauteur partout), jamais une tuile coupée.
      const ga = await o.pg.evaluate(() => { const l = document.querySelector('.av3-onglets'); if (!l) return null; const s = getComputedStyle(l);
        return { cols: s.display === 'grid' ? s.gridTemplateColumns.split(' ').filter(Boolean).length : 0, W: innerWidth, bords: [...l.querySelectorAll('[role="radio"]')].map((c) => { const r = c.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; }) }; });
      const uneLigne = !!pa && new Set(pa.map((x) => x.y)).size === 1;
      const grille = !!pa && !!ga && ga.cols > 1 && pa.every((x, k) => x.y === pa[k - (k % ga.cols)].y) && ga.bords.every(([l, r]) => l >= 0 && r <= ga.W);
      dire(!!pa && pa.length >= 4 && (uneLigne || grille) && new Set(pa.map((x) => x.h)).size === 1 && pa.every((x) => x.h >= 44), `${vue} · T3 Achats : les statuts sur une ligne ou en grille alignée, tous à l’écran (${pa ? pa.map((x) => x.y + '/' + x.h).join(' ') : 'absente'})`);
      // Les achats EN ROUTE sont sous leur statut (la refonte ouvre sur « À retirer »).
      await o.pg.evaluate(() => { const b = [...document.querySelectorAll('.av3-onglets [role="radio"]')].find((x) => /^En livraison/.test((x.innerText || '').trim())); if (b && b.getAttribute('aria-checked') !== 'true') b.click(); });
      await o.pg.waitForTimeout(1500);
      await deroulerTout(o.pg); await o.pg.waitForTimeout(600);
      // (30 déc., Julien : « un design pour tout », « un colis par ligne, toutes les informations sur cette ligne » — docs/passation/
      // 2026-12-30-achats-une-rangee.md) la rangée unique (`[data-ra]`) : sous le titre, le logo du transporteur, puis le point de CE colis
      // (`data-ra-point`). Point pas lu : le transporteur seul, ou « Transporteur pas encore dit » quand il ne l'est pas non plus — jamais un vide.
      const A = await o.pg.evaluate(() => [...document.querySelectorAll('[data-av3-liste="route"] [data-ra][data-av-tuile]')].map((el) => { const p = el.querySelector('[data-ra-point]'), t = el.querySelector('[data-ra-transport]');
        return { cle: el.getAttribute('data-av-tuile'), cat: el.getAttribute('data-av-cat'), transp: t ? t.getAttribute('data-ra-transport') : null, texte: p ? p.textContent.trim() : '', ordre: !p || !t || !!(t.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING) }; }));
      const autres = [dico['ra.pasDit'], dico['ra.domicile']];   // une phrase, pas un point relais
      for (const x of A) x.point = x.texte && !autres.includes(x.texte) ? x.texte : null;
      const fauxP = A.filter((x) => { const a = arrivee.get(txDe(x.cle)) || ''; return (x.point || '') !== a; });
      const muets = A.filter((x) => !x.transp && !x.texte);
      dire(new Set(A.map((x) => x.cle)).size === A.length && A.every((x) => x.cat === 'route' && x.ordre), `${vue} · T2 une rangée par colis en route, le logo puis le point (${A.length})`);
      dire(A.length >= 6 && !muets.length, `${vue} · T2 Achats en route : ligne du transport sur ${A.length - muets.length}/${A.length}`);
      dire(A.some((x) => x.point) && A.some((x) => !x.point) && !fauxP.length, `${vue} · T2 le point est celui du suivi de SA transaction (${A.filter((x) => x.point).length} points, ${A.filter((x) => !x.point).length} sans${fauxP.length ? ' · faux : ' + fauxP.slice(0, 3).map((x) => x.cle + '=' + x.point).join(', ') : ''})`);
      if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `transport-achats-${vue}.png`) }).catch(() => {});
      await o.ctx.close().catch(() => {});
    }
  } catch (e) { dire(false, 'le banc a rencontré : ' + (e && e.stack || e)); }
  finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${defauts ? '❌' : '✅'} ligne-transport : ${defauts} défaut(s)`);
  process.exit(defauts ? 1 : 0);
})();
