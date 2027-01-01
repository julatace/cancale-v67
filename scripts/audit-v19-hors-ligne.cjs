// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA RÈGLE DU HORS LIGNE (31 déc. 2026, v19 ; src/horsLigneRegle.js)
//  EXÉCUTE les vrais modules (esbuild, en mémoire) ; chaque règle est jouée aussi sur un code VOLONTAIREMENT affaibli (mutation) :
//  la mutation doit la faire tomber, sinon l'audit est rouge (un contrôle qui ne peut pas échouer est pire qu'absent, §6.1).
//  Lancer : node scripts/audit-v19-hors-ligne.cjs
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..');
const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
let ko = 0; const dit = (b, q, d) => { if (!b) ko++; console.log(`${b ? '✅' : '❌'} ${q}${d ? ' — ' + d : ''}`); };
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// Charge des modules de src/ (un seul paquet), avec un remplacement [fichier, avant, après] facultatif.
function charger(entrees, mut) {
  const src = entrees.map((e, i) => `export * as m${i} from ${JSON.stringify(path.join(R, 'src', e))};`).join('\n');
  let touche = !mut;
  return esbuild.build({ stdin: { contents: src, resolveDir: R, loader: 'js' }, bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent', loader: { '.js': 'jsx' },
    plugins: mut ? [{ name: 'mut', setup(b) { b.onLoad({ filter: new RegExp(mut[0].replace(/[.]/g, '\\.') + '$') }, (a) => { const t = fs.readFileSync(a.path, 'utf8'); if (!t.includes(mut[1])) throw new Error('mutation introuvable : ' + mut[1]); touche = true; return { contents: t.replace(mut[1], mut[2]), loader: 'jsx' }; }); } }] : [] })
    .then((o) => { if (!touche) throw new Error('mutation non appliquée'); const m = { exports: {} }; new Function('module', 'exports', 'require', o.outputFiles[0].text)(m, m.exports, require); return m.exports; });
}
class Obs { constructor(f) { this.f = f; Obs.tous.push(this); } observe() {} disconnect() { this.f = () => {}; } } Obs.tous = [];
const bouger = () => Obs.tous.forEach((o) => o.f());

