#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT DES GROUPES « PRO » — les règles pures et la VRAIE route (1er déc. 2026)
//  node scripts/audit-groupes-pro.cjs            (le contrôle)
//  node scripts/audit-groupes-pro.cjs --prouve   (chaque règle réaffaiblie ⇒ ROUGE)
//  Exécute src/communaute/groupesPro.js (classer, valeurDe, perfPartage, analysesPartage,
//  erreurChamp) et api/_lib/groupesPro.js (route, effacement) avec un faux PostgREST.
//  Chiffres INVENTÉS, recalculés à la main dans ce fichier.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const { spawnSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const REGLES = path.join(RACINE, 'src/communaute/groupesPro.js');
const ROUTE = path.join(RACINE, 'api/_lib/groupesPro.js');
const args = process.argv.slice(2);
const MUTATION = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
const remplace = (s, a, b, n) => { const k = s.split(a).length - 1; if (k !== 1) throw new Error('ancre introuvable ' + n + ' (' + k + ')'); return s.split(a).join(b); };
const MUTATIONS = {
  'pas-su-zero': { f: REGLES, m: (s) => remplace(s, "    if (l.ventes == null || e === 'pas-su') return { valeur: null, partiel: false, raison: 'pas-su' };", "    if (e === 'pas-su') return { valeur: 0, partiel: false, raison: '' };", 'psz') },
  'jamais-partiel': { f: REGLES, m: (s) => remplace(s, "  if (t < P.fin && maintenant - t > FRAIS_H) return 'partiel';", '', 'jp') },
  'benefice-sans-cout': { f: REGLES, m: (s) => remplace(s, "    if (!(p[0] > 0)) return { valeur: null, partiel: false, raison: 'cout' };", '', 'bsc') },
  'vitesse-decroissante': { f: REGLES, m: (s) => remplace(s, "  const asc = m === 'vitesse';", '  const asc = false;', 'vd') },
  'rang-dense': { f: REGLES, m: (s) => remplace(s, 'rang = i + 1;', 'rang += 1;', 'rd') },
  'demande-partage-chiffres': { f: ROUTE, m: (s) => remplace(s, "const p = c.partage == null ? 'rien' : String(c.partage);", "const p = c.partage == null ? 'chiffres' : String(c.partage);", 'dpc') },
  'vitrine-vrai-par-defaut': { f: ROUTE, m: (s) => remplace(s, 'p_classement: c.classement === true,', 'p_classement: c.classement !== false,', 'vvd') },
  'absent-vide': { f: ROUTE, m: (s) => remplace(s, "    if (r.etat === 'absent') return nonInstalle();\n    if (r.etat !== 'ok') return pasSu();\n    const d = objet(r.data);", "    if (r.etat === 'absent') return dire(200, { ok: true, pro: { equipe: [], rejoints: [], niveau: 0 } });\n    if (r.etat !== 'ok') return pasSu();\n    const d = objet(r.data);", 'av') },
};
if (args.includes('--prouve')) {
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + nom], { encoding: 'utf8' });
    const n = (r.stdout.match(/^❌ /gm) || []).length, saute = /ancre introuvable|NON exécuté/.test(r.stdout + r.stderr);
    const bon = r.status !== 0 && n > 0 && !saute; if (bon) rouges++;
    console.log(`${bon ? '✅' : '❌'} mutation « ${nom} » → ${bon ? n + ' rouge(s)' : saute ? 'ancre introuvable' : 'RESTE VERTE'}`);
  }
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + (e && e.stack || e)); } };

// Une mutation s'écrit dans une COPIE posée à côté du fichier (mêmes imports relatifs), effacée à la fin.
const CHEMINS = { [REGLES]: REGLES, [ROUTE]: ROUTE };
const COPIES = [];
if (MUTATION) { const m = MUTATIONS[MUTATION]; if (!m) { console.log('❌ mutation inconnue — NON exécuté'); process.exit(1); }
  let t; try { t = m.m(fs.readFileSync(m.f, 'utf8')); } catch (e) { console.log('❌ ' + e.message); process.exit(1); }
  const c = m.f.replace(/\.js$/, `.mutation-${process.pid}.js`); fs.writeFileSync(c, t); COPIES.push(c); CHEMINS[m.f] = c; console.log(`(mutation « ${MUTATION} »)`); }
