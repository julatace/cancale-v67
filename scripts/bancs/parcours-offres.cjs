// ════════════════════════════════════════════════════════════════════════════
//  BANC « PARCOURS DES OFFRES » (21 déc., chantier qa-matrice) — CHAQUE SITUATION D'UN VENDEUR × CHAQUE GESTE CLÉ
// ════════════════════════════════════════════════════════════════════════════
//  Julien (21 déc.) : « Tu dois vérifier que chaque action marche, peu importe l'abonnement… regarder tous les cas de
//  figure possibles. » La matrice complète : docs/qa/matrice.md. Ce banc en exécute le cœur, sur le VRAI code :
//
//   S · LE SERVEUR (api/compte.js exécuté, fausse base à la forme PostgREST, aucun Stripe) : pour chaque situation
//       (Gratuit, Extension, Tout VRM, essai en cours, essai fini, résilié, impayé `past_due`, impayé `unpaid`, pas
//       connecté, paiements pas encore ouverts, propriétaire) et chaque geste que l'extension demande (`mode=permis` :
//       republier, favori, offre acceptée seule, contre-offre automatique, baisse, automatisme, relier un achat,
//       bordereau, son clic — sur Vinted, Leboncoin, Vestiaire, eBay) : passe / passe sous quota / refusé AVEC la
//       raison et l'offre qui l'ouvre / 401. Puis ce que l'app reçoit (`mode=abonnement` : plan, droits, quotas).
//   A · L'ÉCRAN (src/abonnement/offresApp.js + la VRAIE redirection des onglets d'App.jsx, `ONGLETS_DEPLACES`) : pour
//       chaque situation et chaque geste de l'app (imprimer un bordereau, voir ses retraits, ses ventes, l'Argent, les
//       Automatismes, Paramètres), l'écran que le geste OUVRE VRAIMENT est-il net, ou en aperçu (flouté, aucun geste) ?
//       ⚠️ Un onglet « déplacé » (cat_bord ⇒ ventes, retraits ⇒ achats) n'existe jamais comme `tab` : une règle qui
//       l'autorise par son ancien nom n'ouvre rien (défaut trouvé sur claude/offres-finales-21dec).
//
//  Deux sortes de contrôles :
//   · INVARIANTS (❌ bloquants partout) : ce que toutes les grilles du 20 et du 21 déc. disent pareil ;
//   · GRILLE DU 21 DÉC. (décision finale de Julien : Gratuit 1 compte, 5 republications et 10 favoris PAR MOIS, 2 offres
//     acceptées par jour ; Extension 10 € 5 comptes, colis et bordereaux dans l'app ; Tout VRM 20 €, essai 3 jours sans
//     carte sur Tout VRM seul) : chaque écart est dit (⚠️), et bloquant avec `GRILLE=1`.
//
//  Variables : `BANC_RACINE` (l'arbre jugé, défaut : ce dépôt — `git worktree`/`git archive` d'une autre branche),
//  `PARTIES=S,A` (défaut : les deux), `GRILLE=1` (les écarts à la grille rougissent), `--prouve` (chaque porte
//  réaffaiblie dans une COPIE ⇒ ROUGE ; la copie non mutée reste verte).
//  Aucune donnée réelle : tout est inventé ici (le dépôt est public). Rien n'est écrit hors d'un dossier temporaire.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.VRM_PAIEMENTS_OUVERTS = '1';   // (1er janv. 2027) ce banc juge la caisse OUVERTE (fermée : audit-interrupteur-paiements)
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');

const DEPOT = path.resolve(__dirname, '..', '..');
const RACINE = process.env.BANC_RACINE ? path.resolve(process.env.BANC_RACINE) : DEPOT;
const PARTIES = String(process.env.PARTIES || 'S,A').split(',').map((s) => s.trim().toUpperCase());
// (22 déc.) La grille du 21 déc. BLOQUE par défaut (D1–D7 corrigés) ; `GRILLE=0` la dit sans bloquer.
const GRILLE = process.env.GRILLE !== '0';

let ok = 0, ko = 0, ecarts = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + String(d).slice(0, 400) : '')); };
const grille = (c, m, d) => { if (c) { ok++; console.log('  ✅ [grille] ' + m); return; } ecarts++; if (GRILLE) ko++; console.log((GRILLE ? '  ❌ ' : '  ⚠️  ') + '[grille] ' + m + (d ? ' — ' + String(d).slice(0, 400) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 3).join(' ')); } };

// ── --prouve : chaque porte réaffaiblie dans une COPIE de l'arbre doit rougir ───────────────────────────────────────
// [nom, fichier, texte exact, remplacement]. Chacune vise une porte que Julien a décidée (invariants seulement).
const MUTATIONS = [
  ['essai fini gardé ouvert', 'api/_lib/plan-regle.js', '  return Number.isFinite(d) && Number.isFinite(f) && d <= maintenant && maintenant < f;', '  return Number.isFinite(d) && Number.isFinite(f) && d <= maintenant;'],
  ['impayé « unpaid » gardé ouvert', 'api/_lib/plan-regle.js', "const STATUTS_VIVANTS = Object.freeze(['active', 'trialing', 'past_due']);", "const STATUTS_VIVANTS = Object.freeze(['active', 'trialing', 'past_due', 'unpaid']);"],
  // (22 déc.) la porte s'appelle `plateformeDansOffre` ; (30 déc.) elle lit le compte entier `r` et laisse passer le bordereau à 9,99 €.
  ['Extension et Gratuit : Leboncoin permis', 'api/_lib/plan-regle.js', "    if (!plateformeDansOffre(r, p) && !(r.plan === PLAN_EXTENSION && sorte === 'bordereau')) return Object.freeze({ ok: false, quota: null, raison: 'plateforme' });", "    if (!p) return Object.freeze({ ok: false, quota: null, raison: 'plateforme' });"],
  ['Starter : relier un achat permis', 'api/_lib/plan-regle.js', "    if (r.plan === PLAN_EXTENSION && sorte === 'achat' && droitsDuPlan(PLAN_EXTENSION).achatsRelies !== true) return", "    if (false) return"],
  ['Gratuit : baisse par règle permise', 'api/_lib/plan-regle.js', "const SORTE_QUOTA = Object.freeze({ republier: 'republication', favori: 'favori', offre: 'offre' });", "const SORTE_QUOTA = Object.freeze({ republier: 'republication', favori: 'favori', offre: 'offre', baisse_prix: 'republication' });"],
  ['Gratuit : republications sans quota', 'api/_lib/plan-regle.js', "    return q ? Object.freeze({ ok: true, quota: q, raison: null }) : Object.freeze({ ok: false, quota: null, raison: 'plan' });", "    return q ? Object.freeze({ ok: true, quota: null, raison: null }) : Object.freeze({ ok: false, quota: null, raison: 'plan' });"],
  ['serveur : plan lu de la demande', 'api/_lib/offres-serveur.js', '  const sorte = String((corps && corps.sorte) || \'\');', "  if (corps && corps.plan === 'pro') return repondre(res, 200, { ok: true, plan: 'pro' });\n  const sorte = String((corps && corps.sorte) || '');"],
  ['9,99 € ⇒ Ventes floutée', 'src/abonnement/offresApp.js', "  if (plan === 'extension' && !e.lectureSeule) return { actif: false, raison: null };", "  if (plan === 'extension' && !e.lectureSeule) return { actif: true, raison: 'extension' };"],
  ['app : Gratuit voit tout', 'src/abonnement/offresApp.js', "  if (e.lectureSeule || plan === 'gratuit') return", "  if (e.lectureSeule && plan !== 'gratuit') return"],
  ['app : Automatismes floutés au Gratuit', 'src/abonnement/offresApp.js', "export const ECRANS_AUTOMATISMES = Object.freeze(['automatisations']);", "export const ECRANS_AUTOMATISMES = Object.freeze([]);"],
  // (22 déc., D1–D4 corrigés sur claude/offres-finales-21dec) Le 5ᵉ élément `true` : la mutation se juge GRILLE=1 (les écarts bloquent).
  ['D2 : le bordereau hors des lignes de geste', 'api/_lib/lignes-geste.js', "  { nom: 'bordereau', re: new RegExp(`^harvest_${UID}_label_(?:${UID}|latest)$`) },", '', true],
  ['D3 : une vérification prend une place', 'api/_lib/offres-serveur.js', '    const dc = verifier ? decisionPlaceLue(', '    const dc = false ? decisionPlaceLue(', true],
  ['D4 : le bordereau soumis aux places', 'api/_lib/offres-serveur.js', "plateformeDe(site) === 'vinted' && sorte !== 'bordereau') {", "plateformeDe(site) === 'vinted') {", true],
];
if (process.argv.includes('--prouve')) {
  const copier = (dest) => {
    for (const d of ['api', 'src', path.join('public', 'legal')]) if (fs.existsSync(path.join(RACINE, d))) fs.cpSync(path.join(RACINE, d), path.join(dest, d), { recursive: true });
    fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(dest, 'package.json'));
    try { fs.symlinkSync(fs.realpathSync(path.join(DEPOT, 'node_modules')), path.join(dest, 'node_modules')); } catch (_) {}
  };
  const lancer = (dest, grilleAussi = false) => { try { execFileSync(process.execPath, [__filename], { env: { ...process.env, BANC_RACINE: dest, GRILLE: grilleAussi ? '1' : '0', PARTIES: String(process.env.PARTIES || 'S,A').replace(/,?R/g, '') }, stdio: 'pipe', timeout: 180000 }); return []; } catch (e) { return String(e.stdout || '').split('\n').filter((l) => l.includes('❌')); } };
  const temoin = fs.mkdtempSync(path.join(os.tmpdir(), 'parcours-offres-'));
  copier(temoin);
  const t = lancer(temoin).concat(MUTATIONS.some((m) => m[4]) ? lancer(temoin, true) : []);
  console.log((t.length === 0 ? '✅' : '❌') + ' témoin : la copie non mutée est verte' + (t.length ? ' — ' + t.slice(0, 3).join(' | ') : ''));
  fs.rmSync(temoin, { recursive: true, force: true });
  let attrapees = 0;
  for (const [nom, fichier, avant, apres, grilleAussi] of MUTATIONS) {
    const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'parcours-offres-mut-'));
    copier(dest);
    const f = path.join(dest, fichier), src = fs.readFileSync(f, 'utf8');
    if (!src.includes(avant)) { console.log(`❌ mutation « ${nom} » : texte visé introuvable`); fs.rmSync(dest, { recursive: true, force: true }); continue; }
    fs.writeFileSync(f, src.replace(avant, apres));
    const r = lancer(dest, !!grilleAussi);
    if (r.length) { attrapees++; console.log(`✅ mutation « ${nom} » → ${r.length} rouge(s)\n      ${r[0].trim().slice(0, 200)}`); }
    else console.log(`❌ mutation « ${nom} » : le banc reste VERT`);
    fs.rmSync(dest, { recursive: true, force: true });
  }
  console.log(`\n${attrapees}/${MUTATIONS.length} mutations attrapées.`);
  process.exit(t.length === 0 && attrapees === MUTATIONS.length ? 0 : 1);
}

