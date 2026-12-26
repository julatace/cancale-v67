#!/usr/bin/env node
// ── scripts/audit-fiche-ebay-etat.cjs — LES RÈGLES PURES DE LA FICHE eBAY (23 déc., capture de Julien) ──
//
// Exécute les vrais modules (copiés tels quels, une mutation éventuelle appliquée) :
//   R1 une annonce eBay que VRM vient de retirer n'est plus « en ligne » pour la rangée (src/ebay/annoncesRetirees.js) ;
//   R2 elle le redevient une fois remise (oublier) ; R3 la note s'éteint après 48 h ; R4 un autre site, un autre id : rien ne bouge ;
//   R5 un site FERMÉ à ce compte : jamais « Publier sur… », la rangée dit « Bientôt » (src/ficheSites.js) ; un site ouvert garde « Publier » ;
//   R6 la marque affichée vient du référentiel (« autry » ⇒ « Autry »), une marque inconnue reste telle quelle (src/ebay/marqueAffichee.js).
//
//   node scripts/audit-fiche-ebay-etat.cjs                  les règles
//   node scripts/audit-fiche-ebay-etat.cjs --mutation=NOM   une règle réaffaiblie
//   node scripts/audit-fiche-ebay-etat.cjs --prouve         chaque mutation doit rougir
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');

const RACINE = path.join(__dirname, '..');
const arg = process.argv.slice(2);
const MUTATIONS = {
  'retirees-ignorees': ['src/ebay/annoncesRetirees.js', "e.etat !== 'en-ligne' || !estAnnonceEbayRetiree(e.id, maintenant)", "e.etat !== 'en-ligne' || true"],
  'remise-oubliee': ['src/ebay/annoncesRetirees.js', 'delete memoire[id]; ecrire();', 'ecrire();'],
  'garde-eternelle': ['src/ebay/annoncesRetirees.js', 'return !!at && at > maintenant - GARDE_MS;', 'return !!at;'],
  'ferme-publie': ['src/ficheSites.js', '&& !fermes.has(site);', ';'],
  'ferme-pas-bientot': ['src/ficheSites.js', "if (su && r.etat === 'pas-publiee' && fermes.has(site)) r.bientot = true;", ''],
  'marque-brute': ['src/ebay/marqueAffichee.js', 'return m || s;', 'return s;'],
};
const FICHIERS = ['src/ebay/annoncesRetirees.js', 'src/ficheSites.js', 'src/ebay/marqueAffichee.js', 'src/publier/listes.js'];

