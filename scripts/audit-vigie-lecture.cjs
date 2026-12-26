#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LA VIGIE NE FLOTTE PLUS SUR AUJOURD'HUI » (24 déc., bulle-forme-24dec) — node scripts/audit-vigie-lecture.cjs [--prouve]
//  Capture de Julien (production, iPhone) : la pastille « Vinted a changé une page » posée sur « Dernières ventes ». Cause
//  mesurée : la vigie (ext. 5.771) notait `statut:404` sur `/api/v2/my_orders`, adresse retirée par Vinted le 23 nov. et
//  remplacée par `escrow-orders` (5.510) ; ses ventes étaient relues 1 h avant. EXÉCUTE src/secours/vigieLecture.js et
//  src/secours/regle.js sur des lignes à la forme de la base (fiche `ext_appareil_*` projetée, `vc` ; témoins `id, c`) :
//   1. le cas réel (my_orders 404, ventes rangées après) ⇒ rien n'est dit, nulle part ;
//   2. un vrai écart (escrow-orders disparu, aucune vente rangée depuis) ⇒ UNE ligne, l'effet concret et sa date ;
//   3. une lecture rangée APRÈS le premier écart ⇒ rien ; « pas su » ⇒ null ; revenu / vieux ⇒ rien ;
//   4. la pastille flottante du mode secours ne dit plus un écart de lecture (`vigie: false`), le frein reste dit ;
//   5. l'écart est dit à sa place (AlerteFormeVinted : Aujourd'hui une fois, Tout va bien ?), textes en 5 langues, jamais
//      « une page » ; lecture des témoins projetée (jamais select=data).
//  `--prouve` : chaque mutation (copie dans un dossier temporaire) doit rougir.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const SRC = process.env.VIGIE_SRC || path.join(RACINE, 'src');

const MUTATIONS = {
  'adresse-morte-dite': ["export const VIGIE_ADRESSES_MORTES = Object.freeze(['commandes|statut:404']);", 'export const VIGIE_ADRESSES_MORTES = Object.freeze([]);'],
  'temoin-ignore': ['if (lu[f] != null && lu[f] > prem) continue;', ''],
  'pas-su-vide': ['if (!Array.isArray(appareils) || !Array.isArray(temoins)) return null;', 'if (!Array.isArray(appareils) || !Array.isArray(temoins)) return [];'],
  'revenu-dit': ['if (e.rev != null || prem == null', 'if (prem == null'],
  'pastille-vigie': ["maintenant: Date.now(), vigie: false });", 'maintenant: Date.now() });'],
  'option-ignoree': ['if (vigie && vu != null && t0 - vu < SECOURS_VIGIE_MS) {', 'if (vu != null && t0 - vu < SECOURS_VIGIE_MS) {'],
};

