#!/usr/bin/env node
// ── audit-sortie-seule — UNE PAIRE VENDUE ET EXPÉDIÉE SORT TOUTE SEULE DU STOCK (14 déc. 2026) ──
// Julien (14 déc., feuille « Aller chercher » du N° 213, colis déjà parti) : « VRM doit voir que j'ai expédié le colis et
// que l'article n'est plus dans le stock, elle doit l'enlever toute seule si ce n'est pas fait par nous ».
// Exécute les VRAIES fonctions (src/sortieExpedition.js : `candidatsVinted`, `statutDitParti`, `preuvesDepartStock`,
// `porteurAutre`, `sortiesSeulesDuJour` ; src/stockSortie.js : `libererCasesPartis`, `annulerSortieSeule`) et la vraie
// preuve de départ (api/_lib/depart-vente.js) sur des données INVENTÉES, puis vérifie que l'écran Ventes les appelle.
//   S1 50 paires au MÊME titre, chacune vendue, rangée, « Bordereau envoyé au vendeur » dans la liste (en retard) et dans
//      SA porteuse (la vente elle-même) : seule celle dont le n° de SON bordereau a un e-mail de dépôt sort ;
//   S2 « Colis fait » coché sur cette vente ne masque plus l'e-mail de dépôt (la preuve, rejouée sans déclaration) ;
//      « Colis fait » SEUL ne sort rien (décision du 27 oct.) ;
//   S3 vente annulée, retour, non réclamée : jamais, même avec la preuve ;
//   S4 « pas su » : aucune preuve lue, statut vide ⇒ rien ;
//   S5 statut de Vinted : « prêt à être retiré au point relais », « en route », champ machine `completed` ⇒ parti ;
//      « Bordereau envoyé au vendeur », « Le paiement a été validé » ⇒ non ;
//   S6 un AUTRE porteur du N° (une autre annonce en ligne, une autre vente à envoyer) bloque ; SON annonce en ligne
//      dans la lecture fraîche bloque (contradiction) ; SON annonce « à confirmer » ne bloque pas ;
//   S7 double exécution : la seconde ne sort rien, le journal ne double pas ; le N° n'est jamais touché ;
//   S8 « Annuler » une sortie seule la rend à SA case même vendue ; une sortie à la main ne s'annule pas par ce chemin ;
//   S9 l'écran (Comptabilite.jsx) passe par `candidatsVinted` avec `partisStock` et `porteursNum`.
//   node scripts/audit-sortie-seule.cjs            les règles
//   node scripts/audit-sortie-seule.cjs --prouve   chaque mutation doit rougir
require('./_source-app.cjs').brancher();
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const F_SORTIE = path.join(RACINE, 'src', 'sortieExpedition.js');
const F_STOCK = path.join(RACINE, 'src', 'stockSortie.js');
const F_COMPTA = path.join(RACINE, 'src', 'ecrans', 'Comptabilite.jsx');

const MUTATIONS = {
  'vente-se-bloque': ['sortie', "    if (p.type === 'vente' && t && String(p.id || '') === t) return false;\n", ''],
  'autre-porteur-ignore': ['sortie', '    return true;\n  });', '    return false;\n  });'],
  'colis-fait-masque': ['sortie', "ventesPartiesParPreuve({ ...args, shipDone: {}, bordsShipped: {}, panelBordsDone: {} })", 'ventesPartiesParPreuve({ ...args })'],
  'finalisee-refusee': ['stock', "'vinted', 'email-tx', 'finalisee', 'recue']);", "'vinted', 'email-tx', 'recue']);"],
  'annulee-ignoree': ['sortie', '    const an = !!annulee(o);', '    const an = false;'],
  'relais-oublie': ['sortie', '|pr[eê]t\\s+[àa]\\s+[eê]tre\\s+retir/i;', '/i;'],
  'attente-partie': ['sortie', '  if (ATTEND_ENVOI.test(s)) return false;\n', ''],
  'titre-identite': ['sortie', "    const num = numDe(o); const k = cle(num || ''); if (!k) continue;", "    const num = numDe(o) || o.title; const k = cle(num || ''); if (!k) continue;"],
  'annuler-tout': ['stock', "  if (!sorti || sorti.auto !== true) return { slots, remise: false, raison: 'pas une sortie automatique' };\n", ''],
  'ecran-ancien': ['compta', 'raison: (tx) => partisStock.get(String(tx)) || null,', 'raison: (tx) => partisVinted.get(String(tx)) || null,'],
};

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d != null ? ' — ' + String(d).slice(0, 300) : '')); };

