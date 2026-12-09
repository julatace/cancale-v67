#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'ASSISTANT « LITIGE ET RETOUR » (9 déc., lot litige-assistant)
//         node scripts/audit-assistant-litige.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// Exécute src/assistantLitige.js sur des cartes INVENTÉES (dépôt public) à la forme mesurée le 9 déc. (transactions 440/430
// sans aucun champ de date limite ; `harvest_{uid}_retour_{tx}` { suivi, transporteur, etapes [{ t, at, code }] } ;
// `transaction.order.package_size` { title, weight_description }) :
//   D  la date limite : LUE (e-mail, eBay) · ESTIMÉE (arrivée PROUVÉE et datée + 2 j, jamais dite lue) · « — » et SA raison
//      (non écrite, colis pas arrivé, arrivée sans date) · finie à la remise en stock ;
//   E  les étapes : UNE seule « là » (plus la remise en stock quand le colis est arrivé), gestes seulement là où ils servent,
//      « Paire revenue » seulement avec SON N° ;
//   P  les preuves : trois états partout (en lecture · pas lu · lu), le colis retour seulement par SA ligne (un n° de l'aller
//      n'est jamais pris), l'aller par ses étapes FAITES ;
//   I  50 ventes au même titre : chaque assistant ne voit que le retour de SA transaction ;
//   B  l'écran : Comptabilité lit les messages et le format du colis par la TRANSACTION, en projection (jamais
//      `select=data`), rien vers Vinted ; la feuille dit « estimation » et « — » ; textes en 5 langues.
// `--prouve` : chaque mutation doit rendre l'audit ROUGE.
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (t) => t.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const charger = async (texte) => {
  const tmp = path.join(R, 'src', `.audit-asl-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(tmp, texte);
  try { return await import('file://' + tmp); } finally { try { fs.unlinkSync(tmp); } catch (_) {} }
};
const J = 864e5;
const T_ARR = Date.parse('2026-12-05T10:00:00Z');
const carte = (o = {}) => ({ cle: 'tx:9401', plateforme: 'vinted', genre: 'retour', tx: '9401', num: '21', titre: 'Nike Dunk Low 42', limite: null, limiteTexte: '',
  geste: { url: 'https://www.vinted.fr/inbox/c9401', libelle: 'Suivre' }, source: '',
  preuves: { photo: { etat: 'ok', src: 'data:x' }, suivi: { etat: 'ok', n: 'AL123456', statut: 'Livré' }, bordereau: { etat: 'ok', at: null }, carton: { etat: 'aucun' } }, ...o });
const pap = (o = {}) => ({ preuve: 'transaction', delais: [], etape: 'recevoir', revenue: { possible: true, num: '21' }, contester: { url: 'https://www.vinted.fr/inbox/c9401' }, preuves: {}, ...o });
const sv = (o = {}) => ({ suivi: 'RT9401000', numeros: ['RT9401000'], transporteur: 'chronopost', raison: 'lu', etape: 'transit', at: null,
  etapes: [{ cle: 'accepte', fait: true, at: '2026-12-01T09:00:00Z' }, { cle: 'expedie', fait: true, at: null }, { cle: 'transit', fait: true, at: '2026-12-03T09:00:00Z' }, { cle: 'point', fait: false, at: null }, { cle: 'arrive', fait: false, at: null }],
  arrive: false, arriveAt: null, arriveSource: null, ...o });
const retour = (o = {}) => ({ cle: '9401', tx: '9401', num: '21', etape: 'en-route', recu: false, recuLe: null, suiviRetour: sv(), ...o });

async function verifier(SRC, B) {
  let ko = 0;
  const dit = (c, m) => { if (!c) { ko++; if (!PROUVE) console.log('  ❌ ' + m); } else if (process.env.BAVARD) console.log('  ✅ ' + m); };
  const essai = (f) => { try { return f(); } catch (e) { return { erreur: String(e && e.message) }; } };
  let M; try { M = await charger(SRC); } catch (e) { dit(false, 'src/assistantLitige.js ne se charge pas : ' + e.message); return ko; }
  if (typeof M.assistantLitige !== 'function') { dit(false, 'A0 assistantLitige existe'); return ko; }
  const etat = (L) => L.map((e) => e.cle + ':' + e.etat).join(',');
  // ── D : la date limite
  const dLue = M.limiteAssistant({ c: carte({ limiteTexte: '14 déc.', limite: '2026-12-14T22:59:00Z' }), retour: null });
  dit(dLue.etat === 'lue' && dLue.texte === '14 déc.' && dLue.source === 'email' && dLue.quoi === 'repondre', 'D1 date LUE dans l’e-mail ⇒ dite telle quelle, source e-mail');
  const dEbay = M.limiteAssistant({ c: carte({ plateforme: 'ebay', limiteTexte: '15 déc.' }), retour: null });
  dit(dEbay.etat === 'lue' && dEbay.source === 'ebay', 'D1b eBay : la date donnée par eBay');
  const dRien = M.limiteAssistant({ c: carte(), retour: null });
  dit(dRien.etat === 'passu' && dRien.texte === '' && dRien.at == null && dRien.raison === 'non-ecrite', 'D2 pas écrite ⇒ « — » et SA raison, aucune date inventée');
  const dRoute = M.limiteAssistant({ c: carte(), retour: retour() });
  dit(dRoute.etat === 'passu' && dRoute.raison === 'pas-arrive' && dRoute.at == null, 'D3 colis retour pas arrivé ⇒ pas de date (le délai court à l’arrivée)');
  const dArr = M.limiteAssistant({ c: carte(), retour: retour({ suiviRetour: sv({ arrive: true, arriveAt: new Date(T_ARR).toISOString(), arriveSource: 'transporteur', etape: 'arrive' }) }) });
  dit(dArr.etat === 'estimee' && Date.parse(dArr.at) === T_ARR + 2 * J && dArr.quoi === 'verifier' && dArr.source === 'regle-vinted', `D4 arrivée PROUVÉE et datée ⇒ ESTIMATION arrivée + 2 j, jamais « lue » — ${JSON.stringify(dArr)}`);
  const dArrLue = M.limiteAssistant({ c: carte({ limiteTexte: '14 déc.' }), retour: retour({ suiviRetour: sv({ arrive: true, arriveAt: new Date(T_ARR).toISOString(), arriveSource: 'email' }) }) });
  dit(dArrLue.etat === 'estimee', 'D4b après l’arrivée, l’échéance qui compte est celle de la vérification (estimée, dite)');
  const dSansDate = essai(() => M.limiteAssistant({ c: carte(), retour: retour({ suiviRetour: sv({ arrive: true, arriveAt: null, arriveSource: 'transporteur' }) }) }));
  dit(dSansDate.etat === 'passu' && dSansDate.raison === 'arrivee-sans-date' && dSansDate.at == null, `D5 arrivée sans date ⇒ « — », jamais une date calculée sur rien — ${JSON.stringify(dSansDate)}`);
  const dVu = M.limiteAssistant({ c: carte(), retour: retour({ suiviRetour: sv({ etape: 'arrive', etapes: sv().etapes.map((e) => ({ ...e, fait: true })), arrive: false }) }) });
  dit(dVu.etat === 'passu' && dVu.raison === 'pas-arrive', 'D6 « arrivé » se PROUVE (drapeau de la règle), jamais par l’étape seule ni une absence');
  const dRecu = M.limiteAssistant({ c: carte(), retour: retour({ suiviRetour: null, recu: true, recuLe: new Date(T_ARR).toISOString() }) });
  dit(dRecu.etat === 'estimee' && Date.parse(dRecu.at) === T_ARR + 2 * J, 'D7 SON toucher « Reçu » daté vaut arrivée (estimation)');
  const dFini = M.limiteAssistant({ c: carte(), retour: retour({ remis: { at: '2026-12-06T10:00:00Z', num: '21' } }) });
  dit(dFini.etat === 'fini', 'D8 remis en stock par SON toucher ⇒ plus d’échéance');
  // Une remise AUTOMATIQUE (arrivée prouvée ⇒ stock) laisse la fenêtre ouverte : l'échéance estimée reste dite tant qu'elle court.
  const arrive = sv({ arrive: true, arriveAt: new Date(T_ARR).toISOString(), arriveSource: 'transporteur', etape: 'arrive' });
  const rAuto = retour({ suiviRetour: arrive, recu: true, recuLe: new Date(T_ARR).toISOString(), remis: { at: new Date(T_ARR).toISOString(), num: '21', auto: true } });
  const dAuto = M.limiteAssistant({ c: carte(), retour: rAuto, maintenant: T_ARR + J });
  dit(dAuto.etat === 'estimee' && Date.parse(dAuto.at) === T_ARR + 2 * J, `D9 remise automatique, fenêtre ouverte ⇒ l’estimation reste — ${JSON.stringify(dAuto)}`);
  const eAuto = M.etapesAssistant({ c: carte(), p: pap({ revenue: { possible: false, raison: 'deja-remise', num: '21' } }), retour: rAuto, maintenant: T_ARR + J });
  dit(etat(eAuto) === 'repondre:fait,retour:fait,verifier:la,stock:fait' && eAuto[2].geste && eAuto[2].geste.quoi === 'signaler', `D10 remise automatique : vérifier reste là (signaler), le stock est fait — ${etat(eAuto)}`);
  dit(M.limiteAssistant({ c: carte(), retour: rAuto, maintenant: T_ARR + 3 * J }).etat === 'fini', 'D11 fenêtre passée ⇒ fini');
  dit(M.limiteAssistant({ c: carte(), retour: retour({ suiviRetour: null, remis: { at: '2026-12-01T10:00:00Z', num: '21', auto: true } }), maintenant: Date.parse('2026-12-02T10:00:00Z') }).etat === 'fini', 'D12 remise d’avant sans arrivée datée : jamais une date calculée sur `remis.at`');
  // ── E : les étapes
  const eSans = M.etapesAssistant({ c: carte(), p: pap({ etape: 'repondre', revenue: { possible: false, raison: 'pas-de-colis' } }), retour: null });
  dit(etat(eSans) === 'repondre:la,retour:avenir,verifier:avenir,stock:avenir', `E1 aucun retour : « Répondre » est la seule étape là — ${etat(eSans)}`);
  dit(eSans[0].geste && eSans[0].geste.url === 'https://www.vinted.fr/inbox/c9401' && eSans.slice(1).every((e) => !e.geste), 'E1b un seul geste : SA conversation (un lien, aucune action envoyée)');
  const eRoute = M.etapesAssistant({ c: carte(), p: pap(), retour: retour(), lienRetour: 'https://www.chronopost.fr/x' });
  dit(etat(eRoute) === 'repondre:fait,retour:la,verifier:avenir,stock:avenir', `E2 colis en route : « Le colis revient » est là — ${etat(eRoute)}`);
  const g = Object.fromEntries(eRoute.map((e) => [e.cle, e.geste]));
  dit(g.retour && g.retour.url === 'https://www.chronopost.fr/x' && g.verifier && g.verifier.quoi === 'signaler' && g.stock && g.stock.type === 'revenue' && g.stock.num === '21' && g.stock.possible === true, 'E3 suivre le colis, signaler, « Paire revenue · N°21 » (SON N°)');
  const eArr = M.etapesAssistant({ c: carte(), p: pap(), retour: retour({ suiviRetour: sv({ arrive: true, arriveAt: new Date(T_ARR).toISOString() }) }) });
  dit(etat(eArr) === 'repondre:fait,retour:fait,verifier:la,stock:la', `E4 arrivé : vérifier ET remettre en stock — ${etat(eArr)}`);
  const eSansNum = M.etapesAssistant({ c: carte({ num: '' }), p: pap({ revenue: { possible: false, raison: 'sans-numero' } }), retour: retour({ num: '' }) });
  const st = eSansNum.find((e) => e.cle === 'stock');
  dit(st.geste && st.geste.possible === false && st.geste.raison === 'sans-numero', 'E5 sans N° relié par identité ⇒ « Paire revenue » éteint, la raison dite (jamais un N° neuf)');
  const eFini = M.etapesAssistant({ c: carte(), p: pap({ revenue: { possible: false, raison: 'deja-remise', num: '21' } }), retour: retour({ remis: { at: 'x', num: '21' } }) });
  dit(eFini.every((e) => e.etat === 'fait' && !e.geste), 'E6 remis : tout est fait, aucun geste');
  dit(M.etapesAssistant({ c: carte(), p: pap(), retour: retour() }).filter((e) => e.etat === 'la').length === 1, 'E7 une seule étape « là » tant que le colis roule');
  // ── P : les preuves
  const pv = (o) => { const L = M.preuvesAssistant({ c: carte(), retour: retour(), ...o }); return Object.fromEntries(L.map((x) => [x.cle, x])); };
  const p0 = pv({ echanges: undefined, colis: undefined, frise: undefined });
  dit(p0.messages.etat === 'encours' && p0.colis.etat === 'encours', 'P1 en lecture ⇒ « lecture… »');
  const p1 = pv({ echanges: null, colis: null, frise: null });
  dit(p1.messages.etat === 'passu' && p1.colis.etat === 'passu', 'P2 lecture ratée ⇒ « pas lu », jamais « aucun » ni 0');
  const p2 = pv({ echanges: [], colis: false });
  dit(p2.messages.etat === 'aucun' && p2.messages.n === 0 && p2.colis.etat === 'aucun', 'P3 lu, rien ⇒ « aucun »');
  const p3 = pv({ echanges: [{ de: 'acheteur', quand: '3 déc. 10:02', texte: 'Pointure trop petite' }, { de: 'toi', quand: '3 déc. 11:00', texte: 'Ok' }], colis: M.formatColis({ title: 'Moyen', weight_description: '1 kg' }),
    frise: { etapes: [{ cle: 'depose', label: 'Déposé', etat: 'fait', t: '2026-11-28T09:00:00Z' }, { cle: 'livre', label: 'Livré', etat: 'fait', t: null }, { cle: 'finalise', label: 'Finalisée', etat: 'avenir' }] } });
  dit(p3.messages.etat === 'ok' && p3.messages.n === 2 && p3.messages.dernier.quand === '3 déc. 11:00', 'P4 messages : nombre et le dernier');
  dit(p3.colis.etat === 'ok' && p3.colis.titre === 'Moyen' && p3.colis.poids === '1 kg', 'P5 format du colis lu (titre, poids max)');
  dit(p3.suiviAller.etat === 'ok' && p3.suiviAller.n === 'AL123456' && p3.suiviAller.etapes.map((e) => e.cle).join(',') === 'depose,livre', 'P6 l’aller : SON n° et ses étapes FAITES seulement');
  dit(p3.suiviRetour.etat === 'ok' && p3.suiviRetour.n === 'RT9401000' && p3.suiviRetour.transporteur === 'chronopost', 'P7 le retour : SON n°, SON transporteur');
  const pAller = M.preuvesAssistant({ c: carte(), retour: retour({ suiviRetour: sv({ suivi: '', numeros: [], raison: 'aller' }) }) }).find((x) => x.cle === 'suiviRetour');
  dit(pAller.etat === 'passu' && !pAller.n, 'P8 la ligne montre encore l’aller ⇒ « suivi pas encore lu », aucun n° pris');
  const pPas = M.preuvesAssistant({ c: carte(), retour: null }).find((x) => x.cle === 'suiviRetour');
  dit(pPas.etat === 'aucun', 'P9 aucun retour ⇒ « pas encore de colis retour »');
  dit(M.formatColis(undefined) === undefined && M.formatColis(null) === null && M.formatColis({}) === false, 'P10 format du colis : trois états');
  // ── I : 50 ventes identiques — l'assistant ne voit que le retour passé pour SA transaction
  const cartes = Array.from({ length: 50 }, (_, i) => carte({ cle: 'tx:' + (9000 + i), tx: String(9000 + i), num: String(100 + i) }));
  const retours = [retour({ tx: '9007', num: '107', suiviRetour: sv({ suivi: 'RT9007' }) })];
  const de = (tx) => retours.find((r) => r.tx === tx) || null;
  const vus = cartes.map((c) => M.assistantLitige({ c, p: pap({ revenue: de(c.tx) ? { possible: true, num: de(c.tx).num } : { possible: false, raison: 'pas-de-colis' } }), retour: de(c.tx) }));
  const avecRetour = vus.map((a, i) => (a.preuves.find((x) => x.cle === 'suiviRetour').etat === 'ok' ? cartes[i].tx : null)).filter(Boolean);
  dit(avecRetour.join(',') === '9007', `I1 50 ventes au même titre : le colis retour n’appartient qu’à SA transaction — ${avecRetour.join(',')}`);
  // ── B : l'écran
  const C = sansCommentaires(B.compta), E = sansCommentaires(B.ecran);
  dit(/retoursSuivis\.lignes\.find\(\(x\) => x\.tx === tx\)/.test(C) && /const retour = retourDeTxPap\(c\.tx\);/.test(C), 'B1 le retour de la feuille : celui de SA transaction (égalité exacte)');
  const effet = (C.match(/const \[papExtras, setPapExtras\][\s\S]*?\}, \[papCle, litigesSuivis\]\);/) || [''])[0];
  dit(/package_size->>title/.test(effet) && /package_size->>weight_description/.test(effet) && /id=eq\.harvest_\$\{uid\}_txn_\$\{tx\}/.test(effet) && !/select=data[,&'"`]/.test(effet), 'B2 format du colis : SA transaction, deux scalaires projetés, jamais select=data');
  dit(/transaction->>id=eq\.\$\{tx\}/.test(effet) && /echangesDossier\(rows, tx\)/.test(effet), 'B3 messages : la conversation de CETTE transaction (égalité exacte)');
  dit(!/vinted\.(fr|com)|vmrCmd|vintedApiCall|versExtension/.test(effet) && !/fetch\(|vinted\./.test(sansCommentaires(SRC)), 'B4 rien vers Vinted : lignes déjà rangées seulement, module pur');
  dit(/retour=\{retour\}/.test(C) && /extras=\{papExtras/.test(C), 'B5 la feuille reçoit le retour et les preuves lues');
  const f = (E.match(/export function PasAPasRetour[\s\S]*?\n\}\n/) || [''])[0];
  dit(/assistantLitige\(/.test(f) && /data-assistant-limite=\{L\.etat\}/.test(f) && /tr\('asl\.estimation'\)/.test(f) && /\{dateLimite \|\| '—'\}/.test(f), 'B6 la feuille : date limite à trois états, « estimation » dite, « — » sinon');
  dit(/data-pap-revenue=/.test(f) && /data-pap-contester=/.test(f) && /data-pap-delai=/.test(f), 'B7 les repères d’avant gardés (Paire revenue, contester, délais)');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) dit(/"asl\.titre"/.test(lire(`src/i18n/langues/${l}/assistantLitige.js`)) && /"asl\.e\.stock\.art"/.test(lire(`src/i18n/langues/${l}/assistantLitige.js`)) && /ecran_assistant_litige/.test(lire(`src/i18n/langues/${l}.js`)), `B8 textes ${l}`);
  return ko;
}