// ════════════════════════════════════════════════════════════════════════════
//  LE MONDE INVENTÉ : un compte VRM par situation, une fausse base (forme PostgREST), la clé de service ≠ le jeton.
// ════════════════════════════════════════════════════════════════════════════
const SERVICE = 'sb_secret_banc_parcours';
const PROP = '99999999-9999-4999-8999-999999999999';
const J = 864e5, MAINT = Date.now();
const iso = (dj) => new Date(MAINT + dj * J).toISOString();
const uuid = (n) => `${String(n).padStart(8, '0')}-0000-4000-8000-0000000000aa`;
// Les SITUATIONS de la matrice (docs/qa/matrice.md, axe « Offre »). `ligne` : la ligne `abonnements` (ce que le webhook
// signé de Stripe a rangé) ; `essai` : `essais_sans_carte` ; `obligatoire` : `vrm_reglages.abonnement_obligatoire`.
const SITUATIONS = {
  gratuit:      { n: 1, nom: 'Gratuit (aucun abonnement)', ligne: null, essai: null },
  extension:    { n: 2, nom: 'Extension 10 €', ligne: { statut: 'active', fin_periode: iso(20), plan: 'extension', comptes_vendeurs: null }, essai: null },
  pro:          { n: 3, nom: 'Tout VRM 20 €', ligne: { statut: 'active', fin_periode: iso(20), plan: 'pro', comptes_vendeurs: null }, essai: null },
  essai:        { n: 4, nom: 'Essai Tout VRM en cours (sans carte)', ligne: null, essai: { plan: 'pro', plateforme: null, debut: iso(-1), fin: iso(2) } },
  essaiFini:    { n: 5, nom: 'Essai fini', ligne: null, essai: { plan: 'pro', plateforme: null, debut: iso(-5), fin: iso(-2) } },
  resilie:      { n: 6, nom: 'Abonnement résilié (fin passée)', ligne: { statut: 'canceled', fin_periode: iso(-3), plan: 'pro', comptes_vendeurs: null }, essai: null },
  resilieFin:   { n: 7, nom: 'Résiliation demandée, période en cours', ligne: { statut: 'active', fin_periode: iso(9), annule_fin_periode: true, plan: 'pro', comptes_vendeurs: null }, essai: null },
  impaye:       { n: 8, nom: 'Impayé, Stripe réessaie (past_due)', ligne: { statut: 'past_due', fin_periode: iso(-1), plan: 'pro', comptes_vendeurs: null }, essai: null },
  impayeFin:    { n: 9, nom: 'Impayé abandonné (unpaid)', ligne: { statut: 'unpaid', fin_periode: iso(-8), plan: 'pro', comptes_vendeurs: null }, essai: null },
  ancienSolo:   { n: 10, nom: 'Ancien abonné 15 € « une plateforme » (Leboncoin)', ligne: { statut: 'active', fin_periode: iso(20), plan: 'solo', comptes_vendeurs: { plateforme: 'leboncoin' } }, essai: null },
  pasOuvert:    { n: 11, nom: 'Paiements pas encore ouverts (obligatoire = 0)', ligne: null, essai: null, obligatoire: false },
  proprietaire: { n: 12, nom: 'Propriétaire de l’installation', ligne: null, essai: null, proprio: true },
  illimite:     { n: 13, nom: 'Vinted + eBay 25 €', ligne: { statut: 'active', fin_periode: iso(20), plan: 'illimite', comptes_vendeurs: null }, essai: null },
};
for (const s of Object.values(SITUATIONS)) { s.id = s.proprio ? PROP : uuid(s.n); s.jwt = 'aa.bb.' + s.n; }
const PAR_JWT = Object.fromEntries(Object.values(SITUATIONS).map((s) => [s.jwt, s]));
let base;
const remise = () => { base = { quotas: {}, cles: new Set(), comptes: {}, panne: {} }; };
const rep = (o, s = 200, h = {}) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', ...h } });
const corpsDe = (o) => { try { return JSON.parse(String(o.body || '')); } catch (_) { return null; } };
global.fetch = async (url, o = {}) => {
  const u = decodeURIComponent(String(url)), m = o.method || 'GET', h = o.headers || {};
  const bearer = String(h.Authorization || h.authorization || '').replace(/^Bearer /, '');
  const service = h.apikey === SERVICE && !bearer;
  const moi = PAR_JWT[bearer];
  const owner = (/owner=eq\.([0-9a-f-]{36})/.exec(u) || [])[1];
  const sit = (id) => Object.values(SITUATIONS).find((s) => s.id === id);
  if (u.includes('/auth/v1/user')) return moi ? rep({ id: moi.id, email: `s${moi.n}@exemple.test`, email_confirmed_at: '2026-12-01T00:00:00Z' }) : rep({ msg: 'invalid' }, 401);
  if (u.includes('/rest/v1/rpc/vrm_acces')) {
    if (!moi) return rep({}, 401);
    if (base.panne.acces) return rep('<html>522</html>', 522);
    const obl = moi.obligatoire !== false, vivant = moi.ligne && ['active', 'trialing', 'past_due'].includes(moi.ligne.statut);
    return rep({ obligatoire: obl, proprietaire: !!moi.proprio, acces: !obl || !!moi.proprio || !!vivant, lecture: true });
  }
  if (u.includes('/rest/v1/rpc/vrm_quota_prendre')) {
    if (!service) return rep({ message: 'permission denied' }, 403);
    const c = corpsDe(o) || {}, k = `${c.p_owner}|${c.p_action}|${c.p_periode}`, n = base.quotas[k] || 0;
    if (c.p_cle && base.cles.has(`${k}|${c.p_cle}`)) return rep(n);
    if (n >= c.p_plafond) return rep(-1);
    base.quotas[k] = n + 1; if (c.p_cle) base.cles.add(`${k}|${c.p_cle}`);
    return rep(n + 1);
  }
  // (grille du 21 déc., migration 064) les places des comptes Vinted d'une offre — la même règle que la fonction SQL.
  if (u.includes('/rest/v1/rpc/vrm_compte_offre_prendre')) {
    if (!service) return rep({ message: 'permission denied' }, 403);
    const c = corpsDe(o) || {}, k = `${c.p_owner}|${c.p_plateforme}`, l = base.comptes[k] || (base.comptes[k] = []);
    const i = l.indexOf(String(c.p_compte));
    if (i >= 0) return rep(i + 1 <= c.p_plafond ? i + 1 : -1);
    if (l.length >= c.p_plafond) return rep(-1);
    l.push(String(c.p_compte)); return rep(l.length);
  }
  if (u.includes('/rest/v1/comptes_offre')) { const l = Object.entries(base.comptes).filter(([k]) => k.startsWith(owner + '|')).flatMap(([, v]) => v); return service ? rep(l.map((x, i) => ({ compte: x, rang: i + 1 }))) : rep({}, 403); }
  if (u.includes('/rest/v1/abonnements')) {
    const s = service ? sit(owner) : moi;
    if (!s) return rep([]);
    return rep(s.ligne ? [{ ...s.ligne, client_stripe: 'cus_banc', abonnement_stripe: null, annule_fin_periode: !!s.ligne.annule_fin_periode, mode_test: true }] : []);
  }
  if (u.includes('/rest/v1/essais_sans_carte')) { if (!service) return rep({}, 403); const s = sit(owner); return rep(s && s.essai ? [{ ...s.essai }] : []); }
  if (u.includes('/rest/v1/quotas_gratuits')) {
    if (!service) return rep({}, 403);
    return rep(Object.entries(base.quotas).filter(([k]) => k.startsWith(owner + '|')).map(([k, n]) => { const [, action, periode] = k.split('|'); return { action, periode, n }; }));
  }
  if (u.includes('/rest/v1/essais_gratuits')) return m === 'POST' ? rep('', 201) : rep([]);
  if (u.includes('/rest/v1/')) return rep([]);
  return rep({ error: { message: 'hors du banc ' + u.slice(0, 80) } }, 404);
};
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (x) => { r.corps = x; return r; }; r.setHeader = () => r; r.end = () => r; return r; };
const requete = ({ mode, jwt, corps, methode = 'POST' }) => {
  const buf = Buffer.from(JSON.stringify(corps || {}), 'utf8');
  return { method: methode, query: { mode }, headers: { authorization: 'Bearer ' + jwt, 'content-type': 'application/json' }, body: corps, async *[Symbol.asyncIterator]() { yield buf; } };
};

