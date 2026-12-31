#!/usr/bin/env node
// audit-exclusion-jour (30 déc.) — « EXCLURE UN MEMBRE : TOUJOURS OU AUJOURD'HUI SEULEMENT » (demande de Julien : « quand je tape
// un membre, je voudrais une liste déroulante des personnes qui ont ajouté en favori récemment, comme ça je peux exclure cette
// personne. Et on peut mettre indéfiniment ou juste aujourd'hui »). Le VRAI background.js est EXÉCUTÉ (scripts/_fond-vm.cjs) :
//  J1  la règle (bloc <exclusion-membre-regle> du fond) : une entrée `jusqua` compte AVANT sa fin, plus APRÈS ; sans `jusqua` : toujours ;
//  J2  le message aux favoris AU GESTE (`executerMessageFavori`) : exclu « aujourd'hui » ⇒ sauté aujourd'hui, PARTI demain (horloge
//      du fond avancée après minuit) ; exclu « toujours » ⇒ sauté aujourd'hui ET dans 300 jours ;
//  J3  les autres moteurs (`membreExclu` : offres, relances, réponses, après-vente) suivent la même fin ;
//  J4  la liste déroulante (`favorisMembresPanneau`) : les membres qui ont mis un favori, du PLUS RÉCENT au plus ancien, avec
//      l'article et la photo de leur dernier favori ; taper filtre ; identité par numéro (lien natif), jamais devinée ;
//  J5  « Exclure » depuis la liste (`exclureMembrePanneau`, source membre) : SON choix de durée est exigé et transmis ; le pseudo LU ;
//      la liste du panneau (`membresExclusPanneau`) ne montre plus une exclusion passée ;
//  J6  le serveur : `finJourParis` = le prochain minuit à Paris (hiver, été, nuits de changement d'heure) ; la route pose `jusqua`
//      elle-même, « toujours » rend permanent un « aujourd'hui », « aujourd'hui » ne raccourcit jamais un « toujours » ;
//      `normaliserExclus` retire une exclusion passée ; la file et l'aperçu des favoris (serveur) suivent la même règle ;
//  J7  `exclu` au geste est un saut PASSAGER du mode auto (le favori revient quand l'exclusion du jour est finie).
// --prouve : l'expiration ignorée, le tri retiré, la durée pas transmise… dans une copie ⇒ au moins un rouge chacune.
// Tout est inventé (le dépôt est public).
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), cp = require('child_process');
const R = path.join(__dirname, '..');
const F_BG = path.join(R, 'vinted-sync-extension/background.js');
const argSrc = (() => { const i = process.argv.indexOf('--src'); return i > 0 ? path.resolve(process.argv[i + 1]) : F_BG; })();
const BG = fs.readFileSync(argSrc, 'utf8');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  → ' + d : '')); } };
const DEB = '// <exclusion-membre-regle>', FIN = '// </exclusion-membre-regle>';
const bloc = (t) => { const i = t.indexOf(DEB), j = t.indexOf(FIN); return i < 0 || j < 0 ? null : t.slice(i, j + FIN.length); };

(async () => {
  const regle = await import(path.join(R, 'api/_lib/ebay-crm-regle.js'));
  const T0 = Date.parse('2026-12-30T14:00:00Z');                 // 15 h à Paris
  const MINUIT = regle.finJourParis(T0);                          // 31 déc. 00:00 à Paris = 30 déc. 23:00 UTC
  const DEMAIN = MINUIT + 9 * 3600000, DANS400J = T0 + 300 * 86400000;

  // ── J1 — la règle, telle que le fond l'exécute ──
  {
    const c0 = {}; try { vm.runInNewContext((bloc(BG) || '') + '\n;globalThis.__f = { membreVintedExclu, exclusPourCompte };', c0); } catch (e) { dit(false, 'J1 bloc exécutable', e.message); }
    const M = c0.__f || {};
    const L = [{ site: 'vinted', id: '501', jusqua: MINUIT }, { site: 'vinted', id: '502' }, { site: 'vinted', id: '', pseudo: 'lea_du_jour', jusqua: MINUIT }];
    const a = M.membreVintedExclu && [M.membreVintedExclu(L, '111', '501', '', T0), M.membreVintedExclu(L, '111', '501', '', MINUIT - 1), M.membreVintedExclu(L, '111', '501', '', MINUIT), M.membreVintedExclu(L, '111', '501', '', DEMAIN)];
    dit(a && a.join() === 'true,true,false,false', 'J1 « aujourd’hui » : exclu à 15 h et à 23 h 59, plus à minuit ni le lendemain', JSON.stringify(a));
    const b = M.membreVintedExclu && [M.membreVintedExclu(L, '111', '502', '', T0), M.membreVintedExclu(L, '111', '502', '', DANS400J)];
    dit(b && b.join() === 'true,true', 'J1 « toujours » (sans fin) : exclu aujourd’hui et dans 300 jours', JSON.stringify(b));
    const c = M.membreVintedExclu && [M.membreVintedExclu(L, '111', '777', 'lea_du_jour', T0), M.membreVintedExclu(L, '111', '777', 'lea_du_jour', DEMAIN)];
    dit(c && c.join() === 'true,false', 'J1 un PSEUDO exclu « aujourd’hui » suit la même fin', JSON.stringify(c));
    dit(M.membreVintedExclu && M.membreVintedExclu(null, '111', '501', '', T0) === null, 'J1 liste pas lue ⇒ null (l’automatisme s’abstient), inchangé');
  }

  const { faireFond } = require('./_fond-vm.cjs');
  const UID = '111';
  const horloge = (F, t) => vm.runInContext(`Date.now = () => ${Number(t)};`, F.ctx);

  // ── J2 / J3 — le message aux favoris au geste, et les autres moteurs ──
  {
    const geste = async (exclus, t) => {
      const L4 = { vrm_crm_exclus: { v: 1, liste: exclus } };
      const F = faireFond({ src: argSrc, lignes: L4, connecte: UID, vrm: (req) => (req.mode === 'favoris' ? { status: 200, body: { ok: true, uid: UID, travail: { itemId: '7003', recipientId: '555', initiator: 'favourite_item_notification', message: 'Bonjour !' } } } : { status: 200, body: { ok: true } }) });
      horloge(F, t);
      const c = F.ctx; c.gardeStricte = async () => null; c.bleamCompte = async () => null;
      let r = null; try { r = await c.executerMessageFavori(UID, { vinted_user_id: UID, domain: 'www.vinted.fr' }, { jeton: '11111111-2222-3333-4444-555555555555' }); } catch (e) { r = { err: e.message }; }
      const autre = await c.membreExclu(UID, '555', 'offre_auto').catch(() => 'err');
      return { r: r && r.json, exclu: !!(r && r.json && r.json.resultat === 'ignore' && r.json.raison === 'exclu'), ecrits: F.j.vinted.filter((v) => v.methode !== 'GET').length, autre };
    };
    const JOUR = [{ site: 'vinted', id: '555', jusqua: MINUIT }], TOUJOURS = [{ site: 'vinted', id: '555' }];
    const a = await geste(JOUR, T0), b = await geste(JOUR, DEMAIN);
    dit(a.exclu && a.ecrits === 0, 'J2 exclu « aujourd’hui » : AUJOURD’HUI le message au favori est sauté (ignore / exclu), aucune écriture chez Vinted', JSON.stringify(a.r));
    dit(!b.exclu && !/exclu/.test(String(b.r && b.r.raison || '')), 'J2 exclu « aujourd’hui » : DEMAIN (après minuit à Paris) il n’est plus écarté par l’exclusion', JSON.stringify(b.r));
    const c = await geste(TOUJOURS, T0), d = await geste(TOUJOURS, DANS400J);
    dit(c.exclu && d.exclu && c.ecrits === 0 && d.ecrits === 0, 'J2 exclu « toujours » : sauté aujourd’hui ET dans 300 jours', JSON.stringify([c.r, d.r]));
    dit(a.autre === true && b.autre === false && c.autre === true && d.autre === true, 'J3 les autres moteurs (`membreExclu` : offres, relances, réponses, après-vente) suivent la même fin', JSON.stringify([a.autre, b.autre, c.autre, d.autre]));
  }

  // ── J4 / J5 — la liste déroulante et « Exclure » depuis elle (les vrais `favorisMembresPanneau`, `exclureMembrePanneau`) ──
  {
    const H = 3600000;
    const FAV = [
      { id: 'n1', itemId: '444', pseudo: 'ancienne', titre: 'Nike Air Max 90 42', photo: 'https://images1.vinted.net/banc/a.jpg', date: new Date(T0 - 30 * H).toISOString() },
      { id: 'n2', itemId: '445', pseudo: 'recente', titre: 'Adidas Samba 40', photo: 'https://images1.vinted.net/banc/b.jpg', date: new Date(T0 - 2 * H).toISOString() },
      { id: 'n3', itemId: '446', pseudo: 'milieu', titre: 'New Balance 550 41', photo: '', date: new Date(T0 - 9 * H).toISOString() },
      { id: 'n4', itemId: '447', pseudo: 'ancienne', titre: 'Puma Suede 39', photo: 'https://images1.vinted.net/banc/d.jpg', date: new Date(T0 - 5 * H).toISOString() },   // la même personne, plus tard
      { id: 'n5', itemId: '448', pseudo: 'sans_preuve', titre: 'Asics 43', photo: '', date: new Date(T0 - H).toISOString() },   // lien d'un autre article : pas prouvée
    ];
    const LIENS = new Map([['n1', 'vinted://messaging?item_id=444&user_id=7001'], ['n2', 'vinted://messaging?item_id=445&user_id=7002'], ['n3', 'vinted://messaging?item_id=446&user_id=7003'], ['n4', 'vinted://messaging?item_id=447&user_id=7001'], ['n5', 'vinted://messaging?item_id=999&user_id=7005']]);
    const monter = (o = {}) => {
      const F = faireFond({ src: argSrc, lignes: { vrm_crm_exclus: { v: 1, liste: o.exclus || [] } }, connecte: UID });
      horloge(F, o.t || T0);
      const c = F.ctx, posts = [];
      c.ongletCarte = () => ({ url: 'https://www.vinted.fr/member/111' }); c.compteConnecte = async () => UID;
      c.apercuCarteFrais = async () => (o.favoris === null ? { ok: false } : { ok: true, apercu: { tous: o.favoris || FAV } });
      c.liensFavorisNotif = async () => (o.liens === null ? null : LIENS);
      const f0 = c.fetch;
      c.fetch = async (u, opts) => { if (/^https:\/\/vrm\.center\/api\/ebay/.test(String(u))) { const corps = JSON.parse(opts.body); posts.push(corps); return { ok: true, status: 200, json: async () => ({ ok: true, exclus: [{ site: 'vinted', id: String(corps.id), ...(corps.duree === 'jour' ? { jusqua: MINUIT } : {}) }] }) }; } return f0(u, opts); };
      return { F, c, posts };
    };
    let x = monter();
    let r = await x.c.favorisMembresPanneau({ q: '' }, { tab: { id: 1 } });
    const ids = r && r.ok ? r.l.map((m) => m.id) : null;
    dit(ids && ids.join() === '7002,7001,7003', 'J4 la liste : du PLUS RÉCENT au plus ancien (il y a 2 h, 5 h, 9 h) ; une personne une fois ; un favori dont l’identité n’est pas prouvée n’y est pas', JSON.stringify(r));
    const m1 = r && r.ok ? r.l.find((m) => m.id === '7001') : null;
    dit(m1 && m1.titre === 'Puma Suede 39' && m1.photo === 'https://images1.vinted.net/banc/d.jpg' && m1.n === 2 && m1.at === T0 - 5 * 3600000 && m1.pseudo === 'ancienne', 'J4 chaque ligne : le pseudo, l’article et la photo de SON dernier favori, sa date', JSON.stringify(m1));
    r = await x.c.favorisMembresPanneau({ q: 'REC' }, { tab: { id: 1 } });
    dit(r && r.ok && r.l.length === 1 && r.l[0].id === '7002', 'J4 taper filtre la liste (sans casse)', JSON.stringify(r && r.l));
    x = monter({ liens: null }); r = await x.c.favorisMembresPanneau({ q: '' }, { tab: { id: 1 } });
    dit(r && !r.ok && r.code === 'lecture', 'J4 favoris pas relus ⇒ « pas su », jamais une liste inventée', JSON.stringify(r));

    x = monter(); r = await x.c.exclureMembrePanneau({ source: 'membre', membre: '7002', portee: 'tous', confirme: true, duree: 'jour' }, { tab: { id: 1 } });
    dit(r && r.ok && x.posts.length === 1 && x.posts[0].duree === 'jour' && x.posts[0].id === '7002' && x.posts[0].pseudo === 'recente' && !('jusqua' in x.posts[0]), 'J5 « Aujourd’hui seulement » : la durée part au serveur (qui pose la fin lui-même), avec le pseudo LU', JSON.stringify([r, x.posts]));
    { const mm = await x.c.membreExclu(UID, '7002', 'favori'); horloge(x.F, DEMAIN); const mm2 = await x.c.membreExclu(UID, '7002', 'favori'); dit(mm === true && mm2 === false, 'J5 … la liste relue remplace le cache : exclu aussitôt, plus demain', JSON.stringify([mm, mm2])); }
    x = monter(); r = await x.c.exclureMembrePanneau({ source: 'membre', membre: '7002', portee: 'tous', confirme: true, duree: 'toujours' }, { tab: { id: 1 } });
    dit(r && r.ok && x.posts.length === 1 && x.posts[0].duree === 'toujours', 'J5 « Toujours » : la durée part au serveur', JSON.stringify(x.posts));
    x = monter(); r = await x.c.exclureMembrePanneau({ source: 'membre', membre: '7002', portee: 'tous', confirme: true }, { tab: { id: 1 } });
    dit(r && !r.ok && r.code === 'duree' && x.posts.length === 0, 'J5 depuis la liste, sans SON choix de durée : rien n’est écrit', JSON.stringify(r));
    x = monter(); r = await x.c.exclureMembrePanneau({ source: 'membre', membre: '7005', portee: 'tous', confirme: true, duree: 'jour' }, { tab: { id: 1 } });
    dit(r && !r.ok && r.code === 'identite' && x.posts.length === 0, 'J5 un membre pas prouvé parmi ses favoris : rien n’est écrit', JSON.stringify(r));
    x = monter({ exclus: [{ site: 'vinted', id: '7002', jusqua: MINUIT }, { site: 'vinted', id: '7003' }] });
 
    const l1 = await x.c.membresExclusPanneau({}, { tab: { id: 1, url: 'https://www.vinted.fr/member/111' } }); horloge(x.F, DEMAIN); x.F.store.vrmExclusMembres = { at: DEMAIN - 1000, l: [{ site: 'vinted', id: '7002', jusqua: MINUIT }, { site: 'vinted', id: '7003' }] };
    const l2 = await x.c.membresExclusPanneau({}, { tab: { id: 1, url: 'https://www.vinted.fr/member/111' } });
    dit(l1 && l1.ok && l1.l.length === 2 && l1.l.some((e) => e.id === '7002' && e.jusqua === MINUIT) && l2 && l2.ok && l2.l.map((e) => e.id).join() === '7003', 'J5 Membres exclus : « aujourd’hui » montré avec sa fin, puis plus du tout le lendemain (même si le cache la porte encore)', JSON.stringify([l1, l2]));
  }

  // ── J6 — le serveur ──
  {
    const paris = (t) => new Date(t).toLocaleString('sv-SE', { timeZone: 'Europe/Paris' });
    const cas = [['2026-12-30T14:00:00Z', '2026-12-31 00:00:00'], ['2026-12-30T23:30:00Z', '2027-01-01 00:00:00'], ['2026-07-15T21:59:00Z', '2026-07-16 00:00:00'],
      ['2026-03-28T23:30:00Z', '2026-03-30 00:00:00'], ['2026-03-29T10:00:00Z', '2026-03-30 00:00:00'], ['2026-10-25T10:00:00Z', '2026-10-26 00:00:00'], ['2026-10-24T22:30:00Z', '2026-10-26 00:00:00']];
    const faux = cas.filter(([d, f]) => { const v = regle.finJourParis(Date.parse(d)); return paris(v) !== f || !(v > Date.parse(d)); });
    dit(!faux.length, 'J6 `finJourParis` : le prochain minuit à Paris (hiver, été, nuits du changement d’heure)', JSON.stringify(faux.map(([d]) => [d, paris(regle.finJourParis(Date.parse(d)))])));
    const { creerCrmEbay } = await import(path.join(R, 'api/_lib/ebay-crm.js'));
    let ligne = null, t = T0;
    const crm = creerCrmEbay({ fetcher: async () => ({ ok: false }), accessToken: async () => null, tradingCall: async () => null, apiOrigin: '', lireCommandes: async () => [], maintenant: () => t,
      lireDonnee: async () => ligne, modifierDonnee: async (id, o, fn) => { const v = fn(ligne); if (v !== undefined) ligne = v; return true; } });
    await crm.exclure({ site: 'vinted', id: '901', confirme: true, duree: 'jour', jusqua: T0 + 99 * 86400000 }, 'o1');
    const e1 = ligne && ligne.liste.find((e) => e.id === '901');
    dit(e1 && e1.jusqua === MINUIT, 'J6 la route pose la fin ELLE-MÊME (minuit à Paris), jamais celle du navigateur', JSON.stringify(e1));
    const bad = await crm.exclure({ site: 'vinted', id: '902', confirme: true, duree: 'semaine' }, 'o1');
    dit(bad && bad.status === 400 && !(ligne.liste.some((e) => e.id === '902')), 'J6 une durée illisible est refusée (rien d’écrit)', JSON.stringify(bad));
    await crm.exclure({ site: 'vinted', id: '901', confirme: true, duree: 'toujours' }, 'o1');
    const e2 = ligne.liste.filter((e) => e.id === '901');
    dit(e2.length === 1 && !e2[0].jusqua, 'J6 « Toujours » sur un « aujourd’hui » : il devient permanent (une seule entrée)', JSON.stringify(e2));
    await crm.exclure({ site: 'vinted', id: '901', confirme: true, duree: 'jour' }, 'o1');
    const e3 = ligne.liste.filter((e) => e.id === '901');
    dit(e3.length === 1 && !e3[0].jusqua, 'J6 « Aujourd’hui » ne raccourcit JAMAIS un « toujours »', JSON.stringify(e3));
    await crm.exclure({ site: 'vinted', id: '903', confirme: true, duree: 'jour' }, 'o1');
    t = DEMAIN;
    const lu = await crm.exclusLire({}, 'o1');
    const ids = (lu && (lu.exclus || (lu.body && lu.body.exclus) || (lu.json && lu.json.exclus))) || null;
    const vus = JSON.stringify(lu);
    dit(/"901"/.test(vus) && !/"903"/.test(vus), 'J6 relue le lendemain, la liste n’a plus l’exclusion « aujourd’hui » passée (la permanente reste)', vus.slice(0, 300));
    dit(regle.normaliserExclus({ liste: [{ site: 'vinted', id: '1', jusqua: MINUIT }, { site: 'vinted', id: '2' }] }, DEMAIN).liste.map((e) => e.id).join() === '2'
      && regle.normaliserExclus({ liste: [{ site: 'vinted', id: '1', jusqua: MINUIT }] }, T0).liste[0].jusqua === MINUIT, 'J6 `normaliserExclus` garde `jusqua` avant la fin, retire l’entrée après');
    // La file et l'aperçu (serveur) : la même règle, au même instant.
    const FF = await import(path.join(R, 'api/_lib/favoris-file.js'));
    const owner = 'o1', liste = [{ site: 'vinted', id: '901', jusqua: MINUIT }];
    const mk = () => FF.lancerFile(null, { owner, targets: [{ itemId: '1', recipientId: '901', notificationId: 'n1', initiator: 'favourite_item_notification' }], message: 'Bonjour', intervalleMinutes: 0, maintenant: 1000 }).data;
    const sur = (tt) => { const d = mk(); const ex = regle.exclusPourCompte(regle.normaliserExclus({ liste }, tt).liste, 'vinted', '111', tt); const r2 = FF.reserverFile(d, { owner, maintenant: 2000, jeton: '11111111-2222-3333-4444-555555555555', suivi: '11111111-2222-3333-4444-555555555556', exclus: ex }); return (r2.data || d).groupes[owner].jobs[0]; };
    const j1 = sur(T0), j2 = sur(DEMAIN);
    dit(j1 && j1.etat === 'annule' && j1.raison === 'exclu' && j2 && j2.etat !== 'annule', 'J6 file serveur : exclu aujourd’hui ⇒ retiré ; demain ⇒ il part', JSON.stringify([j1 && j1.etat, j2 && j2.etat]));
    dit(regle.membreVintedExclu(regle.normaliserExclus({ liste }, T0).liste, '111', '901', '', T0) === true && regle.membreVintedExclu(liste, '111', '901', '', DEMAIN) === false, 'J6 le mode auto et l’aperçu (serveur, `membreVintedExclu`) : la même fin');
  }

  // ── J7 — le mode auto : « exclu » au geste est un saut passager ──
  {
    const FA = await import(path.join(R, 'src/favorisAuto.js'));
    const AU = await import(path.join(R, 'api/_lib/favoris-auto.js'));
    dit(FA.AUTO_SAUTS_PASSAGERS.includes('exclu') && AU.reprenable({ auto: true, etat: 'ignore', ecrits: 0, raison: 'exclu' }) === true, 'J7 un favori sauté « exclu » au geste (rien d’écrit) revient quand l’exclusion du jour est finie (le choix du tour revérifie la liste)');
  }

  console.log(`\n${ko ? '❌' : '✅'} audit-exclusion-jour : ${ok} verts, ${ko} rouges`);
  if (process.argv.includes('--prouve')) prouver();
  process.exitCode = ko ? 1 : 0;
})().catch((e) => { console.log('❌ E ' + (e && e.stack)); process.exitCode = 1; });

