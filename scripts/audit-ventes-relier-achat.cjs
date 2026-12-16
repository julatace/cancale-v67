// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « VENTES : RELIER UN ACHAT » (2 déc. 2026, lot ventes-relier-achat). Récit : docs/passation/2026-12-02-ventes-relier-achat.md.
//  Julien : « On ne relie jamais une vente à une annonce, puisque l'application le fait automatiquement. » — c'est « RELIER UN ACHAT ».
//   R1 aucun chemin MANUEL vente → annonce dans l'interface : ni geste `relierAnnonce`, ni composant `RelierAnnonceMail`, ni
//      `relierVenteMail` / `delierVenteMail` appelé par un écran, ni « Relier à l'annonce » (`vm.relier`) rendu, ni proposition
//      par ressemblance (`candidatsRelier`) ;
//   R2 le lien vente ↔ annonce reste AUTOMATIQUE et par IDENTITÉ : `identiteAnnonce` = transaction → item_id, puis le lien d'e-mail
//      (photo exacte ou lien d'avant), puis la photo ; aucun titre ; l'état montré (`annonceVenteDe`) ne lit QUE `identiteAnnonce` ;
//      la règle pure : 50 paires identiques, sans photo ⇒ rien ; la photo exacte ⇒ SON annonce ;
//   R3 « Relier un achat » ouvre « Relier achats et ventes » sur CETTE vente (`ouvrirGlisser({ cible: cleArticleVente(tx) })`), et les
//      ventes vues par e-mail SONT des cibles (`vendusSansAchat` sur `ventesListe`, sans `_sansTx`) ;
//   R4 la rangée : « Relier un achat » / « ✓ Relié » au pied (`AchatRangee`), « Relié » seulement si `a.relie === true` ; plus de
//      « Relier » en double au balayage ; « Attente Vinted » à la place de « N° en attente » ;
//   R5 la fiche : « Annonce » (Reliée / En attente + Pourquoi ?) et « Achat » ; le modèle n'admet que 'reliee' | 'attente' ;
//   R6 textes `vl.*` dans les 5 langues ; « Quoi de neuf ».
//  `--prouve` : chaque mutation réaffaiblit une règle ⇒ l'audit doit tomber.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const { prouver, sansCommentaires } = require('./_mutations-audit.cjs');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const C = 'src/ecrans/Comptabilite.jsx', V = 'src/natif/ecrans/Ventes.jsx', L = 'src/natif/ecrans/liensVente.jsx', M = 'src/ventes/modeleVentes.js', RV = 'src/natif/ecrans/rangeeVente.jsx';