const REGLES = {
  // 3. L'écran vrai ne prend la place que POSÉ : ni pendant une lecture, ni pendant qu'il change, ni avec du gris.
  async calme(M) {
    const { quandCalme, lectureCommence } = M.m0; const vu = [];
    const fin = lectureCommence(); let a = 0; quandCalme({}, () => { a++; }, { calmeMs: 20, plafondMs: 5000, Observateur: Obs });
    await dormir(60); if (a) vu.push('ouvert pendant une lecture'); fin(); await dormir(60); if (a !== 1) vu.push('jamais ouvert, ou ouvert deux fois : ' + a);
    let b = 0; quandCalme({}, () => { b++; }, { calmeMs: 40, plafondMs: 5000, Observateur: Obs });
    for (let i = 0; i < 6; i++) { await dormir(15); bouger(); } if (b) vu.push('ouvert pendant qu’il change'); await dormir(90); if (b !== 1) vu.push('pas ouvert une fois calme');
    let c = 0, gris = true; quandCalme({}, () => { c++; }, { calmeMs: 15, plafondMs: 5000, pret: () => !gris, Observateur: Obs }); await dormir(60); if (c) vu.push('ouvert sur du gris'); gris = false; await dormir(50); if (c !== 1) vu.push('gris parti, pas ouvert');
    let d = 0; quandCalme({}, () => { d++; }, { calmeMs: 15, plafondMs: 70, pret: () => false, Observateur: Obs }); await dormir(120); if (d !== 1) vu.push('aucun plafond');
    return vu;
  },
  // 4. L'heure : la plus ancienne des captures, jamais celle d'un autre compte, jamais dans le futur.
  async heure(M) {
    const { vuHorsLigne } = M.m0; const now = Date.parse('2026-12-31T15:00:00'); const vu = [];
    const ls = (o) => ({ getItem: (k) => (o[k] ? JSON.stringify(o[k]) : null) });
    const v = vuHorsLigne('A', ls({ vrm_vu_nuage: { uid: 'A', at: now - 3600e3 }, vrm_copies_vu: { uid: 'A', at: now - 7200e3 } }), now); if (!v || v.at !== now - 7200e3) vu.push('pas la plus ancienne');
    if (vuHorsLigne('A', ls({ vrm_vu_nuage: { uid: 'B', at: now - 10 } }), now) !== null) vu.push('l’heure d’un autre compte');
    if (vuHorsLigne('A', ls({ vrm_vu_nuage: { uid: 'A', at: now + 9e6 } }), now) !== null) vu.push('une heure future');
    const w = vuHorsLigne('A', ls({ vrm_vu_nuage: { uid: 'A', at: now - 26 * 3600e3 } }), now); if (!w || w.aujourdhui) vu.push('hier dit « aujourd’hui »');
    return vu;
  },
  // 2. Hors ligne, rien ne part à la base sauf la sonde (vide) ; une lecture gardée est servie à SON vendeur ; une écriture est refusée.
  async garde(M) {
    const { creerGardeHorsLigne, REQUETE_SONDE_BASE } = M.m1; const vu = [], parti = []; const B = 'https://base.exemple';
    const mem = { estLectureBase: (u, m) => m === 'GET' && u.startsWith(B + '/rest/v1/'), uidDeRequete: () => 'A', reponseGardee: async ({ uid, url }) => (uid === 'A' && /connue/.test(url) ? 'gardée' : null), garderReponse() {} };
    const f = creerGardeHorsLigne((u, i) => { parti.push(((i && i.method) || 'GET') + ' ' + u); return Promise.resolve({ ok: true, clone() { return this; } }); }, B, () => true, 'https://app.exemple', mem);
    if (await f(B + '/rest/v1/connue') !== 'gardée') vu.push('la dernière réponse n’est pas servie');
    if (await f(B + '/rest/v1/jamais').then(() => 'ok', () => 'refus') !== 'refus') vu.push('« jamais lu » n’est pas « pas su »');
    for (const m of ['POST', 'PATCH', 'DELETE']) if (await f(B + REQUETE_SONDE_BASE, { method: m }).then(() => 'ok', () => 'refus') !== 'refus') vu.push(m + ' est parti');
    if (parti.length) vu.push('parti : ' + parti.join(', '));
    await f(B + REQUETE_SONDE_BASE); if (parti.length !== 1) vu.push('la sonde ne passe pas');
    await dormir(5); if (M.m0.lecturesEnVol() !== 0) vu.push('une lecture servie reste comptée en vol');
    return vu;
  },
  // 2 bis. Ce que VRM recopie seul n'est pas un geste ; le N° et le prix mini, si.
  async gestes(M) {
    const { differences } = M.m2; const vu = []; const K = 'vinted_annonce_numeros';
    const n = differences(K, { 1: { numero: '7' } }, { 1: { numero: '7', photoK: 'x', photo: 'u', title: 't', price: 3, accountId: 9 } }).length; if (n) vu.push(n + ' gestes inventés');
    if (differences(K, { 1: { numero: '7' } }, { 1: { numero: '8', photoK: 'x' } }).length !== 1) vu.push('un N° changé n’est plus un geste');
    if (differences('vrm_vc_liens', { 1: { a: 1 } }, { 1: { a: 1, title: 't' } }).length !== 1) vu.push('la règle déborde sur une autre clé');
    return vu;
  },
  // 2 ter. Un geste vers un site est éteint hors ligne, avec SA raison, avant toute autre ; en ligne, la raison d'avant revient.
  async agir(M) {
    const { peutAgir } = M.m4; const vu = []; const q = { site: 'ebay', compte: 'x', geste: 'x' };
    const h = peutAgir({ horsLigne: true, ebay: { x: true } }, q); if (h.ok || h.raison !== 'hors-ligne') vu.push('hors ligne : ' + JSON.stringify(h).slice(0, 80));
    if (peutAgir({ horsLigne: false, ebay: { x: true } }, q).raison === 'hors-ligne') vu.push('éteint en ligne'); return vu;
  },
  // 4 bis. Plusieurs demandes, UNE phrase : les 255 ensembles d'états possibles, dans les deux ordres d'arrivée, puis au départ de chacune.
  async ligne(M) {
    const L = M.m5, P = ['hors', 'envoi', 'attente', 'enattente', 'envoyes', 'enregistre', 'trancher', 'peine'], vu = [];
    for (let m = 1; m < 1 << P.length; m++) for (const sens of [1, -1]) {
      const la = P.filter((_, i) => m & (1 << i)), arrivee = sens > 0 ? la : la.slice().reverse();
      arrivee.forEach((e) => L.demander(e, e));
      for (let i = 0; i < la.length; i++) { if (L.ligneElue() !== la[i]) vu.push(la.slice(i).join('+') + ' : ' + L.ligneElue()); L.retirer(la[i]); }
      if (L.ligneElue() !== null) vu.push('une ligne reste après le départ de toutes');
    }
    L.demander('x', 'inconnu'); if (L.ligneElue() !== null) vu.push('un état inconnu parle'); L.retirer('x');
    L.demander('a', 'peine'); L.demander('b', 'peine'); if (L.ligneElue() !== 'a') vu.push('deux demandes égales : la seconde prend la place'); L.retirer('a'); L.retirer('b');
    return vu.slice(0, 3);
  },
  // 6. Une réponse encore en route à la déconnexion n'est plus rangée.
  async epoque(M) {
    const { garderReponse, effacerLectures } = M.m3; const vu = []; let finir; const corps = new Promise((r) => { finir = r; });
    const rep = { ok: true, status: 200, headers: { get: () => '' }, text: () => corps };
    const p = garderReponse({ uid: 'A', url: 'u', entetes: {}, reponse: rep }); await effacerLectures(); finir('[]'); if (await p !== false) vu.push('rangée après la déconnexion');
    if (await garderReponse({ uid: 'A', url: 'u', entetes: {}, reponse: { ...rep, text: async () => '[]' } }) !== true) vu.push('plus rien ne se range ensuite');
    return vu;
  },
};
const MUTATIONS = [
  ['calme', 'horsLigneRegle.js', "enVol > 0 || !pret(el)", "!pret(el)", 'les lectures en vol ne comptent plus'],
  ['calme', 'horsLigneRegle.js', "enVol > 0 || !pret(el)", "enVol > 0", 'le gris ne retient plus'],
  ['calme', 'horsLigneRegle.js', "const bouge = () => { if (fini) return; n++; clearTimeout(t); t = setTimeout(voir, calmeMs); };", "let une = 0; const bouge = () => { if (fini || une++) return; t = setTimeout(voir, calmeMs); };", 'un changement ne relance plus l’attente'],
  ['calme', 'horsLigneRegle.js', "const borne = setTimeout(conclure, plafondMs);", "const borne = 0;", 'plus de plafond'],
  ['heure', 'horsLigneRegle.js', "Math.min(...ts)", "Math.max(...ts)", 'l’heure la plus fraîche'],
  ['heure', 'horsLigneRegle.js', "o.uid === uid && ", "", 'l’heure de n’importe qui'],
  ['garde', 'porteHorsLigne.js', "if (b && u === b + REQUETE_SONDE_BASE) return m === 'GET';", "if (b && u === b + REQUETE_SONDE_BASE) return true;", 'la sonde laisse écrire'],
  ['garde', 'porteHorsLigne.js', "finie(); if (r) return r;", "if (r) return r;", 'la lecture servie reste en vol'],
  ['gestes', 'gestesHorsLigne.js', "'photo', 'photoK', 'title'", "'photo', 'title'", 'photoK redevient un geste'],
  ['gestes', 'gestesHorsLigne.js', "k === 'vinted_annonce_numeros' && CHAMPS", "CHAMPS", 'la règle déborde'],
  ['agir', 'peutAgir.js', "if (F.horsLigne === true) return non('hors-ligne', base);", '', 'le bouton reste allumé hors ligne'],
  ['ligne', 'ligneReseauRegle.js', "r >= 0 && r < rang", "r >= 0", 'la dernière venue parle'],
  ['ligne', 'ligneReseauRegle.js', "'hors', 'envoi'", "'envoi', 'hors'", 'l’envoi passe devant « Hors ligne »'],
  ['ligne', 'ligneReseauRegle.js', "demandes.delete(id); juger();", "demandes.delete(id);", 'une demande partie garde la place'],
  ['epoque', 'memoireLectures.js', "if (epoque !== _epoque) return false;", "", 'rien n’arrête une réponse en route'],
];
// Ce qui se lit dans la source : un seul endroit par notion.
function source() {
  const app = sansCom(lire('src/App.jsx')), att = sansCom(lire('src/AttenteEcran.jsx')), porte = sansCom(lire('src/PorteConfidentialite.jsx')), copie = sansCom(lire('src/copieEcran.js')), vue = sansCom(lire('src/CopieEcran.jsx'));
  dit(/quandCalme\(/.test(att) && !/quandCalme\(/.test(app), 'S1 un seul endroit décide que l’écran vrai prend la place (AttenteEcran)');
  // S2 (1er janv. 2027) : autant d'appels qu'on veut dans l'app, mais une seule ligne VISIBLE — le composant ne rend rien s'il n'est pas l'élu
  // (règle R ligne ; rendu réel : scripts/bancs/ligne-reseau-unique.cjs). Avant l'app, la copie n'en a qu'une, et elle seule passe outre.
  const comp = sansCom(lire('src/LigneReseau.jsx'));
  const s2 = (c, a, v) => /montree = dansLaCopie \|\| elue === moi;/.test(c) && /if \(!montree \|\| typeof document/.test(c) && (c.match(/className="vrm-lr"/g) || []).length === 1
    && !/className="vrm-lr"/.test(a + v) && !/<LigneReseau[^>]*dansLaCopie/.test(a) && (v.match(/<LigneReseau\b/g) || []).length === 1 && /<LigneReseau dansLaCopie/.test(v);
  dit(s2(comp, app, vue), 'S2 la mention : une seule ligne visible dans l’app, la même avant elle (la copie)');
  dit(!s2(comp.replace('!montree || ', ''), app, vue) && !s2(comp, app.replace('<LigneReseau ', '<LigneReseau dansLaCopie '), vue), 'mutation « une ligne non élue s’affiche, ou passe outre » : S2 tombe');
  dit(!/setMontage/.test(porte) && !/etaitHorsLigne/.test(app), 'S3 le retour ne remonte ni ne recharge l’écran');
  dit(/st === 'synced' && AUTH\.user\?\.id && !horsLigneMaintenant\(\)/.test(app), 'S4 une lecture servie par l’appareil ne rajeunit jamais l’heure des données');
  dit(/vrm-esp-bandeau/.test(copie), 'S5 la barre du site est dans la copie (le titre ne saute plus)');
  for (const f of ['effacerLectures', 'effacerCopies', 'effacerCopiesEcrans', 'effacerCoffre']) dit(new RegExp(f + '\\(').test(app.slice(app.indexOf('const wipeLocalData'), app.indexOf('const OWNER_MARK'))), `S6 la déconnexion appelle ${f}`);
}
(async () => {
  const E = ['horsLigneRegle.js', 'porteHorsLigne.js', 'gestesHorsLigne.js', 'memoireLectures.js', 'agir/peutAgir.js', 'ligneReseauRegle.js'];
  const bon = await charger(E);
  for (const [n, f] of Object.entries(REGLES)) { const v = await f(bon); dit(!v.length, `R ${n}`, v.join(' ; ')); }
  for (const [n, fic, a, b, quoi] of MUTATIONS) { let v; try { v = await REGLES[n](await charger(E, [fic, a, b])); } catch (e) { dit(false, `mutation « ${quoi} »`, String(e.message).slice(0, 120)); continue; } dit(v.length > 0, `mutation « ${quoi} » : ${n} tombe`, v[0] || 'le contrôle ne la voit pas'); }
  source();
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ la règle du hors ligne tient'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌', e); process.exit(1); });
