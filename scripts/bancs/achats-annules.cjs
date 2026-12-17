// ═══════════════════════════════════════════════════════════════════════════
// BANC : LES ACHATS ANNULÉS CACHÉS PAR DÉFAUT, « Annulés · N » POUR LES VOIR (17 nov., chasse-bugs)
//        node scripts/bancs/achats-annules.cjs — après `npm run build`
// ═══════════════════════════════════════════════════════════════════════════
// Julien (capture d'Achats) : « Je veux pas voir les achats annulés sauf si je les sélectionne ». Données INVENTÉES :
// le jeu de `nouveau-vendeur` + un achat « Commande annulée » (titre unique). 390 tactile et 1512. Exige :
//   A1 sous « Tous » (la liste par défaut des achats), l'achat annulé n'est PAS montré ; les autres le sont ;
//   A2 le filtre « Annulés » existe et porte son nombre (data-n = 1) : rien n'est caché en silence ;
//   A3 « Annulés » choisi : l'achat annulé seul ;
//   A4 les nombres de l'écran (onglets En route / Arrivés, chiffres d'Achats) sont les mêmes sous « Tous » et « Annulés »
//      — le filtre ne change que l'affichage ;
//   A5 aucune erreur de page.
// (2 déc., main-vert) #1664 (achats « comme Kops », décision de Julien) : Achats est le tableau à ONGLETS DE STATUT au
// téléphone comme à l'ordinateur (src/achatsKops.js, `[data-ak-onglet]` et son nombre `data-ak-n`) — « Tous » est
// « Toutes » (l'onglet par défaut), « Annulés » est l'onglet « Annulées ». La règle jugée ne change pas : l'annulé n'est
// montré que sous « Annulées », dont le nombre est écrit ; A4 juge tous les compteurs d'onglets avant et après.
'use strict';
process.env.BANC_PORT = process.env.BANC_PORT || '10793';
const path = require('path');
const NV = require('./nouveau-vendeur.cjs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer } = require('./_navigateur.cjs');
const SHOTS = process.env.SHOTS || '';
const TITRE_ANNULE = 'Vans Sk8 annulée banc taille 40';

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d != null ? ' — ' + String(d).slice(0, 400) : '')); };
const base = () => {
  const lignes = JSON.parse(JSON.stringify(NV.JEU_LIGNES));
  const l = lignes.find((x) => x.id === 'harvest_111_orders_purchased');
  l.data.payload.my_orders.push({ transaction_id: 73999, conversation_id: 84999, title: TITRE_ANNULE, price: { amount: '33', currency_code: 'EUR' }, status: 'Commande annulée', transaction_user_status: 'completed', date: new Date(Date.now() - 2 * 864e5).toISOString(), photo: null });
  return { lignes, comptes: NV.JEU_COMPTES, ecritures: 0 };
};
const mesure = (pg) => pg.evaluate((T) => {
  const m = document.querySelector('.vrm-main'); const t = m ? m.innerText : '';
  const ong = Object.fromEntries([...document.querySelectorAll('[data-ak-onglet]')].map((b) => [b.getAttribute('data-ak-onglet'), b.getAttribute('data-ak-n')]));
  const chiffres = [...document.querySelectorAll('.vrm-main [data-montant]')].map((x) => x.getAttribute('data-montant') + ':' + (x.innerText || '').trim()).join('|');
  // Les LIGNES de la liste des achats (`data-achat-tx`) — pas les autres blocs de l'écran (À retirer, retours…).
  const vis = (e) => e.getClientRects().length > 0;
  const tx = [...document.querySelectorAll('[data-achat-tx]')].filter(vis).map((e) => e.getAttribute('data-achat-tx'));
  return { annuleVu: tx.includes('73999') && t.includes(T), autresVus: tx.some((x) => x !== '73999'), tx, ong, chiffres };
}, TITRE_ANNULE);
// (17 déc., ci-vrai-design) Dans le VRAI design, Achats s'ouvre sur la vitrine (src/natif/ecrans/AchatsV3.jsx) : ses CASES
// En cours · Finalisés · Annulés · Retours (`[data-av-pastille]`, nombre `data-av-n`) et ses rangées (`[data-av-tuile]` = la
// transaction). La règle est la même : l'annulé n'est montré que sous « Annulés », dont le nombre est écrit ; choisir une case ne
// change aucun nombre.
const VRAI = process.env.BANC_DESIGN_V2 !== 'ancien';
const mesureVrai = (pg) => pg.evaluate((T) => {
  const vis = (e) => e.getClientRects().length > 0;
  const sec = document.querySelector('[data-av]');
  const ong = Object.fromEntries([...document.querySelectorAll('[data-av-pastille]')].filter(vis).map((b) => [b.getAttribute('data-av-pastille'), b.getAttribute('data-av-n')]));
  // + le bloc « Remboursements » de la case Annulés (src/natif/ecrans/AnnulesRetours.jsx, `data-ar-tx`).
  const tx = [...document.querySelectorAll('[data-av-tuile], [data-ar-tx]')].filter(vis).map((e) => String(e.getAttribute('data-av-tuile') || e.getAttribute('data-ar-tx')));
  const t = (document.querySelector('.vrm-main') || document.body).innerText;
  return { vue: sec ? sec.getAttribute('data-av3') : null, attente: !!document.querySelector('[data-attente="attente"]'), annuleVu: tx.includes('73999') && t.includes(T), autresVus: tx.some((x) => x !== '73999'), tx, ong, chiffres: '' };
}, TITRE_ANNULE);
const toucher = async (pg, sel, tel) => { const l = pg.locator(sel).filter({ visible: true }).first(); if (!(await l.count())) return false; if (tel) await l.tap(); else await l.click(); await pg.waitForTimeout(1500); return true; };

(async () => {
  await new Promise((r) => NV.srv.listen(NV.PORT, r));
  const nav = await lancer(PW, { executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of [390, 1512]) {
      const o = await NV.ouvrir(nav, { W, sombre: false, base: base(), tab: 'achats', vrai: VRAI });
      const { pg, journal, tel } = o;
      if (VRAI) {
        await pg.waitForFunction(() => { const s = document.querySelector('[data-av]'); return s && s.getAttribute('data-av-annules') && document.querySelectorAll('[data-av-tuile]').length > 0; }, null, { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(1500);
        const a = await mesureVrai(pg);
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-annules-vrai-${W}-cours.png`) });
        dit(a.vue === 'cours', `[${W}] [vrai design] A0 Achats s'ouvre sur « En cours »`, a.vue);
        dit(!a.annuleVu && a.autresVus, `[${W}] [vrai design] A1 sous « En cours », l’achat annulé n’est pas montré (les autres oui)`, JSON.stringify(a));
        dit(a.ong.annules === '1', `[${W}] [vrai design] A2 « Annulés » porte son nombre (1)`, JSON.stringify(a.ong));
        // La case se touche par SON bouton (au téléphone la tuile, à l'ordinateur le compteur qui porte les attributs).
        const la = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-av-pastille="annules"]')].find((x) => x.getClientRects().length); if (!e) return false; (e.closest('button') || e.querySelector('button') || e).click(); return true; });
        await pg.waitForFunction(() => (document.querySelector('[data-av]') || { getAttribute: () => '' }).getAttribute('data-av3') === 'annules', null, { timeout: 8000 }).catch(() => {});
        // L'état, pas un délai : la case montrée a ses rangées et plus aucun squelette d'attente devant elle (15 s au plus).
        await pg.waitForFunction(() => !document.querySelector('[data-attente="attente"]') && document.querySelectorAll('[data-av-tuile], [data-ar-tx]').length > 0, null, { timeout: 15000 }).catch(() => {});
        const b = await mesureVrai(pg);
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-annules-vrai-${W}-annules.png`) });
        dit(la && b.vue === 'annules' && b.annuleVu && !b.autresVus, `[${W}] [vrai design] A3 « Annulés » choisi : l’achat annulé seul`, JSON.stringify(b));
        dit(Object.keys(a.ong).length > 1 && JSON.stringify(a.ong) === JSON.stringify(b.ong), `[${W}] [vrai design] A4 les nombres des cases ne bougent pas (affichage seulement)`, JSON.stringify({ a: a.ong, b: b.ong }));
        dit(!journal.erreurs.filter((x) => !/access control checks|lgonxzrzjcqthjtbdpzo\.supabase\.co/.test(x)).length, `[${W}] A5 aucune erreur de page`, journal.erreurs.join(' | '));
        await o.ctx.close();
        continue;
      }
      await pg.waitForSelector('[data-ak-onglet]', { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(2500);
      const parDefaut = await pg.evaluate(() => { const b = document.querySelector('[data-ak-onglet][aria-selected="true"]'); return b ? b.getAttribute('data-ak-onglet') : null; });
      dit(parDefaut === 'toutes', `[${W}] A0 la liste s'ouvre sur « Toutes »`, parDefaut);
      const a = await mesure(pg);
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-annules-${W}-tous.png`) });
      dit(!a.annuleVu && a.autresVus, `[${W}] A1 sous « Tous », l’achat annulé n’est pas montré (les autres oui)`, JSON.stringify(a));
      dit(a.ong.annulees === '1', `[${W}] A2 « Annulées » porte son nombre (1)`, JSON.stringify(a.ong));
      const la = await toucher(pg, '[data-ak-onglet="annulees"]', tel);
      const b = await mesure(pg);
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-annules-${W}-annules.png`) });
      dit(la && b.annuleVu && !b.autresVus, `[${W}] A3 « Annulés » choisi : l’achat annulé seul`, JSON.stringify(b));
      dit(Object.keys(a.ong).length > 1 && JSON.stringify(a.ong) === JSON.stringify(b.ong) && a.chiffres === b.chiffres, `[${W}] A4 les nombres de l’écran ne bougent pas (affichage seulement)`, JSON.stringify({ a: [a.ong, a.chiffres], b: [b.ong, b.chiffres] }));
      dit(!journal.erreurs.filter((x) => !/access control checks|lgonxzrzjcqthjtbdpzo\.supabase\.co/.test(x)).length, `[${W}] A5 aucune erreur de page`, journal.erreurs.filter((x) => !/access control checks|lgonxzrzjcqthjtbdpzo\.supabase\.co/.test(x)).join(' | '));
      await o.ctx.close();
    }
  } catch (e) { dit(false, 'le banc a pu tourner', String(e && e.stack || e).slice(0, 400)); }
  finally { await nav.close().catch(() => {}); NV.srv.close(); }
  console.log(`\n${ko ? 'KO' : 'OK'} achats-annules : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
