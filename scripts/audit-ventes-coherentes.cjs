#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — VENTES : CHAQUE ONGLET NE MONTRE QUE CE QUI LE CONCERNE (31 déc., lot v19-ventes)
//  Julien : « Dans Ventes, En route, on a “38 argent reçu” : je vois pas du tout le rapport, c'est pas cohérent » ; Terminées : « un
//  chiffre d'affaires, des statistiques » ; « il faudrait afficher le compte, et pouvoir trier par compte ».
//  EXÉCUTE les vraies règles (src/ventes/enRoute.js, bandeTerminees.js, montantAExpedier.js) ; ventes inventées.
//      node scripts/audit-ventes-coherentes.cjs            ⇒ vérifie
//      node scripts/audit-ventes-coherentes.cjs --mutation ⇒ chaque règle réaffaiblie dans une copie : l'audit doit rougir
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const R = path.join(__dirname, '..');
const SRC = process.env.VCO_SRC || R;
const ER = 'src/ventes/enRoute.js', BT = 'src/ventes/bandeTerminees.js', CO = 'src/ecrans/Comptabilite.jsx', VT = 'src/ecrans/VentesToutes.jsx', TR = 'src/ventes/TeteRoute.jsx', SF = 'src/ventes/SelonFiltreVentes.jsx';
const MUTS = {
  'argent-recu-en-route': [ER, "(pisteDe(r) || {}).groupe !== 'argent' && ", ''],
  'retour-attendu': [ER, "!== 'argent' && etapeRoute(r) !== 'retour'", "!== 'argent'"],
  'livre-sous-en-chemin': [ER, "|| (r && Array.isArray(r.etapes) && statutRangee(r) !== 'route')", ''],
  'mot-de-vinted-ignore': [ER, '/^(livr|terminée)/i.test(mot)', 'false'],
  'relais-ignore': [ER, "/^au (point )?relais|point relais/i.test(mot)", 'false'],
  'autres-hors-compte': [ER, 'const tout = [...rangs, ...(autres || [])]', 'const tout = [...rangs]'],
  'liste-pas-lue-vide': [ER, 'if (!Array.isArray(rangs)) return null;', 'rangs = rangs || [];'],
  'choix-cache': [ER, "lu.etapes[choix].length ? choix : ''", "true ? choix : ''"],
  'voisine-vide': [BT, 'if (n) return { p: x.p, n };', 'return { p: x.p, n };'],
  'inconnu-vaut-zero': [BT, 'if (v == null) inconnus++;', 'if (v == null) connus++;'],
  'devise-melangee': [BT, "else if (dev !== 'EUR') parDevise", "else if (dev === 'XXX') parDevise"],
  'moyen-sur-tout': [BT, 'Math.round(vendu / connus)', 'Math.round(vendu / lignes.length)'],
  'benefice-annulee': [BT, "x.etat !== 'annulee' && ", ''],
  'benefice-devine': [BT, 'Number.isFinite(x.c)', 'true'],
  'sans-date-dans-le-mois': [BT, "if (!Number.isFinite(l.t)) return 'hors';", "if (!Number.isFinite(l.t)) return 'dans';"],
  'date-de-vente-revient': [BT, "if (Number.isFinite(l.recuT)) return", "if (false) return"],
  'pas-su-tu': [BT, "? 'passu' : 'hors';", "? 'hors' : 'hors';"],
  'pas-su-compte': [BT, "export const dansPeriode = (l, depuis) => situer(l, depuis) === 'dans'", "export const dansPeriode = (l, depuis) => situer(l, depuis) !== 'hors'"],
  'vue-finie-ignoree': [BT, "if (Number.isFinite(l.finiA) && l.finiA < depuis) return 'hors';", ''],
  'versement-d-une-autre': [BT, 'ms(v[String(l.id)])', 'ms(Object.values(v)[0])'],
  'au-plus-tu': [BT, "if (x.etat === 'partiel') auPlus = true;", ''],
  'compte-devine': [SF, '!!x.compte && noms.has(x.compte)', 'true'],
  'somme-hors-offre': [TR, 'calculs === true && !auMoins ?', '!auMoins ?'],
  'mes-envois-revient': [CO, 'retoursBloc={!baseKO', 'z={<MesEnvois groupes={null}/>} retoursBloc={!baseKO'],
  'bande-hors-liste': [VT, 'calculerBande(lignes.filter(', 'calculerBande(lignesTous.filter('],
  'transporteur-de-la-ligne': [VT, "NET_VENTES.transporteur(l.id)) ||", 'false) ||'],
};
const lireSrc = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

