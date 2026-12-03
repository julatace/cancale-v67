// ═══════════════════════════════════════════════════════════════════════════
// BANC : LES ACHATS LUS SUR UN AUTRE OUTIL VINTED REJOIGNENT ACHATS (3 déc., ext. 5.515.0 `achatsautreoutil`)
//        node scripts/bancs/achats-autre-outil.cjs — après `npm run build`   (SHOTS=<dossier> : captures)
// ═══════════════════════════════════════════════════════════════════════════
// Données INVENTÉES : le jeu de `nouveau-vendeur` + la ligne `harvest_{owner}_achats_tiers_t1` que l'extension écrit
// (src/achatsAutreOutil.js, docs/passation/2026-12-03-achats-autre-outil-capture.md). Elle porte :
//   NEUF  un achat que VRM n'a pas capté (tx 77700011122) ;
//   DOUB  un achat DÉJÀ capté par l'extension (tx 73001, autre titre) ⇒ une seule ligne, la captée, sans pastille ;
//   J1/J2 deux achats au MÊME titre (tx différents) ⇒ deux lignes : rien n'est rapproché par le titre ;
//   MAL   un enregistrement sans n° de transaction (clé `item-…`) ⇒ écarté, jamais montré.
// 390 tactile et 1512, clair et sombre. Exige :
//   B1 NEUF montré, avec la pastille `data-achat-autre-outil="1"` ; B2 DOUB une fois, sans pastille, son titre capté ;
//   B3 J1 et J2 tous deux montrés ; B4 aucun nom d'outil dans le texte visible ; B5 la ligne mal formée n'apparaît pas ;
//   B6 lecture de la famille en échec (500) : les achats captés restent, aucun « autre outil », aucune erreur ;
//   B7 aucune erreur de page.
'use strict';
process.env.BANC_PORT = process.env.BANC_PORT || '10797';
const path = require('path');
const NV = require('./nouveau-vendeur.cjs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer } = require('./_navigateur.cjs');
const SHOTS = process.env.SHOTS || '';
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000aa';
const T_NEUF = 'Puma Suede banc autre outil 42', T_DOUB = 'TITRE DOUBLON NE DOIT PAS SE VOIR', T_JUM = 'Nike Dunk jumelle banc 43', T_MAL = 'Ligne mal formee banc';

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d != null ? ' — ' + String(d).slice(0, 500) : '')); };
const rec = (tx, titre, extra = {}) => ({ cle: 'tx:' + tx, tx: String(tx), titre, devise: 'EUR', prixC: 4200, totalC: 4570, compte: 'vendeuse_a', statut: 'Expédié', commandee: new Date(Date.now() - 2 * 864e5).toISOString(), transporteur: 'Mondial Relay', suivi: 'BANC' + tx, ...extra });
const base = () => {
  const lignes = JSON.parse(JSON.stringify(NV.JEU_LIGNES));
  lignes.push({ id: `harvest_${UID}_achats_tiers_t1`, data: { type: 'achats_tiers', outil: 't1', v: 1, capturedAt: new Date().toISOString(), achats: {
    'tx:77700011122': rec(77700011122, T_NEUF),
    'tx:73001': rec(73001, T_DOUB),
    'tx:77700033301': rec(77700033301, T_JUM),
    'tx:77700033302': rec(77700033302, T_JUM, { prixC: 5100, totalC: 5480 }),
    'item-999': { cle: 'item-999', tx: '', titre: T_MAL, devise: 'EUR', prixC: 100 },
  }, ecartes: {} } });
  return { lignes, comptes: NV.JEU_COMPTES, ecritures: 0 };
};
const mesure = (pg) => pg.evaluate(() => {
  const vis = (e) => e.getClientRects().length > 0;
  const rows = [...document.querySelectorAll('[data-achat-tx]')].filter(vis);
  const tx = rows.map((e) => e.getAttribute('data-achat-tx'));
  const pastille = rows.filter((e) => e.getAttribute('data-achat-autre-outil') === '1' || e.querySelector('[data-achat-autre-outil]')).map((e) => e.getAttribute('data-achat-tx'));
  const m = document.querySelector('.vrm-main');
  return { tx, pastille, texte: m ? m.innerText : '' };
});
const compte = (arr, v) => arr.filter((x) => String(x).includes(v)).length;

