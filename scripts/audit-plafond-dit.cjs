#!/usr/bin/env node
// audit-plafond-dit (31 déc., Julien, ext. 5.822.3 : « Republication 1 sur 7 · Limite d'actions de l'heure atteinte sur ce compte ·
// reprend tout seul à 14:12 » — « pas normal… j'ai deux articles qui ont été republiés dans cette heure, il y a une erreur »).
// EXÉCUTÉ dans le VRAI background.js (`_fond-vm.cjs` : faux stockage à état) et le vrai vrm-ui.js. Aucune donnée réelle.
//  L1. Le cas mesuré : compte relié à VRM la veille (et compte Vinted de 3 j). La montée en douceur (10/20/35 par heure) est
//      RETIRÉE le 31 déc. (Julien : « 38 minutes pour une publication… c'est pas la durée que j'ai choisie… même pour les nouveaux,
//      même pour les nouveaux » ; `<montee-retiree-regle>`) : ce compte prend SA cadence pleine, 15 republications (45 places = 50 − 5),
//      comme un ancien. La 16ᵉ est refusée par SA cadence — et le refus DIT « 45/45 (ton réglage : 50/h, 5 gardées pour tes clics) ·
//      45 republication » (`limite`, texte, journal du robot), jamais « compte neuf » ; l'heure de reprise est celle de la 1re place + 1 h.
//  L2. Ce qui a pris les places : favoris (2 ou 3 écritures), republication, autre navigateur — nommés, places rendues ôtées.
//  L3. La prudence datée : un refus en prudence rend SON heure (la série attend et repart) et dit « prudence jusqu'à … ».
//  L4. La prudence posée par une version d'AVANT la relecture (5.821.3) sur le 403 de la suppression d'une annonce déjà partie
//      (403 JSON « Accès refusé », code 106, sans défi) est levée ; elle TIENT dans tous les autres cas (429, DataDome, autre
//      adresse, refus de la version d'aujourd'hui, prolongée, un autre refus depuis, carnet illisible).
//  L5. La carte de l'atelier (vrm-ui.js `gardeSerie` + `limiteDite`) et le journal du robot (rjPhrase/rjTexte) disent les chiffres,
//      en français et en anglais ; une attente sans `limite` garde l'ancienne phrase.
//  L6. Garde-fous intacts : 50/h, réserve 5, prudence 20/h, moitié 25 (autres navigateurs pas lus), 3 places par republication ;
//      la montée RETIRÉE (`MONTEE_RETIREE`, 31 déc.).
// `--src chemin` : une autre copie de background.js (le code d'avant : rouge) ; `AUDIT_UI` : une autre copie de vrm-ui.js.
// `--prouve` : chaque correctif défait dans une copie ⇒ au moins un rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), vm = require('vm');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..');
const F_BG = path.join(R, 'vinted-sync-extension', 'background.js');
const F_UI = process.env.AUDIT_UI || path.join(R, 'vinted-sync-extension', 'vrm-ui.js');
const argSrc = (() => { const i = process.argv.indexOf('--src'); return i > 0 ? path.resolve(process.argv[i + 1]) : F_BG; })();

