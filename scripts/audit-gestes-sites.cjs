#!/usr/bin/env node
// ── scripts/audit-gestes-sites.cjs — « un geste dans VRM, chaque site le fait à sa façon » + « un filtre par site » (3 déc. 2026)
// Lot gestes-partout (docs/passation/2026-12-03-gestes-partout.md). Juge les RÈGLES (jamais un libellé) :
//   T  la table `GESTES_SITES` (src/gestesSites.js) ⇔ les fonctions qui existent VRAIMENT : la fonction de l'extension
//      (vinted-sync-extension/*.js), la porte `GESTES_AGIR` (src/agir/peutAgir.js), le geste « à distance » (`ADIST_GESTES`),
//      la route eBay (api/ebay.js), la fonction de l'app (fichier:export), la capacité `prixpartout` (EXT_CAPACITES) ;
//      aucun chemin ne SUPPRIME une annonce Vinted (« Retirer » Vinted = masquer, réversible) ; aucune action eBay d'étiquette.
//   I  50 paires au MÊME titre (mêmes marque, taille, prix) : chaque N° ne reçoit que SES annonces (identifiant d'annonce,
//      SKU eBay, référence Leboncoin, N° Vestiaire) ; une annonce sans identité n'est rattachée à AUCUN N°.
//   P  « pas lu » ne vaut jamais 0 : l'entrée du filtre d'un site pas lu a `n: null` + `pasLu`, ne se choisit pas ; la
//      section « Partout » dit le site pas lu et n'invente aucune annonce.
//   C  chaque case (site × geste) : action, « pas sur {site} » (aucun bouton), ou éteinte avec la raison de la porte.
//   B  le branchement : la fiche rend la section ; les filtres de Ventes, Annonces, Achats reçoivent leurs sites pas lus.
//  `--mutation=<nom>|toutes` : chaque règle affaiblie doit rougir. `--arbre=<dossier>` : juger un autre arbre (le code d'avant).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { spawnSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);

const MUTATIONS = {
  ficheAutreNumero: ['src/gestesSites.js', "    if (f && f.numero != null && (o.cleNum ? o.cleNum(f.numero) : str(f.numero)) !== k) continue;\n", ''],
  pasLuZero: ['src/filtrePlateforme.js', "{ cle: s, n: null, pasLu: true }", "{ cle: s, n: 0 }"],
  pasLuChoisi: ['src/filtrePlateforme.js', "o.cle === choix && !o.pasLu", "o.cle === choix"],
  pasSurBouton: ['src/gestesSites.js', "if (!g) return { sorte: 'pas-sur' };", "if (!g) return { sorte: 'action', g: {} };"],
  porteIgnoree: ['src/gestesSites.js', "  if (!verdict || verdict.ok !== true) return", "  if (false) return"],
  supprimerVinted: ['src/gestesSites.js', "retirer: g({ porte: 'masquer', par: 'file', dist: 'masquer', ext: 'masquerCoeur'", "retirer: g({ porte: 'supprimer', par: 'file', dist: 'supprimer', ext: 'supprimerAnnonceVinted'"],
  extInventee: ['src/gestesSites.js', "ext: 'baisserPrixVestiaire'", "ext: 'baisserPrixVestiaireInventee'"],
  routeInventee: ['src/gestesSites.js', "route: 'relancer'", "route: 'remettreEnLigne'"],
  pasLusPerdus: ['src/gestesSites.js', "  const pasLus = (manques || []).map((m) => NOMS[m]).filter(Boolean);", "  const pasLus = [];"],
  ordre: ['src/filtrePlateforme.js', "export const ORDRE_FILTRE = Object.freeze(['vinted', 'leboncoin', 'vestiaire', 'ebay']);", "export const ORDRE_FILTRE = Object.freeze(['vinted', 'leboncoin', 'ebay', 'vestiaire']);"],
  ficheNonRendue: ['src/natif/ecrans/Fiche.jsx', "{A && !A.double && blocs.partout ? blocs.partout : null}", "{null}"],
  achatsSansPasLu: ['src/achats/FiltreAchats.jsx', "optionsPlateformes(nombres, { pasLus })", "optionsPlateformes(nombres)"],
  favorisToutLeCompte: ['src/gestesSites.js', "ecrire: g({ porte: 'favoris', par: 'panneau', ext: 'favorisCarte'", "ecrire: g({ porte: 'favoris', par: 'file', dist: 'favoris', ext: 'distFavoris'"],
  favorisSansFiltre: ['src/GestesPartout.jsx', "ids: [String(a.id)]", "ids: []"],
  raisonMuette: ['src/GestesPartout.jsx', "indisponible raison={courtDe(c, a.site)}", "indisponible"],
  bandeauSansSeuil: ['src/gestesSites.js', "if (meilleur && meilleur.n >= 2) out.push(meilleur);", "if (meilleur) out.push(meilleur);"],
  bandeauSansPourquoi: ['src/GestesPartout.jsx', "<div className=\"gp-bandeau-pq\"><Pourquoi attrs={{ 'data-gp-bandeau-pourquoi': b.site }}><p>{b.long}</p></Pourquoi></div>", ""],
  boutonEbaySeul: ['src/PrixPartout.jsx', "sitesCoches.length > 1 ? tr('prixPartout.appliquerN', { n: sitesCoches.length })", "sitesCoches.length > 1 ? tr('prixPartout.appliquerEbay')"],
};

