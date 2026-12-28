// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LES CHIFFRES D'ACTIVITÉ, UNE RÈGLE PAR NOTION (28 déc., lot attribution)
//  Julien : « bien faire les distinctions entre chaque chiffre, hyper cohérent : messages aux favoris, républications,
//  délais avant la vente, ventes générées par les messages aux favoris envoyés par VRM — tout doit être bien calculé. »
//
//  UN jeu SYNTHÉTIQUE (le dépôt est public : aucune donnée réelle) passé à CHAQUE endroit qui calcule « vente obtenue
//  par un message aux favoris », et chacun doit rendre la MÊME réponse :
//    · src/favorisVentes.js `attribuerVentesFavoris` (Statistiques › Pilotage, bilan du mois, panneau de l'extension) ;
//    · src/statsVendeur.js `ventesApresFavoris` (Mes chiffres) ;
//    · src/bilanSemaine.js `bilanSemaine` (le bilan de la semaine, app ET extension) ;
//    · src/favorisParcours.js `achatsApresMessage` (l'historique des envois) ;
//    · src/favorisPerso.js `statsVersionsFavoris` (les versions du message, extension) ;
//    · api/_lib/usage-pilotage.js `conversionFavoris` (le pilotage serveur).
//  LA règle : la MÊME annonce (n° d'annonce), vendue (vente PROUVÉE, une annulée n'en est pas une) à la MÊME personne
//  (n° de l'acheteur lu = n° du destinataire du message), APRÈS le message et au plus 14 jours après. Jamais par titre.
//  Acheteur pas lu d'un côté ⇒ jamais comptée, nommée « à vérifier » (le « au moins »).
//
//  Le jeu : 50 annonces au MÊME titre ; trois ventes qui reviennent à un message (3, 5 et 7 jours) ; une vendue à un
//  AUTRE acheteur ; un destinataire qui a acheté une AUTRE annonce (même titre) ; une vente ANNULÉE ; une vente 20 jours
//  après ; un destinataire pas lu ; un acheteur pas lu ; une REPUBLICATION vendue ensuite.
//  Attendu partout : 3 ventes obtenues, 2 à vérifier, délai médian message → vente 5 j.
//  Et le délai avant la vente : médiane depuis l'annonce ACTUELLE, et depuis la 1re mise en ligne par la chaîne de
//  republications (identité seule).
//
//  `--prouve` : chaque mutation (une règle réaffaiblie, une copie qui diverge) rend l'audit rouge.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');

