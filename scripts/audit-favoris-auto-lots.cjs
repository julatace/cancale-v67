#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  L'AGENT DES FAVORIS : LE LOT À LA PLACE DU MESSAGE SEUL, ET LE ROBOT QUI DIT TOUT (15 déc. 2026, ext. 5.651)
//
//  Julien (15 déc.) : « si une personne met plusieurs articles en favori, proposer un lot… dès qu'on a un favori, envoyer un
//  message automatique… à un intervalle irrégulier. Mais il faut que ça prévienne… le petit robot… je vois que tu as des
//  nouveaux favoris, je vais les envoyer… tout clair, parfait, net, précis. »
//
//  On EXÉCUTE le vrai code :
//   S  le SERVEUR (api/_lib/favoris-auto.js, favoris-file.js, src/favorisAuto.js) : éteint par défaut ; « Proposer un lot »
//      allumé par défaut quand l'agent est allumé, éteignable ; le job automatique porte `lotAuto` jusqu'à l'extension
//      (`consommerFile`) ; `aVenir` compte les NOUVEAUX favoris qui attendent (couple et personne déjà contactés exclus, un
//      favori d'avant l'allumage exclu, « pas su » = null jamais 0) ; un lot proposé est « envoyé » au journal (`lot_propose`).
//   L  l'EXTENSION (le vrai background.js dans scripts/_fond-vm.cjs) : `lotAuLieuDuFavori` — un favori AUTOMATIQUE dont la
//      personne (son id Vinted, jamais un pseudo ni un titre) aime ≥ 2 articles reçoit UN message de lot (les deux articles, le
//      prix jamais sous la somme des planchers), jamais le message seul ; pas de plancher sûr ⇒ l'invitation SANS prix ; liste
//      pas lue ⇒ RIEN ne part (« pas su ») ; lot déjà proposé ⇒ rien ; une personne à un seul favori ⇒ le message de toujours ;
//      un favori à la main ⇒ jamais touché ; les deux gestes du lot de l'agent passent le sas des favoris (`favori`) ; la
//      garde du prix passe en mode automatique ; un refus de garde AVANT écriture ⇒ « attente » (rien d'usé).
//   R  le ROBOT (src/robotFavoris.js, la règle recopiée dans le fond) : la série « Tu as 4 nouveaux favoris. Je les envoie un
//      par un, toutes les 3 à 12 min. » → « 2/4 envoyés » → « Fait : 3 messages, dont 1 lot pour @x. » ; chaque arrêt dit sa
//      raison et le geste (heure de reprise dite quand elle est sue) ; « pas su » ne change rien ; l'agent (piloteFavorisTick)
//      tient la série : le tour du serveur l'annonce, un plafond l'arrête, un envoi la fait avancer, le lot couvre ses articles ;
//      textes : la même phrase dans l'extension (vrm-ui.js) et dans l'app (tr), dans les cinq langues.
//  `AUDIT_BG=<chemin>` juge un autre background.js : le code d'AVANT doit être rouge. `--mutation=nom` ; `--prouve` : chaque
//  mutation doit rendre l'audit rouge. Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), vm = require('vm');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
let BG = process.env.AUDIT_BG || path.join(RACINE, 'vinted-sync-extension', 'background.js');
let SRC = RACINE;   // les modules du serveur et de l'app (copiés pour une mutation)
const MUTATIONS = {
  'lot-jamais': [['vinted-sync-extension/background.js', "  if (!(body && body.auto === true && body.lotAuto === true)) return null;", '  return null;']],
  'lot-pas-su-message-seul': [['vinted-sync-extension/background.js', "noterDiag('favori_lot_pas_su'); return { resultat: 'refuse', raison: 'lot_pas_su', ecrits: 0 };", "return null;"]],
  'lot-par-pseudo': [['vinted-sync-extension/background.js', 'const g = L.lots.find((x) => x && x.receiver === qui &&', 'const g = L.lots.find((x) => x && String(x.pseudo) === String(body.pseudo) &&']],
  'lot-deja-renvoye': [['vinted-sync-extension/background.js', "  if (g.deja) { noterDiag('favori_lot_deja'); return { resultat: 'ignore', raison: 'lot_deja', ecrits: 0 }; }\n", '']],
  'lot-sans-sas': [['vinted-sync-extension/background.js', "  const deFav = msg && msg.agent === true ? { favori: true } : {};", '  const deFav = {};']],
  'lot-prix-force': [['vinted-sync-extension/background.js', '  let sansPrix = !(g.offre && g.offre.ok);', '  let sansPrix = false;']],
  'robot-sans-annonce': [['vinted-sync-extension/background.js', "    if (Number.isSafeInteger(t.json.aVenir) && t.json.aVenir >= 0) await rfNoter(uid, { quoi: 'tour', aVenir: t.json.aVenir, premierA: Number.isSafeInteger(t.json.premierA) ? t.json.premierA : 0 });", '']],
  'robot-lot-un-seul': [['vinted-sync-extension/background.js', "couverts: lot ? Math.max(1, Number(lot.n) || 1) : 1", 'couverts: 1']],
  'robot-quota-muet': [['vinted-sync-extension/background.js', "if (av.quoi === 'jour' || av.quoi === 'heure') await rfNoter(", 'if (false) await rfNoter(']],
  'robot-pas-su-zero': [['src/robotFavoris.js', "if (ev.aVenir == null || !Number.isSafeInteger(Number(ev.aVenir)) || Number(ev.aVenir) < 0) return s === null && avant ? null : avant;", "if (ev.aVenir == null) ev = { quoi: 'tour', aVenir: 0 };"]],
  'robot-envoye-sans-preuve': [['vinted-sync-extension/background.js', "const envoye = !!(x && x.ok && res.resultat !== 'ignore');", 'const envoye = !!x;']],
  'serveur-lot-ignore': [['api/_lib/favoris-auto.js', "...(g.auto.reglages?.lot!==false?{lotAuto:true}:{})", '']],
  'serveur-avenir-recontacte': [['api/_lib/favoris-auto.js', "if(coupleDejaTraite(d,c.itemId,c.recipientId)||ecarteAuto(d,c.itemId,c.recipientId,maintenant)||contacteRecemment(d,c.recipientId,maintenant))continue;", 'if(coupleDejaTraite(d,c.itemId,c.recipientId))continue;']],
  'serveur-lot-pas-transmis': [['api/_lib/favoris-file.js', "...(j.auto&&j.lotAuto?{lotAuto:true}:{})", '']],
  // (revue du 15 déc.) l'heure du premier message : le serveur la date, le fond la garde, le robot la dit.
  'serveur-premier-absent': [['api/_lib/favoris-auto.js', "...(aVenir&&premierA!=null?{premierA}:{})", '']],
  'robot-premier-perdu': [['vinted-sync-extension/background.js', "premierA: Number.isSafeInteger(t.json.premierA) ? t.json.premierA : 0 });", "premierA: 0 });"]],
  'robot-premier-invente': [['src/robotFavoris.js', "const d = s.premier ? { d: s.premier } : null;", "const d = { d: s.premier || s.debut + 10 * 60000 };"]],
  'app-ecrits-sans-agent': [['src/favorisPilote/pilote.js', "jobsTous.filter((j) => j && j.auto === true && j.etat === 'envoye' && j.notificationId)", "[].filter((j) => j)"]],
  'auto-allume-defaut': [['src/favorisAuto.js', 'actif: false,', 'actif: true,']],
  // (15 déc., Julien : « Pk 25 mins fait direct », « Fait 1 a 2 mins ») le premier tout de suite, puis 1 à 2 min, jamais deux fois le même.
  'premier-10-60-min': [['src/favorisAuto.js', "  return tirageSecondes(AUTO_PREMIER_MS, 'attente:' + notificationId);", "  const a = Number(reglages?.attenteMin), b = Number(reglages?.attenteMax);\n  return Math.round((a + hasardAuto('attente:' + notificationId) * (b - a)) * 60000);"]],
  'ecart-3-12-min': [['src/favorisAuto.js', 'export const AUTO_ECART_MS = [60000, 120000];', 'export const AUTO_ECART_MS = [3 * 60000, 12 * 60000];']],
  'ecart-repete': [['src/favorisAuto.js', 'if (bornes[0] + k * 1000 === Number(precedent))', 'if (false)']],
  'ecart-precedent-ignore': [['api/_lib/favoris-file.js', 'ecartAutoMs(jeton,g.dernierEcartAuto)', 'ecartAutoMs(jeton)']],
  'ecart-precedent-oublie': [['api/_lib/favoris-file.js', 'else g.dernierEcartAuto=delai;', '']],
  'robot-jamais-maintenant': [['src/robotFavoris.js', 's.premier - t <= RF_MAINTENANT_MS', 'false']],
  'serveur-deux-messages-meme-lecture': [['api/_lib/favoris-auto.js', "let ajoute=false,etat=e.etat,nouvelle=false;", "let ajoute=false,etat=e.etat==='occupe'?'libre':e.etat,nouvelle=false;if(e.etat==='occupe')e.etat='libre';"]],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const rouge = r.status === 1 && /❌ [SLR]\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}${rouge ? '' : '  ' + (r.stdout || '').split('\n').filter((l) => /introuvable|❌|Error/.test(l)).slice(0, 2).join(' | ')}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
