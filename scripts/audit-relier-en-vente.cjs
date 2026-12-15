// ════════════════════════════════════════════════════════════════════════════
//  RELIER : D'ABORD LES ARTICLES EN VENTE (15 déc. 2026, lot relier-en-vente)
//
//  Julien : « quand je relie un article, une annonce en ligne à une autre annonce, en règle générale, elle n'est pas
//  vendue. Donc, essaye de me proposer que des articles qui sont en vente. Ou alors, tu me fais un vendu et en vente.
//  Et si c'est vendu, ça te dit qu'il faudrait le supprimer. »
//  Cet audit EXÉCUTE la règle (src/relierEnVente.js), la liste des candidates (src/liaisonSites.js), les lectures
//  (src/liaisonDonnees.js) et les gestes (src/liaisonActions.js) sur un monde inventé (aucune donnée réelle) :
//   A  le statut : vente prouvée > en ligne (< 24 h) > à confirmer > chez moi ; « pas su » ne vaut jamais « en vente » ;
//   B  la liste par défaut = les articles EN VENTE seulement ; « à confirmer » sous son titre ; « pas en ligne » et
//      « vendus » repliés (un N° tapé exact les ouvre) ; l'ordre de chaque groupe = l'identité d'abord ;
//   C  un article VENDU : sa ligne dit où il est vendu et QUELLE annonce supprimer ; relier DEMANDE (« vendu ») — un oui
//      au prix ne vaut pas un oui à « vendu » ; rien n'est écrit sans SA réponse ; le lot ne le relie jamais ;
//   D  jamais mis en avant, jamais proposé sur une rangée, jamais relié tout seul (même photo « sûre ») ;
//   E  les lectures : une vente prouvée gagne sur une lecture en ligne ; preuves pas lues ⇒ aucune « vendue », dit ;
//   F  le câblage : l'app passe les preuves de vente ; l'écran range par statut et rend la ligne « supprime » ;
//      supprimer reste le geste existant, CONFIRMÉ (Leboncoin « Supprimer », eBay après askConfirm).
//  `--src chemin` : un autre arbre (rouge sur le code d'avant, §6.1).
//  `--mutation=<nom>|toutes` : réaffaiblit une garde ⇒ doit être ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);

