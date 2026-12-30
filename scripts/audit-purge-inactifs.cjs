// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES DONNÉES EFFACÉES APRÈS 6 MOIS SANS ABONNEMENT (30 déc. 2026, décision écrite de Julien)
//        node scripts/audit-purge-inactifs.cjs            le contrôle
//        node scripts/audit-purge-inactifs.cjs --prouve   chaque mutation doit le rendre ROUGE
//        node scripts/audit-purge-inactifs.cjs --base     sur origin/main il doit être ROUGE
// ════════════════════════════════════════════════════════════════════════════
// EXÉCUTE le vrai passage du cron (api/_lib/clients-partis.js `passageClientsPartis`, appelé par api/ship-reminders.js) sur
// une fausse base à la forme PostgREST (scripts/_faux-compte-rgpd.cjs : filtres honorés, DELETE qui efface pour de vrai ce
// que le filtre désigne) + la vraie lecture d'accès (`vrm_acces_pour`, api/_lib/abonnement.js), Stripe à sa vraie forme,
// horloge simulée. Puis le vrai « Tout télécharger » : la VRAIE route api/compte.js `mode=mes-donnees&pieces=0`, tirée par le
// vrai assembleur (src/exportRgpd.js → src/toutTelecharger.js), relu par la vraie restauration (`planRestauration`).
//   G-a  abonnement lu ET terminé : ACCES_OFFERT ⇒ rien (aujourd'hui) ; accès ouvert / pas su ⇒ rien ; un essai, `paused`,
//        Stripe muet ⇒ rien ;
//   G-b  183 jours : avant, rien ;          G-c  l'avis PROUVÉ parti 30 j avant, à SON adresse confirmée ;
//   G-d  revenu (connexion, app ouverte, abonnement relu) ⇒ rien ;   G-e  propriétaire (même pas déclaré) et neutre ⇒ rien ;
//   SMTP absent ⇒ rien, jamais ; seules SES lignes partent ; la pierre tombale (des nombres, ni e-mail ni identifiant) ;
//   export → import rend les N°, les prix d'achat, le registre URSSAF À L'IDENTIQUE ; l'import ne remplace JAMAIS ; un N°
//   n'est jamais redonné à un autre article.
// Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require(require('path').join(__dirname, '_horloge-notif.cjs'));
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');

if (process.argv.includes('--prouve')) {
  const { prouver } = require('./_mutations-audit.cjs');
  const CP = 'api/_lib/clients-partis.js';
  prouver(__filename, path.join(__dirname, '..'), {
    'accès offert ignoré (a)': [[CP, "if (accesOffert !== false) return { fait: false, arret: 'acces offert : rien efface' };", '']],
    'accès du vendeur pas relu (a)': [[CP, "if (ac !== false) { ign(ac === true ? 'acces ouvert' : 'acces pas su'); continue; }", '']],
    'accès « pas su » pris pour coupé (a)': [[CP, 'if (ac !== false) {', 'if (ac === true) {']],
    'un essai compte comme terminé (a)': [[CP, 'if (Number.isFinite(te) && te > 0 && t <= te + 86400) return null;', '']],
    '60 jours au lieu de 183 (b)': [[CP, 'export const JOURS_GARDE = 183;', 'export const JOURS_GARDE = 60;']],
    'effacé sans avis prouvé (c)': [[CP, "if (avisProuve(avis, fin)) return maintenant >= dateEffacement(fin, avis) ? 'supprimer' : null;", "return 'supprimer';"]],
    'pas de délai après l’avis (c)': [[CP, 'export const DELAI_APRES_AVIS_JOURS = 30;', 'export const DELAI_APRES_AVIS_JOURS = 0;']],
    'adresse de l’avis pas comparée (c)': [[CP, 'if (empreinteAdresse(adr.email) !== avisLu.empreinte) {', 'if (false) {']],
    'retour depuis l’avis ignoré (d)': [[CP, 'export function revenuDepuis(avis, derniereConnexion = null) {', 'export function revenuDepuis(avis, derniereConnexion = null) { return false;']],
    'connexion « pas sue » acceptée (d)': [[CP, "if (!Number.isFinite(derniere)) { ign('connexion pas sue : rien efface'); continue; }", '']],
    'abonnement pas relu avant (d)': [[CP, "if (!ligneAbo || !ligneAbo[0] || !STATUTS_FINIS.includes(ligneAbo[0].statut)) {", 'if (false) {']],
    'propriétaire pas épargné (e)': [[CP, "if (owner === proprio || owner === envProprio) { ign('proprietaire'); continue; }", '']],
    'propriétaire pas déclaré accepté (e)': [[CP, "if (!UUID.test(String(proprio || ''))) return { fait: false, arret: 'proprietaire pas declare' };", '']],
    'neutre pas écarté (e)': [[CP, "if (!UUID.test(owner) || owner === PROPRIETAIRE_NEUTRE) { ign('identifiant'); continue; }", "if (!UUID.test(owner)) { ign('identifiant'); continue; }"]],
    'SMTP absent ignoré': [[CP, "if (!cfg.pret) return { fait: false, arret: 'smtp non configure : rien efface', manque: cfg.manque };", '']],
    'pierre tombale oubliée': [[CP, 'await noterJournal({ url, service, owner, ok: r.ok, nombres:', 'void ({ url, service, owner, ok: r.ok, nombres:']],
    'effacement hors de SES lignes': [['api/_lib/suppression-compte.js', 'donnees: `app_data?owner=eq.${o}`,', 'donnees: `app_data?id=not.is.null`,']],
    'export avec les PDF': [['src/exportRgpd.js', "${sansPieces ? '&pieces=0' : ''}", '']],
    'import qui remplace': [['src/toutTelecharger.js', "if (presents.has(parNum ? cn(s) : s)) { if (stable(base[s]) !== stable(v)) compte.gardes++; continue; }", '']],
    'import qui redonne un N° à un autre article': [['src/toutTelecharger.js', "if (autre) { conflits.push({ cle: CLE_FICHES, id, numero: numDe(fi), raison: 'numero-porte-par-un-autre-article' }); continue; }", '']],
    'prix rangé sous un N° pris par un autre': [['src/toutTelecharger.js', "if (numero && !libre(numero)) { conflits.push({ cle: k, sous: s, numero, raison: 'numero-porte-par-un-autre-article' }); continue; }", '']],
  }, ['scripts', 'public']);
  return;
}
if (process.argv.includes('--base')) {
  const ici = path.join(__dirname, '..');
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'purge-base-'));
  cp.execSync(`git -C "${ici}" archive origin/main api src public package.json | tar -x -C "${t}"`);
  fs.symlinkSync(fs.realpathSync(path.join(ici, 'node_modules')), path.join(t, 'node_modules'));
  const r = cp.spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t }, encoding: 'utf8', timeout: 300000 });
  const rouges = ((r.stdout || '').match(/^❌/gm) || []).length;
  fs.rmSync(t, { recursive: true, force: true });
  console.log(`${r.status !== 0 && rouges ? '✅' : '❌'} sur origin/main : ${r.status !== 0 && rouges ? 'ROUGE (' + rouges + ' rouge(s))' : 'VERT — le contrôle ne voit rien'}`);
  process.exit(r.status !== 0 && rouges ? 0 : 1);
}

