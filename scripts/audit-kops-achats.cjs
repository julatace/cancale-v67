#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  audit-kops-achats — LES ACHATS LUS SUR KOPS : leur état suit le colis, par identité (29 déc., lot kops-achats)
//
//  Un testeur (via Julien, 29 déc.) : des achats Kops « en cours de livraison » alors qu'ils étaient retirés. MESURÉ (base, lecture
//  seule, scalaires) : 1 014 achats Kops, 492 avec un n° de suivi, 6 seulement lus chez le transporteur ; 87 au groupe Kops
//  « in_progress », qui valait « en_cours » et court-circuitait toutes les règles d'un achat (« En cours » figé).
//  EXÉCUTE le vrai code (modules de src/ et api/_lib/, `etapeAchat` extraite d'App.jsx) et juge :
//   E  l'état : un groupe VAGUE de l'outil (« in_progress ») cède à la phrase de Vinted de SA commande (payé, suspendue, retour) ;
//      un groupe précis (« completed », « canceled ») ne change pas ; « pas su » reste « à vérifier »
//   R  le retrait : un achat Kops payé / en route dont le transporteur (par SON n°), l'e-mail du même n° ou SON toucher disent le
//      colis retiré ⇒ « Arrivé », onglet « À confirmer » ; sans preuve (rien lu, « en transit », « pas su », livré à domicile) ⇒ rien
//      ne change, jamais « retiré » ; au point d'après l'outil ⇒ « À retirer »
//   S  le suivi : les n° des achats Kops encore en chemin sont publiés (`kops_asuivre`) et la sélection du serveur les lit chez le
//      transporteur ; finis, annulés, en double, d'un autre outil : jamais ; l'app n'écrit rien sur une lecture ratée
//   I  l'identité : 50 achats Vinted et 50 achats Kops au MÊME titre, sans identité commune ⇒ aucun lien ; le même n° de
//      transaction ⇒ ce lien-là seul ; deux achats candidats ⇒ aucun
//   F  les filtres : la source « Kops » (un achat Kops se voit sous Kops ET sous Vinted), la période (sans date ⇒ écarté et compté),
//      l'onglet d'état (le compteur = la liste)
//   M  e-mails : un e-mail se relie à l'achat Kops par SON n° de transaction / de suivi, jamais par le titre
//  `--mutations` : chaque règle réaffaiblie dans le fichier (puis remise) ⇒ l'audit doit devenir ROUGE. Tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + JSON.stringify(d).slice(0, 400) : '')); } };
const imp = async (f) => { try { return await import(pathToFileURL(path.join(RACINE, f)).href + '?t=' + Date.now()); } catch (e) { dit(false, 'le module se charge : ' + f, e.message); return {}; } };

