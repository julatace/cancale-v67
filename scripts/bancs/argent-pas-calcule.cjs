require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  Banc : ARGENT, BÉNÉFICE PAS ENCORE CALCULÉ ≠ COMPTE PAS LU (21 déc.). Vu en CI (banc aujourdhui-portes-27nov, 1512) :
//  la publication du bénéfice (`vrm_benefice_jours`, propriétaire Ma journée / Ventes, §11) pas encore posée, Argent disait
//  « — 1 compte pas lu : ouvre-le sur vinted.fr » alors que le compte ÉTAIT lu : `manque` du vendu nomme aussi la PLATEFORME
//  d'une vente au prix illisible (« Vinted »), et l'écran la comptait comme un compte.
//  Base INVENTÉE (_base-volume, 2 comptes), une vente finalisée du mois au prix illisible, Argent ouvert DIRECTEMENT (Ma journée
//  jamais montée : rien ne publie le bénéfice) :
//   A  les deux comptes lus ⇒ le héros ne dit AUCUN « compte pas lu » ; il dit « Pas encore calculé » et c'est une porte
//      (`data-arg-calculer`) ; la toucher ouvre Ma journée (l'écran affiché `journee`) ; et sans rien toucher, Argent calcule seul (26 déc.) ;
//   B  les ventes du 2ᵉ compte ne se lisent pas (sa ligne absente, le relais ne rend rien) ⇒ l'ancien message reste : « 1 compte pas lu » (`data-arg-raison="comptes"`,
//      `data-arg-pas-lus="1"`), sans porte « calculer ».
//  Jugé sur les data-* (jamais un libellé seul). 1512 clair et 390 sombre. `BANC_DIST` (l'AVANT : A rouge attendu), `SHOTS`.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.TZ = 'Europe/Paris';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { fabriquer } = require('./_base-volume.cjs');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-argent-pas-calcule');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };

function base() {
  const b = fabriquer({ comptes: 2, qr: true });
  const m = b.main[0].data; const at = '2026-11-01T10:00:00.000Z';
  m.vrm_bienvenue_vue = { at }; m.vrm_visite_vue = { at }; m.vrm_je_vends = { choix: 'sneakers', at };
  m.vrm_configuration = { etat: 'fait', at, statut: null, version: 1 }; m.vrm_parcours = { etat: 'fini', at }; m.vrm_bilan_minute = { vu: at, fin: 'vu' };
  // Une vente finalisée de CE mois au prix illisible (le « Vinted » du manque) — sur le 1er compte.
  const uid1 = String(b.accounts[0].vinted_user_id);
  const sold = b.rows.find((r) => r.id === `harvest_${uid1}_orders_sold`);
  const debut = new Date(); debut.setHours(0, 0, 0, 0); debut.setDate(1);
  const v0 = sold && sold.data.payload.my_orders.find((o) => o.status === 'Commande finalisée' && Date.parse(o.date) >= debut.getTime() && Date.parse(o.date) <= Date.now());
  let v = v0;
  // (1er janv.) Les premières heures d'un mois, la base inventée n'a encore aucune vente de CE mois : la plus récente finalisée devient
  // celle d'aujourd'hui (jamais avant le début du mois). Même cas jugé, chaque jour de l'année.
  if (!v0) { const f = sold && sold.data.payload.my_orders.filter((o) => o.status === 'Commande finalisée').sort((x, y) => Date.parse(y.date) - Date.parse(x.date))[0]; if (f) { f.date = new Date(Math.max(debut.getTime(), Date.now() - 5 * 60000)).toISOString(); v = f; } }
  if (v) v.price = { amount: '', currency_code: 'EUR' };
  b.illisible = !!v;
  b.uid1 = uid1; b.uid2 = String(b.accounts[1].vinted_user_id);
  return b;
}