let dossierMut = null;
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  // Une copie des fichiers touchés (les modules gardent leurs imports relatifs : on copie src/ et api/_lib/ entiers).
  dossierMut = fs.mkdtempSync(path.join(os.tmpdir(), `favlots-${argMut}-`));
  for (const d of ['src', path.join('api', '_lib')]) fs.cpSync(path.join(RACINE, d), path.join(dossierMut, d), { recursive: true });
  fs.writeFileSync(path.join(dossierMut, 'package.json'), fs.readFileSync(path.join(RACINE, 'package.json')));
  fs.mkdirSync(path.join(dossierMut, 'vinted-sync-extension'), { recursive: true });
  fs.copyFileSync(BG, path.join(dossierMut, 'vinted-sync-extension', 'background.js'));
  for (const [f, a, b] of M) {
    const p = path.join(dossierMut, f), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(a)) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
    fs.writeFileSync(p, s.split(a).join(b));
  }
  // La règle du robot mutée doit aussi l'être dans le fond (le bloc recopié) : on refait la recopie dans la copie.
  if (M.some(([f]) => f.startsWith('src/'))) {
    const bgp = path.join(dossierMut, 'vinted-sync-extension', 'background.js');
    let s = fs.readFileSync(bgp, 'utf8');
    for (const [f, a, b] of M) if (f.startsWith('src/') && s.includes(a)) s = s.split(a).join(b);
    fs.writeFileSync(bgp, s);
  }
  BG = path.join(dossierMut, 'vinted-sync-extension', 'background.js');
  SRC = dossierMut;
  process.on('exit', () => { try { fs.rmSync(dossierMut, { recursive: true, force: true }); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } };
const UID = '111', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', login: 'shop_banc' }, OWNER = '0b1c2d3e-0000-4000-8000-00000000abcd';
const H = 3600000, MIN = 60000, T0 = Date.UTC(2026, 11, 15, 9, 0, 0);

// ── S · le serveur ─────────────────────────────────────────────────────────
async function serveur() {
  console.log('S · le serveur (règles du mode automatique)');
  const imp = (p) => import(path.join(SRC, p));
  const FA = await imp('src/favorisAuto.js'), A = await imp('api/_lib/favoris-auto.js'), F = await imp('api/_lib/favoris-file.js');
  dit(FA.AUTO_DEFAUT.actif === false, 'S1 éteint par défaut (AUTO_DEFAUT.actif = false)', FA.AUTO_DEFAUT);
  const v0 = FA.validerAutoFavoris({ ...FA.AUTO_DEFAUT, actif: true });
  dit(v0.lot === true, 'S2 « Proposer un lot » allumé quand il allume l’agent sans y toucher', v0);
  const v1 = FA.validerAutoFavoris({ ...FA.AUTO_DEFAUT, actif: true, lot: false });
  dit(v1.lot === false, 'S3 « Proposer un lot » s’éteint (son choix)', v1);
  const REG = { ...FA.AUTO_DEFAUT, actif: true, heureDebut: 0, heureFin: 24, attenteMin: 10, attenteMax: 60 };
  const allume = (lot) => A.reglerAuto(null, { owner: OWNER, reglages: { ...REG, ...(lot === false ? { lot: false } : {}) }, confirme: true, maintenant: T0 }).data;
  let refus = ''; try { A.reglerAuto(null, { owner: OWNER, reglages: REG, confirme: false, maintenant: T0 }); } catch (e) { refus = String(e && e.message); }
  dit(/Confirme/.test(refus), 'S4 allumer sans SA confirmation est refusé', refus);
  // Deux favoris de la MÊME personne (201) sur 101 et 102, un d'une autre (202) sur 103, un d'avant l'allumage (203).
  const t = T0 + 2 * H;
  const cibles = [{ id: 'n1', date: new Date(t - 30 * MIN).toISOString(), itemId: '101', recipientId: '201' }, { id: 'n2', date: new Date(t - 20 * MIN).toISOString(), itemId: '102', recipientId: '201' },
    { id: 'n3', date: new Date(t - 10 * MIN).toISOString(), itemId: '103', recipientId: '202' }, { id: 'n0', date: new Date(T0 - H).toISOString(), itemId: '104', recipientId: '203' }];
  const choisi = { l: { id: 'n1', nom: 'pseudo_banc', date: new Date(t - 30 * MIN).toISOString() },   // (29 déc.) un favori DATÉ : sans date, jamais de message automatique (src/favorisAge.js)
  cible: { notificationId: 'n1', itemId: '101', recipientId: '201', initiator: 'native-banc' } };
  const r1 = A.ajouterAuto(allume(), { owner: OWNER, maintenant: t, choisi, message: 'Bonjour {username} !', offre: null, cibles });
  const job = r1.data && r1.data.groupes[OWNER].jobs.find((x) => x.id === '101:201');
  dit(r1.valeur.ajoute === true && job && job.lotAuto === true, 'S5 le job automatique porte « lotAuto » (réglage par défaut)', job);
  dit(r1.valeur.aVenir === 4, 'S6 aVenir = 4 (deux favoris de 201, un de 202, et celui d’avant l’allumage (29 déc., Julien, 28 déc. : « pas plus de 3 semaines, sauf si la personne veut bien dans les paramètres » — plus d’« après l’allumage »))', r1.valeur.aVenir);
  const r1b = A.ajouterAuto(allume(false), { owner: OWNER, maintenant: t, choisi, message: 'Bonjour {username} !', offre: null, cibles });
  const jobB = r1b.data.groupes[OWNER].jobs.find((x) => x.id === '101:201');
  dit(jobB && !jobB.lotAuto, 'S7 « Proposer un lot » éteint ⇒ le job ne porte pas « lotAuto »', jobB);
  const r1c = A.ajouterAuto(allume(), { owner: OWNER, maintenant: t, choisi, message: 'x', offre: null });
  dit(!('aVenir' in r1c.valeur), 'S8 aucune cible lue ⇒ aVenir absent (pas su), jamais 0', r1c.valeur);
  // Le job réservé puis consommé : l'autorisation transmet `lotAuto` à l'extension.
  let d = r1.data;
  const rs = F.reserverFile(d, { owner: OWNER, maintenant: t + 1000, jeton: 'jeton-banc-1' });
  d = rs.data || d;
  let trav = null, err = '';
  try { const c = F.consommerFile(d, { owner: OWNER, jeton: 'jeton-banc-1', maintenant: t + 2000 }); trav = c.valeur && (c.valeur.travail || c.valeur); d = c.data || d; } catch (e) { err = String(e && e.message); }
  dit(trav && trav.lotAuto === true && trav.auto === true, 'S9 l’autorisation consommée transmet « lotAuto » à l’extension', trav || err);
  // Le lot proposé : « envoyé » (raison lot_propose) ; le 2ᵉ favori de 201 n'est plus « à venir », celui de 202 l'est.
  let fin = null; try { fin = F.terminerFile(d, { owner: OWNER, jeton: 'jeton-banc-1', resultat: 'envoye', raison: 'lot_propose', ecrits: 2, maintenant: t + 60000 }); } catch (e) { fin = { erreur: String(e && e.message) }; }
  const d2 = (fin && fin.data) || d;
  const jfin = d2.groupes[OWNER].jobs.find((x) => x.id === '101:201');
  dit(jfin && jfin.etat === 'envoye', 'S10 un lot proposé est « envoyé » (une seule fois pour cette personne)', jfin || fin);
  const reste = A.compterAVenir(d2, OWNER, cibles, [], t + 2 * MIN);
  dit(reste === 2, 'S11 après le lot : le 2ᵉ favori de la même personne n’est plus à venir (aVenir = 2 : 202 et 203, (29 déc., Julien, 28 déc. : « pas plus de 3 semaines, sauf si la personne veut bien dans les paramètres » — plus d’« après l’allumage »))', reste);
  // (revue du 15 déc.) QUAND part le premier : un message posé ⇒ maintenant ; sinon la fin de l'attente du prochain favori ; rien de daté ⇒ absent.
  dit(r1.valeur.premierA === t, 'S12 un message posé ⇒ le premier part maintenant (premierA = maintenant)', r1.valeur.premierA);
  const r2 = A.ajouterAuto(allume(), { owner: OWNER, maintenant: t, choisi: null, prochainFavori: t + 25 * MIN, message: 'x', offre: null, cibles });
  dit(r2.valeur.premierA === t + 25 * MIN, 'S13 le favori attend encore ⇒ premierA = la fin de SON attente (t + 25 min)', r2.valeur);
  const r3 = A.ajouterAuto(allume(), { owner: OWNER, maintenant: t, choisi: null, message: 'x', offre: null, cibles });
  dit(!('premierA' in r3.valeur), 'S14 rien de daté ⇒ premierA absent (« — » chez le robot), jamais une heure inventée', r3.valeur);
  // (15 déc., Julien : « Pk 25 mins fait direct ») LE PREMIER PART TOUT DE SUITE : 20 à 60 s après le favori, à la seconde, au hasard.
  { const att = Array.from({ length: 300 }, (_, k) => FA.attenteFavoriMs('nf' + k, REG));
    dit(att.every((x) => Number.isInteger(x) && x >= 20000 && x <= 60000 && x % 1000 === 0) && new Set(att).size >= 35, 'S15 attente avant le premier message : 20 à 60 s au hasard (300 favoris tirés), plus jamais 10 à 60 min', [Math.min(...att), Math.max(...att), new Set(att).size]);
    const dA = allume(), res = (id) => ({ notificationId: id, itemId: 'i' + id, recipientId: 'r' + id, initiator: 'native-banc' });
    const vuA = A.trierFavorisAuto({ lignes: [{ id: 'p1', date: new Date(t - 90000).toISOString() }], d: dA, owner: OWNER, maintenant: t, resoudre: res });
    const vuB = A.trierFavorisAuto({ lignes: [{ id: 'p2', date: new Date(t - 5000).toISOString() }], d: dA, owner: OWNER, maintenant: t, resoudre: res });
    dit(vuA.prets.length === 1 && vuB.prets.length === 0 && vuB.prochainFavori - t >= 15000 && vuB.prochainFavori - t <= 55000, 'S16 un favori vu il y a 90 s part MAINTENANT ; vu il y a 5 s, il part dans moins d’une minute', { a: vuA.prets.length, dans: vuB.prochainFavori - t }); }
  // (15 déc., Julien : « Fait 1 a 2 mins ») ENTRE DEUX MESSAGES : 1 à 2 min au hasard, à la seconde, jamais deux fois de suite le même.
  { const ec = Array.from({ length: 300 }, (_, k) => FA.ecartAutoMs('jeton-' + k));
    const jamais = Array.from({ length: 200 }, (_, k) => { const p = FA.ecartAutoMs('j' + k); return FA.ecartAutoMs('j' + k, p) !== p; }).every(Boolean);
    dit(ec.every((x) => Number.isInteger(x) && x >= 60000 && x <= 120000 && x % 1000 === 0) && new Set(ec).size >= 45 && jamais, 'S17 écart entre deux messages : 1 à 2 min au hasard (300 tirés), jamais deux fois de suite le même (200 collisions forcées)', [Math.min(...ec), Math.max(...ec), new Set(ec).size, jamais]);
    const gR = rs.data && rs.data.groupes[OWNER], dl = gR && gR.prochain - (t + 1000);
    dit(gR && dl >= 60000 && dl <= 120000 && gR.dernierEcartAuto === dl, 'S18 la file réserve le message auto avec 1 à 2 min avant le suivant, et garde cet écart pour ne pas le retirer', { dl, garde: gR && gR.dernierEcartAuto });
    // L'écart d'avant tombe EXACTEMENT sur le tirage de ce jeton : la file en tire un autre (jamais deux fois de suite le même).
    const dC = JSON.parse(JSON.stringify(r1.data)); dC.groupes[OWNER].dernierEcartAuto = FA.ecartAutoMs('jeton-banc-1');
    const rsC = F.reserverFile(dC, { owner: OWNER, maintenant: t + 1000, jeton: 'jeton-banc-1' });
    const dlC = rsC.data && rsC.data.groupes[OWNER].prochain - (t + 1000);
    dit(dlC >= 60000 && dlC <= 120000 && dlC !== FA.ecartAutoMs('jeton-banc-1'), 'S19 la file passe l’écart d’avant au tirage : le même écart n’est jamais repris deux fois de suite', { dlC, avant: FA.ecartAutoMs('jeton-banc-1') }); }
  // Deux favoris de la MÊME personne vus dans la MÊME lecture, tous deux prêts tout de suite : UN seul message posé (le lot de
  //    l'extension couvre les deux, L1) ; tant qu'il est en vol, rien d'autre ne part ; après lui, le 2ᵉ n'est plus à venir (S11).
  { const dL = allume(), res = (id) => ({ n1: { notificationId: 'n1', itemId: '101', recipientId: '201', initiator: 'x' }, n2: { notificationId: 'n2', itemId: '102', recipientId: '201', initiator: 'x' } })[id];
    const lignes = [{ id: 'n1', date: new Date(t - 70000).toISOString() }, { id: 'n2', date: new Date(t - 65000).toISOString() }];
    const tri = A.trierFavorisAuto({ lignes, d: dL, owner: OWNER, maintenant: t, resoudre: res });
    const a1 = A.ajouterAuto(dL, { owner: OWNER, maintenant: t, choisi: tri.prets[0], message: 'x', offre: null, cibles });
    const a2 = A.ajouterAuto(a1.data, { owner: OWNER, maintenant: t + 1000, choisi: tri.prets[1], message: 'x', offre: null, cibles });
    const jobs = ((a2.data || a1.data).groupes[OWNER].jobs || []).filter((j) => j.auto);
    dit(tri.prets.length === 2 && a1.valeur.ajoute === true && jobs.length === 1 && jobs[0].lotAuto === true && a2.valeur.ajoute !== true, 'S20 deux favoris d’une même personne dans la même lecture ⇒ UN message (le lot), jamais deux', { prets: tri.prets.length, jobs: jobs.map((j) => j.id), second: a2.valeur.etat }); }
}

// ── L · le lot dans l'extension ───────────────────────────────────────────
function monterLot(o = {}) {
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], store: o.store || {} });
  f.appels = [];
  const lots = o.lots !== undefined ? o.lots : [{ receiver: '201', pseudo: 'camille_banc', items: [{ itemId: '101', prix: 40, mini: 30 }, { itemId: '102', prix: 60, mini: 45 }], liens: [['101', '/items/101'], ['102', '/items/102']], deja: null }];
  f.ctx.lotsFavorisDe = async () => {
    f.appels.push('lotsFavorisDe');
    if (o.lotsKo) return { ok: false, code: 'lecture', raison: 'banc' };
    const taux = 10;
    return { ok: true, lots: lots.map((g) => Object.assign({}, g, { offre: vm.runInContext('lrOffreLot', f.ctx)(g.items, taux) })) };
  };
  f.ctx.gardeStricte = async (...a) => { f.appels.push('gardeStricte'); return o.garde || null; };
  f.ctx.gardePrixEcriture = async (x) => { f.appels.push('gardePrix:' + x.mode + ':' + x.prixC + ':' + (x.plancher && x.plancher.c)); return o.gardePrix || { ok: true }; };
  f.ctx.bleamCompte = async () => null;
  f.ctx.noterLotEnvoye = async () => { f.appels.push('noterLotEnvoye'); return Date.now(); };
  f.gestes = [];
  f.ctx.interfaceVinted = async (acc, geste, d) => { f.gestes.push({ geste, d }); return geste === 'favoriOuvrir' ? { ok: true, conv: '987654' } : { ok: true, status: 200 }; };
  f.ctx.logActivity = () => {}; f.ctx.noterBilanAuto = async () => {};
  return f;
}
const corps = (x = {}) => Object.assign({ auto: true, lotAuto: true, itemId: '101', recipientId: '201', notificationId: 'n1' }, x);
async function lot() {
  console.log('L · le lot dans l’extension (le vrai background.js)');
  const typeLot = vm.runInContext('typeof lotAuLieuDuFavori', monterLot().ctx);
  if (typeLot !== 'function') { dit(false, 'L0 `lotAuLieuDuFavori` existe dans le fond', typeLot); return; }
  { const f = monterLot(); const r = await f.ctx.lotAuLieuDuFavori(UID, ACC, corps());
    const msg = f.gestes.find((x) => x.geste === 'message');
    dit(r && r.resultat === 'envoye' && r.raison === 'lot_propose' && r.ecrits >= 2 && r.lot && r.lot.n === 2 && r.lot.pseudo === 'camille_banc', 'L1 deux favoris de la même personne ⇒ UN message de lot (envoyé, 2 articles, son pseudo)', r);
    dit(f.gestes.filter((x) => x.geste === 'message').length === 1 && msg && /90,00|90 €|90€/.test(String(msg.d.texte)) && /100/.test(String(msg.d.texte)), 'L2 le message dit le prix du lot (90 €) et la somme (100 €)', msg && msg.d.texte);
    dit(f.appels.some((x) => /^gardePrix:auto:9000:7500$/.test(x)), 'L3 le prix du lot (90 €) passe la garde en mode AUTOMATIQUE, plancher = somme des prix mini (75 €)', f.appels);
    dit(f.gestes.length === 2 && f.gestes.every((x) => x.d && x.d.favori === true), 'L4 les deux gestes du lot de l’agent sont des gestes de favori (le sas les laisse passer)', f.gestes.map((x) => x.geste + ':' + (x.d && x.d.favori))); }
  { const f = monterLot({ lots: [{ receiver: '201', pseudo: 'camille_banc', items: [{ itemId: '101', prix: 40, mini: 39 }, { itemId: '102', prix: 60, mini: 59 }], liens: [], deja: null }] });
    const offre = vm.runInContext('lrOffreLot', f.ctx)([{ itemId: '101', prix: 40, mini: 39 }, { itemId: '102', prix: 60, mini: 59 }], 10);
    dit(offre.ok === true && offre.prix === 9800 && offre.remontee === true, 'L5 un prix sous la somme des planchers est REMONTÉ à cette somme (98 €), jamais en dessous', offre); }
  { const f = monterLot({ lots: [{ receiver: '201', pseudo: 'camille_banc', items: [{ itemId: '101', prix: 40 }, { itemId: '102', prix: 60 }], liens: [], deja: null }] });
    const r = await f.ctx.lotAuLieuDuFavori(UID, ACC, corps());
    const msg = f.gestes.find((x) => x.geste === 'message');
    dit(r && r.resultat === 'envoye' && r.lot && r.lot.sansPrix === true, 'L6 ni prix mini ni prix d’achat ⇒ le lot part en INVITATION sans prix', r);
    dit(msg && !/€|\d+,\d\d/.test(String(msg.d.texte)) && /2 de mes articles/.test(String(msg.d.texte)), 'L7 l’invitation ne contient aucun prix', msg && msg.d.texte);
    dit(!f.appels.some((x) => /^gardePrix/.test(x)), 'L8 aucune garde de prix pour une invitation sans prix', f.appels); }
  { const f = monterLot({ lotsKo: true }); const r = await f.ctx.lotAuLieuDuFavori(UID, ACC, corps());
    dit(r && r.resultat === 'refuse' && r.raison === 'lot_pas_su' && r.ecrits === 0 && !f.gestes.length, 'L9 la liste des lots pas lue ⇒ RIEN ne part (pas su ≠ pas de lot)', r); }
  { const f = monterLot({ lots: [{ receiver: '201', pseudo: 'camille_banc', items: [{ itemId: '101', prix: 40, mini: 30 }, { itemId: '102', prix: 60, mini: 45 }], liens: [], deja: Date.now() - H }] });
    const r = await f.ctx.lotAuLieuDuFavori(UID, ACC, corps());
    dit(r && r.resultat === 'ignore' && r.raison === 'lot_deja' && !f.gestes.length, 'L10 un lot déjà proposé à cette personne ⇒ rien ne repart', r); }
  { const f = monterLot(); const r = await f.ctx.lotAuLieuDuFavori(UID, ACC, corps({ recipientId: '209', itemId: '105' }));
    dit(r === null && !f.gestes.length, 'L11 une personne à UN seul favori ⇒ pas de lot (le message de cet article part comme avant)', r); }
  { const f = monterLot({ lots: [{ receiver: '209', pseudo: 'camille_banc', items: [{ itemId: '101', prix: 40, mini: 30 }, { itemId: '102', prix: 60, mini: 45 }], liens: [], deja: null }] });
    const r = await f.ctx.lotAuLieuDuFavori(UID, ACC, corps({ pseudo: 'camille_banc' }));
    dit(r === null && !f.gestes.length, 'L12 le lot d’une AUTRE personne au même pseudo n’est jamais pris (identité = id Vinted)', r); }
  { const f = monterLot(); const r1 = await f.ctx.lotAuLieuDuFavori(UID, ACC, corps({ auto: false })); const r2 = await f.ctx.lotAuLieuDuFavori(UID, ACC, corps({ lotAuto: false }));
    dit(r1 === null && r2 === null && !f.appels.includes('lotsFavorisDe'), 'L13 un favori à la main, ou « Proposer un lot » éteint ⇒ rien ne change', [r1, r2, f.appels]); }
  { const f = monterLot({ garde: { ok: false, code: 'quota', error: 'plafond de l’heure' } }); const r = await f.ctx.lotAuLieuDuFavori(UID, ACC, corps());
    dit(r && r.resultat === 'refuse' && r.ecrits === 0 && !f.gestes.length, 'L14 un plafond atteint AVANT toute écriture ⇒ rien ne part, rien n’est usé (le favori attend)', r); }
  // Le groupement lui-même : par identité de la personne, jamais par pseudo.
  { const f = monterLot();
    const g = vm.runInContext('lrGroupesLot', f.ctx)([{ receiver: '201', pseudo: 'a', itemId: '101', enVente: true }, { receiver: '202', pseudo: 'a', itemId: '102', enVente: true }, { receiver: '203', pseudo: 'b', itemId: '103', enVente: true }, { receiver: '203', pseudo: 'c', itemId: '104', enVente: true }]);
    dit(g.length === 1 && g[0].receiver === '203' && g[0].items.length === 2, 'L15 les lots se forment par id Vinted de la personne (deux pseudos identiques ≠ une personne)', g); }
}

