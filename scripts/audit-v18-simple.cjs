#!/usr/bin/env node
// AUDIT « PLUS SIMPLE » (27 déc., v18 — Julien : « que tout soit plus facile d'accès, beaucoup plus simple, plus compréhensible »)
// Exécute le VRAI bloc <simple-regle> du panneau (vrm-badge.js) et l'Accueil (vrm-accueil.js), données INVENTÉES :
//   A. un état vide dit ce qui se passe, une phrase, un bouton ; « pas encore lu », « pas pu lire » et « rien » restent trois états distincts ;
//   B. « Lire maintenant » passe par `relire11` (le bouton « Mis à jour ») : aucune lecture ni requête nouvelle dans le bloc ;
//   C. chercher : par mot simple (« étiquette » ⇒ Bordereaux), par N° exact, sans accents, tous les mots exigés, rien ⇒ rien ;
//   D. les raccourcis de l'Accueil ouvrent la liste FILTRÉE ; un nombre pas lu n'ouvre aucun filtre ;
//   E. les nombres des onglets : pas lu ⇒ rien, jamais un « 0 » ni un total deviné ;
//   F. premiers pas : trois étapes, « annonces lues » vient de l'heure de lecture ; le fond muet est redemandé ;
//   G. chaque page de la colonne a son « ? » et chaque réglage sa phrase, 5 langues, phrases courtes ; aucun `.click()`.
//   node scripts/audit-v18-simple.cjs [--prouve] [--arbre=DOSSIER]
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), { spawnSync } = require('child_process');
const arg = process.argv.slice(2), arbre = path.resolve((arg.find((a) => a.startsWith('--arbre=')) || '').split('=')[1] || path.join(__dirname, '..')), EXT = path.join(arbre, 'vinted-sync-extension');
const M = {
  'jamais-lu-vaut-vide': ['vrm-badge.js', "if (!v.lu && listes.plateforme === 'vinted') return pasLu12(", "if (false) return pasLu12("],
  'bouton-perdu': ['vrm-badge.js', "${boutons ? `<div class=\"vi12-b\">${boutons}</div>` : ''}", ''],
  'numero-noye': ['vrm-badge.js', "? 9 : 2; else return null;", "? 0 : 2; else return null;"],
  'raccourci-sans-filtre': ['vrm-badge.js', "venFiltre = f || 'tous'", "venFiltre = 'tous'"],
  'pas-lu-compte': ['vrm-badge.js', "l.messages && l.messages.lu && ongletListe", "l.messages && ongletListe"],
  'accueil-sans-raccourci': ['vrm-accueil.js', "v6_a_expedier: 'ventes:a_expedier', ", ''],
  'accueil-raccourci-pas-lu': ['vrm-accueil.js', "${VERS[k] && n ?", "${VERS[k] ?"],
  'lu-sans-heure': ['vrm-badge.js', "Number(listes.annonces.lu) > 0);", "true);"],
  'fond-muet': ['vrm-badge.js', "(ppEtat === null || ppEtat.ouvrir)", "(ppEtat && ppEtat.ouvrir)"],
  'phrase-perdue': ['vrm-ui.js', '    sx_p_cadence: {', '    sx_p_cadenceX: {'],
};
M['mots-pas-tous'] = ['vrm-badge.js', "? 9 : 2; else return null; }", "? 9 : 2; }"];
if (arg.includes('--prouve')) {
  let ok = 0; for (const m of Object.keys(M)) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'v18s-')), E = path.join(d, 'vinted-sync-extension'); fs.mkdirSync(E);
    for (const f of ['vrm-badge.js', 'vrm-ui.js', 'vrm-accueil.js']) { let s = fs.readFileSync(path.join(EXT, f), 'utf8'); if (M[m][0] === f) { if (s.split(M[m][1]).length !== 2) { console.log('❌ ancre ' + m); process.exit(1); } s = s.replace(M[m][1], () => M[m][2]); } fs.writeFileSync(path.join(E, f), s); }
    const r = spawnSync(process.execPath, [__filename, '--arbre=' + d], { encoding: 'utf8' }), n = (r.stdout.match(/^❌ [A-G]/gm) || []).length; fs.rmSync(d, { recursive: true, force: true });
    console.log(`${n ? '✅' : '❌'} mutation « ${m} » : ${n} rouge(s)`); if (n) ok++; }
  console.log(`${ok}/${Object.keys(M).length}`); process.exit(ok === Object.keys(M).length ? 0 : 1);
}
let ko = 0, bon = 0; const dit = (o, t, d) => { if (o) bon++; else ko++; console.log(`${o ? '✅' : '❌'} ${t}${!o && d ? ' — ' + String(d).slice(0, 300) : ''}`); };
const lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8'), B = lire('vrm-badge.js'), UI = lire('vrm-ui.js'), AC = lire('vrm-accueil.js');
const c = vm.createContext({ console, navigator: { language: 'fr-FR', languages: ['fr-FR'] }, setTimeout }); c.globalThis = c; c.window = c;
vm.runInContext(UI, c); vm.runInContext(AC, c); const U = c.VRM_UI;
const bloc = (B.match(/<simple-regle> [\s\S]*?\/\/ <\/simple-regle>/) || [''])[0];
const fn = (nom) => { const i = B.indexOf('  function ' + nom + '('); return i < 0 ? '' : B.slice(i, B.indexOf('\n  }\n', i) + 4); };
if (!bloc) { ['A états vides', 'B lire maintenant', 'C chercher', 'D raccourcis', 'E nombres', 'F premiers pas', 'G phrases'].forEach((t) => dit(false, t, 'bloc <simple-regle> absent')); console.log(`\n${bon} verts, ${ko} rouges`); process.exit(1); }
const envoi = [];
const carte = { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], classList: { contains: () => true } };
const Z = new Function('U', 'carte', 'envoi', 'K', `
  const TU = (k, v) => { if (!U.MOTS[k]) throw new Error('mot absent ' + k); return U.T(k, v); }, esc = U.esc, LISTES = null, ICO6 = {}, ico6 = (k) => '<svg data-i="' + k + '"></svg>', ombre = {}, etat = { plateforme: 'vinted' }, poserHtml = () => {};
  let listes = K.listes, achatsV = K.achatsV, ongletListe = K.onglet || 'accueil', nav9 = '', venFiltre = 'tous', venCherche = 'x', annCherche = 'x', tcGroupe = 'tout', msgCherche = '', convChoisie = '', ac9Onglet = null, relire11Vol = false, relire11Dit = '', listesErreur = '', vxPlus = false, parSous = '', autoGroupe = '', autoChoisie = '', autoDetail = false, bmBrouillon, bmConfirme, bmEtat, aide6Q = '', poses = {};
  const fsPoser = (l, s) => { poses[l] = [...s]; }, rendre = () => {}, ranger = () => {}, chargerListes = () => envoi.push('listes'), chargerAchats = () => envoi.push('achats'), relire11 = () => envoi.push('relire11'), aller9 = (k) => { ongletListe = k; }, pageMontree6 = () => true, montrer9 = () => true;
  const actif9 = () => K.actif || ongletListe, nomPage6 = (k) => k, autoItems6 = () => [{ id: 'baisse', titre: 'acx_t_baisse', sous: 'acx_c_baisse' }], AUTO_GROUPES_ORDRE6 = ['baisse'], AUTO_GROUPES6 = { baisse: ['baisse'] };
  const imprimable = (x) => x.bordereau === true, compte8 = () => 0, lectureLue9 = (g) => g.lecture && g.lecture.etat === 'lu', retirerAc9 = (gs) => gs.flatMap((g) => g.achats.filter((a) => a.etat === 'relais'));
  // ${bloc}
  ${fn('venVide12')} ${fn('attend12')}
  return { vide12, pasLu12, ko12, charge12, venVide12, attend12, trouver12, vers12, tout12, index12, aller12, aideDePage12, pages: PAGES12, etat: () => ({ venFiltre, venCherche, annCherche, tcGroupe, ac9Onglet, poses, ongletListe, autoChoisie, autoGroupe }) };`);
