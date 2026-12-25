// ════════════════════════════════════════════════════════════════════════════
//  LA VENTE eBAY VUE EN SECONDES, LUE PAR L'APP (11 déc. 2026, eBay sans extension), EXÉCUTÉ.
//        node scripts/audit-ebay-vendu-direct.cjs [--sans-mutation]
//  Le serveur range `ebay_tokens_vendu_direct` (api/_lib/ebay-vente-direct.js) ; plus aucune extension ne la lit pour eBay :
//  l'APP la joint à ses listes « vendue ailleurs » (src/ebay/venduDirect.js, Comptabilite.jsx). Exigé :
//    V1 une entrée fraîche (< 48 h) ajoute l'annonce Vinted (masquer) et l'annonce Leboncoin (retirer partout) ;
//    V2 une commande que l'app a LUE (annulée comprise) n'ajoute rien : sa liste fait foi ;
//    V3 une entrée de plus de 48 h, ou de forme fausse (id, uid, N°), n'ajoute rien ;
//    V4 jamais en double, jamais une ligne de l'app retirée, `complet` inchangé ;
//    V5 câblé : Comptabilite la DEMANDE au serveur (18 déc. : RLS 058, jamais lue par le navigateur) et joint AVANT de publier ;
//    V6 aucune écriture orpheline : la ligne a un lecteur dans src/ ;
//    M  mutations (garde 48 h retirée, commande lue ignorée) ⇒ rouge.
//  Données INVENTÉES (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');

async function controles(fichier, silencieux = false) {
  const D = await import(pathToFileURL(fichier).href + '?' + Math.random());
  let k = 0; const d = (c, m, x) => { if (!c) k++; if (!silencieux) dit(c, m, x); };
  const T = 1_800_000_000_000, H = 3600 * 1000;
  const masq = { v: 1, at: T, items: [{ id: '91020009', uid: '111', num: '40', site: 'Leboncoin' }], complet: true };
  const rp = { v: 1, at: T, items: [{ site: 'vestiaire', id: 'vc-1', compte: 'x', num: '40', venduSur: 'Leboncoin' }], complet: true };
  const direct = {
    masquer: [{ id: '91020001', uid: '111', num: '17', site: 'eBay', o: '12-34567-89001', at: T - H },
      { id: '91020002', uid: '111', num: '18', site: 'eBay', o: '12-34567-89002', at: T - 49 * H },
      { id: 'abc', uid: '111', num: '19', o: '12-34567-89003', at: T - H },
      { id: '91020009', uid: '111', num: '40', o: '12-34567-89004', at: T - H }],
    retirer: [{ site: 'leboncoin', id: '2900000001', num: '17', venduSur: 'eBay', o: '12-34567-89001', at: T - H },
      { site: 'leboncoin', id: '2900000002', num: '20', venduSur: 'eBay', o: '12-34567-89005', at: T - H }],
  };
  const f = D.fusionnerVenduDirect(masq, rp, direct, new Set(['12-34567-89005']), T);
  const ids = f.masq.items.map((x) => x.id).join(',');
  d(ids === '91020001,91020009', 'V1/V3 Vinted : la vente fraîche ajoutée ; > 48 h et id faux écartés ; pas de double', ids);
  d(f.masq.items.find((x) => x.id === '91020001').site === 'eBay' && f.masq.items.find((x) => x.id === '91020001').uid === '111', 'V1 l’annonce Vinted porte son compte et « eBay »');
  const rid = f.rp.items.map((x) => x.site + ':' + x.id).join(',');
  d(rid === 'vestiaire:vc-1,leboncoin:2900000001', 'V1/V2 Leboncoin : ajoutée ; commande déjà LUE par l’app ⇒ rien', rid);
  d(f.masq.complet === true && f.rp.complet === true && f.masq.items.some((x) => x.id === '91020009' && x.site === 'Leboncoin'), 'V4 `complet` inchangé, la ligne de l’app gardée telle quelle');
  const v = D.fusionnerVenduDirect(masq, rp, null, new Set(), T);
  d(v.masq === masq && v.rp === rp && v.ajoutes === 0, 'V4 rien lu ⇒ les listes de l’app telles quelles');
  const lu = D.fusionnerVenduDirect(masq, rp, direct, new Set(['12-34567-89001', '12-34567-89004', '12-34567-89005']), T);
  d(lu.ajoutes === 0, 'V2 toutes les commandes lues par l’app ⇒ rien ajouté', String(lu.ajoutes));
  return k;
}