const HEROS = () => {
  const h = document.querySelector('[data-arg-heros]');
  if (!h) return null;
  const r = h.querySelector('[data-arg-raison]');
  const c = h.querySelector('[data-arg-calculer]');
  // La zone AU DOIGT (la boîte, étendue par un ::before / ::after en absolu — la règle du banc aujourdhui-portes-27nov).
  const zone = (e) => { if (!e) return 0; const r = e.getBoundingClientRect(); let z = r.height;
    for (const ps of ['::before', '::after']) { const q = getComputedStyle(e, ps); if (q.content && q.content !== 'none' && q.position === 'absolute') z = Math.max(z, r.height - (parseFloat(q.top) || 0) - (parseFloat(q.bottom) || 0)); }
    return Math.round(z); };
  let pub = null; try { pub = localStorage.getItem('vrm_benefice_jours'); } catch (_) {}
  return { raison: r ? r.getAttribute('data-arg-raison') : null, pasLus: r ? r.getAttribute('data-arg-pas-lus') : null, calculer: !!c, hCalculer: zone(c),
    bouton: !!c && c.tagName === 'BUTTON', texte: h.innerText.replace(/\s+/g, ' ').slice(0, 160), comptePasLu: /compte[s]? pas lu/i.test(h.innerText), pub: !!pub,
    ecran: (document.querySelector('.vrm-main') || { getAttribute: () => null }).getAttribute('data-ecran') };
};

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [W, sombre] of [[1512, false], [390, true]].filter(([w]) => !process.env.LARG || String(w) === process.env.LARG)) for (const cas of (process.env.CAS || 'AB').split('')) {
      const nom = `${cas} ${W}-${sombre ? 'sombre' : 'clair'}`;
      console.log(`\n▶ ${nom}`);
      const b = base();
      // B : la ligne des ventes du 2ᵉ compte n'existe pas — sa lecture passe par le relais, qui ne rend rien de lisible : un VRAI
      // compte pas lu (`ventesKO` de la coque, le `pasLus` du vendu).
      if (cas === 'B') b.rows = b.rows.filter((r) => r.id !== `harvest_${b.uid2}_orders_sold`);
      dit(b.illisible, `${nom} : la base porte une vente finalisée du mois au prix illisible (précondition)`);
      const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre, b, url: '/?tab=compta', ls: { vrm_design_v2: '1' } });   // le design de l'app (aujourdhui-moins-texte le pose aussi)
      if (process.env.SONDE) pg.on('response', (r) => { const u = decodeURIComponent(r.url()); if (u.includes(b.uid2) || /commandes|orders/.test(u)) console.log('  SONDE', r.status(), u.slice(0, 220)); });
      // Rechargée une fois, le design de l'app posé (comme aujourdhui-moins-texte) : la vue v4 d'Argent.
      // (27 déc.) L'app calcule seule 1,2 s après l'écran : l'état d'AVANT est relevé DANS la page, à la première image où la raison est peinte
      // (un aller-retour de Playwright arrivait parfois après le calcul). La publication laissée par la première ouverture est retirée d'abord.
      await pg.addInitScript(`(() => { try { if (!sessionStorage.getItem('__pc')) { sessionStorage.setItem('__pc', '1'); for (const k of Object.keys(localStorage)) if (/vrm_benefice_jours/.test(k)) localStorage.removeItem(k); } } catch (_) {}
        const H = ${HEROS.toString()}; window.__vus = new Set(); const g = () => { try { const h = document.querySelector('[data-arg-heros]'); if (h && h.getClientRects().length && h.innerText.trim()) { const r = h.querySelector('[data-arg-raison]'); window.__vus.add(r ? r.getAttribute('data-arg-raison') : 'aucune'); if (/compte[s]? pas lu/i.test(h.innerText)) window.__vus.add('comptes'); } } catch (_) {} requestAnimationFrame(g); }; requestAnimationFrame(g); const f = () => { try { const h = document.querySelector('[data-arg-heros]'); if (h && h.getClientRects().length && h.querySelector('[data-arg-raison]') && h.innerText.trim()) { window.__heros1 = H(); return; } } catch (_) {} requestAnimationFrame(f); }; requestAnimationFrame(f); })();`);
      await pg.evaluate(() => { try { sessionStorage.removeItem('__pc'); } catch (_) {} });
      // (1er janv. 2027) BANC_CPU=4 : un processeur ralenti reproduit la CI (« Pas encore calculé » peint pendant que le calcul tournait).
      if (Number(process.env.BANC_CPU) > 1) { const c = await ctx.newCDPSession(pg); await c.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.BANC_CPU) }); }
      await pg.reload({ waitUntil: 'domcontentloaded' });
      // Le héros posé avec sa raison (jamais « lecture… ») : l'état, 40 s au plus.
      // (24 déc.) … et PEINT : à 390, la raison était déjà posée (data-arg-raison="comptes", data-arg-pas-lus="1") quand le héros n'était pas
      // encore rendu (innerText vide, run 51579783618) ; la phrase est jugée une fois affichée, jamais avant (§6.5 : une requête TENUE,
      // pas un délai). Le contrôle lui-même est inchangé.
      if (cas === 'A') { b.garderEcritures = true; await pg.waitForFunction(() => { const h = document.querySelector('[data-arg-heros]'); return !!h && /prix manquant|Saisis/i.test(h.innerText); }, null, { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(2500); }
      else await pg.waitForFunction(() => !!window.__heros1, null, { timeout: 40000 }).catch(() => {});
      const e = cas === 'A' ? await pg.evaluate(HEROS).catch(() => null) : await pg.evaluate(() => window.__heros1 || null);
      const vus = await pg.evaluate(() => [...(window.__vus || [])]);   // chaque raison PEINTE, image par image, depuis l'ouverture
      await pg.screenshot({ path: path.join(SHOTS, `argent-pas-calcule-${cas}-${W}.png`) }).catch(() => {});
      if (cas === 'A') {
        // (1er janv. 2027) La PREMIÈRE ouverture attend le calcul (`usePreparationAvant`, src/preparations.js) : « Pas encore calculé » ne
        // s'affiche plus une seconde avant les vrais chiffres. La première raison PEINTE est donc déjà la vraie (ici : des prix d'achat à
        // saisir), la publication est là sans Ma journée, et jamais « compte pas lu ».
        dit(!!e && vus.length > 0 && !vus.includes('comptes'), `${nom} : comptes LUS ⇒ aucun « compte pas lu », à aucune image`, { vus, e });
        dit(!!e && vus.length > 0 && !vus.includes('publication') && !e.calculer && e.pub, `${nom} : « pas encore calculé » n'est peint à aucune image (le calcul est attendu, sans Ma journée)`, { vus, e });
        // (27 déc.) LE CALCUL D'ARGENT, FAIT SEUL (26 déc., App.jsx `CalculArgentSeul`) : l'écran calcule lui-même, sans aucun toucher — le héros
        // finit par dire autre chose que « pas encore calculé », et la publication du bénéfice existe.
        // La base du banc GARDE ce que l'app publie à partir d'ici (comme la vraie) : sans cela, la relecture du nuage effaçait la publication.
        b.garderEcritures = true;
        const seul = await pg.waitForFunction(() => { const h = document.querySelector('[data-arg-heros]'); return !!h && !!h.innerText.trim() && !h.querySelector('[data-arg-calculer]') && !h.querySelector('[data-arg-raison="publication"]') && !!localStorage.getItem('vrm_benefice_jours'); }, null, { timeout: 60000 }).then(() => true, () => false);
        const s = await pg.evaluate(HEROS).catch(() => null);
        await pg.screenshot({ path: path.join(SHOTS, `argent-calcule-seul-${W}.png`) }).catch(() => {});
        dit(seul && !!s && s.pub && !s.comptePasLu, `${nom} : sans rien toucher, Argent calcule seul (la publication arrive, la raison s'en va)`, s);
        // Et la porte, quand la publication MANQUE vraiment (perdue après le calcul) : « Pas encore calculé » est un bouton, 44 px au doigt.
        await pg.evaluate(() => { const ks = Object.keys(localStorage).filter((k) => /vrm_benefice_jours/.test(k)); for (const k of ks) localStorage.removeItem(k); window.dispatchEvent(new CustomEvent('vrm:save', { detail: { k: 'vrm_benefice_jours' } })); });
        await pg.waitForFunction(() => { const c = document.querySelector('[data-arg-heros] [data-arg-calculer]'); return !!c && c.getClientRects().length > 0; }, null, { timeout: 20000 }).catch(() => {});
        const p = await pg.evaluate(HEROS).catch(() => null);
        dit(!!p && !p.comptePasLu && p.raison === 'publication' && p.calculer && p.bouton && (W >= 600 || p.hCalculer >= 44), `${nom} : publication perdue ⇒ « Pas encore calculé » est un bouton (la porte de Ma journée), 44 px au doigt au téléphone`, p);
        await pg.evaluate(() => { window.__porte = 0; const c = document.querySelector('[data-arg-heros] [data-arg-calculer]'); if (c) { window.__porte = 1; c.click(); } });
        const va = await pg.waitForFunction(() => { const m = document.querySelector('.vrm-main'); return window.__porte === 1 && !!m && m.getAttribute('data-ecran') === 'journee'; }, null, { timeout: 45000 }).then(() => true, () => false);
        dit(va, `${nom} : la toucher ouvre Ma journée (l'écran qui publie le bénéfice)`, { porte: await pg.evaluate(() => window.__porte).catch(() => null), h: await pg.evaluate(HEROS).catch(() => null) });
      } else {
        dit(!!e && !e.pub, `${nom} : Ma journée jamais ouverte ⇒ aucune publication du bénéfice (précondition)`, e);
        dit(!!e && e.raison === 'comptes' && e.pasLus === '1' && e.comptePasLu, `${nom} : un compte VRAIMENT pas lu ⇒ « 1 compte pas lu » reste`, e);
        // (1er janv. 2027) Le graphique non plus n'affirme pas « Rien vendu ni reçu » d'un mois dont un compte n'est pas lu (data-q4-rien="passu").
        await pg.waitForSelector('[data-q4-jours]', { timeout: 20000 }).catch(() => {});
        const g = await pg.evaluate(() => { const x = document.querySelector('[data-q4-jours]'); return x ? { rien: x.getAttribute('data-q4-rien'), v: x.getAttribute('data-q4-jours').split(',').some((n) => Number(n) > 0), t: x.innerText.slice(0, 80) } : null; });
        dit(!!g && (g.v || g.rien === 'passu'), `${nom} : le graphique ne dit jamais « rien vendu » quand un compte manque`, g);
        dit(!!e && !e.calculer, `${nom} : pas de porte « calculer » quand un compte manque`, e);
      }
      dit(!erreurs.length, `${nom} : aucune erreur de page`, erreurs.slice(0, 3));
      await ctx.close();
    }
  } catch (err) { dit(false, 'le banc a rencontré une erreur', String(err && err.stack || err)); }
  await nav.close(); P.srv.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