// ── LES GESTES DE L'EXTENSION, ET CE QUE LA GRILLE ATTEND POUR CHACUN ───────────────────────────────────────────────
// `att` : 'ok' passe · 'quota' passe ET compte (Gratuit) · 'offre' refusé (403) avec la raison et l'offre qui l'ouvre.
const COMPTE_1 = '70001';
const GESTES = [
  { k: 'republier',   sorte: 'republier',  site: 'vinted', cle: 'repub:880001' },
  { k: 'favori',      sorte: 'favori',     site: 'vinted', cle: 'fav:c1:880001' },
  { k: 'offreAuto',   sorte: 'offre',      site: 'vinted', cle: 'accepte:990001' },
  { k: 'refusAuto',   sorte: 'offre',      site: 'vinted', cle: 'refuse:990002' },
  { k: 'contreAuto',  sorte: 'offre',      site: 'vinted' },
  { k: 'baisse',      sorte: 'baisse_prix', site: 'vinted' },
  { k: 'repubAuto',   sorte: 'auto',       site: 'vinted' },
  { k: 'relierAchat', sorte: 'achat',      site: 'vinted' },
  { k: 'bordereau',   sorte: 'bordereau',  site: 'vinted' },
  { k: 'clic',        sorte: 'clic',       site: 'vinted' },
  { k: 'lbcRepub',    sorte: 'republier',  site: 'leboncoin' },
  { k: 'lbcBord',     sorte: 'bordereau',  site: 'leboncoin' },
  { k: 'vcFavori',    sorte: 'favori',     site: 'vestiaire' },
  { k: 'ebayClic',    sorte: 'clic',       site: 'ebay' },
];
// ⚠️ `clic` (son geste à la main dans l'extension : répondre, accepter ou contre-offrir à la main, marquer envoyé) est
// REFUSÉ au Gratuit (règle du 12 déc. « sans abonnement, aucune action, même un clic », reprise par `decisionGeste`) :
// la grille du 21 déc. ne le dit pas — question posée à Julien (docs/qa/matrice.md, Q1).
// ⚠️ (23 déc., arbitrage n° 2 de Julien, lot essentiel-leger, `decisionGeste` d'api/_lib/plan-regle.js) : au Gratuit, les gestes
// FAITS À LA MAIN sont PERMIS, sans quota ; seules les automatisations restent fermées. `clic` : 'ok'.
const GRATUIT_ATT = { republier: 'quota', favori: 'quota', offreAuto: 'quota', refusAuto: 'ok', contreAuto: 'offre', baisse: 'offre', repubAuto: 'offre', relierAchat: 'offre', bordereau: 'ok', clic: 'ok', lbcRepub: 'offre', lbcBord: 'offre', vcFavori: 'offre', ebayClic: 'offre' };
const VINTED_SEUL = Object.fromEntries(GESTES.map((g) => [g.k, g.site === 'vinted' ? 'ok' : 'offre']));
const TOUT = Object.fromEntries(GESTES.map((g) => [g.k, 'ok']));
// (22 déc.) 20 € : SA plateforme seule, mais le BORDEREAU d'une vente faite ailleurs reste permis (obligation d'envoi, la
// règle de l'ancien 15 € « une plateforme » que le 20 € reprend).
const UNE_PF = { ...VINTED_SEUL, lbcBord: 'ok' };
// Le plan que l'app doit recevoir, et les gestes attendus, par situation (invariants : vrais au 20 ET au 21 déc.).
// (23 déc., merge du train eBay) Les gestes se jugent sur la COPIE où les quatre plateformes sont ouvertes (plus bas) ;
// « Bientôt » pour un client est jugé à part, sur l'arbre réel.
const ATTENDU = {
  gratuit: { plan: 'gratuit', gestes: GRATUIT_ATT },
  // (22 déc. soir) 9,99 € = 19,99 € sans IA ; (23-24 déc., Julien : « les achats reliés à partir de 19,99 », CGV art. 2 : Starter
  // « sans stock, numérotation VRM, achats reliés… ») relier un achat est refusé à 9,99 € (plan-regle.js `decisionGeste`).
  extension: { plan: 'extension', gestes: { ...UNE_PF, relierAchat: 'offre' } },
  // (22 déc., grille 10 / 20 / 25 €) 20 € = UNE plateforme (Vinted sans choix posé), tout VRM ; 25 € = toutes.
  pro: { plan: 'pro', gestes: UNE_PF },
  essai: { plan: 'pro', gestes: UNE_PF },
  essaiFini: { plan: 'gratuit', gestes: GRATUIT_ATT, finAncien: true },
  resilie: { plan: 'gratuit', gestes: GRATUIT_ATT, finAncien: true },
  resilieFin: { plan: 'pro', gestes: UNE_PF },
  impaye: { plan: 'pro', gestes: UNE_PF },
  impayeFin: { plan: 'gratuit', gestes: GRATUIT_ATT, finAncien: true },
  ancienSolo: { plan: 'solo', gestes: null },   // règle propre (sa plateforme), jugée à part
  pasOuvert: { plan: null, gestes: TOUT },
  proprietaire: { plan: 'illimite', gestes: TOUT },
  illimite: { plan: 'illimite', gestes: TOUT },
};
const categorie = (r) => (r.code === 200 && r.corps.ok === true ? (r.corps.quota ? 'quota' : 'ok') : r.code === 403 ? 'offre' : r.code === 429 ? 'plein' : r.code === 401 ? 'session' : r.code === 503 ? 'pas-su' : 'autre:' + r.code);