const MUTATIONS = [
  ['bg', 'at = dernier >= t ? dernier + 1 : t;', 'at = t;'],   // deux réservations dans la même milliseconde ⇒ la place rendue mal nommée ⇒ rouge
  ['bg', 'const MONTEE_RETIREE = true;', 'const MONTEE_RETIREE = false;'],   // la montée remise ⇒ le compte neuf bridé ⇒ rouge
  ['bg', "    await noterSorteActions(uid, at, k, opts && opts.sorte);", ''],
  ['bg', "if (Number(p.statut) === 403 && await prudenceSuppressionAncienne(String(uid), p)) return null;", ''],
  ['bg', "if (!cause.ver || !versionPlusRecente(VERSION_SUPPRESSION_RELUE, cause.ver)) return false;", ''],
  ['bg', "if (Number(cause.st) !== 403 || rp.dd || rp.cf || !(cause.req && cause.req.c === '/api/v2/items/:n/delete')) return false;", ''],
  ['bg', "attendreMs: Math.max(1000, Number(c.resteMs) || 0), ...(lim ? { limite: lim } : {}), error: dite ?", "...(lim ? { limite: lim } : {}), error: dite ?"],
  ['ui', "...(at.limite && typeof at.limite === 'object' ? { limite: at.limite } : {})", ''],
];
if (process.argv.includes('--prouve')) {
  let rate = 0;
  MUTATIONS.forEach(([quel, a, b], i) => {
    const f0 = quel === 'ui' ? F_UI : argSrc, src = fs.readFileSync(f0, 'utf8');
    if (!src.includes(a)) { console.log(`❌ mutation ${i + 1} introuvable`); rate++; return; }
    const dest = path.join(os.tmpdir(), `plafond-dit-${i}-${process.pid}.js`);
    fs.writeFileSync(dest, src.split(a).join(b));
    const r = cp.spawnSync(process.execPath, [__filename, ...(quel === 'bg' ? ['--src', dest] : [])], { encoding: 'utf8', timeout: 300000, env: { ...process.env, ...(quel === 'ui' ? { AUDIT_UI: dest } : {}) } });
    try { fs.unlinkSync(dest); } catch (_) {}
    const rouge = r.status === 1 && /❌/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation ${i + 1} ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) { rate++; console.log((r.stdout || '').slice(-1200) + (r.stderr || '').slice(0, 800)); }
  });
  process.exit(rate ? 1 : 0);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? '  → ' + JSON.stringify(d).slice(0, 500) : '')); } };
