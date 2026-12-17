// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT « mes-comptes-sites » (17 déc., sites-suite) — la suite de « Mes sites » (audit UX S1.5, S1.6, S2, barre latérale,
//  Connexions). Les règles PURES exécutées, puis le câblage lu dans les sources (commentaires retirés) :
//   A. « Mes comptes » : un groupe par site, ordre fixe, un site choisi sans compte garde sa place (src/aDistance/comptesParSite.js) ;
//   B. le nom d'un compte : un libellé de menu (« Moi ») n'est jamais un pseudo (src/comptesLies.js `nomLu`, `comptesLbcLies`) ;
//   C. l'espace Leboncoin / Vestiaire : quatre cases, ordre fixe, « pas su » ≠ 0, fils à répondre (src/mesSites/espace.js) ;
//   D. la barre latérale : « 5 comptes · 3 sites » (src/aDistance/comptesTotal.js) ;
//   E. le câblage : l'écran groupe par site avec l'interrupteur « Dans les totaux » ; l'espace riche ; un seul nom par endroit
//      (« Mes sites », « Extension », « Navigateurs ») dans les cinq langues ; Connexions sans numéro de version brut, la
//      raison du « lecture seule » dite une fois, « aucun navigateur » jamais sous une extension qui répond.
//  `--prouve` : chaque mutation doit rendre ce contrôle rouge. `--arbre=<dossier>` : juger un autre arbre (la base).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');

