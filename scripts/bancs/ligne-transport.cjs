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
//         (`harvest_{uid}_suivi_{tx}`.relaisNom), jamais celui d'une autre ; sans point relevé, rien (aucun « — ») ;
//    T3 · Achats : les quatre statuts sur UNE ligne (même haut, ordre gauche → droite), pilules de 44 au moins ; Ventes (15 déc. soir,
//       revue A #2109) : les quatre ENTIERS dans la gouttière, au plus deux lignes, rien à faire défiler, 44 au moins.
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
const pilules = (pg) => pg.evaluate(() => { const l = document.querySelector('.n-cases4.vq-une-ligne'); if (!l) return null;
  return [...l.children].map((c) => { const r = c.getBoundingClientRect(); return { y: Math.round(r.top), x: Math.round(r.left + l.scrollLeft), h: Math.round(r.height), g: Math.round(r.left), d: Math.round(r.right), W: innerWidth, defile: l.scrollWidth > l.clientWidth + 1 }; }); });

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await lancer(pw, { executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage', '--renderer-process-limit=1', '--disable-features=site-per-process'] });
  let defauts = 0;
  const dire = (ok, l) => { console.log(`${ok ? '✅' : '❌'} ${l}`); if (!ok) defauts++; };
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
      // (15 déc. soir, ventes-iphone — revue A #2109 : « Annulées » coupé à droite à 390) Une ligne de quatre pilules ne tient pas sur
      // 346 px (« Retours et litiges », un nombre à 4 chiffres) : la dernière était TOUJOURS coupée au bord. Ventes au téléphone : les
      // quatre statuts ENTIERS dans la gouttière (16 px), en lecture (ordre gauche → droite, puis ligne suivante), au plus DEUX lignes,
      // rien à faire défiler, 44 px au doigt. (Achats garde sa ligne : quatre colonnes, ci-dessous.)
      const lu = (a, b) => (a.y === b.y ? b.x > a.x : b.y > a.y);
      dire(!!pv && pv.length === 4 && new Set(pv.map((x) => x.y)).size <= 2 && pv.every((x, i) => i === 0 || lu(pv[i - 1], x)) && pv.every((x) => x.h >= 44 && x.g >= 16 && x.d <= x.W - 16 && !x.defile),
        `${vue} · T3 Ventes : quatre statuts entiers, au plus deux lignes, rien coupé ni à faire défiler (${pv ? pv.map((x) => x.y + '/' + x.h + '/' + x.g + '-' + x.d).join(' ') : 'absente'})`);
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
      const pa = await pilules(o.pg);
      dire(!!pa && pa.length === 4 && new Set(pa.map((x) => x.y)).size === 1 && pa.every((x) => x.h >= 44), `${vue} · T3 Achats : quatre statuts sur une ligne (${pa ? pa.map((x) => x.y + '/' + x.h).join(' ') : 'absente'})`);
      await deroulerTout(o.pg); await o.pg.waitForTimeout(600);
      const A = await o.pg.evaluate(() => [...document.querySelectorAll('[data-av-tuile][data-av-cat="route"]')].map((el) => { const t = el.querySelector('[data-av-transport]'); const p = el.querySelector('[data-av-relais] .n-v4-relais-nom');
        return { cle: el.getAttribute('data-av-tuile'), ligne: !!t, point: p ? p.textContent.trim() : null }; }));
      const fauxP = A.filter((x) => { const a = arrivee.get(txDe(x.cle)) || ''; return (x.point || '') !== a; });
      dire(A.length >= 6 && A.every((x) => x.ligne), `${vue} · T2 Achats en route : ligne du transport sur ${A.filter((x) => x.ligne).length}/${A.length}`);
      dire(A.some((x) => x.point) && A.some((x) => !x.point) && !fauxP.length, `${vue} · T2 le point est celui du suivi de SA transaction (${A.filter((x) => x.point).length} points, ${A.filter((x) => !x.point).length} sans${fauxP.length ? ' · faux : ' + fauxP.slice(0, 3).map((x) => x.cle + '=' + x.point).join(', ') : ''})`);
      if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `transport-achats-${vue}.png`) }).catch(() => {});
      await o.ctx.close().catch(() => {});
    }
  } catch (e) { dire(false, 'le banc a rencontré : ' + (e && e.stack || e)); }
  finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${defauts ? '❌' : '✅'} ligne-transport : ${defauts} défaut(s)`);
  process.exit(defauts ? 1 : 0);
})();
