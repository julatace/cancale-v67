// ════════════════════════════════════════════════════════════════════════════
//  LE PANNEAU NE MENT PAS (27 déc., ext. 5.813 — audit critique du panneau) — dix défauts, chacun EXÉCUTÉ :
//   P1 un compte jamais lu : « — », jamais 0 ni « Rien à faire »       P2 « Rien à faire » exige ventes, messages, offres ET retraits lus
//   P3 les ventes lues jusqu'à 300 par parts ; un jour pas lu ≠ 0      P4 les non lus de TOUTE la boîte, le même nombre après « Voir plus »
//   P5 au-delà de 10 prêts, « Imprimer » prend d'abord les pas imprimés P6 (31 déc.) le bénéfice de CE compte seul, celui de tous les comptes ni lu ni montré ; à 9,99 € : ni CA ni bénéfice
//   P7 le Stock a toutes les annonces en vente au-delà de 300           P8 une lecture ratée se dit, jamais « Lecture… » sans fin
//   P9 une perte s'écrit « −15 € », jamais « — »                       P10 un mot tapé et un refus ne se perdent pas
//  Le vrai background.js (scripts/_fond-vm.cjs), le vrai dessin de l'Accueil, et les vraies fonctions de vrm-badge.js (extraites, exécutées).
//  Données INVENTÉES. §6.1 : `--ext <dossier>` = l'extension d'avant ⇒ rouge ; `--mutation` : chaque règle réaffaiblie ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const args = process.argv.slice(2), iE = args.indexOf('--ext');
const EXT = iE >= 0 ? path.resolve(args[iE + 1]) : path.join(__dirname, '..', 'vinted-sync-extension');
const M = {
  p1: ['vrm-badge.js', "if (l[k] && !l[k].lu) l[k] = null;", ''],
  p2: ['vrm-badge.js', "!!vl && !!offresL && nonLus != null && relais !== null", '!!vl'],
  p3: ['background.js', 'VENTES_LUES_MAX = 300', 'VENTES_LUES_MAX = 100'],
  p3b: ['vrm-accueil.js', 'if (j.d.getTime() < lim) j.n = null;', ''],
  p4: ['background.js', 'messages.nonlus = ici + (reste || 0);', 'messages.nonlus = ici;'],
  p5: ['vrm-badge.js', '(neufs.length ? neufs : ', '(false ? neufs : '],
  p5b: ['background.js', 'o[k] = t;\n', 'void t;\n'],
  // 31 déc. <un-compte-regle> : relire/rendre le bénéfice de tous les comptes ⇒ rouge ; un âge (« Recalculer ») sur celui de CE compte ⇒ rouge.
  p6: ['background.js', 'return { ok: true, ia: await iaOffertesReste(), benefice: null };', "return { ok: true, ia: await iaOffertesReste(), benefice: await lireMain(['vrm_benefice_jours']).catch(() => null) };"],
  p6b: ['vrm-badge.js', 'auMoins: coupee || fen.some((x) => x.vf === null), compte: true };', "auMoins: coupee || fen.some((x) => x.vf === null), compte: true, dit: 'calculé il y a 9 j' };"],
  p7: ['background.js', 'if (toutes.length > CARTE_TOUTES_MAX) annonces.enVente', 'if (false) annonces.enVente'],
  p8: ['vrm-badge.js', "lu ? 'ir9_passu' : 'ir9_lecture'", "'ir9_lecture'"],
  p8b: ['vrm-badge.js', 'srvVue = { ko: true }', 'void 0'],
  p9: ['vrm-badge.js', "(d > 0 ? '+' : '−') + eurosL(Math.abs(d))", 'eurosL(d)'],
  p10: ['vrm-badge.js', "gb9.tape = String(c.value || '').slice(0, 60);", ''],
  p11: ['vrm-badge.js', "const pasParti = m.k === 'atoi' && d.etat !== 'incertain' && !!d.texte;", 'const pasParti = false;'],
};
if (args.includes('--mutation')) {
  let rates = 0;
  for (const [k, [f, a, b]] of Object.entries(M)) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'panneau-vrai-'));
    try {
      for (const x of fs.readdirSync(EXT)) if (/\.js$/.test(x)) fs.symlinkSync(path.join(EXT, x), path.join(d, x));
      const s = fs.readFileSync(path.join(EXT, f), 'utf8'); if (s.split(a).length !== 2) { console.log(`❌ ${k} : règle introuvable`); rates++; continue; }
      fs.unlinkSync(path.join(d, f)); fs.writeFileSync(path.join(d, f), s.replace(a, () => b));
      let rouge = false; try { execFileSync(process.execPath, [__filename, '--ext', d], { stdio: 'pipe', timeout: 120000 }); } catch (e) { rouge = e.status === 1; }
      console.log(`${rouge ? '✅' : '❌'} mutation ${k} ${rouge ? '⇒ rouge' : 'passe ENCORE'}`); if (!rouge) rates++;
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  }
  process.exit(rates ? 1 : 0);
}
const lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8'), VB = lire('vrm-badge.js');
const { faireFond } = require('./_fond-vm.cjs');
let ok = 0, ko = 0; const dit = (b, q, d) => { b ? ok++ : ko++; console.log(`  ${b ? '✅' : '❌'} ${q}${b || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 300)}`); };
const essai = async (q, f) => { try { await f(); } catch (e) { dit(false, q, String(e && e.message || e)); } };
const T = Date.now(), J = 864e5, iso = (t) => new Date(t).toISOString(), clef = (t) => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
const ON = { tab: { id: 7, url: 'https://www.vinted.fr/catalog' } };
const monde = (lignes, x = {}) => { const f = faireFond({ src: path.join(EXT, 'background.js'), connecte: '111', lignes, store: x.store || {}, comptes: [{ vinted_user_id: '111', login: 'shop', domain: 'www.vinted.fr' }], ...(x.lectureKO ? { lectureKO: x.lectureKO } : {}) }); f.ctx.compteConnecte = async () => '111'; f.ctx.retourSurVinted = async () => ({ ok: true }); return f; };
const listes = (f, nMsg) => f.envoyer({ from: 'vrm-badge', action: 'carteListes', ...(nMsg ? { nMsg } : {}) }, ON);
// Une fonction (ou une constante) du panneau, prise telle quelle dans sa source : de son début à la fin de SON bloc.
function bloc(debut) {
  const i = VB.indexOf(debut); if (i < 0) return '';
  if (/^(?:const|let) /.test(debut)) { const l = VB.indexOf('\n', i); return VB.slice(i, l); }
  const fin = VB.indexOf('\n  }\n', i), l1 = VB.indexOf('\n', i); if (/\}\s*$/.test(VB.slice(i, l1))) return VB.slice(i, l1);
  // Une fonction de deux ou trois lignes fermée sur sa dernière ligne (« …; } ») : elle s'arrête avant la déclaration suivante du même niveau.
  const r = /\n  (?!\}\n)\S/g; r.lastIndex = l1; const m = r.exec(VB); if (m && m.index < fin && /\}\s*$/.test(VB.slice(i, m.index))) return VB.slice(i, m.index);
  return VB.slice(i, fin + 4);
}
const TU = (k, v) => k + (v ? JSON.stringify(v) : ''), esc = (x) => String(x ?? '');
globalThis.VRM_ACCUEIL = undefined; (0, eval)(lire('vrm-ui.js')); (0, eval)(lire('vrm-accueil.js'));
const A = globalThis.VRM_ACCUEIL;
// La VRAIE page d'Accueil du panneau (accueilHtml), ses lectures servies ; ce qu'elle demande à côté est vide.
function accueil(L, { achats = null, chiffres = null, plan = 'extension', jours = 7, deja = {} } = {}) {
  const src = [bloc('function vrmALire('), bloc('const imprimable = '), bloc('const lotImp9 = '), bloc('function lues9('), bloc('const lectureLue9 = '), bloc('function stockCalc9('), bloc('const jourP9 = '), bloc('function ventesJour9('), bloc('function benef9('), bloc('function somme9('), bloc('const horsPro9 = '), bloc('function vendu9('), bloc('const eurV9 = '), bloc('const caV9 = '), bloc('const un9 = '), bloc('const nV9 = '), bloc('function venduTete9('), bloc('const heroVendu9 = '), bloc('const AC9_ROUTE = '), bloc('const compteAllumee17 = '), bloc('function nAllumees17('), bloc('const ditAllumees17 = '), bloc('function accueilHtml(')].join('\n');
  const rien = "''", vides = ['restrictionsAccueilHtml', 'revenusHtml31', 'aussiIciHtml6', 'miniIciHtml6', 'progVerifHtml', 'moderationHtml', 'premiersPasHtml', 'numProposesHtml', 'lundiHtml6', 'refusAccueil9', 'barre9', 'offreAccueilHtml', 'noteAccueilHtml', 'etqDit9', 'accueilEtatHtml', 'retraitsTableHtml', 'boutonImp6', 'transpHtml6', 'vig9', 'vignette', 'deposeTxt7'];
  let d = null; const PG = { page: (x) => { d = x.d; return A.page(x); }, CSS_PAGE: '' };
  const f = new Function('listes', 'achatsV', 'chiffres9', 'offre', 'accJours9', 'dejaImp9', 'TU', 'esc', 'PG0', `const LOC6 = () => 'fr-FR', nomPage6 = String, LISTES = false; let calcKo9 = 0; ${vides.map((v) => `const ${v} = () => ${rien};`).join('')}
    const globalThis = { VRM_ACCUEIL: PG0, VRM_OFFRES: {} }, offreE = () => offre, toutPlan = (p) => p === 'pro' || p === 'illimite', proPlan = (p) => p === 'pro' || p === 'illimite' || p === 'solo', tel10 = () => false, chargerAchats = () => {}, lireChiffres9 = () => {}, achatsAt = Date.now(), autoItems6 = () => [], etatIaR9 = () => ({ on: null }), bmLu = () => null, compte8 = () => 0, acheteursAccueil9 = () => [], pageMontree6 = () => true, LANGUE_P = () => 'fr-FR',
      NOM_OFFRE = {}, PAGES6 = {}, ETAT_V6 = { pas_su: ['x'] }, eurosL = String, euroTxt = String, depuis = String, impEnVol = false, impEtat = null, calcVol9 = false; const etat = {};
    ${src}\n return accueilHtml({ plateforme: 'vinted', site: {} });`);
  const html = f(L, achats, chiffres, { etat: 'lu', plan, droits: {} }, jours, deja, TU, esc, PG); return { html, d };
}
const LU = { compte: '111', ok: true, groupes: [{ id: '111', lecture: { etat: 'lu', at: T }, achats: [] }] };
const vente = (i, x = {}) => Object.assign({ transaction_id: 900000 + i, conversation_id: 7000 + i, title: 'Article ' + i, price: { amount: '40' }, date: iso(T - i * J / 4), status: 'Commande finalisée', transaction_user_status: 'completed' }, x);
const VIDES = { listings: { type: 'listings', capturedAt: iso(T - 6e5), nItems: 0, payload: { items: [] } }, sold: { type: 'orders_sold', capturedAt: iso(T - 6e4), nItems: 0, payload: { my_orders: [] } }, inbox: { type: 'inbox', capturedAt: iso(T - 6e4), payload: { conversations: [] } } };
const base = (x) => Object.assign({ main: { vinted_annonce_numeros: {} }, vinted_listing_dates: {}, harvest_111_listings: VIDES.listings, harvest_111_orders_sold: VIDES.sold, harvest_111_inbox: VIDES.inbox }, x);
(async () => {
  await essai('P1', async () => {
    const r = await listes(monde({ main: {} })), p = accueil(r, { achats: LU }), n = p.d.nombres;
    dit([n.ventesJour, n.aExpedier, n.nonLus, n.enVente, n.offres].every((x) => x === null), 'P1 · compte jamais lu : les cinq nombres sont « — »', n);
    dit(!/mz_rien_a_faire|mz_aucune_vente/.test(p.html) && /mz_pas_lu/.test(p.html), 'P1 · ni « Rien à faire », ni « Aucune vente » : « pas encore lu »');
    const v = accueil(await listes(monde(base({}))), { achats: LU });
    dit(v.d.nombres.ventesJour === 0 && /mz_rien_a_faire/.test(v.html), 'P1 · un compte LU et vide dit bien 0 et « Rien à faire »', v.d.nombres);
  });
  await essai('P2', async () => {
    const r = await listes(monde(base({}))), p = accueil(r, { achats: { ok: false } });
    dit(p.d.nombres.aRetirer === null && !/mz_rien_a_faire/.test(p.html), 'P2 · achats pas lus : jamais « Rien à faire »', p.d.afaire);
    const e = accueil(r, { achats: { ok: true, groupes: [{ id: '111', lecture: { etat: 'en-cours', avant: 'jamais' }, achats: [] }] } });
    dit(e.d.nombres.aRetirer === null, 'P2 · une première lecture en cours n’est pas « 0 à retirer »', e.d.nombres.aRetirer);
  });
  await essai('P3', async () => {
    const f = monde(base({ harvest_111_orders_sold: { type: 'orders_sold', capturedAt: iso(T - 6e4), nItems: 2073, payload: { my_orders: Array.from({ length: 400 }, (_, i) => vente(i)) } } }));
    const r = await listes(f), l = r.ventes.liste; dit(l.length === 300 && new Set(l.map((x) => x.tx)).size === 300 && r.ventes.partiel === true && r.ventes.total === 2073, 'P3 · 300 ventes lues, chacune une fois, le total et « partiel » dits', { n: l.length });
    const cles = f.j && (f.j.sb || f.j.base || []); void cles;
    const pj = A.parJour({ liste: l.slice(0, 40), total: 2073 }, 30, T), pas = pj.jours.filter((j) => j.n === null).length;
    dit(pj.auMoins && pas >= 18 && pj.jours.slice(-9).every((j) => j.n > 0), 'P3 · les jours d’avant la plus vieille vente lue : « pas lus », jamais 0', pj.jours.map((j) => j.n));
    const pt = A.parJour({ liste: l, total: 2073 }, 30, T); dit(!pt.auMoins && pt.jours.every((j) => j.n > 0), 'P3 · avec les 300, les 30 jours sont complets', pt.jours.map((j) => j.n));
  });
  await essai('P4', async () => {
    const cv = Array.from({ length: 300 }, (_, i) => ({ id: 5000 + i, description: 'x', unread: i % 3 === 0, updated_at: iso(T - i * 36e5), opposite_user: { id: 1 + i, login: 'a' } })), ar = Array.from({ length: 130 }, (_, i) => ({ id: 9000 + i, unread: i % 10 === 0, updated_at: iso(T - (300 + i) * 36e5) }));
    const L = base({ harvest_111_inbox: { type: 'inbox', capturedAt: iso(T - 6e4), payload: { conversations: cv } }, harvest_111_inbox_archive: { type: 'inbox_archive', capturedAt: iso(T - 6e4), conversations: ar } });
    const f = monde(L), a = await listes(f), b = await listes(f, 200), c = await listes(f, 500);
    dit([a, b, c].every((x) => x.messages.nonlus === 113 && !x.messages.nonlusAuMoins), 'P4 · 113 non lus (boîte et archive), avant et après « Voir plus »', [a, b, c].map((x) => x.messages.nonlus));
    dit(accueil(a, { achats: LU }).d.nombres.nonLus === 113, 'P4 · l’Accueil dit le même nombre');
    const g = monde(L); g.ctx.sbGet = ((s) => async (q) => (/u100:/.test(q) ? null : s(q)))(g.ctx.sbGet); const k = await listes(g);
    dit(k.messages.nonlusAuMoins === true && k.messages.nonlus === 34 && /34\+/.test(accueil(k, { achats: LU }).html), 'P4 · la suite pas lue : « 34+ », jamais 34 tout court', { n: k.messages.nonlus, am: k.messages.nonlusAuMoins });
  });
  await essai('P5', async () => {
    const V = Array.from({ length: 24 }, (_, i) => ({ tx: String(600 + i), etat: 'a_expedier', bordereau: true, date: T - i * 1000, titre: 'a' })), L = { plateforme: 'vinted', ventes: { lu: T, total: 24, liste: V, comptes: { sans_bord: 0, bord_pret: 24 } }, messages: { lu: T, liste: [] }, annonces: { lu: T, statuts: { en_vente: 0 }, toutes: [] }, offres: [] };
    const lot = (deja) => (/data-imprimer-n="([^"]*)"/.exec(accueil(L, { achats: LU, deja }).html) || [])[1].split(',');
    const un = lot({}), deux = lot(Object.fromEntries(un.map((t) => [t, T]))), trois = lot(Object.fromEntries(V.map((x, i) => [x.tx, i < 20 ? T : T - 5000])));
    dit(un.length === 20 && deux.length === 4 && !deux.some((t) => un.includes(t)), 'P5 · 24 prêts : les 20 premiers, puis les 4 autres', { un, deux });
    dit(trois.length === 20 && ['620', '621', '622', '623'].every((t) => trois.includes(t)), 'P5 · tous imprimés : encore imprimables, les plus anciens d’abord', trois);
    const f = monde({ main: {} }); let pg = ''; f.ctx.chrome.runtime.id = 'vrm'; f.ctx.chrome.tabs.create = async (o) => { pg = o.url; return { id: 9 }; }; const o = await f.envoyer({ from: 'vrm-badge', action: 'imprimerOuvrir', txs: ['601'] }, ON); await f.envoyer({ from: 'vrm-imprimer', id: pg.split('?t=')[1], quoi: 'fait', txs: ['601', '999'] }, { id: 'vrm', url: pg, tab: { id: 9, url: pg } }); if (!o || !o.ok) console.log('    ', JSON.stringify(o)); await new Promise((r) => setTimeout(r, 30));
    const g = await f.ctx.chrome.storage.local.get('vrmBordImprimes'); dit(g && g.vrmBordImprimes && g.vrmBordImprimes['601'] > 0 && !g.vrmBordImprimes['999'], 'P5 · un bordereau imprimé est noté (jamais un qui n’est pas de la demande) sur cet ordinateur', g);
  });
  await essai('P6', async () => {
    const jours = {}; for (let i = 20; i < 50; i++) jours[clef(T - i * J)] = [2, 10000, 0, 2, 4000, 10000, 0, 0];
    const F = (plan, at, dates, main = {}) => { const f = monde(base({ main: { vrm_benefice_jours: { v: 4, at, jours, encours: {} }, ...main }, harvest_111_orders_sold: { type: 'orders_sold', capturedAt: iso(T), nItems: dates.length, payload: { my_orders: dates.map((d, i) => vente(i, { date: iso(d) })) } } })); f.ctx.offrePanneau = async () => ({ etat: 'lu', plan }); f.ctx.iaOffertesReste = async () => null; return f.ctx.accueilChiffres(); };
    // 31 déc. (Julien : « dans l'extension où le compte Vinted est connecté, il n'y ait vraiment que les gens du compte Vinted connecté. Pas
    //   les autres. ») <un-compte-regle> : le bénéfice publié par l'app (`vrm_benefice_jours`, TOUS les comptes) n'est plus ni lu ni rendu ;
    //   l'Accueil montre celui de CE compte (SES ventes lues, `benef9`), sans âge ni « Recalculer ». Remplace l'âge du bénéfice d'avant.
    const lusB = [], fB = monde(base({ main: { vrm_benefice_jours: { v: 4, at: T - 20 * J, jours, encours: {} } } })); fB.ctx.offrePanneau = async () => ({ etat: 'lu', plan: 'pro' }); fB.ctx.iaOffertesReste = async () => null;
    { const sb = fB.ctx.sbGet, lm = fB.ctx.lireMain; fB.ctx.sbGet = async (u, ...x) => { lusB.push(String(u)); return sb(u, ...x); }; fB.ctx.lireMain = async (k, ...x) => { lusB.push('main:' + [].concat(k).join()); return lm(k, ...x); }; }
    const a = await fB.ctx.accueilChiffres();
    dit(a && a.ok && !a.benefice && !lusB.some((u) => /benefice/.test(u)), 'P6 · le bénéfice de tous les comptes n’est ni lu ni rendu au panneau', { a, lusB });
    const L = await listes(monde(base({}))), h9 = accueil(L, { achats: LU, chiffres: a, plan: 'pro' });
    dit(/data-mz-pro="benefice"/.test(h9.html) && h9.d.chiffres.benefice && h9.d.chiffres.benefice.compte === true && !/data-mz-age|data-mz-calculer|portee_tous/.test(h9.html), 'P6 · l’Accueil : le bénéfice de CE compte, sans âge ni « Recalculer » ni « Tous tes comptes »', h9.d.chiffres.benefice);
    const bas = await F('extension', T, [T]); dit(bas.ok && !('benefice' in bas) && !/data-mz-pro|data-mz-age/.test(accueil(L, { achats: LU, chiffres: bas }).html), 'P6 · à 9,99 € : ni chiffre d’affaires ni bénéfice', bas);
  });
  await essai('P7', async () => {
    const an = Array.from({ length: 420 }, (_, i) => ({ id: 110000 + i, title: 'A' + i, price: { amount: '50' }, is_closed: i < 80, item_closing_action: i < 80 ? 'sold' : null, is_hidden: false, is_draft: false, description: 'd'.repeat(50) }));
    const r = await listes(monde(base({ harvest_111_listings: { type: 'listings', capturedAt: iso(T - 6e5), nItems: 420, payload: { items: an } } }))), p = accueil(r, { achats: LU, plan: 'pro' });
    dit(p.d.nombres.enVente === 340 && p.d.chiffres.stock && p.d.chiffres.stock.n === 340, 'P7 · 340 en vente : le Stock en a 340 aussi', { ann: p.d.nombres.enVente, stock: p.d.chiffres.stock && p.d.chiffres.stock.n });
    globalThis.VRM_GESTION = undefined; for (const x of ['vrm-gestion-mots.js', 'vrm-gestion-regles.js', 'vrm-gestion.js']) (0, eval)(lire(x));
    const h = globalThis.VRM_GESTION.page('stock', { listes: () => r, rendre() {}, demander() {}, etroit: () => false, stock: () => null, semaine: () => null }); dit(/340/.test(h) && !/>300</.test(h), 'P7 · la page Stock : 340');
  });
  await essai('P8', async () => {
    const S = bloc('const dit = (on'), D = S && new Function('TU', S + '\nreturn dit;')((k) => k);
    dit(D && D(null, true) === 'ir9_passu' && D(null, false) === 'ir9_lecture' && D(false, true) === 'ir9_eteinte', 'P8 · Activité : lu mais pas su ⇒ « Pas lu », pas « Lecture… »');
    const sonde = (nom, v) => new Function('rep', `let ${v}Vue = null, ${v}EnVol = false, ${v}Lu = 0, n = 0; const rendre = () => { n++; }, chrome = { runtime: { sendMessage: (m, cb) => cb(rep) } }; ${bloc('function ' + nom + '(')}\n ${nom}(true); return { vue: ${v}Vue, n };`);
    for (const [nom, v, q] of [['lireServeur', 'srv', 'Mode ordinateur'], ['lireTiers', 'tt', 'Achats d’un autre outil']]) { const r = sonde(nom, v)({ ok: false }); dit(r.vue && r.vue.ko === true && r.n === 1, `P8 · ${q} : un échec se dessine`, r); }
    const f = new Function('TU', 'esc', 'pq7', 'srvVue', `let srvMinuteur = 1, srvEnVol = false; const lireServeur = () => {}, srvDuree = String; ${bloc('function serveurHtml(')}\n return serveurHtml();`)(TU, esc, () => '', { ko: true });
    dit(/ir9_passu/.test(f) && !/os_lecture|os_off/.test(f) && /data-os-basculer="allumer" disabled/.test(f), 'P8 · Mode ordinateur pas lu : dit, et le bouton attend');
  });
  await essai('P9', async () => {
    const e = new Function(bloc('const eurosL = ') + '\n' + bloc('const ecart5 = ') + '\nreturn (a, b) => { const r = ecart5(a, b); return r == null ? r : r.replace(/\\s/g, " "); };')();
    dit(e(40, 55) === '−15 €' && e(40, 25) === '+15 €' && e(40, 40) === '0 €' && e(40, 0) === null, 'P9 · perte « −15 € », gain « +15 € », zéro « 0 € », achat pas su ⇒ rien', [e(40, 55), e(40, 25), e(40, 40), e(40, 0)]);
  });
  await essai('P10', async () => {
    const h = A.etiquette.mots({ reglage: { coupees: [], moins: [], plus: [] }, familles: [], tape: 'pas "avant" lundi' }, { TU, esc: globalThis.VRM_UI.esc }); dit(/value="pas &quot;avant&quot; lundi"/.test(h), 'P10 · le mot tapé revient après un rendu', h.slice(-300));
    const i = VB.indexOf("carte.addEventListener('input', (ev) => { const c = ev.target && ev.target.closest ? ev.target.closest('[data-gb-champ]')"), l = i < 0 ? '' : VB.slice(i, VB.indexOf('\n', i)); let g = null;
    if (l) g = new Function(`let gb9 = {}, F = null; const carte = { addEventListener: (_, f) => { F = f; } }; ${l}\n F({ target: { closest: () => ({ value: 'attendre' }) } }); return gb9;`)(); dit(g && g.tape === 'attendre', 'P10 · ce qu’il tape est retenu', g);
    dit(/iaJournalEffacer[\s\S]{0,300}iaJ9Ko = (?:\(r && r\.raison\)|raisonIci\(r\) \|\| TU\()/.test(VB) && /data-ij-ko/.test(VB) && /quoi: 'annuler', id: a\('data-ir9-annuler'\) \}, \(r\) => \{ if \(!\(r && r\.ok\)\) \{ iaR9Ko/.test(VB), 'P10 · « Effacer » et « Annuler » refusés le disent');
  });
  // P11 (photo de Julien, 27 déc.) : une réponse écrite, jamais partie, sous « À toi de répondre » — rien ne le disait.
  await essai('P11', async () => {
    const c = (d) => new Function('TU', 'esc', 'd', `const heureFl = String, decisionIa9 = () => d; ${bloc('function motIa9(')}\n${bloc('function convIaHtml9(')}\n return convIaHtml9({ conv: 'c1', at: 0 });`)(TU, esc, d);
    const h = c({ id: 'r', etat: 'au_vendeur', raison: 'fil_pas_relu', texte: 'Bonjour, taille 36.', at: T });
    dit(/ir9_c_pasenvoye/.test(h) && /ir9_c_filpaslu/.test(h) && /data-ir9-texte="c1"/.test(h), 'P11 · réponse écrite mais pas partie : « Pas envoyé », la raison, « Reprendre ce texte »', h);
    const f = c({ id: 'r', etat: 'fait', texte: 'x', at: T }), i = c({ id: 'r', etat: 'incertain', texte: 'x', at: T }); dit(!/pasenvoye|data-ir9-texte/.test(f + i), 'P11 · partie, ou envoi incertain : jamais « Pas envoyé »', f + i);
  });
  console.log(ko ? `\n❌ panneau vrai : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ panneau vrai : ${ok} vert(s)`); process.exit(ko ? 1 : 0);
})();