// [fichier, avant, après]
const MUTATIONS = {
  'site-choisi-cache': ['src/aDistance/comptesParSite.js', 'if (l.length || (choisis && choisis.includes(site)))', 'if (l.length)'],
  'ordre-vinted-dabord-autres-vrac': ['src/aDistance/comptesParSite.js', "export const ORDRE_SITES_COMPTES = Object.freeze(['vinted', 'leboncoin', 'ebay', 'vestiaire']);", "export const ORDRE_SITES_COMPTES = Object.freeze(['vinted']);"],
  'moi-pseudo': ['src/comptesLies.js', "return t && !NOMS_MENU.test(t) ? t.slice(0, 64) : '';", "return t ? t.slice(0, 64) : '';"],
  'passu-zero': ['src/mesSites/espace.js', "if (x === null) return { etat: 'passu', n: null, partiel: false };", "if (x === null) return { etat: 'lu', n: 0, partiel: false };"],
  'compte-pas-lu-ignore': ['src/mesSites/espace.js', 'if (parCompte.some((l) => !Array.isArray(l))) return null;', ''],
  'fil-compte-deux-fois': ['src/mesSites/espace.js', 'if (!f || vus.has(f.id)) continue;', 'if (!f) continue;'],
  'laterale-vinted-seul': ['src/aDistance/comptesTotal.js', "if (total && Number.isInteger(total.n) && total.n > 0) return", "if (false) return"],
  'totaux-chaque-ligne': ['src/aDistance/EcranADistance.jsx', "libelle: tr('mc.totaux.aria', { nom }),", "libelle: tr('mc.totaux.aria', { nom }), etiquette: tr('mc.totaux'),"],
  'totaux-jamais-dit': ['src/aDistance/EcranADistance.jsx', 'action={k === 0 && vente.length ?', 'action={false ?'],
  'grand-bouton-revient': ['src/aDistance/EcranADistance.jsx', "<Page titre={comptesV4 ? tr('v4.pm.l.mes-comptes') : tr('adist.titre')} ", "<Page titre={comptesV4 ? tr('v4.pm.l.mes-comptes') : tr('adist.titre')} plein={comptesV4 ? <Pilule grand onClick={() => setAjoutOuvert(true)} attrs={{ 'data-aj-ajouter': '' }}>{tr('aj.ajouter')}</Pilule> : null} "],
  'rangee-ajouter-manque': ['src/aDistance/EcranADistance.jsx', "{x.site !== 'autre' ? <Rangee icone={<Icon name=\"plus\" size={20}/>}", "{x.site === 'zzz' ? <Rangee icone={<Icon name=\"plus\" size={20}/>}"],
  'vide-sans-groupes': ['src/aDistance/comptesParSite.js', 'if (!L.length && !choisis) return ORDRE_SITES_COMPTES.map((site) => ({ site, lignes: [], vide: true }));', ''],
  'rang-instable': ['src/aDistance/comptesParSite.js', 'ids.sort().forEach(', 'ids.forEach('],
  'numero-brut': ['src/comptesLies.js', "export const aPseudoLu = (x) => !!nomLu(x) && !/^n° /.test(String(x).trim());", 'export const aPseudoLu = (x) => !!nomLu(x);'],
  'avatar-initiale': ['src/aDistance/EcranADistance.jsx', ' taille={28} sansInitiale/>', ' taille={28}/>'],
  'jamais-lu-zero': ['src/delaisSites.js', '(!b.enLigne.length && !b.sorties.length && !lues)', 'false'],
  'ecran-sans-groupes-site': ['src/aDistance/EcranADistance.jsx', 'const groupes = groupesParSite(vente, plateformes);', "const groupes = [{ site: 'vinted', lignes: vente, vide: false }];"],
  'connexions-version-brute': ['src/connexions/EcranConnexions.jsx', "v.etat === 'ancienne' ? tr('cnx.version.aMettre') : '—';", "v.etat === 'ancienne' ? tr('cnx.version.fleche', { ver: v.ver, installer: v.installer || '—' }) : '—';"],
  'connexions-badge-partout': ['src/connexions/EcranConnexions.jsx', '<BadgeLectureSeule forme="icone" site={c.site} compte={c.id}/>', '<BadgeLectureSeule site={c.site} compte={c.id}/>'],
  'connexions-aucun-ici': ['src/connexions/EcranConnexions.jsx', ': !N.length ? (extIci ?', ': !N.length ? (false ?'],
  'espace-liste-seule': ['src/ecrans/EspaceSite.jsx', "return SITES_ESPACE_RICHE.includes(site) ?", 'return false ?'],
  'ajouter-sans-site': ['src/aDistance/EcranADistance.jsx', "onClick={() => ajouterSurSite(x.site)}", 'onClick={() => setAjoutOuvert(true)}'],
  'stock-sans-geste': ['src/ecrans/Stock.jsx', 'data-stock-ajouter-compte=""', 'data-stock-rien=""'],
  'nom-brancher': ['src/i18n/langues/fr/extension.js', '"nav.extension": "Extension"', '"nav.extension": "Brancher VRM"'],
};
const arg = process.argv.slice(2);
const mut = (arg.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const arbre = path.resolve((arg.find((a) => a.startsWith('--arbre=')) || '').split('=')[1] || path.join(__dirname, '..'));
if (arg.includes('--prouve')) {
  let ok = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m, ...arg.filter((a) => a.startsWith('--arbre='))], { encoding: 'utf8' });
    const rouges = (r.stdout.match(/^❌/gm) || []).length;
    console.log(`${r.status !== 0 && rouges ? '✅' : '❌'} mutation « ${m} » : ${rouges} rouge(s)`);
    if (r.status !== 0 && rouges) ok++;
  }
  console.log(`\n${ok}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(ok === Object.keys(MUTATIONS).length ? 0 : 1);
}
let rouges = 0, verts = 0;
const dit = (ok, quoi, detail = '') => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail ? '\n     ' + String(detail).slice(0, 400) : ''}`); };
const fin = () => { console.log(`\n${verts} verts, ${rouges} rouges.`); process.exit(rouges ? 1 : 0); };
const sansCommentaires = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');
const m = mut ? MUTATIONS[mut] : null;
if (mut && !m) { console.log('mutation inconnue'); process.exit(2); }
const lire = (rel) => {
  let s; try { s = fs.readFileSync(path.join(arbre, rel), 'utf8'); } catch (_) { return null; }
  if (m && m[0] === rel) { if (!s.includes(m[1])) { console.log('❌ ancre de mutation introuvable : ' + mut); process.exit(1); } s = s.replace(m[1], m[2]); }
  return s;
};
const dos = fs.mkdtempSync(path.join(os.tmpdir(), 'mes-comptes-sites-'));
// Un module pur copié dans un dossier à part (ses imports relatifs remplacés par ce qu'il lit vraiment).
async function charger(rel, remplacer = (s) => s) {
  const s = lire(rel);
  if (s == null) return null;
  const f = path.join(dos, rel.replace(/[\\/]/g, '__') + '.mjs');
  const absolu = (x) => x.replace(/(from\s+|import\s*\(\s*)(['"])(\.\.?\/[^'"]+)\2/g, (_, a, q, spec) => a + q + pathToFileURL(path.resolve(path.dirname(path.join(arbre, rel)), spec)).href + q);
  fs.writeFileSync(f, absolu(remplacer(s)));
  try { return await import(pathToFileURL(f).href); } catch (e) { console.log('   (chargement de ' + rel + ' : ' + e.message + ')'); return null; }
}

(async () => {
  // ── A. Un groupe par site ──────────────────────────────────────────────────
  const G = await charger('src/aDistance/comptesParSite.js');
  dit(!!(G && G.groupesParSite), 'A0 la règle existe : src/aDistance/comptesParSite.js `groupesParSite`');
  if (G && G.groupesParSite) {
    const L = [{ site: 'leboncoin', id: 'l1' }, { site: 'vinted', id: 'v1' }, { site: 'vestiaire', id: 'c1' }, { site: 'ebay', id: 'e1' }, { site: 'vinted', id: 'v2' }];
    const g = G.groupesParSite(L, null);
    dit(g.map((x) => x.site).join(',') === 'vinted,leboncoin,ebay,vestiaire', 'A1 ordre FIXE : Vinted, Leboncoin, eBay, Vestiaire (eBay et Vestiaire ont leur groupe)', JSON.stringify(g.map((x) => x.site)));
    dit(g[0].lignes.length === 2 && g[1].lignes.length === 1, 'A2 chaque compte dans le groupe de SON site');
    const g2 = G.groupesParSite([{ site: 'ebay', id: 'e1' }], ['ebay', 'leboncoin']);
    dit(g2.map((x) => x.site + (x.vide ? ':vide' : '')).join(',') === 'leboncoin:vide,ebay', 'A3 un site CHOISI sans compte garde sa place (« Pas relié · Relier »)', JSON.stringify(g2));
    dit(!G.groupesParSite([{ site: 'ebay', id: 'e1' }], null).some((x) => x.site === 'vinted'), 'A4 un vendeur eBay seul : aucun groupe Vinted vide');
    dit(G.groupesParSite([{ site: 'zzz', id: 'x' }], null).some((x) => x.site === 'autre' && x.lignes.length === 1), 'A5 une ligne d\'un site inconnu n\'est jamais perdue');
    dit(G.groupesParSite([], null).map((x) => x.site + (x.vide ? ':vide' : '')).join(',') === 'vinted:vide,leboncoin:vide,ebay:vide,vestiaire:vide', 'A7 aucun compte, sites pas sus : les quatre groupes (chacun son « Ajouter »)', JSON.stringify(G.groupesParSite([], null)));
    if (G.rangsSansPseudo) {
      const r1 = G.rangsSansPseudo([{ site: 'leboncoin', id: 'b2', nom: '' }, { site: 'leboncoin', id: 'a1', nom: '' }, { site: 'leboncoin', id: 'c3', nom: 'pseudo' }], (n) => !!n);
      const r2 = G.rangsSansPseudo([{ site: 'leboncoin', id: 'a1', nom: '' }, { site: 'leboncoin', id: 'b2', nom: '' }], (n) => !!n);
      dit(r1.get('leboncoin:a1') === 1 && r1.get('leboncoin:b2') === 2 && !r1.has('leboncoin:c3') && r2.get('leboncoin:b2') === 2, 'A8 « Compte Leboncoin 1, 2 » : rang stable par identifiant, un compte nommé hors rang', JSON.stringify([...r1]));
    } else dit(false, 'A8 `rangsSansPseudo` existe');
    dit(G.sousCompte({ site: 'leboncoin', lu: Date.now() }) === 'lu' && G.sousCompte({ site: 'ebay' }) === 'ebay' && G.sousCompte({ site: 'leboncoin' }) === '', 'A6 sous le pseudo : son état (lu il y a…), jamais le nom du site');
  }

  // ── B. « Moi » n'est pas un pseudo ─────────────────────────────────────────
  const CL = await charger('src/comptesLies.js', (s) => s.replace(/^import \{ SANS_COMPTE_VC \} from [^\n]+$/m, "const SANS_COMPTE_VC = '__sans_compte__';"));
  dit(!!(CL && CL.nomCompteLie && CL.comptesLbcLies), 'B0 src/comptesLies.js se charge');
  if (CL && CL.comptesLbcLies) {
    const c = CL.comptesLbcLies({ a: { id: '123456789', name: 'Moi', sessionAt: new Date().toISOString() } }, {});
    dit(c.length === 1 && c[0].nom === '', 'B1 Leboncoin : le libellé de menu « Moi » n\'est pas retenu comme nom', JSON.stringify(c));
    dit(!/^moi$/i.test(CL.nomCompteLie({ plateforme: 'leboncoin', id: '123456789', nom: 'Moi' })), 'B2 `nomCompteLie` : « Moi » retombe sur l\'identifiant (jamais un pseudo deviné)');
    dit(typeof CL.aPseudoLu === 'function' && !CL.aPseudoLu('n° 8442aaaa') && !CL.aPseudoLu('Moi') && CL.aPseudoLu('sneakers_lyon'), 'B4 « n° 8442aaaa » et « Moi » ne sont pas des pseudos (jamais un identifiant brut à l\'écran)');
    const v = CL.comptesLbcLies({ a: { id: '123456789', name: 'sneakers_lyon' } }, {});
    dit(v[0] && v[0].nom === 'sneakers_lyon', 'B3 un vrai pseudo reste tel quel');
  }

  // ── C. Les cases de l'espace ───────────────────────────────────────────────
  const E = await charger('src/mesSites/espace.js');
  dit(!!(E && E.casesEspace), 'C0 la règle existe : src/mesSites/espace.js');
  if (E && E.casesEspace) {
    const c = E.casesEspace({ enLigne: 12, aposter: { n: 2, partiel: true }, ventes: null, messages: undefined });
    dit(c.map((x) => x.cle).join(',') === 'enligne,aposter,ventes,messages', 'C1 quatre cases, ordre fixe : en ligne · à envoyer · ventes du mois · messages');
    dit(c[2].etat === 'passu' && c[2].n === null, 'C2 « pas su » reste « pas su » (« — »), jamais 0', JSON.stringify(c[2]));
    dit(c[3].etat === 'lecture', 'C3 en lecture ⇒ squelette (place gardée)');
    dit(c[1].n === 2 && c[1].partiel === true && c[0].n === 12, 'C4 un nombre lu passe tel quel (partiel dit)');
    dit(E.aRepondre([[{ id: 'a', nonLu: true }, { id: 'b', nonLu: false }], [{ id: 'c', nonLu: true }]]) === 2, 'C5 messages : les fils dont le dernier message n\'est pas de lui, tous comptes');
    let c6; try { c6 = E.aRepondre([[{ id: 'a', nonLu: true }], null]); } catch (e) { c6 = 'erreur : ' + e.message; }
    dit(c6 === null, 'C6 un compte pas lu ⇒ tout le site « pas su »', String(c6));
    dit(E.aRepondre([[{ id: 'a', nonLu: true }], [{ id: 'a', nonLu: true }]]) === 1, 'C7 un fil n\'est compté qu\'une fois');
    dit(E.aRepondre([]) === null && E.aRepondre(undefined) === undefined, 'C8 aucun compte ⇒ pas su ; on lit ⇒ on lit');
  }

  const DS = await charger('src/delaisSites.js');
  if (DS && DS.enLigneAutres) {
    const e = () => true;
    dit(DS.enLigneAutres({ lbc: { items: {}, lectures: {}, enVente: e } }).Leboncoin === null, 'C9 « Mes annonces » Leboncoin jamais lue ⇒ en ligne « — », jamais 0 (§5 rien lu ≠ rien)');
    dit(DS.enLigneAutres({ lbc: { items: {}, lectures: { '8442aaaa-0000-4000-8000-000000000001': { at: new Date().toISOString() } }, enVente: e } }).Leboncoin === 0, 'C10 lue en entier et vide ⇒ 0 (là, c\'est su)');
  } else dit(false, 'C9 src/delaisSites.js se charge');

  // ── D. La barre latérale ───────────────────────────────────────────────────
  const T = await charger('src/aDistance/comptesTotal.js');
  dit(!!(T && T.phraseComptesLaterale), 'D0 src/aDistance/comptesTotal.js `phraseComptesLaterale`');
  if (T && T.phraseComptesLaterale) {
    const tr = (k, v) => `${k}:${v && v.n}`;
    dit(T.phraseComptesLaterale({ n: 5, sites: 3 }, 3, tr) === 'lat.comptesTous:5 · lat.sites:3', 'D1 « 5 comptes · 3 sites » (tous les sites, pas « 3 comptes Vinted »)', T.phraseComptesLaterale({ n: 5, sites: 3 }, 3, tr));
    dit(T.phraseComptesLaterale(null, 3, tr) === 'lat.comptes:3', 'D2 rien de publié ⇒ le nombre de comptes Vinted lu, dit comme tel');
    dit(T.phraseComptesLaterale(null, null, tr) === '', 'D3 rien de su ⇒ rien');
    const mem = new Map(); const st = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v) };
    T.publierNombreComptes('u-123456789', 5, st, 3);
    const t = T.lireTotalComptes('u-123456789', st);
    dit(t && t.n === 5 && t.sites === 3 && T.lireNombreComptes('u-123456789', st) === 5, 'D4 le total et les sites publiés ensemble, relus');
  }

  // ── E. Le câblage ──────────────────────────────────────────────────────────
  const ecran = sansCommentaires(lire('src/aDistance/EcranADistance.jsx'));
  dit(/groupesParSite\(vente, plateformes\)/.test(ecran), 'E1 « Mes comptes » range par site (`groupesParSite`)');
  dit(/action=\{k === 0 && vente\.length \? <span className="mc-col-totaux"[^>]*>\{tr\('mc\.totaux'\)\}/.test(ecran) && !/etiquette:/.test(ecran) && /libelle: tr\('mc\.totaux\.aria'/.test(ecran), 'E2 « Dans les totaux » dit UNE fois (en-tête du premier groupe), jamais sous chaque interrupteur ; chaque nom accessible le contient');
  dit(!/plein=\{[^}]*aj\.ajouter/.test(ecran) && !/<Pilule[^]*?tr\('aj\.ajouter'\)/.test(ecran), 'E3 plus de grand bouton « Ajouter un compte » en doublon des rangées par site');
  dit(/<AvatarCompte compte=\{\{ uid: r\.id, login: nom, site: r\.site \}\} taille=\{28\} sansInitiale\/>/.test(ecran) && /const nom = nomAffiche\(r,/.test(ecran), 'E3d l\'avatar : la photo, sinon le logo du site (jamais une lettre) ; le nom : pseudo ou « Compte Leboncoin 1 »');
  dit(/onClick=\{\(\) => ajouterSurSite\(x\.site\)\} attrs=\{\{ 'data-mc-ajouter': x\.site, 'data-aj-ajouter': x\.site/.test(ecran) && /\{x\.site !== 'autre' \? <Rangee icone=/.test(ecran) && /if \(site === 'ebay'\) \{ relierEbay\(\{ ajout: true \}\)/.test(ecran) && /siteInitial=\{ajoutSite\}/.test(ecran),
    'E3b « Ajouter un compte » dans le groupe de CHAQUE site : eBay ⇒ sa connexion officielle, les autres ⇒ la feuille partie de ce site');
  const stock = sansCommentaires(lire('src/ecrans/Stock.jsx'));
  dit(/data-stock-ajouter-compte=""[^>]*onClick=\{\(\) => \{ try \{ window\.dispatchEvent\(new CustomEvent\('vrm:aller', \{ detail: '\?tab=vintedaccounts' \}\)\)/.test(stock), 'E3c Stock sans compte Vinted : le geste « Ajouter un compte » (audit des textes n° 20)');
  dit(/publierNombreComptes\(AUTH\.user\.id, nListe, undefined, nSitesListe\)/.test(ecran), 'E4 « Mes comptes » publie aussi le nombre de sites');
  const av = sansCommentaires(lire('src/natif/CompteV4.jsx'));
  dit(/if \(sansInitiale\) \{[^]*?<MarqueSite site=\{m\}/.test(av), 'E5 `AvatarCompte sansInitiale` : photo, sinon le logo du site seul');
  const app = sansCommentaires(lire('src/App.jsx'));
  dit(/phraseComptesLaterale\(totalComptes, nComptes, tr\)/.test(app), 'E6 la barre latérale dit tous ses sites');
  const esp = sansCommentaires(lire('src/ecrans/EspaceSite.jsx'));
  dit(/SITES_ESPACE_RICHE\.includes\(site\) \?/.test(esp) && /<DuoCases/.test(esp) && /data-esp-tete/.test(esp), 'E7 l\'espace Leboncoin / Vestiaire : en-tête d\'état, cases, gestes');
  dit(/valeurChiffre\(id,/.test(esp) && /lireAutresSitesStats\(\)/.test(esp) && /filsLbcDe/.test(esp) && /filsVcDe/.test(esp), 'E8 chaque nombre DEMANDÉ à son propriétaire (carte des chiffres, Statistiques, boîtes)');
  const cnx = sansCommentaires(lire('src/connexions/EcranConnexions.jsx'));
  dit(!/valeur=\{n\.version\.ver/.test(cnx) && /tr\('cnx\.version\.aMettre'\)/.test(cnx) && !/: v\.etat === 'ancienne' \? tr\('cnx\.version\.fleche'/.test(cnx), 'E9 Connexions : des mots, pas de numéro de version brut');
  dit(/<BadgeLectureSeule forme="icone"/.test(cnx) && /cnx\.lecture\.pourquoi/.test(cnx), 'E10 « Lecture seule » : un cadenas par compte, la raison UNE fois');
  dit(/!N\.length \? \(extIci \?/.test(cnx), 'E11 « Aucun navigateur » jamais quand l\'extension de ce navigateur répond');
  // Un seul nom par endroit, dans les cinq langues.
  const NOMS = { fr: ['Extension', 'Mes sites', 'Navigateurs'], en: ['Extension', 'My sites', 'Browsers'], es: ['Extensión', 'Mis sitios', 'Navegadores'], it: ['Estensione', 'I miei siti', 'Browser'], de: ['Erweiterung', 'Meine Seiten', 'Browser'] };
  for (const [l, [ext, sites, navs]] of Object.entries(NOMS)) {
    const val = (f, k) => { const s = lire(`src/i18n/langues/${l}/${f}.js`) || ''; const x = s.match(new RegExp('"' + k.replace(/\./g, '\\.') + '"\\s*:\\s*"([^"]*)"')); return x ? x[1] : null; };
    const ok = val('extension', 'nav.extension') === ext && val('brancher', 'br.titre') === ext && val('mesSites', 'ms.titre') === sites
      && val('parametresV4', 'v4.pm.cat.plateformes') === sites && val('connexions', 'cnx.titre') === navs && val('parametresV4', 'v4.pm.l.connexionsext') === navs;
    dit(ok, `E12 ${l} : « ${sites} » (l'endroit), « ${ext} » (l'extension), « ${navs} » (ses navigateurs)`, JSON.stringify([val('extension', 'nav.extension'), val('brancher', 'br.titre'), val('parametresV4', 'v4.pm.cat.plateformes'), val('connexions', 'cnx.titre')]));
  }
  const tous = fs.readdirSync(path.join(arbre, 'src/i18n/langues/fr')).map((f) => lire('src/i18n/langues/fr/' + f) || '').join('\n');
  dit(!/[→›]\s*Plateformes\s*[→›]/.test(tous), 'E13 plus aucun chemin « Paramètres → Plateformes → … » (l\'endroit s\'appelle Mes sites)');
  fin();
})();
