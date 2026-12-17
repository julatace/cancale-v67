// ════════════════════════════════════════════════════════════════════════════
//  AUTOMATISMES CLAIRS (13 déc.) — la liste fermée, le tableau, la traçabilité
//        node scripts/audit-automatismes-clairs.cjs [--mutation=nom]
//  Julien : « que tout soit clair, précis, simple et traçable ». Ce qui doit rester vrai (règles EXÉCUTÉES, jamais un libellé) :
//   L. la liste fermée (src/automatisations/cles.js) : clés uniques et bien formées, groupes connus, chaque clé a SON nom et SA
//      phrase (≤ 8 mots) dans les 5 langues, chaque raison a son texte ; aucun défaut n'y est posé (rien n'est « allumé » ici) ;
//   A. le tableau (src/automatisations/tableau.js) : trois états partout (`undefined` en cours · `null` pas su · lu) ; un geste
//      n'est rattaché à un automatisme QUE par SA clé (jamais par ressemblance) ; « rien fait encore » seulement quand sa source
//      est lue et ne porte rien ; une extension d'avant (auto sans clé) ⇒ « — » ; un arrêt plus récent que le dernier geste est
//      dit, un geste plus récent l'efface ; un « sauté » n'est pas un geste ;
//   S. le serveur (api/_lib/securite-compte.js, EXÉCUTÉ) : l'entrée de l'extension `auto: '<clé>'` + `raison` ⇒ `cleAuto` et
//      un code de la liste ; une clé inconnue ⇒ auto sans clé ; un code inconnu ⇒ `autre` ; `auto_arret` sans clé ne dit rien ;
//      Vestiaire (`journal_vc_*`) lu ; un favori du MODE AUTO porte `favoris_messages`, un favori de SON clic non ; les offres
//      Leboncoin / Vestiaire (`oas_journal_*`) jamais avec leur titre ; un retrait eBay porte `ebay_retrait` ;
//   E. l'écran : aucune animation, aucun texte en dur, le journal filtré est LE `JournalVrm` (pas de second journal).
//  Mutations : `cle` (le geste rattaché par sa SORTE au lieu de sa clé), `ancien` (l'extension d'avant dit « rien fait encore »),
//  `raison` (un code inconnu passe tel quel), `jour` (le résumé compte les sautés et refus), `titre` (le titre d'une offre Leboncoin sort).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
let RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (MUT) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'autoclair-mut-'));
  for (const d of ['api', 'src']) fs.cpSync(path.join(RACINE, d), path.join(tmp, d), { recursive: true });
  fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules'));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const remplace = (f, a, b) => { const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + a); process.exit(2); } fs.writeFileSync(p, s.replace(a, b)); };
  if (MUT === 'cle') remplace('src/automatisations/tableau.js', "e.cleAuto === a.cle && e.type !== 'auto_arret' && e.resultat !== 'saute'", "(e.cleAuto === a.cle || (e.auto && a.sortes.includes(e.type))) && e.type !== 'auto_arret' && e.resultat !== 'saute'");
  if (MUT === 'ancien') remplace('src/automatisations/tableau.js', "e.source === 'extension' && e.auto === true && !e.cleAuto", 'false');
  if (MUT === 'jour') remplace('src/automatisations/tableau.js', "if (!e || e.resultat !== 'ok' || e.type === 'auto_arret' ||", "if (!e || e.type === 'auto_arret' ||");
  if (MUT === 'raison') remplace('api/_lib/securite-compte.js', "return m && raisonAutoValide(m) ? m : 'autre';", 'return m || s;');
  if (MUT === 'titre') remplace('api/_lib/securite-compte.js', "const ev = { at, type, site: e.site, compte, cle: {}, resultat, source: 'oas', auto: true, cleAuto: 'offres_sites' };", "const ev = { at, type, site: e.site, compte, cle: {}, resultat, source: 'oas', auto: true, cleAuto: 'offres_sites', titre: e.titre };");
  RACINE = tmp;
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); };
const imp = (f) => import('file://' + path.join(RACINE, f));
const NAV = 'abcdef0123456789';