if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const [nom, [de, vers]] of Object.entries(MUTATIONS)) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vigie-'));
    fs.cpSync(path.join(RACINE, 'src', 'secours'), path.join(tmp, 'secours'), { recursive: true });
    for (const f of ['AlerteFormeVinted.jsx', 'ToutVaBien.jsx']) fs.copyFileSync(path.join(RACINE, 'src', f), path.join(tmp, f));
    fs.cpSync(path.join(RACINE, 'src', 'i18n', 'langues'), path.join(tmp, 'i18n', 'langues'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
    let touche = false;
    for (const f of ['secours/vigieLecture.js', 'secours/regle.js', 'secours/BandeauSecours.jsx']) {
      const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8');
      if (s.includes(de)) { fs.writeFileSync(p, s.replace(de, vers)); touche = true; }
    }
    const r = touche ? spawnSync(process.execPath, [__filename], { env: { ...process.env, VIGIE_SRC: tmp }, encoding: 'utf8' }) : { status: 0 };
    const rouge = r.status !== 0;
    console.log(`${rouge ? '✓' : '✗'} mutation « ${nom} »${touche ? '' : ' (texte introuvable)'} ${rouge ? 'rougit' : 'RESTE VERTE'}`);
    if (!rouge) rate++;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  process.exit(rate ? 1 : 0);
}

let ok = 0, ko = 0;
const dit = (v, m, d) => { if (v) { ok++; console.log('✓ ' + m); } else { ko++; console.log('✗ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); } };
const lire = (f) => { try { return fs.readFileSync(path.join(SRC, f), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');

(async () => {
  let V, R;
  try {
    V = await import(path.join(SRC, 'secours', 'vigieLecture.js'));
    R = await import(path.join(SRC, 'secours', 'regle.js'));
  } catch (e) { dit(false, 'la règle de la vigie côté lecture existe (src/secours/vigieLecture.js)', e && e.message); console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(1); }

  // Le cas MESURÉ le 24 déc. (heures relatives, même forme : atMs en texte, vc tel que publié par 5.771).
  const T = Date.parse('2026-12-24T13:32:00Z'), H = 3600000;
  const iso = (t) => new Date(t).toISOString();
  const appareil = (vc, vuIlYa = 6 * 60000) => ({ id: 'ext_appareil_875ec072a69e7852', atMs: String(T - vuIlYa), arret: null, vc });
  const myOrders = { c: '/api/v2/my_orders', n: 20, p: 'commandes', ch: 'statut:404', rev: null, ver: '5.771.0', dern: T - 2.9 * H, prem: T - 26.5 * H };
  const boite = { c: '/api/v2/inbox', n: 1, p: 'boite', ch: 'statut:404', rev: null, ver: '5.771.0', dern: T - 26.5 * H, prem: T - 26.5 * H };
  const temoinsReels = [
    { id: 'harvest_3175765377_orders_sold', c: iso(T - 3.9 * H) }, { id: 'harvest_3175765377_orders_purchased', c: iso(T - 3.9 * H) },
    { id: 'harvest_3175765377_listings', c: iso(T - 3.1 * H) }, { id: 'harvest_3175765377_inbox', c: iso(T - 63 * H) },
  ];
  const A = (appareils, temoins = temoinsReels) => V.alertesVigie({ appareils, temoins, maintenant: T });
  // Les mêmes lignes, ventes et achats rangés pour la dernière fois il y a 30 h (avant l'écart d'escrow-orders).
  const temoinsVieux = temoinsReels.map((x) => (/_orders_/.test(x.id) ? { ...x, c: iso(T - 30 * H) } : x));

  // 1. Le cas réel : rien.
  const reel = A([appareil([myOrders, boite])]);
  dit(Array.isArray(reel) && !reel.some((x) => x.page === 'commandes'), 'my_orders 404 (adresse retirée, remplacée par escrow-orders) : rien sur les ventes', reel);
  const reelSansTemoin = A([appareil([myOrders])], []);
  dit(Array.isArray(reelSansTemoin) && reelSansTemoin.length === 0, 'my_orders 404 n’est jamais dit, même sans lecture rangée (adresse morte connue)', reelSansTemoin);
  dit(R.etatSecours({ rows: [appareil([myOrders])], maintenant: T, vigie: false }) === null, 'la pastille flottante (vigie: false) ne dit rien sur le cas réel');

  // 2. Un vrai écart : escrow-orders sans sa liste, aucune vente rangée depuis.
  const escrow = { c: '/escrow-orders/api/v2/current-user/escrow-orders', p: 'commandes_escrow', f: 'transactions', ch: 'cle-disparue:my_orders', rev: null, n: 4, prem: T - 20 * H, dern: T - 1 * H };
  const vrai = A([appareil([escrow])], temoinsVieux);
  dit(Array.isArray(vrai) && vrai.length === 1 && vrai[0].page === 'commandes' && vrai[0].depuis === T - 20 * H, 'escrow-orders cassée, ventes pas relues depuis : UNE ligne « ventes et achats », datée du premier écart', vrai);
  dit(vrai && vrai[0] && /ventes et achats Vinted ne se lisent plus depuis le \{date\}/.test(vrai[0].texte), 'la phrase dit l’effet concret (« Tes ventes et achats Vinted ne se lisent plus depuis le … »)', vrai && vrai[0]);
  dit(R.etatSecours({ rows: [appareil([escrow])], maintenant: T, vigie: false }) === null, 'même un vrai écart de lecture ne flotte pas (pastille : vigie: false)');
  dit((R.etatSecours({ rows: [appareil([escrow])], maintenant: T }) || {}).sorte === 'lecture', 'la règle du secours, sans l’option, voit toujours l’écart (la porte et l’audit du secours inchangés)');
  const frein = { ...appareil([escrow]), arret: { site: 'vinted', code: 'pause', at: T - 5 * 60000 } };
  dit((R.etatSecours({ rows: [frein], maintenant: T, vigie: false }) || {}).code === 'frein', 'un frein à côté d’un écart de lecture reste dit (l’écart ne le cache plus)');

  // 3. Lecture rangée après l’écart, pas su, revenu, vieux.
  dit(A([appareil([escrow])]).length === 0 && A([appareil([{ ...escrow, prem: T - 31 * H }])], temoinsVieux).length === 0, 'une vente rangée APRÈS le premier écart : la lecture a survécu, rien n’est dit');
  dit(V.alertesVigie({ appareils: [appareil([escrow])], temoins: null, maintenant: T }) === null && V.alertesVigie({ appareils: undefined, temoins: temoinsVieux, maintenant: T }) === null, '« pas su » (navigateurs ou lectures pas lus) : null, rien d’affirmé');
  dit(A([appareil([{ ...escrow, rev: T - H }])], temoinsVieux).length === 0, 'un écart revenu : plus rien');
  dit(A([appareil([{ ...escrow, dern: T - 4 * 24 * H, prem: T - 5 * 24 * H }])], temoinsVieux).length === 0, 'un écart plus revu depuis 3 jours : plus rien');
  dit(A([appareil([escrow], 4 * 24 * H)], temoinsVieux).length === 0, 'un navigateur pas vu depuis 3 jours : son écart ne compte plus');
  const msg = A([appareil([{ ...boite, ch: 'cle-disparue:conversations', prem: T - 2 * H, dern: T - H }])]);
  dit(msg.length === 1 && msg[0].page === 'messagerie', 'la boîte cassée après la dernière lecture : « Tes messages Vinted… »', msg);

  // 4-5. Le dessin, la place, les textes.
  const bandeau = sansCommentaires(lire('secours/BandeauSecours.jsx'));
  dit(/etatSecours\(\{[^}]*vigie:\s*false/.test(bandeau), 'la pastille flottante passe `vigie: false` (un écart de lecture ne couvre plus Aujourd’hui)');
  const alerte = sansCommentaires(lire('AlerteFormeVinted.jsx'));
  dit(/alertesVigie\(/.test(alerte) && /useFaitsAgir\(/.test(alerte), 'l’écart est dit à sa place (AlerteFormeVinted : Aujourd’hui une fois avec « Compris », Tout va bien ?)');
  dit(/FILTRE_TEMOINS/.test(alerte) && /c:data->>capturedAt/.test(lire('secours/vigieLecture.js')) && !/select=data\b/.test(alerte), 'les témoins sont lus projetés (capturedAt), jamais select=data');
  dit(!/'Vinted a changé une page'/.test(sansCommentaires(lire('ToutVaBien.jsx'))), 'Tout va bien ? ne dit plus « une page » en dur');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const txt = lire(`i18n/langues/${l}/revueTextes.js`);
    const manque = ['commandes', 'annonces', 'messagerie', 'profil'].filter((k) => !new RegExp(`"rt\\.forme\\.vigie\\.${k}": "[^"]*\\{date\\}[^"]*"`).test(txt));
    dit(!manque.length, `textes de la vigie en ${l}, avec leur date`, manque.join(', '));
  }
  const fr = lire('i18n/langues/fr/revueTextes.js') + lire('i18n/langues/fr/demarrage.js');
  dit(!/"tvb\.p\.forme": "[^"]*une page/.test(fr) && !/"rt\.forme\.vigie[^"]*": "[^"]*paire/.test(fr), 'jamais « une page », jamais « paire »');

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