// Les fichiers lus, copiés (avec ce qu'ils importent) dans un dossier temporaire : une mutation n'écrit jamais dans le dépôt.
const ENTREES = ['src/favorisVentes.js', 'src/statsVendeur.js', 'src/bilanSemaine.js', 'src/favorisParcours.js', 'src/favorisPerso.js', 'api/_lib/usage-pilotage.js'];
const MUTATIONS = {
  // Statistiques › Pilotage : la vente d'une autre personne attribuée au message.
  fv_autre_acheteur: ['src/favorisVentes.js', 'if (fvId(e.a) !== ach) continue;', ''],
  // Le « à vérifier » oublié : une vente dont l'acheteur n'est pas lu entre dans la répartition comme « sans contact ».
  fv_a_verifier: ['src/favorisVentes.js', 'if (!e && fvAVerifier(v, E)) { aVerifier += 1; continue; }', ''],
  // Mes chiffres : le jumeau retombe sur « la même annonce, n'importe quel acheteur ».
  sv_par_annonce: ['src/statsVendeur.js', 'const e = fvEnvoiDeVente(v, E);', "const e = E.filter((x) => String(x.i) === String(v.item) && Number(x.t) <= v.ts).sort((p, q) => q.t - p.t)[0] || null;"],
  // Le bilan de la semaine sans la personne.
  bs_sans_personne: ['src/bilanSemaine.js', '&& bsId(e.a) === ach && avant(e.t, ts)', '&& avant(e.t, ts)'],
  // L'historique sans fenêtre (un message de mars « fait » une vente de novembre).
  hist_sans_fenetre: ['src/favorisParcours.js', '&& at - x.envoyeLe <= FV_JOURS * 864e5', ''],
  // Les versions du message sans la personne.
  fp_sans_personne: ['src/favorisPerso.js', 'if (ach && dest && ach === dest) s.vendus++;', 's.vendus++;'],
  // Le pilotage serveur revenu à 30 jours, puis sans la personne.
  srv_fenetre_30: ['api/_lib/usage-pilotage.js', 'export const FENETRE_VENTE_JOURS = FV_JOURS;', 'export const FENETRE_VENTE_JOURS = 30;'],
  srv_sans_personne: ['api/_lib/usage-pilotage.js', 'm.qui && v.by && m.qui === v.by && v.d >= m.at', 'v.d >= m.at'],
  // Une annulée comptée vendue.
  srv_annulee: ['api/_lib/usage-pilotage.js', "|| classifyOrderStatus(titre) === 'cancelled'", ''],
  // Le délai depuis la 1re mise en ligne qui ne remonte plus la chaîne (il dit la mise en ligne de la nouvelle annonce).
  premiere_sans_chaine: ['src/statsVendeur.js', 'cle = String(e.ancien); e = parNouvelle.get(cle);', 'e = null;'],
  // Une moyenne à la place de la médiane.
  premiere_moyenne: ['src/statsVendeur.js', "mediane: js.length >= MIN_CAS ? un(mediane(js)) : null };", "mediane: js.length >= MIN_CAS ? un(js.reduce((s, x) => s + x, 0) / js.length) : null };"],
  // Une copie de l'extension qui diverge de l'app.
  ext_copie: ['vinted-sync-extension/background.js', 'if (fvId(e.a) !== ach) continue;', ''],
};
const args = process.argv.slice(2);
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let rouge = false;
    try { execFileSync(process.execPath, [__filename, `--mutation=${m}`], { stdio: 'pipe', timeout: 240000 }); } catch (e) { rouge = e.status === 1; if (e.status === 2) console.log(String(e.stdout || '')); }
    console.log(`${rouge ? '✅' : '❌'} mutation ${m} ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`);
    if (!rouge) rates++;
  }
  console.log(rates ? `❌ --prouve : ${rates} mutation(s) sans effet` : `✅ --prouve : ${Object.keys(MUTATIONS).length}/${Object.keys(MUTATIONS).length} mutations vues`);
  process.exit(rates ? 1 : 0);
}
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut && !MUTATIONS[mut]) { console.log('mutation inconnue ' + mut); process.exit(2); }

// ── La copie : les entrées et tout ce qu'elles importent en relatif.
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'attr-'));
const copier = (rel, vus) => {
  if (vus.has(rel)) return; vus.add(rel);
  let s = fs.readFileSync(path.join(R, rel), 'utf8');
  if (mut && MUTATIONS[mut][0] === rel) { const [, x, y] = MUTATIONS[mut]; if (!s.includes(x)) { console.log('mutation introuvable ' + mut); process.exit(2); } s = s.replace(x, y); }
  const dest = path.join(TMP, rel); fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, s);
  for (const m of s.matchAll(/(?:^|\n)\s*(?:import|export)\s[^;]*?from\s+['"](\.{1,2}\/[^'"]+)['"]/g)) copier(path.posix.normalize(path.posix.join(path.posix.dirname(rel), m[1])), vus);
};
const vus = new Set(); for (const f of ENTREES) copier(f, vus);
fs.writeFileSync(path.join(TMP, 'package.json'), '{"type":"module"}');

let ok = 0, ko = 0;
const dit = (b, quoi, d) => { if (b) { ok++; console.log('  ✅ ' + quoi); } else { ko++; console.log('  ❌ ' + quoi + (d != null ? ' — ' + String(d).slice(0, 300) : '')); } };
const J = 864e5;