if (arg.includes('--prouve')) {
  let ok = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const rouges = (r.stdout.match(/^❌/gm) || []).length;
    const pris = r.status !== 0 && rouges > 0;
    if (pris) ok++;
    console.log(`${pris ? '✅' : '❌'} mutation « ${m} » : ${rouges} rouge(s)`);
  }
  console.log(`\n${ok}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(ok === Object.keys(MUTATIONS).length ? 0 : 1);
}

const mut = (arg.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
// La copie vit DANS le dépôt (sous un dossier ignoré) pour que `react` se résolve depuis node_modules.
const TMP = fs.mkdtempSync(path.join(RACINE, '.audit-fiche-ebay-'));
const nettoie = () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) { /* rien */ } };
let ko = 0;
const dit = (vrai, t, d) => { if (!vrai) ko++; console.log(`${vrai ? '✅' : '❌'} ${t}${!vrai && d !== undefined ? ' — ' + JSON.stringify(d) : ''}`); };

(async () => {
  try {
    for (const f of FICHIERS) {
      let s = fs.readFileSync(path.join(RACINE, f), 'utf8');
      if (mut) {
        const m = MUTATIONS[mut]; if (!m) { console.log('mutation inconnue : ' + mut); process.exit(2); }
        if (m[0] === f) { if (!s.includes(m[1])) { console.log('❌ ancre de mutation introuvable : ' + mut); process.exit(1); } s = s.replace(m[1], m[2]); }
      }
      const dest = path.join(TMP, f); fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, s);
    }
    fs.writeFileSync(path.join(TMP, 'package.json'), '{"type":"module"}');
    const magasin = new Map();
    globalThis.localStorage = { getItem: (k) => (magasin.has(k) ? magasin.get(k) : null), setItem: (k, v) => magasin.set(k, String(v)), removeItem: (k) => magasin.delete(k) };
    const imp = (f) => import(pathToFileURL(path.join(TMP, f)).href);
    const R = await imp('src/ebay/annoncesRetirees.js');
    const S = await imp('src/ficheSites.js');
    const M = await imp('src/ebay/marqueAffichee.js');

    const ID = '110000000001', AUTRE = '110000000002';
    const t0 = Date.now();
    const entrees = () => [{ site: 'ebay', etat: 'en-ligne', id: ID, lien: 'https://www.ebay.fr/itm/' + ID }, { site: 'ebay', etat: 'en-ligne', id: AUTRE, lien: 'https://www.ebay.fr/itm/' + AUTRE }, { site: 'vinted', etat: 'en-ligne', id: ID, lien: 'https://www.vinted.fr/items/1' }];
    R.noterAnnonceEbayRetiree(ID, t0);
    let e = R.appliquerRetireesEbay(entrees(), t0 + 1000);
    dit(e[0].etat === 'retiree' && e[0].lien === '', 'R1 l’annonce eBay retirée par VRM n’est plus « en ligne » (ni lien)', e[0]);
    dit(e[1].etat === 'en-ligne' && e[2].etat === 'en-ligne', 'R4 une autre annonce eBay, ou Vinted au même id, ne bouge pas', [e[1].etat, e[2].etat]);
    const lignes = S.rangeesSitesFiche(e, { pasLus: [], maintenant: t0 + 1000 }).filter((r) => r.site === 'ebay');
    dit(lignes.length && lignes.every((r) => r.id !== ID || r.etat !== 'en-ligne'), 'R1 la rangée eBay de la fiche ne dit plus « en ligne » pour elle', lignes.map((r) => [r.id, r.etat]));
    e = R.appliquerRetireesEbay(entrees(), t0 + 49 * 3600e3);
    dit(e[0].etat === 'en-ligne', 'R3 la note s’éteint après 48 h (eBay relu fait foi)', e[0].etat);
    R.oublierAnnonceEbayRetiree(ID);
    e = R.appliquerRetireesEbay(entrees(), t0 + 2000);
    dit(e[0].etat === 'en-ligne', 'R2 remise en vente ⇒ de nouveau « en ligne »', e[0].etat);

    const rs = S.rangeesSitesFiche([], { pasLus: [], publier: true, fermes: ['vestiaire'], maintenant: t0 });
    const vc = rs.find((r) => r.site === 'vestiaire'), lbc = rs.find((r) => r.site === 'leboncoin');
    dit(!!vc && vc.publier === false, 'R5 site fermé (Vestiaire) : jamais « Publier sur… »', vc);
    dit(!!vc && vc.bientot === true, 'R5 site fermé : la rangée dit « Bientôt »', vc);
    dit(!!lbc && lbc.publier === true && !lbc.bientot, 'R5 site ouvert (Leboncoin) : « Publier » gardé', lbc);

    dit(M.marqueAffichee('autry') === 'Autry', 'R6 « autry » ⇒ « Autry » (référentiel)', M.marqueAffichee('autry'));
    dit(M.marqueAffichee('zz-marque-inconnue') === 'zz-marque-inconnue', 'R6 marque inconnue : telle quelle, jamais devinée', M.marqueAffichee('zz-marque-inconnue'));
  } catch (err) { dit(false, 'le banc a pu aller au bout', String(err && err.stack || err).slice(0, 300)); }
  nettoie();
  console.log(`\n${ko ? '❌' : '✅'} audit-fiche-ebay-etat${mut ? ' (mutation ' + mut + ')' : ''} : ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
