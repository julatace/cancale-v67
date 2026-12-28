// ════════════════════════════════════════════════════════════════════════════
//  « MESSAGES AUX FAVORIS CLASSÉS PAR VENTES » (30 nov., ext. 5.472) — la règle `classerFavoris` (bloc
//  <favoris-ventes-regle>, src/favorisVentes.js = background.js) et son raccord dans le fond. EXÉCUTE le vrai code :
//   K1. le bloc est le même dans l'app et l'extension ; `classerFavoris` y est ;
//   K2. un gagnant net (10 ventes sur 40 contre 1 sur 40) est désigné, rangé 1er, avec la couverture (envoyés, ventes) ;
//   K3. petits échantillons ⇒ personne : moins de 30 envois par version (20 jusqu’au 23 déc.) (« peu_envois »), une seule version (« une_seule »),
//       moins de 3 ventes pour la 1re (« peu_ventes ») ;
//   K4. égalité ⇒ personne (« egalite »), et un écart trop petit ⇒ personne (« ecart », test de deux proportions) ;
//   K5. attribution PAR IDENTITÉ : 50 annonces au même titre, des ventes d'annonces non contactées et une vente de
//       l'annonce contactée à un AUTRE acheteur ne donnent rien à la version ;
//   K6. par réduction : le % noté (`p`) classe ; « % pas noté » (offre d'avant la 5.472) est montré, jamais classé ;
//   K7. le fond note le % réglé SEULEMENT pour une offre partie, et le publie pour l'app (`entreesReponsesFavoris`) ;
//   K8. le classement du fond : le compte de l'ONGLET seul, par groupe (1 article · règle), une version en réserve
//       ou inconnue montrée jamais classée ; ventes pas lues ⇒ null (« pas su ») ;
//   K9. « Garder la meilleure » : sans SON « Oui » rien ; une version qui n'est pas la meilleure ⇒ rien ; la meilleure ⇒
//       elle seule dans son groupe, les autres EN RÉSERVE (rien d'effacé), les autres groupes, l'offre et le rythme
//       inchangés ; la règle du choix ne tire JAMAIS une version en réserve (200 tirages).
//  `--prouve` : chaque mutation rend l'audit rouge. `--src dossier` : un autre arbre (preuve sur le code d'avant).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { execFileSync } = require('child_process');
const args = process.argv.slice(2);
const iSrc = args.indexOf('--src');
const R = iSrc >= 0 ? path.resolve(args[iSrc + 1]) : path.join(__dirname, '..');
const F_SRC = path.join(R, 'src', 'favorisVentes.js'), F_BG = path.join(R, 'vinted-sync-extension', 'background.js');
const DEB = '// <favoris-ventes-regle>', FIN = '// </favoris-ventes-regle>';
const bloc = (s, a = DEB, b = FIN) => { const i = s.indexOf(a), j = s.indexOf(b); return i >= 0 && j > i ? s.slice(i, j + b.length) : ''; };