async function juger() {
  let ok = 0, ko = 0;
  const dit = (c, t, d = '') => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${t}${!c && d ? ' — ' + d : ''}`); };
  const E = await import(path.join(SRC, ER)), B = await import(path.join(SRC, BT));
  // ── En route ──
  const r = (cle, groupe, eur, x = {}) => ({ cle, eur, envoi: groupe === undefined ? null : { parcours: { groupe, luChezTransporteur: groupe === 'aupoint', point: x.limite ? { limite: x.limite } : null } }, ...x });
  const L = [r('a', 'enroute', 10), r('b', 'aupoint', 20, { limite: 200 }), r('c', 'aupoint', 30, { limite: 100 }), r('d', 'retire', 40), r('e', 'retour', 500), r('f', undefined, 5), r('g', 'argent', 900), r('h', null, null)];
  const l = E.lireEnRoute(L);
  const somme = l ? Object.values(l.etapes).reduce((n, x) => n + x.length, 0) : -1;
  dit(l && l.n === L.length && somme === L.length, 'R1 la somme des étapes = le nombre de l’onglet (aucune vente hors d’une étape, aucune comptée deux fois)', JSON.stringify({ n: l && l.n, somme }));
  dit(l && Object.keys(l.etapes).join() === 'enroute,aupoint,livre,retour', 'R2 aucune étape « argent reçu » sous En route', l && Object.keys(l.etapes).join());
  dit(l && l.attente.centimes === 10500 && l.attente.inconnus === 1, 'R3 l’argent en attente : ni un retour, ni une vente déjà payée ; un montant pas lu est nommé, jamais 0', JSON.stringify(l && l.attente));
  dit(l && l.etapes.aupoint.map((x) => x.cle).join() === 'c,b', 'R4 au point : la date limite la plus proche d’abord');
  dit(E.lireEnRoute(undefined) === null && E.lireEnRoute(null) === null, 'R5 liste pas lue ⇒ pas su (null), jamais « 0 »');
  dit(E.etapeEffective('livre', l) === 'livre' && E.etapeEffective('livre', E.lireEnRoute([r('a', 'enroute', 10)])) === '', 'R6 une étape choisie devenue vide rend toute la liste');
  { const z = E.lireEnRoute([r('a', 'enroute', 10)], [{ eur: 7, etat: 'Livrée' }, { eur: 1, etat: 'En route' }]); dit(z.n === 3 && z.etapes.livre.length === 1 && z.etapes.enroute.length === 2 && z.attente.centimes === 1800, 'R7 les ventes « Autres en cours » : dans SA puce, et dans l’argent attendu', JSON.stringify(z && { n: z.n, l: z.etapes.livre.length })); }
  dit(E.lireEnRoute([r('a', 'enroute', 10), { ...r('p', 'enroute', 99), horsTotaux: true }]).attente.centimes === 1000, 'R8 un compte hors des totaux n’entre dans aucune somme (§5)');
  const et = (ici) => ['imprime', 'depose', 'enroute', 'livre', 'valide'].map((cle) => ({ cle, ici: cle === ici }));
  dit(E.etapeRoute({ envoi: { parcours: { groupe: 'enroute' } }, etapes: et('livre'), etat: { texte: 'x' } }) === 'livre' && E.etapeRoute({ etapes: et('enroute'), etat: { texte: 'Livré · vendue il y a 21 j' } }) === 'livre' && E.etapeRoute({ etapes: et('enroute'), etat: { texte: 'Au relais de l’acheteur · vendue il y a 3 j' } }) === 'aupoint' && E.etapeRoute({ etapes: et('enroute'), etat: { texte: 'En route · vendue il y a 3 j' } }) === 'enroute', 'R9 « Livré » n’est jamais compté « En chemin » : l’étape prouvée, sinon le mot de Vinted');
  dit(E.etapeRoute({ envoi: { parcours: { groupe: 'aupoint' } }, etapes: et('livre'), etat: { texte: 'Livré' } }) === 'aupoint', 'R10 le transporteur le lit au point relais : pas encore chez l’acheteur');
  // ── Terminées ──
  const J = 864e5, now = new Date(2026, 5, 15, 12).getTime();
  const V = [{ cle: '1', prix: 40, devise: 'EUR', t: now - J }, { cle: '2', prix: 61, devise: 'EUR', t: now - 20 * J }, { cle: '3', prix: null, devise: 'EUR', t: now - 2 * J }, { cle: '4', prix: 38, devise: 'GBP', t: now }, { cle: '5', prix: 100, devise: 'EUR', t: null }];
  const net = { 1: { c: 1500, etat: 'ok' }, 2: { c: null, etat: 'achat' }, 3: { c: 900, etat: 'annulee' }, 5: { c: -200, etat: 'partiel' } };
  const b = B.calculerBande(V, (x) => net[x.cle] || null);
  dit(b && b.n === 5 && b.vendu === 20100 && b.connus === 3 && b.inconnus === 1, 'T1 Vendu = les montants connus en euros ; le montant pas lu est nommé', JSON.stringify(b));
  dit(b && b.moyen === 6700, 'T2 prix moyen sur les ventes dont le montant est connu', String(b && b.moyen));
  dit(b && b.autres.length === 1 && b.autres[0].devise === 'GBP' && b.autres[0].c === 3800, 'T3 une autre devise à part, jamais convertie');
  dit(b && b.benefice === 1300 && b.nBenefice === 2 && b.auPlus === true, 'T4 bénéfice : les nets connus seulement, leur nombre, « au plus » si un frais n’est pas confirmé', JSON.stringify(b));
  const bv = B.calculerBande([{ cle: 'x', prix: null }], () => null);
  dit(B.calculerBande(null) === null && bv.vendu === null && bv.moyen === null && bv.benefice === null, 'T5 rien de connu ⇒ pas su, jamais 0 €');
  // (1er janv. 2027) Une période vide propose la plus proche, plus longue, qui a des ventes.
  if (B.periodeVoisine) {
    const au1er = new Date(2027, 0, 1, 18).getTime(), v = (j) => ({ t: au1er - j * 864e5 });
    const d = (x) => JSON.stringify(x);
    dit(d(B.periodeVoisine([v(3), v(20), v(200), {}], 'mois', au1er)) === d({ p: 'j7', n: 1 }), 'T9 le 1er du mois : « 7 derniers jours » proposé, avec son nombre', d(B.periodeVoisine([v(3), v(20), v(200), {}], 'mois', au1er)));
    dit(d(B.periodeVoisine([v(200), {}], 'mois', au1er)) === d({ p: 'tout', n: 2 }) && B.periodeVoisine([], 'mois', au1er) === null && B.periodeVoisine(null, 'mois', au1er) === null && B.periodeVoisine([v(3)], 'tout', au1er) === null, 'T9 rien de proche ⇒ tout ; aucune vente, ou pas lu ⇒ rien de proposé');
  } else dit(false, 'T9 periodeVoisine existe');
  const dans = (p) => V.filter((x) => B.dansPeriode(x, B.debutPeriode(p, now))).map((x) => x.cle).join();
  dit(dans('tout') === '1,2,3,4,5' && dans('j7') === '1,3,4' && dans('j30') === '1,2,3,4' && dans('mois') === '1,3,4' && dans('annee') === '1,2,3,4', 'T6 les périodes ; une vente sans date n’est dans aucune période, elle reste sous « Tout »', ['tout', 'j7', 'j30', 'mois', 'annee'].map((p) => p + ':' + dans(p)).join(' '));
  // (1er janv. 2027) « 30 derniers jours : 159 € » : la période compte le jour où l'ARGENT arrive, par SON n° de transaction.
  if (B.situer) {
    const d30 = B.debutPeriode('j30', now), iso = (j) => new Date(now - j * J).toISOString(), vers = { v1: iso(5), v2: iso(40), v9: iso(1) };
    Object.defineProperty(vers, '__vrmVues', { value: new Map([['v4', iso(33)]]), enumerable: false });
    const L = [{ site: 'vinted', id: 'v1', t: now - 38 * J }, { site: 'vinted', id: 'v2', t: now - 50 * J }, { site: 'vinted', id: 'v3', t: now - 38 * J }, { site: 'vinted', id: 'v4', t: now - 38 * J }, { site: 'vinted', id: 'v5', t: now - 12 * J },
      { site: 'vinted', id: 'v6', t: now - 90 * J }, { site: 'vinted', id: 'v7', t: null }, { site: 'ebay', id: 'e1', t: now - 3 * J }, { site: 'vestiaire', id: 's1', t: now - 60 * J, brut: { d: now - 2 * J } }].map((x) => B.avecReception(x, { versements: vers, dateVc: (b) => b.d }));
    const ou = (k) => L.filter((x) => B.situer(x, d30) === k).map((x) => x.id).join();
    dit(ou('dans') === 'v1,v5,e1,s1', 'T10 vendue avant, payée pendant ⇒ comptée ; vendue pendant ⇒ comptée ; payée avant ⇒ non', ou('dans'));
    dit(ou('passu') === 'v3', 'T11 jour de l’argent pas lu et vendue juste avant ⇒ « sans date », nommée, jamais comptée', ou('passu'));
    dit(B.avecReception({ site: 'vinted', id: 'v1', t: 1 }, { versements: null }).recuT === null, 'T12 dates pas lues ⇒ pas su, jamais la date de vente à la place');
  } else dit(false, 'T10 la période compte le jour de l’argent');
  dit(B.periodeTerminees('xx') === 'tout', 'T7 une période inconnue ⇒ tout');
  // ── Un seul propriétaire, posé au bon endroit ──
  const co = sansCom(lireSrc(CO)), vt = sansCom(lireSrc(VT)), tr = sansCom(lireSrc(TR));
  const iN = co.indexOf('<VentesNatif m='), natif = iN < 0 ? '' : co.slice(iN, iN + 6000).split('data-colis-section')[0];
  dit(natif.length > 200 && !/MesEnvois|avantRoute=/.test(natif), 'S1 Ventes ne pose plus « Mes envois » (le « 38 argent reçu ») sur En route');
  dit(/calculerBande\(lignes\.filter\(/.test(vt) && /<BandeTerminees\b/.test(vt) && /NET_VENTES\.de\(l\)/.test(vt), 'S2 la bande additionne la liste montrée ; le bénéfice vient de la règle de la colonne « Net »');
  { const vn = sansCom(lireSrc('src/natif/ecrans/Ventes.jsx')), vb = sansCom(lireSrc('src/natif/ecrans/VentesBureau.jsx')); dit(/raisonRoute\(r\) \|\| tr\('vco\.' \+ etapeRoute\(r\)\)/.test(vn) && /: etapeRoute\(r\);/.test(vb) && /tr\('vco\.' \+ st\)/.test(vb), 'S7 le mot de la rangée et sa puce : la même règle, au téléphone et à l’ordinateur'); }
  dit(/NET_VENTES\.transporteur\(l\.id\)\) \|\|/.test(vt) && /NET_VENTES\.transporteur = \(tx\) => \{ const t = transporteurVente\(/.test(co), 'S3 le transporteur d’une vente terminée = la règle de Colis, par SON n° de transaction');
  dit(/const somme = calculs === true && !auMoins \?/.test(tr), 'S4 une somme seulement si l’offre calcule ET si la liste est entière (sinon le cadenas, ou rien)');
  // Le filtre des cartes de litiges : la fonction pure, extraite du fichier (un .jsx ne s'importe pas ici).
  const f = /export function gardeFiltre\(([^)]*)\) \{([\s\S]*?)\n\}/.exec(lireSrc(SF));
  const garde = f ? new Function(...f[1].split(',').map((x) => x.trim()), f[2]) : () => () => null;
  const T = [{ cle: 'vinted:1', libelle: 'alpha' }, { cle: 'vinted:2', libelle: 'beta' }];
  const g = garde([], ['vinted:1'], T);
  dit(g({ site: 'vinted', compteCle: 'vinted:1' }) === true && g({ site: 'vinted', compteCle: 'vinted:2' }) === false && g({ site: 'ebay', compte: 'alpha' }) === true && g({ site: 'vinted' }) === false && g({ site: 'vinted', compte: 'zeta' }) === false, 'S5 les litiges suivent le compte choisi ; un compte pas su n’est jamais attribué');
  dit(garde(['ebay'], [], T)({ site: 'vinted' }) === false && garde([], [], T)({}) === true, 'S6 … et le site choisi ; sans filtre, tout');
  console.log(`\n${ko ? '❌' : '✅'} audit-ventes-coherentes : ${ok} OK / ${ko} KO`);
  return ko;
}
if (process.argv.includes('--mutation')) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vco-')); let rate = 0;
  // Une base déjà rouge rendrait toute mutation « vue » : elle doit d'abord être verte.
  try { execFileSync(process.execPath, [__filename], { stdio: 'pipe' }); } catch (_) { console.log('❌ la base est rouge : mutations non jugées'); process.exit(1); }
  try {
    for (const x of ['src', 'api/_lib', 'package.json']) { const de = path.join(R, x); if (fs.existsSync(de)) fs.cpSync(de, path.join(d, x), { recursive: true }); }
    // … et sa COPIE aussi : un fichier oublié la rendrait rouge toute seule.
    try { execFileSync(process.execPath, [__filename], { env: { ...process.env, VCO_SRC: d }, stdio: 'pipe' }); } catch (e) { console.log('❌ la copie non mutée est rouge : ' + String(e.stdout).split('\n').filter((x) => /❌/.test(x)).slice(0, 3).join(' | ').slice(0, 400)); process.exit(1); }
    for (const [nom, [f, de, a]] of Object.entries(MUTS)) {
      const p = path.join(d, f), t = fs.readFileSync(p, 'utf8');
      if (!t.includes(de)) { console.log(`❌ ${nom} : texte introuvable`); rate++; continue; }
      fs.writeFileSync(p, t.replace(de, a)); let rouge = false;
      try { execFileSync(process.execPath, [__filename], { env: { ...process.env, VCO_SRC: d }, stdio: 'pipe' }); } catch (e) { rouge = /❌/.test(String(e.stdout)); }
      fs.writeFileSync(p, t); console.log(`${rouge ? '✅' : '❌'} mutation ${nom} ${rouge ? 'vue' : 'PAS vue'}`); if (!rouge) rate++;
    }
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
  process.exit(rate ? 1 : 0);
} else juger().then((ko) => process.exit(ko ? 1 : 0), (e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
