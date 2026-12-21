process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  PUBLIER LES CASES SANS OUVRIR L'ÉCRAN (21 déc., lot publier-cases)
//  Revue de l'onglet Vinted : « il ouvre l'onglet Vinted et voit des tirets ». Réglage « comme Julien » (_comme-julien.cjs : trois
//  comptes, ventes et achats lus), aucune des quatre publications posée (Colis et Ma journée JAMAIS ouverts), vrai `dist/`, 390
//  tactile et 1512, sombre.
//    C1 l'onglet Vinted écrit ses nombres en moins de `DELAI` s : Ventes « à envoyer », Achats « à retirer », Favoris, Republier
//       sont LUS (un nombre, pas « — ») — sans qu'on ouvre Colis ni Aujourd'hui ;
//    C2 le propriétaire caché (`data-publier-cases`) monte UNE fois et se démonte quand les quatre sont publiées ;
//    C3 pendant qu'il est monté, aucune écriture hors des quatre clés : ni autre clé de la ligne `main` (diff de ce qu'elle reçoit),
//       ni autre ligne de la base ;
//    C4 revenir sur l'onglet quand tout est frais ne le remonte pas (rien à publier) ;
//    C5 ventes illisibles (la base refuse leurs lignes) : les cases que ces ventes font restent « — » avec UNE raison, le
//       propriétaire caché ne monte pas en boucle (au plus une fois pendant la visite).
//  `BANC_DIST=…` (avant/après), `LARGEURS=390,1512`, `SHOTS=<dossier>`.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const DELAI = Number(process.env.DELAI || 25);
const CLES = ['vrm_colis_aposter', 'vrm_colis_retirer', 'vrm_favoris_nouveaux', 'vrm_republier_proposees'];
const URL = () => `http://localhost:${P.PORT}`;
let ko = 0;
const dire = (ok, l, d) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}${d !== undefined ? '  ' + JSON.stringify(d).slice(0, 700) : ''}`); };
const cap = async (pg, nom) => { if (process.env.SHOTS) await pg.screenshot({ path: path.join(process.env.SHOTS, nom + '.png') }).catch(() => {}); };

// Le journal : montage/démontage du propriétaire caché (MutationObserver), et chaque écriture vers la base pendant qu'il est monté.
async function journal(pg, { ventesIllisibles = false } = {}) {
  const ecritures = [];
  let mainAvant = null;
  await pg.route(/\/rest\/v1\/app_data/, async (route) => {
    const req = route.request(), m = req.method(), u = decodeURIComponent(req.url());
    if (ventesIllisibles && m === 'GET' && /harvest_\d+_orders_sold|harvest_\d+_txn_/.test(u)) return route.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"indisponible"}' });
    if (m === 'PATCH' || m === 'POST') {
      let corps = null; try { corps = JSON.parse(req.postData() || 'null'); } catch (_) {}
      const lignes = Array.isArray(corps) ? corps : corps ? [corps] : [];
      const idUrl = (/id=eq\.([^&]+)/.exec(u) || [])[1] || '';
      const monte = await pg.evaluate(() => !!document.querySelector('[data-publier-cases]')).catch(() => false);
      for (const l of lignes) {
        const id = String((l && l.id) || idUrl || '?');
        let changees = null;
        if (id === 'main' && l && l.data && typeof l.data === 'object') {
          changees = mainAvant ? Object.keys({ ...mainAvant, ...l.data }).filter((k) => k !== 'rev' && JSON.stringify(mainAvant[k]) !== JSON.stringify(l.data[k])) : Object.keys(l.data);
          mainAvant = l.data;
        }
        ecritures.push({ id, monte, changees });
      }
    }
    return route.fallback();
  });
  await pg.addInitScript(() => {
    window.__pcJournal = [];
    const obs = new MutationObserver(() => {
      const la = !!document.querySelector('[data-publier-cases]');
      const der = window.__pcJournal[window.__pcJournal.length - 1];
      if (!der || der.la !== la) window.__pcJournal.push({ la, t: Date.now() });
    });
    document.addEventListener('DOMContentLoaded', () => obs.observe(document.body, { childList: true, subtree: true }));
  });
  return ecritures;
}
const cases = (pg) => pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-espace-site-rubrique]')].map((t) => [t.getAttribute('data-espace-site-rubrique'), t.getAttribute('data-esc-etat') + ':' + (t.getAttribute('data-esc-n') || '')])));

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => P.chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const W of LARGEURS) {
      const v = `${W} sombre`;
      // ── C1-C4 : ventes lues, Colis jamais ouvert ──
      {
        const o = await J.ouvrir(P, nav, { W });
        const ecr = await journal(o.pg);
        await o.pg.goto(`${URL()}/?tab=espace_vinted`, { waitUntil: 'domcontentloaded' }).catch(() => {});
        await P.pret(o.pg);
        const t0 = Date.now();
        let c = {};
        while (Date.now() - t0 < DELAI * 1000) {
          c = await cases(o.pg).catch(() => ({}));
          if (['ventes', 'achats', 'favoris', 'republier'].every((k) => /^lu:\d+$/.test(c[k] || ''))) break;
          await o.pg.waitForTimeout(500);
        }
        const s = Math.round((Date.now() - t0) / 100) / 10;
        dire(['ventes', 'achats', 'favoris', 'republier'].every((k) => /^lu:\d+$/.test(c[k] || '')), `${v} · C1 Colis et Aujourd'hui jamais ouverts : les cases écrivent leurs nombres (${s} s)`, c);
        await o.pg.waitForTimeout(2500);
        const j = await o.pg.evaluate(() => window.__pcJournal || []);
        const montages = j.filter((x) => x.la).length;
        const encore = await o.pg.evaluate(() => !!document.querySelector('[data-publier-cases]'));
        const pubs = await o.pg.evaluate((cles) => cles.map((k) => { try { const x = JSON.parse(localStorage.getItem(k) || 'null'); return !!x; } catch (_) { return false; } }), CLES);
        dire(montages === 1 && !encore && pubs.every(Boolean), `${v} · C2 le propriétaire caché monte une fois et se démonte, les quatre publiées`, { montages, encore, pubs });
        const pendant = ecr.filter((e) => e.monte);
        const horsCles = pendant.filter((e) => e.id !== 'main' || (e.changees || []).some((k) => !CLES.includes(k)));
        dire(!horsCles.length, `${v} · C3 pendant qu'il est monté : aucune écriture hors des quatre clés (${pendant.length} écriture(s))`, horsCles.slice(0, 5));
        await o.pg.evaluate(() => window.scrollTo(0, 0)); await cap(o.pg, `${W}-sombre-connu-sans-colis`);
        // C4 — partir puis revenir : tout est frais, rien ne remonte.
        await o.pg.evaluate(() => { const b = [...document.querySelectorAll('a, button')].find((x) => /ventes/i.test(x.getAttribute('data-tab') || '') || /^Ventes$/.test((x.textContent || '').trim())); if (b) b.click(); });
        await o.pg.waitForTimeout(1500);
        await o.pg.evaluate(() => { const b = [...document.querySelectorAll('a, button')].find((x) => /vinted/i.test(x.getAttribute('data-tab') || '') || /^Vinted$/.test((x.textContent || '').trim())); if (b) b.click(); });
        await o.pg.waitForTimeout(3000);
        const j2 = await o.pg.evaluate(() => window.__pcJournal || []);
        dire(j2.filter((x) => x.la).length === montages, `${v} · C4 revenir quand tout est frais ne remonte rien`, { avant: montages, apres: j2.filter((x) => x.la).length });
        await o.ctx.close().catch(() => {});
      }
      // ── C5 : ventes illisibles ──
      {
        const o = await J.ouvrir(P, nav, { W });
        await journal(o.pg, { ventesIllisibles: true });
        await o.pg.goto(`${URL()}/?tab=espace_vinted`, { waitUntil: 'domcontentloaded' }).catch(() => {});
        await P.pret(o.pg);
        await o.pg.waitForTimeout(12000);
        const c = await cases(o.pg).catch(() => ({}));
        const r = await o.pg.evaluate(() => ({ une: document.querySelectorAll('[data-esc-passu-une], .vrm-esc-pourquoi').length, j: (window.__pcJournal || []).filter((x) => x.la).length }));
        dire(/^passu:/.test(c.ventes || '') && r.une <= 1 && r.j <= 1, `${v} · C5 ventes illisibles : « — » sur Ventes, une seule raison, aucun montage en boucle`, { c, r });
        await o.pg.evaluate(() => window.scrollTo(0, 0)); await cap(o.pg, `${W}-sombre-inconnu`);
        await o.ctx.close().catch(() => {});
      }
    }
  } catch (e) { ko++; console.log('❌ exception', String((e && e.stack) || e).slice(0, 600)); }
  await nav.close().catch(() => {});
  P.srv.close();
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ publier-cases : tout est vert');
  process.exit(ko ? 1 : 0);
})();