function etapeAchatDeLApp() {
  let parser; try { parser = require(path.join(RACINE, 'node_modules', '@babel', 'parser')); } catch (_) { parser = require('@babel/parser'); }
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const ast = parser.parse(app, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
  const code = {};
  for (const n of ast.program.body) {
    if (n.type === 'FunctionDeclaration' && ['etapeAchat', 'phaseAchat'].includes(n.id && n.id.name)) code[n.id.name] = app.slice(n.start, n.end);
    if (n.type === 'VariableDeclaration') for (const d of n.declarations) if (d.id && ['isAtRelayStatus'].includes(d.id.name)) code[d.id.name] = 'const ' + app.slice(d.start, d.end) + ';';
  }
  const ctx = vm.createContext({ C: { muted: 'm', warn: 'w', danger: 'd', accent: 'a', blue: 'b' }, etatColisNonRetire: () => null, ACHAT_A_RENVOYER: /retour\s*initi|retour\s+en\s+cours|retour\s+demand/i,
    tusDe: (o) => String((o && o.transaction_user_status) || '').toLowerCase(), etatColisVerifie: () => ({ statut: 'ok' }) });
  vm.runInContext(Object.values(code).join('\n') + '\nthis.etapeAchat = etapeAchat;', ctx);
  return ctx.etapeAchat;
}

async function principal() {
  const ke = await imp('src/kopsEtats.js');
  const ia = await imp('src/importAchatsCsv.js');
  const kc = await imp('src/kopsCapte.js');
  const ar = await imp('src/achats/achatsRetires.js');
  const oa = await imp('src/achats/ongletsAchats.js');
  const tl = await imp('api/_lib/transporteurs-lecture.js');
  const tp = await imp('api/_lib/transporteurs.js');
  const fa = await imp('src/achats/filtresAchats.js');
  const te = await imp('src/achatsTiersEmails.js');
  const etapeAchat = etapeAchatDeLApp();
  const T0 = Date.parse('2026-12-29T12:00:00Z');
  // Un achat Kops inventé, dans la forme rangée par l'extension (`harvest_{compte VRM}_achats_tiers_t3.achats`).
  const rec = (o) => Object.assign({ cle: 'tx:' + o.tx, items: [], prixC: 4500, devise: 'EUR', via: 'kops', nb: 1, compte: 'acheteur_banc', commandee: '2026-12-20T10:00:00.000Z' }, o);
  const commande = (r) => (ia.commandeDeRec ? ia.commandeDeRec(r) : null);
  const etape = (o, tk, opts) => etapeAchat(o, tk === undefined ? (o && o._suiviImporte) || null : tk, opts || {});

  // ── E : l'état ──
  {
    const o1 = commande(rec({ tx: '9500000001', groupe: 'in_progress', formulation: 'Paiement validé', suivi: 'MR95000001', transporteur: 'Mondial Relay' }));
    const e1 = o1 && etape(o1);
    dit(o1 && e1 && e1.label !== 'En cours' && e1.step === 1 && !e1.inconnu, 'E1 « in_progress » + « Paiement validé » ⇒ « Payé » (plus « En cours » figé)', { s: o1 && o1.status, k: o1 && o1._etatKops, e1 });
    const o2 = commande(rec({ tx: '9500000002', groupe: 'in_progress', formulation: 'Transaction suspendue - en attente de vérification', suivi: 'MR95000002' }));
    const e2 = o2 && etape(o2);
    dit(e2 && e2.suspendue === true, 'E2 « in_progress » + « Transaction suspendue… » ⇒ « Suspendue » (la phrase de Vinted, lue par les règles des achats)', { s: o2 && o2.status, e2 });
    const o3 = commande(rec({ tx: '9500000003', groupe: 'in_progress', formulation: 'Retour initié', suivi: 'MR95000003' }));
    const e3 = o3 && etape(o3);
    dit(e3 && e3.retour === true, 'E3 « in_progress » + « Retour initié » ⇒ « À renvoyer »', { s: o3 && o3.status, e3 });
    const o4 = commande(rec({ tx: '9500000004', groupe: 'completed', formulation: 'Paiement validé' }));
    dit(o4 && o4._etatKops === 'termine', 'E4 un groupe précis (« completed ») ne change pas', o4 && o4._etatKops);
    const o5 = commande(rec({ tx: '9500000005', groupe: 'canceled', formulation: 'Annulée' }));
    dit(o5 && o5._etatKops === 'annule', 'E5 « canceled » ⇒ annulé', o5 && o5._etatKops);
    const o6 = commande(rec({ tx: '9500000006', groupe: 'in_progress' }));
    const e6 = o6 && etape(o6);
    dit(e6 && e6.label === 'En cours' && e6.step === 1, 'E6 « in_progress » sans phrase : « En cours », rien d’inventé', e6);
    const o7 = commande(rec({ tx: '9500000007', statut: 'Très bon état' }));
    const e7 = o7 && etape(o7);
    dit(e7 && e7.inconnu === true, 'E7 une valeur pas reconnue ⇒ « à vérifier », jamais rangée au hasard', e7);
  }

  // ── R : le retrait, par identité ──
  {
    const preuve = ar.preuveDuRetrait, avec = ar.etapeAvecRetrait;
    const base = commande(rec({ tx: '9500000011', groupe: 'in_progress', formulation: 'Paiement validé', suivi: 'MR95000011', transporteur: 'Mondial Relay' }));
    const st0 = base && etape(base);
    const su = ['MR95000011'];
    const transp = new Map([['MR95000011', { etat: 'retire', etatAt: '2026-12-26T15:10:00Z' }]]);
    const p1 = preuve ? preuve({ suivis: su, transp }) : null;
    const st1 = avec ? avec(st0, p1) : st0;
    dit(p1 && p1.source === 'transporteur' && st1 && st1.step === 4 && st1.label === 'Arrivé' && !st1.valide, 'R1 Kops « payé », le transporteur (SON n°) dit retiré ⇒ « Arrivé », pas encore validé', { p1, st1 });
    const tuile = { cle: '9500000011', t: T0 - 9 * 864e5, ligne: { etape: st1, statut: 'arrive', retrait: p1 } };
    const P = oa.partagerOnglets ? oa.partagerOnglets({ finalises: st1 && st1.step === 4 ? [tuile] : [], cours: st1 && st1.step === 4 ? [] : [tuile] }, T0) : null;
    dit(P && P.confirmer.includes(tuile) && !P.route.includes(tuile), 'R1 … et il est sous « À confirmer », plus sous « En route »', P && P.n);
    const enRoute = commande(rec({ tx: '9500000012', codeStatut: 'in_transit', suivi: 'CP95000012', transporteur: 'Colissimo' }));
    const pE = preuve ? preuve({ suivis: ['CP95000012'], emails: new Map([['CP95000012', '2026-12-27T09:00:00Z']]) }) : null;
    const sE = avec ? avec(etape(enRoute), pE) : null;
    dit(pE && pE.source === 'email' && sE && sE.step === 4, 'R2 Kops « en transit », l’e-mail du MÊME n° dit retiré ⇒ « Arrivé »', { pE, sE });
    const pC = preuve ? preuve({ suivis: ['CP95000012'], clic: '2026-12-28T10:00:00Z' }) : null;
    dit(avec && avec(etape(enRoute), pC).step === 4, 'R3 SON toucher « Retiré » ⇒ « Arrivé »');
    // Sans preuve : rien ne change.
    const sansLigne = preuve ? preuve({ suivis: ['CP95000012'], transp: new Map() }) : 'x';
    const transit = preuve ? preuve({ suivis: ['CP95000012'], transp: new Map([['CP95000012', { etat: 'transit', etatAt: '2026-12-27T09:00:00Z' }]]) }) : 'x';
    const passu = preuve ? preuve({ suivis: ['CP95000012'], transp: null, emails: null }) : 'x';
    const autreN = preuve ? preuve({ suivis: ['CP95000012'], transp: new Map([['CP95000099', { etat: 'retire', etatAt: '2026-12-27T09:00:00Z' }]]) }) : 'x';
    const domicile = preuve ? preuve({ suivis: su, transp, livraison: 'domicile' }) : 'x';
    dit(sansLigne === null && transit === null && passu === null && autreN === null && domicile === null, 'R4 sans preuve (rien lu, « en transit », pas su, le n° d’un AUTRE colis, livré à domicile) ⇒ pas retiré', { sansLigne, transit, passu, autreN, domicile });
    const s0 = etape(enRoute);
    dit(avec && avec(s0, null) === s0 && s0.step === 2, 'R4 … et l’étape reste « En route » (« pas su » ne devient jamais « retiré »)', s0);
    const retour = commande(rec({ tx: '9500000013', groupe: 'in_progress', formulation: 'Retour initié', suivi: 'MR95000013' }));
    const sr = etape(retour);
    dit(avec && avec(sr, { ms: 1, source: 'transporteur' }).retour === true && avec(sr, { ms: 1, source: 'transporteur' }).step === sr.step, 'R5 un retour ou un litige ne devient jamais « Arrivé » par un retrait');
    const auPoint = commande(rec({ tx: '9500000014', codeStatut: 'ready_for_pickup', suivi: 'MR95000014', point: 'Tabac inventé', codeRetrait: 'AB12C' }));
    const sp = etape(auPoint);
    dit(sp && sp.step === 3 && sp.label === 'À retirer', 'R6 au point d’après l’outil (SON n°) ⇒ « À retirer », sans e-mail', sp);
    // L'écran : la ligne d'Achats calcule la preuve AVANT l'étape et la lui passe (Comptabilite `lignesAchatsCalc`).
    const ecr = fs.readFileSync(path.join(RACINE, 'src', 'ecrans', 'Comptabilite.jsx'), 'utf8');
    const i = ecr.indexOf('const lignesAchatsCalc = () =>'), corps = i >= 0 ? ecr.slice(i, i + 30000) : '';
    const jE = ecr.indexOf('const etapeAchatListe = (o) =>'), regle = jE >= 0 ? ecr.slice(jE, jE + 3500) : '';   // (31 déc.) UNE fonction pour la liste et les Statistiques
    dit(/st = etapeAvecRetrait\(st, retraitA\)/.test(regle) && regle.indexOf('const retraitA') < regle.indexOf('st = etapeAvecRetrait') && /retraitA \} = etapeAchatListe\(o\)/.test(corps) && /retrait: retraitA,/.test(corps), 'R7 la ligne d’Achats passe SA preuve de retrait à l’étape (la même preuve que la case « Retirés »)');
  }

  // ── S : les n° Kops suivis chez le transporteur ──
  {
    const achats = {
      'tx:9500000021': rec({ tx: '9500000021', groupe: 'in_progress', formulation: 'Paiement validé', suivi: '95000021', transporteur: 'Mondial Relay' }),
      'tx:9500000022': rec({ tx: '9500000022', groupe: 'completed', formulation: 'Transaction finalisée', suivi: 'MR95000022' }),
      'tx:9500000023': rec({ tx: '9500000023', groupe: 'canceled', formulation: 'Annulée', suivi: 'MR95000023' }),
      'tx:9500000024': rec({ tx: '9500000024', codeStatut: 'in_transit', suivi: '9500 0021', transporteur: 'Mondial Relay' }),   // le MÊME n° écrit autrement
      'tx:9500000025': rec({ tx: '9500000025', via: 'souk', codeStatut: 'in_transit', suivi: 'CP95000025' }),
      'tx:9500000026': rec({ tx: '9500000026', codeStatut: 'in_transit', suivi: 'XY950000026FR', transporteur: 'Chronopost' }),
    };
    const L = kc.suivisKopsASuivre ? kc.suivisKopsASuivre(achats) : null;
    const ns = Array.isArray(L) ? L.map((x) => x.s).sort() : null;
    dit(JSON.stringify(ns) === JSON.stringify(['95000021', 'XY950000026FR']), 'S1 publiés : les achats Kops encore en chemin, une fois par n° ; finis, annulés, d’un autre outil : jamais', L);
    dit(kc.suivisKopsASuivre && kc.suivisKopsASuivre(null) === null, 'S1 achats pas lus ⇒ null (rien à publier, rien écrit)');
    const vin = tl.kopsDeLigne ? tl.kopsDeLigne([{ s: L || [], at: '2026-12-29T11:00:00Z' }]) : [];
    const items = tp.suivisAInterroger ? tp.suivisAInterroger({ lignes: [], transp: new Map(), manuels: [], vinted: vin, envoyes: [], maintenant: T0, max: 10, parTransporteur: 10 }) : [];
    const lus = items.map((x) => x.suivi).sort();
    dit(lus.includes('95000021') && lus.includes('XY950000026FR'), 'S2 la sélection du serveur lit ces n° chez leur transporteur (aucun e-mail, aucun suivi Vinted)', items);
    const sans = tp.suivisAInterroger ? tp.suivisAInterroger({ lignes: [], transp: new Map(), manuels: [], vinted: [], envoyes: [], maintenant: T0, max: 10, parTransporteur: 10 }) : [];
    dit(!sans.length, 'S2 (témoin) sans la ligne Kops, aucun de ces n° n’est lu', sans);
    const sortant = tp.suivisAInterroger ? tp.suivisAInterroger({ lignes: [], transp: new Map(), manuels: [], vinted: vin, envoyes: ['95000021'], maintenant: T0, max: 10 }) : [];
    dit(!sortant.some((x) => x.suivi === '95000021'), 'S3 un n° de SES bordereaux (un envoi) n’est jamais lu comme un achat', sortant);
    dit(tl.kopsDeLigne && tl.kopsDeLigne(null).length === 0 && tl.kopsDeLigne([{ s: [{ s: '<x>' }, { s: 'AB' }] }]).length === 0, 'S4 une ligne absente ou mal formée ⇒ aucun n° (chacun revérifié)');
    const src = fs.readFileSync(path.join(RACINE, 'api', '_lib', 'transporteurs-lecture.js'), 'utf8');
    dit(/id=eq\.kops_asuivre&select=s:data->suivis/.test(src) && /vinted: \[\.\.\.vinted\.map\([^\n]*\.\.\.kopsSuivis\]/.test(src) && !/kops_asuivre&select=data[,&]/.test(src), 'S5 le serveur lit la ligne en scalaires (`data->suivis`, jamais `select=data`) et l’ajoute à la sélection');
    const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
    const j = app.indexOf('async function publierKopsASuivre'), f = j >= 0 ? app.slice(j, j + 1500) : '';
    dit(/if \(!Array\.isArray\(liste\)\) return null;/.test(f) && /if \(!Array\.isArray\(lu\)\) return null;/.test(f) && /JSON\.stringify\(avant\) === JSON\.stringify\(liste\)/.test(f) && /onCloudReady\(\(\) => \{ publierKopsASuivre\(\)/.test(app), 'S6 l’app publie après la session ; lecture ratée ⇒ rien écrit ; liste inchangée ⇒ rien écrit');
  }

  // ── I : l'identité, jamais le titre ──
  {
    const TITRE = 'Nike Air Max 90 blanche 42';
    const captes = Array.from({ length: 50 }, (_, i) => ({ transaction_id: String(9600000100 + i), title: TITRE, status: 'Paiement validé', date: '2026-12-20T10:00:00Z', _acc: { vinted_user_id: '7001', login: 'acheteur_banc' } }));
    const kops = {}; for (let i = 0; i < 50; i++) { const r = rec({ tx: String(9700000100 + i), titre: TITRE, groupe: 'in_progress', formulation: 'Paiement validé' }); kops[r.cle] = r; }
    const fus = ia.fusionAchatsImportes ? ia.fusionAchatsImportes(captes, kops) : [];
    dit(fus.length === 100 && !fus.some((o) => o._kopsCle), 'I1 50 achats Vinted et 50 achats Kops au même titre, sans identité commune ⇒ 100 achats, aucun lien', { n: fus.length, liens: fus.filter((o) => o._kopsCle).length });
    const meme = { ...kops, 'tx:9600000107': rec({ tx: '9600000107', titre: 'Titre différent', groupe: 'in_progress', formulation: 'Paiement validé', suivi: 'MR96000107' }) };
    const fus2 = ia.fusionAchatsImportes ? ia.fusionAchatsImportes(captes, meme) : [];
    const lies = fus2.filter((o) => o._kopsCle);
    dit(lies.length === 1 && lies[0].transaction_id === '9600000107' && lies[0]._kopsPar === 'identite' && fus2.length === 100, 'I2 le MÊME n° de transaction ⇒ ce lien-là seul (même avec un autre titre), et un achat montré une fois', lies.map((o) => [o.transaction_id, o._kopsPar]));
    const deux = [{ transaction_id: '9600000201', item_id: 8800000001, title: TITRE }, { transaction_id: '9600000202', item_id: 8800000001, title: TITRE }];
    const amb = ia.fusionAchatsImportes ? ia.fusionAchatsImportes(deux, { 'item:8800000001': rec({ tx: undefined, cle: 'item:8800000001', items: ['8800000001'], titre: TITRE }) }) : [];
    dit(!amb.some((o) => o._kopsCle), 'I3 une identité portée par DEUX achats ⇒ aucun lien (on ne sait pas lequel)', amb.map((o) => o._kopsCle || ''));
    const toi = ia.fusionAchatsImportes ? ia.fusionAchatsImportes(captes, { 'tx:9700000999': rec({ tx: '9700000999', titre: TITRE }) }, { liensKops: { 'tx:9700000999': '9600000120' } }) : [];
    const lt = toi.filter((o) => o._kopsCle);
    dit(lt.length === 1 && lt[0].transaction_id === '9600000120' && lt[0]._kopsPar === 'toi', 'I4 SON toucher relie un achat Kops à CET achat Vinted (et seulement lui)', lt.map((o) => [o.transaction_id, o._kopsPar]));
  }

  // ── F : les filtres ──
  {
    const jsx = fs.readFileSync(path.join(RACINE, 'src', 'achats', 'FiltreAchats.jsx'), 'utf8');
    const m = /export const voitSource = ([^\n]+);/.exec(jsx);
    const voitSource = m ? vm.runInNewContext('(' + m[1] + ')') : null;
    const tk = { site: 'vinted', outil: 'kops' }, tv = { site: 'vinted', outil: '' };
    dit(voitSource && voitSource(['kops'], tk) && voitSource(['vinted'], tk) && !voitSource(['kops'], tv) && voitSource([], tv), 'F1 source « Kops » : un achat Kops se voit sous Kops ET sous Vinted ; un achat Vinted seul, pas sous Kops');
    const tuiles = [{ cle: 'a', t: T0 - 2 * 864e5, prixN: 40 }, { cle: 'b', t: T0 - 40 * 864e5, prixN: 40 }, { cle: 'c', t: null, prixN: 40 }];
    const r = fa.filtrerAchats ? fa.filtrerAchats(tuiles, { periode: '7j' }, { maintenant: T0 }) : null;
    dit(r && r.tuiles.map((x) => x.cle).join() === 'a' && r.ecartes.sansDate === 1, 'F2 période « 7 jours » : l’achat sans date lue est écarté ET compté (jamais caché sans un mot)', r);
    const lignes = [{ onglet: 'livraison' }, { onglet: 'retirer' }, { onglet: 'annulees' }, { onglet: 'inconnu' }];
    const ak = await imp('src/achatsKops.js');
    const c = ak.compterOnglets ? ak.compterOnglets(lignes) : null;
    dit(c && c.toutes === 3 && c.averifier === 1 && ak.lignesDeLOnglet(lignes, 'toutes').length === c.toutes && ak.lignesDeLOnglet(lignes, 'annulees').length === c.annulees, 'F3 onglets d’état : le compteur = la liste ; un état inconnu va dans « À vérifier »', c);
  }

  // ── M : les e-mails d'un achat Kops, par identité ──
  {
    if (te.relierEmailsTiers) {
      const achats = { 'tx:9500000031': rec({ tx: '9500000031', titre: 'Article banc', suivi: 'MR95000031' }), 'tx:9500000032': rec({ tx: '9500000032', titre: 'Article banc', suivi: 'MR95000032' }) };
      const emails = { achats: [], rembs: [], tracks: [{ id: 'email_track_banc1', suivi: 'MR95000031', status: 'delivered', receivedAt: '2026-12-27T10:00:00Z', subject: 'Article banc', artTitle: 'Article banc' }, { id: 'email_track_banc2', suivi: '', status: 'delivered', receivedAt: '2026-12-27T10:00:00Z', subject: 'Article banc', artTitle: 'Article banc' }] };
      let r = null; try { r = te.relierEmailsTiers(achats, emails); } catch (e) { r = { erreur: e.message }; }
      const a = r && (r.recs || r);
      const e1 = a && a['tx:9500000031'] && a['tx:9500000031'].emails, e2 = a && a['tx:9500000032'] && a['tx:9500000032'].emails;
      dit(Array.isArray(e1) && e1.length >= 1 && !(Array.isArray(e2) && e2.length), 'M1 l’e-mail du transporteur se relie à l’achat Kops de SON n° de suivi ; celui sans n° (même titre) à aucun', { e1, e2, r: r && Object.keys(r) });
    } else dit(false, 'M1 src/achatsTiersEmails.js `relierEmailsTiers` existe');
    // M2+ « Achat via Kops » sur l'e-mail (app ET extension) : l'index publié par l'app, lu par le serveur, dit par `gestesEmail`.
    const ke2 = await imp('api/_lib/kops-emails.js');
    const be = await imp('src/boiteEmails.js');
    const TITRE = 'Article banc identique';
    const achats = {
      'tx:9500000041': rec({ tx: '9500000041', titre: TITRE, suivi: '95000041', codeRetrait: 'K7Q2P' }),
      'tx:9500000042': rec({ tx: '9500000042', titre: TITRE, suivi: '95000042' }),
      'tx:9500000043': rec({ tx: '9500000043', titre: TITRE, suivi: '95000099' }),
      'tx:9500000044': rec({ tx: '9500000044', titre: TITRE, suivi: '95000099' }),   // le MÊME n° sur deux achats
      'tx:9500000045': rec({ tx: '9500000045', via: 'souk', titre: TITRE, suivi: '95000045' }),
    };
    const etats = { '9500000041': 'paye', '9500000042': 'retirer', '9500000043': 'route', '9500000044': 'route' };
    const idx = ke2.indexKops ? ke2.indexKops(achats, (r) => etats[r.tx]) : null;
    dit(idx && idx.x9500000041 === 'paye|9500000041' && idx.s95000041 === 'paye|9500000041' && idx.cK7Q2P === 'paye|9500000041' && idx.s95000099 === '!' && !('x9500000045' in idx) && !Object.keys(idx).some((k) => /BANC|IDENTIQUE/i.test(k)),
      'M2 l’index : chaque identité d’un achat Kops (transaction, suivi, code) ⇒ son état ; deux achats au même n° ⇒ « ! » ; aucun titre ; un autre outil : non', idx);
    const val = idx || {};
    const via = (resume) => (ke2.achatKopsDe ? ke2.achatKopsDe(resume, val) : null);
    const a1 = via({ t: 'achat', tx: '9500000041', a: TITRE });
    const a2 = via({ t: 'suivi', s: '95000042', st: 'available', code: '' });
    const a3 = via({ t: 'suivi', s: '', code: 'k7q2p', st: 'available' });
    dit(a1 && a1.tx === '9500000041' && a1.etat === 'paye' && a2 && a2.tx === '9500000042' && a2.etat === 'retirer' && a3 && a3.tx === '9500000041', 'M3 reçu (SON n° de transaction), colis (SON n° de suivi), code de retrait (SON code) ⇒ CET achat Kops et son état', { a1, a2, a3 });
    const n1 = via({ t: 'achat', a: TITRE }), n2 = via({ t: 'suivi', s: '95000099', st: 'transit' }), n3 = via({ t: 'suivi', s: '95000041', sens: 'sortant', st: 'delivered' }), n4 = via({ t: 'vente', tx: '9500000041', a: TITRE });
    const n5 = via({ t: 'suivi', s: '95000041', code: 'ZZZZ9', st: 'available' });
    const n6 = via({ t: 'suivi', s: '95000042', code: 'K7Q2P', st: 'available' });
    dit(!n1 && !n2 && !n3 && !n4 && n5 && n5.tx === '9500000041' && !n6, 'M3 sans n° (même titre), n° de deux achats, colis SORTANT, une vente : aucun ; deux n° du même e-mail qui désignent deux achats : aucun', { n1, n2, n3, n4, n5, n6 });
    // Le serveur : une lecture de SA ligne, en scalaires ; ratée ⇒ rien posé.
    const requetes = [];
    const lireOk = async (q) => { requetes.push(q); const m = /select=([^&]+)/.exec(q); const out = {}; for (const c of (m ? m[1] : '').split(',')) { const [al, ex] = c.split(':'); const k = ex && ex.split('->>')[1]; if (k && val[k] != null) out[al] = val[k]; } return [out]; };
    const page = [{ id: 'email_reception_aa01', resume: { t: 'achat', tx: '9500000041', a: TITRE } }, { id: 'email_reception_aa02', resume: { t: 'suivi', s: '95000042', st: 'available' } }, { id: 'email_reception_aa03', resume: { t: 'achat', a: TITRE } }];
    const ann = ke2.annoterAchatsKops ? await ke2.annoterAchatsKops(page.map((x) => ({ ...x })), { lire: lireOk, owner: '00000000-0000-4000-8000-0000000000c1' }) : [];
    dit(ann.length === 3 && ann[0].achatOutil && ann[0].achatOutil.etat === 'paye' && ann[1].achatOutil && ann[1].achatOutil.tx === '9500000042' && !ann[2].achatOutil, 'M4 le serveur pose « achatOutil » sur les e-mails de la page, par identité', ann.map((x) => x.achatOutil || null));
    dit(requetes.length === 1 && /owner=eq\.00000000-0000-4000-8000-0000000000c1/.test(requetes[0]) && /id=eq\.kops_index/.test(requetes[0]) && /data->i->>/.test(requetes[0]) && !/select=data(?:[,&]|$)/.test(requetes[0]), 'M4 … d’UNE lecture de SA ligne (owner), en scalaires (`data->i->>…`), jamais `select=data`', requetes);
    const annKo = ke2.annoterAchatsKops ? await ke2.annoterAchatsKops(page.map((x) => ({ ...x })), { lire: async () => { throw Error('panne'); }, owner: 'o' }) : [{ achatOutil: 1 }];
    dit(annKo.length === 3 && !annKo.some((x) => x.achatOutil), 'M4 lecture ratée ⇒ rien posé, la page s’affiche quand même (pas su ≠ rien)');
    const src = fs.readFileSync(path.join(RACINE, 'api', '_lib', 'reception-email.js'), 'utf8');
    dit((src.match(/await annoterAchatsKops\(/g) || []).length === 2, 'M4 la liste ET l’e-mail ouvert (app et extension lisent la même route) passent par `annoterAchatsKops`');
    // L'écran E-mails de l'app (31 déc. : l'onglet de l'extension est parti dans l'app) : le geste « via Kops ».
    const g1 = be.gestesEmail ? be.gestesEmail({ id: 'email_reception_aa01', type: 'achat', etat: 'integre', resume: { t: 'achat', tx: '9500000041', a: TITRE }, achatOutil: { via: 'kops', tx: '9500000041', etat: 'paye' } }) : [];
    const k1 = g1.filter((g) => g.k === 'achatkops');
    dit(k1.length === 1 && k1[0].mot === 'Achat via Kops · payé' && /tab=achats&cible=achat&tx=9500000041/.test(k1[0].url) && !g1.some((g) => g.k === 'achat') && k1[0].principal, 'M5 l’écran dit « Achat via Kops · payé », ouvre CET achat, et remplace « Voir l’achat » (un geste, une fois)', g1);
    const g2 = be.gestesEmail ? be.gestesEmail({ id: 'email_reception_aa03', type: 'achat', etat: 'integre', resume: { t: 'achat', tx: '9500000041', a: TITRE } }) : [];
    dit(!g2.some((g) => g.k === 'achatkops'), 'M5 sans achatOutil (pas relié, ou pas su) : aucun « via Kops »', g2);
    // (31 déc., Julien : « les mails peuvent être dans l'app pour tout le monde et pas dans l'extension ») M6 : l'onglet E-mails de
    //    l'extension est parti ; « Achat via Kops » n'a plus qu'UN écran (l'app, M5) — aucune copie de la règle ne reste dans l'extension.
    const extDir = path.join(RACINE, 'vinted-sync-extension'), restes = fs.readdirSync(extDir).filter((f) => /^vrm-mails/.test(f));
    const bgExt = fs.readFileSync(path.join(extDir, 'background.js'), 'utf8');
    dit(!restes.length && !/vrm-mails/.test(bgExt) && !fs.existsSync(path.join(RACINE, 'scripts', 'recopier-mails-extension.cjs')), 'M6 l’extension n’a plus d’onglet E-mails : la règle « via Kops » vit dans l’app seule, aucune copie', restes);
    const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
    const j = app.indexOf('async function publierKopsASuivre'), f = j >= 0 ? app.slice(j, j + 1500) : '';
    dit(/if \(!Array\.isArray\(liste\)\) return null;/.test(f) && /if \(!Array\.isArray\(lu\)\) return null;/.test(f) && /JSON\.stringify\(avant\) === JSON\.stringify\(liste\)/.test(f) && /onCloudReady\(\(\) => \{ publierKopsASuivre\(\)/.test(app), 'S6 l’app publie après la session ; lecture ratée ⇒ rien écrit ; liste inchangée ⇒ rien écrit');
  }

  // ── I : l'identité, jamais le titre ──
  {
    const TITRE = 'Nike Air Max 90 blanche 42';
    const captes = Array.from({ length: 50 }, (_, i) => ({ transaction_id: String(9600000100 + i), title: TITRE, status: 'Paiement validé', date: '2026-12-20T10:00:00Z', _acc: { vinted_user_id: '7001', login: 'acheteur_banc' } }));
    const kops = {}; for (let i = 0; i < 50; i++) { const r = rec({ tx: String(9700000100 + i), titre: TITRE, groupe: 'in_progress', formulation: 'Paiement validé' }); kops[r.cle] = r; }
    const fus = ia.fusionAchatsImportes ? ia.fusionAchatsImportes(captes, kops) : [];
    dit(fus.length === 100 && !fus.some((o) => o._kopsCle), 'I1 50 achats Vinted et 50 achats Kops au même titre, sans identité commune ⇒ 100 achats, aucun lien', { n: fus.length, liens: fus.filter((o) => o._kopsCle).length });
    const meme = { ...kops, 'tx:9600000107': rec({ tx: '9600000107', titre: 'Titre différent', groupe: 'in_progress', formulation: 'Paiement validé', suivi: 'MR96000107' }) };
    const fus2 = ia.fusionAchatsImportes ? ia.fusionAchatsImportes(captes, meme) : [];
    const lies = fus2.filter((o) => o._kopsCle);
    dit(lies.length === 1 && lies[0].transaction_id === '9600000107' && lies[0]._kopsPar === 'identite' && fus2.length === 100, 'I2 le MÊME n° de transaction ⇒ ce lien-là seul (même avec un autre titre), et un achat montré une fois', lies.map((o) => [o.transaction_id, o._kopsPar]));
    const deux = [{ transaction_id: '9600000201', item_id: 8800000001, title: TITRE }, { transaction_id: '9600000202', item_id: 8800000001, title: TITRE }];
    const amb = ia.fusionAchatsImportes ? ia.fusionAchatsImportes(deux, { 'item:8800000001': rec({ tx: undefined, cle: 'item:8800000001', items: ['8800000001'], titre: TITRE }) }) : [];
    dit(!amb.some((o) => o._kopsCle), 'I3 une identité portée par DEUX achats ⇒ aucun lien (on ne sait pas lequel)', amb.map((o) => o._kopsCle || ''));
    const toi = ia.fusionAchatsImportes ? ia.fusionAchatsImportes(captes, { 'tx:9700000999': rec({ tx: '9700000999', titre: TITRE }) }, { liensKops: { 'tx:9700000999': '9600000120' } }) : [];
    const lt = toi.filter((o) => o._kopsCle);
    dit(lt.length === 1 && lt[0].transaction_id === '9600000120' && lt[0]._kopsPar === 'toi', 'I4 SON toucher relie un achat Kops à CET achat Vinted (et seulement lui)', lt.map((o) => [o.transaction_id, o._kopsPar]));
  }

  // ── F : les filtres ──
  {
    const jsx = fs.readFileSync(path.join(RACINE, 'src', 'achats', 'FiltreAchats.jsx'), 'utf8');
    const m = /export const voitSource = ([^\n]+);/.exec(jsx);
    const voitSource = m ? vm.runInNewContext('(' + m[1] + ')') : null;
    const tk = { site: 'vinted', outil: 'kops' }, tv = { site: 'vinted', outil: '' };
    dit(voitSource && voitSource(['kops'], tk) && voitSource(['vinted'], tk) && !voitSource(['kops'], tv) && voitSource([], tv), 'F1 source « Kops » : un achat Kops se voit sous Kops ET sous Vinted ; un achat Vinted seul, pas sous Kops');
    const tuiles = [{ cle: 'a', t: T0 - 2 * 864e5, prixN: 40 }, { cle: 'b', t: T0 - 40 * 864e5, prixN: 40 }, { cle: 'c', t: null, prixN: 40 }];
    const r = fa.filtrerAchats ? fa.filtrerAchats(tuiles, { periode: '7j' }, { maintenant: T0 }) : null;
    dit(r && r.tuiles.map((x) => x.cle).join() === 'a' && r.ecartes.sansDate === 1, 'F2 période « 7 jours » : l’achat sans date lue est écarté ET compté (jamais caché sans un mot)', r);
    const lignes = [{ onglet: 'livraison' }, { onglet: 'retirer' }, { onglet: 'annulees' }, { onglet: 'inconnu' }];
    const ak = await imp('src/achatsKops.js');
    const c = ak.compterOnglets ? ak.compterOnglets(lignes) : null;
    dit(c && c.toutes === 3 && c.averifier === 1 && ak.lignesDeLOnglet(lignes, 'toutes').length === c.toutes && ak.lignesDeLOnglet(lignes, 'annulees').length === c.annulees, 'F3 onglets d’état : le compteur = la liste ; un état inconnu va dans « À vérifier »', c);
  }

  // ── M : les e-mails d'un achat Kops, par identité ──
  {
    if (te.relierEmailsTiers) {
      const achats = { 'tx:9500000031': rec({ tx: '9500000031', titre: 'Article banc', suivi: 'MR95000031' }), 'tx:9500000032': rec({ tx: '9500000032', titre: 'Article banc', suivi: 'MR95000032' }) };
      const emails = { achats: [], rembs: [], tracks: [{ id: 'email_track_banc1', suivi: 'MR95000031', status: 'delivered', receivedAt: '2026-12-27T10:00:00Z', subject: 'Article banc', artTitle: 'Article banc' }, { id: 'email_track_banc2', suivi: '', status: 'delivered', receivedAt: '2026-12-27T10:00:00Z', subject: 'Article banc', artTitle: 'Article banc' }] };
      let r = null; try { r = te.relierEmailsTiers(achats, emails); } catch (e) { r = { erreur: e.message }; }
      const a = r && (r.recs || r);
      const e1 = a && a['tx:9500000031'] && a['tx:9500000031'].emails, e2 = a && a['tx:9500000032'] && a['tx:9500000032'].emails;
      dit(Array.isArray(e1) && e1.length >= 1 && !(Array.isArray(e2) && e2.length), 'M1 l’e-mail du transporteur se relie à l’achat Kops de SON n° de suivi ; celui sans n° (même titre) à aucun', { e1, e2, r: r && Object.keys(r) });
    } else dit(false, 'M1 src/achatsTiersEmails.js `relierEmailsTiers` existe');
    // M2+ « Achat via Kops » sur l'e-mail (app ET extension) : l'index publié par l'app, lu par le serveur, dit par `gestesEmail`.
    const ke2 = await imp('api/_lib/kops-emails.js');
    const be = await imp('src/boiteEmails.js');
    const TITRE = 'Article banc identique';
    const achats = {
      'tx:9500000041': rec({ tx: '9500000041', titre: TITRE, suivi: '95000041', codeRetrait: 'K7Q2P' }),
      'tx:9500000042': rec({ tx: '9500000042', titre: TITRE, suivi: '95000042' }),
      'tx:9500000043': rec({ tx: '9500000043', titre: TITRE, suivi: '95000099' }),
      'tx:9500000044': rec({ tx: '9500000044', titre: TITRE, suivi: '95000099' }),   // le MÊME n° sur deux achats
      'tx:9500000045': rec({ tx: '9500000045', via: 'souk', titre: TITRE, suivi: '95000045' }),
    };
    const etats = { '9500000041': 'paye', '9500000042': 'retirer', '9500000043': 'route', '9500000044': 'route' };
    const idx = ke2.indexKops ? ke2.indexKops(achats, (r) => etats[r.tx]) : null;
    dit(idx && idx.x9500000041 === 'paye|9500000041' && idx.s95000041 === 'paye|9500000041' && idx.cK7Q2P === 'paye|9500000041' && idx.s95000099 === '!' && !('x9500000045' in idx) && !Object.keys(idx).some((k) => /BANC|IDENTIQUE/i.test(k)),
      'M2 l’index : chaque identité d’un achat Kops (transaction, suivi, code) ⇒ son état ; deux achats au même n° ⇒ « ! » ; aucun titre ; un autre outil : non', idx);
    const val = idx || {};
    const via = (resume) => (ke2.achatKopsDe ? ke2.achatKopsDe(resume, val) : null);
    const a1 = via({ t: 'achat', tx: '9500000041', a: TITRE });
    const a2 = via({ t: 'suivi', s: '95000042', st: 'available', code: '' });
    const a3 = via({ t: 'suivi', s: '', code: 'k7q2p', st: 'available' });
    dit(a1 && a1.tx === '9500000041' && a1.etat === 'paye' && a2 && a2.tx === '9500000042' && a2.etat === 'retirer' && a3 && a3.tx === '9500000041', 'M3 reçu (SON n° de transaction), colis (SON n° de suivi), code de retrait (SON code) ⇒ CET achat Kops et son état', { a1, a2, a3 });
    const n1 = via({ t: 'achat', a: TITRE }), n2 = via({ t: 'suivi', s: '95000099', st: 'transit' }), n3 = via({ t: 'suivi', s: '95000041', sens: 'sortant', st: 'delivered' }), n4 = via({ t: 'vente', tx: '9500000041', a: TITRE });
    const n5 = via({ t: 'suivi', s: '95000041', code: 'ZZZZ9', st: 'available' });
    const n6 = via({ t: 'suivi', s: '95000042', code: 'K7Q2P', st: 'available' });
    dit(!n1 && !n2 && !n3 && !n4 && n5 && n5.tx === '9500000041' && !n6, 'M3 sans n° (même titre), n° de deux achats, colis SORTANT, une vente : aucun ; deux n° du même e-mail qui désignent deux achats : aucun', { n1, n2, n3, n4, n5, n6 });
    // Le serveur : une lecture de SA ligne, en scalaires ; ratée ⇒ rien posé.
    const requetes = [];
    const lireOk = async (q) => { requetes.push(q); const m = /select=([^&]+)/.exec(q); const out = {}; for (const c of (m ? m[1] : '').split(',')) { const [al, ex] = c.split(':'); const k = ex && ex.split('->>')[1]; if (k && val[k] != null) out[al] = val[k]; } return [out]; };
    const page = [{ id: 'email_reception_aa01', resume: { t: 'achat', tx: '9500000041', a: TITRE } }, { id: 'email_reception_aa02', resume: { t: 'suivi', s: '95000042', st: 'available' } }, { id: 'email_reception_aa03', resume: { t: 'achat', a: TITRE } }];
    const ann = ke2.annoterAchatsKops ? await ke2.annoterAchatsKops(page.map((x) => ({ ...x })), { lire: lireOk, owner: '00000000-0000-4000-8000-0000000000c1' }) : [];
    dit(ann.length === 3 && ann[0].achatOutil && ann[0].achatOutil.etat === 'paye' && ann[1].achatOutil && ann[1].achatOutil.tx === '9500000042' && !ann[2].achatOutil, 'M4 le serveur pose « achatOutil » sur les e-mails de la page, par identité', ann.map((x) => x.achatOutil || null));
    dit(requetes.length === 1 && /owner=eq\.00000000-0000-4000-8000-0000000000c1/.test(requetes[0]) && /id=eq\.kops_index/.test(requetes[0]) && /data->i->>/.test(requetes[0]) && !/select=data(?:[,&]|$)/.test(requetes[0]), 'M4 … d’UNE lecture de SA ligne (owner), en scalaires (`data->i->>…`), jamais `select=data`', requetes);
    const annKo = ke2.annoterAchatsKops ? await ke2.annoterAchatsKops(page.map((x) => ({ ...x })), { lire: async () => { throw Error('panne'); }, owner: 'o' }) : [{ achatOutil: 1 }];
    dit(annKo.length === 3 && !annKo.some((x) => x.achatOutil), 'M4 lecture ratée ⇒ rien posé, la page s’affiche quand même (pas su ≠ rien)');
    const src = fs.readFileSync(path.join(RACINE, 'api', '_lib', 'reception-email.js'), 'utf8');
    dit((src.match(/await annoterAchatsKops\(/g) || []).length === 2, 'M4 la liste ET l’e-mail ouvert (app et extension lisent la même route) passent par `annoterAchatsKops`');
    // L'écran E-mails de l'app (31 déc. : l'onglet de l'extension est parti dans l'app) : le geste « via Kops ».
    const g1 = be.gestesEmail ? be.gestesEmail({ id: 'email_reception_aa01', type: 'achat', etat: 'integre', resume: { t: 'achat', tx: '9500000041', a: TITRE }, achatOutil: { via: 'kops', tx: '9500000041', etat: 'paye' } }) : [];
    const k1 = g1.filter((g) => g.k === 'achatkops');
    dit(k1.length === 1 && k1[0].mot === 'Achat via Kops · payé' && /tab=achats&cible=achat&tx=9500000041/.test(k1[0].url) && !g1.some((g) => g.k === 'achat') && k1[0].principal, 'M5 l’écran dit « Achat via Kops · payé », ouvre CET achat, et remplace « Voir l’achat » (un geste, une fois)', g1);
    const g2 = be.gestesEmail ? be.gestesEmail({ id: 'email_reception_aa03', type: 'achat', etat: 'integre', resume: { t: 'achat', tx: '9500000041', a: TITRE } }) : [];
    dit(!g2.some((g) => g.k === 'achatkops'), 'M5 sans achatOutil (pas relié, ou pas su) : aucun « via Kops »', g2);
    { const extDir = path.join(RACINE, 'vinted-sync-extension'), restes = fs.readdirSync(extDir).filter((f) => /^vrm-mails/.test(f)), bgExt = fs.readFileSync(path.join(extDir, 'background.js'), 'utf8');
      dit(!restes.length && !/vrm-mails/.test(bgExt) && !fs.existsSync(path.join(RACINE, 'scripts', 'recopier-mails-extension.cjs')), 'M6 l’extension n’a plus d’onglet E-mails : la règle « via Kops » vit dans l’app seule, aucune copie', restes); }
    const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
    const j = app.indexOf('async function publierKopsIndex'), f = j >= 0 ? app.slice(j, j + 1500) : '';
    dit(/if \(!i\) return null;/.test(f) && /if \(!Array\.isArray\(lu\)\) return null;/.test(f) && /lu\[0\]\.h === h/.test(f) && /codeEtapeAchat\(o \? etapeAchat\(/.test(f) && /publierKopsIndex\(\)\.catch/.test(app), 'M7 l’app publie l’index avec l’état de l’écran Achats ; lecture ratée ⇒ rien écrit ; inchangé ⇒ rien écrit');
    const c0 = ke2.codeEtapeAchat;
    dit(c0 && c0(null) === 'averifier' && c0({ step: 1, label: 'Payé' }) === 'paye' && c0({ step: 4, label: 'Arrivé', valide: true }) === 'valide' && c0({ step: 1, label: 'À renvoyer', retour: true }) === 'retour' && c0({ step: 1, label: 'État inconnu', inconnu: true }) === 'averifier' && c0({ step: 3, label: 'À retirer' }) === 'retirer',
      'M7 l’état dit sur l’e-mail = l’étape de l’écran Achats ; pas su ⇒ « à vérifier »');
  }
}

// ── L (29 déc., Julien : « le bouton relié à une vente, ça appuie sur rien ») : « À relier à une vente » ouvre LA feuille Relier de CET
//  achat ; la fiche d'un achat sans article : « Pas encore relié » + UN bouton, JAMAIS « pose le N° » (règle du 11 déc.), en 5 langues.
async function relier() {
  const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
  const v3 = lire('src/natif/ecrans/AchatsV3.jsx'), fp = lire('src/FichePaire.jsx'), cp2 = lire('src/ecrans/Comptabilite.jsx');
  dit(/toucher = \(t\) => \(t && t\.cat === 'relier' && [^\n]*relierAchatIci\(String\(t\.cle\)\)/.test(v3) && /new CustomEvent\('vrm:relier-achat', \{ detail: \{ tx: String\(tx\) \} \}\)/.test(v3),
    'L1 « À relier à une vente » touché (tableau ET cartes : le même `toucher`) ⇒ la feuille Relier de CET achat (son n°)');
  // (29 déc., relier2) UNE écoute, au niveau du module (`relierAchatInscrire`) : chaque instance s'inscrit, une seule ouvre la feuille.
  dit((cp2.match(/addEventListener\('vrm:relier-achat'/g) || []).length === 1 && /relierAchatInscrire\(rangRelierAchat, \(tx\) => setRelierDepuis\(\{ tx \}\)/.test(cp2), 'L2 Comptabilité ouvre la feuille Relier (FeuilleRelier, sens « article ») de CE n°, par UNE seule instance');
  dit(/data-fiche-relier-achat/.test(fp) && /tr\('fiche\.relierAchat'\)/.test(fp) && /tr\('fiche\.pasRelie'\)/.test(fp) && !/fiche\.gesteRelier\.' \+ \(ctx === 'achat'/.test(fp), 'L3 la fiche d’un achat sans article : « Pas encore relié » et UN bouton « Relier à une vente ou une annonce »');
  const INVITE = { fr: /pose le N°|pose son N° de|N° de l[’']article sur son annonce/i, en: /set the (item|pair)'s No\./i, es: /pon el N\.º del/i, it: /metti il N\. del/i, de: /Nr\. des (Artikels|Paares) am Inserat/i };
  const restes = [];
  for (const l of Object.keys(INVITE)) { const f = lire(`src/i18n/langues/${l}/fiche.js`); if (/fiche\.gesteRelier\.achat/.test(f) || INVITE[l].test(f)) restes.push(l); for (const k of ['fiche.pasRelie', 'fiche.relierAchat']) if (!f.includes(`"${k}"`)) restes.push(l + ':' + k); }
  dit(!restes.length, 'L4 aucune invitation « pose le N° » sur la fiche d’un achat, dans aucune des 5 langues ; les deux mots neufs y sont', restes);
}
// ── C (29 déc., Julien : « fais le design pour ceux qui sont en livraison ») : « En chemin » en rangées-frises, groupées par arrivée LUE.
async function chemin() {
  const v3 = fs.readFileSync(path.join(RACINE, 'src/natif/ecrans/AchatsV3.jsx'), 'utf8');
  const i = v3.indexOf('const contenuCours ='), f = i >= 0 ? v3.slice(i, i + 4000) : '';
  // (30 déc., maquette approuvée : « un colis par ligne », « un design pour tout ») « En livraison » : LA rangée d'Achats, une par colis, plus de groupes.
  dit(/\{liste\(trier\(\[\.\.\.enRoute, \.\.\.payes\]\), 'route'\)\}/.test(f) && !/<RangeeChemin /.test(f) && !/groupesRoute\(/.test(f), 'C1 « En livraison » : une rangée par colis (RangeeAchat), par date (31 déc.), sans grandes cartes ni groupes');
  dit(/ar\.cle === 'lue' && ar\.dans === 0/.test(v3) && /ar\.cle === 'lue' && ar\.dans === 1/.test(v3), 'C2 l’arrivée prévue n’est dite que LUE (jamais devinée)');
  dit(/prefers-reduced-motion: reduce\) \{ \.av3-ch-pas\[data-actif\] i \{ animation: none/.test(fs.readFileSync(path.join(RACINE, 'src/natif/ecrans/achats-v3.css'), 'utf8')), 'C3 l’étape active s’anime, sauf « réduire les animations »');
  dit(!/vue === 'route' \? groupesArrivee/.test(v3), 'C4 « En chemin » sans la carte des points (elle reste à « À retirer »)');
}

// Les mutations : chaque règle réaffaiblie (dans le fichier, remis ensuite) ⇒ l'audit doit être ROUGE.
const MUTATIONS = [
  ['src/kopsEtats.js', "const enCoursVague = (e) => e && e.etat === 'en_cours';", 'const enCoursVague = () => false;', 'un état vague garde « En cours »'],
  ['src/achats/achatsRetires.js', "return { ...st, label: 'Arrivé', cleLabel: undefined, step: 4,", "return st; ({ ...st, label: 'Arrivé', cleLabel: undefined, step: 4,", 'le retrait prouvé ne change plus l’étape'],
  ['src/achats/achatsRetires.js', "if (!(st.step === 1 || st.step === 2) || st.retour ||", "if (!(st.step === 1 || st.step === 2) ||", 'un retour devient « Arrivé »'],
  ['api/_lib/transporteurs-lecture.js', 'if (!suivi || !/^[A-Z0-9]{8,24}$/.test(suivi)) continue;\n    out.push', 'continue;\n    out.push', 'le serveur ne lit plus les n° Kops'],
  ['src/kopsCapte.js', 'if (ETATS_FINIS.has(e)) continue;', '', 'les achats finis et annulés sont suivis aussi'],
  ['src/importAchatsCsv.js', 'let i = parId.trouver(identitesRec(rec)); if (i === null) continue;', 'let i = parId.trouver(identitesRec(rec)); if (i === null) i = 0;', 'une identité ambiguë relie quand même'],
  ['api/_lib/kops-emails.js', "if (v === '!') return null;", '', 'une identité de deux achats relie quand même'],
  ['api/_lib/kops-emails.js', "if (r.t === 'suivi' && r.sens !== 'sortant') {", "if (r.t === 'suivi') {", 'un colis sortant se relie à un achat'],
  ['src/boiteEmails.js', 'if (ak) {', 'if (false) {', 'l’écran ne dit plus « Achat via Kops »'],
  ['src/i18n/langues/fr/fiche.js', '"fiche.pasRelie": "Pas encore relié",', '"fiche.pasRelie": "Pas encore relié", "x": "pose le N° de l’article sur son annonce",', 'l’invitation « pose le N° » revient'],
];
(async () => {
  if (process.argv.includes('--mutations')) {
    let rouges = 0;
    for (const [f, de, vers, quoi] of MUTATIONS) {
      const p = path.join(RACINE, f), avant = fs.readFileSync(p, 'utf8');
      if (!avant.includes(de)) { console.log('  ❌ mutation introuvable : ' + quoi); ko++; continue; }
      try {
        fs.writeFileSync(p, avant.replace(de, vers));
        const r = cp.spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: RACINE }, encoding: 'utf8' });
        const rouge = r.status !== 0;
        console.log(`  ${rouge ? '✅' : '❌'} mutation « ${quoi} » ⇒ ${rouge ? 'ROUGE' : 'encore vert'}`);
        if (rouge) rouges++; else ko++;
      } finally { fs.writeFileSync(p, avant); }
    }
    console.log(`\naudit-kops-achats --mutations : ${rouges}/${MUTATIONS.length} rouges`);
    process.exit(ko ? 1 : 0);
  }
  await principal();
  await relier();
  await chemin();
  console.log(`\naudit-kops-achats : ${ok} ✅, ${ko} ❌ — ${ko ? 'ROUGE' : 'vert'}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