(async () => {
  const K = await imp('src/automatisations/cles.js');
  const TB = await imp('src/automatisations/tableau.js');
  const S = await imp('api/_lib/securite-compte.js');
  const langues = {};
  for (const l of ['fr', 'en', 'es', 'it', 'de']) langues[l] = (await imp(`src/i18n/langues/${l}/automatismesClairs.js`)).default;

  // ── L. la liste fermée ──
  const cles = K.CLES_AUTO.map((a) => a.cle);
  dit(cles.length >= 20 && new Set(cles).size === cles.length && cles.every((k) => /^[a-z0-9_]{2,24}$/.test(k)), 'L1 clés uniques et bien formées', cles);
  dit(K.CLES_AUTO.every((a) => K.GROUPES_AUTO.includes(a.groupe) && Array.isArray(a.sites) && a.sites.length && a.sites.every((s) => ['vinted', 'leboncoin', 'vestiaire', 'ebay'].includes(s))), 'L2 chaque automatisme a un groupe connu et ses sites');
  const manque = [];
  for (const [l, T] of Object.entries(langues)) {
    for (const a of K.CLES_AUTO) for (const k of ['autoCle.' + a.cle, 'autoCle.' + a.cle + '.p']) if (!T[k]) manque.push(l + ':' + k);
    for (const r of K.RAISONS_AUTO) if (!T['autoRaison.' + r]) manque.push(l + ':autoRaison.' + r);
    for (const g of K.GROUPES_AUTO) if (!T['autoGrp.' + g]) manque.push(l + ':autoGrp.' + g);
  }
  dit(!manque.length, 'L3 chaque clé, groupe et raison a son texte dans les 5 langues', manque.slice(0, 8));
  const longues = K.CLES_AUTO.filter((a) => String(langues.fr['autoCle.' + a.cle + '.p'] || '').trim().split(/\s+/).length > 8).map((a) => a.cle);
  dit(!longues.length, 'L4 une phrase de 8 mots au plus par automatisme', longues);
  dit(!/actif\s*:\s*true|defaut/i.test(fs.readFileSync(path.join(RACINE, 'src/automatisations/cles.js'), 'utf8').replace(/\/\/.*$/gm, '')), 'L5 la liste ne pose AUCUN défaut (rien n’y est allumé)');
  const moteurs = Object.values(K.CLE_MOTEUR_EBAY);
  dit(moteurs.every((k) => cles.includes(k)), 'L6 chaque moteur eBay a sa clé dans la liste', moteurs);

  // ── A. le tableau ──
  const rang = (g, k) => g.flatMap((x) => x.rangees).find((r) => r.a.cle === k);
  const t0 = Date.parse('2026-12-13T10:00:00Z');
  const g0 = TB.tableauAutomatismes({ journal: undefined, etatsAuto: undefined, load: () => null, bleam: null });
  dit(rang(g0, 'ebay_baisse').dernier === undefined && rang(g0, 'ebay_baisse').etat === undefined, 'A1 en cours de lecture ⇒ `undefined` (« lecture… »), jamais « rien »');
  const gN = TB.tableauAutomatismes({ journal: null, etatsAuto: null, load: () => null, bleam: null });
  dit(rang(gN, 'offres_accepter').dernier === null && rang(gN, 'favoris_messages').etat === null, 'A2 journal pas lu ⇒ « — » (null)');
  // Un geste de l'extension SANS clé (une sorte qui pourrait être la sienne) : jamais rattaché.
  const jSans = { evenements: [{ at: t0, type: 'offre_acceptee', site: 'vinted', source: 'extension', auto: true, resultat: 'ok' }], pasLu: [] };
  const gS = TB.tableauAutomatismes({ journal: jSans, load: () => null, bleam: null });
  dit(rang(gS, 'offres_accepter').dernier === null, 'A3 un geste auto SANS clé (extension d’avant) n’est rattaché à rien ⇒ « — », pas « rien fait encore »', rang(gS, 'offres_accepter').dernier);
  dit(rang(gS, 'ebay_baisse').dernier === false, 'A4 une source lue sans geste de CET automatisme ⇒ « rien fait encore » (false, jamais 0)', rang(gS, 'ebay_baisse').dernier);
  const jAvec = { evenements: [
    { at: t0 + 3000, type: 'auto_arret', cleAuto: 'offres_accepter', raison: 'captcha', source: 'extension', site: 'vinted', auto: true, resultat: 'pause' },
    { at: t0 + 2000, type: 'offre_acceptee', cleAuto: 'offres_accepter', source: 'extension', site: 'vinted', auto: true, resultat: 'ok', prix: { p: 52 } },
    { at: t0 + 1000, type: 'baisse_prix', cleAuto: 'prix_baisse', source: 'extension', site: 'vinted', auto: true, resultat: 'ok' },
    { at: t0 + 4000, type: 'ebay_auto', cleAuto: 'ebay_offres', source: 'ebay_automatismes', site: 'ebay', auto: true, resultat: 'saute', raison: 'sans_plancher' },
  ], pasLu: [] };
  const gA = TB.tableauAutomatismes({ journal: jAvec, load: () => null, bleam: null });
  const ra = rang(gA, 'offres_accepter');
  dit(ra.dernier && ra.dernier.at === t0 + 2000 && ra.arret && ra.arret.raison === 'captcha', 'A5 le dernier geste PAR SA CLÉ, et l’arrêt plus récent (vérification de Vinted) est dit', { d: ra.dernier, a: ra.arret });
  dit(rang(gA, 'offres_paliers').dernier === false, 'A6 un geste d’un AUTRE automatisme (même famille) n’est jamais prêté', rang(gA, 'offres_paliers').dernier);
  dit(rang(gA, 'ebay_offres').dernier === false, 'A7 un « sauté » n’est pas un geste', rang(gA, 'ebay_offres').dernier);
  const jRepris = { evenements: [{ ...jAvec.evenements[1], at: t0 + 5000 }, jAvec.evenements[0]], pasLu: [] };
  dit(rang(TB.tableauAutomatismes({ journal: jRepris, load: () => null }), 'offres_accepter').arret === null, 'A8 un geste plus récent que l’arrêt ⇒ plus d’arrêt affiché');
  const gPL = TB.tableauAutomatismes({ journal: { evenements: [], pasLu: ['extension'] }, load: () => null });
  dit(rang(gPL, 'offres_accepter').dernier === null && rang(gPL, 'ebay_baisse').dernier === false, 'A9 la source de CET automatisme pas lue ⇒ « — » ; une autre lue ⇒ « rien fait encore »');
  const reg = { vinted_offres_auto: true, vrm_retirer_partout_reglage: { leboncoin: false }, vrm_ebay_retrait_auto: undefined };
  const load = (k, d) => (Object.prototype.hasOwnProperty.call(reg, k) && reg[k] !== undefined ? reg[k] : d);
  const gR = TB.tableauAutomatismes({ journal: jAvec, load, bleam: (s) => s === 'msgVente' });
  dit(rang(gR, 'offres_accepter').etat === true && rang(gR, 'retirer_partout').etat === false && rang(gR, 'ebay_retrait').etat === true && rang(gR, 'av_msg_vente').etat === true && rang(gR, 'av_eval5').etat === false && rang(gR, 'masquer_ailleurs').etat === 'toujours' && rang(gR, 'offres_sites').etat === null,
    'A10 l’état LU : clé posée, défaut allumé (retrait eBay) vs SON « false », section bleam, « toujours », pas lisible ⇒ « — »',
    ['offres_accepter', 'retirer_partout', 'ebay_retrait', 'av_msg_vente', 'av_eval5', 'masquer_ailleurs', 'offres_sites'].map((k) => k + ':' + rang(gR, k).etat));
  dit(TB.depuis(t0 - 12 * 60000, t0).u === 'min' && TB.depuis(t0 - 12 * 60000, t0).n === 12 && TB.depuis(null, t0) === null, 'A11 « il y a 12 min » en nombres ; heure pas lue ⇒ null');

  // Le résumé du jour (jour de Paris) et l'arrêt de TOUT le compte.
  const midi = Date.parse('2026-12-13T11:00:00Z');
  const jJ = { evenements: [
    { at: midi - 60000, cleAuto: 'favoris_messages', resultat: 'ok', type: 'favori' },
    { at: midi - 120000, cleAuto: 'favoris_messages', resultat: 'ok', type: 'favori' },
    { at: midi - 180000, cleAuto: 'offres_accepter', resultat: 'ok', type: 'offre_acceptee' },
    { at: midi - 240000, cleAuto: 'ebay_offres', resultat: 'saute', type: 'ebay_auto' },
    { at: midi - 300000, cleAuto: 'offres_accepter', resultat: 'refuse', type: 'auto_refus' },
    { at: Date.parse('2026-12-12T22:30:00Z'), cleAuto: 'prix_baisse', resultat: 'ok', type: 'baisse_prix' },   // 23 h 30 à Paris, la veille
    { at: midi - 360000, auto: true, resultat: 'ok', type: 'offre_acceptee' },
  ], pasLu: [] };
  const rj = TB.resumeDuJour(jJ, midi);
  dit(JSON.stringify(rj) === JSON.stringify([{ cle: 'favoris_messages', n: 2 }, { cle: 'offres_accepter', n: 1 }]), 'A12 résumé du jour : gestes FAITS aujourd’hui (Paris) par SA clé — ni sauté, ni refus, ni la veille, ni sans clé', rj);
  dit(TB.resumeDuJour(undefined) === undefined && TB.resumeDuJour(null) === null && JSON.stringify(TB.resumeDuJour({ evenements: [], pasLu: [] }, midi)) === '[]', 'A13 résumé : en cours / pas lu / rien fait — trois états, jamais « 0 »');
  const jT = { evenements: [{ at: t0 + 9000, type: 'auto_arret', cleAuto: '*', site: 'vinted', raison: 'tout_arrete', source: 'extension', resultat: 'pause' }], pasLu: [] };
  const gT = TB.tableauAutomatismes({ journal: jT, load: () => null });
  dit(rang(gT, 'offres_accepter').arret && rang(gT, 'offres_accepter').arret.raison === 'tout_arrete' && !rang(gT, 'ebay_baisse').arret, 'A14 « tout arrêté » sur le compte vaut pour les automatismes de l’extension, pas pour eBay (serveur)');

  // ── S. le serveur ──
  const ext = S.evenementsExtension([
    { id: 'journal_vrm_123_' + NAV, e: [
      { t: t0, s: 'offre_acceptee', a: '5', p: 52, auto: 'offres_accepter' },
      { t: t0 + 1, s: 'contre_offre', a: '6', auto: 'pas_une_cle' },
      { t: t0 + 2, s: 'auto_arret', auto: 'offres_paliers', raison: 'captcha' },
      { t: t0 + 3, s: 'auto_arret', raison: 'captcha' },
      { t: t0 + 4, s: 'baisse_prix', a: '7', de: 60, vers: 54, auto: true },
    ] },
    { id: 'journal_vc_moncompte_' + NAV, e: [{ t: t0 + 5, s: 'offre_refusee', auto: 'offres_accepter', raison: 'mot-inconnu' }] },
  ]);
  const e1 = ext.find((e) => e.cle.item === '5'), e2 = ext.find((e) => e.cle.item === '6'), e5 = ext.find((e) => e.cle.item === '7');
  dit(e1 && e1.cleAuto === 'offres_accepter' && e1.auto === true && e1.prix.p === 52, 'S1 `auto: \'<clé>\'` ⇒ cleAuto + auto, le prix gardé', e1);
  dit(e2 && e2.auto === true && !e2.cleAuto, 'S2 une clé inconnue ⇒ auto sans clé (jamais inventée)', e2);
  const arrets = ext.filter((e) => e.type === 'auto_arret');
  dit(arrets.length === 1 && arrets[0].cleAuto === 'offres_paliers' && arrets[0].raison === 'captcha' && arrets[0].resultat === 'pause', 'S3 un arrêt nommé est noté (pause, captcha) ; un arrêt sans automatisme ne dit rien', arrets);
  dit(e5 && e5.auto === true && !e5.cleAuto, 'S4 l’ancien `auto: true` reste lu (extension d’avant)', e5);
  const vc = ext.find((e) => e.site === 'vestiaire');
  dit(vc && vc.compte === 'vc:moncompte' && vc.raison === 'autre', 'S5 Vestiaire lu (`journal_vc_*`, compte vc:) ; un mot inconnu ⇒ « autre raison »', vc);
  dit(S.raisonAuto('sans-plancher') === 'sans_plancher' && S.raisonAuto('vinted_robot') === 'captcha' && S.raisonAuto('nimporte') === 'autre' && S.raisonAuto('') === null, 'S6 les mots des sources ramenés à UN code de la liste');
  const fav = S.evenementsJournal({ favoris: [{ compte: '123', jobs: [
    { etat: 'envoye', envoyeLe: t0, itemId: '8', auto: true },
    { etat: 'envoye', envoyeLe: t0, itemId: '9' },
    { etat: 'refuse', traiteLe: t0, itemId: '10', auto: true, raison: 'vinted_robot' },
  ] }] });
  const f8 = fav.find((e) => e.cle.item === '8'), f9 = fav.find((e) => e.cle.item === '9'), f10 = fav.find((e) => e.cle.item === '10');
  dit(f8 && f8.cleAuto === 'favoris_messages' && f9 && !f9.cleAuto && !f9.auto && f10 && f10.raison === 'captcha', 'S7 favoris : le MODE AUTO porte sa clé (et la raison d’un refus) ; SON clic n’est pas un automatisme', [f8, f9, f10]);
  const oas = S.evenementsOffresSites([{ id: 'oas_journal_' + NAV, e: [
    { t: t0, site: 'leboncoin', compte: 'lbc1', quoi: 'accepter', etat: 'fait', p: 4500, titre: 'Paire inventée' },
    { t: t0 + 1, site: 'vestiaire', compte: 'vc1', quoi: 'contrer', etat: 'ecarte', p: 3000, vers: 4000, raison: 'plafond', titre: 'Autre paire' },
    { t: t0 + 2, site: 'leboncoin', compte: 'lbc1', quoi: 'accepter', etat: 'note', p: 4500 },
  ] }]);
  dit(oas.length === 2 && oas[0].cleAuto === 'offres_sites' && oas[0].prix.p === 45 && oas[1].resultat === 'saute' && !/inventée|Autre paire/.test(JSON.stringify(oas)), 'S8 offres Leboncoin / Vestiaire : clé, prix, sauté dit ; « noté » n’est pas un geste ; JAMAIS le titre', oas);
  const ret = S.evenementsJournal({ ebayRetraits: [{ compte: 'principal', items: [{ at: t0, sku: 'VRM-12' }] }] });
  dit(ret[0] && ret[0].cleAuto === 'ebay_retrait', 'S9 le retrait eBay automatique porte `ebay_retrait`', ret[0]);

  const lbc = S.evenementsExtension([{ id: 'journal_lbc_moncompte_' + NAV, e: [
    { t: t0, s: 'retiree', auto: 'retirer_partout' }, { t: t0 + 1, s: 'auto_refus', auto: 'prix_baisse', raison: 'sous_plancher' }, { t: t0 + 2, s: 'auto_arret', auto: '*', raison: 'tout_arrete' }] }]);
  dit(lbc.length === 3 && lbc.every((e) => e.site === 'leboncoin' && e.compte === 'lbc:moncompte') && lbc.find((e) => e.type === 'auto_refus').resultat === 'refuse' && lbc.find((e) => e.type === 'auto_arret').cleAuto === '*',
    'S10 Leboncoin (`journal_lbc_*`) lu ; un refus de garde dit « refusé » avec sa raison ; un arrêt de tout le compte (`*`) gardé', lbc);

  // ── E. l'écran ──
  const ecran = fs.readFileSync(path.join(RACINE, 'src/automatisations/EcranAutomatismes.jsx'), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  dit(!/transition|animation|@keyframes|animate\(|requestAnimationFrame/i.test(ecran), 'E1 aucune animation sur l’écran');
  const enDur = (ecran.replace(/=>|>=|\s>\s/g, ' ').match(/>\s*[A-Za-zÀ-ÿ][^<>{}]{2,}</g) || []).filter((x) => !/^>\s*$/.test(x));
  dit(!enDur.length, 'E2 aucun texte visible en dur (tout passe par tr())', enDur);
  dit(/import\('\.\.\/ecrans\/Reglages\.jsx'\)[\s\S]*JournalVrm/.test(ecran) && /<JournalVrm auto=\{ouvert\}/.test(ecran), 'E3 le journal filtré est LE journal (`JournalVrm` de Réglages), pas un second');
  const reglages = fs.readFileSync(path.join(RACINE, 'src/ecrans/Reglages.jsx'), 'utf8');
  dit(/export function JournalVrm\(\{ auto = null \}/.test(reglages) && /filtrerJournal\(tousEv, \{ compte, type, auto \}\)/.test(reglages), 'E4 `JournalVrm` filtre sur la clé de l’automatisme');

  console.log(`\n${ok} ✅ · ${ko} ❌${MUT ? ' (mutation ' + MUT + ')' : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });
