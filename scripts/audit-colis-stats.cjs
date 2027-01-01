// scripts/audit-colis-stats.cjs
// ────────────────────────────────────────────────────────────────────────────
// (30 déc. 2026, lot colisstats) LES COLIS ARRIVÉS ET RETIRÉS, JOUR PAR JOUR — Achats → À retirer → « Arrivés et retirés ».
// Julien : « combien de colis sont arrivés aujourd'hui, combien ont été retirés aujourd'hui, et comme ça toute la semaine […]
// trier par point relais, par transporteur […] en fonction des comptes Kops, de Vinted. Si on ajoute un compte, ça actualise. »
// EXÉCUTE la règle (src/colis/statsColis.js) et l'import des achats d'outil (src/importAchatsCsv.js) sur des données INVENTÉES
// à la FORME de la base (lignes d'Achats `colisStat`, colis d'e-mail projetés, frises `transp_*.evenements` et `etapes` Vinted) —
// aucun vrai n°, aucun vrai lieu, aucun vrai compte.
//   C1  un colis UNE fois : Vinted + Kops + e-mail par n° de suivi, code, transaction, conversation ; deux achats au même
//       titre : deux ; deux n° de suivi différents : deux ;
//   C2  la date d'arrivée PROUVÉE : frise du transporteur > e-mail sûr > étape Vinted > conversation > outil ; une borne n'est
//       pas une arrivée ; retiré sans arrivée lue = arrivé SANS date (jamais au jour du calcul) ;
//   C3  hors comptes : annulé, à domicile, e-mail sans identité (compté à part), envoi ;
//   C4  le jour de Paris, la semaine du lundi, le mois du 1er, les 7 derniers jours ; un instant futur n'entre dans aucune case ;
//   C5  filtres point / transporteur / compte, répartition (chaque dimension avec les AUTRES filtres) ;
//   C6  un compte AJOUTÉ (Vinted ou Kops) : toute son histoire entre, les autres chiffres ne bougent pas ; un compte retiré sort ;
//   C7  couverture : les comptes jamais lus ou pas relus depuis 3 jours sont nommés ; rien lu ⇒ null, en lecture ⇒ undefined ;
//   C8  l'import Kops garde la date « disponible » de l'outil ; l'écran ne porte aucune règle (il importe celles-ci).
// `--prouve` : réaffaiblit chaque règle, chaque mutation doit rendre ROUGE. `--seul=C1,C3`. Lancé depuis l'arbre d'avant
// (AUDIT_RACINE, §6.1) il est rouge : la règle n'existait pas.
// ────────────────────────────────────────────────────────────────────────────
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');

const F = 'src/colis/statsColis.js';
const MUTATIONS = {
  'sans-identite-reunie': ['C1', F, '  const groupes = grouperParIdentite(L, { codesDe: (e) => e.ids.codes, suiviDe: (e) => e.ids.suivis, txDe: (e) => e.ids.txs });', '  const groupes = L.map((_, k) => [k]);'],
  'suivi-brut': ['C1', F, "const suiviNorm = (s) => { const k = String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, '');", "const suiviNorm = (s) => { const k = String(s == null ? '' : s);"],
  'conv-oubliee': ['C1', F, "...(cs.codes || []).map(codeNorm).filter(Boolean), ...(conv ? ['conv:' + conv] : [])]", '...(cs.codes || []).map(codeNorm).filter(Boolean)]'],
  'borne-vaut-arrivee': ['C2', F, "  const e = email && email.sur === 'oui' ? msDe(email.ms) : null;", '  const e = email ? msDe(email.ms) : null;'],
  'email-avant-transporteur': ['C2', F, "export const SOURCES_ARRIVEE = Object.freeze(['transporteur', 'email', 'vinted', 'outil']);", "export const SOURCES_ARRIVEE = Object.freeze(['email', 'transporteur', 'vinted', 'outil']);"],
  'sans-date-au-jour': ['C2', F, "  const jourOk = (ms) => { if (!ms) return '';", '  const jourOk = (ms) => { if (!ms) return auj;'],
  'annule-compte': ['C3', F, "    if (st.step === 0 || st.annule || l.statut === 'annule') continue;", ''],
  'domicile-compte': ['C3', F, "    if (l.livraison === 'domicile' || cs.domicile || (l.destination && l.destination.connu && l.destination.sorte === 'domicile')) continue;", ''],
  'sans-identite-comptee': ['C3', F, '    if (!su && !co && !conv && !tx) { if (arrive) sansIdentite++; continue; }', ''],
  'heure-utc': ['C4', F, "  const jourOk = (ms) => { if (!ms) return ''; const j = jourParis(ms);", "  const jourOk = (ms) => { if (!ms) return ''; const j = new Date(ms).toISOString().slice(0, 10);"],
  'semaine-dimanche': ['C4', F, '  return jourDecale(jour, -((d.getUTCDay() + 6) % 7));', '  return jourDecale(jour, -d.getUTCDay());'],
  'futur-compte': ['C4', F, "return j && j <= auj ? j : ''; };", "return j || ''; };"],
  'filtre-ignore': ['C5', F, '  const L = colis.filter((c) => passe(c));', '  const L = colis;'],
  'repartition-filtree-sur-elle': ['C5', F, '      if (!passe(c, dim)) continue;', '      if (!passe(c)) continue;'],
  'histoire-coupee': ['C6', F, 'export const NB_CASES = Object.freeze({ jour: 14, semaine: 8, mois: 12 });', 'export const NB_CASES = Object.freeze({ jour: 14, semaine: 8, mois: 1 });'],
  'kops-oublie': ['C6', F, '    if (!l || l.lot === true && !l.cle) continue;', "    if (!l || l.lot === true && !l.cle || l.via === 'kops') continue;"],
  'tous-lus': ['C7', F, '    anciens: C.filter((c) => !msDe(c.luMs) || maintenant - msDe(c.luMs) > VIEUX_MS)', '    anciens: C.filter((c) => false)'],
  'pas-su-zero': ['C7', F, '  if (!Array.isArray(colis)) return null;', '  if (!Array.isArray(colis)) colis = [];'],
  'disponible-perdu': ['C8', 'src/importAchatsCsv.js', '  if (rec.disponible && Number.isFinite(Date.parse(rec.disponible))) o._disponibleLe = String(rec.disponible);', ''],
};
const ARG_PROUVE = process.argv.find((x) => x.startsWith('--prouve'));
if (ARG_PROUVE) {
  let ok = 0;
  const seules = ARG_PROUVE.includes('=') ? ARG_PROUVE.split('=')[1].split(',') : null;
  const choisies = Object.entries(MUTATIONS).filter(([nom]) => !seules || seules.includes(nom));
  for (const [nom, [scen, f, de, vers]] of choisies) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-cst-'));
    fs.copyFileSync(path.join(R, 'package.json'), path.join(t, 'package.json'));
    fs.symlinkSync(fs.realpathSync(path.join(R, 'api')), path.join(t, 'api'));
    fs.mkdirSync(path.join(t, 'src'));
    const dossier = f.split('/')[1];
    for (const e of fs.readdirSync(path.join(R, 'src'))) {
      if (e === dossier) fs.cpSync(path.join(R, 'src', e), path.join(t, 'src', e), { recursive: true });
      else fs.symlinkSync(fs.realpathSync(path.join(R, 'src', e)), path.join(t, 'src', e));
    }
    const src = fs.readFileSync(path.join(t, f), 'utf8');
    if (src.split(de).length !== 2) { console.log(`❌ mutation ${nom} : ancre ${src.includes(de) ? 'pas unique' : 'introuvable'} dans ${f}`); fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(path.join(t, f), src.replace(de, vers));
    const r = spawnSync(process.execPath, [__filename, `--seul=${scen}`], { env: { ...process.env, AUDIT_RACINE: t }, encoding: 'utf8', timeout: 120000 });
    const rouges = (String(r.stdout || '').match(/^❌/gm) || []).length;
    const tombe = r.status !== 0 && rouges > 0;
    if (tombe) ok++;
    console.log(`${tombe ? '✅' : '❌'} mutation « ${nom} » (${scen}) ⇒ ${tombe ? rouges + ' rouge(s)' : 'VERTE (le contrôle ne la voit pas)'}`);
    if (!tombe) console.log(String(r.stdout || r.stderr || '').split('\n').slice(-8).join('\n'));
    fs.rmSync(t, { recursive: true, force: true });
  }
  const n = choisies.length;
  console.log(ok === n ? `\n✅ ${ok}/${n} mutations attrapées` : `\n❌ ${n - ok} mutation(s) non attrapée(s)`);
  process.exit(ok === n ? 0 : 1);
}
const SEUL = (() => { const a = process.argv.find((x) => x.startsWith('--seul=')); return a ? a.split('=')[1].split(',') : null; })();
const veut = (n) => !SEUL || SEUL.includes(n);
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const egal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const vu = (x) => JSON.stringify(x);