function arbre(mut) {
  if (!mut) return RACINE;
  const [f, a, b] = MUTATIONS[mut];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aud-gs-'));
  fs.cpSync(path.join(RACINE, 'src'), path.join(dir, 'src'), { recursive: true, filter: (x) => !/node_modules/.test(x) });
  const p = path.join(dir, f), s = fs.readFileSync(p, 'utf8');
  if (!s.includes(a)) { console.log(`⚠️ mutation ${mut} : morceau introuvable`); return null; }
  fs.writeFileSync(p, s.replace(a, b));
  return dir;
}

// Un texte du dépôt : dans l'arbre jugé s'il y est, sinon à la racine (les mutations ne copient que src/).
const lire = (R, f) => { const p = path.join(R, f); return fs.readFileSync(fs.existsSync(p) ? p : path.join(RACINE, f), 'utf8'); };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');

async function lancer(R) {
  let ko = 0, n = 0;
  const dit = (ok, nom, d) => { n++; if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${nom}${!ok && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : ''}`); };
  const imp = (f) => import(pathToFileURL(path.join(R, f)).href + '?t=' + Date.now());
  if (!fs.existsSync(path.join(R, 'src/gestesSites.js'))) { dit(false, 'T src/gestesSites.js existe (la table unique des gestes par site)'); return ko; }
  const GS = await imp('src/gestesSites.js');
  const FP = await imp('src/filtrePlateforme.js');
  const PA = await imp('src/agir/peutAgir.js');
  const AD = await imp('src/aDistance.js');

  // ── T : la table ⇔ les fonctions réelles ──
  const ext = fs.readdirSync(path.join(RACINE, 'vinted-sync-extension')).filter((f) => f.endsWith('.js'))
    .map((f) => lire(R, 'vinted-sync-extension/' + f)).join('\n');
  const ebay = sansCommentaires(lire(R, 'api/ebay.js'));
  const defExt = (nom) => new RegExp(`(?:function\\s+${nom}\\s*\\(|\\b${nom}\\s*=\\s*(?:async\\s*)?(?:function|\\())`).test(ext);
  const exporte = (spec) => { const [f, fn] = String(spec).split(':'); let s; try { s = sansCommentaires(lire(R, f)); } catch (_) { return false; }
    return new RegExp(`export\\s+(?:default\\s+)?(?:async\\s+)?(?:function|const|let)\\s+${fn}\\b`).test(s) || new RegExp(`export\\s*\\{[^}]*\\b${fn}\\b`).test(s); };
  const T = GS.GESTES_SITES;
  dit(JSON.stringify(GS.SITES_PARTOUT) === JSON.stringify(['vinted', 'leboncoin', 'vestiaire', 'ebay']) && JSON.stringify(GS.GESTES_PARTOUT) === JSON.stringify(['prix', 'ecrire', 'retirer', 'republier']),
    'T quatre sites (Vinted, Leboncoin, Vestiaire, eBay) × quatre gestes (prix, écrire, retirer, republier)');
  const fautes = [];
  for (const site of GS.SITES_PARTOUT) for (const geste of GS.GESTES_PARTOUT) {
    const g = T[site] && T[site][geste];
    if (g === undefined) { fautes.push(site + '.' + geste + ' absent (null = « pas sur »)'); continue; }
    if (!g) continue;
    if (g.ext && !defExt(g.ext)) fautes.push(`${site}.${geste} : ${g.ext} n’existe pas dans l’extension`);
    if (g.capExt && !defExt(g.capExt)) fautes.push(`${site}.${geste} : ${g.capExt} n’existe pas dans l’extension`);
    if (site !== 'ebay' && !(PA.GESTES_AGIR[site] && PA.GESTES_AGIR[site][g.porte])) fautes.push(`${site}.${geste} : porte ${g.porte} absente de GESTES_AGIR`);
    if (g.dist && !((AD.ADIST_GESTES || {})[g.dist] || []).includes(site)) fautes.push(`${site}.${geste} : ${g.dist} pas « à distance » pour ${site}`);
    if (site === 'ebay' && !new RegExp(`\\b${g.route}\\s*:\\s*\\(ctx\\)\\s*=>`).test(ebay)) fautes.push(`ebay.${geste} : route ${g.route} absente d’api/ebay.js`);
    if (site === 'ebay' && !g.route) fautes.push(`ebay.${geste} : sans route`);
    if (g.app && !exporte(g.app)) fautes.push(`${site}.${geste} : ${g.app} pas exporté`);
  }
  dit(!fautes.length, 'T chaque geste de la table part par une fonction qui EXISTE (extension, porte, à distance, route eBay, app)', fautes);
  const app = (() => { try { return require(path.join(RACINE, 'scripts/_source-app.cjs')).sourceApp(R); } catch (_) { return lire(R, 'src/App.jsx'); } })();
  dit(/prixpartout\s*:/.test(app) && T.vinted.prix.cap === 'prixpartout', 'T « prix partout » : la capacité `prixpartout` est dans EXT_CAPACITES');
  // 4 déc. (ext. 5.539) : Vestiaire « Retirer » SUPPRIME (sans retour) — permis par le panneau seulement, SA confirmation,
  //    le geste appris de SA suppression ; Leboncoin « Republier » supprime puis remet (copie gardée avant), confirmé.
  //    Vinted : JAMAIS une suppression ici (§3) ; aucun autre geste ne supprime.
  const tout = JSON.stringify(T.vinted).toLowerCase() + JSON.stringify(T.ebay).toLowerCase() + JSON.stringify({ ...T.leboncoin, republier: null }).toLowerCase() + JSON.stringify({ ...T.vestiaire, retirer: null }).toLowerCase();
  const vcR = T.vestiaire.retirer, lbcR = T.leboncoin.republier;
  dit(!/supprim|delete|deleteitem/.test(tout) && T.vinted.retirer && T.vinted.retirer.reversible === true && T.vinted.retirer.dist === 'masquer'
    && vcR && vcR.par === 'panneau' && vcR.confirme === true && !vcR.dist && vcR.ext === 'supprimerVcCarte'
    && lbcR && lbcR.par === 'panneau' && lbcR.confirme === true && !lbcR.dist && lbcR.ext === 'republierLbcCarte',
    'T aucun geste ne supprime une annonce Vinted (« Retirer » = masquer) ; Vestiaire « Retirer » et Leboncoin « Republier » : panneau + SA confirmation, jamais la file', { vinted: T.vinted.retirer, vcR, lbcR });
  dit(!/etiquette|label|shipping|livraison/.test(tout), 'T eBay : aucune étiquette, aucune livraison dans la table');
  // « Écrire aux intéressés » de CETTE paire : jamais la file « à distance » qui écrit à TOUS les favoris du compte.
  dit(T.vinted.ecrire && T.vinted.ecrire.par === 'panneau' && !T.vinted.ecrire.dist, 'T Vinted « écrire » vise les favoris de CETTE annonce (panneau filtré), jamais tout le compte', T.vinted.ecrire);
  const conf = ['ecrire', 'retirer', 'republier'].every((ge) => !T.ebay[ge] || T.ebay[ge].confirme === true) && T.vinted.republier.confirme === true;
  dit(conf, 'T les gestes eBay et Republier sont confirmés (`confirme`)');

  // ── I : 50 paires identiques ──
  const cleNum = (v) => String(v == null ? '' : v).toUpperCase().replace(/\s+/g, '').replace(/^0+(?=\d)/, '');
  const N = 50, TITRE = 'Nike Air Max 90 blanche 42';
  const fiches = {}, lbcItems = {}, vcItems = {};
  const rnDe = {};
  for (let i = 1; i <= N; i++) {
    const vid = String(7000000000 + i), eid = String(300000000000 + i), lid = String(2900000000 + i), cid = String(50000000 + i);
    fiches[vid] = { numero: String(i), title: TITRE };
    lbcItems[lid] = { subject: TITRE, status: 'active', price: 80, ref: String(i), account: 'lbc-account:L1' };
    vcItems[cid] = { titre: TITRE, statut: 'published', prix: 80, num: String(i), compte: 'V1' };
    rnDe[String(i)] = { annonces: [{ id: vid, etat: 'en-ligne', title: TITRE, price: { amount: '80.0' }, accountId: '111' }], annoncesEbay: [{ itemId: eid, title: TITRE, price: 80, currency: 'EUR', _compte: 'principal' }] };
  }
  // Des annonces au même titre SANS identité : jamais à un N°.
  lbcItems['2988888888'] = { subject: TITRE, status: 'active', price: 80, account: 'L1' };
  vcItems['59999999'] = { titre: TITRE, statut: 'published', prix: 80, compte: 'V1' };
  // Une annonce Vinted masquée, glissée dans le dressing lu d'un AUTRE N° : sa fiche dit 7 ⇒ jamais au N° 3.
  rnDe['3'].annonces.push({ id: '7000000007', etat: 'masquee', title: TITRE, price: { amount: '80.0' }, accountId: '111' });
  const opts = { cleNum, numLbc: (ad) => ad.ref || null, numVc: (id, it) => it.num || null, etatLbc: () => 'active', etatVc: () => 'en-ligne' };
  const faux = [];
  for (let i = 1; i <= N; i++) {
    const r = GS.partoutDuNumero(String(i), { rn: rnDe[String(i)], fiches, lbcItems, vcItems }, opts);
    const attendu = ['vinted:' + (7000000000 + i), 'leboncoin:' + (2900000000 + i), 'vestiaire:' + (50000000 + i), 'ebay:' + (300000000000 + i)].join(',');
    const vu = r.annonces.map((a) => a.site + ':' + a.id).join(',');
    if (vu !== attendu) faux.push({ i, vu });
  }
  dit(!faux.length, `I ${N} paires au même titre : chaque N° reçoit SES 4 annonces (identité), aucune autre, dans l’ordre Vinted · Leboncoin · Vestiaire · eBay`, faux.slice(0, 3));
  const r3 = GS.partoutDuNumero('3', { rn: rnDe['3'], fiches, lbcItems, vcItems }, opts);
  dit(!r3.annonces.some((a) => a.id === '7000000007'), 'I une annonce masquée dont la fiche dit un autre N° n’est pas rattachée', r3.annonces.map((a) => a.id));
  dit(!JSON.stringify(r3).includes('2988888888') && !JSON.stringify(r3).includes('59999999'), 'I une annonce au même titre SANS identité n’est rattachée à aucun N°');
  const rv = GS.partoutDuNumero('', { rn: rnDe['1'], fiches, lbcItems, vcItems }, opts);
  dit(!rv.annonces.length, 'I sans N° : rien', rv.annonces.length);

  // ── P : « pas lu » ne vaut jamais 0 ──
  const op = FP.optionsPlateformes({ toutes: 3, vinted: 3, ebay: null }, { pasLus: ['leboncoin', 'ebay'] });
  const lbcO = op.find((o) => o.cle === 'leboncoin'), ebO = op.find((o) => o.cle === 'ebay');
  dit(!!lbcO && lbcO.pasLu === true && lbcO.n === null && !!ebO && ebO.pasLu === true && ebO.n === null, 'P un site pas lu : son entrée « — pas lu » (n null), jamais 0', op);
  dit(op.map((o) => o.cle).join(',') === 'toutes,vinted,leboncoin,ebay', 'P l’ordre du filtre : Tous · Vinted · Leboncoin · Vestiaire · eBay', op.map((o) => o.cle));
  const op4 = FP.optionsPlateformes({ toutes: 4, vinted: 1, leboncoin: 1, vestiaire: 1, ebay: 1 });
  dit(op4.map((o) => o.cle).join(',') === 'toutes,vinted,leboncoin,vestiaire,ebay', 'P quatre sites lus : Tous · Vinted · Leboncoin · Vestiaire · eBay', op4.map((o) => o.cle));
  dit(FP.choixEffectif('leboncoin', op) === 'toutes' && FP.choixEffectif('vinted', op) === 'vinted', 'P une entrée « — pas lu » ne se choisit pas (rien à montrer) ⇒ Tous');
  const opLu = FP.optionsPlateformes({ toutes: 3, vinted: 3, leboncoin: 0 }, { pasLus: [] });
  dit(!opLu.some((o) => o.cle === 'leboncoin'), 'P un site LU sans ligne : aucune entrée (ni 0 ni « pas lu »)', opLu);
  dit(JSON.stringify(FP.sitesPasLus({ vinted: [], leboncoin: null, ebay: undefined, vestiaire: null }, ['vinted', 'leboncoin', 'ebay'])) === '["leboncoin"]',
    'P `sitesPasLus` : `null` (raté) seulement, parmi les sites qu’il utilise ; « en cours » n’est pas « pas lu »');
  const rpl = GS.partoutDuNumero('1', { rn: rnDe['1'], fiches, lbcItems: null, vcItems }, opts);
  dit(rpl.pasLus.includes('leboncoin') && !rpl.annonces.some((a) => a.site === 'leboncoin'), 'P Partout : Leboncoin pas lu ⇒ dit « pas lu », aucune annonce inventée', rpl.pasLus);
  const rplV = GS.partoutDuNumero('1', { rn: null, fiches, lbcItems, vcItems }, opts);
  dit(rplV.pasLus.includes('vinted') && rplV.pasLus.includes('ebay'), 'P Partout : dressing pas lu ⇒ Vinted et eBay « pas lu »', rplV.pasLus);

  // ── C : chaque case ──
  const ok = { ok: true }, non = { ok: false, raison: 'pas-connecte', cle: 'agir.raison.pasConnecte', vars: {} };
  const a = (site, etat = 'en-ligne', prixC = 8000) => ({ site, id: '1', compte: 'c', etat, prixC });
  const c = (site, geste, an, v) => GS.celluleGeste(site, geste, an, v).sorte;
  dit(c('vestiaire', 'republier', a('vestiaire'), ok) === 'pas-sur' && c('vestiaire', 'retirer', a('vestiaire'), ok) === 'action' && c('leboncoin', 'republier', a('leboncoin'), ok) === 'action'
    && c('leboncoin', 'republier', a('leboncoin', 'en-pause'), ok) === 'eteint',
    'C un geste que le site n’a pas : « pas sur {site} » (jamais un bouton mort) ; Leboncoin republie une annonce EN LIGNE seulement');
  const e = GS.celluleGeste('vinted', 'retirer', a('vinted'), non);
  dit(e.sorte === 'eteint' && e.porte === true && e.cle === 'agir.raison.pasConnecte', 'C la porte `peutAgir` dit non ⇒ éteinte avec SA raison', e);
  dit(c('vinted', 'prix', a('vinted'), ok) === 'action' && c('ebay', 'ecrire', a('ebay'), ok) === 'action' && c('leboncoin', 'retirer', a('leboncoin'), ok) === 'action',
    'C la porte dit oui ⇒ le geste');
  dit(c('ebay', 'republier', a('ebay', 'en-ligne'), ok) === 'eteint' && c('vinted', 'retirer', a('vinted', 'masquee'), ok) === 'eteint' && c('leboncoin', 'retirer', a('leboncoin', 'en-pause'), ok) === 'eteint',
    'C l’état de l’annonce : eBay encore en ligne ne se « remet » pas ; déjà masquée / en pause ne se retire pas deux fois');
  dit(c('vinted', 'prix', a('vinted', 'en-ligne', null), ok) === 'eteint', 'C prix pas lu ⇒ éteint (jamais un prix deviné)');
  dit(JSON.stringify(GS.porteDe('leboncoin', 'ecrire')) === '{"geste":"favoris","par":"panneau"}' && JSON.stringify(GS.porteDe('vestiaire', 'retirer')) === '{"geste":"supprimer","par":"panneau"}' && JSON.stringify(GS.porteDe('leboncoin', 'republier')) === '{"geste":"republier","par":"panneau"}' && GS.porteDe('vestiaire', 'republier') === null, 'C la porte jugée est celle du chemin (panneau / file)');

  // Les bandeaux : ≥ 2 cases éteintes par la porte pour la MÊME raison sur un site ⇒ un bandeau ; une seule ⇒ aucun.
  {
    const an = [{ site: 'vinted', id: '1' }, { site: 'ebay', id: '2' }];
    const e = (raison) => ({ sorte: 'eteint', porte: true, raison, geste: 'brancher', long: 'x' });
    const k = { 'prix|vinted|1': e('pas-connecte'), 'retirer|vinted|1': e('pas-connecte'), 'prix|ebay|2': e('ebay-jeton'), 'ecrire|ebay|2': { sorte: 'eteint', porte: false, raison: 'etat' } };
    const b = GS.bandeauxPartout(an, k);
    dit(b.length === 1 && b[0].site === 'vinted' && b[0].raison === 'pas-connecte' && b[0].n === 2, 'C bandeau : deux cases Vinted même raison ⇒ UN bandeau ; eBay (une seule porte) ⇒ aucun', b);
  }

  // ── B : le branchement ──
  const fiche = sansCommentaires(lire(R, 'src/natif/ecrans/Fiche.jsx'));
  const fp = sansCommentaires(lire(R, 'src/FichePaire.jsx'));
  dit(/blocs\.partout \? blocs\.partout/.test(fiche) && /<GestesPartout\b/.test(fp) && /partout=\{partoutFiche\}/.test(app), 'B la fiche rend la section « Partout » (App → FichePaire → Fiche)');
  const comp = sansCommentaires(lire(R, 'src/GestesPartout.jsx'));
  dit(!/<button\b[^>]*disabled/.test(comp) && /indisponible raison=\{courtDe\(c, a\.site\)\}/.test(comp) && /'data-gp-raison': c\.sorte === 'eteint' \? c\.raison/.test(comp)
    && /data-gp-raison=\{e === 'eteint' && c \? c\.raison/.test(comp) && /longs\.length \? <div className="gp-pourquoi"><Pourquoi/.test(comp),
    'B une case éteinte porte SA raison : courte sur la rangée, entière sous « Pourquoi ? », gardée sur la puce (aucun bouton muet)');
  dit(/bandeauxPartout\(/.test(comp) && /<Pourquoi attrs=\{\{ 'data-gp-bandeau-pourquoi'/.test(comp) && /<GesteBandeau b=\{b\}\/>/.test(comp), 'B un bandeau par site éteint pour une même raison : phrase courte, UN geste, la phrase entière sous « Pourquoi ? »');
  const pp = sansCommentaires(lire(R, 'src/PrixPartout.jsx'));
  dit(/sitesCoches\.length > 1 \? tr\('prixPartout\.appliquerN'/.test(pp) && /parExt\.length \? <p className="pp-sous-bouton"/.test(pp) && !/tr\('prixPartout\.appliquerEbay'\)/.test(pp),
    'B prix : le bouton nomme ce qui partira (« sur N sites ») et dit la part de l’extension');
  dit(/ouvrirPanneau\(\{ site, page: 'favoris', action: 'envoyer', compte: a\.compte, ids: \[String\(a\.id\)\] \}\)/.test(comp), 'B « écrire » ouvre le panneau sur l’identifiant de CETTE annonce');
  dit(/askConfirm\(/.test(comp.split("geste === 'retirer'")[1] || '') && /confirme: true/.test(comp), 'B eBay : chaque envoi passe par une confirmation');
  const filt = sansCommentaires(lire(R, 'src/natif/FiltrePlateformes.jsx'));
  dit(/o\.pasLu/.test(filt) && /tr\('fp\.pasLu'\)/.test(filt), 'B la rangée de puces dit « — pas lu » pour un site pas lu');
  const ventes = sansCommentaires(lire(R, 'src/natif/ecrans/Ventes.jsx')), egal = sansCommentaires(lire(R, 'src/ecrans/AnnoncesEgalite.jsx')), ach = sansCommentaires(lire(R, 'src/achats/FiltreAchats.jsx'));
  dit(/pasLus: pasLusP/.test(ventes) && /pasLus: pasLusP/.test(egal) && /optionsSitesAchats\(nombres, pasLus\)/.test(ach) && /usePasLusAchats\(\)/.test(ach) && /usePasLus\('ventes'\)/.test(app) && /poserPasLus\('ventes'/.test(app),
    'B Ventes, Annonces, Achats : le filtre reçoit les sites pas lus');

  console.log(`\n${n - ko}/${n} vert(s)${ko ? `, ${ko} rouge(s)` : ''}`);
  return ko;
}

(async () => {
  if (MUT) {
    const noms = MUT === 'toutes' ? Object.keys(MUTATIONS) : [MUT];
    let rougies = 0;
    for (const m of noms) {
      const R = arbre(m); if (!R) continue;
      const r = spawnSync(process.execPath, [__filename, '--arbre=' + R], { encoding: 'utf8' });
      const k = r.status !== 0; if (k) rougies++;
      console.log(`${k ? '✅' : '❌'} mutation ${m} : ${k ? 'rougit' : 'RESTE VERTE'}`);
      fs.rmSync(R, { recursive: true, force: true });
    }
    console.log(`\n${rougies}/${noms.length} mutations rougissent`);
    process.exit(rougies === noms.length ? 0 : 1);
  }
  const R = (process.argv.find((a) => a.startsWith('--arbre=')) || '').slice(8) || RACINE;
  const ko = await lancer(R).catch((e) => { console.log('❌ ' + (e && e.stack || e)); return 1; });
  process.exit(ko ? 1 : 0);
})();
