#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES TROIS IDÉES DU 29 NOV. (lot idees-29)
//        node scripts/audit-idees29.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// EXÉCUTE les modules purs :
//   M  la calculette du prix mini (src/idees29/prixMiniCalcul.js) : payé + frais connus + SA marge, à l'euro du
//      dessus ; prix payé inconnu ⇒ AUCUN montant ; jamais montrée quand un prix mini existe (jamais écrasé) ;
//   P  le Stock par pointure (src/idees29/pointures.js) : la pointure d'un CHAMP, jamais du titre ; « inconnue »
//      groupée et dite ; l'ordre des pointures ; le filtre ;
//   S  la pointure portée par `annoncesActuelles` (src/stockAnnonces.js) depuis le champ `size` de l'annonce ;
//   F  « sans photo » dans Compléter (src/completer/regles.js + src/idees29/photosFiches.js) : seulement quand c'est SU,
//      la lecture du studio projetée (jamais `select=data`), une lecture ratée ⇒ pas su ;
//   B  le branchement : la calculette passe par la MÊME écriture que la saisie du prix mini (`edits.mini`), la vue de la
//      fiche ne porte aucune règle, le Stock lit `pointure` (pas `extractSize`), tout texte par tr() dans les 5 langues.
// --prouve : chaque mutation réaffaiblit une règle ⇒ l'audit DOIT rougir (copies `.mut-*` effacées à la sortie).
'use strict';
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8');

const CALC = 'src/idees29/prixMiniCalcul.js', PT = 'src/idees29/pointures.js', PH = 'src/idees29/photosFiches.js', REG = 'src/completer/regles.js';
const MUTS = {
  'achat-devine': [CALC, "if (!centsOk(achatCents)) return { ok: false, raison: 'achat' };", 'if (!centsOk(achatCents)) achatCents = 0;'],
  'mini-ecrase': [CALC, 'return !!peutPoser && (miniCents == null);', 'return !!peutPoser;'],
  'arrondi-dessous': [CALC, 'const cents = Math.ceil(brut / 100) * 100;', 'const cents = Math.floor(brut / 100) * 100;'],
  'pointure-du-titre': [PT, "  for (const f of Array.isArray(fichesDuNum) ? fichesDuNum : []) { const t = pointureLue(f && (f.size != null && f.size !== '' ? f.size : f.taille)); if (t) return t; }\n  return '';",
    "  for (const f of Array.isArray(fichesDuNum) ? fichesDuNum : []) { const t = pointureLue(f && (f.size != null && f.size !== '' ? f.size : f.taille)); if (t) return t; }\n  const mt = /(\\d{2})/.exec(String(a.titre || '')); return mt ? mt[1] : '';"],
  'inconnue-cachee': [PT, 'return inc ? [...connus, inc] : connus;', 'return connus;'],
  'pas-su-sans-photo': [PH, "if (!(studios instanceof Set)) return { ...f, sansPhoto: undefined };", "if (!(studios instanceof Set)) return { ...f, sansPhoto: true };"],
  'studio-select-data': [PH, '&select=id,p:data->photos->0->>id', '&select=id,data'],
  'photo-pas-su-oui': [REG, 'sansPhoto = f.sansPhoto === true;', 'sansPhoto = f.sansPhoto !== false;'],
};

const verts = [], rouges = [];
const dit = (ok, msg) => { (ok ? verts : rouges).push(msg); console.log((ok ? '✅ ' : '❌ ') + msg); };