// ── R · le robot ──────────────────────────────────────────────────────────
async function robot() {
  console.log('R · le robot (la série et ses phrases)');
  const R = await import(path.join(SRC, 'src', 'robotFavoris.js'));
  const fr = (await import(path.join(SRC, 'src', 'i18n', 'langues', 'fr', 'robotFavoris15dec.js'))).default;
  const dire = (p) => { let s = fr['robotfav.' + p.cle]; if (!s) return '?' + p.cle; for (const [k, v] of Object.entries(p.v || {})) s = s.split('{' + k + '}').join(k === 'h' ? new Date(v).toISOString().slice(11, 16) : k === 'd' ? String(R.rfDans(v, T0)) : String(v)); return s; };
  const phr = (s) => (R.rfPhrases(s, T0) || []).map((p) => String(dire(p)).replace(/\u00a0/g, ' '));
  let s = R.rfSuivante(null, { quoi: 'tour', aVenir: 4, premierA: T0 + 25 * MIN }, T0);
  dit(phr(s)[0] === 'Tu as 4 nouveaux favoris. Le premier part dans 25 min, puis un toutes les 1 à 2 min.', 'R1 un premier retardé (ex. écart en cours) : « Tu as 4 nouveaux favoris. Le premier part dans 25 min, puis un toutes les 1 à 2 min. »', phr(s));
  // (15 déc., Julien : « Pk 25 mins fait direct ») le premier prévu d'ici un écart ⇒ « maintenant ».
  { const sm = R.rfSuivante(null, { quoi: 'tour', aVenir: 4, premierA: T0 + 40000 }, T0);
    dit(phr(sm)[0] === 'Tu as 4 nouveaux favoris. J’envoie le premier maintenant, puis un toutes les 1 à 2 min.', 'R1f le premier part tout de suite : « Tu as 4 nouveaux favoris. J’envoie le premier maintenant, puis un toutes les 1 à 2 min. »', phr(sm));
    const sm1 = R.rfSuivante(null, { quoi: 'tour', aVenir: 1, premierA: T0 }, T0);
    dit(phr(sm1)[0] === 'Tu as 1 nouveau favori. Je l’envoie maintenant.', 'R1g un seul favori, tout de suite : « Je l’envoie maintenant. »', phr(sm1));
    dit((R.rfPhrases(sm) || [])[0].cle === 'annonce', 'R1h sans horloge, le robot ne dit jamais « maintenant » (il dit l’heure)', R.rfPhrases(sm)); }
  const s0 = R.rfSuivante(null, { quoi: 'tour', aVenir: 4 }, T0);
  dit(phr(s0)[0] === 'Tu as 4 nouveaux favoris. Heure du premier envoi : —. Puis un toutes les 1 à 2 min.', 'R1b l’heure pas sue ⇒ « — », jamais une heure inventée', phr(s0));
  const s1 = R.rfSuivante(null, { quoi: 'tour', aVenir: 1, premierA: T0 + 25 * MIN }, T0);
  dit(phr(s1)[0] === 'Tu as 1 nouveau favori. Il part dans 25 min.', 'R1c un seul favori : « Il part dans 25 min. »', phr(s1));
  // (revue) L'app compte les messages de l'agent comme le robot : un favori écrit par l'agent est « Envoyé » (case « Écrits »).
  { const P = await import(path.join(SRC, 'src', 'favorisPilote', 'pilote.js'));
    const v = P.vuePilote({ apercu: { tous: [{ id: 'a1', itemId: '101', titre: 'x', envoi: 'envoye', cochable: false }, { id: 'a2', itemId: '102', titre: 'y', envoi: 'a_envoyer', cochable: true }] },
      vue: { lot: 'L9', jobs: [{ notificationId: 'a1', itemId: '101', etat: 'envoye', auto: true, lot: 'auto', envoyeLe: T0 }] }, presences: [], uid: '1', maintenant: T0 + MIN });
    const l = (v.lignes || []).find((x) => x.id === 'a1');
    dit(l && l.etat === 'envoye' && l.heure === T0 && (v.lignes || []).filter((x) => x.etat === 'envoye').length === 1, 'R1e un favori écrit par l’agent est « Envoyé » dans l’app (« Écrits » compte ce que dit le robot)', v.lignes); }
  { const s2 = R.rfSuivante(s, { quoi: 'tour', aVenir: 4, premierA: T0 + 40 * MIN }, T0 + MIN);   // 29 déc. : l'heure suit chaque tour (avant : « maintenant » pour toujours), sans être redite
    dit(s2 && s2.n === s.n && s2.premier === T0 + 40 * MIN, 'R1d l’heure du premier suit le tour, et le robot ne la redit pas (n inchangé)', s2); }
  dit(R.rfSuivante(s, { quoi: 'tour', aVenir: null }, T0 + MIN) === s, 'R2 un tour « pas su » ne change rien (même série, rien de réécrit)');
  s = R.rfSuivante(s, { quoi: 'envoye', couverts: 1 }, T0 + 5 * MIN);
  s = R.rfSuivante(s, { quoi: 'envoye', couverts: 1 }, T0 + 12 * MIN);
  dit(phr(s)[0] === '2/4 envoyés', 'R3 la suite : « 2/4 envoyés »', phr(s));
  const arr = R.rfSuivante(s, { quoi: 'arret', code: 'quota', jusqua: T0 + 50 * MIN }, T0 + 13 * MIN);
  dit(phr(arr)[0] === 'Limite de l’heure atteinte. La suite part à 09:50, rien à faire.' && phr(arr)[1] === '2/4 envoyés', 'R4 un arrêt dit sa raison, l’heure de reprise, et où il en est', phr(arr));
  const cap = R.rfSuivante(s, { quoi: 'arret', code: 'captcha' }, T0 + 13 * MIN);
  dit(/vérification/.test(phr(cap)[0]) && /Ouvre vinted\.fr.*réponds à la vérification/.test(phr(cap)[0]), 'R5 la vérification de Vinted : la raison ET le geste (23 déc., ext-pratique : ouvrir vinted.fr, une annonce, répondre)', phr(cap));
  s = R.rfSuivante(arr, { quoi: 'envoye', couverts: 2, lot: { pseudo: 'camille_banc' } }, T0 + 55 * MIN);
  dit(phr(s)[0] === '4/4 envoyés', 'R6 un lot couvre ses deux articles (4/4)', phr(s));
  s = R.rfSuivante(s, { quoi: 'tour', aVenir: 0 }, T0 + 60 * MIN);
  dit(phr(s)[0] === 'Fait : 3 messages, dont 1 lot pour @camille_banc.', 'R7 la fin : « Fait : 3 messages, dont 1 lot pour @camille_banc. »', phr(s));
  dit(R.rfSuivante(s, { quoi: 'tour', aVenir: 0 }, T0 + 2 * H) === null, 'R8 une série finie s’efface d’elle-même au bout de 30 min');
  let s2 = R.rfSuivante(null, { quoi: 'tour', aVenir: 3 }, T0); s2 = R.rfSuivante(s2, { quoi: 'envoye', couverts: 1 }, T0 + MIN); s2 = R.rfSuivante(s2, { quoi: 'tour', aVenir: 0 }, T0 + 2 * MIN);
  // 29 déc. (revue des contresens #5) : la fin ne prête plus une cause unique (« déjà contactés ou plus en vente ») à tous : la raison est sur chaque ligne.
  dit(phr(s2).join(' | ') === 'Fait : 1 message envoyé. | 2 non envoyés : la raison est sur chaque ligne, dans Favoris.', 'R9 la fin dit aussi combien n’ont pas été envoyés, sans inventer la cause', phr(s2));
  // Les clés : chaque phrase possible existe dans les 5 langues de l'app ET de l'extension, avec le même texte français.
  const cles = new Set(['annonce_1', 'annonce', 'cours', 'fini', 'fini_1', 'fini_lot', 'fini_lot_seul', 'fini_lots', 'fini_rien', 'sautes']);
  // 28 déc. (robot-limites) : une limite dont le nombre est su a sa phrase `_n` (actions, prudence, compte récent, cadence ralentie :
  //   toujours un nombre, sinon `quota`) ; une courte attente de VRM dit laquelle (`arret_attente_<w>`).
  for (const c of R.RF_CODES_ARRET) {
    if (['reduite', 'actions', 'prudence', 'rodage'].includes(c)) cles.add('arret_' + c + '_n');
    else if (c === 'attente') { for (const w of ['ouverture', 'autre', 'serie', 'pause']) cles.add('arret_attente_' + w); cles.add('arret_attente_pause_0'); }
    else { cles.add('arret_' + c); if (['vinted', 'quota', 'jour'].includes(c)) cles.add('arret_' + c + '_0'); if (['quota', 'jour'].includes(c)) cles.add('arret_' + c + '_n'); }
  }
  const ui = fs.readFileSync(path.join(path.dirname(BG), 'vrm-ui.js'), 'utf8');
  const manque = [];
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const d = (await import(path.join(SRC, 'src', 'i18n', 'langues', l, 'robotFavoris15dec.js'))).default;
    for (const c of cles) if (!d['robotfav.' + c]) manque.push(l + ':app:' + c);
  }
  // 28 déc. : l'extension lit le bloc <robot-favoris-textes> refabriqué des fichiers de l'app (scripts/recopier-robot-favoris-textes.cjs).
  let rfMots = {}; { const m = /const RF_MOTS = (\{.*\});/.exec(ui); if (m) try { rfMots = JSON.parse(m[1]); } catch (_) { rfMots = {}; } }
  for (const c of cles) {
    const o = rfMots[c];
    if (!o || !['fr', 'en', 'es', 'it', 'de'].every((l) => typeof o[l] === 'string' && o[l])) manque.push('ext:' + c); else if (o.fr !== fr['robotfav.' + c]) manque.push('ext≠app:' + c);
  }
  dit(!manque.length, `R10 les ${cles.size} phrases existent dans les 5 langues (app) et dans l’extension, même texte en français`, manque);
}