const F = require('./_faux-compte-rgpd.cjs');
const { A, B, P, NEUTRE, etat, reset } = F;
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : ''}`); };
const essaie = async (m, f) => { try { await f(); } catch (e) { dit(false, m, String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')); } };
const fin = () => { console.log(`\n${ko ? '❌' : '✅'} audit-purge-inactifs : ${ok} verts, ${ko} rouge(s)`); process.exit(ko ? 1 : 0); };

const JOUR = 864e5;
const T0 = Date.parse('2026-03-02T10:00:00Z');           // la fin de l'abonnement de A (Stripe), après 3 mois payés
const jour = (n) => T0 + n * JOUR;
const iso = (t) => new Date(t).toISOString();
// Ce que la fausse base ne savait pas encore servir : la règle d'accès PAR vendeur (clé de service), la dernière connexion,
// la ligne `abonnements` d'UN vendeur. Tout le reste : _faux-compte-rgpd.cjs, tel quel.
const extra = { acces: {}, connexion: {}, confirme: {}, panneAbo: false };
const fauxPlus = async (url, opts = {}) => {
  const u = decodeURIComponent(String(url)), h = opts.headers || {}, service = String(h.apikey || '') === F.SERVICE;
  if (u.includes('/rest/v1/rpc/vrm_acces_pour')) {
    if (!service) return new Response('{"message":"permission denied"}', { status: 401 });
    if (etat.pannes.has('rpc')) return new Response('<html>522</html>', { status: 522 });
    const qui = JSON.parse(opts.body || '{}').u;
    const v = Object.prototype.hasOwnProperty.call(extra.acces, qui) ? extra.acces[qui] : (qui === P ? true : etat.base.abonnements[qui] && etat.base.abonnements[qui].statut === 'canceled' ? false : true);
    return new Response(JSON.stringify(v), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  if (u.includes('/auth/v1/admin/users/') && (opts.method || 'GET') === 'GET' && service) {
    const id = u.split('/admin/users/')[1];
    if (etat.pannes.has('admin')) return new Response('<html>522</html>', { status: 522 });
    if (!etat.base.utilisateurs.has(id)) return new Response('{}', { status: 404 });
    return new Response(JSON.stringify({ id, email: F.EMAIL[id], email_confirmed_at: extra.confirme[id] === false ? null : '2026-01-01T00:00:00Z', created_at: '2025-12-01T00:00:00Z', last_sign_in_at: extra.connexion[id] === undefined ? '2026-02-20T10:00:00Z' : extra.connexion[id], user_metadata: { langue: 'fr' } }), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  const ma = /\/rest\/v1\/abonnements\?owner=eq\.([0-9a-f-]{36})&select=statut&limit=1$/.exec(u);
  if (ma && service) {
    if (extra.panneAbo) return new Response('<html>522</html>', { status: 522 });
    const l = etat.base.abonnements[ma[1]];
    return new Response(JSON.stringify(l ? [{ statut: l.statut }] : []), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  return F.faux(url, opts);
};
global.fetch = fauxPlus;

const subPaye = (id, client) => ({ id, customer: client, status: 'canceled', ended_at: Math.floor(T0 / 1000), trial_end: Math.floor((T0 - 92 * JOUR) / 1000) });
const prepare = () => {
  reset();
  extra.acces = {}; extra.connexion = {}; extra.confirme = {}; extra.panneAbo = false;
  const b = etat.base;
  b.app_data.push({ owner: A, id: 'vrm_notes', data: { x: 1 } });
  b.abonnements[A] = { owner: A, statut: 'canceled', client_stripe: 'cus_A', abonnement_stripe: 'sub_A', mode_test: false };
  b.subs.sub_A = subPaye('sub_A', 'cus_A');
  b.abonnements[P] = { owner: P, statut: 'canceled', client_stripe: 'cus_P', abonnement_stripe: 'sub_P', mode_test: false };
  b.subs.sub_P = subPaye('sub_P', 'cus_P');
};
const lAvis = (o) => (etat.base.app_data.find((l) => l.owner === o && l.id === 'vrm_depart_avis') || {}).data;
const poserAvis = (o, data) => { etat.base.app_data = etat.base.app_data.filter((l) => !(l.owner === o && l.id === 'vrm_depart_avis')); etat.base.app_data.push({ owner: o, id: 'vrm_depart_avis', data }); };
let mails = [];
const envoyer = async (m) => { mails.push(m); return { issue: 'envoye' }; };
const intacteA = () => etat.base.utilisateurs.has(A) && etat.base.app_data.some((l) => l.owner === A && l.id === 'main') && etat.base.vinted_accounts.some((l) => l.owner === A);
const effaceA = () => !etat.base.utilisateurs.has(A) && !etat.base.app_data.some((l) => l.owner === A && l.id === 'main') && !etat.base.vinted_accounts.some((l) => l.owner === A);
const SMTP = { RELANCES_SMTP_HOTE: 'smtp.exemple.test', RELANCES_SMTP_PORT: '465', RELANCES_SMTP_UTILISATEUR: 'u', RELANCES_SMTP_MOT_DE_PASSE: 'p', RELANCES_EXPEDITEUR: 'vrm@exemple.test' };

(async () => {
  process.env.SUPABASE_SERVICE_KEY = F.SERVICE;
  process.env.STRIPE_SECRET_KEY = 'sk_live_banc';
  Object.assign(process.env, SMTP);
  let mod, reglages, tt;
  try {
    mod = await import('file://' + path.join(R, 'api', '_lib', 'clients-partis.js'));
    reglages = await import('file://' + path.join(R, 'src', 'accueil-reglages.js'));
  } catch (e) { dit(false, 'api/_lib/clients-partis.js se charge', e.message.split('\n')[0]); return fin(); }
  try { tt = await import('file://' + path.join(R, 'src', 'toutTelecharger.js')); } catch (e) { dit(false, 'src/toutTelecharger.js se charge', e.message.split('\n')[0]); }
  // La mémoire de 15 s / 1 min de `accesVendeur` (api/_lib/abonnement.js) vit en temps RÉEL : vidée à chaque passage simulé.
  let oublier = () => {}; try { oublier = (await import('file://' + path.join(R, 'api', '_lib', 'abonnement.js'))).oublierAcces || oublier; } catch (_) {}
  const passe = (maintenant, o = {}) => { oublier(); return mod.passageClientsPartis({ maintenant, envoyer, accesOffert: false, ...o }); };
  // Mène A jusqu'à un avis PROUVÉ parti (jour `j`) puis au premier constat (jour `c`) : prêt à être effacé au passage suivant.
  const jusquAuConstat = async (j = 154, c = 184) => { await passe(jour(j)); await passe(jour(c)); mails = []; };

  console.log('── Le branchement');
  await essaie('cron', async () => {
    const sr = fs.readFileSync(path.join(R, 'api', 'ship-reminders.js'), 'utf8').replace(/\/\/[^\n]*/g, '');
    dit(/passageClientsPartis\(\{ maintenant: debutCron/.test(sr), 'le cron du matin (api/ship-reminders.js, fonction existante) lance le passage');
    const nApi = fs.readdirSync(path.join(R, 'api')).filter((f) => /\.js$/.test(f)).length;
    dit(nApi <= 12, `aucune fonction serverless de plus (${nApi}/12)`);
    const migr = cp.execSync(`git -C "${path.join(__dirname, '..')}" diff --name-only origin/main -- supabase/migrations`, { encoding: 'utf8' }).trim();
    dit(!migr, 'aucune migration ajoutée (rien à appliquer)', migr);
    dit(typeof mod.JOURS_GARDE === 'number' && mod.JOURS_GARDE === 183 && mod.JOURS_PREVENANCE === 30 && mod.DELAI_APRES_AVIS_JOURS === 30, '183 jours de garde, avis 30 jours avant, effacement au moins 30 jours après l’avis', [mod.JOURS_GARDE, mod.JOURS_PREVENANCE, mod.DELAI_APRES_AVIS_JOURS]);
  });

  console.log('\n── (a) ACCES_OFFERT : aujourd’hui, rien n’est jamais effacé');
  await essaie('acces offert', async () => {
    dit(reglages.ACCES_OFFERT === true, 'la vitrine dit « accès offert » aujourd’hui (src/accueil-reglages.js)');
    prepare(); mails = [];
    const r1 = await mod.passageClientsPartis({ maintenant: jour(160), envoyer });   // le DÉFAUT : la vraie vitrine
    poserAvis(A, { pour: iso(T0), at: iso(jour(154)), issue: 'envoye', empreinte: mod.empreinteAdresse ? mod.empreinteAdresse(F.EMAIL[A]) : 'x', constat: { pour: iso(T0), at: iso(jour(250)) } });
    const r2 = await mod.passageClientsPartis({ maintenant: jour(300), envoyer });
    dit(!mails.length && intacteA() && !etat.deletes.length && !etat.stripe.length && r1.fait === false && r2.fait === false, 'avec l’accès offert : ni avis (5 mois), ni effacement (10 mois, avis et constat posés), ni même une lecture Stripe', { r1, r2, d: etat.deletes });
    dit(mod.effacementPourEcran && mod.effacementPourEcran({ fin: T0, maintenant: jour(10), smtpPret: true, acces: false, proprietaire: false }) === null, 'l’app ne montre AUCUNE date d’effacement tant que l’accès est offert');
  });

  console.log('\n── Le calendrier (accès payant, tout en règle)');
  await essaie('calendrier', async () => {
    prepare(); mails = [];
    await passe(jour(150));
    dit(!mails.length && intacteA(), '150 jours : rien');
    const r = await passe(jour(154));
    const m = mails[0] || {};
    dit(mails.length === 1 && m.a === F.EMAIL[A] && r.avis === 1, '154 jours (5 mois) : UN avis, à SON adresse', mails.map((x) => x.a));
    const quand = new Date(jour(184)).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: 'numeric' });
    dit(new RegExp(quand.replace(/\//g, '\\/')).test(m.sujet || '') && /Tout télécharger/.test(m.texte || '') && /numéros de rangement/.test(m.texte || '') && /prix d’achat/.test(m.texte || '') && /URSSAF/.test(m.texte || '') && /reprenez l’abonnement/.test(m.texte || '') && /https:\/\/vrm\.center\/\?tab=settings/.test(m.texte || '') && !m.pieces && !m.attachments,
      '… qui dit QUOI (articles, N°, prix, URSSAF), QUAND (30 j après l’avis) et COMMENT garder (reprendre, « Tout télécharger »), un lien, aucune pièce jointe', (m.sujet || '') + ' | ' + String(m.texte || '').slice(0, 400));
    const av = lAvis(A);
    dit(av && av.issue === 'envoye' && av.at === iso(jour(154)) && typeof av.empreinte === 'string' && !JSON.stringify(av).includes('@'), 'l’avis est RANGÉ (issue, date, empreinte de l’adresse — jamais l’adresse)', av);
    await passe(jour(155)); await passe(jour(170));
    dit(mails.length === 1, 'les passages suivants : aucun autre avis');
    await passe(jour(183.5));
    dit(intacteA() && !lAvis(A).constat, '183,5 jours : rien (l’avis n’a que 29 jours)');
    const r1 = await passe(jour(184));
    dit(intacteA() && lAvis(A).constat, '184 jours : le premier constat seulement', r1.ignores);
    mails = [];
    const dePSaufA = () => etat.base.app_data.filter((l) => l.owner === P && !(l.data && l.data.de === A)).length;   // (les signalements envoyés PAR A, rangés chez P, sont à A)
    const avant = { B: etat.base.app_data.filter((l) => l.owner === B).length, P: dePSaufA(), neutreB: etat.base.app_data.filter((l) => l.owner === NEUTRE && l.data && l.data.owner === B).length, vaB: etat.base.vinted_accounts.filter((l) => l.owner === B).length };
    const r2 = await passe(jour(185));
    const restent = etat.base.app_data.filter((l) => l.owner === A).map((l) => l.id).sort().join(',');
    dit(r2.supprimes === 1 && effaceA() && restent === 'email_invoice_av902,email_invoice_tx901' && !etat.base.app_data.some((l) => l.owner === NEUTRE && l.data && l.data.owner === A && /^(jeton_|vrm_email_preuve_)/.test(l.id)) && !etat.base.detourage_usage.some((l) => l.owner === A),
      '185 jours : A est effacé — lignes, comptes Vinted, adresses, jetons, compteurs, connexion (restent ses factures Pro, la loi)', { restent, r2 });
    dit(etat.base.app_data.filter((l) => l.owner === B).length === avant.B && dePSaufA() === avant.P && !etat.base.app_data.some((l) => l.owner === P && l.data && l.data.de === A) && etat.base.app_data.filter((l) => l.owner === NEUTRE && l.data && l.data.owner === B).length === avant.neutreB && etat.base.vinted_accounts.filter((l) => l.owner === B).length === avant.vaB && etat.base.utilisateurs.has(B) && etat.base.utilisateurs.has(P),
      'SEULES ses lignes : B (actif) et P (propriétaire) intacts, jusqu’aux lignes neutres de B');
    const j = etat.base.app_data.find((l) => l.owner === NEUTRE && /^vrm_suppression_/.test(l.id));
    const tj = JSON.stringify(j || {});
    dit(!!j && j.data && j.data.nombres && j.data.nombres.inactif6mois === 1 && j.data.nombres.donnees >= 1 && Number.isInteger(j.data.nombres.efface_donnees) && j.data.nombres.joursDepuisFin === 185 && !tj.includes(A) && !/@/.test(tj),
      'la pierre tombale : des nombres (avant, effacés, jours), sans identifiant ni e-mail', tj.slice(0, 300));
    dit(mails.length === 1 && mails[0].a === F.EMAIL[A], 'l’e-mail « compte supprimé » part (adresse lue avant)', mails.map((x) => x.sujet));
  });

  console.log('\n── (a) Abonnement LU et TERMINÉ');
  await essaie('essai', async () => {
    prepare(); mails = [];
    etat.base.subs.sub_A = { id: 'sub_A', customer: 'cus_A', status: 'canceled', ended_at: Math.floor(T0 / 1000), trial_end: Math.floor(T0 / 1000) };
    await passe(jour(160)); await passe(jour(400)); await passe(jour(401));
    dit(!mails.length && intacteA(), 'un ESSAI arrêté à sa fin (ended_at = trial_end) n’est pas « terminé » : ni avis ni effacement');
    prepare(); mails = []; etat.base.abonnements[A].statut = 'paused'; etat.base.subs.sub_A = { id: 'sub_A', customer: 'cus_A', status: 'paused', trial_end: Math.floor(T0 / 1000) };
    await passe(jour(160)); await passe(jour(400));
    dit(!mails.length && intacteA(), 'un essai fini sans carte (`paused`) : rien');
  });
  await essaie('acces ouvert / pas su', async () => {
    for (const [nom, prep] of [['accès OUVERT par la base (offert, essai)', () => { extra.acces[A] = true; }], ['accès « pas su » (la base répond 522)', () => { etat.pannes.add('rpc'); }]]) {
      prepare(); mails = []; prep();
      await passe(jour(160)); await passe(jour(190)); await passe(jour(191));
      dit(!mails.length && intacteA(), `${nom} : ni avis ni effacement`);
      prepare(); await jusquAuConstat(); prep();
      await passe(jour(186));
      dit(intacteA(), `${nom}, avis et constat déjà posés : rien n’est effacé`);
    }
  });
  await essaie('stripe pas su', async () => {
    prepare(); await jusquAuConstat(); etat.pannes.add('stripe');
    const r = await passe(jour(186));
    dit(intacteA() && r.supprimes === 0, 'Stripe muet : rien', r.ignores);
  });

  console.log('\n── (b) 183 jours');
  await essaie('183', async () => {
    prepare(); mails = [];
    poserAvis(A, { pour: iso(T0), at: iso(jour(100)), issue: 'envoye', empreinte: mod.empreinteAdresse(F.EMAIL[A]), constat: { pour: iso(T0), at: iso(jour(180)) } });
    await passe(jour(182.5));
    dit(intacteA(), 'avis parti il y a 82 j, constat posé — mais 182,5 jours depuis la fin : rien');
  });

  console.log('\n── (c) L’avis PROUVÉ parti, 30 jours avant, à SON adresse');
  await essaie('sans avis', async () => {
    prepare(); mails = [];
    poserAvis(A, { pour: iso(T0), at: iso(jour(150)), issue: 'incertain', empreinte: mod.empreinteAdresse(F.EMAIL[A]) });
    await passe(jour(250)); await passe(jour(260));
    dit(intacteA() && !mails.length, 'avis « incertain » (pas prouvé parti) : rien, jamais, et aucun autre e-mail');
    prepare(); mails = [];
    poserAvis(A, { pour: iso(T0), at: iso(jour(240)), issue: 'envoye', empreinte: mod.empreinteAdresse(F.EMAIL[A]), constat: { pour: iso(T0), at: iso(jour(248)) } });
    await passe(jour(250));
    dit(intacteA(), 'avis parti il y a 10 jours (fin depuis 250 j) : rien');
    prepare(); mails = [];
    poserAvis(A, { pour: iso(T0), at: iso(jour(154)), issue: 'envoye', constat: { pour: iso(T0), at: iso(jour(250)) } });
    await passe(jour(251));
    dit(intacteA(), 'avis sans empreinte d’adresse (on ne sait pas où il est parti) : rien');
  });
  await essaie('adresse', async () => {
    prepare(); await jusquAuConstat();
    F.EMAIL[A] = 'nouvelle.adresse@exemple.test';
    const r = await passe(jour(186));
    F.EMAIL[A] = 'vendeuse.a@exemple.test';
    dit(intacteA() && !(lAvis(A) || {}).pour, 'l’adresse du compte a changé depuis l’avis : rien, l’avis est levé (un nouveau partira)', r.ignores);
    prepare(); await jusquAuConstat(); extra.confirme[A] = false;
    await passe(jour(186));
    dit(intacteA(), 'adresse plus confirmée : rien');
    prepare(); await jusquAuConstat(); etat.pannes.add('admin');
    await passe(jour(186));
    dit(intacteA(), 'compte de connexion illisible (522) : rien');
  });
  await essaie('smtp', async () => {
    prepare(); await jusquAuConstat();
    for (const k of Object.keys(SMTP)) delete process.env[k];
    const r = await passe(jour(186)); const r2 = await passe(jour(400));
    prepare(); mails = [];
    const r3 = await passe(jour(160));
    Object.assign(process.env, SMTP);
    dit(etat.base.utilisateurs.has(A) && !mails.length && r.fait === false && r2.fait === false && r3.fait === false && /smtp/.test(r.arret || ''), 'SMTP pas configuré : aucun avis, et RIEN n’est effacé — même avis et constat déjà posés, même à 400 jours', [r.arret, r2.arret, r3.arret]);
  });

  console.log('\n── (d) Revenu depuis l’avis');
  await essaie('connexion', async () => {
    prepare(); await jusquAuConstat();
    extra.connexion[A] = iso(jour(170));
    const r = await passe(jour(186));
    dit(intacteA() && !(lAvis(A) || {}).pour, 'connecté après l’avis : rien, l’avis est levé', r.ignores);
    mails = [];
    await passe(jour(187));
    dit(mails.length === 1 && intacteA(), '… un NOUVEL avis part au passage suivant (la date recule)');
    prepare(); await jusquAuConstat(); extra.connexion[A] = 'pas-une-date';
    await passe(jour(186));
    dit(intacteA(), 'dernière connexion illisible (« pas su ») : rien');
  });
  await essaie('app ouverte', async () => {
    prepare(); await jusquAuConstat();
    const e = await mod.effacementDuCompte({ owner: A, sub: etat.base.subs.sub_A, acces: false, proprietaire: false, maintenant: jour(175), accesOffert: false });
    dit(e && e.le && Number.isFinite(Date.parse(e.le)), 'l’app ouverte après l’avis : la date est rendue', e);
    dit((lAvis(A) || {}).revuLe === iso(jour(175)), '… et l’ouverture est notée (`revuLe`)', lAvis(A));
    await passe(jour(186));
    dit(intacteA(), 'app ouverte depuis l’avis : rien n’est effacé');
  });
  await essaie('abonnement relu', async () => {
    prepare(); await jusquAuConstat(); extra.panneAbo = true;
    await passe(jour(186));
    dit(intacteA(), 'sa ligne d’abonnement illisible juste avant : rien');
    prepare(); await jusquAuConstat();
    etat.base.subs.sub_A2 = { id: 'sub_A2', customer: 'cus_A', status: 'active' };
    await passe(jour(186));
    dit(intacteA(), 'réabonné chez Stripe (nouvel abonnement) : rien');
  });

  console.log('\n── (e) Le propriétaire et le neutre');
  await essaie('proprio', async () => {
    prepare(); mails = [];
    extra.acces[P] = false;
    poserAvis(P, { pour: iso(T0), at: iso(jour(154)), issue: 'envoye', empreinte: mod.empreinteAdresse(F.EMAIL[P]), constat: { pour: iso(T0), at: iso(jour(250)) } });
    await passe(jour(160)); await passe(jour(300));
    dit(etat.base.utilisateurs.has(P) && etat.base.app_data.some((l) => l.owner === P && l.id === 'main') && !mails.some((m) => m.a === F.EMAIL[P]), 'le propriétaire (abonnement terminé, accès coupé, avis et constat posés) : jamais prévenu, jamais effacé');
    prepare(); mails = []; etat.proprioReglage = null;
    const r = await passe(jour(160));
    dit(r.fait === false && !mails.length, 'propriétaire de l’installation PAS DÉCLARÉ : le passage s’arrête', r);
    prepare(); mails = []; etat.pannes.add('reglages');
    const r2 = await passe(jour(160));
    dit(r2.fait === false && !mails.length, 'propriétaire « pas su » : le passage s’arrête', r2);
    prepare(); mails = [];
    etat.base.abonnements[NEUTRE] = { owner: NEUTRE, statut: 'canceled', client_stripe: 'cus_N', abonnement_stripe: 'sub_N', mode_test: false };
    etat.base.subs.sub_N = subPaye('sub_N', 'cus_N'); extra.acces[NEUTRE] = false;
    const r3 = await passe(jour(160));
    dit(r3.ignores && r3.ignores.identifiant === 1 && !etat.stripe.some((s) => /sub_N/.test(s.chemin)), 'le propriétaire NEUTRE (00000000-…) : écarté avant toute lecture', r3.ignores);
  });

  console.log('\n── « Pas su » sur une lecture');
  await essaie('pas su', async () => {
    for (const [nom, panne] of [['avis illisible', () => etat.pannesMotif.push({ re: /vrm_depart_avis&select=data/, m: 'GET' })], ['inventaire illisible', () => etat.pannesMotif.push({ re: /select=id&limit=1|select=owner&limit=1/, m: 'GET' })], ['abonnements illisibles', () => etat.pannes.add('abonnements')]]) {
      prepare(); await jusquAuConstat(); panne();
      await passe(jour(186)); await passe(jour(187));
      dit(intacteA(), `${nom} : rien n’est effacé`);
    }
  });

  console.log('\n── L’écran : la date montrée');
  await essaie('ecran', async () => {
    const E = mod.effacementPourEcran;
    const base = { fin: T0, smtpPret: true, acces: false, proprietaire: false, accesOffert: false };
    const e1 = E({ ...base, maintenant: jour(20) });
    dit(e1 && e1.le === iso(jour(183)), 'sans avis encore : fin + 183 jours', e1);
    const e2 = E({ ...base, maintenant: jour(170) });
    dit(e2 && Date.parse(e2.le) >= jour(170) + 31 * JOUR, 'en retard sur l’avis : au moins 31 jours plus tard (jamais une date qui ne tiendra pas)', e2);
    dit(E({ ...base, smtpPret: false, maintenant: jour(20) }) === null && E({ ...base, acces: null, maintenant: jour(20) }) === null && E({ ...base, acces: true, maintenant: jour(20) }) === null && E({ ...base, proprietaire: true, maintenant: jour(20) }) === null,
      'SMTP absent, accès pas su ou ouvert, propriétaire : aucune date');
    const route = fs.readFileSync(path.join(R, 'api', 'compte.js'), 'utf8');
    dit(/effacement: acc\.voirComme \? null : await effacementDuCompte\(\{ owner: u\.id, sub, acces: acc\.acces, proprietaire: acc\.proprietaire \}\)/.test(route), 'la route `mode=abonnement` la rend (même règle que le passage)');
  });

  // ══ « TOUT TÉLÉCHARGER » → RESTAURER ════════════════════════════════════
  console.log('\n── « Tout télécharger » : la vraie route, puis la restauration');
  if (!tt) { dit(false, 'src/toutTelecharger.js manque'); return fin(); }
  const { appeler } = require('./_monde-paiement.cjs');
  const AA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', BB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', PROPRIO = '99999999-9999-4999-8999-999999999999';
  const SERV = 'sb_secret_tout';
  const JETONS = { 'aa.bb.A': { id: AA, email: 'a@exemple.test', created_at: '2026-01-01T10:00:00Z' } };
  const MAIN_A = {
    vinted_annonce_numeros: { 7001: { numero: '1', buyPrice: 35, titre: 'Air Max 90 42' }, 7002: { numero: '2', buyPrice: 40, titre: 'Air Max 90 42' }, 7003: { numero: 'B125', titre: 'Jordan 1' }, 7004: { titre: 'sans numéro' } },
    vinted_used_numeros: ['1', '2', '3', 'B125'],
    vinted_buyprice_by_num: { 1: 35, 2: 40, 3: 22.5, B125: 60 },
    vrm_urssaf_declare: { '2026-01': { ids: ['t1', 't2'], at: '2026-02-10T10:00:00Z' }, '2026-02': { ids: ['t3'], at: '2026-03-10T10:00:00Z' } },
    vrm_notes_paires: { 'n:1': 'tache semelle gauche', 'n:2': 'boîte abîmée', 'a:7004': 'à photographier' },
    vinted_achat_notes: { tx9: 'lot de 3' },
    vrm_prenom: 'Aline', vinted_regime: 'micro', vinted_dark: true,
    vrm_numerotation: { version: 2, coupure: '2026-01-01' },
    vrm_widget_token: 'AAA-CLEWIDGET',
  };
  const baseExport = {
    app_data: [
      { owner: AA, id: 'main', data: MAIN_A },
      { owner: AA, id: 'vinted_sales', data: { payload: [{ id: 1, title: 'vente', price: { amount: '42.0' } }], capturedAt: '2026-02-01T10:00:00Z' } },
      { owner: AA, id: 'harvest_111_label_555', meta: { pages: 1 }, data: { pdf: 'JVBERi0xLjQKAAAPDF'.repeat(40) } },
      { owner: AA, id: 'email_bord_9', meta: { taille: 9000 }, data: { pdf: 'JVBERi0xLjQKAAABORD'.repeat(40) } },
      { owner: BB, id: 'main', data: { vinted_annonce_numeros: { 9001: { numero: '1', titre: 'BBB' } }, vrm_prenom: 'BBB-prenom' } },
    ],
    vinted_accounts: [{ owner: AA, vinted_user_id: '111', login: 'aaa', domain: 'www.vinted.fr' }],
    abonnements: [{ owner: AA, statut: 'canceled', plan: 'pro', client_stripe: 'cus_A' }],
  };
  const like = (motif) => new RegExp('^' + motif.split('*').map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$');
  const valeur = (l, c) => { const m = /^data->>(.+)$/.exec(c); return m ? (l.data && l.data[m[1]] != null ? String(l.data[m[1]]) : null) : (l[c] == null ? null : String(l[c])); };
  const cond = (l, c, op, v) => { const x = valeur(l, c); if (op === 'eq') return x === v; if (op === 'gt') return x != null && x > v; if (op === 'like') return x != null && like(v).test(x); if (op === 'not.like') return !(x != null && like(v).test(x)); throw new Error('op ' + op); };
  const groupe = (s) => s.split(',').map((t) => { const m = /^([a-z_>-]+)\.(not\.like|like|eq|gt)\.(.*)$/.exec(t); if (!m) throw new Error('groupe ' + t); return [m[1], m[2], m[3]]; });
  const servir = (u) => {
    const url = new URL(u), table = url.pathname.split('/').pop();
    let l = (baseExport[table] || []).slice(); let select = null, order = null, limit = null;
    for (const [k, v] of url.searchParams) {
      if (k === 'select') { select = v; continue; } if (k === 'order') { order = v; continue; } if (k === 'limit') { limit = Number(v); continue; }
      if (k === 'and') { const g = groupe(v.slice(1, -1)); l = l.filter((x) => g.every(([c, o, w]) => cond(x, c, o, w))); continue; }
      if (k === 'or') { const g = groupe(v.slice(1, -1)); l = l.filter((x) => g.some(([c, o, w]) => cond(x, c, o, w))); continue; }
      const m = /^(eq|gt|like|not\.like)\.(.*)$/.exec(v); if (!m) throw new Error('filtre ' + k + '=' + v);
      l = l.filter((x) => cond(x, k, m[1], m[2]));
    }
    if (order === 'id.asc') l.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    if (limit != null) l = l.slice(0, limit);
    if (select) { const ch = select.split(',').map((s) => { const m = /^([a-z_]+):(.+)$/.exec(s); return m ? [m[1], m[2]] : [s, s]; }); l = l.map((x) => Object.fromEntries(ch.map(([n, c]) => [n, /^data->>/.test(c) ? valeur(x, c) : x[c] === undefined ? null : x[c]]))); }
    return l;
  };
  const requetes = [];
  global.fetch = async (u, o = {}) => {
    u = String(u); const h = o.headers || {};
    if (u.includes('/auth/v1/user')) { const j = JETONS[String(h.Authorization || h.authorization || '').replace('Bearer ', '')]; return new Response(JSON.stringify(j || { msg: 'x' }), { status: j ? 200 : 401 }); }
    if (u.includes('/rest/v1/vrm_reglages')) return new Response(JSON.stringify([{ valeur: PROPRIO }]), { status: 200 });
    if (u.includes('/rest/v1/')) { requetes.push(u); try { return new Response(JSON.stringify(servir(u)), { status: 200, headers: { 'content-type': 'application/json' } }); } catch (e) { return new Response(JSON.stringify({ message: String(e.message) }), { status: 400 }); } }
    return new Response('{}', { status: 404 });
  };
  process.env.SUPABASE_SERVICE_KEY = SERV; delete process.env.VRM_OWNER_UID;
  let texte = '', res = null;
  await essaie('export', async () => {
    const brut = (await import('file://' + path.join(R, 'api', 'compte.js'))).default;
    let vider = null; try { vider = (await import('file://' + path.join(R, 'api', '_lib', 'debit-vendeur.js')))._viderDebits; } catch (_) {}
    const route = (q, r) => { if (typeof vider === 'function') vider(); return brut(q, r); };
    let blob = null, nomF = '';
    res = await tt.telechargerTout({
      entetes: () => ({ authorization: 'Bearer aa.bb.A' }),
      fetcher: async (u, o) => { const q = Object.fromEntries(new URL(u, 'http://x').searchParams); const r = await appeler(route, { method: 'GET', query: q, headers: o.headers }); if (process.env.PURGE_DEBUG) console.log(r.code, JSON.stringify(r.corps).slice(0, 300)); return new Response(JSON.stringify(r.corps), { status: r.code || 200 }); },
      telecharger: (b, nom) => { blob = b; nomF = nom; }, maintenant: Date.parse('2026-08-01T10:00:00Z'),
    });
    texte = blob ? await blob.text() : '';
    const f = texte ? JSON.parse(texte) : {};
    dit(res && res.ok && /^VRM-tout-2026-08-01\.json$/.test(nomF) && f.format === 'vrm-tout-telecharger', 'UN fichier JSON, nommé et daté', { res, nomF });
    dit(Array.isArray(f.lignes) && f.lignes.some((l) => l.id === 'main') && f.lignes.some((l) => l.id === 'vinted_sales') && f.compte && Array.isArray(f.compte.comptes_de_revente) && f.compte.comptes_de_revente.length === 1, '… tout ce qui est à lui : ses lignes, ses comptes, son abonnement');
    dit(!/JVBERi0/.test(texte) && f.resumes.some((r) => r.id === 'harvest_111_label_555') && f.resumes.some((r) => r.id === 'email_bord_9') && /PDF/.test(f.sans_pdf || '') && /ne sont PAS dans ce fichier/.test(f.sans_pdf || ''), '… SANS les octets des PDF : leur résumé seulement, et le fichier le DIT', String(f.sans_pdf).slice(0, 120));
    dit(!/BBB/.test(texte) && !/AAA-CLEWIDGET/.test(texte), '… rien de B, aucune clé (widget)');
    dit(requetes.length > 0 && requetes.every((u) => /owner=eq\.|parrain=eq\.|filleul=eq\.|beneficiaire=eq\.|vrm_reglages/.test(decodeURIComponent(u))) && !requetes.some((u) => /[?&]select=data(&|$)/.test(u) && /label|bord|or=/.test(decodeURIComponent(u))), 'lu par projections, toujours filtré sur SON identifiant, jamais `select=data` sur les lignes lourdes', requetes.filter((u) => !/owner=eq\./.test(decodeURIComponent(u))).slice(0, 3));
  });
  // SYNC_KEYS de l'app, lues dans sa source (les clés écrites en clair).
  const app = require('./_source-app.cjs').lireBrut(path.join(R, 'src', 'App.jsx'), 'utf8');
  const bloc = (app.split('const SYNC_KEYS = [')[1] || '').split('\n];')[0];
  const SYNC = [...bloc.replace(/\/\/[^\n]*/g, '').matchAll(/'([a-z_0-9]+)'/g)].map((m) => m[1]);
  const appliquer = (plan, ici) => { for (const [k, v] of plan.ecrire) ici[k] = v; return ici; };
  await essaie('import compte neuf', async () => {
    dit(SYNC.includes('vinted_annonce_numeros') && SYNC.includes('vrm_urssaf_declare') && SYNC.includes('vinted_buyprice_by_num') && SYNC.includes('vrm_notes_paires'), 'les clés restaurées sont celles que l’app synchronise (SYNC_KEYS)', SYNC.length);
    const s = tt.lireSauvegarde(texte);
    dit(s.ok && s.cles && s.cles.vinted_annonce_numeros, 'le fichier se relit', s.raison);
    const ici = {};
    const plan = tt.planRestauration({ cles: s.cles, actuel: (k) => ici[k], synchro: SYNC });
    appliquer(plan, ici);
    const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    dit(eq(ici.vinted_annonce_numeros, MAIN_A.vinted_annonce_numeros), 'compte NEUF : les numéros de rangement reviennent À L’IDENTIQUE (fiches par identité d’annonce)', ici.vinted_annonce_numeros);
    dit(eq([...ici.vinted_used_numeros].sort(), [...MAIN_A.vinted_used_numeros].sort()), '… le pool des N° aussi', ici.vinted_used_numeros);
    dit(eq(ici.vinted_buyprice_by_num, MAIN_A.vinted_buyprice_by_num), '… les prix d’achat, à l’identique', ici.vinted_buyprice_by_num);
    dit(eq(ici.vrm_urssaf_declare, MAIN_A.vrm_urssaf_declare), '… le registre URSSAF « J’ai déclaré », à l’identique', ici.vrm_urssaf_declare);
    dit(eq(ici.vrm_notes_paires, MAIN_A.vrm_notes_paires) && eq(ici.vinted_achat_notes, MAIN_A.vinted_achat_notes) && ici.vrm_prenom === 'Aline' && ici.vinted_regime === 'micro', '… les notes et les réglages');
    dit(!('vrm_numerotation' in ici) && !('vrm_widget_token' in ici) && !('vinted_accounts' in ici), 'jamais le marqueur de numérotation (le serveur), une clé, ni les comptes');
    dit(!plan.conflits.length && plan.compte.numeros === 3 && plan.compte.urssaf === 2, 'aucun conflit, et l’aperçu compte (3 N°, 2 mois déclarés)', plan.compte);
    const encore = tt.planRestauration({ cles: s.cles, actuel: (k) => ici[k], synchro: SYNC });
    dit(!encore.ecrire.length, 'réimporté une seconde fois : plus rien à écrire', encore.ecrire.map((e) => e[0]));
  });
  await essaie('import compte pas vide', async () => {
    const s = tt.lireSauvegarde(texte);
    const ici = {
      vinted_annonce_numeros: { 8800: { numero: '2', titre: 'Air Max 90 42' }, 7001: { numero: '1', buyPrice: 99 } },
      vinted_used_numeros: ['1', '2'],
      vinted_buyprice_by_num: { 1: 99 },
      vrm_urssaf_declare: { '2026-01': { ids: ['t1'], at: '2026-02-11T10:00:00Z' } },
      vrm_notes_paires: { 'n:1': 'ma note d’ici' },
      vinted_dark: false, vrm_prenom: 'Aline B.',
    };
    const avant = JSON.parse(JSON.stringify(ici));
    const plan = tt.planRestauration({ cles: s.cles, actuel: (k) => ici[k], synchro: SYNC });
    appliquer(plan, ici);
    dit(ici.vinted_buyprice_by_num['1'] === 99 && ici.vinted_annonce_numeros['7001'].buyPrice === 99 && ici.vinted_dark === false && ici.vrm_prenom === 'Aline B.' && JSON.stringify(ici.vrm_urssaf_declare['2026-01']) === JSON.stringify(avant.vrm_urssaf_declare['2026-01']) && ici.vrm_notes_paires['n:1'] === 'ma note d’ici',
      'compte PAS VIDE : rien n’est remplacé (prix, réglages, mois déclaré, note déjà là restent)', { prix: ici.vinted_buyprice_by_num, dark: ici.vinted_dark });
    dit(!ici.vinted_annonce_numeros['7002'] && ici.vinted_annonce_numeros['8800'].numero === '2' && plan.conflits.some((c) => c.id === '7002' && c.raison === 'numero-porte-par-un-autre-article'),
      'le N° 2 est porté ICI par une AUTRE annonce (même titre !) : la fiche du fichier n’est pas posée, c’est un conflit dit', plan.conflits);
    dit(ici.vinted_buyprice_by_num['2'] === undefined && ici.vrm_notes_paires['n:2'] === undefined, '… ni le prix ni la note rangés sous ce N° (ils décrivent l’autre article)', { prix: ici.vinted_buyprice_by_num, notes: ici.vrm_notes_paires });
    dit(ici.vinted_annonce_numeros['7003'].numero === 'B125' && ici.vinted_buyprice_by_num['3'] === 22.5 && ici.vinted_buyprice_by_num.B125 === 60 && ici.vrm_urssaf_declare['2026-02'] && ici.vinted_used_numeros.length >= 4 && ['1', '2'].every((n) => ici.vinted_used_numeros.includes(n)),
      'ce qui MANQUAIT est ajouté (B125, ses prix, février déclaré) ; le pool ne perd rien', ici.vinted_used_numeros);
  });
  fin();
})();