(async () => {
  const SRC = lire('src/assistantLitige.js');
  const B = { compta: lire('src/ecrans/Comptabilite.jsx'), ecran: lire('src/RetoursLitiges.jsx') };
  const ko = await verifier(SRC, B);
  if (!PROUVE) { console.log(ko ? `❌ audit-assistant-litige : ${ko} contrôle(s) rouge(s)` : '✅ audit-assistant-litige : vert'); process.exit(ko ? 1 : 0); }
  if (ko) { console.log(`❌ --prouve : le code actuel n'est pas vert (${ko})`); process.exit(1); }
  const MUT = [
    ['estimation dite lue', "return { etat: 'estimee', quoi: 'verifier'", "return { etat: 'lue', quoi: 'verifier'"],
    ['date inventée', "return { etat: 'passu', quoi: 'repondre', texte: '', at: null, source: 'non-ecrite', raison: 'non-ecrite' };", "return { etat: 'lue', quoi: 'repondre', texte: '48 h', at: null, source: 'email', raison: '' };"],
    ['arrivée sans preuve', 'if (sv && sv.arrive) return', "if (sv && (sv.arrive || sv.etape === 'arrive')) return"],
    ['arrivée sans date calculée', "if (arr.at == null) return { etat: 'passu'", "if (arr.at == null && false) return { etat: 'passu'"],
    ['remise sans N°', 'possible: !!p.revenue.possible', 'possible: true'],
    ['pas lu = aucun', "else if (echanges === null) out.push({ cle: 'messages', etat: 'passu' });", "else if (echanges === null) out.push({ cle: 'messages', etat: 'aucun', n: 0 });"],
    ['colis pas su = absent', "else if (colis === null) out.push({ cle: 'colis', etat: 'passu' });", "else if (colis === null) out.push({ cle: 'colis', etat: 'aucun' });"],
    ['deux étapes là', "const etat = fait[k] ? 'fait' : k === la ? 'la'", "const etat = fait[k] ? 'fait' : !fait[k] ? 'la'"],
    ['n° de l’aller pris', "out.push({ cle: 'suiviRetour', etat: sv.suivi ? 'ok' : 'passu'", "out.push({ cle: 'suiviRetour', etat: 'ok'"],
    ['remise auto ferme la fenêtre', '  if (!retour.remis.auto) return true;\n', '  return true;\n'],
    ['date sur remis.at', "  if (retour.remis) return { at: null, source: 'stock' };", "  if (retour.remis) return { at: msDe(retour.remis.at), source: 'stock' };"],
    ['étapes non faites de l’aller', "frise.etapes.filter((e) => e && e.etat === 'fait')", 'frise.etapes.filter((e) => e)'],
  ];
  let rouges = 0;
  for (const [nom, a, b] of MUT) {
    if (!SRC.includes(a)) { console.log('❌ mutation impossible (motif absent) : ' + nom); process.exit(2); }
    const k = await verifier(SRC.replace(a, b), B);
    console.log((k ? '  ✅ rouge : ' : '  ❌ RESTE VERT : ') + nom); if (k) rouges++;
  }
  console.log(rouges === MUT.length ? `✅ --prouve : ${rouges}/${MUT.length} mutations rougissent` : `❌ --prouve : ${MUT.length - rouges} mutation(s) restent vertes`);
  process.exit(rouges === MUT.length ? 0 : 1);
})();
