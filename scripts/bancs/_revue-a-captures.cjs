require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// Outil de regard (pas un banc) — revue parfaite A (15 déc.) : Aujourd'hui, Ventes, Colis, Achats, en 390 tactile et 1512,
// clair et sombre, états rempli / vide / chargement / panne. Données INVENTÉES (`_base-volume`), rien ne sort.
const path = require('path'), fs = require('fs');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';   // le design que voit le vendeur (sans lui, _garde-reseau sert le DOM d'avant le 17 nov.)
const P = require('./design-passe.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'revue-a'); fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const ECRANS = liste('ECRANS', 'journee,dashboard,semaine,ventes,trancher,litiges,cat_bord,achats,masques');
const ETATS = liste('ETATS', 'rempli,vide,lent,panne');
const W_ = liste('LARGEURS', '390,1512').map(Number), TH = liste('THEMES', 'clair,sombre');
const vide = () => { const b = P.base(); b.rows = b.rows.filter((r) => /^ext_appareil/.test(r.id)); b.accounts = b.accounts.slice(0, 1); return b; };
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  const rapport = [];
  for (const etat of ETATS) for (const W of W_) for (const th of TH) for (const e of ECRANS) {
    if (etat !== 'rempli' && th === 'sombre' && W === 1512) continue;
    process.env.BANC_LENT = etat === 'lent' ? '8000' : ''; process.env.BANC_PANNE = etat === 'panne' ? '1' : '';
    const b = etat === 'vide' ? vide() : P.base({ comptes: 3, formeReelle: true, ventesNumerotees: true });
    let o = null; try {
    o = await P.ouvrir(nav, { W, sombre: th === 'sombre', b, url: `/?tab=${e}` });
    const cons = []; o.pg.on('console', (m) => { if (m.type() === 'error') cons.push(m.text().slice(0, 160)); });
    if (etat === 'lent') await o.pg.waitForTimeout(2500); else { await P.pret(o.pg); await o.pg.waitForTimeout(Number(process.env.ATTENTE || 6000)); }
    const nom = `${e}-${etat}-${W}-${th}`;
    await o.pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: false });
    if (etat === 'rempli' && process.env.LONG) {
      const h = await o.pg.evaluate(() => { const m = document.querySelector('.vrm-main'); return m ? m.scrollHeight : 0; });
      for (let i = 1; i < 4 && i * 700 < h; i++) { await o.pg.evaluate((y) => { const m = document.querySelector('.vrm-main'); if (m) m.scrollTop = y; window.scrollTo(0, y); }, i * 700); await o.pg.waitForTimeout(500); await o.pg.screenshot({ path: path.join(SHOTS, `${nom}-p${i}.png`) }); }
    }
    const info = await o.pg.evaluate(() => {
      const t = document.body.innerText || '';
      const boutonsPleins = [...document.querySelectorAll('.sb-btn-plein')].filter((x) => x.getBoundingClientRect().width > 0 && x.checkVisibility && x.checkVisibility()).length;
      const paire = (t.match(/[^\n]{0,30}\bpaires?\b[^\n]{0,30}/gi) || []).slice(0, 5);
      const garde = /n'a pas pu s'afficher|n’a pas pu s’afficher/.test(t);
      const nd = /\bn\/d\b|NaN|undefined|\[object|null €|Infinity/.test(t) ? (t.match(/[^\n]{0,30}(\bn\/d\b|NaN|undefined|\[object|null €|Infinity)[^\n]{0,30}/g) || []).slice(0, 4) : [];
      const deborde = document.documentElement.scrollWidth > window.innerWidth + 1;
      return { boutonsPleins, paire, garde, nd, deborde };
    });
    rapport.push({ nom, erreurs: o.erreurs.slice(0, 4), console: cons.filter((c) => !/Failed to load resource|ERR_|net::/.test(c)).slice(0, 4), ...info });
    console.log(nom, JSON.stringify({ e: o.erreurs.slice(0, 2), c: cons.slice(0, 2), ...info }));
    } catch (err) { console.log(e, etat, W, th, 'ERREUR', String(err).slice(0, 120)); }
    if (o) await o.ctx.close().catch(() => {});
  }
  fs.writeFileSync(path.join(SHOTS, 'rapport.json'), JSON.stringify(rapport, null, 1));
  await nav.close(); P.srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
