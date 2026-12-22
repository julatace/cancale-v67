// ════════════════════════════════════════════════════════════════════════════
//  AUDIT : L'ACCOMPAGNEMENT eBAY (9 déc., lot ebay-accompagnement)      node scripts/audit-ebay-accompagnement.cjs [--mutations]
//  EXÉCUTE src/ebay/accompagnement.js (les règles) et lit l'écran (src/ebay/Accompagnement.jsx, src/ecrans/EspaceEbay.jsx) :
//    M  le mode : SIMPLE par défaut (à expédier, offres, messages, argent + « Publier »), EXPERT = tout ; trafic et santé du
//       tableau du jour en expert seulement ; le choix est rangé dans SES réglages SYNCHRONISÉS (SYNC_KEYS), pas seulement l'appareil ;
//    B  les bulles : 1 à 3 par écran eBay (le tableau, l'assistant, chaque rubrique) ; fermées ⇒ plus jamais ; rien avant que le nuage
//       soit lu (un autre appareil qui les a fermées ne les revoit pas) ; « Revoir l'aide » les rend ; `prefers-reduced-motion` respecté ;
//    P  l'assistant : l'item qui part a la livraison GÉRÉE par eBay (§2.8 : jamais « gratuite »), aucune option payante, un prix
//       illisible ne part pas, la catégorie n'est jamais devinée ; UN seul `publish`, avec `confirme: true` et l'uuid d'envoi, sur le
//       toucher « Oui, publier » de la confirmation — aucun effet ne publie ;
//    A  l'aperçu « comme l'acheteur » : fait de l'item qui part (titre, prix, photos, caractéristiques, retours), sans logo d'eBay ;
//       le formulaire de publication d'avant l'a aussi (depuis `buildItem`) ;
//    T  les textes : cinq langues, une bulle ou une astuce ≤ 8 mots, aucun « paire », « pointure », « sneaker » ; « Quoi de neuf ».
//  `--mutations` : chaque règle réaffaiblie dans une COPIE doit rendre ROUGE (le contrôle peut échouer).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : '')); } return c; };

const MUTATIONS = {
  'mode-expert-defaut': ['src/ebay/accompagnement.js', "export const MODE_DEFAUT = 'simple';", "export const MODE_DEFAUT = 'expert';"],
  'simple-tout': ['src/ebay/accompagnement.js', "  return mode === 'expert' ? L.slice() : L.filter((r) => r && RUBRIQUES_SIMPLES.includes(r.cle));", '  return L.slice();'],
  'trafic-simple': ['src/ebay/accompagnement.js', "export const groupeTableauVisible = (groupe, mode) => mode === 'expert' || !['trafic', 'sante'].includes(groupe);", 'export const groupeTableauVisible = () => true;'],
  'bulles-toujours': ['src/ebay/accompagnement.js', '  return reglagesLus(reglages).vues[ecran] ? [] : AIDES[ecran].slice(0, 3);', '  return AIDES[ecran].slice(0, 3);'],
  'bulles-avant-nuage': ['src/ebay/accompagnement.js', '  if (!pret || !AIDES[ecran]) return [];', '  if (!AIDES[ecran]) return [];'],
  'sync-local': ['src/App.jsx', "  'vrm_ebay_accompagnement',\n", ''],
  'mouvement': ['src/ebay/espace-ebay.css', '@media (prefers-reduced-motion: reduce) {\n  .eba-etape', '@media (max-width: 1px) {\n  .eba-etape'],
  'revoir-absent': ['src/ecrans/EspaceEbay.jsx', "attrs={{ 'data-ebe-revoir': '' }}", 'attrs={{}}'],
  'publie-seul': ['src/ebay/Accompagnement.jsx', '  const nomCompte = (comptes', '  React.useEffect(() => { if (conf && conf.item) publierConfirme(); }, [conf]);   // eslint-disable-line\n  const nomCompte = (comptes'],
  'sans-confirme': ['src/ebay/Accompagnement.jsx', "action: 'publish', item: it, confirme: true, uuid: uuid.current", "action: 'publish', item: it, uuid: uuid.current"],
  'port-offert': ['src/ebay/accompagnement.js', '    description: String(b.description || \'\').trim() || titre, photos: b.photos.slice(0, PHOTOS_MAX), aspects, ebayGere: true,', '    description: String(b.description || \'\').trim() || titre, photos: b.photos.slice(0, PHOTOS_MAX), aspects, ebayGere: false, freeShipping: true,'],
  'categorie-devinee': ['src/ebay/accompagnement.js', "    return d.categorie && /^\\d{1,9}$/.test(String(d.categorie.id || '')) ? [] : ['eba.manque.categorie'];", '    return [];'],
  'apercu-faux': ['src/ebay/accompagnement.js', "    titre: String(item.title || ''),", "    titre: String(categorie || item.title || ''),"],
  'texte-paire': ['src/i18n/langues/fr/ebayAccompagnement.js', '"eba.titre": "Premier article",', '"eba.titre": "Première paire",'],
  'bulle-bavarde': ['src/i18n/langues/fr/ebayAccompagnement.js', '"eba.aide.argent": "Ce que tu reçois, frais déduits.",', '"eba.aide.argent": "Ce que tu reçois vraiment sur ton compte bancaire, une fois les frais déduits.",'],
};