const V = 'src/relierEnVente.js', R = 'src/liaisonSites.js', D = 'src/liaisonDonnees.js', A = 'src/liaisonActions.js', U = 'src/LiaisonSites.jsx', APP = 'src/App.jsx';
const MUTATIONS = {
  // Un vendu montré dans la liste par défaut.
  venduParDefaut: [V, "  for (const c of Array.isArray(liste) ? liste : []) if (c && c.paire) g[statutRelier(c.paire)].push(c);", "  for (const c of Array.isArray(liste) ? liste : []) if (c && c.paire) g[statutRelier(c.paire) === 'vendu' ? 'enVente' : statutRelier(c.paire)].push(c);"],
  pasSuEnVente: [V, "  return STATUTS_RELIER.includes(s) ? s : 'aConfirmer';", "  return STATUTS_RELIER.includes(s) ? s : 'enVente';"],
  venduOuvert: [V, "  if (!GROUPES_REPLIES.includes(statut)) return true;", '  return true;'],
  enLigneAvantVente: [V, "  if (a(vendus)) return 'vendu';\n  if (a(enLigne)) return 'enVente';", "  if (a(enLigne)) return 'enVente';\n  if (a(vendus)) return 'vendu';"],
  // Le vendu sans la phrase « supprime ».
  sansIndice: [V, "  return { cle: 'lia.vendu.supprime', vars: { sur, site: String((annonce && annonce.plateforme) || '') } };", '  return null;'],
  sansIndiceEcran: [U, "      {lv ? <span className=\"n-lia-carte-vendu\" data-liaison-vendu-indice={lv.vars.site}>{tr(lv.cle, lv.vars)}</span> : null}\n", ''],
  // Relier un vendu sans le demander.
  sansConfirmation: [R, '  const vendu = confirmerVendu(paire, accepte);', '  const vendu = false;'],
  ouiPrixVautVendu: [V, 'export const confirmerVendu = (article, accepte = {}) => estVendu(article) && !(accepte && accepte.vendu);', 'export const confirmerVendu = (article, accepte = {}) => estVendu(article) && !(accepte && (accepte.vendu || accepte.doutes));'],
  // Mis en avant / proposé / relié tout seul.
  avantHorsVente: [R, "    if (candidats.length === 1 && !ph.ambigu && candidats[0].niveau === 'sur' && estEnVente(candidats[0].paire)) {", "    if (candidats.length === 1 && !ph.ambigu && candidats[0].niveau === 'sur') {"],
  propositionVendu: [R, '      const l = candidatesPour(e, res.articles, { taille: t.taille, autres: res.autres || [], cle }).filter((c) => estEnVente(c.paire));', '      const l = candidatesPour(e, res.articles, { taille: t.taille, autres: res.autres || [], cle });'],
  relieSeul: [A, '      publier(etat);\n', "      publier(etat);\n      for (const [k, p] of Object.entries(propositions)) { const en = res.parCle.get(k); const pa = (res.articles || []).find((x) => String(x.id) === String(p.paireId)); if (en && pa) relier({ annonce: en.annonce, paire: pa, preuve: 'recherche', accepte: { doutes: true, vendu: true } }); }\n"],
  // Les lectures.
  vendusIgnores: [D, '    const vendus = pv && pv.vendus && typeof pv.vendus.has === \'function\' ? pv.vendus : null;', '    const vendus = null;'],
  horsVenteMele: [D, "      (statut === 'vendu' || statut === 'aConfirmer' ? horsVente : out).push(p);", '      out.push({ ...p, statut: \'enVente\' });'],
  horsVentePerdu: [A, 'horsVente: vin && Array.isArray(vin.horsVente) ? vin.horsVente : [],', 'horsVente: [],'],
  // Le câblage de l'app.
  // Les preuves de vente lues même parcours fermé (budget-vitesse).
  preuvesToujours: [D, "    const voulus = typeof vendusVoulus !== 'function' || vendusVoulus();", '    const voulus = true;'],
  appSansPreuves: [APP, 'ouDansMeubles, lireBaseRelue, SUPABASE_URL, lirePreuvesVenteVinted,', 'ouDansMeubles, lireBaseRelue, SUPABASE_URL,'],
  ebaySansConfirmer: [APP, "      if (!ok) return { ok: false, annule: true };\n      if (__retraitEbayAutoTentes.has(String(annonce.id))) return { ok: false, texte: tr('lia.vendu.ebayDeja') };", "      if (__retraitEbayAutoTentes.has(String(annonce.id))) return { ok: false, texte: tr('lia.vendu.ebayDeja') };"],
  ecranSansGroupes: [U, '  const groupes = grouperCandidates(candidates);', "  const groupes = { enVente: candidates, aConfirmer: [], pasEnLigne: [], vendu: [] };"],
};
if (MUT) {
  const noms = MUT === 'toutes' ? Object.keys(MUTATIONS) : MUT.split(',');
  let rouges = 0;
  for (const nom of noms) {
    const [f, avant, apres] = MUTATIONS[nom] || [];
    if (!f) { console.log(`❓ mutation inconnue : ${nom}`); continue; }
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-relier-vente-'));
    fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'api'), { recursive: true }); fs.cpSync(path.join(RACINE, 'api', '_lib'), path.join(tmp, 'api', '_lib'), { recursive: true });
    const cible = path.join(tmp, f); const t = fs.readFileSync(cible, 'utf8');
    if (!t.includes(avant)) { console.log(`❓ ${nom} : texte introuvable`); fs.rmSync(tmp, { recursive: true, force: true }); continue; }
    fs.writeFileSync(cible, t.replace(avant, apres));
    const r = spawnSync(process.execPath, [__filename, '--src', tmp], { encoding: 'utf8' });
    const rouge = r.status !== 0; if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation ${nom} ⇒ ${rouge ? 'ROUGE' : 'reste vert'}${rouge ? ' — ' + (r.stdout.split('\n').find((l) => l.startsWith('❌')) || '').slice(0, 140) : ''}`);
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(`${rouges}/${noms.length} mutations rouges`);
  process.exit(rouges === noms.length ? 0 : 1);
}

let ko = 0, n = 0;
const dit = (ok, nom, det) => { n++; if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${nom}${ok || det == null ? '' : ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 320)}`); };
const lireSrc = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''); } catch (_) { return ''; } };
const cle = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };

(async () => {
  let VE, L, DD, ACT;
  try {
    VE = await import(path.join(RACINE, V));
    L = await import(path.join(RACINE, R));
    DD = await import(path.join(RACINE, D));
    ACT = await import(path.join(RACINE, A));
  } catch (e) { dit(false, '0 · la règle « d’abord en vente » existe (src/relierEnVente.js) et la liste la lit', String(e && e.message).slice(0, 160)); console.log(`\n❌ audit-relier-en-vente : ${ko} rouge(s) sur ${n}`); process.exit(1); }
  try {
    const uV = (x) => `https://images1.vinted.net/t/${x}/f800/1.jpeg`;
    const paire = (id, numero, statut, o = {}) => ({ id: String(id), numero: String(numero), titre: 'Nike Air Max 90 blanche', taille: '42', prix: 60, marque: 'Nike', compte: '111', compteNom: 'compte_un', place: '', photo: uV('p' + id), ...(statut ? { statut } : {}), ...o });
    const ann = (plateforme, id, o = {}) => ({ plateforme, id: String(id), compte: 'c1', compteNom: 'Compte A', titre: 'Nike Air Max 90 blanche taille 42', photo: uV('a' + id), lien: null, relie: false, numero: '', prix: 60, identites: [], enVente: true, ...o });
    const CARTES = () => ({ lbc: {}, ebay: {}, vc: {}, journal: {} });

    // ── A · le statut ──
    dit(VE.statutRelier({}) === 'aConfirmer' && VE.statutRelier({ statut: 'peut-etre' }) === 'aConfirmer' && VE.statutRelier(null) === 'aConfirmer' && VE.statutRelier({ statut: 'enVente' }) === 'enVente',
      'A1 · un statut absent ou inconnu vaut « à confirmer », jamais « en vente » (pas su ≠ oui)', [VE.statutRelier({}), VE.statutRelier({ statut: 'peut-etre' })]);
    const E = { enLigne: new Set(['1', '2']), aConfirmer: new Set(['3']), chezMoi: new Set(['5']), vendus: new Set(['2', '4']) };
    dit(VE.statutVinted('1', E) === 'enVente' && VE.statutVinted('2', E) === 'vendu' && VE.statutVinted('3', E) === 'aConfirmer' && VE.statutVinted('4', E) === 'vendu' && VE.statutVinted('5', E) === 'pasEnLigne' && VE.statutVinted('6', E) === null,
      'A2 · par identifiant : vente prouvée > en ligne > à confirmer > chez moi ; inconnue ⇒ rien', ['1', '2', '3', '4', '5', '6'].map((x) => VE.statutVinted(x, E)));
    dit(VE.statutVinted('2', { ...E, vendus: null }) === 'enVente' && VE.statutVinted('4', { ...E, vendus: null }) === null,
      'A3 · preuves de vente pas lues ⇒ aucune « vendue » (jamais une déduction)', '');
    dit(VE.statutAutreSite({ enVente: true }) === 'enVente' && VE.statutAutreSite({ enVente: null }) === 'aConfirmer' && VE.statutAutreSite({ enVente: false }) === null,
      'A4 · l’annonce d’un autre site : en vente seulement si son site le dit', '');

    // ── B · la liste : en vente par défaut, le reste sous son titre ──
    const paires = [paire(11, '11', 'enVente'), paire(12, '12', 'enVente', { titre: 'Adidas Samba noire', marque: 'Adidas', taille: '40' }), paire(15, '15', 'pasEnLigne')];
    const horsVente = [paire(13, '13', 'aConfirmer'), paire(14, '14', 'vendu', { venduSur: 'Vinted' }), paire(16, '16', 'vendu', { venduSur: 'Vinted', titre: 'Asics grise' })];
    const lbc = ann('Leboncoin', 501);
    const res = L.construireLiaison({ autres: [lbc], paires, horsVente, memePhoto: null, journal: {}, cle });
    const e = res.parCle.get('Leboncoin:501');
    const art = (id) => res.articles.find((x) => String(x.id) === String(id)) || {};
    dit(res.lu && art(11).statut === 'enVente' && art(13).statut === 'aConfirmer' && art(14).statut === 'vendu' && art(15).statut === 'pasEnLigne',
      'B1 · chaque article porte son statut (paires en ligne, à confirmer, vendus, chez moi)', res.articles.map((x) => [x.id, x.statut]));
    const cands = L.candidatesPour(e, res.articles, { autres: res.autres, cle });
    const g = VE.grouperCandidates(cands);
    dit(g.enVente.length === 2 && g.enVente.every((c) => VE.estEnVente(c.paire)) && g.vendu.map((c) => c.paire.id).join() === '14,16' && g.aConfirmer.length === 1 && g.pasEnLigne.length === 1,
      'B2 · la liste PAR DÉFAUT = les articles en vente seulement ; les vendus à part', { enVente: g.enVente.map((c) => c.paire.id), vendu: g.vendu.map((c) => c.paire.id) });
    dit(!VE.groupeOuvert('vendu', g.vendu, {}) && !VE.groupeOuvert('pasEnLigne', g.pasEnLigne, {}) && VE.groupeOuvert('enVente', g.enVente, {}) && VE.groupeOuvert('aConfirmer', g.aConfirmer, {})
      && VE.groupeOuvert('vendu', g.vendu, { ouverts: new Set(['vendu']) }),
      'B3 · « vendus » et « pas en ligne » repliés tant qu’il ne les ouvre pas ; « à confirmer » montré sous son titre', '');
    const tape = L.candidatesPour(e, res.articles, { q: '14', autres: res.autres, cle });
    const gT = VE.grouperCandidates(tape);
    dit(gT.vendu.length === 1 && gT.vendu[0].exact && VE.groupeOuvert('vendu', gT.vendu, { q: '14' }) && !gT.enVente.some((c) => c.paire.id === '14'),
      'B4 · son N° tapé exact ouvre « vendus » (sans le mêler aux en vente)', gT);
    const ordre = VE.grouperCandidates([{ paire: paire(1, '1', 'vendu'), rang: 0 }, { paire: paire(2, '2', 'enVente'), rang: 1 }, { paire: paire(3, '3', 'vendu'), rang: 4 }, { paire: paire(4, '4', 'enVente'), rang: 4 }]);
    dit(ordre.enVente.map((c) => c.paire.id).join() === '2,4' && ordre.vendu.map((c) => c.paire.id).join() === '1,3',
      'B5 · l’ordre de chaque groupe est celui de la règle (identité d’abord, ressemblance ensuite)', ordre);

    // ── C · un article vendu : la phrase, la question ──
    const lv = VE.ligneVendu(art(14), lbc);
    dit(!!lv && lv.cle === 'lia.vendu.supprime' && lv.vars.site === 'Leboncoin' && lv.vars.sur === 'Vinted' && VE.ligneVendu(art(11), lbc) === null,
      'C1 · un vendu dit où il est vendu et QUELLE annonce supprimer ; un en vente ne dit rien', lv);
    const FR = lireSrc('src/i18n/langues/fr/liaisonSites.js');
    const okLangues = ['fr', 'en', 'es', 'it', 'de'].every((lg) => { const t = lireSrc(`src/i18n/langues/${lg}/liaisonSites.js`); return /"lia\.vendu\.supprime":\s*"[^"]*\{site\}[^"]*"/.test(t) && /"lia\.vendu\.supprime":\s*"[^"]*\{sur\}/.test(t) && /"lia\.q\.vendu":/.test(t); });
    dit(okLangues && /supprime/.test((/"lia\.vendu\.supprime":\s*"([^"]*)"/.exec(FR) || [])[1] || ''), 'C2 · la phrase « vendu — supprime l’annonce {site} » existe dans les 5 langues', '');
    const j0 = L.jugerLien({ annonce: lbc, paire: art(14), autres: [lbc], cle });
    const j1 = L.jugerLien({ annonce: lbc, paire: art(14), autres: [lbc], cle, accepte: { doutes: true } });
    const j2 = L.jugerLien({ annonce: lbc, paire: art(14), autres: [lbc], cle, accepte: { doutes: true, vendu: true } });
    dit(!j0.ok && (j0.confirmer || []).includes('vendu') && j0.venduSur === 'Vinted' && !j1.ok && (j1.confirmer || []).includes('vendu') && j2.ok,
      'C3 · relier à un vendu DEMANDE (« vendu ») ; un oui aux autres doutes ne vaut pas ; son oui à « vendu » relie', { j0, j1, j2 });
    const jEn = L.jugerLien({ annonce: lbc, paire: art(11), autres: [lbc], cle });
    dit(jEn.ok && !(jEn.confirmer || []).includes('vendu'), 'C4 · un article en vente : aucune question « vendu »', jEn);
    const o0 = L.opsRelier({ annonce: lbc, paire: art(14), preuve: 'recherche', cartes: CARTES(), autres: [lbc], cle });
    const o1 = L.opsRelier({ annonce: lbc, paire: art(14), preuve: 'recherche', cartes: CARTES(), autres: [lbc], cle, accepte: { vendu: true } });
    dit(!o0.ops && (o0.confirmer || []).includes('vendu') && Array.isArray(o1.ops) && o1.ops.length > 0,
      'C5 · aucune écriture vers un vendu sans SA réponse ; avec elle, le lien de toujours', { o0, o1: !!o1.ops });

    // ── D · jamais mis en avant, jamais proposé, jamais relié seul ──
    const mp = { lu: true, propositions: [{ id: 'Leboncoin:501', etat: 'sur', numero: '14', vinted: [{ id: '14' }], photoAutre: '', photoVinted: '' }], ambigus: [] };
    const resP = L.construireLiaison({ autres: [lbc], paires, horsVente, memePhoto: mp, journal: {}, cle });
    const eP = resP.parCle.get('Leboncoin:501');
    dit(eP && eP.candidats.length === 1 && eP.avant === null && L.sursDuLot(resP).length === 0,
      'D1 · même photo « sûre » vers un VENDU : jamais mise en avant, jamais dans le lot « Relier les N sûres »', eP && { avant: eP.avant, c: eP.candidats.map((c) => c.paire.id) });
    const mpC = { lu: true, propositions: [{ id: 'Leboncoin:501', etat: 'sur', numero: '13', vinted: [{ id: '13' }], photoAutre: '', photoVinted: '' }], ambigus: [] };
    const resC = L.construireLiaison({ autres: [lbc], paires, horsVente, memePhoto: mpC, journal: {}, cle });
    dit(resC.parCle.get('Leboncoin:501').avant === null && resC.parCle.get('Leboncoin:501').candidats.length === 1,
      'D1b · même photo « sûre » vers un « à confirmer » (lu il y a plus de 24 h) : jamais mise en avant', resC.parCle.get('Leboncoin:501').avant);
    const mpE = { lu: true, propositions: [{ id: 'Leboncoin:501', etat: 'sur', numero: '11', vinted: [{ id: '11' }], photoAutre: '', photoVinted: '' }], ambigus: [] };
    const resE = L.construireLiaison({ autres: [lbc], paires, horsVente, memePhoto: mpE, journal: {}, cle });
    dit(resE.parCle.get('Leboncoin:501').avant === '11', 'D2 · (témoin) même photo sûre vers un EN VENTE : mise en avant comme avant', resE.parCle.get('Leboncoin:501').avant);
    // La proposition d'une rangée : seul candidat « proche » = un vendu ⇒ rien ; un en vente ⇒ proposé.
    const lbc2 = ann('Leboncoin', 502, { titre: 'Asics grise Gel taille 42' });
    const solo = [paire(21, '21', 'vendu', { titre: 'Asics grise Gel', marque: 'Asics', venduSur: 'Vinted' })];
    const resS = L.construireLiaison({ autres: [lbc2], paires: [], horsVente: solo, memePhoto: null, journal: {}, cle });
    const propS = L.propositionsDe(resS, { cle });
    const resS2 = L.construireLiaison({ autres: [lbc2], paires: [paire(22, '22', 'enVente', { titre: 'Asics grise Gel', marque: 'Asics' })], horsVente: [], memePhoto: null, journal: {}, cle });
    const propS2 = L.propositionsDe(resS2, { cle });
    dit(!propS.has('Leboncoin:502') && propS2.has('Leboncoin:502'), 'D3 · la proposition d’une rangée : jamais un vendu (un en vente pareil, oui)', { vendu: [...propS.keys()], enVente: [...propS2.keys()] });
    const resA = L.construireLiaison({ autres: [lbc2], paires: [], horsVente: [paire(23, '23', 'aConfirmer', { titre: 'Asics grise Gel', marque: 'Asics' })], memePhoto: null, journal: {}, cle });
    dit(!L.propositionsDe(resA, { cle }).has('Leboncoin:502'), 'D4 · la proposition d’une rangée : jamais un « à confirmer » non plus', '');
    // Le calcul complet (src/liaisonActions.js) avec un écrivain espion : rien n'est écrit sans SON toucher.
    const ecrit = [];
    let etatPublie = null;
    const L2 = ACT.creerLiaison({
      pret: () => true, proprio: () => 'moi', lireCarte: (k) => ({}), geste: (t, ops) => { ecrit.push(ops); },
      memePhoto: async () => ({ ...mp, autres: [lbc], illisibles: [] }), annoncesAutres: async () => ({ autres: [lbc], illisibles: [] }),
      pairesVinted: async () => ({ paires, horsVente, toutesLues: true, sansNumero: 0, vendusLus: true }), pistes: async () => null,
      douteux: () => new Set(), numerosConnus: () => null, numeroVcDe: () => '', donnerNumero: async () => ({ refus: 'pas-su' }), refuserPhoto: () => null,
      cleNum: cle, marqueDe: null, tr: (k) => k, publier: (x) => { etatPublie = x; }, lire: () => etatPublie,
    });
    await L2.charger(true);
    await new Promise((ok) => setTimeout(ok, 30));
    dit(!!(etatPublie && etatPublie.lu) && ecrit.length === 0, 'D5 · le calcul complet ne relie RIEN tout seul (même photo sûre, vendu, proposition)', { publie: !!etatPublie, ecrit: ecrit.length });
    const rT = L2.relier({ annonce: lbc, paire: etatPublie.articles.find((x) => x.id === '14') });
    dit(!rT.ok && (rT.confirmer || []).includes('vendu') && ecrit.length === 0, 'D6 · SON toucher sur un vendu : la question, aucune écriture', rT);
    const rO = L2.relier({ annonce: lbc, paire: etatPublie.articles.find((x) => x.id === '14'), accepte: { vendu: true } });
    dit(rO.ok && ecrit.length === 1, 'D7 · son « Oui, c’est N°14 » : le lien de toujours (annulable)', { rO, ecrit: ecrit.length });

    // ── E · les lectures (src/liaisonDonnees.js) ──
    const fiches = { 1: { numero: '1', title: 'A' }, 2: { numero: '2', title: 'B' }, 3: { numero: '3', title: 'C' }, 4: { numero: '4', title: 'D' }, 5: { numero: '5', title: 'E' } };
    const lu = { enLigne: new Set(['1', '2']), toutesLues: true, compte: {}, titre: {}, couv: {}, taille: {}, prix: {}, marque: {}, aConfirmer: new Set(['3']), infoAConfirmer: { 3: { titre: 'C lu', compte: '111' } } };
    const donnees = (pv) => DD.creerDonneesLiaison({ load: (k) => (k === 'vinted_accounts' ? [{ vinted_user_id: '111', login: 'un' }] : k === 'vinted_annonce_numeros' ? fiches : null),
      lireAnnoncesVintedEnLigne: async () => lu, chezMoiProposables: () => new Set(['5']), chezMoiEntrees: () => ({}), placesAnnonces: () => ({ meubles: [], slots: {} }), ouDansMeubles: () => null,
      lireBaseRelue: async () => [], SUPABASE_URL: '', lirePreuvesVenteVinted: async () => pv });
    const r1 = await donnees({ vendus: new Set(['2', '4']) }).pairesVinted();
    const st = (l) => Object.fromEntries((l || []).map((p) => [p.id, p.statut]));
    dit(JSON.stringify(st(r1.paires)) === JSON.stringify({ 1: 'enVente', 5: 'pasEnLigne' }) && JSON.stringify(st(r1.horsVente)) === JSON.stringify({ 2: 'vendu', 3: 'aConfirmer', 4: 'vendu' }) && r1.vendusLus === true,
      'E1 · une vente prouvée gagne sur la lecture en ligne ; à confirmer et vendus à part, jamais dans les paires', { paires: st(r1.paires), horsVente: st(r1.horsVente) });
    const r2 = await donnees(null).pairesVinted();
    dit(!(r2.horsVente || []).some((p) => p.statut === 'vendu') && r2.vendusLus === false && st(r2.paires)['2'] === 'enVente',
      'E2 · preuves de vente pas lues ⇒ aucune « vendue », et c’est dit (`vendusLus: false`)', { horsVente: st(r2.horsVente), vendusLus: r2.vendusLus });

    // E3 (budget-vitesse) : parcours FERMÉ (le calcul de fond de Ma journée, d'Annonces) ⇒ les preuves de vente ne sont PAS lues.
    let lues = 0;
    const DF = DD.creerDonneesLiaison({ load: (k) => (k === 'vinted_accounts' ? [{ vinted_user_id: '111', login: 'un' }] : k === 'vinted_annonce_numeros' ? fiches : null),
      lireAnnoncesVintedEnLigne: async () => lu, chezMoiProposables: () => new Set(['5']), chezMoiEntrees: () => ({}), placesAnnonces: () => ({ meubles: [], slots: {} }), ouDansMeubles: () => null,
      lireBaseRelue: async () => [], SUPABASE_URL: '', lirePreuvesVenteVinted: async () => { lues++; return { vendus: new Set(['2']) }; }, vendusVoulus: () => false });
    const r3 = await DF.pairesVinted();
    dit(lues === 0 && r3.vendusLus === null && st(r3.paires)['1'] === 'enVente', 'E3 · parcours fermé : aucune lecture des preuves de vente (le fond reste léger), rien dit « pas lu »', { lues, vendusLus: r3.vendusLus });
    dit(/vendusVoulus: \(\) => _liaisonOuverte/.test(lireSrc(APP)) && /_liaisonOuverte = true; setCible/.test(lireSrc(APP)), 'E4 · l’app ne demande les ventes que parcours ouvert', '');

    // ── F · le câblage ──
    const app = lireSrc(APP), ecran = lireSrc(U), actions = lireSrc(A);
    dit(/creerDonneesLiaison\(\{[^}]*lirePreuvesVenteVinted/.test(app) && /horsVente:\s*vin && Array\.isArray\(vin\.horsVente\)/.test(actions),
      'F1 · l’app passe les preuves de vente ; le calcul reçoit les articles hors vente', '');
    dit(/grouperCandidates\(candidates\)/.test(ecran) && /groupeOuvert\(/.test(ecran) && /ligneVendu\(p, annonce\)/.test(ecran) && /n-lia-carte-vendu" data-liaison-vendu-indice=/.test(ecran) && /'data-liaison-groupe-ouvrir'/.test(ecran),
      'F2 · l’écran range par statut, replie, et rend la ligne « supprime » sur chaque vendu', '');
    const sup = (/supprimerAnnonce:\s*async[\s\S]*?\n  \},\n/.exec(app) || [''])[0];
    dit(/supprimerLbcAgir\(r, \{ confirmer: askConfirm/.test(sup) && sup.indexOf('askConfirm(') >= 0 && sup.indexOf('askConfirm(') < sup.indexOf("fetch('/api/ebay'") && /if \(!ok\) return/.test(sup),
      'F3 · supprimer reste le geste existant, CONFIRMÉ (Leboncoin « Supprimer », eBay après askConfirm) — jamais seul', sup.slice(0, 120));
    dit(!/supprimerAnnonce\(/.test(lireSrc(R)) && !/supprimerAnnonce\(/.test(actions), 'F4 · les règles et le calcul n’appellent jamais la suppression', '');
  } catch (e) { dit(false, 'exécution', String(e && e.stack).slice(0, 400)); }
  console.log(`\n${ko ? '❌' : '✅'} audit-relier-en-vente : ${n - ko}/${n}`);
  process.exit(ko ? 1 : 0);
})();