const UID = '424242', H = 3600000;
const ACC = (relie) => ({ vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton', login: 'compte_banc', created_at: new Date(relie).toISOString() });

function monde({ relie = Date.now() - 400 * 864e5, vintedJours = null, store = {}, autres = { n: 0, toutes: [], nJour: 0, so: {} } } = {}) {
  const lignes = vintedJours == null ? {} : { [`harvest_${UID}_profile`]: { payload: { user: { created_at: new Date(Date.now() - vintedJours * 864e5).toISOString() } } } };
  const F = faireFond({ src: argSrc, lignes, connecte: UID, comptes: [ACC(relie)], store });
  const c = F.ctx;
  c.copieEnRetrait = async () => null; c.tourAvantEcriture = async () => null; c.permisGeste = async () => ({ ok: true });
  c.porteSolide = async () => null; c.secuRobotDit = async () => null; c.pauseCompteBloqueDit = async () => null; c.pauseVinted = async () => null;
  c.compteOuvertPour = async () => UID; c.compteConnecte = async () => UID; c.pauseVacancesVrm = async () => null;
  c.secuGeste = async () => null; c.secuRendre = async () => true; c.porteDiscretion = async () => null; c.noterGesteAuto = async () => {};
  c.abonnementCoupeExt = async () => false; c.restrictionCompteDit = async () => null;
  c.actionsAutresNavigateurs = async () => autres; c.autresPourPrendre = async () => autres;
  c.toutArreteDepuis = async () => 0; c.captchaEnCours = async () => 0;
  c.cadenceEffective = async () => ({ poses: [], favorisHeure: 15, actionsHeure: 50, applique: { actionsHeure: 50, favorisHeure: 15, reduite: false, par: [], reglage: { actionsHeure: 50, favorisHeure: 15 } } });
  c.publierActions = async () => true; c.publierJaugeMaintenant = async () => true;
  const robot = []; c.noterRobot = async (k, v) => { robot.push({ k, v }); };
  return { F, c, robot };
}
const garde = (c, sorte, n) => c.gardeStricte(UID, { vinted_user_id: UID, domain: 'www.vinted.fr' }, { reserve: 5, actions: n, recu: {}, sorte, secu: { sorte: sorte === 'republier' ? 'republication' : sorte, mode: 'serie' } });
const places = (F) => ((F.store.vrmActions || {})[UID] || []).filter((x) => Date.now() - x < H).length;
function ui(lang = 'fr') {
  const ctx = { console, setTimeout, clearTimeout, Intl, Date, Math }; ctx.globalThis = ctx; ctx.navigator = { language: lang === 'en' ? 'en-GB' : 'fr-FR' };
  ctx.localStorage = { getItem: (k) => (k === 'vrm_langue' ? lang : null), setItem() {} };
  vm.runInNewContext(fs.readFileSync(F_UI, 'utf8'), ctx);
  return ctx.VRM_UI;
}

(async () => {
  // ── L1 : le cas de Julien — « même pour les nouveaux » (31 déc.) ─────────────────────────────────────────────────
  {
    const { F, c, robot } = monde({ relie: Date.now() - 18 * H, vintedJours: 3 });
    const r1 = await garde(c, 'republier', 3);
    dit(r1 === null && places(F) === 3, 'L1a compte relié à VRM hier (Vinted : 3 j) : la 1re republication passe (3 places)', { r1, n: places(F) });
    let n1 = 1; for (let i = 0; i < 20; i++) { if ((await garde(c, 'republier', 3)) === null) n1++; else break; }
    dit(n1 === 15 && places(F) === 45, 'L1b … et ce compte de 3 j n’est PAS bridé : 15 republications (45 places = 50 − 5), comme un ancien — « même pour les nouveaux »', { n: n1, p: places(F) });
    const r2 = await garde(c, 'republier', 3);
    const l = r2 && r2.limite;
    dit(r2 && /^plafond/.test(r2.code) && l && l.n === 45 && l.max === 45 && l.k === 3 && l.cap === 50 && l.reserve === 5, 'L1c … la 16ᵉ est refusée par SA cadence : 45/45, ce geste en prend 3, réglage 50/h, réserve 5', r2 && { code: r2.code, l });
    dit(l && l.cause === null && !('montee' in l), 'L1d … et SA cause : son réglage (aucune cause « compte neuf », aucun palier de la semaine)', l);
    dit(l && l.so && l.so.republier === 45 && Object.keys(l.so).length === 1, 'L1e … et ce qui a pris les places : 45 republication', l && l.so);
    dit(r2 && /Limite de l’heure : 45\/45 \(ton réglage : 50\/h, 5 gardées pour tes clics\) · 45 republication/.test(String(r2.error || '')) && !/compte neuf|cette semaine/i.test(String(r2.error || '')), 'L1f … le texte le dit en mots (jamais « compte neuf »)', r2 && r2.error);
    dit(r2 && Number(r2.attendreMs) > 59 * 60000 && Number(r2.attendreMs) <= H, 'L1g … reprise quand la 1re place sort de l’heure (≈ 60 min)', r2 && r2.attendreMs);
    const f = robot.find((x) => x.k === 'plafond');
    dit(f && f.v.mx === '45' && f.v.cap === '50' && f.v.pq === 'reglage' && !('mt' in f.v) && f.v.so && f.v.so.republier === 45, 'L1h … le journal du robot garde chiffres, cause (son réglage), sortes', f);
    const G = vm.runInContext('GARDES_APP', c);
    const ph = f && G.rjPhrase({ id: 'x1', at: Date.now(), k: 'plafond', p: 'vinted', c: UID, v: f.v });
    const t = ph && c.rjEnTexte(ph, 'fr', Date.now());
    dit(/^Limite de l’heure : 45\/45 \(ton réglage : 50\/h\) · 45 republication · reprise à (?:(?:lun|mar|mer|jeu|ven|sam|dim)\. )?\d\d:\d\d$/.test(t || ''), 'L1j … journal (fr) : « Limite de l’heure : 45/45 (ton réglage : 50/h) · 45 republication · reprise à … »', t);
    const te = ph && c.rjEnTexte(ph, 'en', Date.now());
    dit(/^Hourly limit: 45\/45 \(your setting: 50\/h\) · 45 relist/i.test(te || '') && !/new to VRM|this week/i.test(te || ''), 'L1k … journal (en)', te);
    // Témoin : un compte relié il y a longtemps prend 45 places automatiques, la règle d'avant.
    const { F: F2, c: c2 } = monde();
    let n = 0; for (let i = 0; i < 20; i++) { if ((await garde(c2, 'republier', 3)) === null) n++; else break; }
    dit(n === 15 && places(F2) === 45, 'L1l témoin : un compte ancien prend 15 republications (45 places = 50 − 5)', { n, p: places(F2) });
    const r3 = await garde(c2, 'republier', 3);
    dit(r3 && r3.limite && r3.limite.cause === null && /ton réglage : 50\/h, 5 gardées pour tes clics\) · 45 republication/.test(r3.error || ''), 'L1m … son refus dit « 45/45 (ton réglage : 50/h, 5 gardées pour tes clics) · 45 republication »', r3 && r3.error);
  }
  // ── L2 : ce qui a pris les places ───────────────────────────────────────────────────────────────────────────────
  {
    const { F, c } = monde({ autres: { n: 4, toutes: [Date.now() - 60000, Date.now() - 60000, Date.now() - 50000, Date.now() - 40000], nJour: 4, so: {} } });
    for (let i = 0; i < 4; i++) await garde(c, 'favori', 3);
    const recu = {}; await c.gardeStricte(UID, { vinted_user_id: UID, domain: 'www.vinted.fr' }, { reserve: 5, actions: 3, recu, sorte: 'favori', secu: { sorte: 'favori', mode: 'serie' } });
    await c.rendreActions(UID, recu.at, 1);   // un favori sans offre : la place de l'offre rendue
    let r = null; for (let i = 0; i < 20 && !r; i++) r = await garde(c, 'republier', 3);
    const so = r && r.limite && r.limite.so;
    dit(so && so.favori === 14 && so.republier === 27 && so.ailleurs === 4, 'L2a les places nommées : 14 favoris (une rendue), 27 republication, 4 autre navigateur', so);
    dit(r && r.limite && r.limite.n === 45 && r.limite.max === 45 && /Limite de l’heure : 45\/45 \(ton réglage : 50\/h, 5 gardées pour tes clics\) · 27 republication, 14 favoris, 4 autre navigateur/.test(r.error || ''), 'L2b … dit « 45/45 (ton réglage : 50/h, 5 gardées pour tes clics) · 27 republication, 14 favoris, 4 autre navigateur »', r && r.error);
    dit(places(F) === 41, 'L2c les places de CE navigateur : 41 (rien de plus compté)', places(F));
  }
  {
    // L2e : l'horloge ARRÊTÉE — toutes les réservations tombent dans la même milliseconde (31 déc., CI : 15 favoris / 26 republication, un passage sur deux).
    const T = Date.now(), { F, c } = monde();
    c.Date = class extends Date { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } };
    const recu = {}; await c.gardeStricte(UID, { vinted_user_id: UID, domain: 'www.vinted.fr' }, { reserve: 5, actions: 3, recu, sorte: 'favori', secu: { sorte: 'favori', mode: 'serie' } });
    const recu2 = {}; await c.gardeStricte(UID, { vinted_user_id: UID, domain: 'www.vinted.fr' }, { reserve: 5, actions: 3, recu: recu2, sorte: 'republier', secu: { sorte: 'republication', mode: 'serie' } });
    await c.rendreActions(UID, recu.at, 1);
    const l = F.store.vrmActions[UID], so = await c.sortesDesPlaces(UID, l, null);
    dit(recu.at !== recu2.at && l.length === 5 && so.favori === 2 && so.republier === 3, 'L2e deux gestes dans la même milliseconde : chacun son instant, la place rendue est celle du favori (2 et 3)', { a: recu.at, b: recu2.at, l: l.length, so });
  }
  // ── L3 : prudence datée ─────────────────────────────────────────────────────────────────────────────────────────
  {
    const t = Date.now();
    const store = { vrmPrudence: { [UID]: { depuis: t - 2 * H, jusqua: t + 22 * H, statut: 429, quoi: 'api' } } };
    const { c } = monde({ store });
    let n = 0; for (let i = 0; i < 10; i++) { if ((await garde(c, 'republier', 3)) === null) n++; else break; }
    const r = await garde(c, 'republier', 3);
    dit(n === 6, 'L3a prudence (un vrai 429) : 6 republications (18 places sur 20)', n);
    dit(r && r.code === 'prudence' && Number(r.attendreMs) > 0, 'L3b … le refus rend SON heure (la série attend et repart seule)', r && { code: r.code, attendreMs: r.attendreMs });
    dit(r && r.limite && r.limite.cause === 'prudence' && /Limite de l’heure : 18\/20, ce geste en prend 3 \(prudence jusqu’à .+ après un refus de Vinted, 5 gardées pour tes clics\) · 18 republication/.test(r.error || ''), 'L3c … et dit « 18/20 (prudence jusqu’à … après un refus de Vinted) »', r && r.error);
  }
  // ── L4 : la prudence d'un 403 de suppression d'avant la relecture ─────────────────────────────────────────────────
  {
    const t = Date.now(), d = t - 3 * H;
    const refus = (o = {}) => Object.assign({ at: d + 3, st: 403, uid: UID, ver: '5.821.3', famille: 'api', origine: 'page', req: { m: 'POST', h: 'www', c: '/api/v2/items/:n/delete' }, rep: { ct: 'json', dd: false, cf: false, ra: false, code: '106', message: 'Accès refusé' } }, o);
    const cas = async (nom, p, l, leve) => {
      const store = { vrmPrudence: { [UID]: Object.assign({ depuis: d, jusqua: d + 24 * H, statut: 403, quoi: 'api' }, p) }, vrmRefusVinted: l };
      const { F, c } = monde({ store });
      const pr = await c.prudenceDe(UID);
      await new Promise((ok2) => setTimeout(ok2, 30));
      const reste = !!(F.store.vrmPrudence && F.store.vrmPrudence[UID]);
      dit(leve ? pr === null && !reste : pr && reste, `L4 ${nom} ⇒ ${leve ? 'levée' : 'TIENT'}`, { pr, reste });
      if (leve) { let n = 0; for (let i = 0; i < 20; i++) { if ((await garde(c, 'republier', 3)) === null) n++; else break; } dit(n === 15, 'L4 … puis le plafond normal (45 places)', n); }
    };
    await cas('a 403 « Accès refusé » sur la suppression, version 5.821.3', {}, [refus()], true);
    await cas('b le même 403 noté par la version d’aujourd’hui (relue, toujours en ligne)', {}, [refus({ ver: '5.822.3' })], false);
    await cas('c un 429', { statut: 429 }, [refus({ st: 429 })], false);
    await cas('d un 403 DataDome', {}, [refus({ rep: { ct: 'html', dd: true, cf: false } })], false);
    await cas('e un 403 sur une autre adresse', {}, [refus({ req: { m: 'POST', h: 'www', c: '/api/v2/item_upload/drafts' } })], false);
    await cas('f prolongée par un autre refus', { jusqua: d + 26 * H }, [refus()], false);
    await cas('g un autre refus depuis', {}, [refus(), refus({ at: d + H, req: { m: 'GET', h: 'www', c: '/api/v2/wardrobe/:n/items' } })], false);
    await cas('h refus pas noté (carnet vide)', {}, [], false);
    await cas('i refus d’un autre compte', {}, [refus({ uid: '999' })], false);
  }
  // ── L5 : la carte de l'atelier ──────────────────────────────────────────────────────────────────────────────────
  {
    const t = Date.now();
    const { c: cb0 } = monde();
    const cb = { limiteRangee: (x) => (typeof cb0.limiteRangee === 'function' ? cb0.limiteRangee(x) : x) };   // (le code d'avant : absente, le banc rapporte)
    // la limite telle que le fond la range avec l'attente de la série (`limiteRangee` : nombres, codes, la phrase dans les 5 langues)
    // (31 déc.) la cause « montee » n'est plus jamais produite (montée retirée) : la carte se juge sur SA cadence.
    const lim = cb.limiteRangee({ n: 44, max: 45, k: 3, cap: 50, reserve: 5, cause: null, so: { republier: 42, favori: 2 } });
    const a = (l) => ({ etat: 'cours', ids: ['11', '12'], paires: { 11: { etape: 'fait' } }, prochain: t + 24 * 60000, attente: { code: 'plafond', jusqua: t + 24 * 60000, ...(l ? { limite: l } : {}) } });
    const U = ui('fr');
    const v = U.serieVoix(a(lim));
    dit(/^Limite de l’heure : 44\/45, ce geste en prend 3 \(ton réglage : 50\/h, 5 gardées pour tes clics\) · 42 republication, 2 favoris Reprend tout seul/.test(v.phrase), 'L5a la carte dit les chiffres, la cause (SON réglage), ce qui a pris les places', v.phrase);
    const v0 = U.serieVoix(a(null));
    dit(/^Limite d’actions de l’heure atteinte sur ce compte\./.test(v0.phrase), 'L5b sans `limite` (une attente d’avant) : la phrase d’avant', v0.phrase);
    const Ue = ui('en');
    const ve = Ue.limiteDite ? Ue.limiteDite(lim) : '';
    dit(/^Hourly limit: 44\/45, this action needs 3 \(your setting: 50\/h, 5 kept for your taps\) · 42 relist, 2 favourites$/.test(ve), 'L5c en anglais', ve);
    const vp = U.limiteDite ? U.limiteDite(cb.limiteRangee({ n: 18, max: 20, k: 3, cap: 50, reserve: 5, cause: 'prudence', prudence: t + 5 * H, so: { republier: 12, favori: 6, ailleurs: 2, bidon: 4 } })) : '';
    // Fin à t + 5 h : après minuit (heure de l'appareil), l'heure porte son jour (« ven. 03:02 ») — sinon elle ne le porte jamais.
    const jourDe = (x) => new Date(x).toLocaleDateString('fr-FR'), autreJour = jourDe(t) !== jourDe(t + 5 * H);
    dit((autreJour ? /prudence jusqu’à [a-zé]{3}\. \d\d:\d\d après/ : /prudence jusqu’à \d\d:\d\d après/).test(vp) && /^Limite de l’heure : 18\/20, ce geste en prend 3 \(prudence jusqu’à (?:[a-zé]{3}\. )?\d\d:\d\d après un refus de Vinted, 5 gardées pour tes clics\) · 12 republication, 6 favoris, 2 autre navigateur$/.test(vp), 'L5d prudence + sortes (une sorte inconnue écartée)', vp);
    const ld = cb.limiteRangee({ n: 44, max: 45, k: 3, cap: 50, reserve: 5, cause: null, so: { republier: 42, favori: 2 } });
    dit(ld && ld.t && ['fr', 'en', 'es', 'it', 'de'].every((g) => typeof ld.t[g] === 'string' && /44\/45/.test(ld.t[g]) && !/rj\.|\{/.test(ld.t[g])), 'L5e la phrase rangée dans les 5 langues, sans clé ni trou', ld && ld.t);
  }
  // ── L6 : garde-fous ─────────────────────────────────────────────────────────────────────────────────────────────
  {
    const { c } = monde();
    const g = vm.runInContext('({ a: ACTIONS_MAX_HEURE, r: RESERVE_GESTES, p: PRUDENCE_ACTIONS_HEURE, s: ACTIONS_SANS_AUTRES, mr: typeof MONTEE_RETIREE === "undefined" ? null : MONTEE_RETIREE, pm: plafondMontee(Date.now() - 3 * 864e5, Date.now()) })', c);
    dit(g.a === 50 && g.r === 5 && g.p === 20 && g.s === 25, 'L6 50/h, réserve 5, prudence 20/h, moitié 25 : inchangés', g);
    dit(g.mr === true && g.pm === null, 'L6b la montée en douceur RETIRÉE (31 déc., « même pour les nouveaux ») : un compte de 3 j n’a aucun palier', g);
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ banc en erreur : ' + (e && e.stack || e)); process.exit(1); });
