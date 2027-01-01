#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LOT parite-app (4 déc. 2026) : Leboncoin et Vestiaire montrent ce que Vinted montre (CLAUDE.md §2.11)
//         node scripts/audit-parite-app.cjs [--mutation=…] [--prouve]
//  docs/passation/2026-12-04-parite-app.md
// ════════════════════════════════════════════════════════════════════════════
// EXÉCUTE les vraies règles (aucune n'est recopiée ici) :
//   S  Statistiques (src/delaisSites.js) : la vente rejoint SON annonce par l'identifiant qu'elle porte (Leboncoin
//      `itemId`, Vestiaire `productId`), jamais par le titre (50 ventes au même titre) ; Vestiaire : la date EXACTE
//      seulement (`vueDepuis` est une borne basse) ; couverture « N datées sur M » ; « en ligne » prouvé ou `null` ;
//      un modèle à moins de 5 ventes datées n'est jamais classé ; l'écran branche la règle (plus de « pas sur ce site »).
//   M  Messages Leboncoin et Vestiaire : réponses rapides (la règle de Vinted, `site` passé) et « Traduire » sur
//      l'appareil (la ligne qui dit quand le navigateur ne sait pas) — aucun appel réseau, aucune clé.
//   D  Douchette : Vestiaire par identité (n° de vente, n° de suivi) — 50 ventes au même titre ; une vente annulée
//      ne prête pas son n° de suivi ; l'écran Ventes lui passe les ventes Vestiaire.
//   C  Courbe d'une annonce Leboncoin / Vestiaire : seulement ce qui a été relevé, jamais une courbe inventée.
//   L  « Tout sur le N° » (src/rechercheNumero.js) : les ventes Vestiaire et les annonces Leboncoin / Vestiaire de CE N°,
//      par identité (50 au même titre), « pas su » dit, la coque les lit (projeté) et l'écran les montre.
// `--mutation=…` réaffaiblit une règle dans une copie : rouge exigé ; `--prouve` les joue toutes.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const MUTS = {
  // S — Statistiques
  'stats-titre': ["const id = str(v.itemId);\n      const ad = id ? lbcItems[id] : null;", "const id = str(v.itemId);\n      const ad = id ? lbcItems[id] : Object.values(lbcItems).find((a) => a && str(a.subject || a.title) === str(v.title)) || null;", 'src/delaisSites.js'],
  'stats-vc-borne-basse': ['if (d && d.exacte) dates[k] = d.t;', 'if (d) dates[k] = d.t;', 'src/delaisSites.js'],
  'stats-en-ligne-a-confirmer': ['nLbc = b.aConfirmer.length ? null : b.enLigne.length;', 'nLbc = b.enLigne.length;', 'src/delaisSites.js'],
  'stats-classe-trop-tot': ['vite: classerSansConclureTropVite(D, min, max),', 'vite: classerSansConclureTropVite(D, 1, max),', 'src/delaisSites.js'],
  'stats-pas-branche': ['SITES_PARITE.map((site) => bilanSite(lp, site,', 'SITES_PARITE.map((site) => (void bilanSite, null) && bilanSite(lp, site,', 'src/ecrans/Stats.jsx'],
  'stats-comparer-pas-sur-site': ['  if (c.parite) {\n    const okEl', '  if (false) {\n    const okEl', 'src/statsPlus.js'],
  // M — Messages
  'msg-lbc-sans-rr': ['<ComposerReponse site="leboncoin" compte={compteFil} conv={conv} puces={', '<ComposerReponse site="leboncoin" compte={compteFil} conv={conv} sansPuces={', 'src/ecrans/MessagesLeboncoin.jsx'],
  'msg-vc-sans-rr': ['<ComposerReponse site="vestiaire" compte={fil.compte || \'\'} conv={conv} max={1000} puces={', '<ComposerReponse site="vestiaire" compte={fil.compte || \'\'} conv={conv} max={1000} sansPuces={', 'src/ecrans/Vestiaire.jsx'],
  'msg-vc-sans-traduction-absente': ['<TraductionAbsente textes={textesAutreVc}/>', '{null}', 'src/ecrans/Vestiaire.jsx'],
  'msg-lbc-mauvais-site': ['site="leboncoin" messages={rrMessages}', 'site="vinted" messages={rrMessages}', 'src/ecrans/MessagesLeboncoin.jsx'],
  // D — Douchette
  'douchette-vc-titre': ["L.push({ cle: 'vc:' + id, site: 'vestiaire', tx: id, vc: id, suivis, codes: [], num: strD(v.num), titre: strD(v.titre) });", "L.push({ cle: 'vc:' + id, site: 'vestiaire', tx: id, vc: id, suivis: [...suivis, strD(v.titre)], codes: [], num: strD(v.num), titre: strD(v.titre) });", 'src/douchette.js'],
  'douchette-vc-annulee': ["if (typeof annuleeVc === 'function' && annuleeVc(v)) continue;", '', 'src/douchette.js'],
  'douchette-vc-pas-branchee': ['vc: vcLuDouchette,', 'vc: null,', 'src/ecrans/Comptabilite.jsx'],
  // C — Courbe
  'courbe-inventee': ["if (pts.length < 2) return { etat: 'une-lecture', site, ...dernier };", "if (pts.length < 1) return { etat: 'une-lecture', site, ...dernier };", 'src/courbeAutresSites.js'],
  'courbe-vc-vues-zero': ['vues: null, favoris: entier(it.favoris)', 'vues: 0, favoris: entier(it.favoris)', 'src/courbeAutresSites.js'],
  'courbe-pas-branchee': ['courbeAutre: ', 'courbeAutreRien: ', 'src/FichePaire.jsx'],
  // L — Loupe « Tout sur le N° »
  'loupe-vc-titre': ['ventesVc = arr(D.vcVentes).filter((v) => v && v.id != null && meme(v.num));', 'ventesVc = arr(D.vcVentes).filter((v) => v && v.id != null && (meme(v.num) || str(v.titre) === str((arr(D.vcVentes).find((x) => meme(x.num)) || {}).titre)));', 'src/rechercheNumero.js'],
  'loupe-vc-passu-muet': ["if (D.vcVentes === null) manques.push('tes ventes Vestiaire');", 'if (false) {}', 'src/rechercheNumero.js'],
  'loupe-annonces-titre': ['if (!meme(n)) continue;', 'if (!meme(n) && !(str(a.subject || a.title || a.titre) && Object.values(items).some((b) => b !== a && str(b.subject || b.title || b.titre) === str(a.subject || a.title || a.titre)))) continue;', 'src/rechercheNumero.js'],
  'loupe-pas-trouve': ['ventesVc.length || annoncesLbc.length || annoncesVc.length ||', '', 'src/rechercheNumero.js'],
  'loupe-pas-lu-coque': ['vcVentes: lu(nd.vcVentes), lbcAnnonces: lu(nd.lbcItems), vcAnnonces: lu(nd.vcItems),', '', 'src/App.jsx'],
  'loupe-pas-affiche': ["...vc.map((v) => {", "...[].map((v) => {", 'src/ecrans/Loupe.jsx'],
};
if (process.argv.includes('--prouve')) {
  let n = 0;
  for (const k of Object.keys(MUTS)) {
    let code = 0; try { execFileSync(process.execPath, [__filename, '--mutation=' + k], { stdio: 'pipe' }); } catch (e) { code = e.status; }
    console.log(`${code === 1 ? '✅' : '❌'} mutation « ${k} » ⇒ ${code === 1 ? 'ROUGE' : 'pas attrapée (' + code + ')'}`); if (code === 1) n++;
  }
  console.log(`${n}/${Object.keys(MUTS).length} mutations attrapées`); process.exit(n === Object.keys(MUTS).length ? 0 : 1);
}
let BASE = R;
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1];
if (MUT) {
  if (!MUTS[MUT]) { console.log('mutation inconnue : ' + MUT); process.exit(2); }
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'parite-app-'));
  process.on('exit', () => { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} });
  fs.cpSync(path.join(R, 'src'), path.join(d, 'src'), { recursive: true, filter: (s) => !/\/node_modules(\/|$)/.test(s) && !/\.(png|jpe?g|webp|onnx|woff2?)$/i.test(s) });
  fs.cpSync(path.join(R, 'api', '_lib'), path.join(d, 'api', '_lib'), { recursive: true });
  const f = path.join(d, MUTS[MUT][2]); const s = fs.readFileSync(f, 'utf8');
  if (!s.includes(MUTS[MUT][0])) { console.log('motif introuvable : ' + MUT); process.exit(2); }
  fs.writeFileSync(f, s.replace(MUTS[MUT][0], MUTS[MUT][1]));
  BASE = d;
  console.log('⚠️  MUTATION « ' + MUT + ' » — doit rougir');
}
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + (typeof d === 'string' ? d : JSON.stringify(d).slice(0, 300)))); };
const lire = (f) => { try { return fs.readFileSync(path.join(BASE, f), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const url = (f) => pathToFileURL(path.join(BASE, f)).href;
const J = 864e5;

(async () => {
  let S, SP, D, C, VR;
  try { S = await import(url('src/delaisSites.js')); } catch (e) { dit(false, 'src/delaisSites.js se charge', e.message); }
  try { SP = await import(url('src/statsPlus.js')); } catch (e) { dit(false, 'src/statsPlus.js se charge', e.message); }
  try { D = await import(url('src/douchette.js')); } catch (e) { dit(false, 'src/douchette.js se charge', e.message); }
  try { C = await import(url('src/courbeAutresSites.js')); } catch (e) { dit(false, 'src/courbeAutresSites.js se charge', e.message); }
  try { VR = await import(url('api/_lib/vestiaire-regle.js')); } catch (e) { dit(false, 'api/_lib/vestiaire-regle.js se charge', e.message); }

  // ── S · STATISTIQUES ─────────────────────────────────────────────────────
  console.log('\n── S. Statistiques : Leboncoin et Vestiaire comme Vinted');
  const T0 = Date.UTC(2026, 10, 1, 12);
  if (S) {
    // 50 ventes Leboncoin AU MÊME TITRE : chaque vente rejoint SON annonce (itemId) ; l'annonce i a été publiée i jours avant.
    const lbcVentes = {}, lbcItems = {};
    for (let i = 1; i <= 50; i++) {
      lbcVentes['T' + i] = { txId: 'T' + i, isSeller: true, title: 'Nike Air Max 90 blanche', itemId: String(3000000 + i) };
      lbcItems[String(3000000 + i)] = { id: 3000000 + i, subject: 'Nike Air Max 90 blanche', publieeLe: new Date(T0 - i * J).toISOString() };
    }
    lbcVentes.T99 = { txId: 'T99', isSeller: true, title: 'Nike Air Max 90 blanche' };   // sans itemId : jamais rattachée
    lbcVentes.A1 = { txId: 'A1', isSeller: false, title: 'Nike Air Max 90 blanche', itemId: '3000001' };   // un ACHAT
    const vcVentes = { V1: { productId: 'P1', titre: 'Sac Speedy' }, V2: { productId: 'P2', titre: 'Sac Speedy' }, V3: { productId: 'P3' } };
    const vcItems = { P1: { titre: 'Sac Speedy', misEnLigne: new Date(T0 - 3 * J).toISOString() }, P2: { titre: 'Sac Speedy', vueDepuis: new Date(T0 - 1 * J).toISOString() }, P3: { titre: 'Mocassins' } };
    const M = S.datesMiseAutres({ lbcVentes, lbcItems, vcVentes, vcItems });
    let bons = 0; for (let i = 1; i <= 50; i++) if (M.lbc && M.lbc.dates['lbc:T' + i] === T0 - i * J) bons++;
    dit(bons === 50, `S1 50 ventes Leboncoin au même titre : chacune a la date de SON annonce (${bons}/50)`);
    dit(M.lbc && !('lbc:T99' in M.lbc.dates) && !('lbc:A1' in M.lbc.dates), 'S2 sans identifiant d’annonce ⇒ pas datée ; un achat n’est jamais une vente', M.lbc && Object.keys(M.lbc.dates).filter((k) => !/^lbc:T\d+$/.test(k) || k === 'lbc:T99'));
    dit(M.vc && M.vc.dates['vestiaire:V1'] === T0 - 3 * J && !('vestiaire:V2' in M.vc.dates) && !('vestiaire:V3' in M.vc.dates), 'S3 Vestiaire : la date EXACTE seulement (`vueDepuis`, borne basse, jamais un délai)', M.vc);
    const pasLu = S.datesMiseAutres({ lbcVentes: null, lbcItems, vcVentes, vcItems: null });
    dit(pasLu.lbc === null && pasLu.vc === null, 'S4 une source pas lue ⇒ `null` (pas su), jamais des dates vides');
    // Les lignes de Statistiques : 6 ventes Leboncoin dont 4 datées, modèles « air max » ×5 datées 2 j, « samba » ×1.
    const ligne = (id, j, modele, ts = T0) => ({ plateforme: 'Leboncoin', id, ts, enLigne: j == null ? null : ts - j * J, modele });
    const L = [ligne('lbc:1', 2, 'air max'), ligne('lbc:2', 2, 'air max'), ligne('lbc:3', 4, 'air max'), ligne('lbc:4', 6, 'samba'), ligne('lbc:5', null, 'air max'), ligne('lbc:6', null, 'samba'),
      { plateforme: 'Vinted', id: '9', ts: T0, enLigne: T0 - J, modele: 'air max' }];
    const B = S.bilanSite(L, 'Leboncoin', { datesLues: true, enLigne: 14 });
    dit(B && B.n === 6 && B.delai.nDelai === 4 && B.delai.mediane === 3, 'S5 délai = médiane des ventes DATÉES du site, avec la couverture (4 sur 6), Vinted à part', B && B.delai);
    dit(B && B.taux === 30, 'S6 taux de vente = vendues ÷ (vendues + en ligne) : 6 ÷ 20 = 30 %', B && B.taux);
    dit(B && B.vite && B.vite.classes.length === 0 && B.vite.peu.length === 2, 'S7 moins de 5 ventes datées par modèle ⇒ rien n’est classé (montré « pas assez »)', B && B.vite);
    const L5 = Array.from({ length: 5 }, (_, i) => ligne('lbc:x' + i, 1 + i, 'air max'));
    const B5 = S.bilanSite(L5, 'Leboncoin', { datesLues: true, enLigne: null });
    dit(B5.vite.classes.length === 1 && B5.vite.classes[0].k === 'air max' && B5.taux === null, 'S8 5 ventes datées ⇒ le modèle est classé ; en ligne pas su ⇒ taux `null`, jamais 0', B5);
    const Bp = S.bilanSite(L, 'Vestiaire', { datesLues: false, enLigne: null });
    dit(Bp.delai === null && Bp.vite === null && Bp.taux === null && Bp.n === 0, 'S9 annonces pas lues ⇒ délai et « ce qui part vite » `null` (pas su)', Bp);
    const now = T0;
    const enVente = () => true;
    const lect = { 'lbc-account:1': { at: new Date(now - 3600e3).toISOString(), total: 2, n: 2, ids: ['11', '12'] } };
    const itemsOk = { 11: { id: 11, account: 'lbc-account:1' }, 12: { id: 12, account: 'lbc-account:1' } };
    const e1 = S.enLigneAutres({ lbc: { items: itemsOk, lectures: lect, enVente }, maintenant: now });
    const e2 = S.enLigneAutres({ lbc: { items: { ...itemsOk, 13: { id: 13, account: 'lbc-account:2' } }, lectures: lect, enVente }, maintenant: now });
    dit(e1.Leboncoin === 2 && e2.Leboncoin === null, 'S10 en ligne Leboncoin : prouvé par une lecture complète < 24 h ; une annonce « à confirmer » ⇒ `null`', [e1, e2]);
    if (VR) {
      const capOk = new Date(now - 3600e3).toISOString(), capVieux = new Date(now - 30 * 3600e3).toISOString();
      const lst = (cap) => ({ items: { P7: { statut: 'online', vuAt: cap }, P8: { statut: 'online', vuAt: cap }, P1: { statut: 'online', vuAt: cap } }, capturedAt: cap });
      const v1 = S.enLigneAutres({ vc: { lst: lst(capOk), vendus: new Set(['P1']), etat: VR.etatAnnonceVcBrut }, maintenant: now });
      const v2 = S.enLigneAutres({ vc: { lst: lst(capVieux), vendus: new Set(['P1']), etat: VR.etatAnnonceVcBrut }, maintenant: now });
      dit(v1.Vestiaire === 2 && v2.Vestiaire === null, 'S11 en ligne Vestiaire : lecture < 24 h, la vendue hors ; lecture vieille ⇒ `null`', [v1, v2]);
    }
  }
  if (SP && typeof SP.colonneCompte === 'function') {
    const t = (v, e) => (v == null || e == null ? null : Math.round(v / (v + e) * 100));
    const c1 = SP.colonneCompte({ k: 'Leboncoin|', nom: 'Leboncoin', plat: 'Leboncoin', n: 6, eur: 300, parite: true, multi: false, mediane: 3, nDelai: 4, datesLues: true }, null, 14, t);
    const c2 = SP.colonneCompte({ k: 'Leboncoin|a', nom: 'Leboncoin a', plat: 'Leboncoin', n: 6, eur: 300, parite: true, multi: true, mediane: null, nDelai: 0 }, null, 14, t);
    const c3 = SP.colonneCompte({ k: 'eBay|x', nom: 'x', plat: 'eBay', n: 2, eur: 100 }, null, null, t);
    dit(c1.delai === 3 && c1.taux === 30 && c2.delai === null && c2.delaiRaison === 'multi' && c2.taux === null && c3.delai === undefined,
      'S12 Comparer deux comptes : Leboncoin a son délai et son taux ; plusieurs comptes sur le site ⇒ « — » dit, jamais au hasard ; eBay reste « pas sur ce site »', [c1, c2, c3]);
  }
  const stats = sansCommentaires(lire('src/ecrans/Stats.jsx') + '\n' + lire('src/argent/releveStats.js'));   // (23 déc.) useReleveStats déplacé TEL QUEL
  dit(/SITES_PARITE\.map\(\(site\) => bilanSite\(lp, site,/.test(stats) && /<BlocPariteSite B=\{sitesAutres\.find/.test(stats) && /lireAutresSitesStats\(\)/.test(stats),
    'S13 l’écran Statistiques branche la règle (cartes Leboncoin et Vestiaire, lecture projetée)');
  // (15 déc., lot vitesse-par-site) La lecture vit dans src/lectureAutresSites.js (Statistiques et la vitesse par site la lisent).
  const lecAutres = sansCommentaires(lire('src/lectureAutresSites.js'));
  const corpsAutres = (/async function lireAutresSitesStats\(\)[\s\S]*?\n\}/.exec(lecAutres) || [''])[0];
  dit(!!corpsAutres && /import \{ lireAutresSitesStats \} from '\.\.\/lectureAutresSites\.js'/.test(stats) && !/select=data[,&]|select=data$/.test(corpsAutres), 'S14 lectures projetées (§4.4 : jamais `select=data`)');

  // ── M · MESSAGES ─────────────────────────────────────────────────────────
  console.log('\n── M. Messages Leboncoin et Vestiaire : réponses rapides et « Traduire »');
  const lbc = sansCommentaires(lire('src/ecrans/MessagesLeboncoin.jsx')), vc = sansCommentaires(lire('src/ecrans/Vestiaire.jsx'));
  dit(/<ComposerReponse site="leboncoin" compte=\{compteFil\} conv=\{conv\} puces=\{/.test(lbc) && /<ReponsesRapidesP puces site="leboncoin" messages=\{rrMessages\}/.test(lbc) && /onChoisir=\{\(t\) => remplirReponse\('leboncoin', conv, t\)\}/.test(lbc),
    'M1 Leboncoin : les réponses rapides de Vinted (site « leboncoin »), un toucher REMPLIT le champ (rien ne part)');
  dit(/<ComposerReponse site="vestiaire" compte=\{fil\.compte \|\| ''\} conv=\{conv\} max=\{1000\} puces=\{/.test(vc) && /<ReponsesRapidesP puces site="vestiaire" messages=\{rrMessagesVc\}/.test(vc) && /onChoisir=\{\(t\) => remplirReponse\('vestiaire', conv, t\)\}/.test(vc),
    'M2 Vestiaire : les mêmes réponses rapides (site « vestiaire »), un toucher remplit le champ');
  dit(/<TraductionAbsente textes=\{textesAutreLbc\}\/>/.test(lbc) && /<TraductionAbsente textes=\{textesAutreVc\}\/>/.test(vc) && /traduire=\{m\.deMoi !== true \? m\.t : ''\}/.test(lbc) && /traduire=\{m\.deMoi !== true \? m\.t : ''\}/.test(vc),
    'M3 « Traduire » sur chaque bulle de l’autre personne ET la ligne qui dit quand le navigateur ne sait pas');
  const trad = sansCommentaires(lire('src/TraduireLocal.jsx')) + sansCommentaires(lire('src/ReponsesRapidesApp.jsx'));
  dit(!/fetch\(|XMLHttpRequest|\/api\/ai|anthropic|openai|apiKey|cle_ia/i.test(trad), 'M4 traduction et réponses rapides : aucun appel réseau, aucune clé (§2.9)');
  dit(/deMoi: m\.deMoi === true, texte: String\(m\.t \|\| ''\)/.test(lbc) && /deMoi: m\.deMoi === true, texte: String\(m\.t \|\| ''\)/.test(vc), 'M5 le fil donné à la règle : qui parle et son texte, tel que lu');

  // ── D · DOUCHETTE ────────────────────────────────────────────────────────
  console.log('\n── D. Douchette : les étiquettes Vestiaire, par identité');
  if (D && typeof D.lignesAutresSites === 'function') {
    const vcv = []; for (let i = 1; i <= 50; i++) vcv.push({ id: String(7000000 + i), num: String(i), titre: 'Sac Speedy 30 monogram', suivi: `6A${String(100000000 + i)}` });
    vcv.push({ id: '7999999', titre: 'Sac Speedy 30 monogram', suivi: '6A100000007', etat: 'cancelled' });   // annulée, même suivi que la 7
    const annuleeVc = (v) => /cancel/i.test(String(v.etat || ''));
    const L = D.lignesAutresSites({ vc: vcv, annuleeVc });
    let bons = 0; for (let i = 1; i <= 50; i++) { const r = D.venteDuCode(`6A${String(100000000 + i)}`, L); if (r.etat === 'trouve' && r.ligne.site === 'vestiaire' && r.ligne.vc === String(7000000 + i)) bons++; }
    dit(bons === 50, `D1 50 ventes Vestiaire au même titre : chaque n° de suivi désigne LA sienne (${bons}/50)`);
    const r2 = D.venteDuCode('7000017', L);
    dit(r2.etat === 'trouve' && r2.ligne.vc === '7000017', 'D2 le n° de la vente Vestiaire ⇒ CETTE vente', r2);
    dit(['inconnu', 'vide'].includes(D.venteDuCode('Sac Speedy 30 monogram', L).etat) && ['inconnu', 'vide'].includes(D.venteDuCode('17', L).etat), 'D3 le titre ou le N° nu ne désigne rien');
    dit(D.venteDuCode('6A100000007', L).etat === 'trouve', 'D4 une vente ANNULÉE ne prête pas son n° de suivi (sinon « ambigu »)', D.venteDuCode('6A100000007', L).etat);
    const deux = D.lignesAutresSites({ vc: [{ id: '1001', suivi: 'XX123456789FR' }, { id: '1002', suivi: 'XX123456789FR' }] });
    dit(D.venteDuCode('XX123456789FR', deux).etat === 'ambigu', 'D5 deux ventes au même n° de suivi ⇒ rien n’est ouvert');
    dit(D.lignesAutresSites({ vc: null }).length === 0, 'D6 ventes Vestiaire pas lues ⇒ aucune ligne (jamais devinée)');
  } else dit(false, 'D src/douchette.js porte lignesAutresSites');
  const compta = sansCommentaires(lire('src/ecrans/Comptabilite.jsx'));
  dit(/vc: vcLuDouchette,/.test(compta) && /annuleeVc: vcVenteAnnulee/.test(compta), 'D7 l’écran Ventes passe les ventes Vestiaire à la douchette (annulées par la règle de l’app)');

  // ── C · COURBE ───────────────────────────────────────────────────────────
  console.log('\n── C. La courbe d’une annonce Leboncoin / Vestiaire : ce qui a été relevé');
  if (C && typeof C.courbeAutreSite === 'function') {
    const c0 = C.courbeAutreSite('leboncoin', { id: 1, publieeLe: '2026-11-01T10:00:00Z' });
    const c1 = C.courbeAutreSite('leboncoin', { id: 1, stats: { favoris: 3, vues: 41, du: '2026-11-20', au: '2026-11-27', jours: 7, at: '2026-11-27T09:00:00Z' } });
    const c2 = C.courbeAutreSite('vestiaire', { favoris: 5 }, { capturedAt: '2026-11-27T09:00:00Z' });
    const c3 = C.courbeAutreSite('vestiaire', { titre: 'x' }, { capturedAt: '2026-11-27T09:00:00Z' });
    dit(c0.etat === 'jamais', 'C1 Leboncoin sans statistiques relevées ⇒ « jamais relevé », aucun chiffre', c0);
    dit(c1.etat === 'une-lecture' && c1.vues === 41 && c1.favoris === 3 && c1.du === '2026-11-20' && c1.au === '2026-11-27', 'C2 Leboncoin, UNE lecture ⇒ ses chiffres et sa période, jamais une courbe', c1);
    dit(c2.etat === 'une-lecture' && c2.vues === null && c2.favoris === 5, 'C3 Vestiaire : les vues ne sont jamais données (null, pas 0) ; les favoris d’une lecture', c2);
    dit(c3.etat === 'jamais', 'C4 Vestiaire sans favoris lus ⇒ « jamais relevé »', c3);
  } else dit(false, 'C src/courbeAutresSites.js porte courbeAutreSite');
  const fiche = sansCommentaires(lire('src/FichePaire.jsx'));
  dit(/courbeAutre: /.test(fiche) && /<CourbeAutreSite /.test(fiche), 'C5 la fiche monte le bloc pour une annonce Leboncoin ou Vestiaire en ligne');

  // ── L · « TOUT SUR LE N° » ──────────────────────────────────────────────
  console.log('\n── L. « Tout sur le N° » : Vestiaire et les annonces Leboncoin / Vestiaire, par identité');
  let RN = null;
  try { RN = await import(url('src/rechercheNumero.js')); } catch (e) { dit(false, 'src/rechercheNumero.js se charge', e.message); }
  if (RN && typeof RN.toutSurLeNumero === 'function') {
    const cleNum = (v) => String(v == null ? '' : v).toUpperCase().replace(/\s+/g, '').replace(/^([A-Z]*)0+(\d)/, '$1$2');
    // 50 ventes Vestiaire, 50 annonces Leboncoin, 50 annonces Vestiaire, TOUTES au même titre ; le N° i porté par identité.
    const vcVentes = [], lbcAnnonces = {}, vcAnnonces = {};
    for (let i = 1; i <= 50; i++) {
      vcVentes.push({ id: String(8000000 + i), num: String(i), titre: 'Nike Dunk Low Panda', etat: i === 7 ? 'shipped' : '' });
      lbcAnnonces[String(3100000 + i)] = { id: 3100000 + i, subject: 'Nike Dunk Low Panda', status: 'active', _n: String(i) };
      vcAnnonces['P' + i] = { titre: 'Nike Dunk Low Panda', statut: 'online', _n: String(i) };
    }
    vcVentes.push({ id: '8999999', titre: 'Nike Dunk Low Panda' });   // sans N° par identité
    const o = { cleNum, numLbcAnnonce: (ad) => ad._n, numVcAnnonce: (it) => it._n, etatLbc: (ad) => (ad.status === 'active' ? 'active' : 'inconnu'), etatVc: () => 'en-ligne' };
    const base = { fiches: {}, pool: [], enLigne: new Set(), ventes: [], txnItem: {}, bordereaux: [], lbcVentes: [], ebayCommandes: [], ebayAnnonces: [], plan: {} };
    let bons = 0;
    for (let i = 1; i <= 50; i++) {
      const r = RN.toutSurLeNumero(String(i), { ...base, vcVentes, lbcAnnonces, vcAnnonces }, o);
      const v = r.ventes && r.ventes.vc, al = r.annoncesLbc, av = r.annoncesVc;
      if (r.etat === 'trouve' && v && v.length === 1 && v[0].id === String(8000000 + i) && al && al.length === 1 && al[0].id === String(3100000 + i) && av && av.length === 1 && av[0].id === 'P' + i) bons++;
    }
    dit(bons === 50, `L1 50 ventes et 100 annonces au même titre : le N° i désigne SA vente Vestiaire, SON annonce Leboncoin, SON annonce Vestiaire (${bons}/50)`);
    const r7 = RN.toutSurLeNumero('7', { ...base, vcVentes, lbcAnnonces, vcAnnonces }, o);
    const a7 = (r7.annoncesLbc || [])[0] || {}, v7 = (r7.annoncesVc || [])[0] || {};
    dit(a7.etat === 'active' && v7.etat === 'en-ligne' && a7.title === 'Nike Dunk Low Panda', 'L2 l’état de chaque annonce vient de la règle du site', r7.annoncesLbc);
    const r60 = RN.toutSurLeNumero('60', { ...base, vcVentes, lbcAnnonces, vcAnnonces }, o);
    dit(r60.etat === 'rien' && Array.isArray(r60.ventes.vc) && !r60.ventes.vc.length, 'L3 un N° que rien ne porte ⇒ « jamais servi » (le titre commun ne désigne rien)', r60);
    const rP = RN.toutSurLeNumero('60', { ...base, vcVentes: null, lbcAnnonces: null, vcAnnonces: null }, o);
    dit(rP.etat === 'passu' && ['tes ventes Vestiaire', 'tes annonces Leboncoin', 'tes annonces Vestiaire'].every((m) => rP.manques.includes(m)), 'L4 pas lu ⇒ « pas su », dit dans les manques (jamais « jamais servi »)', rP.manques);
    const rU = RN.toutSurLeNumero('60', { ...base }, o);
    dit(rU.etat === 'rien' && !rU.manques.length, 'L5 un appelant qui ne lit pas ces sources ⇒ rien cherché, rien dit (comportement d’avant)', rU);
    const rS = RN.toutSurLeNumero('12', { ...base, vcVentes, lbcAnnonces: null, vcAnnonces: undefined }, o);
    dit(rS.etat === 'trouve' && (rS.ventes.vc || []).length === 1, 'L6 une vente Vestiaire suffit à trouver le N°', rS);
  } else dit(false, 'L src/rechercheNumero.js porte toutSurLeNumero');
  const app = sansCommentaires(lire('src/App.jsx'));
  const rpn = (/function rechercheParNumero\([\s\S]*?\n\}/.exec(app) || [''])[0];
  dit(/vcVentes: vcFermeIci \? \[\] : lu\(nd\.vcVentes\), lbcAnnonces: lbcFermeIci \? \{\} : lu\(nd\.lbcItems\), vcAnnonces: vcFermeIci \? \{\} : lu\(nd\.vcItems\)/.test(rpn) && /numLbcAnnonce: \(ad, id\) => numeroLbcIdentite\(/.test(rpn) && /numVcAnnonce: \(it, id\) => numeroVcIdentite\(id, it,/.test(rpn),
    'L7 la coque passe à la règle les ventes Vestiaire et les annonces, avec les règles d’identité de l’app');
  dit(/vcVentes=vcLu \? \(ventesVcDe\(avecNumerosVc\(vcLu\)\)\|\|null\) : null/.test(app) && /sb\('app_data\?id=eq\.vc_listings&select=items:data->items,liens:data->liens'\)/.test(app) && /setNumData\(\{[^}]*vcVentes,vcItems,vcLiens/.test(app),
    'L8 la coque les LIT (projeté, §4.4) ; une lecture ratée ⇒ `null`');
  const loupe = sansCommentaires(lire('src/ecrans/Loupe.jsx'));
  dit(/(\{|\.\.\.)vc\.map\(\(v\) => \{/.test(loupe) && /(\{|\.\.\.)annLbc\.map\(/.test(loupe) && /(\{|\.\.\.)annVc\.map\(/.test(loupe) && /tr\('pa\.loupe\.venteVc'\)/.test(loupe) && /onNav\('plat_vestiaire'\)/.test(loupe),
    'L9 l’écran montre chaque ligne, textes par tr(), et mène à l’écran du site');

  console.log(`\n${ko ? '❌' : '✅'} ${ok} contrôles verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