(async () => {
  let M, I;
  try {
    M = await import(pathToFileURL(path.join(R, F)).href);
    I = await import(pathToFileURL(path.join(R, 'src/importAchatsCsv.js')).href);
  } catch (e) { dit(false, 'la règle des colis arrivés et retirés existe (src/colis/statsColis.js)', String(e && e.message || e).slice(0, 200)); process.exit(1); }
  const { colisDesAchats, colisDesEmails, unirColis, statsColis, friseTransporteur, preuveArrivee } = M;
  // Mercredi 30 déc. 2026, 15 h à Paris. Lundi = 28 déc.
  const NOW = Date.parse('2026-12-30T14:00:00Z');
  const P = (iso) => Date.parse(iso);
  const JOUR = 864e5;
  // Une ligne d'Achats à la forme de `lignesAchatsCalc` (Comptabilite.jsx) : cle = n° de transaction, compteCle, via, etape,
  // retrait { ms, source }, transporteur { cle }, point { cle, nom, cp, ville }, colisStat { suivis, codes, conversation, email, conv, outil }.
  const achat = (cle, o = {}) => ({ cle, compte: o.compte || 'acheteuse_a', compteCle: o.compteCle || 'vinted:101', site: 'vinted', via: o.via || '',
    etape: { step: o.step != null ? o.step : 4, ...(o.etape || {}) }, statut: o.statut || '', retrait: o.retrait || null, livraison: o.livraison || '',
    transporteur: o.tr ? { cle: o.tr } : null, point: o.point || null, luListeMs: o.lu || null,
    colisStat: { suivis: o.suivis || [], codes: o.codes || [], conversation: o.conv || '', email: o.email || null, conv: o.convArr || null, outil: o.outil || null } });
  const PT1 = { cle: 'pt-1', nom: 'Tabac du Port', cp: '35260', ville: 'Cancale' };
  const PT2 = { cle: 'pt-2', nom: 'Épicerie Centrale', cp: '35400', ville: 'Saint-Malo' };
  const calc = (lignes, emails = [], opts = {}) => {
    const e = colisDesEmails(emails);
    return statsColis(unirColis([...colisDesAchats(lignes, { frises: opts.frises || null }), ...e.colis]), { maintenant: NOW, sansIdentite: e.sansIdentite, ...opts });
  };

  if (veut('C1')) {
    // Vinted (n° espacé), Kops (même commande, n° compact), e-mail (même n°), e-mail (même code seulement), e-mail (même conversation).
    const L = [
      achat('70001', { suivis: ['MR 1234 5678'], codes: ['AB12CD'], conv: '9001', tr: 'mondialrelay', point: PT1, email: { ms: P('2026-12-30T08:00:00Z'), sur: 'oui' }, retrait: { ms: P('2026-12-30T12:00:00Z'), source: 'transporteur' } }),
      achat('kops-c1', { via: 'kops', compteCle: 'kops:7', compte: 'acheteuse_a', suivis: ['MR12345678'], tr: 'mondialrelay', point: PT1, outil: '2026-12-30T09:00:00Z' }),
    ];
    const E = [
      { cle: 'e1', suivi: 'MR12345678', arrivee: { ms: P('2026-12-30T08:05:00Z'), sur: 'oui' }, transporteur: 'mondialrelay' },
      { cle: 'e2', code: 'ab12cd', arrivee: { ms: P('2026-12-30T08:10:00Z'), sur: 'oui' } },
      { cle: 'e3', conv: '9001', auPoint: true },
    ];
    const S = calc(L, E);
    dit(S.aujourdhui.arrives === 1 && S.aujourdhui.retires === 1 && S.n === 1, 'C1 Vinted + Kops + 3 e-mails du même colis (n°, code, conversation) : 1 arrivé, 1 retiré', vu(S.aujourdhui) + ' n=' + S.n);
    // Deux achats au MÊME titre, deux n° : deux colis. Deux e-mails, deux n° différents : deux colis.
    const L2 = [achat('70011', { suivis: ['CP111111111FR'], email: { ms: P('2026-12-30T07:00:00Z'), sur: 'oui' } }), achat('70012', { suivis: ['CP222222222FR'], email: { ms: P('2026-12-30T07:00:00Z'), sur: 'oui' } })];
    L2.forEach((l) => { l.titre = 'Nike Air Max 90'; });
    const S2 = calc(L2, [{ cle: 'x1', suivi: 'XX11111111', arrivee: { ms: P('2026-12-30T07:00:00Z'), sur: 'oui' } }, { cle: 'x2', suivi: 'XX22222222', arrivee: { ms: P('2026-12-30T07:00:00Z'), sur: 'oui' } }]);
    dit(S2.aujourdhui.arrives === 4, 'C1 deux achats au même titre et deux e-mails à deux n° : 4 colis, jamais réunis par le titre', vu(S2.aujourdhui));
  }

  if (veut('C2')) {
    const frT = friseTransporteur([{ at: '2026-12-28T09:00:00Z', code: '', libelle: 'Colis disponible au point de retrait' }, { at: '2026-12-29T10:00:00Z', code: '', libelle: 'Colis livré' }], 'mondialrelay');
    const frises = new Map([['70021', { friseT: frT, friseV: null }], ['70024', { friseT: null, friseV: [{ code: 'shipped', ms: P('2026-12-26T09:00:00Z') }, { code: 'available_for_pickup', ms: P('2026-12-29T07:00:00Z') }] }]]);
    const L = [
      achat('70021', { suivis: ['MR21212121'], email: { ms: P('2026-12-30T08:00:00Z'), sur: 'oui' } }),         // frise : le 28 (pas l'e-mail du 30)
      achat('70022', { suivis: ['MR22222222'], email: { ms: P('2026-12-30T08:00:00Z'), sur: 'borne' } }),       // borne : pas d'arrivée
      achat('70023', { suivis: ['MR23232323'], retrait: { ms: P('2026-12-30T10:00:00Z'), source: 'vinted' } }), // retiré, arrivée pas lue
      achat('70024', { suivis: ['MR24242424'] }),                                                                // étape Vinted du 29
      achat('70025', { suivis: ['MR25252525'], step: 3, retrait: { ms: null, source: 'clic' } }),               // retiré sans date
    ];
    const S = calc(L, [], { frises });
    const c = Object.fromEntries(S.cases.map((x) => [x.cle, x]));
    dit(c['2026-12-28'].arrives === 1 && c['2026-12-29'].arrives === 1 && c['2026-12-30'].arrives === 0, 'C2 la frise du transporteur (28) passe avant l’e-mail (30) ; l’étape Vinted (29) date l’arrivée ; une borne n’est pas une arrivée', vu(S.cases.slice(-3)));
    dit(S.sansDate.arrives === 2 && S.sansDate.retires === 1 && S.aujourdhui.retires === 1 && S.aujourdhui.arrives === 0 && S.n === 4, 'C2 retiré sans arrivée lue : arrivé SANS date (2), retiré sans date (1), jamais au jour du calcul ; la borne seule : aucun colis compté', vu(S.sansDate) + ' ' + vu(S.aujourdhui) + ' n=' + S.n);
    // Le même colis vu par sa frise (le 28) et par un e-mail plus ancien (le 26, mal daté) : la frise du transporteur fait foi.
    const Su = calc([achat('70026', { suivis: ['MR26262626'] })], [{ cle: 'e26', suivi: 'MR26262626', arrivee: { ms: P('2026-12-26T08:00:00Z'), sur: 'oui' } }], { frises: new Map([['70026', { friseT: [{ ms: P('2026-12-28T08:00:00Z'), dispo: true }] }]]) });
    const cu = Object.fromEntries(Su.cases.map((x) => [x.cle, x.arrives]));
    dit(Su.n === 1 && cu['2026-12-28'] === 1 && cu['2026-12-26'] === 0 && Su.parSource.arrivee.transporteur === 1, 'C2 un colis vu par le transporteur ET un e-mail : la date du transporteur', vu(Su.parSource));
    const p = preuveArrivee({ email: { ms: P('2026-12-30T08:00:00Z'), sur: 'oui' }, friseT: [{ ms: P('2026-12-29T08:00:00Z'), dispo: true }] });
    dit(p && p.source === 'transporteur' && p.ms === P('2026-12-29T08:00:00Z'), 'C2 la source de l’arrivée : le transporteur d’abord', vu(p));
  }

  if (veut('C3')) {
    const L = [
      achat('70031', { suivis: ['MR31313131'], step: 0, email: { ms: P('2026-12-30T08:00:00Z'), sur: 'oui' } }),
      achat('70032', { suivis: ['MR32323232'], statut: 'annule', email: { ms: P('2026-12-30T08:00:00Z'), sur: 'oui' } }),
      achat('70033', { suivis: ['CO33333333FR'], livraison: 'domicile', retrait: { ms: P('2026-12-30T08:00:00Z'), source: 'transporteur' } }),
      achat('70034', { suivis: ['MR34343434'], email: { ms: P('2026-12-30T08:00:00Z'), sur: 'oui' } }),
    ];
    const S = calc(L, [{ cle: 'sans', arrivee: { ms: P('2026-12-30T09:00:00Z'), sur: 'oui' } }, { cle: 'sans2', auPoint: true }]);
    dit(S.aujourdhui.arrives === 1 && S.aujourdhui.retires === 0, 'C3 annulé (étape 0 ou statut) et livré à domicile : pas comptés ; le colis au point : compté', vu(S.aujourdhui));
    dit(S.sansIdentite === 2 && S.n === 1, 'C3 un e-mail sans n°, code, conversation ni transaction : pas compté, compté À PART (2)', 'sansIdentite=' + S.sansIdentite + ' n=' + S.n);
  }

  if (veut('C4')) {
    const L = [
      achat('70041', { suivis: ['MR41414141'], email: { ms: P('2026-12-29T23:30:00Z'), sur: 'oui' } }),   // 30 déc. 00:30 à Paris
      achat('70042', { suivis: ['MR42424242'], email: { ms: P('2026-12-27T22:30:00Z'), sur: 'oui' } }),   // 27 déc. 23:30 (dimanche)
      achat('70043', { suivis: ['MR43434343'], email: { ms: P('2026-12-28T00:30:00Z'), sur: 'oui' } }),   // lundi 28
      achat('70044', { suivis: ['MR44444444'], email: { ms: P('2026-12-24T09:00:00Z'), sur: 'oui' } }),   // jeudi 24
      achat('70045', { suivis: ['MR45454545'], email: { ms: NOW + 3 * JOUR, sur: 'oui' } }),               // futur
      achat('70046', { suivis: ['MR46464646'], email: { ms: P('2026-11-30T23:30:00Z'), sur: 'oui' } }),   // 1er déc. 00:30 à Paris
    ];
    const S = calc(L);
    dit(S.aujourdhui.arrives === 1, 'C4 23 h 30 UTC le 29 = le 30 à Paris : aujourd’hui', vu(S.aujourdhui));
    dit(S.semaine.arrives === 2 && S.sept.arrives === 4, 'C4 la semaine part du LUNDI (2) ; les 7 derniers jours (4)', 'semaine=' + vu(S.semaine) + ' sept=' + vu(S.sept));
    dit(S.ceMois.arrives === 5, 'C4 le mois de Paris (1er déc. 00 h 30 compris) : 5', vu(S.ceMois));
    const caseSum = S.cases.reduce((s, c) => s + c.arrives, 0);
    dit(S.total.arrives === 6 && S.sansDate.arrives === 0 && caseSum === S.fenetre.arrives && caseSum === 4, 'C4 le colis daté dans le futur : dans le total seulement, ni dans une case ni « sans date »', `total=${S.total.arrives} sansDate=${S.sansDate.arrives} cases=${caseSum}`);
    const Sw = calc(L, [], { grain: 'semaine' });
    const w = Object.fromEntries(Sw.cases.map((x) => [x.cle, x.arrives]));
    dit(w['2026-12-28'] === 2 && w['2026-12-21'] === 2 && w['2026-11-30'] === 1 && Sw.cases.length === 8, 'C4 grain semaine : cases du lundi (28 : 2 · 21 : 2 · 30 nov. : 1), 8 semaines', vu(w));
  }

  if (veut('C5')) {
    const L = [
      achat('70051', { suivis: ['MR51515151'], tr: 'mondialrelay', point: PT1, email: { ms: P('2026-12-30T08:00:00Z'), sur: 'oui' } }),
      achat('70052', { suivis: ['MR52525252'], tr: 'mondialrelay', point: PT2, compteCle: 'vinted:202', compte: 'acheteuse_b', email: { ms: P('2026-12-30T08:00:00Z'), sur: 'oui' } }),
      achat('70053', { suivis: ['CP535353535FR'], tr: 'chronopost', point: PT1, email: { ms: P('2026-12-29T08:00:00Z'), sur: 'oui' }, retrait: { ms: P('2026-12-30T09:00:00Z'), source: 'email' } }),
      achat('70054', { suivis: ['XX54545454'], email: { ms: P('2026-12-29T08:00:00Z'), sur: 'oui' } }),   // point et transporteur pas lus
    ];
    const tous = calc(L);
    const parP = calc(L, [], { filtre: { point: 'tabacduport|35260' } });
    const parT = calc(L, [], { filtre: { transporteur: 'mondialrelay' } });
    const parPT = calc(L, [], { filtre: { point: 'tabacduport|35260', transporteur: 'mondialrelay' } });
    dit(tous.fenetre.arrives === 4 && parP.fenetre.arrives === 2 && parT.fenetre.arrives === 2 && parPT.fenetre.arrives === 1 && parP.fenetre.retires === 1,
      'C5 filtres point (2), transporteur (2), les deux (1) ; le retrait suit le colis filtré', `${tous.fenetre.arrives}/${parP.fenetre.arrives}/${parT.fenetre.arrives}/${parPT.fenetre.arrives}`);
    const rp = parT.repartition.point;
    dit(rp.length === 2 && rp.find((x) => x.cle === 'tabacduport|35260').arrives === 1 && rp.find((x) => x.cle === 'epiceriecentrale|35400').arrives === 1, 'C5 la répartition par point garde le filtre transporteur, pas le sien', vu(rp.map((x) => [x.cle, x.arrives])));
    const rpp = parP.repartition.point;
    dit(rpp.length === 3 && rpp[rpp.length - 1].cle === '?', 'C5 la liste des points ignore le filtre point (on change de point sans l’effacer) ; « pas lu » en dernier', vu(rpp.map((x) => x.cle)));
    const rt = tous.repartition.transporteur.map((x) => [x.cle, x.arrives, x.retires]);
    dit(egal(rt, [['mondialrelay', 2, 0], ['chronopost', 1, 1], ['?', 1, 0]]), 'C5 par transporteur : Mondial Relay 2, Chronopost 1 + 1 retiré, pas lu 1', vu(rt));
    const pc = calc(L, [], { filtre: { compte: 'vinted:202' } });
    dit(pc.fenetre.arrives === 1 && pc.repartition.compte.length === 2, 'C5 filtre compte', vu(pc.fenetre));
  }

  if (veut('C6')) {
    // Le compte Vinted A seul, puis on AJOUTE un compte Kops (B) dont l'histoire remonte à septembre, puis on retire A.
    const A = [achat('70061', { suivis: ['MR61616161'], email: { ms: P('2026-12-30T08:00:00Z'), sur: 'oui' } }), achat('70062', { suivis: ['MR62626262'], email: { ms: P('2026-12-15T08:00:00Z'), sur: 'oui' }, retrait: { ms: P('2026-12-16T08:00:00Z'), source: 'transporteur' } })];
    const B = [
      achat('80001', { via: 'kops', compteCle: 'kops:9', compte: 'acheteuse_kops', suivis: ['CP800000001FR'], outil: '2026-09-12T10:00:00Z', retrait: { ms: P('2026-09-14T10:00:00Z'), source: 'regle' } }),
      achat('80002', { via: 'kops', compteCle: 'kops:9', compte: 'acheteuse_kops', suivis: ['CP800000002FR'], outil: '2026-10-03T10:00:00Z' }),
      achat('80003', { via: 'kops', compteCle: 'kops:9', compte: 'acheteuse_kops', suivis: ['CP800000003FR'], outil: '2026-12-30T07:00:00Z' }),
    ];
    const m = (S) => Object.fromEntries(S.cases.map((x) => [x.cle, [x.arrives, x.retires]]));
    const s1 = calc(A, [], { grain: 'mois' }), s2 = calc([...A, ...B], [], { grain: 'mois' }), s3 = calc(B, [], { grain: 'mois' });
    const a1 = m(s1), a2 = m(s2), a3 = m(s3);
    dit(egal(a2['2026-09'], [1, 1]) && egal(a2['2026-10'], [1, 0]) && egal(a2['2026-12'], [3, 1]) && s2.aujourdhui.arrives === 2,
      'C6 compte Kops ajouté : son histoire (sept., oct.) entre dans les mois, aujourd’hui 2', vu({ sep: a2['2026-09'], oct: a2['2026-10'], dec: a2['2026-12'] }));
    dit(egal(a1['2026-12'], [2, 1]) && egal(a1['2026-09'], [0, 0]) && s1.aujourdhui.arrives === 1, 'C6 avant l’ajout : décembre 2 + 1 retiré, rien en septembre', vu(a1['2026-12']));
    dit(egal(a3['2026-12'], [1, 0]) && s3.repartition.compte.length === 1 && s3.repartition.compte[0].cle === 'kops:9', 'C6 le compte Vinted retiré (filtre d’Achats) : il sort de tous les totaux', vu(s3.repartition.compte.map((x) => x.cle)));
  }

  if (veut('C7')) {
    const L = [achat('70071', { suivis: ['MR71717171'], email: { ms: P('2026-12-30T08:00:00Z'), sur: 'oui' } })];
    const comptes = [{ cle: 'vinted:101', nom: 'acheteuse_a', luMs: NOW - 3600e3 }, { cle: 'kops:7', nom: 'acheteuse_kops', outil: 'kops', luMs: NOW - 5 * JOUR }, { cle: 'vinted:303', nom: 'acheteuse_c', luMs: null }];
    const S = calc(L, [], { comptes });
    dit(S.couverture && S.couverture.n === 3 && S.couverture.lus === 1 && egal(S.couverture.anciens.map((x) => x.cle), ['kops:7', 'vinted:303']), 'C7 comptes pas relus depuis 3 jours ou jamais lus : NOMMÉS', vu(S.couverture));
    dit(statsColis(null) === null && statsColis(undefined) === undefined, 'C7 rien lu ⇒ null (« — ») ; en lecture ⇒ undefined (jamais 0)');
  }

  if (veut('C8')) {
    let o = null; try { o = I.commandeDeRec({ transaction: '90001', role: 'achat', compte: 'a', article: 'Article', prix: 10, suivi: 'MR90009000', point: 'Tabac', disponible: '2026-12-29T10:00:00Z' }); } catch (_) { o = null; }
    const src = fs.readFileSync(path.join(R, 'src/importAchatsCsv.js'), 'utf8');
    const ok = o ? o._disponibleLe === '2026-12-29T10:00:00Z' : /o\._disponibleLe\s*=\s*String\(rec\.disponible\)/.test(src.replace(/\/\/[^\n]*/g, ''));
    dit(ok, 'C8 l’import des achats d’outil (Kops) garde la date « disponible au point » lue', o ? vu(o._disponibleLe) : 'lu dans la source');
    const ecran = fs.readFileSync(path.join(R, 'src/natif/ecrans/ColisStats.jsx'), 'utf8').replace(/\/\/[^\n]*/g, '');
    dit(/from '\.\.\/\.\.\/colis\/statsColis\.js'/.test(ecran) && !/jourParis|grouperParIdentite|preuveDuRetrait/.test(ecran), 'C8 l’écran importe la règle et n’en porte aucune (ni jour, ni identité, ni retrait)');
  }

  console.log(ko ? `\n❌ audit-colis-stats : ${ko} rouge(s)` : '\n✅ audit-colis-stats : tout est vert');
  process.exit(ko ? 1 : 0);
})();