const MUTATIONS = {
  z: ['return se > 0 && (a.ventes / n1 - b.ventes / n2) / se >= FV_Z_CONCLURE;', 'return true;'],
  envois: ['o.contactes >= FV_MIN_ENVOIS_CLASSEMENT', 'o.contactes >= 1'],
  ventes: ["else if (cl[0].ventes < FV_MIN_VENTES_CONCLURE) raison = 'peu_ventes';", ''],
  egalite: ["else if (cl[0].ventes * cl[1].contactes === cl[1].ventes * cl[0].contactes) raison = 'egalite';", ''],
  exclure: ['const classable = !ex.has(String(cle));', 'const classable = true;'],
  pctToujours: ['...(plus && plus.o === true && Number.isInteger(plus.p)', '...(plus && Number.isInteger(plus.p)'],
  compte: ["l = ((await chrome.storage.local.get(FAV_ENVOIS))[FAV_ENVOIS] || {})[String(uid)];", 'l = [].concat(...Object.values((await chrome.storage.local.get(FAV_ENVOIS))[FAV_ENVOIS] || {}));'],
  verifie: ["if (!g || !g.meilleure || g.meilleure !== String(msg.cle || '')) return", 'if (!g) return'],
  confirme: ["if (msg.confirme !== true) return { ok: false, code: 'confirmation'", "if (false) return { ok: false, code: 'confirmation'"],
  reserveEfface: ['R.reserve = autres.map((v) => ({ id: v.id, texte: v.texte, g: g.g })).concat(R.reserve || []);', ''],
};
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let rouge = false;
    try { execFileSync(process.execPath, [__filename, `--mutation=${m}`], { stdio: 'pipe', timeout: 60000 }); } catch (e) { rouge = e.status === 1; }
    console.log(`${rouge ? '✅' : '❌'} mutation ${m} ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`);
    if (!rouge) rates++;
  }
  process.exit(rates ? 1 : 0);
}
let ok = 0, ko = 0;
const dit = (b, quoi, d) => { if (b) { ok++; console.log('  ✅ ' + quoi); } else { ko++; console.log('  ❌ ' + quoi + (d ? ' — ' + String(d).slice(0, 400) : '')); } };
const fin = () => { console.log(`\n${ko ? '❌' : '✅'} audit-favoris-classement : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0); };

const src = fs.existsSync(F_SRC) ? fs.readFileSync(F_SRC, 'utf8') : '';
let BG = fs.existsSync(F_BG) ? fs.readFileSync(F_BG, 'utf8') : '';
dit(bloc(src) && bloc(src) === bloc(BG) && /function classerFavoris\(/.test(bloc(src)), 'K1 le bloc <favoris-ventes-regle> est le même dans l’app et l’extension, avec `classerFavoris`');
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut) { const [x, y] = MUTATIONS[mut]; if (!BG.includes(x)) { console.log('mutation introuvable ' + mut); process.exit(2); } BG = BG.split(x).join(y); }
const fonctionBG = (nom) => { const i = BG.search(new RegExp(`(?:async )?function ${nom}\\(`)); if (i < 0) return ''; let p = BG.indexOf('{', BG.indexOf(')', i)), n = 0, j = p; for (; j < BG.length; j++) { if (BG[j] === '{') n++; else if (BG[j] === '}') { n--; if (!n) break; } } return BG.slice(i, j + 1); };
const B = bloc(BG);
if (!/function classerFavoris\(/.test(B)) { dit(false, 'K2–K9 la règle `classerFavoris` est absente du fond'); fin(); }
const ctx = {}; vm.createContext(ctx); vm.runInContext(B + '\n;globalThis.__f = { attribuerVentesFavoris, classerFavoris };', ctx);
const { attribuerVentesFavoris: A, classerFavoris: C } = ctx.__f;
const ent = (contactes, ventes) => ({ contactes, relues: 0, reponses: 0, offresAcceptees: 0, ventes, auto: 0 });

// K2 un gagnant net
{
  const c = C({ u1: ent(40, 10), u2: ent(40, 1), u3: ent(5, 4) });
  const l1 = c.lignes[0], u3 = c.lignes.find((l) => l.cle === 'u3');
  dit(c.meilleure === 'u1' && l1.cle === 'u1' && l1.rang === 1 && l1.meilleure && l1.taux === 25 && c.envoyes === 85 && c.classees === 2, 'K2 10/40 contre 1/40 ⇒ « u1 » meilleure, rang 1, 25 %, couverture 85 envoyés', JSON.stringify(c));
  dit(u3 && !u3.assez && u3.rang == null && !u3.meilleure, 'K2 une version à 5 envois (4 ventes) est montrée sans rang — jamais devant', JSON.stringify(u3));
}
// K3 petits échantillons
{
  const a = C({ u1: ent(29, 15), u2: ent(29, 0) });
  dit(a.meilleure === null && a.raison === 'peu_envois' && a.lignes.every((l) => l.rang == null), 'K3 29 envois par version (15 ventes contre 0) ⇒ « pas assez » (peu_envois), aucun rang — le seuil est 30 (23 déc.)', JSON.stringify(a));
  const a2 = C({ u1: ent(30, 15), u2: ent(30, 0) });
  dit(a2.meilleure === 'u1', 'K3 30 envois par version, 15 contre 0 ⇒ « u1 » désignée (le seuil, pas plus)', JSON.stringify(a2));
  const b = C({ u1: ent(200, 50) });
  dit(b.meilleure === null && b.raison === 'une_seule', 'K3 une seule version ⇒ rien à comparer (une_seule)', JSON.stringify(b));
  const d = C({ u1: ent(60, 2), u2: ent(60, 0) });
  dit(d.meilleure === null && d.raison === 'peu_ventes', 'K3 2 ventes contre 0 ⇒ « pas assez » (peu_ventes)', JSON.stringify(d));
  const e = C({});
  dit(e.meilleure === null && e.raison === 'aucun' && e.lignes.length === 0 && e.envoyes === 0, 'K3 aucun envoi ⇒ « aucun », 0 ligne', JSON.stringify(e));
}
// K4 égalité, écart
{
  const a = C({ u1: ent(40, 5), u2: ent(80, 10) });
  dit(a.meilleure === null && a.raison === 'egalite' && a.lignes[0].cle === 'u2', 'K4 5/40 et 10/80 (même taux) ⇒ égalité, personne (rangée par volume)', JSON.stringify(a));
  const b = C({ u1: ent(40, 5), u2: ent(40, 4) });
  dit(b.meilleure === null && b.raison === 'ecart', 'K4 5/40 contre 4/40 ⇒ écart trop petit, personne', JSON.stringify(b));
  const c2 = C({ u2: ent(40, 5), u1: ent(40, 5) });
  dit(c2.lignes.map((l) => l.cle).join() === 'u1,u2' && c2.meilleure === null, 'K4 égalité parfaite : ordre stable (par clé), personne', JSON.stringify(c2.lignes.map((l) => l.cle)));
}
// K5 identité
{
  const J = 864e5, T0 = Date.UTC(2026, 10, 1);
  const envois = [];
  for (let k = 0; k < 40; k++) envois.push({ t: T0 - 5 * J, k: 'u1', i: String(1000 + k), a: String(5000 + k), compte: '111' });
  for (let k = 0; k < 40; k++) envois.push({ t: T0 - 5 * J, k: 'u2', i: String(2000 + k), a: String(6000 + k), compte: '111' });
  // u1 : 6 ventes de SES annonces, aux bons acheteurs ; u2 : 1 vente prouvée, et 1 à un AUTRE acheteur ; 50 annonces au même
  // titre (le titre n'est jamais donné à la règle) vendues sans contact.
  const ventes = [];
  for (let k = 0; k < 4; k++) ventes.push({ item: String(1000 + k), ts: T0 - 2 * J, acheteur: String(5000 + k) });
  ventes.push({ item: '2000', ts: T0 - 2 * J, acheteur: '6000' }, { item: '2001', ts: T0 - 2 * J, acheteur: '9999' });
  for (let k = 0; k < 50; k++) ventes.push({ item: String(3000 + k), ts: T0 - 2 * J, acheteur: String(7000 + k) });
  const r = A({ envois, ventes, de: T0 - 30 * J, a: T0 + J });
  const c = C(r.parVersion);
  const u2 = c.lignes.find((l) => l.cle === 'u2');
  dit(r.parVersion.u1.ventes === 4 && u2.ventes === 1 && r.repartition.sans_contact === 51 && c.meilleure === null && c.raison === 'ecart', 'K5 par identité : 4 et 1 ventes (l’autre acheteur et 50 annonces au même titre ne comptent pas) ; 4/40 contre 1/40 ⇒ écart encore trop petit', JSON.stringify({ u1: r.parVersion.u1, u2, raison: c.raison }));
  for (let k = 4; k < 10; k++) ventes.push({ item: String(1000 + k), ts: T0 - 2 * J, acheteur: String(5000 + k) });
  const c2 = C(A({ envois, ventes, de: T0 - 30 * J, a: T0 + J }).parVersion);
  dit(c2.meilleure === 'u1', 'K5 10/40 contre 1/40 ⇒ u1 désignée', JSON.stringify(c2));
}
// K6 par réduction
{
  const J = 864e5, T0 = Date.UTC(2026, 10, 1);
  const envois = [];
  const pousse = (n, extra, base) => { for (let k = 0; k < n; k++) envois.push(Object.assign({ t: T0 - 3 * J, k: 'u1', i: String(base + k), a: 'p' + (base + k), compte: '111' }, extra)); };
  pousse(40, {}, 1000); pousse(40, { o: 1, p: 10 }, 2000); pousse(40, { o: 1 }, 3000);
  const ventes = [];
  for (let k = 0; k < 12; k++) ventes.push({ item: String(2000 + k), acheteur: 'p' + (2000 + k), ts: T0 - J });
  for (let k = 0; k < 30; k++) ventes.push({ item: String(3000 + k), acheteur: 'p' + (3000 + k), ts: T0 - J });
  ventes.push({ item: '1000', acheteur: 'p1000', ts: T0 - J });
  const r = A({ envois, ventes, de: T0 - 30 * J, a: T0 + J });
  const c = C(r.parOffre, ['inconnu']);
  const inc = c.lignes.find((l) => l.cle === 'inconnu');
  dit(r.parOffre && r.parOffre.sans.contactes === 40 && r.parOffre['10'].ventes === 12 && inc && inc.ventes === 30 && !inc.classable && inc.rang == null && c.meilleure === '10', 'K6 par réduction : « −10 % » classée meilleure ; « % pas noté » (30 ventes) montré, jamais classé', JSON.stringify(c));
}
// K7 le fond note le % SEULEMENT pour une offre partie, et le publie
{
  const code = ['const FAV_ENVOIS = "vrmFavorisEnvois";', fonctionBG('pctOffreEnvoi'), fonctionBG('noterEnvoiFavori'), fonctionBG('entreesReponsesFavoris'), fonctionBG('noterChoixFavori')].join('\n');
  const S = {};
  const c7 = { Date, Number, String, Array, Object, Math, JSON, RegExp, Promise,
    chrome: { storage: { local: { get: async (k) => ({ [k]: JSON.parse(JSON.stringify(S[k] || {})) }), set: async (o) => Object.assign(S, JSON.parse(JSON.stringify(o))) } } },
    surFavEnvois: (fn) => fn(), sansRejet: () => {}, publierReponsesFavoris: async () => true, noterLotEnvoye: async () => {}, noterVersionCle: async () => {} };
  let ok7 = false, det = '';
  try {
    vm.runInNewContext(code + '\n;globalThis.__f = { noterChoixFavori, entreesReponsesFavoris, noterEnvoiFavori };', c7);
    (async () => {})();
    ok7 = true;
  } catch (e) { det = e.message; }
  if (!ok7 || !/function pctOffreEnvoi/.test(code)) dit(false, 'K7 `pctOffreEnvoi` / `noterChoixFavori` absents du fond', det);
  else {
    const run = async () => {
      const f = c7.__f, v = { cle: 'u1', n: 1 };
      await f.noterChoixFavori('111', { itemId: '1', recipientId: '9', offre: { mode: 'pct', valeur: 15 } }, 'c1', v, true);
      await f.noterChoixFavori('111', { itemId: '2', recipientId: '9', offre: { mode: 'pct', valeur: 15 } }, 'c2', v, false);
      await f.noterChoixFavori('111', { itemId: '3', recipientId: '9', pourcentage: 10 }, 'c3', v, true);
      await f.noterChoixFavori('111', { itemId: '4', recipientId: '9', offre: { mode: 'euros', valeur: 5 } }, 'c4', v, true);
      await f.noterEnvoiFavori('111', 'c5', 1, '5', '9', { k: 'u1', o: false, p: 15 });   // un appel direct : sans offre partie, jamais de %
      const l = S.vrmFavorisEnvois['111'];
      const pub = f.entreesReponsesFavoris(l);
      dit(l.length === 5 && l[4].p === undefined && l[0].p === 15 && l[0].o === 1 && l[1].p === undefined && l[1].o === undefined && l[2].p === 10 && l[3].o === 1 && l[3].p === undefined, 'K7 le % réglé noté pour une offre PARTIE (15, 10) ; pas d’offre ⇒ rien ; offre en € ⇒ pas de %', JSON.stringify(l));
      dit(pub[0].p === 15 && pub[1].p === undefined && pub[2].p === 10 && pub[3].p === undefined, 'K7 publié pour l’app (`favoris_reponses_*`) avec le %', JSON.stringify(pub));
    };
    module.exports.k7 = run;
  }
}
// K8 + K9 : le classement du fond et « Garder la meilleure »
async function fond() {
  const J = 864e5, now = Date.now();
  const perso = { actif: false, v: 1, un: [{ id: 'ua', texte: 'Bonjour {pseudo}, il te plaît ?' }, { id: 'ub', texte: 'Salut {pseudo} !' }, { id: 'uc', texte: 'Hello {pseudo}' }],
    lot: [], regles: [{ id: 'r1', heures: { de: 20, a: 23 }, jours: null, prix: null, marques: null, textes: [{ id: 'r1v1', texte: 'Bonsoir {pseudo}' }, { id: 'r1v2', texte: 'Bonne soirée {pseudo}' }] }],
    reserve: [{ id: 'zz', texte: 'Ancien texte', g: 'un' }] };
  let PERSO = JSON.parse(JSON.stringify(perso));
  const envois = { 111: [], 222: [] };
  const pousse = (u, n, k, base) => { for (let i = 0; i < n; i++) envois[u].push({ c: 'c' + base + i, t: now - 3 * J, k, i: String(base + i), a: String(90000 + base + i) }); };
  pousse('111', 40, 'ua', 10000); pousse('111', 40, 'ub', 20000); pousse('111', 25, 'uc', 30000); pousse('111', 30, 'r1v1', 40000); pousse('111', 30, 'zz', 50000);
  pousse('222', 40, 'ub', 60000);   // l'AUTRE compte : ses « ub » ne sont pas ceux de 111
  const VENDUS = new Map();
  for (let i = 0; i < 10; i++) VENDUS.set(String(10000 + i), now - J);
  VENDUS.set('20000', now - J);
  for (let i = 0; i < 30; i++) VENDUS.set(String(60000 + i), now - J);   // 30 ventes de l'autre compte sur « ub »
  for (let i = 0; i < 20; i++) VENDUS.set(String(50000 + i), now - J);   // la version en réserve vend beaucoup : montrée, jamais classée
  let ventesLues = true;
  const ENREG = [];
  const code = [bloc(BG, '// <reglages-auto-ligne>', '// </reglages-auto-ligne>'), bloc(BG, '// <message-sur-regle>', '// </message-sur-regle>'), bloc(BG, '// <favoris-perso-regle>', '// </favoris-perso-regle>'), B,
    fonctionBG('favPersoCompte'), fonctionBG('classementFavorisCompte'), fonctionBG('favorisPersoCarte')].join('\n');
  const c = { Intl, Date, Math, Number, String, Array, Object, Set, Map, JSON, RegExp, isFinite, Promise, encodeURIComponent, FAVORIS_CARTE_MAX: 15, FAV_ENVOIS: 'vrmFavorisEnvois',
    noterDiag: () => {}, noterJournal: () => {}, ongletCarte: () => ({ url: 'https://www.vinted.fr/' }), domOnglet: () => 'www.vinted.fr', compteConnecte: async () => '111',
    chrome: { storage: { local: { get: async (k) => ({ [k]: JSON.parse(JSON.stringify(k === 'vrmFavorisEnvois' ? envois : {})) }) } } },
    bleamCompte: async () => ({ favMessages: PERSO }),
    // (28 déc.) la forme servie par `fpVentesDatees` : Map annonce → date, et `.acheteurs` (annonce → acheteur LU) — ici le
    // destinataire du message (90000 + n° d'annonce) : la règle exige la même personne.
    fpVentesDatees: async (uid, items) => { if (!ventesLues) return null; const m = new Map(items.filter((i) => VENDUS.has(String(i))).map((i) => [String(i), VENDUS.get(String(i))])); m.acheteurs = new Map([...m.keys()].map((i) => [i, String(90000 + Number(i))])); return m; },
    getStoredAccounts: async () => [],
    reglagesFavorisCarte: async (m) => { ENREG.push({ copie: JSON.parse(JSON.stringify(m)) }); return { ok: true }; },
    reglageAutoCarte: async (m) => { ENREG.push({ perso: JSON.parse(JSON.stringify(m.valeur.valeur)) }); PERSO = m.valeur.valeur; return { ok: true, relu: true }; } };
  try { vm.runInNewContext(code + '\n;globalThis.__f = { favorisPersoCarte, classementFavorisCompte, choisirMessageFavori, fpReglage };', c); }
  catch (e) { dit(false, 'K8 le fond (classementFavorisCompte, favorisPersoCarte) ne se charge pas', e.message); return; }
  const F = c.__f, S = { tab: { url: 'https://www.vinted.fr/' } };
  if (typeof F.classementFavorisCompte !== 'function') { dit(false, 'K8 `classementFavorisCompte` absent du fond'); return; }
  const K = JSON.parse(JSON.stringify(await F.classementFavorisCompte('111', 30, null)));
  const g = (x) => K.groupes.find((y) => y.g === x);
  const un = g('un'), r1 = g('r:r1'), autre = g('autre');
  dit(K.compte === '111' && un && un.meilleure === 'ua' && un.lignes.find((l) => l.cle === 'ub').ventes === 1 && un.envoyes === 105, 'K8 le compte de l’onglet seul : « ua » 10/40 meilleure, « ub » 1 vente (pas les 30 de l’autre compte), 105 envoyés « 1 article »', JSON.stringify(un));
  dit(r1 && r1.raison === 'une_seule' && r1.meilleure === null && autre && autre.lignes.length === 1 && autre.lignes[0].cle === 'zz' && autre.lignes[0].ventes === 20 && autre.meilleure === null && autre.lignes[0].rang == null, 'K8 la règle est un groupe à part ; la version EN RÉSERVE (20 ventes) est montrée, jamais classée', JSON.stringify({ r1, autre }));
  ventesLues = false;
  const N = await F.classementFavorisCompte('111', 30, null);
  dit(N === null, 'K8 ventes pas lues ⇒ null (« pas su »), jamais un classement à 0', JSON.stringify(N));
  ventesLues = true;
  // K9
  const r0 = await F.favorisPersoCarte({ quoi: 'garder', groupe: 'un', cle: 'ua', jours: 30 }, S);
  dit(r0.ok === false && r0.code === 'confirmation' && ENREG.length === 0, 'K9 sans SON « Oui » : refusé, rien écrit', JSON.stringify(r0));
  const r1b = await F.favorisPersoCarte({ quoi: 'garder', confirme: true, groupe: 'un', cle: 'ub', jours: 30 }, S);
  dit(r1b.ok === false && ENREG.length === 0, 'K9 une version qui n’est PAS la meilleure : refusé, rien écrit', JSON.stringify(r1b));
  const r2 = await F.favorisPersoCarte({ quoi: 'garder', confirme: true, groupe: 'un', cle: 'ua', jours: 30 }, S);
  const P = ENREG.find((x) => x.perso), Cp = ENREG.find((x) => x.copie);
  const ids = (l) => (l || []).map((v) => v.id).join();
  dit(r2.ok === true && P && ids(P.perso.un) === 'ua' && ids(P.perso.reserve) === 'ub,uc,zz' && P.perso.reserve.filter((v) => v.g === 'un').length === 3 && P.perso.reserve.find((v) => v.id === 'ub').texte === 'Salut {pseudo} !',
    'K9 « Oui, garder » : « ua » seule, « ub » et « uc » EN RÉSERVE avec leur texte (l’ancienne réserve gardée)', JSON.stringify(P && P.perso));
  dit(P && ids(P.perso.regles[0].textes) === 'r1v1,r1v2' && Cp && Cp.copie.offre === undefined && Cp.copie.rythme === undefined && Cp.copie.message === 'Bonjour {pseudo}, il te plaît ?',
    'K9 la règle, l’offre et le rythme ne changent pas ; la copie d’avant = la meilleure', JSON.stringify(Cp));
  // La règle du choix ne tire jamais une version en réserve.
  let vus = new Set(); let i = 0;
  const R = F.fpReglage(P ? P.perso : PERSO);
  for (; i < 200; i++) { const x = F.choisirMessageFavori({ reglage: R, ancien: null, fav: { pseudo: 'bob', article: 'x', prix: 50 }, offre: null, ctx: { heure: 12, jour: 2 }, lotPermis: false, hasard: () => i / 200 }); if (x.ok) vus.add(x.version.cle); }
  dit(vus.size === 1 && vus.has('ua'), 'K9 200 tirages : seule « ua » part (aucune version en réserve)', [...vus].join());
}
(async () => {
  if (module.exports.k7) await module.exports.k7();
  await fond();
  fin();
})().catch((e) => { dit(false, 'exception', e && e.stack); fin(); });
