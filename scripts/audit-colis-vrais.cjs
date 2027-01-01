// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « COLIS VRAIS » (27 déc. 2026, audit critique) — données INVENTÉES, vraies fonctions. Un contrôle par défaut mesuré :
//   1. « Changement de votre point Pickup » (code + date limite à venir) n'est jamais « retiré » : e-mail neuf ET ligne déjà rangée ;
//      un vrai e-mail de retrait reste retiré ; sans code, le colis roule ;
//   2. « encore au point » d'après Vinted ne vaut que jusqu'à SA lecture : un colis du même point fini après ⇒ « à vérifier », pas compté ;
//   3. « en route » depuis plus de 45 jours, ou fini au même point ⇒ « à vérifier », visible ;
//   4. « Tous » = les achats, chacun une fois, colis au point et « sûrement finalisés » montrés ;
//   5. le panneau : le point d'un achat « prêt » vient de l'e-mail de SA conversation ; les doutes de l'app ne sont pas « en livraison » ;
//   6. le panneau : « Order shipped and on its way! » = expédié ; « Transaction suspendue » n'est pas annulée ;
//   7. « DPD Pickup » (le réseau) n'est jamais un point ;
//   8. deux dates limites sûres : la lecture du SITE du transporteur, faite après l'e-mail, gagne (décision de Julien du 22 déc.) ; sinon l'e-mail ;
//   9. le nom écrit dans un autre e-mail du MÊME code.
//  `--racine <dossier>` juge un autre arbre (le code d'avant : rouge) · `--mutation` réaffaiblit chaque règle (chacune doit rougir).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process'), { pathToFileURL } = require('url');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const ICI = path.join(__dirname, '..'), RACINE = path.resolve(arg('--racine') || ICI);
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');