// Charge les deux modules (mutés au besoin) dans un dossier à côté de src/ : leurs imports relatifs se résolvent.
async function charger(mut) {
  const tag = `${process.pid}-${Math.random().toString(36).slice(2)}`;
  let sSortie = fs.readFileSync(F_SORTIE, 'utf8'), sStock = fs.readFileSync(F_STOCK, 'utf8');
  if (mut) {
    const [cible, a, b] = MUTATIONS[mut];
    if (cible === 'sortie') { if (!sSortie.includes(a)) throw new Error('ancre absente : ' + mut); sSortie = sSortie.replace(a, b); }
    if (cible === 'stock') { if (!sStock.includes(a)) throw new Error('ancre absente : ' + mut); sStock = sStock.replace(a, b); }
  }
  const fStock = path.join(RACINE, 'src', `.stockSortie-ss-${tag}.mjs`);
  const fSortie = path.join(RACINE, 'src', `.sortieExpedition-ss-${tag}.mjs`);
  fs.writeFileSync(fStock, sStock);
  fs.writeFileSync(fSortie, sSortie.replace("from './stockSortie.js'", `from './.stockSortie-ss-${tag}.mjs'`));
  try { return { E: await import(pathToFileURL(fSortie).href), S: await import(pathToFileURL(fStock).href) }; }
  finally { for (const f of [fStock, fSortie]) { try { fs.unlinkSync(f); } catch (_) {} } }
}

const cleNum = (n) => { const s = String(n == null ? '' : n).toUpperCase().replace(/\s/g, ''); const m = /^([A-Z]*)0*(\d+)$/.exec(s); return m ? m[1] + m[2] : s; };
const PAS_UNE_VENTE = /annul|rembours|retour|non\s+r[ée]clam|suspend|[ée]chou/i;

async function controles(mut) {
  const { E, S } = await charger(mut);
  const J = 86400000, T0 = Date.UTC(2026, 11, 10, 9);
  // ── 50 paires identiques : même titre, même marque, même taille ; N° 201 à 250, transactions 7001 à 7050.
  const TITRE = 'New balance 9060 vert et blanc taille 38';
  const ventes = [], bords = {}, porteurs = {}, slots = {};
  const meubles = [{ id: 'm1', name: 'Meuble', cols: 5, rows: 10 }];
  for (let i = 0; i < 50; i++) {
    const num = String(201 + i), tx = String(1700007001 + i), item = String(9001 + i);
    ventes.push({ transaction_id: tx, item_id: item, title: TITRE, status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action', numero: num });
    bords[tx] = { transaction: tx, suivi: 'MR' + (100000 + i), receivedAt: T0 };
    porteurs[num] = [{ type: 'vente', titre: TITRE, id: tx, item }];      // la vente elle-même (statut « à expédier » de la liste)
    slots[num] = { m: 'm1', i };
  }
  // L'e-mail de dépôt du transporteur pour le n° EXACT du bordereau de la transaction 1700007013 (N° 213), un jour après.
  const lignesEmail = [{ id: 'email_track_x', s: 'transit', su: 'MR100012', r: new Date(T0 + J).toISOString(), ea: new Date(T0 + J).toISOString(), sj: 'Votre colis a été déposé', c: 'mondial_relay', se: 'sortant' }];
  const args = (extra = {}) => ({ bordsParTx: bords, lignesEmail, ventesMs: Object.fromEntries(ventes.map((o) => [o.transaction_id, T0 - J])), ...extra });
  const preuves = E.preuvesDepartStock(args());
  const params = (v, p, pr) => ({ ventes: v, cle: cleNum, porteurs: p, raison: (tx) => pr.get(String(tx)) || null,
    annulee: (o) => PAS_UNE_VENTE.test(String(o.status || '')), statut: (o) => E.statutDitParti(o.status, o.transaction_user_status),
    numDe: (o) => o.numero, itemDe: (o) => o.item_id });
  const c1 = E.candidatsVinted(params(ventes, porteurs, preuves));
  dit(preuves.size === 1 && preuves.has('1700007013'), 'S1 la preuve de départ : seul le n° de suivi de la transaction 1700007013 a son e-mail de dépôt', JSON.stringify([...preuves.keys()]));
  dit(c1.size === 1 && c1.has('213') && c1.get('213').tx === '1700007013' && c1.get('213').auto === true, 'S1 50 paires au même titre : seule N° 213 (transaction 1700007013) est candidate, sa vente ne la bloque plus', JSON.stringify([...c1.keys()]));
  const r1 = S.libererCasesPartis({ slots, meubles, candidats: [...c1.values()], cle: cleNum, maintenant: T0 + 2 * J });
  dit(!r1.slots['213'] && Object.keys(r1.slots).length === 49 && r1.sortis.length === 1 && r1.sortis[0].auto === true && r1.sortis[0].depotAt === T0 + J,
    'S1 la case de N° 213 seule se libère ; le journal dit « sortie seule » et le jour du dépôt', JSON.stringify(r1.sortis.map((x) => [x.cle, x.auto, x.depotAt])));

  // S2 « Colis fait » coché sur 1700007013 (et sur 1700007014, sans e-mail).
  const avecColisFait = E.preuvesDepartStock(args({ shipDone: { 1700007013: T0, 1700007014: T0 } }));
  dit(avecColisFait.has('1700007013') && avecColisFait.get('1700007013').type === 'email', '« Colis fait » coché ne masque plus l’e-mail de dépôt de SON n°', JSON.stringify([...avecColisFait]));
  dit(!avecColisFait.has('1700007014'), 'S2 « Colis fait » SEUL ne sort rien (décision du 27 oct.)', JSON.stringify([...avecColisFait.keys()]));

  // S2' la vente FINALISÉE (par SON n° de transaction) prouve le départ, même si la liste est restée en retard.
  const fin = E.preuvesDepartStock(args({ finalisees: { 1700007031: T0 + 3 * J } }));
  dit(fin.has('1700007031') && fin.get('1700007031').type === 'finalisee' && E.candidatsVinted(params(ventes, porteurs, fin)).has('231'), 'S2 la vente 1700007031 finalisée (son n° de transaction) : N° 231 sort', JSON.stringify([...fin]));
  // S1' sans N° sur SA vente : rien (jamais le titre, jamais un N° voisin).
  const sansNum = ventes.map((o) => (o.transaction_id === '1700007013' ? { ...o, numero: undefined } : o));
  dit(!E.candidatsVinted(params(sansNum, porteurs, preuves)).size, 'S1 la vente prouvée partie n’a pas de N° : rien ne sort (jamais le titre)');
  // S3 annulée / retour / non réclamée, même avec la preuve.
  for (const st of ['Commande annulée', 'Retour initié', "Commande non réclamée - Retournée à l'expéditeur"]) {
    const v = ventes.map((o) => (o.transaction_id === '1700007013' ? { ...o, status: st } : o));
    dit(!E.candidatsVinted(params(v, porteurs, preuves)).size, `S3 « ${st} » : rien ne sort, même avec l’e-mail de dépôt`);
  }
  // S4 pas su.
  dit(!E.candidatsVinted(params(ventes, porteurs, new Map())).size, 'S4 aucune preuve lue : rien ne sort');
  dit(!E.candidatsVinted(params(ventes.map((o) => ({ ...o, status: '' })), porteurs, preuves)).size, 'S4 statut vide (pas lu) : rien ne sort');

  // S5 le statut de Vinted.
  dit(E.statutDitParti('Le colis est prêt à être retiré au point relais', 'waiting') && E.statutDitParti('Le colis est en route', '') && E.statutDitParti('Order placed', 'completed')
    && E.statutDitParti('Le colis est prêt à être retiré au point relais', '') && E.statutDitParti("Commande expédiée et en cours d'acheminement !", '') && E.statutDitParti('Commande livrée !', ''), 'S5 relais, en route, livrée, acheminement, champ machine « completed » : parti');
  dit(!E.statutDitParti('Bordereau envoyé au vendeur', 'needs_action') && !E.statutDitParti('Le paiement a été validé', 'waiting') && !E.statutDitParti('Retour initié', 'waiting') && !E.statutDitParti('', ''),
    'S5 bordereau envoyé, paiement validé, retour, rien : pas parti');
  const vRelais = ventes.map((o) => (o.transaction_id === '1700007020' ? { ...o, status: 'Le colis est prêt à être retiré au point relais', transaction_user_status: 'waiting' } : o));
  const cR = E.candidatsVinted(params(vRelais, porteurs, new Map()));
  dit(cR.size === 1 && cR.has('220') && cR.get('220').preuve === 'statut', 'S5 N° 220 au point relais de l’acheteur : sort par le statut de Vinted, seule', JSON.stringify([...cR.keys()]));

  // S6 les autres porteurs.
  const autreAnnonce = { ...porteurs, 213: [...porteurs['213'], { type: 'annonce', id: '5555' }] };
  dit(!E.candidatsVinted(params(ventes, autreAnnonce, preuves)).size, 'S6 une AUTRE annonce en ligne porte le N° 213 : rien ne sort');
  const autreVente = { ...porteurs, 213: [...porteurs['213'], { type: 'vente', id: '1700007999' }] };
  dit(!E.candidatsVinted(params(ventes, autreVente, preuves)).size, 'S6 une AUTRE vente à envoyer porte le N° 213 : rien ne sort');
  const saFraiche = { ...porteurs, 213: [...porteurs['213'], { type: 'annonce', id: '9013' }] };
  dit(!E.candidatsVinted(params(ventes, saFraiche, preuves)).size, 'S6 SON annonce encore lue EN LIGNE (lecture fraîche) : contradiction, rien ne sort');
  const saVieille = { ...porteurs, 213: [...porteurs['213'], { type: 'annonce', id: '9013', aConfirmer: true }, { type: 'garage', id: 'A1' }] };
  dit(E.candidatsVinted(params(ventes, saVieille, preuves)).has('213'), 'S6 SON annonce « à confirmer » (lecture d’avant la vente) et une case du garage : elle sort');

  // S7 double exécution.
  const r2 = S.libererCasesPartis({ slots: r1.slots, meubles, candidats: [...E.candidatsVinted(params(ventes, porteurs, preuves)).values()], cle: cleNum });
  dit(r2.slots === r1.slots && !r2.sortis.length, 'S7 seconde exécution : rien ne bouge (même objet, aucun journal de plus)', JSON.stringify(r2.sortis));
  dit(ventes.find((o) => o.transaction_id === '1700007013').numero === '213' && r1.sortis[0].num === '213', 'S7 le N° 213 n’est jamais touché (la vente et le journal le gardent)');
  const g = S.libererCasesPartis({ slots, meubles, candidats: [...c1.values()], garder: { 213: 1 }, cle: cleNum });
  dit(g.slots['213'] && !g.sortis.length, 'S7 une paire « gardée » (Annuler / Remettre) n’est plus jamais sortie seule');
  dit(E.sortiesSeulesDuJour({ a: { auto: true, at: T0 + 2 * J }, b: { auto: true, at: T0 }, c: { at: T0 + 2 * J } }, T0 + 2 * J + 3600e3) === 1, 'S7 « 1 paire sortie seule aujourd’hui » : les sorties seules du jour, pas les autres');

  // S8 Annuler.
  const an = S.annulerSortieSeule({ slots: r1.slots, meubles, sorti: r1.sortis[0], cle: cleNum });
  dit(an.remise && an.slots['213'] && an.slots['213'].i === 12, 'S8 « Annuler » rend N° 213 à SA case, même vendue', JSON.stringify(an.slots['213'] || null));
  const main = S.annulerSortieSeule({ slots: r1.slots, meubles, sorti: { ...r1.sortis[0], auto: undefined }, cle: cleNum });
  dit(!main.remise && !main.slots['213'], 'S8 une sortie qui n’est pas « seule » ne s’annule pas par ce chemin', JSON.stringify(main));

  // S9 l'écran.
  let compta = fs.readFileSync(F_COMPTA, 'utf8');
  if (mut && MUTATIONS[mut][0] === 'compta') compta = compta.replace(MUTATIONS[mut][1], MUTATIONS[mut][2]);
  const i = compta.indexOf('for (const [cle, c] of candidatsVinted({'); const bloc = i < 0 ? '' : compta.slice(i, i + 900);
  dit(/raison: \(tx\) => partisStock\.get\(String\(tx\)\) \|\| null/.test(bloc) && /porteurs: porteursNum/.test(bloc) && /venteQuiRevient\(o\)/.test(bloc) && /itemDe: \(o\) => identiteAnnonce\(o\)/.test(bloc),
    'S9 l’écran Ventes : `candidatsVinted` avec la preuve sans déclaration (`partisStock`), les porteurs, annulée/retour, l’identité de l’annonce', bloc.slice(0, 200));
  dit(/stock = preuvesDepartStock\(args\)/.test(compta) && /partisVinted, partisStock\]\);/.test(compta), 'S9 `partisStock` vient des mêmes lectures et relance la sortie');
}

(async () => {
  if (process.argv.includes('--prouve')) {
    for (const m of Object.keys(MUTATIONS)) {
      const avant = ko; const log = console.log; console.log = () => {};
      try { await controles(m); } catch (e) { ko++; console.error('    (mutation « ' + m + ' » : ' + String(e && e.message).slice(0, 160) + ')'); }
      console.log = log;
      const rouge = ko > avant; ko = avant;
      dit(rouge, `mutation « ${m} » : l'audit devient ROUGE`);
    }
  } else await controles(null);
  console.log(ko ? `\n${ko} KO` : '\n✅ audit-sortie-seule : seule la paire au colis prouvé sort, le reste ne bouge pas');
  process.exit(ko ? 1 : 0);
})();