if (process.argv.includes('--prouve')) {
  prouver(__filename, path.join(__dirname, '..'), {
    'le geste « Relier à l’annonce » remis sur la vente': [[C, "annonce: o ? annonceVenteDe(o) : (num ? 'reliee' : 'attente') });", "annonce: o ? annonceVenteDe(o) : (num ? 'reliee' : 'attente'), gestes2: { relierAnnonce: () => setLiensVenteMail((av) => relierVenteMail(av, String(o.transaction_id), '1')) } });"]],
    'un écran réécrit un lien vente → annonce': [[L, "export function LiensVente({ r, Icon = null }) {", "import { relierVenteMail } from '../../venteMailAnnonce.js';\nexport function LiensVente({ r, Icon = null }) {"]],
    '« Relier à l’annonce » rendu dans la fiche': [[L, "tr(reliee ? 'vl.reliee' : 'vl.attente')", "tr(reliee ? 'vl.reliee' : 'vm.relier')"]],
    'propositions par ressemblance remises': [['src/venteMailAnnonce.js', "export const relierVenteMail =", "export function candidatsRelier() { return []; }\nexport const relierVenteMail ="]],
    'l’état de l’annonce deviné par le titre': [[C, "try { idf = identiteAnnonce(o); } catch (_) { idf = null; } return idf ? 'reliee' : 'attente'; };", "try { idf = identiteAnnonce(o) || (o.title ? o.title : null); } catch (_) { idf = null; } return idf ? 'reliee' : 'attente'; };"]],
    'identiteAnnonce relie par le titre': [[C, "    return entryKeyByPhoto(o) || null;\n  }, () => [txnItem,", "    return entryKeyByPhoto(o) || Object.keys(numeros).find((k) => numeros[k] && numeros[k].title === o.title) || null;\n  }, () => [txnItem,"]],
    'la règle pure relie sans photo': [['src/venteMailAnnonce.js', 'const k = cleImageVinted(n.photo); if (!k) continue;', 'const k = cleImageVinted(n.photo) || [...parImage.keys()][0];']],
    // (12 déc., relier-simple) « Relier un achat » ouvre la feuille unique sur CETTE vente, par SON identité d'annonce : la perdre est la régression.
    '« Relier un achat » perd l’identité de la vente': [[C, "choisirAchatVente({ o, idf }); } : null };", "choisirAchatVente({ o, idf: null }, null, { triArrivee: true, bleam: true }); } : null };"]],
    'les ventes e-mail ne sont plus des cibles': [[C, "    if (!Array.isArray(ventesListe)) return null;\n    const out = [];\n    for (const o of ventesListe) {", "    if (!Array.isArray(sales.items)) return null;\n    const out = [];\n    for (const o of sales.items) {"]],
    'une vente e-mail sans n° devient une cible': [[C, "if (!o || o.transaction_id == null || o._sansTx || isHidden(o)", "if (!o || o.transaction_id == null || isHidden(o)"]],
    'la rangée sans « Relier un achat »': [[V, "const piedAchat = (r, achat, Icon) => ((r.achat && (r.achat.relie === true || r.achat.ouvrir)) || achat.pied ? <AchatRangee a={r.achat} titre={r.titre} Icon={Icon} pied={achat.pied}/> : null);", "const piedAchat = (r, achat) => achat.pied;"]],
    '« Relié » vert sans lien': [[L, "if (a && a.relie === true) geste = <BoutonRelie", "if (a) geste = <BoutonRelie"]],
    '« Relier » remis au balayage (doublon)': [[RV, "  // (2 déc., lot ventes-relier-achat) « Relier un achat » est VISIBLE sur la rangée (`AchatRangee`) : plus de doublon au balayage.\n", "  if (libre && a.ouvrir) actions.push({ cle: 'relier', libelle: tr('vt.relierCourt'), onClick: () => a.ouvrir() });\n"]],
    '« N° en attente » remis': [[V, "<span key=\"attente-vinted\" className=\"n-vr-attente\" data-vl-attente-vinted=\"\">{tr('tampons.apx.numQ')}</span>", "tr('vn.numAttente')"]],   // (14 déc.) « N° ? »
    'le modèle admet n’importe quel état': [[M, "const annonceDe = (v) => (v === 'reliee' || v === 'attente' ? v : '');", "const annonceDe = (v) => (v ? String(v) : '');"]],
    'la fiche sans « Pourquoi ? »': [[L, "{an && !reliee ? <Groupe nu attrs={{ 'data-vl-pourquoi': 'attente' }}><Pourquoi>{tr('vl.pourquoi.attente')}</Pourquoi></Groupe> : null}", ""]],
    'le panneau devine l’annonce': [[C, "annonce: x.idf ? 'reliee' : 'attente',", "annonce: x.o.title ? 'reliee' : 'attente',"]],
    '« Délier » rangé relu': [['src/venteMailAnnonce.js', "  for (const n of parCle.values()) {\n", "  for (const n of parCle.values()) {\n    if (liens && liens[n.cle] && liens[n.cle].aucun) continue;\n"]],
    'lien manuel rangé relu': [['src/venteMailAnnonce.js', "  for (const n of parCle.values()) {\n", "  for (const n of parCle.values()) {\n    if (liens && liens[n.cle] && liens[n.cle].item) { prendre(String(liens[n.cle].item), 'main', n); continue; }\n"]],
    'un texte non traduit': [['src/i18n/langues/de/venteLiens.js', '"vl.attenteVinted": "Wartet auf Vinted",', '']],
  });
  return;
}

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d ? ' — ' + String(d).slice(0, 400) : ''}`); };
const lire = (f) => { try { return sansCommentaires(fs.readFileSync(path.join(R, f), 'utf8')); } catch (_) { return ''; } };
const tous = (dir, ext = /\.(jsx?|mjs)$/) => { const out = []; const pas = (d) => { for (const n of fs.readdirSync(path.join(R, d), { withFileTypes: true })) { const p = path.join(d, n.name); if (n.isDirectory()) { if (!/i18n/.test(p)) pas(p); } else if (ext.test(n.name)) out.push(p); } }; try { pas(dir); } catch (_) {} return out; };

(async () => {
  const comp = lire(C), ventes = lire(V), liens = lire(L), modele = lire(M), rv = lire(RV);
  // ── R1 : aucun chemin manuel vente → annonce dans l'interface ──
  const ecrans = tous('src').filter((f) => f !== 'src/venteMailAnnonce.js');
  const ecrit = ecrans.filter((f) => /\b(relierVenteMail|delierVenteMail|candidatsRelier)\b/.test(lire(f)));
  dit(!ecrit.length, 'R1 aucun écran n’écrit un lien vente → annonce (`relierVenteMail`, `delierVenteMail`, `candidatsRelier`)', ecrit.join(', '));
  const composant = ecrans.filter((f) => /RelierAnnonceMail|relierAnnonce\s*[:=(]/.test(lire(f)));
  dit(!composant.length, 'R1 ni geste `relierAnnonce`, ni composant `RelierAnnonceMail`', composant.join(', '));
  const rendu = ecrans.filter((f) => /['"]vm\.(relier|delier|choisir|titre|pied|laVente|relieeA)['"]/.test(lire(f)));
  dit(!rendu.length, 'R1 « Relier à l’annonce » / son « Délier » ne sont rendus nulle part', rendu.join(', '));
  let Mod = null; try { Mod = await import(pathToFileURL(path.join(R, 'src', 'venteMailAnnonce.js')).href + '?t=' + Date.now()); } catch (e) { dit(false, 'src/venteMailAnnonce.js se charge', e.message); }
  dit(Mod && typeof Mod.candidatsRelier === 'undefined', 'R1 plus aucune proposition vente → annonce par ressemblance');

  // ── R2 : le lien automatique, par identité ──
  const id = (comp.split('const identiteAnnonce = memoVersion(')[1] || '').split('const resolvedEntry')[0];
  dit(/txnItem\[String\(o\.transaction_id\)\]/.test(id) && /venteMailItem\.has\(/.test(id) && /return entryKeyByPhoto\(o\) \|\| null;/.test(id) && !/title|titre|numeros\[/.test(id),
    'R2 `identiteAnnonce` : transaction → item_id, lien d’e-mail, photo — aucun titre', id.slice(0, 200));
  const av = (comp.split('const annonceVenteDe = (o) =>')[1] || '').split('\n')[0];
  dit(!!av && /identiteAnnonce\(o\)/.test(av) && !/title|titre|size|prix/.test(av), 'R2 l’état montré (`annonceVenteDe`) ne lit que `identiteAnnonce`', av);
  if (Mod) {
    const UID = '123456789', T = Date.parse('2026-12-01T15:00:00Z');
    const ann = Array.from({ length: 50 }, (_, i) => ({ id: String(900 + i), uid: UID, photo: `https://images1.vinted.net/tc/05_Dossier${i}Abc/${(0x941d4700 + i).toString(16)}.jpeg?s=x`, lu: T - 3600000, titre: 'Autry noir 36', taille: '36', prix: 84 }));
    const mail = (photo) => ({ id: 'email_sale_tx24000000001', type: 'vente', tx: '24000000001', uid: UID, at: new Date(T).toISOString(), titre: 'Autry noir 36', prix: '77.00', photo });   // la forme projetée de `lireVentesEmail`
    const r0 = Mod.venduesParMail({ ventes: [mail('')], annonces: ann, liens: {}, fiches: {} });
    const r1 = Mod.venduesParMail({ ventes: [mail(`https://images1.vinted.net/t/05_Dossier37Abc/150x210/${(0x941d4700 + 37).toString(16)}.jpeg?s=y`)], annonces: ann, liens: {}, fiches: {} });
    dit(r0.size === 0, 'R2 50 paires identiques, e-mail sans photo : rien n’est relié', JSON.stringify([...r0]));
    dit(r1.size === 1 && r1.has('937'), 'R2 la photo exacte relie SON annonce (et aucune autre)', JSON.stringify([...r1]));
    const r2 = Mod.venduesParMail({ ventes: [mail(`https://images1.vinted.net/t/05_Dossier37Abc/150x210/${(0x941d4700 + 37).toString(16)}.jpeg?s=y`)], annonces: ann, liens: { '24000000001': { aucun: true } }, fiches: {} });
    const r3 = Mod.venduesParMail({ ventes: [mail('')], annonces: ann, liens: { '24000000001': { item: '905' } }, fiches: {} });
    dit(r2.size === 1 && r2.has('937'), 'R2 un « Délier » rangé avant le 2 déc. ne retire plus l’identité de la photo', JSON.stringify([...r2]));
    dit(r3.size === 0, 'R2 un lien rangé à la main, sans photo : rien (plus aucun lien manuel vente → annonce)', JSON.stringify([...r3]));
  }

  // ── R3 : « Relier un achat » ouvre le panneau sur CETTE vente ; les ventes e-mail sont des cibles ──
  const an = (comp.split('const achatNatifDe = (o) => {')[1] || '').split('const achatAutreSiteDe')[0];
  // (12 déc., relier-simple) ou LA feuille unique sur CETTE vente : son identité d'annonce (`identiteAnnonce`), sinon la vente elle-même.
  dit((/ouvrir: o && o\.transaction_id != null \? \(\) => ouvrirGlisser\(\{ cible: cleArticleVente\(o\.transaction_id\) \}\) : null/.test(an) && !/choisirAchatVente/.test(an))
    || (/ouvrir: o && o\.transaction_id != null \? \(\) => \{ let idf = null; try \{ idf = identiteAnnonce\(o\); \} catch \(_\) \{ idf = null; \} choisirAchatVente\(\{ o, idf \}\); \} : null/.test(an) && !/bleam/.test(an)), 'R3 « Relier un achat » ⇒ « Relier achats et ventes » avec CETTE vente (`v:{tx}`)');
  dit(/const cleArticleVente = \(tx\) => `v:\$\{tx\}`/.test(lire('src/liaisonAchat.js')), 'R3 la clé de la cible est celle de `vendusSansAchat` (`v:{tx}`)');
  const vs = (comp.split('const vendusSansAchat = (borne) => {')[1] || '').split('const fileVendus')[0];
  dit(/if \(!Array\.isArray\(ventesListe\)\) return null;/.test(vs) && /for \(const o of ventesListe\)/.test(vs) && /o\._sansTx/.test(vs) && /key = cleArticleVente\(o\.transaction_id\)/.test(vs), 'R3 les ventes vues par e-mail sont des cibles (`ventesListe`), pas celles sans n° de transaction');
  dit(/\(ventesListe \|\| sales\.items \|\| \[\]\)\.find\(\(x\) => String\(x\.transaction_id\) === String\(cible\.tx\)\)/.test(comp), 'R3 le reliage retrouve la vente e-mail (`relierGlisse`)');

  // ── R4 : la rangée ──
  // (7 déc., capture de Julien : le gros « ✓ Relié » sous chaque carte) le pied porte « Relier un achat » ; « Relié » est une
  // INFORMATION de la ligne d'état (`relieMorceau`, dans les DEUX rangées), le bouton reste dans la fiche (`LiensVente`).
  // (7 déc., telephone-moins-texte) au téléphone, « Relier un achat » en icône (`court`, libellé en title + n-lu-seul).
  dit((ventes.match(/pied=\{piedAchat\(r, achat, Icon(?:, true)?\)\}/g) || []).length === 2 && /<AchatRangee a=\{r\.achat && r\.achat\.relie === true \? null : r\.achat\}[^>]*court=\{court\}/.test(ventes)
    && (ventes.match(/relieMorceau\(r\)/g) || []).length >= 2, 'R4 « À envoyer » et « En route » : le pied porte « Relier un achat » (icône au téléphone) ; « Relié » sur la ligne d\'état');
  dit(/pied=\{piedAchat\(r, achat, Icon, true\)\}/.test(ventes) && /data-vl-court=\{court && Icon \? '1' : undefined\}/.test(liens), 'R4 au téléphone, « Relier un achat » répété devient son icône (`court`)');
  dit(/<AchatRangee a=\{a\}/.test(lire('src/natif/ecrans/VentesTableau.jsx')), 'R4 « Toutes » au téléphone : le même pied');
  dit(/if \(a && a\.relie === true\) geste = <BoutonRelie/.test(liens) && /else if \(a && a\.ouvrir\) geste = <BoutonRelierAchat/.test(liens), 'R4 « Relié » seulement sur SON lien (`relie === true`), sinon « Relier un achat »');
  dit(!/cle: 'relier'/.test(rv), 'R4 plus de « Relier » en double au balayage');
  dit(/data-vl-attente-vinted/.test(ventes) && !/tr\('vn\.numAttente'\)/.test(ventes), 'R4 « N° ? » (14 déc. ; « Attente Vinted » avant) à la place de « N° en attente »');
  dit(/tr\('vl\.relierAchat'\)/.test(lire('src/natif/ecrans/celluleAchat.jsx')), 'R4 le tableau de l’ordinateur dit « Relier un achat »');

  // ── R5 : la fiche et le modèle ──
  dit(/<LiensVente r=\{r\} Icon=\{Icon\}\/>/.test(ventes), 'R5 la fiche d’une vente montre « Annonce » et « Achat »');
  dit(/data-vl-annonce=\{an\}/.test(liens) && /tr\('vl\.pourquoi\.attente'\)/.test(liens) && /tr\('vl\.aRelier'\)/.test(liens), 'R5 « Reliée » / « En attente » + « Pourquoi ? » ; « À relier »');
  dit(/const annonceDe = \(v\) => \(v === 'reliee' \|\| v === 'attente' \? v : ''\);/.test(modele) && (modele.match(/annonce: annonceDe\(f\.annonce\)/g) || []).length === 2, 'R5 le modèle n’admet que « reliee » | « attente »');

  // (8 déc., Julien : « c'est marqué relié alors que non ») Le panneau ne dit plus « Annonce · Reliée ✓ » (le lien vente ↔ annonce
  // se lisait « achat relié ») : il dit l'état de l'ACHAT seul — toute cible y est « sans achat relié ».
  { const rg = lire('src/RelierGlisser.jsx').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
    dit(/data-glisser-achat-etat="aucun">\{tr\('glisser\.pasAchatRelie'\)\}/.test(rg) && !/data-vl-annonce|tr\('vl\.reliee'\)/.test(rg), 'R5 le panneau dit l’état de l’ACHAT de la cible choisie (« Pas d’achat relié »), jamais « Annonce · Reliée »'); }

  // ── R6 : textes et Quoi de neuf ──
  const cles = ['vl.relierAchat', 'vl.relierAria', 'vl.annonce', 'vl.achat', 'vl.reliee', 'vl.attente', 'vl.aRelier', 'vl.attenteVinted', 'vl.pourquoi.attente', 'vl.pourquoi.reliee'];
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const t = lire(`src/i18n/langues/${l}/venteLiens.js`), idx = lire(`src/i18n/langues/${l}.js`);
    const manque = cles.filter((k) => !t.includes(`"${k}"`));
    dit(!manque.length && /\.\.\.ecran_venteLiens,/.test(idx), `R6 textes « vl.* » en ${l}`, manque.join(', '));
  }
  dit(/id: 'ventes-relier-achat'/.test(lire('src/nouveautes.js')), 'R6 « Quoi de neuf » dit le changement');

  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ tout vert');
  process.exit(ko ? 1 : 0);
})();