const MUTATIONS = [
  ['1a sujet', 'api/_lib/etat-colis-email.js', '(?:(?:votre|ton)\\s+)?(?:point|', '(?:point|'],
  ['1b relecture', 'api/_lib/suivi-colis.js', "d.status !== 'retour' && attendAuNouveauPoint(", "false && attendAuNouveauPoint("],
  ['1c réception', 'api/email-inbound.js', "status !== 'retour' && attendAuNouveauPoint(", "false && attendAuNouveauPoint("],
  ['2a lecture datée', 'api/_lib/achat-arrive-relais.js', 'temoinActif(w) || finApresLecture(w, c.cmd)', 'temoinActif(w)'],
  ['2b doute compté', 'src/colis/pretsVinted.js', '(douteux && douteux.has(tx)) || ', ''],
  ['3 vieux en route', 'src/achats/etapeFraiche.js', 'if (!douteux && !vieux) return st;', 'if (!douteux) return st;'],
  ['4 total', 'src/achats/ongletsAchats.js', ' - Math.min(n.doubles, comptes.filter((c) => !c.tx).length)', ''],
  ['5a point', 'vinted-sync-extension/background.js', "(a && a.conv && parConv.has(a.conv) ? lieuRetrait(parConv.get(a.conv)) : '')", "''"],
  ['5b doutes', 'vinted-sync-extension/background.js', "if (doutes.has(String(a.tx)) && ", 'if (false && '],
  ['5d retour', 'vinted-sync-extension/background.js', "if (enRetour.has(a.tx) &&", 'if (false &&'],
  ['5c guéri au panneau', 'vinted-sync-extension/background.js', "if (r.st === 'delivered' && /changement", "if (false && /changement"],
  ['6 anglais', 'vinted-sync-extension/background.js', '|\\bshipped\\b|on (?:its|the) way/', '/'],
  ['7 réseau', 'api/_lib/suivi-colis.js', 'if (d.lieu && lieuGenerique(d.lieu))', 'if (false)'],
  ['8 site du transporteur', 'api/_lib/suivi-colis.js', 'if (trFrais) { out.limite', 'if (false) { out.limite'],
  ['9 nom', 'src/retraitPreuves.js', 'return l.length === 1 ? { ...t, artTitle: l[0] } : t;', 'return t;'],
];
if (process.argv.includes('--mutation')) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'colis-vrais-')); let rates = 0;
  try {
    for (const d of ['api', 'src/achats', 'src/colis', 'src/retraitPreuves.js', 'src/ecrans/Comptabilite.jsx', 'src/natif/ecrans/AchatsV3.jsx', 'vinted-sync-extension/background.js', 'package.json']) { fs.mkdirSync(path.dirname(path.join(tmp, d)), { recursive: true }); fs.cpSync(path.join(ICI, d), path.join(tmp, d), { recursive: true }); }
    // Ce que ces modules importent d'autre se lit dans le vrai dépôt.
    for (const e of fs.readdirSync(path.join(ICI, 'src'))) { const p = path.join(tmp, 'src', e); if (!fs.existsSync(p)) fs.symlinkSync(path.join(ICI, 'src', e), p); }
    for (const e of ['node_modules', 'public', 'docs']) if (fs.existsSync(path.join(ICI, e))) fs.symlinkSync(path.join(ICI, e), path.join(tmp, e));
    for (const [nom, f, a, b] of MUTATIONS) {
      const p = path.join(tmp, f), s = fs.readFileSync(p, 'utf8');
      if (s.split(a).length !== 2) { console.log('  ❌ mutation introuvable : ' + nom); rates++; continue; }
      fs.writeFileSync(p, s.replace(a, () => b));
      const r = spawnSync(process.execPath, [__filename, '--racine', tmp], { encoding: 'utf8' }); fs.writeFileSync(p, s);
      const rouge = r.status === 1 && /❌/.test(r.stdout); console.log((rouge ? '  ✅ rouge : ' : '  ❌ PAS vue : ') + nom + (rouge ? '' : '\n' + (r.stderr || '').slice(0, 300))); if (!rouge) rates++;
    }
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  process.exit(rates ? 1 : 0);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + JSON.stringify(d) : '')); } };
const essai = async (m, f) => { try { await f(); } catch (e) { dit(false, m + ' (' + String(e.message).slice(0, 120) + ')'); } };
const mod = (f) => import(pathToFileURL(path.join(RACINE, f)).href);
(async () => {
  const H = 3600e3, J = 24 * H, T = Date.now(), iso = (ms) => new Date(ms).toISOString(), jour = (ms) => iso(ms).slice(0, 10);
  const S = await mod('api/_lib/suivi-colis.js'), E = await mod('api/_lib/etat-colis-email.js'), A = await mod('api/_lib/achat-arrive-relais.js');
  const SUJ = 'Important : Changement de votre point Pickup pour votre colis VINTED';
  const L = (o) => ({ type: 'suivi', carrier: 'chronopost', suivi: 'XW000000001TS', status: 'delivered', statusLabel: 'Livré / retiré', subject: SUJ, code: '1234', code2: '5678', limite: jour(T + 3 * J), emailAt: iso(T - J), receivedAt: iso(T - J), retireLe: iso(T - J), ...o });
  console.log('— 1 · changement de point');
  await essai('1', async () => {
    dit(E.changementDeRelais(SUJ), '1 le sujet « changement de VOTRE point » est reconnu');
    const g = S.relireLigneSuivi(L());
    dit(g.status === 'available' && !g.retireLe, '1 une ligne déjà rangée « retiré » (code, date limite à venir) redevient « à retirer », sans geste', g.status);
    const g2 = S.relireLigneSuivi(L({ retireLe: iso(T - 3 * J) }));
    dit(g2.status === 'available' && !!g2.aVerifierTransporteur, '1 deux lectures du même n° : à retirer, et le transporteur tranche');
    const site = [{ etat: 'retire', etatAt: iso(T - H), lu: iso(T), carrier: 'chronopost', suivi: g2.suivi }];
    dit(S.sortiParSuivis([g2.suivi], S.finsDesLignes([g2], { transp: site }), T - J) === 'retire' && !S.sortiParSuivis([g2.suivi], S.finsDesLignes([g2], {}), T - J), '1 le site du transporteur dit « retiré » ⇒ il sort ; rien lu ⇒ il reste à retirer');
    dit(S.relireLigneSuivi(L({ subject: 'Votre colis a été retiré' })).status === 'delivered', '1 un vrai e-mail de retrait reste « retiré », code et date limite compris');
    dit(S.relireLigneSuivi(L({ code: null, code2: null })).status === 'transit', '1 sans code : le colis roule vers le nouveau point');
    dit(S.relireLigneSuivi(L({ limite: jour(T - 5 * J) })).status !== 'available', '1 une date limite déjà passée au jour de l’e-mail ne rend rien disponible');
    dit(S.relireLigneSuivi(L({ status: 'available', statusLabel: 'Arrivé au point de retrait', retireLe: null })).status === 'available', '1 les lignes déjà justes ne changent pas');
    dit(!E.retraitTenu(L()), '1 ce faux « retiré » n’absorbe plus l’e-mail suivant');
    const v = S.relireLigneMeta({ id: 'x', s: 'delivered', sj: SUJ, co: '1234', l: jour(T + 3 * J), ea: iso(T - J), r: iso(T - J), rl: iso(T - J), su: 'XW000000001TS', lab: 'Livré / retiré', c: 'chronopost' });
    dit(v.s === 'available', '1 le widget et le rappel du matin (lecture en scalaires) disent pareil', v.s);
  });
  await essai('1 réception', async () => {
    process.env.EMAIL_INBOUND_SECRET = process.env.EMAIL_INBOUND_SECRET || 'banc';
    const I = await mod('api/email-inbound.js');
    const f = (corps, sujet = SUJ) => I.parseCarrierEmail({ subject: sujet, text: corps, html: '' }, 'chronopost', iso(T));
    const d = new Date(T + 4 * J), fr = `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`;
    const CODES = `\nColis n° XW000000002TS\nIdentifiant : 5678\nCode d'ouverture : 1234\nÀ retirer jusqu'au ${fr}\n`;
    const a = f('Bonjour,\nVotre colis est livré à une autre adresse que prévu.' + CODES), b = f('Une fois votre colis retiré par vous, fermez la porte.' + CODES);
    dit(a.status === 'available' && b.status === 'available' && a.code === '1234', '1 e-mail neuf : quoi que dise le corps, code + date limite ⇒ à retirer', [a.status, b.status, a.code, a.limite]);
    dit(f('Bonjour', 'Votre colis XW000000002TS a été retiré').status === 'delivered', '1 un e-mail de retrait neuf reste un retrait');
  });

  console.log('— 2 · la lecture de Vinted est datée');
  await essai('2', async () => {
    const lieu = 'Consigne Exemple, 1 RUE DU TEST, 56000 VANNES';
    const moitie = { source: 'vinted-commande', status: 'available', lieu, emailAt: iso(T - 4 * J), conv: '1' }, temoin = { suivi: '11111111', carrier: 'mondialrelay', status: 'available', lieu, arriveLe: iso(T - 4 * J + H) };
    const cmd = { transaction_id: 77, status: 'Le colis est prêt à être retiré au point relais' };
    const run = (fin) => A.regrouperArrivees([moitie], { commandeDe: (t) => (t === moitie ? cmd : null), temoins: [temoin], sansIdentite: () => true, temoinActif: () => false, attendEncore: () => true, finApresLecture: () => fin });
    dit(run(true).probables.length === 1 && !run(true).liste.length, '2 colis du même point fini APRÈS la lecture ⇒ plus compté');
    dit(run(false).liste.length === 1 && !run(false).probables.length, '2 fini AVANT la lecture ⇒ toujours à retirer (règle du 11 nov.)');
    const P = await mod('src/colis/pretsVinted.js'), a = [{ tx: '77', uid: '1', achatMs: T - 6 * J, borneMs: T - J }];
    const r = P.pretsVinted({ achats: a, douteux: new Set(['77']), maintenant: T });
    dit(r.n === 0 && r.vieux.length === 1, '2 l’achat passe « à vérifier » : ni compté, ni perdu', r); dit(P.pretsVinted({ achats: a, maintenant: T }).n === 1, '2 sans doute, il reste compté');
    const C = lire('src/ecrans/Comptabilite.jsx');
    dit(/regrouperArrivees\(emailList, \{[^}]*attendEncore, finApresLecture(?:, vintedFige, memeReseau)? \}\)/.test(C) && /douteux: txDoutes/.test(C) && /for \(const tx of txDoutes\) txAVerifier\.add\(tx\)/.test(C), '2 l’écran branche la règle et l’étiquette « à vérifier »');
  });

  console.log('— 3 · « en route » que plus rien ne confirme');
  await essai('3', async () => {
    const { etapeFraiche } = await mod('src/achats/etapeFraiche.js'); const route = { label: 'En route', step: 2 };
    dit(etapeFraiche(route, { achatMs: T - 46 * J, maintenant: T }).aVerifier === true, '3 46 jours ⇒ « à vérifier »'); dit(etapeFraiche(route, { achatMs: T - 44 * J, maintenant: T }) === route, '3 44 jours ⇒ en route');
    dit(etapeFraiche(route, { achatMs: T - 3 * J, douteux: true, maintenant: T }).aVerifier === true, '3 colis fini au même point ⇒ « à vérifier »');
    dit(etapeFraiche(route, { maintenant: T }) === route, '3 date pas lue ⇒ rien ne change');
    for (const st of [{ step: 4 }, { step: 3 }, { step: 0 }, { step: 1, retour: true }, { step: 1, litige: true }]) dit(etapeFraiche(st, { achatMs: T - 90 * J, douteux: true, maintenant: T }) === st, '3 inchangé : ' + JSON.stringify(st));
    dit((lire('src/ecrans/Comptabilite.jsx').match(/etapeFraiche\(achatStage\(o, tk\), fraicheurDe\(o\)\)/g) || []).length === 1 && (lire('src/ecrans/Comptabilite.jsx').match(/[=(] ?etapeAchatListe\(o\)/g) || []).length === 4, '3 les listes d’Achats la lisent (31 déc. : par UNE fonction, `etapeAchatListe` ; les tuiles de Statistiques aussi)');
  });

  console.log('— 4 · « Tous »');
  await essai('4', async () => {
    const { partagerOnglets } = await mod('src/achats/ongletsAchats.js'); const t = (cle, o, cat = 'route') => ({ cle, cat, t: T - 5 * J, ligne: { cle, statut: cat, etape: { step: 2 }, ...o } });
    const prets = [t('1', { pretVinted: { compte: false } }, 'confirmer'), t('2', { pretVinted: { compte: true } }, 'confirmer')];
    const P = { cours: [...prets, t('3', {}), t('4', { etape: { step: 1, aVerifier: true } }), t('5', { etape: { step: 1, aVerifier: true }, retrait: { ms: T } })], finalises: [t('6', { etape: { step: 4, valide: true } }, 'arrive')], annules: [], retours: [], retirer: [{ cle: 'c', compte: true }], verif: [] };
    const O = partagerOnglets(P, T);
    dit(O.total === 6 && O.n.retirer === 2 && O.n.doubles === 1, '4 un colis et l’achat qu’il est peut-être ne comptent qu’une fois : 6 achats, total 6', [O.total, O.n]);
    dit(O.auPoint.some((x) => x.cle === '4') && O.route.length === 1, '4 « à vérifier » reste visible, hors d’« En livraison »'); dit(O.confirmer.some((x) => x.cle === '5'), '4 un retrait prouvé n’est jamais remis « en route »');
    const V = lire('src/natif/ecrans/AchatsV3.jsx'), i = V.indexOf('const contenuTous'), b = V.slice(i, V.indexOf('</>);', i));
    // (30 déc., Julien : « enlève Tout ») plus de vue « Tous » : chaque achat reste joignable dans SON onglet (scripts/audit-achats-six-onglets.cjs S2).
    dit(i < 0 && /vue === 'retirer' \? contenuRetirer/.test(V) && /\{liste\(probables, 'probables'\)\}/.test(V) && /\{listeRetours\}/.test(V), '4 (30 déc.) plus de « Tous » : les colis au point dans À retirer, les retours dans Retour / litige, les « sûrement finalisés » dans Vente finalisée');
  });

  console.log('— 5, 6, 7 · le panneau');
  await essai('5', async () => {
    const { faireFond } = require('./_fond-vm.cjs'); const uid = '111', cap = iso(T - 10 * 60000);
    const o = (n, st, x = {}) => ({ transaction_id: 5001000 + n, conversation_id: 9001000 + n, title: 'Article ' + n, status: st, transaction_user_status: 'waiting', date: iso(T - 4 * J), price: { amount: '10.0', currency_code: 'EUR' }, ...x });
    const os = [o(1, 'Le colis est prêt à être retiré au point relais'), o(2, 'Order shipped and on its way!'), o(3, 'Transaction suspendue - en attente de vérification.'), o(4, "Commande expédiée et en cours d'acheminement !"), o(5, "Commande expédiée et en cours d'acheminement !"), o(6, "Commande expédiée et en cours d'acheminement !"), o(7, 'Le colis est prêt à être retiré au point relais'), o(8, 'Commande livrée !', { date: iso(T - 22 * J) }), o(9, 'Commande livrée !')];
    const lignes = { main: { vrm_colis_retirer: { at: T - H, total: 3, colis: [['', 0, '', 'v:111:5001001', 0, '', '', 'Article 1', T + 9 * J, ['111', '5001001', 10, '']], [jour(T + 2 * J), T - J, 'chronopost', 'e:XW000000001TS', 1, '', '', '', 0, 0], [jour(T + 2 * J), T - J, 'chronopost', 'e:XW000000003TS', 1, '', '', '', 0, 0]], vus: [], finis: [], doutes: ['5001004'], retours: ['5001006'], retires: ['5001007'] } },
      harvest_111_orders_purchased: { capturedAt: cap, nItems: os.length, payload: { my_orders: os } },
      email_track_autre_conv9001001: { status: 'available', conv: '9001001', lieu: 'TABAC EXEMPLE, 2 RUE DU TEST, 56000 VANNES', receivedAt: iso(T - 2 * J), subject: 'Commande mise à jour' },
      email_track_chronopost_XW000000001TS: L({}), email_track_chronopost_XW000000003TS: L({ suivi: 'XW000000003TS', status: 'available', lieu: 'DPD Pickup', subject: 'Votre colis VINTED est arrivé en relais Pickup' }) };
    const f = faireFond({ src: path.join(RACINE, 'vinted-sync-extension/background.js'), lignes, connecte: uid, comptes: [{ vinted_user_id: uid, login: 'exemple' }], permis: true, vrm: (q) => (q.mode !== 'permis' ? null : { status: 200, body: { ok: true, plan: 'pro', quota: null } }) });
    f.ctx.retourSurVinted = async () => ({ ok: true });
    const r = JSON.parse(JSON.stringify(await f.ctx.carteAchats({ from: 'vrm-badge', action: 'carteAchats' }, { tab: { id: 7, url: 'https://www.vinted.fr/catalog' }, frameId: 0 })));
    const R = (r.retraits && r.retraits.liste) || [], et = Object.fromEntries(r.groupes[0].achats.map((a) => [a.tx, a.etat])), de = (k) => R.find((x) => x.id.endsWith(k)) || {};
    dit(/TABAC EXEMPLE/.test(de('5001001').point || ''), '5 l’achat « prêt » porte le point lu dans l’e-mail de SA conversation', de('5001001'));
    dit(/^1234/.test(de('001TS').code || ''), '5 le colis « point changé » est au panneau comme dans l’app', R.map((x) => x.id));
    dit(et['5001004'] === 'pas_su' && et['5001005'] === 'expedie', '5 un achat « à vérifier » dans l’app n’est pas « en livraison » au panneau', et);
    dit(et['5001006'] === 'retour' && et['5001007'] === 'livre', '5 un achat que l’app sait en retour, ou retiré, est rangé pareil au panneau', et);
    dit(et['5001008'] === 'pas_su' && et['5001009'] === 'livre', '5 livré depuis plus de 21 jours sans finalisation lue : plus « à confirmer » (la règle de l’app)', et);
    dit(et['5001002'] === 'expedie', '6 « Order shipped and on its way! » ⇒ expédié', et['5001002']); dit(et['5001003'] === 'litige', '6 une transaction suspendue n’est pas annulée : un litige en cours (27 déc. nuit, Julien : « ça, c’est un litige »)', et['5001003']);
    dit(R.some((x) => x.id.endsWith('003TS')) && !/DPD Pickup/i.test(de('003TS').point || ''), '7 panneau : « DPD Pickup » n’est pas un point', de('003TS').point);
  });
  await essai('7', async () => {
    const x = S.relireLigneSuivi(L({ status: 'available', subject: 'Votre colis VINTED est arrivé en relais Pickup', lieu: 'DPD Pickup' })); dit(!x.lieu, '7 app : « DPD Pickup » rangé comme lieu est écarté', x.lieu);
    const y = S.fusionTransporteur(x, { etat: 'disponible', lu: iso(T), etatAt: iso(T - J), lieuNom: 'EPICERIE EXEMPLE', lieuCp: '56000', lieuVille: 'VANNES', carrier: 'chronopost', suivi: x.suivi }, T); dit(/EPICERIE/.test(y.lieu || ''), '7 le point lu chez le transporteur prend sa place');
    dit(S.relireLigneSuivi(L({ status: 'available', subject: 'Votre colis VINTED est arrivé en relais Pickup', lieu: 'Consigne Pickup Super Exemple, RUE X, 56000 VANNES' })).lieu.startsWith('Consigne'), '7 un vrai point reste');
  });

  console.log('— 8 · la date limite');
  await essai('8', async () => {
    const f = (mail, site, lu = T) => S.fusionTransporteur(L({ status: 'available', subject: 'Rappel', limite: jour(T + mail * J), retireLe: null }), { etat: 'disponible', lu: iso(lu), etatAt: iso(T - 2 * J), limite: jour(T + site * J), limiteSure: true, limiteAt: iso(T + site * J), carrier: 'vinted', suivi: 'XW000000001TS' }, T);
    const a = f(2, 3); dit(a.limite === jour(T + 3 * J) && a.limiteEcart && a.limiteEcart.gagne === 'transporteur', '8 le site, relu après l’e-mail, gagne (l’écart est dit)', a.limiteEcart);
    dit(f(3, 2).limite === jour(T + 2 * J) && f(3, 2, T - 3 * J).limite === jour(T + 3 * J), '8 le site lu AVANT l’e-mail ne le remplace pas');
    dit(f(-2, 3).limite === jour(T + 3 * J), '8 date de l’e-mail passée, site relu après « encore là » ⇒ la date prolongée (le colis ne disparaît pas)');
  });

  console.log('— 9 · le nom, par le code');
  await essai('9', async () => {
    const nomme = S.relireLigneSuivi({ status: 'info', sansSuivi: true, code: '246810', subject: 'Gilet Exemple noir a été livré dans un autre point relais', emailAt: iso(T - 3 * J), carrier: 'vinted' });
    dit(nomme.artTitle === 'Gilet Exemple noir', '9 le titre du sujet est lu', nomme.artTitle);
    const { nommerParCode } = await mod('src/retraitPreuves.js'); const rappel = { suivi: 'VGS1', code: '246810', emailAt: iso(T - J) }, codeDe = (t) => t.code || '';
    dit(nommerParCode([rappel, nomme], { codeDe })[0].artTitle === 'Gilet Exemple noir', '9 le même code nomme le rappel');
    dit(!nommerParCode([{ ...rappel, code: '135791' }, nomme], { codeDe })[0].artTitle, '9 un autre code : rien'); dit(!nommerParCode([rappel, nomme, { ...nomme, artTitle: 'Autre' }], { codeDe })[0].artTitle, '9 deux noms au même code : aucun');
    dit(!nommerParCode([rappel, { ...nomme, emailAt: iso(T - 60 * J) }], { codeDe })[0].artTitle, '9 un code réutilisé des semaines plus tard ne nomme rien');
    dit(/nommerParCode\(lignesColis, \{ codeDe: codeLigne \}\)/.test(lire('src/ecrans/Comptabilite.jsx')), '9 l’écran l’appelle');
  });
  console.log(`\n${ko ? '❌' : '✅'} ${ok} ok, ${ko} ko`); process.exit(ko ? 1 : 0);
})();