(async () => {
  const SRC = path.join(R, 'src', 'ebay', 'venduDirect.js');
  await controles(SRC);
  const C = lire('src/ecrans/Comptabilite.jsx');
  const eff = (/listeRetirerPartout\(data(?:, Date\.now\(\), \{ vintedComptes \})?\); \}[\s\S]{0,4000}?publierSiNeuf\(MASQUER_CLE, l\)/.exec(C) || [''])[0];
  d5(eff);
  function d5(e) {
    // (18 déc.) La RLS 058 cache `ebay_tokens*` au navigateur : la ligne est servie PROJETÉE par la route serveur
    // (`/api/ebay` `vendudirect`, exécutée par scripts/audit-ebay-vendu-direct-serveur.cjs) ; l'app ne la lit plus elle-même.
    dit(/lireVenduDirect\(\(corps\) => fetch\('\/api\/ebay'/.test(e) && !/select=data[&`,]/.test(e) && !/LIGNE_VENDU_DIRECT/.test(e), 'V5 la ligne est demandée au serveur (jamais lue par le navigateur, jamais select=data)');
    dit(/appliquerVenduDirect\(l, rp, lecture, dataRp\.commandesEbay\)/.test(e) && e.indexOf('appliquerVenduDirect') < e.indexOf('publierSiNeuf'), 'V5 jointe aux deux listes AVANT de les publier');
  }
  dit(/commandesEbay = new Set\(\(ev\?\.items \|\| \[\]\)\.map/.test(C), 'V2 les commandes LUES (toutes, annulées comprises) sont passées');
  const lecteurs = [];
  const parcourir = (dir) => { for (const n of fs.readdirSync(dir)) { const p = path.join(dir, n); if (fs.statSync(p).isDirectory()) parcourir(p); else if (/\.(jsx?|mjs)$/.test(n) && /LIGNE_VENDU_DIRECT|ebay_tokens_vendu_direct/.test(fs.readFileSync(p, 'utf8'))) lecteurs.push(path.relative(R, p)); } };
  parcourir(path.join(R, 'src'));
  const A = lire('api/ebay.js');
  dit(lecteurs.includes(path.join('src', 'ebay', 'venduDirect.js')) && /lireVenduDirect/.test(C) && /action === 'vendudirect'[\s\S]{0,400}LIGNE_VENDU_DIRECT/.test(A), 'V6 la ligne écrite par le serveur a un lecteur (route `vendudirect` → app) — aucune écriture orpheline', lecteurs.join(', '));

  if (!process.argv.includes('--sans-mutation')) {
    const src = fs.readFileSync(SRC, 'utf8');
    const muts = [
      ['garde 48 h retirée', src.replace('maintenant - Number(e.at) < GARDE_MS', 'true')],
      ['commande lue ignorée', src.replace('&& !lues.has(String(e.o))', '')],
      ['forme non vérifiée', src.replace("!ID_VINTED.test(String(e.id)) ||", '')],
    ];
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vd-mut-'));
    for (const [nom, code] of muts) {
      const f = path.join(dir, nom.replace(/\W+/g, '-') + '.mjs');
      fs.writeFileSync(f, code);
      const k = await controles(f, true);
      dit(k > 0 && code !== src, `M mutation « ${nom} » ⇒ rouge`, String(k));
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log(`${ok} vert(s), ${ko} rouge(s).`);
  process.exit(ko ? 1 : 0);
})();