const neuf = (K) => Z(U, carte, envoi, K);
const L = { plateforme: 'vinted', automatisations: {}, annonces: { lu: 1, toutes: [{ id: '1', titre: 'Veste en jean brute', num: '120' }, { id: '2', titre: 'Robe 120 à fleurs', num: '7' }] }, ventes: { lu: 1, liste: [{ tx: '9', titre: 'Sac crème', num: '300', bordereau: true }] }, messages: { lu: 1, nonlus: 4, liste: [] } };
try {
  // A
  const vide = (v, K) => neuf({ listes: { plateforme: 'vinted' }, onglet: 'ventes', ...K }).venVide12(v);
  const jam = vide({ lu: 0, liste: [] }), rien = vide({ lu: 5, liste: [] }), bor = vide({ lu: 5, liste: [] }, { actif: 'bordereaux' });
  dit(/data-relire12/.test(jam) && !/data-lue/.test(jam) && /pas encore lues/.test(jam), 'A1 jamais lu : dit, avec « Lire maintenant »', jam);
  dit(/data-lue/.test(rien) && !/data-relire12/.test(rien) && /Aucune vente/.test(rien) && /data-onglet-b="annonces"/.test(rien), 'A2 lu et vide : « Aucune vente », le bouton utile', rien);
  dit(bor === rien, 'A3 (31 déc. : Bordereaux est rangé dans Ventes) l’ancien lien Bordereaux montre le même état vide que Ventes', bor);
  const z = neuf({ listes: L }), k = z.ko12('ventes', 'sx_ven_ko');
  dit(/data-relister12/.test(k) && /n’ont pas pu/.test(k) && new Set([jam, rien, k]).size === 3, 'A4 « pas pu lire » : Réessayer, distinct des deux autres', k);
  const incomplets = [jam, rien, bor, k].filter((h) => !/<b>[^<]+<\/b><p>[^<]+<\/p><div class="vi12-b"><button/.test(h)); dit(!incomplets.length, 'A5 un état vide = titre, phrase, bouton', incomplets.join(' '));
  dit(!/<div class="val gris"[^>]*>(?:Je lis|Tes (?:ventes|annonces|favoris)|Pas encore de favoris)/.test(B), 'A6 plus aucun de ces textes en français en dur');
  // B
  const sansC = bloc.replace(/^\s*\/\/.*$/gm, '');
  dit(/c\('\[data-relire12\]'\) \? relire11/.test(sansC) && !/sendMessage|fetch\(|XMLHttp|action:/.test(sansC), 'B1 « Lire maintenant » = `relire11` ; aucune requête dans le bloc');
  dit(!/\.click\(\)/.test(sansC), 'B2 aucun clic simulé');
  // C
  const t = (q) => z.trouver12({ plateforme: 'vinted' }, q);
  dit(t('étiquette')[0] && t('étiquette')[0].id === 'page:bordereaux' && t('ETIQUETTE')[0].id === 'page:bordereaux', 'C1 « étiquette » ⇒ Bordereaux, sans accents ni casse', JSON.stringify(t('étiquette')[0]));
  dit(t('code').some((x) => x.id === 'page:achats'), 'C2 « code » mène aux colis');
  dit(t('120')[0].id === 'ann:1' && t('300')[0].id === 'ven:9', 'C3 un N° tapé trouve SON article en premier', t('120').map((x) => x.id).join());
  dit(t('veste bleue').length === 0 && t('veste jean').some((x) => x.id === 'ann:1'), 'C4 tous les mots sont exigés', t('veste bleue').map((x) => x.id).join());
  dit(t('zzqq').length === 0 && t('').every((x) => x.g === 'pages') && t('').length >= 18, 'C5 rien ⇒ rien ; vide ⇒ les pages');
  z.aller12('auto:baisse'); dit(z.etat().ongletListe === 'automatisations' && z.etat().autoChoisie === 'baisse', 'C6 un réglage ouvre SA page');
  // D
  const y = neuf({ listes: L }); y.vers12('ventes:a_expedier'); y.vers12('annonces:en_vente'); y.vers12('messages:nonlu'); y.vers12('achats:retirer'); const e = y.etat();
  dit(e.venFiltre === 'a_expedier' && e.venCherche === '' && e.poses.annonces.join() === 'en_vente' && e.annCherche === '' && e.tcGroupe === 'nonlu' && e.ac9Onglet === 'retirer', 'D1 chaque raccourci pose SON filtre et efface la recherche', JSON.stringify(e));
  const page = (n) => c.VRM_ACCUEIL.page({ TU: (q, v) => U.T(q, v), esc: U.esc, d: { maintenant: Date.now(), langue: 'fr-FR', jours: 7, pro: false, nombres: { ventesJour: n, aExpedier: n, nonLus: n, enVente: n, offres: n, aRetirer: n }, ventes: n == null ? null : { liste: [], total: 0 }, afaire: { su: n != null, prets: [], sansBordereau: n || 0, offres: 0, nonLus: n || 0, aRetirer: n || 0 }, lus: [], automatisations: null }, H: { publier: true, depuis: () => '', vignette: () => '', etat: () => '' } });
  const p3 = page(3), pn = page(null), p0 = page(0);
  // (31 déc.) L'Accueil refait (a38246598b, « Aujourd'hui sans répétition ») : « à expédier », « non lus », « à retirer » ne sont plus
  //   des nombres, ce sont les cartes d'« À faire » — toute la carte ouvre SA liste filtrée (une fois chacune) ; les nombres restants
  //   (ventes du jour, en vente) ouvrent la leur. Aucune autre destination.
  const vers3 = p3.match(/data-vers12="[^"]*"/g) || [], fois = (v) => vers3.filter((x) => x === `data-vers12="${v}"`).length;
  dit(['ventes:sans_bord', 'messages:nonlu', 'achats:retirer', 'annonces:en_vente', 'ventes:tous'].every((v) => fois(v) === 1) && vers3.length === 5
    && /<button type="button" class="mz-fc" data-onglet-b="messages" data-vers12="messages:nonlu"/.test(p3) && /<button type="button" class="mz-fc" data-onglet-b="achats" data-vers12="achats:retirer"/.test(p3)
    && /data-vers12="annonces:en_vente" data-accueil="v6_en_vente"/.test(p3), 'D2 l’Accueil : nombres et cartes d’« À faire » mènent à la liste filtrée', vers3.join(' '));
  dit(!/data-vers12/.test(pn), 'D3 un nombre pas lu (« — ») ne filtre rien');
  dit(/data-mz-lance/.test(p0) && !/data-mz-lance/.test(p3) && !/data-mz-lance/.test(pn), 'D4 aucune vente LUE : « Créer une annonce » ; jamais sur un « pas su »');
  // E
  const at = (l, a) => { const w = neuf({ listes: l, achatsV: a }); return ['ventes', 'messages', 'achats'].map((q) => w.attend12(q)).join(); };
  dit(at(L, { ok: true, groupes: [{ lecture: { etat: 'lu' }, achats: [{ etat: 'relais' }, { etat: 'route' }] }] }) === '1,4,1', 'E1 bordereaux prêts (sur Ventes), non lus, colis à retirer', at(L, null));
  dit(at({ plateforme: 'vinted', messages: { lu: 0, nonlus: 4, liste: [] } }, { ok: true, groupes: [{ lecture: { etat: 'jamais' }, achats: [{ etat: 'relais' }] }] }) === '0,0,0', 'E2 pas lu ⇒ aucun nombre');
  // F
  dit(/annLues = !!\(listes && listes\.annonces && Number\(listes\.annonces\.lu\) > 0\);/.test(B) && /const BASE = \['vrm', 'vinted', 'lu'\]/.test(B), 'F1 trois étapes ; « annonces lues » = l’heure de lecture');
  dit(/ppEtat === undefined \|\| \(Date\.now\(\) - ppLuA > 15000 && \(ppEtat === null \|\| ppEtat\.ouvrir\)\)/.test(B), 'F2 le fond muet est redemandé');
  // G
  const LG = ['fr', 'en', 'es', 'it', 'de'], trous = [], longs = [];
  for (const q of z.pages) for (const s of ['sx_d_', 'sx_g_', 'sx_m_']) for (const l of LG) if (!(U.MOTS[s + q] && U.MOTS[s + q][l])) trous.push(s + q + ':' + l);
  const cles = [...new Set([...B.matchAll(/parSec6\('([a-z]+)'/g)].map((m) => m[1]))]; for (const q of cles) for (const l of LG) if (!(U.MOTS['sx_p_' + q] && U.MOTS['sx_p_' + q][l])) trous.push('sx_p_' + q + ':' + l);
  for (const [q, v] of Object.entries(U.MOTS)) if (/^sx_(?!m_)/.test(q)) for (const l of LG) if (String(v[l]).replace(/[^\p{L}\p{N}’' -]/gu, ' ').split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length > 9) longs.push(q + ':' + l);
  dit(!trous.length && cles.length >= 14, `G1 un « ? » par page (${z.pages.length}), une phrase par réglage (${cles.length}), 5 langues`, trous.join(' '));
  dit(!longs.length, 'G2 phrases courtes', longs.join(' '));
  dit(/aria-expanded="false"/.test(z.aideDePage12()) && !/data-pg12-f/.test(z.aideDePage12()), 'G3 le « ? » est fermé d’office');
} catch (e) { dit(false, 'A le bloc s’exécute', e.stack); }
console.log(`\n${bon} verts, ${ko} rouges`); process.exit(ko ? 1 : 0);