process.on('exit', () => { for (const c of COPIES) try { fs.rmSync(c, { force: true }); } catch (_) {} });

let BASE = { installe: true, appels: [] };
global.fetch = async (url, o = {}) => {
  const m = /\/rest\/v1\/rpc\/([a-z_]+)/.exec(String(url));
  if (!m) return new Response('[]', { status: 200 });
  const fn = m[1], a = o.body ? JSON.parse(o.body) : {};
  BASE.appels.push({ fn, a, auth: (o.headers || {}).Authorization || (o.headers || {}).authorization || '' });
  if (!BASE.installe) return new Response(JSON.stringify({ code: 'PGRST202' }), { status: 404 });
  const rep = { vrm_accomp_pro_lire: { acces: true, equipe: [], rejoints: [], niveau: 0, analyses: false, publie: null }, vrm_accomp_pro_effacer: 4 }[fn];
  return new Response(JSON.stringify(rep === undefined ? { ok: true } : rep), { status: 200 });
};

(async () => {
  process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://banc.supabase.co';
  process.env.VITE_SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://banc.supabase.co';
  const R = await import('file://' + CHEMINS[REGLES]);
  const API = await import('file://' + CHEMINS[ROUTE]);
  const T = new Date(2026, 10, 20, 12, 0, 0).getTime();   // 20 nov. 2026, midi (inventé)
  const P = R.periodeDe('mois', T);

  await essaie('périodes', () => {
    dit(P.cle === '2026-11' && P.debut === new Date(2026, 10, 1).getTime() && P.fin === new Date(2026, 11, 1).getTime(), 'le mois en cours : clé et bornes');
    const S = R.periodeDe('semaine', T);
    dit(S.cle === '2026-W47' && new Date(S.debut).getDay() === 1 && S.fin - S.debut === 7 * 86400000, 'la semaine ISO : W47, du lundi, 7 jours', JSON.stringify(S));
    dit(R.periodeDe('annee', T).cle === '2026', "l'année");
  });

  await essaie('valeurs : pas su, partiel, couverture', () => {
    dit(R.valeurDe({ ventes: null, at: T }, 'ventes', P, T).valeur === null, 'moitié « ventes » pas connue ⇒ null (jamais 0)');
    dit(R.valeurDe({ ventes: 4, at: new Date(2026, 9, 30).getTime() }, 'ventes', P, T).valeur === null, 'publié AVANT le début du mois ⇒ pas su');
    const p = R.valeurDe({ ventes: 4, at: T - 3 * 86400000 }, 'ventes', P, T);
    dit(p.valeur === 4 && p.partiel === true, 'publié il y a 3 jours, mois pas fini ⇒ « au moins » 4', JSON.stringify(p));
    dit(R.valeurDe({ ventes: 4, at: T - 3600000 }, 'ventes', P, T).partiel === false, 'publié il y a 1 h ⇒ à jour');
    dit(R.valeurDe({ ventes: 0, ca: 0, at: T }, 'ventes', P, T).valeur === 0, '0 publié et récent = 0 CONNU');
    const b = R.valeurDe({ ventes: 12, at: T, perf: [8, 40000, 25000, 0, 0], perf_at: T }, 'benefice', P, T);
    dit(b.valeur === 150 && b.couverture.connues === 8 && b.couverture.sur === 12, 'bénéfice = (400 € − 250 €) sur 8 ventes de 12 = 150 € (à la main)', JSON.stringify(b));
    dit(R.valeurDe({ ventes: 3, at: T, perf: [0, 0, 0, 5, 40], perf_at: T }, 'benefice', P, T).raison === 'cout', 'aucun prix d’achat connu ⇒ pas de bénéfice (raison « cout »), jamais 0 €');
    dit(R.valeurDe({ perf: [1, 1, 1, 2, 40], perf_at: T }, 'vitesse', P, T).raison === 'peu', 'vitesse : 2 ventes datées ⇒ pas classée');
    dit(R.valeurDe({ perf: [1, 1, 1, 3, 45], perf_at: T }, 'vitesse', P, T).valeur === 4.5, 'vitesse : 45 dixièmes ⇒ 4,5 j');
  });

  await essaie('classer', () => {
    const L = [{ id: 'a', nom: 'Zoé', ventes: 5, at: T }, { id: 'b', nom: 'Ali', ventes: 9, at: T }, { id: 'c', nom: 'Bea', ventes: 5, at: T }, { id: 'd', nom: 'Dan', ventes: null, at: T }, { id: 'e', nom: 'Eve', ventes: 2, at: T }];
    const C = R.classer(L, 'ventes', P, T);
    dit(C.classes.map((x) => x.nom + x.rang).join() === 'Ali1,Bea2,Zoé2,Eve4', 'rang de compétition : 9, 5, 5, 2 ⇒ 1, 2, 2, 4 (ex aequo par le nom)', C.classes.map((x) => x.nom + x.rang).join());
    dit(C.horsClasse.length === 1 && C.horsClasse[0].nom === 'Dan' && C.horsClasse[0].raison === 'pas-su', 'pas su : hors classement, avec sa raison');
    dit(R.podium(C).map((x) => x.nom).join() === 'Ali,Bea,Zoé', 'le podium : les rangs 1 à 3');
    const V = R.classer([{ id: 'a', nom: 'A', perf: [1, 1, 1, 5, 80], perf_at: T }, { id: 'b', nom: 'B', perf: [1, 1, 1, 5, 20], perf_at: T }], 'vitesse', P, T);
    dit(V.classes[0].nom === 'B', 'vitesse : le plus court délai est 1er');
    const ordre = R.classer(L.slice().reverse(), 'ventes', P, T).classes.map((x) => x.id).join();
    dit(ordre === C.classes.map((x) => x.id).join(), "l'ordre ne dépend pas de l'ordre d'arrivée");
  });

  await essaie('ce que publie le membre', () => {
    const benef = { jours: { '2026-11-17': [3, 30000, 0, 2, 9000, 20000], '2026-11-18': [1, 5000, 0, 0, 0, 0], '2026-10-02': [2, 9000, 0, 2, 4000, 9000] } };
    const ts = (j, h = 12) => new Date(2026, 10, j, h).getTime();
    const releve = { v: 1, l: [[ts(17), 30, 'nike', 'Nike', 'nike|dunk low', 'Nike Dunk Low', 12000], [ts(18), 50, 'nike', 'Nike', '', '', 8000], [ts(18), null, '', '', '', '', 4000], [ts(17), 90, 'asics', 'Asics', '', '', 6000]] };
    const p = R.perfPartage({ benef, releve, maintenant: T });
    dit(JSON.stringify(p.mois['2026-11']) === JSON.stringify([2, 20000, 9000, 3, 50]), 'perf de novembre : 2 ventes au coût connu, 200 € vendus, 90 € de coût, 3 délais (3 ; 5 ; 9 j) médiane 5,0 j', JSON.stringify(p.mois['2026-11']));
    dit(JSON.stringify(p.mois['2026-10']) === JSON.stringify([2, 9000, 4000, 0, 0]), 'octobre : coût connu, aucun délai (0 vente datée : sa case le dit)');
    dit(JSON.stringify(p.annees['2026']) === JSON.stringify([4, 29000, 13000, 3, 50]), "l'année : la somme, et la médiane de TOUS les délais de l'année");
    dit(JSON.stringify(p.semaines['2026-W47']) === JSON.stringify([2, 20000, 9000, 3, 50]), 'la semaine du 16 nov. (W47)');
    const a = R.analysesPartage({ releve, maintenant: T });
    dit(a.l.length === 4 && a.l[0][0] === Math.floor(ts(17) / 86400000) && a.l[0][5] === 12000 && a.l[2][6] === null, 'analyses : jour, marque, modèle, prix, délai (null gardé null)');
    dit(!JSON.stringify(a).match(/compte|titre/i), 'analyses : ni compte ni titre');
    dit(R.perfPartage({ maintenant: T }) === null && R.analysesPartage({ maintenant: T }) === null, 'rien lu ⇒ null (pas un objet vide)');
    const rg = R.releveGroupe([{ ts: ts(17), eur: 120, marqueLue: 'Nike', modele: { cle: 'nike|dunk low', nom: 'Nike Dunk Low' }, enLigne: ts(14) }, { ts: ts(17), eur: null }]);
    dit(rg.l.length === 1 && rg.l[0][1] === 30 && rg.l[0][2] === 'nike' && rg.l[0][6] === 12000, 'le relevé du groupe : délai 3,0 j, marque lue, prix en centimes ; un prix illisible écarté');
  });

  await essaie('validation des champs', () => {
    dit(R.erreurChamp('nom', '') === 'requis' && R.erreurChamp('nom', 'A') === 'court' && R.erreurChamp('nom', 'x'.repeat(61)) === 'long' && R.erreurChamp('nom', 'a@b') === 'caracteres', 'le nom : requis, 2 à 60, sans @');
    dit(R.erreurChamp('regles', '') === '' && R.erreurChamp('regles', '<script>') === 'chevrons', 'les règles : facultatives, sans < >');
  });

  const appeler = async (corps) => {
    const res = { code: 200, corps: null, status(n) { this.code = n; return this; }, json(x) { this.corps = x; return this; } };
    await API.routeGroupesPro({ method: 'POST' }, res, { corps, qui: { Authorization: 'Bearer jeton-appelant', apikey: 'anon' }, action: corps.action });
    return res;
  };
  await essaie('la route', async () => {
    BASE = { installe: false, appels: [] };
    let r = await appeler({ action: 'pro-lire' });
    dit(r.code === 503 && r.corps.erreur === 'non-installe', '051 absente ⇒ 503 « non-installe » (l’écran garde l’ancien parcours), jamais une liste vide', JSON.stringify(r.corps));
    BASE = { installe: true, appels: [] };
    r = await appeler({ action: 'pro-demander', code: 'abcd-2345', nom: 'Bea' });
    dit(r.code === 200 && BASE.appels[0].a.p_partage === 'rien' && BASE.appels[0].a.p_code === 'ABCD2345', 'demander sans partage ⇒ « rien » part à la base', JSON.stringify(BASE.appels[0]));
    dit(/jeton-appelant/.test(BASE.appels[0].auth), "le jeton de l'APPELANT part (jamais la clé de service)");
    BASE.appels = [];
    await appeler({ action: 'pro-vitrine', adhesion: '11111111-1111-1111-1111-111111111111', classement: 'oui', analyses: 1 });
    dit(BASE.appels[0] && BASE.appels[0].a.p_classement === false && BASE.appels[0].a.p_analyses === false, 'vitrine : seul un `true` explicite allume (« oui », 1 ⇒ éteint)', JSON.stringify(BASE.appels[0]));
    r = await appeler({ action: 'pro-creer', nom: 'Groupe', description: '', createur: 'Al', visibilite: 'secret', regles: '' });
    dit(r.code === 400 && r.corps.erreur === 'visibilite', 'une visibilité inconnue est refusée avant la base');
    r = await appeler({ action: 'pro-membres', groupe: '11111111-1111-1111-1111-111111111111', taille: 5000, page: -3 });
    const a = BASE.appels[BASE.appels.length - 1].a;
    dit(a.p_taille === 100 && a.p_page === 0, 'une page fait 100 au plus, jamais négative', JSON.stringify(a));
    r = await appeler({ action: 'pro-classement', groupe: '11111111-1111-1111-1111-111111111111', cle: "2026'; drop" });
    dit(r.code === 400 && r.corps.erreur === 'periode', 'une période mal formée est refusée');
    BASE = { installe: false, appels: [] };
    dit(await API.effacerGroupesPro('11111111-1111-1111-1111-111111111111', 'cle-service') === 0, '« Fermer mon compte » : 051 absente ⇒ 0 (rien à effacer)');
    BASE = { installe: true, appels: [] };
    dit(await API.effacerGroupesPro('11111111-1111-1111-1111-111111111111', 'cle-service') === 4, '« Fermer mon compte » : le nombre effacé');
  });

  console.log(`\n${ok} vert(s), ${ko} rouge(s).`);
  process.exit(ko ? 1 : 0);
})();
