process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ══════════════════════════════════════════════════════════════════════════════
//  REVUE DESIGN 3 — LES CAPTURES (24 déc., Julien : « regarde toute l'application… tu peux faire beaucoup mieux »).
//  Périmètre : Messages, Favoris, Colis (bordereaux, codes de retrait), E-mails, Automatismes. Réglage « comme Julien »
//  (_comme-julien.cjs), données INVENTÉES, vrai `dist/`, 390 tactile et 1512, clair et sombre, trois états :
//    plein    la base de démonstration v4 + trois comptes ;
//    vide     seulement le profil et l'extension (aucune vente, aucun colis, aucun message) ;
//    sansext  la base pleine SANS ligne d'extension (`ext_*`) : l'extension pas connectée.
//  Aucun jugement : il ÉCRIT les captures (`SHOTS`, défaut docs/passation/captures-revue-3/) et rapporte les erreurs de page.
//  `ECRANS=messages,favoris,cat_bord,emails,automatisations`, `ETATS=plein,vide,sansext`, `LARGEURS`, `THEMES`, `BANC_DIST`.
//  ⚠️ Lancer seul (≈ 60 captures) : `LARGEURS=390 THEMES=sombre ETATS=plein` pour un aperçu.
// ══════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const B = require('./_base-messages-stock.cjs');
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const ECRANS = liste('ECRANS', 'messages,favoris,cat_bord,emails,automatisations');
const ETATS = liste('ETATS', 'plein,vide,sansext');
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
const SHOTS = process.env.SHOTS || path.join(__dirname, '..', '..', 'docs', 'passation', 'captures-revue-3');
fs.mkdirSync(SHOTS, { recursive: true });

function base(etat) {
  const b = J.base();
  if (etat === 'sansext') b.rows = b.rows.filter((r) => !/^ext_/.test(r.id));
  if (etat === 'vide') b.rows = b.rows.filter((r) => /_profile$/.test(r.id) || /^ext_/.test(r.id));
  return b;
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  let n = 0;
  try {
    for (const etat of ETATS) for (const W of LARGEURS) for (const th of THEMES) for (const e of ECRANS) {
      const o = await P.ouvrir(nav, { W, sombre: th === 'sombre', dsf: 1, b: base(etat), url: `/?tab=${e}`, api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: W < 600 ? { deviceScaleFactor: 1 } : null });
      await P.pret(o.pg); await o.pg.waitForTimeout(1200);
      await o.pg.screenshot({ path: path.join(SHOTS, `${e}-${etat}-${W}-${th}.png`), fullPage: W < 600 }).catch((x) => console.log('KO', e, etat, W, th, String(x).slice(0, 120)));
      n++;
      if (o.erreurs.length) console.log('⚠️ erreurs de page', e, etat, W, th, o.erreurs.slice(0, 2));
      await o.ctx.close();
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`${n} captures dans ${SHOTS}`);
})();