function prouver() {
  const MUT = [
    ['expiration ignorée (le moteur)', "function exclusionActive(e, t) { const j = Number(e && e.jusqua); return !(j > 0) || j > (Number.isFinite(t) ? t : Date.now()); }", 'function exclusionActive(e, t) { return true; }'],
    ['tri par date retiré', 'return [...par.values()].sort((a, b) => b.at - a.at);', 'return [...par.values()];'],
    ['durée pas transmise', "confirme: true, duree, ...(pseudoLu", "confirme: true, ...(pseudoLu"],
    ['durée pas exigée', "if (!duree) return { ok: false, code: 'duree'", "if (false) return { ok: false, code: 'duree'"],
    ['liste : exclusion passée montrée', "(e.id || e.pseudo) && exclusionActive(e, Date.now())).map", "(e.id || e.pseudo)).map"],
  ];
  const dir = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'exj-'));
  let rouges = 0;
  for (const [nom, motif, rempl] of MUT) {
    if (!BG.includes(motif)) { console.log(`❌ mutation « ${nom} » : motif absent`); continue; }
    const p = path.join(dir, 'bg.js'); fs.writeFileSync(p, BG.replace(motif, () => rempl));
    let sortie = ''; try { sortie = cp.execFileSync(process.execPath, [__filename, '--src', p], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { sortie = String(e.stdout || ''); }
    const r = /❌/.test(sortie);
    if (r) rouges++;
    console.log(`${r ? '✅' : '❌'} mutation « ${nom} » ⇒ ${r ? 'ROUGE' : 'toujours vert'}`);
  }
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`${rouges === MUT.length ? '✅' : '❌'} --prouve : ${rouges}/${MUT.length} mutations attrapées`);
  if (rouges !== MUT.length) process.exitCode = 1;
}