// ── R (suite) · l'agent tient la série (le vrai piloteFavorisTick) ────────────
function monterAgent(o = {}) {
  const store = { vrmPiloteFavoris: { relu: { [UID]: { actif: true, pause: false, lot: true, at: Date.now() } } } };
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], store });
  f.ctx.lireEtatFavorisCarte = async () => null;
  f.ctx.compteOngletPourAuto = async () => UID;
  f.ctx.precieuxBloque = async () => false;
  f.ctx.attenteAvantFavori = async () => o.attente || null;
  f.ctx.migrerPlageFavoris = async () => {};
  f.ctx.clocheAgentSiDue = async () => ({ etat: 'pas_due' });
  f.ctx.rejouerTerminers = async () => true;
  f.ctx.terminerFavoriServeur = async () => ({ ok: true });
  f.ctx.planifierPilote = () => {};
  f.ctx.signalerPresenceFavoris = () => {};
  f.ctx.faitsFavoris = async () => ({});
  f.ctx.noterJournal = async () => {};
  f.ctx.avecBailFavori = async (uid, jeton, fn) => fn();
  f.ctx.executerPourAppCoeur = async () => o.execution || { ok: true, data: { json: { resultat: 'envoye' } } };
  f.ctx.apiFavorisCarte = async (uid, action) => {
    if (action === 'auto') return { ok: true, json: Object.assign({ ok: true, etat: 'pret', ajoute: true }, o.tour || {}) };
    if (action === 'suivant') return { ok: true, json: { travail: { jeton: 'jeton-banc', notificationId: 'n1', itemId: '101', recipientId: '201', auto: true } } };
    return { ok: true, json: { vue: { auto: { reglages: { actif: true } } } } };
  };
  return f;
}
const serieDe = async (f) => { const m = (await f.ctx.chrome.storage.local.get('vrmRobotFavoris')).vrmRobotFavoris || {}; return m[UID] || null; };
async function agent() {
  console.log('R · l’agent tient la série (le vrai piloteFavorisTick)');
  if (vm.runInContext('typeof rfNoter', monterAgent().ctx) !== 'function') { dit(false, 'R11 `rfNoter` existe dans le fond'); return; }
  { const f = monterAgent({ tour: { aVenir: 4 } }); const r = await f.ctx.piloteFavorisTick(Date.now()); const s = await serieDe(f);
    dit(s && s.total === 4 && s.faits === 1 && s.messages === 1 && s.etat === 'cours', 'R11 le tour annonce 4 nouveaux favoris, puis le 1er envoi RELU fait « 1/4 »', [r, s]); }
  { const p = Date.now() + 25 * MIN; const f = monterAgent({ tour: { aVenir: 4, premierA: p } }); await f.ctx.piloteFavorisTick(Date.now()); const s = await serieDe(f);
    dit(s && s.premier === p, 'R17 l’heure du premier message, lue chez VRM, est gardée dans la série (le robot la dit)', s); }
  { const f = monterAgent({ tour: { aVenir: 4 }, execution: { ok: true, data: { json: { resultat: 'envoye', raison: 'lot_propose', lot: { n: 2, pseudo: 'camille_banc' } } } } });
    await f.ctx.piloteFavorisTick(Date.now()); const s = await serieDe(f);
    dit(s && s.faits === 2 && s.lots === 1 && s.lotPour === 'camille_banc', 'R12 un lot envoyé couvre ses 2 articles et garde le pseudo pour la fin', s); }
  { const f = monterAgent({ tour: { aVenir: 3 }, execution: { ok: false, code: 'incertain', data: { json: { resultat: 'incertain' } } } });
    await f.ctx.piloteFavorisTick(Date.now()); const s = await serieDe(f);
    dit(s && s.messages === 0 && s.faits === 0, 'R13 un envoi pas relu (incertain) n’est JAMAIS compté « envoyé »', s); }
  { const f = monterAgent({ tour: { aVenir: 4 } }); await f.ctx.piloteFavorisTick(Date.now());
    f.ctx.attenteAvantFavori = async () => ({ ms: 20 * MIN, quoi: 'heure' });
    const t = Date.now() + 10 * 60000; await f.ctx.chrome.storage.local.set({ vrmPiloteFavoris: Object.assign((await f.ctx.chrome.storage.local.get('vrmPiloteFavoris')).vrmPiloteFavoris, { prochain: 0 }) });
    await f.ctx.piloteFavorisTick(t); const s = await serieDe(f);
    dit(s && s.etat === 'arret' && s.code === 'actions' && Math.abs(s.jusqua - (t + 20 * MIN)) < 2000, 'R14 le plafond des ACTIONS de l’heure arrête la série, dit « actions » (28 déc. : jamais « messages »), avec l’heure de reprise', s); }
  { const f = monterAgent({ tour: { aVenir: 2, ajoute: false, etat: 'quota_jour', jusqua: Date.now() + 5 * H, serveur: Date.now() } }); await f.ctx.piloteFavorisTick(Date.now()); const s = await serieDe(f);
    dit(s && s.etat === 'arret' && s.code === 'jour' && s.jusqua > Date.now() + 4 * H, 'R15 le plafond du jour dit par le serveur arrête la série, avec l’heure de reprise', s); }
  { const store = { vrmPiloteFavoris: { relu: { [UID]: { actif: false, at: Date.now() } } } };
    const f = monterAgent(); await f.ctx.chrome.storage.local.set(store); await f.ctx.piloteFavorisTick(Date.now());
    const s = await serieDe(f);
    dit(s === null, 'R16 agent éteint (le défaut) : aucune série, le robot ne dit rien', s); }
}

(async () => {
  try { await serveur(); } catch (e) { dit(false, 'S0 le serveur s’exécute', e && e.stack); }
  try { await lot(); } catch (e) { dit(false, 'L0 le fond s’exécute', e && e.stack); }
  try { await robot(); } catch (e) { dit(false, 'R0 la règle du robot s’exécute', e && e.stack); }
  try { await agent(); } catch (e) { dit(false, 'R0 l’agent s’exécute', e && e.stack); }
  console.log(`\n${ko ? '❌' : '✅'} ${ok}/${ok + ko} contrôles verts`);
  process.exit(ko ? 1 : 0);
})();