(async () => {
  const imp = (rel) => import(pathToFileURL(path.join(TMP, rel)).href);
  const FVm = await imp('src/favorisVentes.js'), SV = await imp('src/statsVendeur.js'), BSm = await imp('src/bilanSemaine.js');
  const FPa = await imp('src/favorisParcours.js'), FPe = await imp('src/favorisPerso.js'), UP = await imp('api/_lib/usage-pilotage.js');

  // ── LE JEU ───────────────────────────────────────────────────────────────────────────────────────────────────
  const MAINTENANT = new Date(2026, 11, 26, 12).getTime();          // un samedi midi
  const de = BSm.bsDebutSemaine(MAINTENANT), a = de + 7 * J;        // la semaine (lundi → lundi)
  const S = de + 1 * J + 10 * 3600e3;                               // la vente type : mardi 10 h
  const TITRE = 'Nike Air Max 90 blanche 42';                       // le MÊME titre pour les 50 annonces
  const annonces = Array.from({ length: 50 }, (_, i) => ({ item: String(1000 + i), titre: TITRE }));
  // envois : { t, i (annonce), a (destinataire), k (version), compte }
  const env = (i, a_, jAvant, extra = {}) => ({ t: S - jAvant * J, i: String(i), a: a_ == null ? '' : String(a_), k: 'v1', compte: '111', ...extra });
  const envois = [
    env(1000, 501, 3),          // A : vendue à 501, 3 j après          → compte
    env(1006, 508, 5),          // B : vendue à 508, 5 j après          → compte
    env(1007, 509, 7),          // C : vendue à 509, 7 j après          → compte
    env(1001, 502, 2),          // vendue à 777 (un AUTRE acheteur)     → jamais
    env(1002, 503, 2),          // 503 a acheté 1040 (AUTRE annonce, MÊME titre) → jamais
    env(1003, 504, 2),          // vendue à 504 mais ANNULÉE             → jamais
    env(1005, 506, 20),         // vendue à 506 20 j après              → jamais (au-delà de 14 j)
    env(1004, null, 2),         // destinataire PAS LU, vendue à 999     → à vérifier
    env(1011, 511, 2),          // vendue, acheteur PAS LU               → à vérifier
  ];
  // ventes PROUVÉES (l'annulée n'en est pas une : elle n'est dans aucune liste de ventes prouvées)
  const vente = (item, ach, plus = 0, eur = 50) => ({ item: String(item), acheteur: ach == null ? '' : String(ach), ts: S + plus, eur });
  const ventes = [
    vente(1000, 501, 0, 60), vente(1006, 508, 1000, 70), vente(1007, 509, 2000, 80),
    vente(1001, 777), vente(1040, 503), vente(1005, 506), vente(1004, 999), vente(1011, null),
    vente(2010, 600, 3000),     // la NOUVELLE annonce d'une republication (1010 → 2010)
  ];
  const annulees = [vente(1003, 504)];
  const republications = [{ t: S - 6 * J, a: '1010', b: '2010' }];
  const ATTENDU = { n: 3, aVerifier: 2, delai: 5 };

  // 0. Le jeu ne relie JAMAIS par titre : 50 annonces au même titre, une seule règle d'identité.
  dit(new Set(annonces.map((x) => x.titre)).size === 1 && annonces.length === 50, 'jeu : 50 annonces au même titre');

  // 1. Statistiques › Pilotage (et bilan du mois, panneau) — LA règle.
  const AF = FVm.attribuerVentesFavoris({ envois, ventes: ventes.map((v) => ({ item: v.item, ts: v.ts, acheteur: v.acheteur, dateSure: true, compte: '111', montant: v.eur })), de, a });
  dit(AF.attribuees.n === ATTENDU.n, `Pilotage : ${ATTENDU.n} ventes obtenues (même annonce, même personne, ≤ 14 j)`, AF.attribuees.n);
  dit(AF.aVerifier === ATTENDU.aVerifier && AF.attribuees.auMoins === true, 'Pilotage : 2 à vérifier ⇒ « au moins »', `${AF.aVerifier} ${AF.attribuees.auMoins}`);
  dit(AF.attribuees.delaiMedianJours === ATTENDU.delai, 'Pilotage : délai message → vente en MÉDIANE = 5 j', AF.attribuees.delaiMedianJours);
  dit(AF.attribuees.ca === 210, 'Pilotage : montant des ventes obtenues = 60 + 70 + 80', AF.attribuees.ca);
  dit(AF.attribuees.fenetreJours === 14, 'Pilotage : la fenêtre se dit (14 j)', AF.attribuees.fenetreJours);

  // 2. Mes chiffres.
  const arts = ventes.map((v) => ({ plateforme: 'Vinted', item: v.item, ts: v.ts, acheteur: v.acheteur, eur: v.eur }));
  const VA = SV.ventesApresFavoris({ envois, arts, de, a });
  dit(VA.n === ATTENDU.n && VA.aVerifier === ATTENDU.aVerifier && VA.auMoins === true, 'Mes chiffres : 3 ventes obtenues, 2 à vérifier', `${VA.n} ${VA.aVerifier}`);
  dit(VA.delaiMedian === ATTENDU.delai && VA.ca === 210, 'Mes chiffres : médiane 5 j, 210 €', `${VA.delaiMedian} ${VA.ca}`);
  dit(JSON.stringify(VA.ventes.map((x) => x.a.item).sort()) === JSON.stringify(['1000', '1006', '1007']), 'Mes chiffres : les MÊMES ventes que Pilotage');

  // 3. Le bilan de la semaine.
  const BS = BSm.bilanSemaine({ envois, republications, ventes: ventes.map((v) => ({ item: v.item, ts: v.ts, acheteur: v.acheteur })), maintenant: MAINTENANT });
  dit(BS.apresMessage === ATTENDU.n && BS.aVerifier === ATTENDU.aVerifier && BS.apresAuMoins === true, 'Bilan de la semaine : 3 après un message, 2 à vérifier', `${BS.apresMessage} ${BS.aVerifier}`);
  dit(BS.apresRepublication === 1 && BS.apres === 4, 'Bilan de la semaine : 1 après une republication (2010, par identité), 4 en tout', `${BS.apresRepublication} ${BS.apres}`);

  // 4. L'historique des envois (la file serveur : `id` = « annonce:personne » ; un destinataire pas lu n'y a pas d'id).
  const jobs = envois.filter((e) => e.a).map((e) => ({ id: `${e.i}:${e.a}`, etat: 'envoye', envoyeLe: e.t }));
  const H = FPa.achatsApresMessage(jobs, ventes.map((v, k) => ({ tx: 't' + k, itemId: v.item, acheteur: v.acheteur || null, at: v.ts })));
  dit(H.achats === ATTENDU.n && JSON.stringify(H.lignes.map((l) => l.itemId).sort()) === JSON.stringify(['1000', '1006', '1007']), 'Historique : les MÊMES 3 achats après un message', H.achats);
  dit(H.ventesSansAcheteur === 1, 'Historique : la vente sans acheteur lu est dite à part', H.ventesSansAcheteur);

  // 5. Les versions du message (extension) : ventes = Map annonce → date, `acheteurs` = Map annonce → acheteur.
  const Vm = new Map(ventes.map((v) => [v.item, v.ts])); Vm.acheteurs = new Map(ventes.map((v) => [v.item, v.acheteur]));
  const SVF = FPe.statsVersionsFavoris(envois, Vm).v1 || {};
  dit(SVF.vendus === ATTENDU.n && SVF.vendusAVerifier === ATTENDU.aVerifier, 'Versions du message : 3 vendus, 2 à vérifier', `${SVF.vendus} ${SVF.vendusAVerifier}`);

  // 6. Le pilotage serveur (les transactions telles que la base les projette ; l'annulée y figure, avec son état).
  const iso = (t) => new Date(t).toISOString();
  const txs = ventes.map((v) => ({ item: v.item, t: 'Commande finalisée', d: iso(v.ts), sens: 'seller', by: v.acheteur }))
    .concat(annulees.map((v) => ({ item: v.item, t: 'Annulée', d: iso(v.ts), sens: 'seller', by: v.acheteur })));
  const CF = UP.conversionFavoris(envois.map((e) => ({ item: e.i, qui: e.a, at: e.t })), txs, { maintenant: MAINTENANT + 30 * J });
  dit(CF.vendues === ATTENDU.n && CF.aVerifier === ATTENDU.aVerifier && CF.delaiMedianJours === ATTENDU.delai && CF.fenetreJours === 14, 'Pilotage serveur : 3 vendues, 2 à vérifier, médiane 5 j, 14 j', `${CF.vendues} ${CF.aVerifier} ${CF.delaiMedianJours} ${CF.fenetreJours}`);

  // 7. Une seule fenêtre partout.
  dit([FVm.FV_JOURS, BSm.BS_JOURS, FPe.FP_VENDU_JOURS, UP.FENETRE_VENTE_JOURS].every((x) => x === 14), 'une seule fenêtre : 14 j partout', [FVm.FV_JOURS, BSm.BS_JOURS, FPe.FP_VENDU_JOURS, UP.FENETRE_VENTE_JOURS].join(' '));

  // 8. L'extension exécute les MÊMES blocs (copies refabriquées, jamais à la main) et rend les mêmes chiffres.
  const bg = fs.readFileSync(path.join(R, 'vinted-sync-extension', 'background.js'), 'utf8').replace(...(mut === 'ext_copie' ? [MUTATIONS.ext_copie[1], MUTATIONS.ext_copie[2]] : ['', '']));
  const bloc = (s, n) => { const d = `// <${n}>`, f = `// </${n}>`; const i = s.indexOf(d), j = s.indexOf(f); return i >= 0 && j > i ? s.slice(i, j + f.length) : ''; };
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(bloc(bg, 'favoris-ventes-regle') + '\n' + bloc(bg, 'bilan-semaine-regle') + '\n;globalThis.__x = { attribuerVentesFavoris, bilanSemaine };', ctx);
  const AFx = ctx.__x.attribuerVentesFavoris({ envois, ventes: ventes.map((v) => ({ item: v.item, ts: v.ts, acheteur: v.acheteur, dateSure: true, compte: '111', montant: v.eur })), de, a });
  const BSx = ctx.__x.bilanSemaine({ envois, republications, ventes: ventes.map((v) => ({ item: v.item, ts: v.ts, acheteur: v.acheteur })), maintenant: MAINTENANT });
  dit(AFx.attribuees.n === ATTENDU.n && AFx.aVerifier === ATTENDU.aVerifier && AFx.attribuees.delaiMedianJours === ATTENDU.delai, 'extension : la règle du panneau rend 3 / 2 à vérifier / 5 j', `${AFx.attribuees.n} ${AFx.aVerifier}`);
  dit(BSx.apresMessage === ATTENDU.n && BSx.aVerifier === ATTENDU.aVerifier, 'extension : le bilan de la semaine rend 3 / 2 à vérifier');
  dit(bloc(bg, 'favoris-perso-regle') === bloc(fs.readFileSync(path.join(TMP, 'src/favorisPerso.js'), 'utf8'), 'favoris-perso-regle'), 'extension : la règle des versions est la copie exacte de l’app');

  // 9. Le délai avant la vente : depuis l'annonce ACTUELLE (règle `delaisPar`) et depuis la 1re mise en ligne.
  //    A, B, C mis en ligne 10, 12 et 14 j avant la vente ; 2010 republiée 6 j avant (1010 mise en ligne 34 j avant).
  const artsD = [
    { plateforme: 'Vinted', item: '1000', ts: S, enLigne: S - 10 * J, eur: 60 }, { plateforme: 'Vinted', item: '1006', ts: S, enLigne: S - 12 * J, eur: 70 },
    { plateforme: 'Vinted', item: '1007', ts: S, enLigne: S - 14 * J, eur: 80 }, { plateforme: 'Vinted', item: '2010', ts: S, enLigne: S - 6 * J, eur: 50 },
  ];
  const Rs = SV.resume(artsD);
  dit(Rs.delai.mediane === 11 && Rs.delai.k === 4, 'délai avant la vente (annonce actuelle) : médiane de 6, 10, 12, 14 = 11 j sur 4', `${Rs.delai.mediane} ${Rs.delai.k}`);
  const DP = SV.delaiDepuisPremiere(artsD, [{ item: '2010', ancien: '1010', avant: S - 34 * J }]);
  dit(DP.mediane === 13 && DP.k === 4 && DP.republiees === 1, 'délai depuis la 1re mise en ligne : médiane de 10, 12, 14, 34 = 13 j (chaîne par identité)', `${DP.mediane} ${DP.k} ${DP.republiees}`);
  // deux republications à la suite (900 → 1010 → 2010…) : la date est celle du BOUT de la chaîne.
  const artsC = ['2010', '2011', '2012'].map((item) => ({ plateforme: 'Vinted', item, ts: S, enLigne: S - 6 * J, eur: 50 }));
  const evC = [0, 1, 2].flatMap((k) => [{ item: String(2010 + k), ancien: String(1010 + k), avant: S - 20 * J }, { item: String(1010 + k), ancien: String(900 + k), avant: S - (40 + 10 * k) * J }]);
  const DP2 = SV.delaiDepuisPremiere(artsC, evC);
  dit(DP2.mediane === 50 && DP2.k === 3, 'délai depuis la 1re : deux republications remontées (40, 50, 60 j) ⇒ médiane 50 j', `${DP2.mediane} ${DP2.k}`);
  const DP1 = SV.delaiDepuisPremiere([artsD[3]], [{ item: '2010', ancien: '1010', avant: S - 34 * J }]);
  dit(DP1.k === 1 && DP1.mediane == null, 'délai depuis la 1re : moins de 3 cas ⇒ « — »');
  dit(SV.delaiDepuisPremiere(artsD, null) === null, 'délai depuis la 1re : republications pas lues ⇒ null (« — »), jamais 0');
  // une annonce au MÊME titre mais SANS lien d'identité ne prête jamais sa date
  const DP3 = SV.delaiDepuisPremiere(artsD, [{ item: '9999', ancien: '1010', avant: S - 90 * J }]);
  dit(DP3.republiees === 0 && DP3.mediane === 11, 'délai depuis la 1re : une republication d’une AUTRE annonce ne touche rien');

  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(ko ? `❌ audit-attribution-activite : ${ko} rouge(s), ${ok} vert(s)` : `✅ audit-attribution-activite : ${ok} contrôles verts`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} process.exit(1); });