(async () => {
  await new Promise((r) => NV.srv.listen(NV.PORT, r));
  const nav = await lancer(PW, { executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  const propres = (j) => j.erreurs.filter((x) => !/access control checks|lgonxzrzjcqthjtbdpzo\.supabase\.co/.test(x));
  try {
    for (const W of [390, 1512]) for (const sombre of [false, true]) {
      const tag = `[${W}${sombre ? ' sombre' : ''}]`;
      const o = await NV.ouvrir(nav, { W, sombre, base: base(), tab: 'achats' });
      const { pg, journal } = o;
      await pg.waitForSelector('[data-ak-onglet]', { timeout: 30000 }).catch(() => {});
      await pg.waitForFunction(() => document.querySelectorAll('[data-achat-autre-outil="1"], [data-achat-autre-outil]:not([data-achat-autre-outil=""])').length > 0 || document.querySelectorAll('[data-achat-tx]').length > 5, null, { timeout: 15000 }).catch(() => {});
      await pg.waitForTimeout(2000);
      const a = await mesure(pg);
      // La capture montre les LIGNES (l'achat de l'autre outil), pas le haut de l'écran.
      await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-achat-tx="77700011122"]')].find((x) => x.getClientRects().length); if (e) e.scrollIntoView({ block: 'center' }); });
      await pg.waitForTimeout(600);
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-autre-outil-${W}${sombre ? '-sombre' : ''}.png`), fullPage: false });
      dit(compte(a.tx, '77700011122') === 1 && compte(a.pastille, '77700011122') === 1, `${tag} B1 l’achat neuf est montré, avec sa pastille`, JSON.stringify({ tx: a.tx, pastille: a.pastille }));
      dit(compte(a.tx, '73001') === 1 && !compte(a.pastille, '73001') && !a.texte.includes(T_DOUB), `${tag} B2 l’achat déjà capté reste une seule ligne, la captée`, JSON.stringify({ tx: a.tx, pastille: a.pastille, doublonVu: a.texte.includes(T_DOUB) }));
      dit(compte(a.tx, '77700033301') === 1 && compte(a.tx, '77700033302') === 1, `${tag} B3 deux achats au même titre restent deux lignes`, JSON.stringify(a.tx));
      dit(!/kops|v-?tools/i.test(a.texte), `${tag} B4 aucun nom d’outil à l’écran`);
      dit(!a.texte.includes(T_MAL), `${tag} B5 la ligne sans n° de transaction n’apparaît pas`);
      dit(!propres(journal).length, `${tag} B7 aucune erreur de page`, propres(journal).join(' | '));
      await o.ctx.close();
    }
    // B6 : la lecture de la famille échoue (500) ⇒ les achats captés seuls, rien d'inventé, aucune erreur.
    const o = await NV.ouvrir(nav, { W: 390, sombre: false, base: base(), tab: 'achats', avant: (pg) => pg.route(/\/rest\/v1\/app_data\?id=like\.harvest_\*_achats_tiers_/, (r) => r.fulfill({ status: 500, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"message":"banc"}' })) });
    await o.pg.waitForSelector('[data-ak-onglet]', { timeout: 30000 }).catch(() => {});
    await o.pg.waitForTimeout(4000);
    const b = await mesure(o.pg);
    if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, 'achats-autre-outil-390-lecture-ko.png') });
    dit(compte(b.tx, '73000') === 1 && !b.pastille.length && !compte(b.tx, '77700011122'), '[390 lecture KO] B6 les achats captés restent, aucun achat de l’autre outil', JSON.stringify(b.tx));
    dit(!propres(o.journal).length, '[390 lecture KO] B7 aucune erreur de page', propres(o.journal).join(' | '));
    await o.ctx.close();
  } catch (e) { dit(false, 'le banc a pu tourner', String(e && e.stack || e).slice(0, 400)); }
  finally { await nav.close().catch(() => {}); NV.srv.close(); }
  console.log(`\n${ko ? 'KO' : 'OK'} achats-autre-outil : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