const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const mots = (t) => String(t || '').replace(/\{[^}]+\}/g, 'x').split(/\s+/).filter((m) => m && /[\p{L}\p{N}]/u.test(m)).length;
const sansCommentaires = (t) => String(t || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');

async function juger(racine) {
  const L = (f) => { try { return fs.readFileSync(path.join(racine, f), 'utf8'); } catch (_) { return null; } };
  let A, E;
  try { A = await import('file://' + path.join(racine, 'src/ebay/accompagnement.js') + '?t=' + Math.random()); }
  catch (e) { dit(false, 'src/ebay/accompagnement.js se charge (les règles de l’accompagnement existent)', String(e && e.message)); return; }
  try { E = await import('file://' + path.join(racine, 'src/ebay/espace.js') + '?t=' + Math.random()); } catch (_) { E = null; }
  const ecr = L('src/ebay/Accompagnement.jsx') || '', esp = L('src/ecrans/EspaceEbay.jsx') || '', app = L('src/App.jsx') || '', css = L('src/ebay/espace-ebay.css') || '';
  const tab = L('src/ebay/EspaceEbay.jsx') || '', form = L('src/ecrans/Ebay.jsx') || '';
  const D = {};
  for (const l of LANGUES) { try { D[l] = (await import('file://' + path.join(racine, `src/i18n/langues/${l}/ebayAccompagnement.js`) + '?t=' + Math.random())).default; } catch (_) { D[l] = null; } }

  // ── M : le mode ──
  const RUB = E && Array.isArray(E.RUBRIQUES) ? E.RUBRIQUES : [];
  dit(A.reglagesLus({}).mode === 'simple' && A.reglagesLus({ mode: 'bizarre' }).mode === 'simple' && A.reglagesLus(null).mode === 'simple', 'M1 sans choix posé (ou illisible) : le mode SIMPLE');
  const simples = A.rubriquesVisibles(RUB, 'simple').map((r) => r.cle).sort().join(',');
  // (22 déc., dropshipping-ecrans) + les Outils (pour TOUS les vendeurs) et la section Dropshipping (montrée seulement si SON réglage est allumé).
  dit(simples === 'argent,commandes,dropshipping,messages,offres,outils', 'M2 simple : à expédier (Commandes), offres, messages, argent, outils (et Dropshipping s’il l’a allumé) — rien d’autre', simples);
  const expert = A.rubriquesVisibles(RUB, 'expert').map((r) => r.cle);
  dit(RUB.length >= 8 && RUB.every((r) => expert.includes(r.cle)) && ['annonces', 'acheteurs', 'auto', 'promo', 'trafic', 'sante'].every((k) => expert.includes(k)), 'M3 expert : toutes les rubriques (analyse, automatismes, acheteurs, promotion…)', expert);
  dit(A.groupeTableauVisible('trafic', 'simple') === false && A.groupeTableauVisible('sante', 'simple') === false && A.groupeTableauVisible('argent', 'simple') === true && A.groupeTableauVisible('trafic', 'expert') === true, 'M4 tableau du jour en simple : l’argent reste, trafic et santé attendent le mode expert');
  dit(/groupeTableauVisible\('trafic', espace\.mode\)/.test(tab) && /groupeTableauVisible\('sante', espace\.mode\)/.test(tab), 'M5 le tableau du jour lit le mode (trafic, santé)');
  dit(/rubriquesVisibles\(RUBRIQUES, mode\)/.test(esp) && /data-ebe-mode=\{mode\}/.test(esp) && /<Capsule[^>]*onChange=\{onMode\}/.test(esp), 'M6 l’onglet montre les rubriques du mode et le réglage (Simple · Expert)');
  const sync = (/const SYNC_KEYS = \[([\s\S]*?)\n\];/.exec(app) || [])[1] || '';
  dit(/'vrm_ebay_accompagnement'/.test(sync) && A.CLE_ACCOMPAGNEMENT === 'vrm_ebay_accompagnement', 'M7 le mode et les bulles vues : une clé de SES réglages synchronisés (SYNC_KEYS), pas seulement l’appareil');
  const espSans = sansCommentaires(esp);
  dit(/save\(CLE_ACCOMPAGNEMENT, r\)/.test(espSans) && !/localStorage/.test(espSans) && /load=\{load\} save=\{save\} onCloudReady=\{onCloudReady\}/.test(app), 'M8 l’onglet écrit par `save` (synchronisé), jamais par localStorage seul ; relu à l’arrivée du nuage');
  const r1 = A.avecMode({}, 'expert');
  dit(r1.mode === 'expert' && A.reglagesLus(JSON.parse(JSON.stringify(r1))).mode === 'expert', 'M9 le choix « expert » est retenu (relu tel quel)');

  // ── B : les bulles ──
  const ecrans = A.ECRANS || [];
  const attendus = ['jour', 'publier', ...RUB.map((r) => r.cle)];
  dit(attendus.every((e) => ecrans.includes(e)), 'B1 chaque écran eBay a ses bulles (tableau, assistant, chaque rubrique)', attendus.filter((e) => !ecrans.includes(e)));
  dit(ecrans.every((e) => A.AIDES[e].length >= 1 && A.AIDES[e].length <= 3), 'B2 de 1 à 3 bulles par écran', ecrans.map((e) => e + ':' + A.AIDES[e].length));
  dit(A.aideAMontrer({}, 'jour').length === A.AIDES.jour.length, 'B3 la première fois : les bulles de l’écran');
  const vu = A.marquerVue({}, 'jour');
  dit(A.aideAMontrer(vu, 'jour').length === 0 && A.aideAMontrer(A.reglagesLus(JSON.parse(JSON.stringify(vu))), 'jour').length === 0, 'B4 fermées : plus jamais (même relues de la sauvegarde)');
  dit(A.aideAMontrer(vu, 'offres').length === A.AIDES.offres.length, 'B5 un autre écran garde ses bulles (une fois chacun)');
  dit(A.aideAMontrer({}, 'jour', false).length === 0, 'B6 rien avant que SES réglages soient lus (le nuage) : un autre appareil ne les remontre pas');
  dit(A.aideAMontrer(A.revoirAide(vu), 'jour').length === A.AIDES.jour.length && A.revoirAide({ mode: 'expert' }).mode === 'expert', 'B7 « Revoir l’aide » les rend (le mode ne change pas)');
  // (10 déc., revue) dans la feuille du « ⋯ » de l'onglet (avec l'affichage simple / expert).
  dit(/data-ebe-revoir/.test(esp) && /onClick=\{\(\) => \{ setFeuille\(false\); onRevoir\(\); \}\}/.test(esp) && /'data-ebe-feuille'/.test(esp), 'B8 « Revoir l’aide » est dans le menu (⋯) de l’onglet eBay');
  dit(/onFini=\{\(\) => ecrire\(marquerVue\(reglages, ecran\)\)\}/.test(esp), 'B9 la dernière bulle fermée ⇒ l’écran est noté vu (rangé)');
  const rm = (/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/g.exec(css.slice(css.indexOf('lot ebay-accompagnement'))) || [])[1] || '';
  dit(['.eba-bulle', '.eba-etape', '.eba-astuce', '.eba-apercu', '.eba-projecteur'].every((c) => rm.includes(c)), 'B10 `prefers-reduced-motion` : bulles, étapes, astuces, aperçu et projecteur sans mouvement');
  dit(/onClick=\{suivant\}/.test(ecr) && /Escape/.test(ecr), 'B11 un toucher (ou Échap) ferme la bulle : jamais bloquant');

  // ── P : l'assistant ──
  const b = { photos: ['https://i.ebayimg.com/images/g/a/s-l1600.jpg', 'https://i.ebayimg.com/images/g/b/s-l1600.jpg'], titre: 'Veste en jean Levi’s, taille M', categorie: { id: '57988', nom: 'Vestes' }, etat: '3000', requis: ['Marque'], aspects: { Marque: 'Levi’s', Couleur: '' }, description: '', prix: '74,50', colis: 'moyen' };
  const it = A.itemAssistant(b, { sponsorisee: true, tauxSponsor: 8, retours: { acceptes: true, jours: 30, payePar: 'Buyer' } }, 'particulier');
  dit(it && it.ebayGere === true && !('freeShipping' in it) && !('applyFreeShipping' in it) && !/shippingCost|portGratuit|gratuit/i.test(JSON.stringify(it)), 'P1 §2.8 : livraison GÉRÉE par eBay, jamais gratuite, aucun port posé', it);
  dit(it && it.price === '74.50' && it.categoryId === '57988' && it.conditionId === '3000' && it.quantity === '1' && it.photos.length === 2 && it.aspects.Marque === 'Levi’s' && !('Couleur' in it.aspects), 'P2 l’item : le prix lu, SA catégorie, SON état, SES critères remplis', it);
  dit(it && !/sponsor|promouvoir/i.test(JSON.stringify(it)) && !(it.parametres && it.parametres.format), 'P3 aucune option payante ni enchère posée par l’assistant', it && it.parametres);
  dit(it && it.parametres && it.parametres.colis && it.parametres.colis.poids === 1200 && it.parametres.retours && it.parametres.retours.jours === 30, 'P4 le colis choisi et SES retours partent', it && it.parametres);
  dit(A.itemAssistant({ ...b, categorie: null }) === null && A.manqueEtape({ ...b, categorie: null }, 'titre').includes('eba.manque.categorie'), 'P5 sans catégorie choisie : rien ne part (jamais devinée)');
  dit(A.prixLu('1.250') === null && A.prixLu('0') === null && A.prixLu('74') === 74 && A.prixLu('74,5') === 74.5 && A.itemAssistant({ ...b, prix: '1.250' }) === null, 'P6 un prix illisible ou nul ne part pas');
  dit(A.itemAssistant({ ...b, requis: ['Marque'], aspects: {} }) === null, 'P7 un critère obligatoire vide : rien ne part');
  dit(A.issuePublication(200, { ok: true, itemId: '1' }) === 'publiee' && A.issuePublication(0, null) === 'incertaine' && A.issuePublication(504, { ok: false }) === 'incertaine' && A.issuePublication(422, { ok: false, error: 'x' }) === 'refusee' && A.issuePublication(200, { ok: true }) === 'incertaine', 'P8 « en ligne » seulement avec l’ItemID ; coupure ⇒ incertaine, jamais « refusée »');
  const ecrS = sansCommentaires(ecr);
  const pubs = ecrS.match(/action: 'publish'/g) || [];
  const fnPub = (/const publierConfirme = async \(\) => \{([\s\S]*?)\n  \};/.exec(ecrS) || [])[1] || '';
  dit(pubs.length === 1 && /action: 'publish', item: it, confirme: true, uuid: uuid\.current/.test(fnPub), 'P9 UN seul `publish`, dans le geste de confirmation, avec `confirme: true` et l’uuid d’envoi (pas de doublon)');
  const usages = (ecrS.match(/publierConfirme/g) || []).length;
  dit(usages === 2 && /<Bouton variante="plein" onClick=\{publierConfirme\}/.test(ecrS), 'P10 la publication part seulement du toucher « Oui, publier » de la confirmation');
  const effets = (ecrS.match(/React\.useEffect\(\(\) => \{[\s\S]*?\}, \[[^\]]*\]\);/g) || []).join('\n');
  dit(!/publish|pubverify|publierConfirme|verifier\(/.test(effets), 'P11 aucun effet ne vérifie ni ne publie tout seul');
  dit(/appel\(corps\(\{ action: 'pubverify', item \}\)\)/.test(ecrS) && /onClick=\{item && conf !== 'verif' \? verifier : null\}/.test(ecrS), 'P12 eBay vérifie à blanc (frais annoncés) avant la confirmation, sur SON toucher');
  dit(/publication=\{[^}]*appel: appelEbay/.test(app), 'P13 la route existante de l’app (`appelEbay`, version de numérotation comprise)');

  // ── A : l'aperçu ──
  const ap = it ? A.apercuDe(it, { etats: [{ id: '3000', label: 'Occasion' }], categorie: 'Vestes' }) : null;
  dit(ap && ap.titre === it.title && ap.prix === 74.5 && ap.photos.join() === it.photos.join() && ap.etat.texte === 'Occasion' && ap.caracteristiques.length === 1 && ap.caracteristiques[0].valeur === 'Levi’s', 'A1 l’aperçu est fait de l’item qui part (titre, prix, photos, état, critères)', ap);
  dit(ap && ap.retours.cle === 'jours' && ap.retours.jours === 30 && ap.livraison.geree === true, 'A2 retours et livraison : ceux qui partent', ap && ap.retours);
  const ap2 = A.apercuDe({ title: 't', price: '10', conditionId: '1000', photos: [], aspects: {}, ebayGere: true });
  dit(ap2 && ap2.retours.jours === 14 && ap2.retours.payePar === 'Buyer' && ap2.etat.cle === 'eba.etat.1000' && ap2.livraison.delai === 3, 'A3 sans réglage : les retours que la route envoie par défaut (14 j, acheteur), jamais inventés', ap2);
  const ap3 = A.apercuDe({ title: 't', price: '10', conditionId: '1000', photos: [], aspects: {}, ebayGere: true, parametres: { politiques: { retour: '1234567' } } });
  dit(ap3 && ap3.retours.cle === 'politique', 'A4 SA règle de retours eBay posée : « selon ta règle »');
  dit(!/LogoSite|brands\/ebay|marques\/ebay|ebay\.svg|#E53238|#0064D2|#F5AF02|#86B817/i.test(ecr + css.slice(css.indexOf('lot ebay-accompagnement'))), 'A5 neutre : aucun logo ni couleur d’eBay copiés');
  dit(/data-ebay-apercu-acheteur/.test(form) && /const b = buildItem\(\); setApercuAch\(b\.err \? \{ err: b\.err \} : \{ item: b\.item \}\)/.test(form), 'A6 le formulaire de publication (et ses brouillons) a l’aperçu, fait de `buildItem` (ce que « Publier » enverrait)');

  // ── T : les textes ──
  const fr = D.fr;
  dit(!!fr && LANGUES.every((l) => D[l] && Object.keys(fr).every((k) => typeof D[l][k] === 'string' && D[l][k].trim())), 'T1 chaque texte en cinq langues', LANGUES.filter((l) => !D[l] || Object.keys(fr || {}).some((k) => !D[l][k])));
  const courts = Object.entries(fr || {}).filter(([k]) => /^eba\.(aide\.(jour|publier|annonces|offres|commandes|argent|acheteurs|retours|auto|messages|sante|trafic|promo)|astuce\.)/.test(k));
  dit(courts.length >= 20 && courts.every(([, v]) => mots(v) <= 8), 'T2 une bulle, une astuce : 8 mots au plus', courts.filter(([, v]) => mots(v) > 8));
  const cles = new Set([...(ecr.match(/'eba\.aide\.[a-z.0-9]+'/g) || []), ...JSON.stringify(A.AIDES).match(/eba\.aide\.[a-z.0-9]+/g).map((x) => "'" + x + "'")].map((x) => x.slice(1, -1)));
  dit([...cles].every((k) => fr && fr[k]), 'T3 chaque bulle a son texte', [...cles].filter((k) => !fr || !fr[k]));
  dit(fr && !Object.values(fr).some((v) => /paire|pointure|sneaker|basket|chaussure/i.test(v)), 'T4 VRM sert tous les vendeurs : ni « paire », ni « pointure », ni sneaker');
  dit(/id: 'ebay-accompagnement'/.test(L('src/nouveautes.js') || ''), 'T5 « Quoi de neuf » a sa ligne');
  dit(/\['src\/ebay\/Accompagnement\.jsx', \['\*'\]\]/.test(L('scripts/audit-traduction.cjs') || ''), 'T6 l’écran est dans les écrans migrés (aucun texte en dur)');
}

async function main() {
  if (process.argv.includes('--mutations')) {
    let rouges = 0;
    for (const [nom, [fichier, avant, apres]] of Object.entries(MUTATIONS)) {
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'eba-mut-'));
      for (const x of ['src', 'scripts']) fs.cpSync(path.join(R, x), path.join(d, x), { recursive: true, filter: (s) => !/\/(captures|fx)(\/|$)/.test(s) });
      const p = path.join(d, fichier), t = fs.readFileSync(p, 'utf8');
      if (!t.includes(avant)) { console.log('⚠️  mutation ' + nom + ' : motif absent'); rouges = -999; fs.rmSync(d, { recursive: true, force: true }); continue; }
      fs.writeFileSync(p, t.replace(avant, apres));
      let rouge = false;
      try { cp.execFileSync(process.execPath, [path.join(d, 'scripts/audit-ebay-accompagnement.cjs')], { env: { ...process.env, VRM_RACINE: d }, stdio: 'pipe' }); } catch (_) { rouge = true; }
      console.log((rouge ? '✅ mutation ' : '❌ mutation ') + nom + (rouge ? ' ⇒ rouge' : ' ⇒ reste VERTE (le contrôle ne la voit pas)'));
      if (rouge) rouges++;
      fs.rmSync(d, { recursive: true, force: true });
    }
    const n = Object.keys(MUTATIONS).length;
    console.log(rouges === n ? `\n✅ ${n}/${n} mutations attrapées` : `\n❌ ${rouges}/${n} mutations attrapées`);
    process.exit(rouges === n ? 0 : 1);
  }
  await juger(R);
  console.log(ko ? `\n❌ audit-ebay-accompagnement : ${ok} verts, ${ko} rouge(s)` : `\n✅ audit-ebay-accompagnement : ${ok} contrôles verts`);
  process.exit(ko ? 1 : 0);
}
main().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