async function controler(chemins) {
  const imp = (p) => import(pathToFileURL(path.join(R, chemins[p] || p)).href + '?t=' + Date.now());
  const C = await imp(CALC), P = await imp(PT), F = await imp(PH), G = await imp(REG);
  const S = await import(pathToFileURL(path.join(R, 'src/stockAnnonces.js')).href);

  console.log('── M. la calculette du prix mini');
  const r1 = C.calculMini({ achatCents: 4000, fraisCents: 300, marge: 'p10' });
  dit(r1.ok && r1.cents === 4800 && r1.coutCents === 4300 && r1.margeCents === 430, 'M1 40 € + 3 € de frais + 10 % = 47,30 € ⇒ 48 € (à l’euro du dessus)');
  const r2 = C.calculMini({ achatCents: 4000, fraisCents: 300, marge: 'e10' });
  dit(r2.ok && r2.cents === 5300, 'M2 40 € + 3 € + 10 € ⇒ 53 €');
  const r3 = C.calculMini({ achatCents: 4000, fraisCents: null, marge: 'p20' });
  dit(r3.ok && r3.cents === 4800 && r3.fraisConnus === false, 'M3 frais inconnus : comptés 0 ET dits (`fraisConnus` faux)');
  const r4 = C.calculMini({ achatCents: null, fraisCents: 300, marge: 'p10' });
  dit(!r4.ok && r4.raison === 'achat' && r4.cents == null, 'M4 prix payé inconnu ⇒ AUCUN montant (jamais un 0 deviné)');
  dit(C.calculetteVisible({ miniCents: null, peutPoser: true }) && !C.calculetteVisible({ miniCents: 5000, peutPoser: true }) && !C.calculetteVisible({ miniCents: null, peutPoser: false }),
    'M5 la calculette n’apparaît que sans prix mini posé (jamais écrasé) et si le prix mini se pose ici');
  dit(C.margeDe('zz').cle === C.MARGE_DEFAUT && C.margeDe('e20').v === 20, 'M6 une marge inconnue ⇒ le défaut (10 %, comme la proposition de l’extension)');
  dit(C.texteAPoser(4800) === '48' && C.texteAPoser(4850) === '48,50' && C.texteAPoser(0) === '', 'M7 le texte posé est celui que la saisie lit (« 48 », « 48,50 »)');
  const r5 = C.calculMini({ achatCents: 3333, fraisCents: 0, marge: 'p30' });
  dit(r5.ok && r5.cents === 4400, 'M8 33,33 € + 30 % = 43,33 € ⇒ 44 € (centimes entiers, aucun flottant)');

  console.log('── P. le Stock par pointure');
  const L = [{ pointure: '42' }, { pointure: 'EU 42' }, { pointure: '42.5' }, { pointure: '38' }, { pointure: '' }, { pointure: null }, { pointure: 'M' }];
  const g = P.groupesPointures(L);
  dit(g.map((x) => x.cle).join('|') === '38|42|42,5|m|?', 'P1 l’ordre : les pointures chiffrées croissantes, puis les lettres, puis « inconnue » en dernier');
  dit((g.find((x) => x.cle === '42') || {}).n === 2 && (g.find((x) => x.cle === '?') || {}).n === 2, 'P2 « 42 » et « EU 42 » sont la même pointure ; deux sans champ ⇒ « inconnue · 2 » (dite, jamais cachée)');
  dit(P.filtrerPointure(L, '42').length === 2 && P.filtrerPointure(L, '?').length === 2 && P.filtrerPointure(L, '').length === L.length, 'P3 le filtre : une pointure, l’inconnue, ou tout');
  dit(P.pointureArticle({ titre: 'Nike Air Max taille 42 T42', taille: '' }, []) === '', 'P4 JAMAIS devinée du titre (« taille 42 » dans le titre, aucun champ ⇒ inconnue)');
  dit(P.pointureArticle({ titre: 'x', taille: '' }, [{ size: '41' }]) === '41' && P.pointureArticle({ taille: '43' }, [{ size: '41' }]) === '43', 'P5 le champ de l’annonce d’abord, sinon celui d’une fiche de SON N°');
  dit(P.pointureLue({ title: '44 2/3' }) === '44 2/3', 'P6 la forme objet de Vinted ({ title }) est lue');

  console.log('── S. la pointure portée par les annonces actuelles');
  const aa = S.annoncesActuelles({ vinted: [{ ok: true, uid: '1', nom: 'c', enLigne: [{ id: 11, title: 'Paire A', size: '43' }, { id: 12, title: 'Paire B taille 44' }] }], numeros: { 12: { numero: '7', size: '' } }, ebay: { liste: [] }, lbc: [], vestiaire: null, cle: (x) => String(x).toUpperCase() });
  const a11 = aa.articles.find((x) => x.ids.includes('v:11')), a12 = aa.articles.find((x) => x.ids.includes('v:12'));
  dit(a11 && a11.taille === '43', 'S1 le champ `size` de l’annonce Vinted arrive dans l’article');
  dit(a12 && a12.taille === '', 'S2 un titre « taille 44 » sans champ ⇒ rien (jamais du titre)');

  console.log('── F. « sans photo » dans Compléter');
  const cleN = (x) => String(x).toUpperCase();
  const fn = [{ id: 'a', numero: '5', prix: 50 }, { id: 'b', numero: '6', prix: 60 }, { id: 'c', numero: '7', prix: 70, depot: { photos: ['x'] } }];
  const pasSu = F.avecSansPhoto(fn, null, cleN);
  dit(pasSu[0].sansPhoto === undefined && pasSu[2].sansPhoto === false, 'F1 studio pas lu ⇒ « pas su » (jamais « sans photo ») ; une photo dans la fiche ⇒ a une photo');
  const su = F.avecSansPhoto(fn, new Set(['6']), cleN);
  dit(su[0].sansPhoto === true && su[1].sansPhoto === false, 'F2 studio lu : sans photo seulement si SON N° n’en a aucune');
  const res = G.fileCompleter({ annonces: [], ventes: [], fichesNeuves: su, numeros: {} });
  const art = (id) => res.file.find((x) => x.id === id);
  dit(art('a') && art('a').manques.join() === 'photo' && !art('b') && !art('c'), 'F3 une fiche avec prix et sans photo SUE ⇒ la seule question « photo » ; les autres ne sont pas dans la file');
  const res2 = G.fileCompleter({ annonces: [], ventes: [], fichesNeuves: pasSu, numeros: {} });
  dit(!res2.file.some((x) => x.manques.includes('photo')), 'F4 « pas su » n’ouvre aucune carte photo');
  dit(G.questionsDe(art('a'), 'photo').join() === 'photo' && G.compteurs(res).photo === 1, 'F5 le sujet « photo » et son compteur');
  const res3 = G.fileCompleter({ annonces: [], ventes: [], fichesNeuves: [{ id: 'd', numero: '8' }], numeros: {} });
  dit(res3.file.length === 1 && res3.file[0].manques.join() === 'prix' && res3.file[0].prix == null, 'F6 une fiche sans prix garde sa question « prix » comme avant');
  let url = '';
  const ok = await F.lireStudiosAvecPhoto({ url: 'https://x', owner: 'o', cles: ['5', '6'], fetch: async (u) => { url = u; return { ok: true, json: async () => [{ id: 'studio_photos_6', p: 'ph1' }, { id: 'studio_photos_5', p: null }] }; } });
  dit(ok instanceof Set && ok.has('6') && !ok.has('5') && /select=id,p:data->photos->0->>id/.test(url) && !/select=data\b/.test(url) && /owner=eq\.o/.test(url), 'F7 UNE requête projetée (l’identifiant de la 1re photo, jamais l’image ni `select=data`), au nom du vendeur');
  const ko = await F.lireStudiosAvecPhoto({ url: 'https://x', owner: 'o', cles: ['5'], fetch: async () => ({ ok: false }) });
  dit(ko === null, 'F8 une lecture ratée ⇒ null (pas su), jamais un ensemble vide');
}