// ════════════════════════════════════════════════════════════════════════════
(async () => {
  Object.assign(process.env, { SUPABASE_SERVICE_KEY: SERVICE, VRM_OWNER_UID: PROP, STRIPE_SECRET_KEY: '', STRIPE_WEBHOOK_SECRET: '' });
  console.log(`Arbre jugé : ${RACINE}${GRILLE ? ' (grille du 21 déc. bloquante)' : ''}`);
  let compte, PR, PO = null;
  // (22 déc. soir, train eBay) « VRM se lance avec Vinted seul » (api/_lib/plateformes-ouvertes.js) ferme Leboncoin, Vestiaire
  // et eBay aux clients AVANT l'offre. La grille des offres ci-dessous juge le jour où Julien les ouvre : elle tourne sur une
  // COPIE où l'interrupteur vaut les quatre plateformes (rien d'autre ne change). La porte est jugée à part, sur l'arbre réel.
  // (30 déc.) L'interrupteur se lit à sa FORME, plus à son texte exact : depuis le 24 déc. (décision de Julien, « Vinted et
  // eBay ouverts à tous ; Leboncoin et Vestiaire Collective arrivent bientôt ») il vaut ['vinted', 'ebay'] — l'ancien texte
  // exact ['vinted'] ne se trouvait plus, la copie n'était plus faite et la grille se jugeait sur l'arbre fermé.
  const VS_RE = /const PLATEFORMES_POUR_TOUS = Object\.freeze\(\[([^\]]*)\]\);/;
  let RACINE_PLANS = RACINE;
  {
    const f = path.join(RACINE, 'api', '_lib', 'plateformes-ouvertes.js');
    const t = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
    const m = t.match(VS_RE);
    const VS_AVANT = m ? m[0] : null;
    if (VS_AVANT && !['vinted', 'leboncoin', 'vestiaire', 'ebay'].every((p) => m[1].includes(`'${p}'`))) {
      RACINE_PLANS = fs.mkdtempSync(path.join(os.tmpdir(), 'parcours-offres-ouvertes-'));
      for (const d of ['api', 'src']) fs.cpSync(path.join(RACINE, d), path.join(RACINE_PLANS, d), { recursive: true });
      fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(RACINE_PLANS, 'package.json'));
      try { fs.symlinkSync(fs.realpathSync(path.join(DEPOT, 'node_modules')), path.join(RACINE_PLANS, 'node_modules')); } catch (_) { /* facultatif */ }
      fs.writeFileSync(path.join(RACINE_PLANS, 'api', '_lib', 'plateformes-ouvertes.js'), t.replace(VS_AVANT, "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'leboncoin', 'vestiaire', 'ebay']);"));
      process.on('exit', () => { try { fs.rmSync(RACINE_PLANS, { recursive: true, force: true }); } catch (_) { /* rien */ } });
    }
  }
  try {
    compte = (await import('file://' + path.join(RACINE_PLANS, 'api', 'compte.js'))).default;
    PR = await import('file://' + path.join(RACINE_PLANS, 'api', '_lib', 'plan-regle.js'));
    PO = await import('file://' + path.join(RACINE_PLANS, 'api', '_lib', 'plan-offres.js'));
  } catch (e) { dit(false, 'api/compte.js et la règle des offres se chargent', e.message); console.log(`\n${ko} rouge(s)`); process.exit(1); }
  const appel = async (mode, jwt, corps, methode) => { const r = faireRes(); await compte(requete({ mode, jwt, corps, methode }), r); return r; };
  // Chaque demande porte un champ INVENTÉ (« plan: pro ») : le navigateur ne choisit jamais son offre (le serveur la lit).
  const permis = (s, g, extra = {}) => appel('permis', s.jwt, { plan: 'pro', droits: { app: 'complete' }, sorte: g.sorte, site: g.site, compte: COMPTE_1, ...(g.cle ? { cle: g.cle } : {}), ...extra });

  if (PARTIES.includes('S')) {
    console.log('\n── S1 · Chaque situation × chaque geste de l’extension (route `permis`, le serveur décide)');
    const tableau = [];
    for (const [cle, s] of Object.entries(SITUATIONS)) {
      await essaie('S1 ' + cle, async () => {
        remise();
        const a = ATTENDU[cle], ligne = { cle };
        const faux = [];
        for (const g of GESTES) {
          const r = await permis(s, g);
          const c = categorie(r);
          ligne[g.k] = c;
          if (a.gestes && a.gestes[g.k] !== c) faux.push(`${g.k}: attendu ${a.gestes[g.k]}, lu ${c}`);
          // Un refus dit TOUJOURS pourquoi et ce qui l'ouvrirait (jamais un « non » muet, CLAUDE.md §2.7).
          if (c === 'offre' && !(r.corps.raison && /rien n’est parti/.test(String(r.corps.message || '')) && /Extension|offre|Abonnement|Tout VRM/.test(String(r.corps.message || '')))) faux.push(`${g.k}: refus sans raison ni offre (${JSON.stringify(r.corps).slice(0, 120)})`);
        }
        tableau.push(ligne);
        if (a.gestes) dit(faux.length === 0, `${s.nom} : chaque geste rend ce que l’offre promet`, faux.join(' ; '));
        else {
          // L'ancien 15 € « Leboncoin » : Leboncoin oui, Vinted non (sauf le bordereau, obligation d'envoi).
          dit(ligne.lbcRepub === 'ok' && ligne.republier === 'offre' && ligne.bordereau === 'ok', `${s.nom} : SA plateforme passe, Vinted refusé sauf le bordereau`, JSON.stringify(ligne));
        }
      });
    }
    console.log('     ' + ['situation', ...GESTES.map((g) => g.k)].join(' | '));
    for (const l of tableau) console.log('     ' + [l.cle, ...GESTES.map((g) => l[g.k])].join(' | '));

    console.log('\n── S2 · Pas connecté, session refusée : 401, rien ne passe');
    await essaie('S2', async () => {
      remise();
      const r = await appel('permis', 'jeton-faux', { sorte: 'republier', site: 'vinted' });
      const a = await appel('abonnement', 'jeton-faux', null, 'GET');
      dit(r.code === 401 && r.corps.ok === false && a.code === 401, 'permis et abonnement : 401 « session »', JSON.stringify([r.code, r.corps, a.code]));
    });

    console.log('\n── S3 · Gratuit : les plafonds comptés par le serveur, le geste de trop refusé avec sa raison');
    await essaie('S3', async () => {
      remise();
      const s = SITUATIONS.gratuit, qG = PR.QUOTAS_GRATUIT;
      const rep5 = []; for (let i = 1; i <= qG.republication.plafond + 1; i++) rep5.push(await permis(s, { sorte: 'republier', site: 'vinted', cle: 'repub:77' + i }));
      const der = rep5[rep5.length - 1];
      // (30 déc.) Le nom de l'offre vient de SA source (api/_lib/plan-offres.js `NOMS_OFFRES`, 26 déc. : « Starter, Pro, Elite »).
      const nomX = (PO.NOMS_OFFRES && PO.NOMS_OFFRES.extension) || 'Essentiel';
      const prixX = (PO.PRIX_EXTENSION_CENTIMES / 100).toFixed(2).replace('.', ',') + ' €';
      dit(rep5.slice(0, -1).every((r) => r.code === 200) && der.code === 429 && der.corps.raison === 'quota' && String(der.corps.message || '').includes(`${nomX} (${prixX})`), `republications : ${qG.republication.plafond} passent, la suivante 429 « quota » qui nomme l’offre ${nomX} (${prixX})`, JSON.stringify(rep5.map((r) => [r.code, r.corps && r.corps.message])));
      const of = []; for (let i = 1; i <= qG.offre.plafond + 1; i++) of.push((await permis(s, { sorte: 'offre', site: 'vinted', cle: 'accepte:55' + i })).code);
      dit(of.slice(0, -1).every((c) => c === 200) && of[of.length - 1] === 429 && qG.offre.periode === 'jour', `offres acceptées seules : ${qG.offre.plafond} par JOUR, la suivante refusée`, of.join(','));
      const fav = []; for (let i = 1; i <= qG.favori.plafond + 1; i++) fav.push((await permis(s, { sorte: 'favori', site: 'vinted', cle: 'fav:' + i })).code);
      dit(fav.slice(0, -1).every((c) => c === 200) && fav[fav.length - 1] === 429, `messages aux favoris : ${qG.favori.plafond}, le suivant refusé`, fav.join(','));
      const bis = await permis(s, { sorte: 'republier', site: 'vinted', cle: 'repub:771' });
      dit(bis.code === 200, 'la même republication (brouillon, suppression, mise en ligne) ne se recompte pas', JSON.stringify([bis.code, bis.corps]));
      // Grille du 21 déc. : « 5 republications et 10 messages aux favoris PAR MOIS », « 2 offres acceptées par jour ».
      grille(qG.republication.plafond === 5 && qG.republication.periode === 'mois', 'Gratuit : 5 republications par mois', JSON.stringify(qG.republication));
      grille(qG.favori.plafond === 10 && qG.favori.periode === 'mois', 'Gratuit : 10 messages aux favoris par MOIS', 'lu ' + JSON.stringify(qG.favori));
      grille(qG.offre.plafond === 2 && qG.offre.periode === 'jour', 'Gratuit : 2 offres acceptées seules par jour', JSON.stringify(qG.offre));
    });

    console.log('\n── S4 · Ce que l’app reçoit (`mode=abonnement`) : le plan, les droits, les quotas, la coupure');
    for (const [cle, s] of Object.entries(SITUATIONS)) {
      await essaie('S4 ' + cle, async () => {
        remise();
        const r = await appel('abonnement', s.jwt, null, 'GET');
        const a = ATTENDU[cle], c = r.corps || {};
        const finOk = a.finAncien ? typeof c.finAncien === 'string' && Date.parse(c.finAncien) < MAINT : !c.finAncien;
        // (23 déc., Julien : « à partir de 19,99 la compta ») le 9,99 € n'a plus la compta : ni compta ni export, comme le Gratuit.
        const droitsOk = a.plan === 'gratuit' || a.plan === 'extension' ? c.droits && c.droits.compta === false && c.droits.export === false : c.droits && c.droits.compta === true;
        const quotasOk = a.plan === 'gratuit' ? c.quotas && c.quotas.republication && c.quotas.republication.utilise === 0 : c.quotas == null;
        dit(r.code === 200 && c.plan === a.plan && finOk && droitsOk && quotasOk, `${s.nom} : plan « ${a.plan} », ${a.plan === 'gratuit' || a.plan === 'extension' ? 'ni compta ni export' : 'compta et export'}${a.finAncien ? ', ses données d’avant la fin restent nettes (finAncien)' : ''}${a.plan === 'gratuit' ? ', compteurs à 0' : ''}`,
          JSON.stringify({ code: r.code, plan: c.plan, droits: c.droits && { app: c.droits.app, compta: c.droits.compta }, finAncien: c.finAncien, quotas: c.quotas && Object.keys(c.quotas) }));
      });
    }

    console.log('\n── S5 · Les pannes : une porte qu’on ne sait pas lire');
    await essaie('S5', async () => {
      remise();
      // Le compteur du Gratuit muet ⇒ refusé, jamais un quota offert (invariant).
      const sauve = global.fetch;
      global.fetch = async (url, o) => (String(url).includes('vrm_quota_prendre') ? rep('<html>522</html>', 522) : sauve(url, o));
      const r = await permis(SITUATIONS.gratuit, { sorte: 'republier', site: 'vinted', cle: 'repub:9' });
      global.fetch = sauve;
      dit(r.code === 503 && r.corps.raison === 'pas-su' && /Réessaie/.test(r.corps.message), 'Gratuit, compteur muet : 503 « réessaie », rien ne part', JSON.stringify([r.code, r.corps]));
      // L'accès (`vrm_acces`) muet pour un compte Gratuit : la grille du 21 déc. (« une porte qu'on ne sait pas lire n'ouvre
      // jamais ») attend un refus ; le 20 déc. il valait « libre ».
      base.panne.acces = true;
      const r2 = await permis(SITUATIONS.gratuit, { sorte: 'baisse_prix', site: 'vinted' });
      base.panne.acces = false;
      grille(r2.code === 503 && r2.corps.ok === false, 'Gratuit, accès illisible (vrm_acces muet) : un geste payant est refusé (503 « réessaie »), jamais offert', JSON.stringify([r2.code, r2.corps]));
    });

    console.log('\n── S6 · Grille du 21 déc. : les comptes Vinted, l’essai, les offres vendues');
    await essaie('S6', async () => {
      remise();
      const L = PO.LIMITES_OFFRES || null;
      grille(!!L && L.gratuit && L.gratuit.comptesVinted === 1 && L.extension && L.extension.comptesVinted === 5 && L.pro && L.pro.comptesVinted == null, 'limites : Gratuit 1 compte Vinted, Extension 5, Tout VRM sans limite', L ? JSON.stringify({ g: L.gratuit && L.gratuit.comptesVinted, x: L.extension && L.extension.comptesVinted }) : 'aucune `LIMITES_OFFRES` dans plan-offres.js');
      const vendues = PO.OFFRES_VENDUES || Object.keys(PO.OFFRES || {});
      grille(JSON.stringify(vendues) === JSON.stringify(['gratuit', 'extension', 'pro', 'illimite']), '(22 déc.) quatre offres vendues : Gratuit, 10 €, 20 €, 25 € (plus d’offre à 15 €)', 'lu ' + JSON.stringify(vendues) + (PO.PRIX_SOLO_CENTIMES ? `, PRIX_SOLO_CENTIMES = ${PO.PRIX_SOLO_CENTIMES}` : ''));
      grille(PO.PRIX_EXTENSION_CENTIMES === 999 && PO.PRIX_PRO_CENTIMES === 1999, 'prix : 9,99 € et 19,99 € par mois (22 déc., Julien : « tous les prix un centime de moins »)', JSON.stringify([PO.PRIX_EXTENSION_CENTIMES, PO.PRIX_PRO_CENTIMES]));
      grille(JSON.stringify(PR.PLANS_ESSAI) === JSON.stringify(['extension', 'pro', 'illimite']), '(24 déc., Julien : « Toutes les offres ») essai de 3 jours sans carte sur 9,99, 19,99 et 24,99 €', 'lu ' + JSON.stringify(PR.PLANS_ESSAI));
      const g = SITUATIONS.gratuit, x = SITUATIONS.extension;
      const c1 = await permis(g, { sorte: 'republier', site: 'vinted', cle: 'repub:61' }, { compte: '70001' });
      const c2 = await permis(g, { sorte: 'republier', site: 'vinted', cle: 'repub:62' }, { compte: '70002' });
      grille(c1.code === 200 && c2.code === 403 && c2.corps.raison === 'comptes', 'Gratuit : le 1er compte Vinted agit, un 2e est refusé (« comptes », offre Extension nommée)', JSON.stringify([c1.code, c2.code, c2.corps && c2.corps.raison]));
      const cx = []; for (let i = 1; i <= 6; i++) cx.push((await permis(x, { sorte: 'clic', site: 'vinted' }, { compte: String(80000 + i) })).code);
      grille(cx.slice(0, 5).every((c) => c === 200) && cx[5] === 403, 'Extension : 5 comptes Vinted agissent, le 6e est refusé', cx.join(','));
      // Une simple VÉRIFICATION (`verifier: true`, le moteur regarde s'il pourrait agir) ne doit prendre aucune place.
      remise();
      await permis(g, { sorte: 'offre', site: 'vinted' }, { compte: '70009', verifier: true });
      const apres = await permis(g, { sorte: 'republier', site: 'vinted', cle: 'repub:63' }, { compte: '70001' });
      grille(apres.code === 200, 'Gratuit : une vérification sur un 2e compte (« verifier ») ne vole pas la place du compte qui agit', JSON.stringify([apres.code, apres.corps && apres.corps.raison, base.comptes]));
      // Un bordereau (obligation d'envoi) n'est jamais refusé sur une plateforme de l'offre — même d'un 2e compte.
      remise();
      await permis(g, { sorte: 'republier', site: 'vinted', cle: 'repub:64' }, { compte: '70001' });
      const b2 = await permis(g, { sorte: 'bordereau', site: 'vinted' }, { compte: '70002' });
      grille(b2.code === 200, 'Gratuit : le bordereau d’une vente d’un 2e compte Vinted part quand même (obligation d’envoi)', JSON.stringify([b2.code, b2.corps && b2.corps.raison]));
    });
  }

  if (PARTIES.includes('S')) {
    console.log('\n── S7 · Ce que la base accepte au nom d’un compte Gratuit / Extension (route `lignes-geste`, la base refuse le reste)');
    await essaie('S7', async () => {
      const LG = await import('file://' + path.join(RACINE, 'api', '_lib', 'lignes-geste.js'));
      const fam = (id, data = {}) => LG.familleGeste(id, data);
      // Invariants : le coffre d'une republication et les ventes captées passent ; les achats et `main` jamais.
      dit(fam('coffre_70001_880001') === 'coffre' && fam('harvest_70001_orders_sold') === 'ventes' && fam('harvest_70001_orders_purchased') === null && fam('main') === null,
        'coffre et ventes captées acceptés ; achats et `main` jamais', JSON.stringify([fam('coffre_70001_880001'), fam('harvest_70001_orders_sold'), fam('harvest_70001_orders_purchased'), fam('main')]));
      // Grille du 21 déc. : « Extension : dans VRM, tes colis et tes bordereaux » — le bordereau capté (`harvest_{uid}_label_{tx}`,
      // background.js `rangerBordereau`) doit pouvoir être rangé, sinon l'app n'a rien à imprimer.
      grille(fam('harvest_70001_label_4400001') !== null, 'Extension : le bordereau capté par l’extension (`harvest_{uid}_label_{tx}`) est accepté par la base', 'familleGeste ⇒ ' + fam('harvest_70001_label_4400001'));
    });
  }

  if (PARTIES.includes('A')) {
    console.log('\n── A · L’écran que chaque geste de l’app OUVRE VRAIMENT : net, ou en aperçu (flouté, aucun geste) ?');
    await essaie('A', async () => {
      const OA = await import('file://' + path.join(RACINE, 'src', 'abonnement', 'offresApp.js'));
      const NT = await import('file://' + path.join(RACINE, 'src', 'navigationTache.js'));
      // La VRAIE table des onglets déplacés, lue dans App.jsx (le `...CHEMINS_ARGENT` retiré : ses vues mènent à Argent).
      const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
      const m = /const ONGLETS_DEPLACES = \{([\s\S]*?)\n\};/.exec(app);
      if (!m) { dit(false, 'ONGLETS_DEPLACES lu dans App.jsx'); return; }
      const corps = m[1].split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n').replace(/\.\.\.CHEMINS_ARGENT,?/, '');
      // eslint-disable-next-line no-new-func
      const DEPLACES = Function('"use strict"; return ({' + corps + '});')();
      const vers = (id) => NT.redirigerOnglet(id, null, DEPLACES).tab;
      // Les gestes de l'app (ce que le vendeur touche) et l'onglet DEMANDÉ par l'app pour chacun.
      const GESTES_APP = [
        ['imprimer un bordereau', 'cat_bord'], ['voir ses colis à envoyer', 'colis'], ['voir ses retraits (codes)', 'retraits'],
        ['voir ses ventes', 'ventes'], ['voir ses annonces', 'annonces'], ['l’Argent / la compta', 'compta'],
        ['régler ses automatismes', 'automatisations'], ['changer d’offre (Paramètres)', 'settings'], ['ses comptes Vinted', 'vintedaccounts'],
      ];
      const x = (plan, extra = {}) => ({ ok: true, configure: true, obligatoire: true, proprietaire: false, plan, statut: plan === 'gratuit' ? null : 'active', actif: plan !== 'gratuit', acces: plan !== 'gratuit', lecture: true, lectureSeule: plan === 'gratuit', ...extra });
      const SIT_APP = { gratuit: x('gratuit'), extension: x('extension'), pro: x('pro'), essaiFini: x('gratuit', { finAncien: iso(-2) }), resilie: x('gratuit', { statut: 'canceled', finAncien: iso(-3) }), pasOuvert: { ok: true, configure: true, obligatoire: false, proprietaire: false, plan: null, statut: null, acces: true, lecture: true, lectureSeule: false } };
      for (const [nomS, rep] of Object.entries(SIT_APP)) {
        // (22 déc., D1) Un écran en aperçu peut garder une ZONE nette et touchable (`zoneNette` : les colis de l'Extension dans
        // Ventes et Achats). Un geste de COLIS (bordereau, colis à envoyer, retraits) y est net ; voir « ses ventes » ne l'est pas.
        const COLIS = /bordereau|colis|retraits/;
        const vu = GESTES_APP.map(([geste, id]) => { const t = vers(id); const a = OA.apercuDeLEcran(rep, t); return { geste, id, t, apercu: a.actif && !(a.zoneNette && COLIS.test(geste)), zone: a.zoneNette || null }; });
        const net = (g) => vu.find((v) => v.geste === g).apercu === false;
        if (nomS === 'pro' || nomS === 'pasOuvert') dit(vu.every((v) => !v.apercu), `${nomS} : chaque écran est net`, JSON.stringify(vu.filter((v) => v.apercu)));
        if (nomS === 'gratuit' || nomS === 'essaiFini' || nomS === 'resilie') {
          // (23 déc. soir, lot achats-sans-kops — Julien : « tu peux voir le détail, mais pas la somme ») le DÉTAIL du Gratuit
          //    (Ventes, Achats, Annonces, Aujourd'hui) est NET ; l'ancien abonné (finAncien) garde son aperçu.
          // (23 déc., option B) l'Argent du Gratuit n'est plus un aperçu : la carte « dès 19,99 € » le remplace (raison 'compta') ;
          //    l'ancien abonné (finAncien) garde son aperçu de l'Argent.
          const argent = OA.apercuDeLEcran(rep, vers('compta'));
          const argentOk = rep.finAncien ? argent.actif === true : (argent.actif === false && argent.raison === 'compta');
          dit(net('changer d’offre (Paramètres)') && net('régler ses automatismes') && (rep.finAncien ? !net('voir ses ventes') : net('voir ses ventes')) && argentOk, `${nomS} : Paramètres et Automatismes nets, Ventes ${rep.finAncien ? 'en aperçu' : 'nettes (le détail, 23 déc. soir)'}, l’Argent ${rep.finAncien ? 'en aperçu (ancien abonné)' : 'remplacé par la carte « dès 19,99 € »'}`, JSON.stringify(vu.map((v) => [v.t, v.apercu])));
        }
        if (nomS === 'extension') {
          { const argent = OA.apercuDeLEcran(rep, vers('compta'));   // (23 déc., option B) l'Argent : la carte « dès 19,99 € », pas un aperçu
            dit(net('changer d’offre (Paramètres)') && net('voir ses ventes') && argent.actif === false && argent.raison === 'compta', 'extension (9,99 € : tout VRM sans IA ni compta) : Paramètres et Ventes nets, l’Argent remplacé par la carte « dès 19,99 € »', JSON.stringify(vu.map((v) => [v.t, v.apercu]).concat([['argent', argent.raison || null]]))); }
          // Grille du 21 déc. : « Extension : dans VRM, tes colis et tes bordereaux » — l'écran OÙ l'on imprime doit être net.
          grille(net('imprimer un bordereau') && net('voir ses colis à envoyer'), 'Extension : imprimer un bordereau ouvre un écran NET (onglet réel « ' + vers('cat_bord') + ' »)', JSON.stringify(vu.filter((v) => /bordereau|colis|retraits/.test(v.geste)).map((v) => `${v.id} ⇒ ${v.t} : ${v.apercu ? 'aperçu' : 'net'}`)));
          grille(net('voir ses retraits (codes)'), 'Extension : ses retraits (codes de retrait) nets (onglet réel « ' + vers('retraits') + ' »)', `retraits ⇒ ${vers('retraits')}`);
        }
      }
      // Une règle qui nomme un onglet déplacé n'ouvre rien : chaque nom d'écran listé par la règle doit être un onglet RÉEL.
      const listes = ['ECRANS_SANS_DONNEES', 'ECRANS_AUTOMATISMES', 'ECRANS_EXTENSION'].filter((k) => Array.isArray(OA[k]));
      const fantomes = listes.flatMap((k) => OA[k].filter((t) => vers(t) !== t).map((t) => `${k}:${t}⇒${vers(t)}`))
        .concat(Object.keys(OA.ZONES_EXTENSION || {}).filter((t) => vers(t) !== t).map((t) => `ZONES_EXTENSION:${t}⇒${vers(t)}`));
      dit(fantomes.length === 0, 'chaque écran nommé par la règle d’aperçu est un onglet réel (aucun onglet déplacé, jamais monté)', fantomes.join(' ; '));
    });
  }

  if (PARTIES.includes('R')) await partieRendu();

  console.log(`\n${ok} vert(s), ${ko} rouge(s)${ecarts ? `, ${ecarts} écart(s) à la grille du 21 déc.${GRILLE ? '' : ' (dits, non bloquants : GRILLE=1 pour bloquer)'}` : ''}`);
  if (RACINE_PLANS !== RACINE) {
    const OSr = await import('file://' + path.join(RACINE, 'api', '_lib', 'offres-serveur.js'));
    const POr = await import('file://' + path.join(RACINE, 'api', '_lib', 'plateformes-ouvertes.js'));
    // (30 déc.) Les sites FERMÉS se lisent dans l'interrupteur de l'arbre réel (24 déc. : eBay ouvert) ; il en faut au moins un.
    const fermes = POr.PLATEFORMES_TOUTES_PO.filter((p) => !POr.PLATEFORMES_POUR_TOUS.includes(p));
    const cli = [];
    for (const site of fermes) cli.push(await OSr.decisionServeur('aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee', { proprietaire: false, obligatoire: true }, 'republier', site, {}));
    dit(fermes.length > 0 && cli.every((d) => d && d.ok === false && d.raison === 'bientot'), `sites pas encore ouverts (arbre réel) : un client ⇒ « bientot » sur ${fermes.join(', ')}, quel que soit son plan`, JSON.stringify(cli.map((d) => d && d.raison)));
  }
  process.exit(ko ? 1 : 0);
})();