function branchement() {
  console.log('── B. le branchement');
  const fiche = lire('src/natif/ecrans/Fiche.jsx'), fp = lire('src/FichePaire.jsx'), app = lire('src/App.jsx'), sv2 = lire('src/stockV2/StockV2.jsx'), stock = lire('src/ecrans/Stock.jsx'), cpl = lire('src/completer/Completer.jsx'), cpt = lire('src/ecrans/Comptabilite.jsx');
  dit(!/prixMiniCalcul|from '..\/..\/i18n/.test(fiche) && /calculMini && edition !== 'mini'/.test(fiche), 'B1 la vue de la fiche ne porte aucune règle : elle dessine ce que FichePaire a rangé');
  dit(/onPoser: \(\) => portes\.mini\(fm, texteAPoser\(res\.cents\)\)/.test(fp) && /mini: edits && edits\.mini \? \(f, t\) => edits\.mini\(f\.id, t\) : null/.test(fp), 'B2 « Poser » passe par la MÊME écriture que sa saisie du prix mini (`edits.mini`, un geste annulable)');
  dit(/calculetteVisible\(\{ miniCents: fm\.cents/.test(fp) && /if \(!res\.ok\) return null;/.test(fp), 'B3 rien de proposé sans prix payé lu ni quand un prix mini existe');
  dit(/'vrm_marge_mini',/.test(app) && /calculMini=\{calculMiniFiche\}/.test(app), 'B4 SA marge est synchronisée (SYNC_KEYS) et passée à la fiche');
  dit(/pointure: pointureArticle\(a, /.test(stock) && /groupesPointures\(lignes\)/.test(sv2) && !/groupesPointures\([^)]*extractSize/.test(sv2), 'B5 le Stock groupe par la pointure LUE (pas `extractSize` du titre)');
  dit(/verifierPhotos=\{verifierPhotosCompleter\}/.test(cpt) && /fichesNeuves: avecSansPhoto\(neuves, studiosPhoto, cleNum\)/.test(cpt) && /q === 'photo'/.test(cpl), 'B6 Compléter : la carte photo ouvre le studio et RELIT avant de passer (rien n’est écrit)');
  dit(/useCompteursCompleter\(\)/.test(sv2) && /ouvrirCompleter\(\{ sujet: 'tout' \}\)/.test(sv2), 'B7 « À compléter » atteint depuis le « ⋯ » du Stock (jamais imposé)');
  const cles = new Set();
  for (const f of [fiche, fp, sv2, cpl]) for (const m of f.matchAll(/tr\('((?:i29|cpl\.(?:photo|q\.photo|reste\.photo|fait\.photo))[^']*)'/g)) cles.add(m[1]);
  const manque = [];
  for (const l of ['fr', 'en', 'es', 'it', 'de']) { const t = lire(`src/i18n/langues/${l}/idees29.js`); for (const k of cles) if (!t.includes(JSON.stringify(k) + ':')) manque.push(l + ':' + k); }
  dit(cles.size >= 15 && !manque.length, `B8 les ${cles.size} textes nouveaux sont dans les 5 langues` + (manque.length ? ' — manque ' + manque.slice(0, 5).join(', ') : ''));
  dit(!/#(?:f00|ff0000|e53935|d32f2f)\b|\bred\b/i.test(lire('src/idees29/idees29.css')), 'B9 la feuille de style n’écrit aucun rouge');
}

async function main() {
  const prouve = process.argv.includes('--prouve');
  if (process.env.I29_MUT) {
    const [f, a, b] = MUTS[process.env.I29_MUT];
    const src = lire(f); if (!src.includes(a)) { console.log('❌ mutation introuvable'); process.exit(3); }
    const dst = path.join(path.dirname(f), '.mut-' + process.env.I29_MUT + '-' + path.basename(f));
    fs.writeFileSync(path.join(R, dst), src.replace(a, b));
    try { await controler({ [f]: dst }); } finally { try { fs.unlinkSync(path.join(R, dst)); } catch (_) {} }
    process.exit(rouges.length ? 1 : 0);
  }
  await controler({});
  branchement();
  if (prouve) {
    console.log('── mutations (chacune DOIT rougir)');
    for (const k of Object.keys(MUTS)) {
      let rouge = false;
      try { execFileSync(process.execPath, [__filename], { env: { ...process.env, I29_MUT: k }, stdio: 'pipe' }); } catch (e) { rouge = e.status === 1; }
      dit(rouge, `mutation « ${k} » ⇒ rouge`);
    }
  }
  console.log(`\n${rouges.length ? '❌' : '✅'} audit-idees29 : ${verts.length} verts, ${rouges.length} rouges`);
  process.exit(rouges.length ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