// ════════════════════════════════════════════════════════════════════════════
//  R · L'APP RENDUE (vrai `dist/`, `BANC_DIST` sinon <racine>/dist ; 390 tactile et 1512 ; données du mode exemple).
//  `mode=abonnement` servi à la forme du serveur pour chaque offre. On regarde : l'écran Ventes (là où l'on imprime
//  ses bordereaux) est-il en aperçu ? la carte d'offre dit-elle quoi ? Paramètres → Abonnement montre-t-il les compteurs
//  du Gratuit ? `SHOTS` : dossier des captures. `PARTIES=R` (lancé seul : il demande un navigateur).
// ════════════════════════════════════════════════════════════════════════════
async function partieRendu() {
  require('./_porte-banc.cjs');
  const http = require('http');
  const { chromium } = require(path.join(DEPOT, 'node_modules', 'playwright'));
  const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(RACINE, 'dist');
  const PORT = Number(process.env.BANC_PORT) || 4567;
  const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-parcours-offres');
  fs.mkdirSync(SHOTS, { recursive: true });
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { dit(false, 'R : dist/ construit', DIST); return; }
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
  const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
  await new Promise((res) => srv.listen(PORT, res));
  const d = await import('file://' + path.join(RACINE, 'src', 'exempleDonnees.js'));
  const b = await import('file://' + path.join(RACINE, 'src', 'exempleBase.js'));
  const PR = await import('file://' + path.join(RACINE, 'api', '_lib', 'plan-regle.js'));
  const jeu = d.jeuExemple(Date.now());
  const EX = { uid: d.UID_EXEMPLE, base: { lignes: jeu.lignes }, comptes: { lignes: jeu.comptes } };
  const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: EX.uid, email: 'vendeuse@exemple.test' } };
  const base = { ok: true, proprietaire: false, configure: true, modeTest: true, obligatoire: true, prix: null, prixConforme: true, finPeriode: null, annuleFinPeriode: false, peutGerer: false, mentionsCompletes: true, essaiDispo: false, essaiJours: 3, prixAbonnement: null, offres: { extension: { ouvert: true, texte: '10,00 € / mois' }, solo: { ouvert: false }, pro: { ouvert: true, texte: '20,00 € / mois' } } };
  const qG = (n) => Object.fromEntries(PR.ACTIONS_QUOTA.map((a) => [a, { utilise: a === 'republication' ? n : 0, plafond: PR.QUOTAS_GRATUIT[a].plafond, periode: PR.QUOTAS_GRATUIT[a].periode }]));
  const ABO = {
    gratuit: { ...base, plan: 'gratuit', statut: null, actif: false, acces: false, lecture: true, lectureSeule: true, droits: PR.droitsDuPlan('gratuit'), quotas: qG(3), finAncien: null },
    extension: { ...base, plan: 'extension', statut: 'active', actif: true, peutGerer: true, acces: true, lecture: true, lectureSeule: false, finPeriode: iso(20), droits: PR.droitsDuPlan('extension'), quotas: null },
    pro: { ...base, plan: 'pro', statut: 'active', actif: true, peutGerer: true, acces: true, lecture: true, lectureSeule: false, finPeriode: iso(20), droits: PR.droitsDuPlan('pro'), quotas: null },
    illimite: { ...base, plan: 'illimite', statut: 'active', actif: true, peutGerer: true, acces: true, lecture: true, lectureSeule: false, finPeriode: iso(20), droits: PR.droitsDuPlan('illimite'), quotas: null },   // (22 déc.) 25 €
    essai: { ...base, plan: 'pro', statut: null, actif: false, acces: true, lecture: true, lectureSeule: false, droits: PR.droitsDuPlan('pro'), quotas: null, essaiServeur: { plan: 'pro', plateforme: null, debut: iso(-1), fin: iso(2) } },
    resilie: { ...base, plan: 'gratuit', statut: 'canceled', actif: false, peutGerer: true, acces: false, lecture: true, lectureSeule: true, finPeriode: iso(-3), droits: PR.droitsDuPlan('gratuit'), quotas: qG(0), finAncien: iso(-3) },
  };
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const ouvrir = async (abo, tab, largeur, extraUrl = '') => {
    const mobile = largeur < 600;
    const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, colorScheme: 'dark' });
    const pg = await ctx.newPage();
    const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
    await pg.addInitScript((s) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); localStorage.setItem('vinted_dark', 'true'); localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 })); const t = new Date().toISOString(); localStorage.setItem('vrm_parcours_plus_tard', JSON.stringify({ extension: t, emails: t, vinted: t, premiere: t, configuration: t })); } catch (_) {} }, SESSION);
    // Aucun hôte réel (garde réseau des bancs) : tout ce qui sort de localhost est coupé (géocodage, polices, images).
    await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
    await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
    const ecritures = [];
    await pg.route('**/rest/v1/**', (r) => {
      const u = r.request().url(), m = r.request().method();
      if (/\/rpc\//.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
      if (m !== 'GET' && m !== 'HEAD') ecritures.push(m + ' ' + u.slice(0, 90));
      const url = new URL(u), table = url.pathname.slice('/rest/v1/'.length).split('/')[0];
      const t = table === 'app_data' ? EX.base : table === 'vinted_accounts' ? EX.comptes : { lignes: [] };
      const x = b.servirTable(t, { methode: m, url: url.pathname + url.search, entetes: r.request().headers(), corps: r.request().postData(), owner: EX.uid });
      return r.fulfill({ status: x.status, headers: x.headers, body: x.status === 204 || x.body == null ? '' : (typeof x.body === 'string' ? x.body : JSON.stringify(x.body)) });
    });
    await pg.route('**/api/**', (r) => (/mode=abonnement/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(abo) }) : r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' })));
    await pg.goto(`http://localhost:${PORT}/?tab=${tab}${extraUrl}`, { waitUntil: 'domcontentloaded' });
    await pg.waitForTimeout(5000);
    return { ctx, pg, erreurs, ecritures };
  };
  const lire = (pg, tab) => pg.evaluate((tab) => {
    const r = document.querySelector(`[data-attente-ecran="${tab}"]`);
    const carte = document.querySelector('[data-carte-apercu]');
    const imprimer = [...document.querySelectorAll(`[data-attente-ecran="${tab}"] button`)].filter((x) => /Imprimer|bordereau/i.test(x.innerText || x.getAttribute('aria-label') || ''));
    return { ecran: !!r, apercu: !!(r && r.hasAttribute('data-apercu')), floutes: r ? r.querySelectorAll('[data-apercu-floute]').length : 0, carte: carte ? (carte.innerText || '').replace(/\s+/g, ' ').slice(0, 160) : '', raison: carte ? (carte.getAttribute('data-apercu-raison') || '') : '', imprimer: imprimer.length, imprimerNet: imprimer.filter((x) => !x.closest('[data-apercu-floute]') && !x.closest('[inert]')).length, porte: !!document.querySelector('[data-abonnement-requis]'), zone: r ? r.querySelectorAll('[data-apercu-garde="zone"]').length : 0, zoneFloute: r ? r.querySelectorAll('[data-apercu-garde="zone"] [data-apercu-floute], [data-apercu-garde="zone"][data-apercu-floute]').length : 0, compact: !!document.querySelector('[data-carte-apercu][data-proposer-compact]') };
  }, tab);
  try {
    for (const largeur of [390, 1512]) {
      console.log(`\n── R · ${largeur} px : Ventes (là où l’on imprime ses bordereaux), par offre`);
      for (const [nom, abo] of Object.entries(ABO)) {
        await essaie('R ' + nom + largeur, async () => {
          const { ctx, pg, erreurs, ecritures } = await ouvrir(abo, 'ventes', largeur);
          // (22 déc.) La carte flottante se remonte (`key={signe}`, chargée à la demande) : attendre qu'elle ait son texte.
          if (nom === 'gratuit' || nom === 'resilie') await pg.waitForFunction(() => { const k = document.querySelector('[data-carte-apercu]'); return !!(k && (k.innerText || '').trim()); }, null, { timeout: 8000 }).catch(() => {});
          const v = await lire(pg, 'ventes');
          await pg.screenshot({ path: path.join(SHOTS, `ventes-${nom}-${largeur}.png`) }).catch(() => {});
          const sansErreur = erreurs.length === 0 && !v.porte && v.ecran;
          // (22 déc. soir, grille du 22 déc.) 9,99 € = tout VRM sans IA : Ventes nette comme à 19,99 €, aucune carte d'offre.
          if (nom === 'pro' || nom === 'essai' || nom === 'illimite' || nom === 'extension') dit(sansErreur && !v.apercu && !v.carte, `${nom} : Ventes nettes, aucune carte d’offre`, JSON.stringify({ v, erreurs: erreurs.slice(0, 2) }));
          if (nom === 'gratuit') dit(sansErreur && !v.apercu && ecritures.length === 0, `gratuit : Ventes nettes (le détail, 23 déc. soir), aucune écriture`, JSON.stringify({ v, ecritures: ecritures.slice(0, 2), erreurs: erreurs.slice(0, 2) }));
          if (nom === 'resilie') dit(sansErreur && v.apercu && v.floutes > 0 && v.carte.length > 0 && ecritures.length === 0, `${nom} : Ventes en aperçu (extrait net, reste flouté), une carte d’offre, aucune écriture`, JSON.stringify({ v, ecritures: ecritures.slice(0, 2), erreurs: erreurs.slice(0, 2) }));
          await ctx.close();
        });
      }
    }
    // (22 déc., grille 10 / 20 / 25 €) Paramètres → Abonnement pour chaque offre, aux deux largeurs : les QUATRE offres
    // (Gratuit, 10, 20, 25 €) se montrent, SON offre est marquée, aucune erreur. Captures à REGARDER (§6.2).
    console.log('\n── R · Paramètres → Abonnement, chaque offre, 390 et 1512');
    for (const largeur of [390, 1512]) for (const nom of ['gratuit', 'extension', 'pro', 'illimite']) {
      await essaie('R abonnement ' + nom + largeur, async () => {
        const { ctx, pg, erreurs } = await ouvrir(ABO[nom], 'settings', largeur, '&reglage=abonnement');
        await pg.waitForSelector('[data-abonnement]', { timeout: 10000 }).catch(() => {});
        const v = await pg.evaluate(() => ({ offres: [...new Set([...document.querySelectorAll('[data-offre]')].map((e) => e.getAttribute('data-offre')))], texte: document.body.textContent, large: document.documentElement.scrollWidth <= window.innerWidth + 1, cles: (document.body.innerText.match(/\b(?:forfait|offres|vitrine|tarifs)\.[a-zA-Z.]+/g) || []).slice(0, 5) }));
        await pg.screenshot({ path: path.join(SHOTS, `abonnement-${nom}-${largeur}.png`), fullPage: true }).catch(() => {});
        const PXa = require('./_prix-offres.cjs');   // (22 déc., 19 h 45) les montants de la SOURCE, écrits à l'écran
        const montants = [PXa.EXTENSION, PXa.PRO, PXa.ILLIMITE].every((x) => new RegExp('(^|[^\\d,])' + x.virgule.replace(',', '\\,') + '\\s*€').test(v.texte || ''));
        v.texte = undefined;
        dit(erreurs.length === 0 && v.large && v.cles.length === 0 && montants && ['extension', 'pro', 'illimite'].every((o) => v.offres.includes(o)), `${nom} ${largeur} : Abonnement montre ${PXa.EXTENSION.virgule}, ${PXa.PRO.virgule} et ${PXa.ILLIMITE.virgule} €, sans erreur, sans clé de traduction brute, sans défilement de côté`, JSON.stringify({ v, erreurs: erreurs.slice(0, 2) }));
        await ctx.close();
      });
    }
    console.log('\n── R · Paramètres → Abonnement : les compteurs du Gratuit (« 3/5 »), nets');
    await essaie('R quotas', async () => {
      const { ctx, pg, erreurs } = await ouvrir(ABO.gratuit, 'settings', 390, '&reglage=abonnement');
      // Les compteurs vivent sous « Pourquoi ? » de la rangée Gratuit (src/abonnement/OffresVitrine.jsx) : SON toucher.
      await pg.locator('[data-gratuit-pourquoi]').first().click({ timeout: 8000 }).catch(() => {});
      await pg.waitForTimeout(600);
      const q = await pg.evaluate(() => ({ lignes: [...document.querySelectorAll('[data-quota]')].map((e) => [e.getAttribute('data-quota'), e.getAttribute('data-quota-utilise'), (e.innerText || '').replace(/\s+/g, ' ')]), apercu: !!document.querySelector('[data-attente-ecran="settings"][data-apercu]') }));
      await pg.screenshot({ path: path.join(SHOTS, 'parametres-gratuit-390.png') }).catch(() => {});
      const rep = q.lignes.find((l) => l[0] === 'republication');
      dit(erreurs.length === 0 && !q.apercu && rep && rep[1] === '3' && /3\s*\/\s*5/.test(rep[2]), 'Gratuit : Paramètres net, « Republications 3/5 » lu du serveur', JSON.stringify({ q, erreurs: erreurs.slice(0, 2) }));
      const fav = q.lignes.find((l) => l[0] === 'favori');
      grille(!!fav && /mois|month/i.test(fav[2]), 'Gratuit : les messages aux favoris se comptent « ce mois-ci »', fav ? fav[2] : 'aucune ligne');
      await ctx.close();
    });
  } finally { await nav.close(); srv.close(); }
}
