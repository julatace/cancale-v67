#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT « QUI PAIE A ACCÈS, QUI NE PAIE PAS VOIT UN EXTRAIT » (20 déc., acces-payeur)
//  CLAUDE.md §3 « Sans abonnement » (8 nov.) : un extrait net, le reste flouté, `inert`,
//  aucune action ni export, aucune écriture ; rien n'est supprimé. Et un payeur a TOUT.
//  Récit : docs/passation/2026-12-20-chantiers-app.md (§ acces-payeur).
//
//  A. L'INVENTAIRE DES PORTES SERVEUR. Chaque fonction `api/*.js` et chaque `mode` de
//     api/compte.js est rangé dans une des trois familles ci-dessous ; un mode ou une
//     fonction NOUVEAU, pas rangé, rend l'audit rouge (on décide, on ne l'oublie pas) :
//       · `porte`  : agit pour le vendeur (écrit avec la clé de service, partage, publie,
//                    envoie) ⇒ la règle d'accès de la base (`accesVendeur`) est appelée dans
//                    le fichier nommé ;
//       · `base`   : n'écrit qu'AU NOM du vendeur (son jeton, RLS 006/027 : WITH CHECK
//                    `vrm_acces_ok`) ou par une fonction SQL qui vérifie `vrm_acces_pour` ;
//       · `libre`  : permis sans abonnement, avec SA raison (payer, résilier, se connecter,
//                    supprimer son compte, ses données personnelles, l'aide, le public…).
//  B. EXÉCUTÉ : le lien de l'aidant (api/_lib/aidant-lien.js) — abonnement coupé ⇒ ni lien
//     créé, ni stock publié, rien écrit, et un lien déjà donné ne sert plus rien ;
//     « couper » reste permis ; payeur ⇒ tout marche ; « pas su » (null) ne coupe pas.
//  C. EXÉCUTÉ : la garde d'écriture du navigateur (src/abonnement/etatAbonnement.js) et
//     l'état d'abonnement : payeur (essai, actif, résilié en cours, impayé encore ouvert,
//     propriétaire) ⇒ jamais « lecture seule » ; base fermée + aperçu ⇒ lecture seule,
//     toute écriture vers la base refusée avant de partir, les lectures passent.
//  Le flou, `inert` et les trois lignes nettes sont jugés au RENDU par le banc
//  `abonnement-propre` ; les portes comptable, lien d'aide, agenda, factures, eBay, relais
//  par leurs propres audits (exécutés) — ici on vérifie qu'aucune porte n'a été oubliée.
//  Usage : node scripts/audit-acces-payeur.cjs [--prouve]
// ═════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const L = 'api/_lib/aidant-lien.js', C = 'api/compte.js', E = 'src/abonnement/etatAbonnement.js', LS = 'src/abonnement/lectureSeule.js';   // (29 déc.) la règle « lecture seule » vit dans lectureSeule.js (l'app ET l'extension la lisent)
const MUTATIONS = {
  'aidant-sans-porte-public': [L, "    if (typeof deps.acces === 'function' && (await deps.acces(owner)) === false) return { status: 404, body: { erreur: 'lien', raison: 'coupe' } };\n", ''],
  'aidant-sans-porte-creer': [L, "    if (typeof deps.acces === 'function' && (await deps.acces(user.id)) === false) return { status: 402, body: { erreur: 'abonnement' } };\n", ''],
  'aidant-passu-coupe': [L, "if (typeof deps.acces === 'function' && (await deps.acces(user.id)) === false)", "if (typeof deps.acces === 'function' && (await deps.acces(user.id)) !== true)"],
  'compte-sans-acces-aidant': [C, 'jeton, user, corps, debit, acces: accesVendeur });', 'jeton, user, corps, debit });'],
  'garde-ouverte': [E, '    if (estActive() && estEcritureBase(url, methode, base)) {', '    if (false) {'],
  'payeur-coupe': [LS, 'x.acces === false && x.lecture === true', 'x.lecture === true'],
  'lecture-seule-debranchee': [E, '  const lectureSeule = lectureSeuleDe(x);', '  const lectureSeule = false;'],
};
const arg = process.argv.slice(2);
const mut = (arg.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (arg.includes('--prouve')) {
  let ok = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const rouges = ((r.stdout || '').match(/^❌/gm) || []).length;
    console.log(`${r.status !== 0 && rouges ? '✅' : '❌'} mutation « ${m} » : ${rouges} rouge(s)`);
    if (r.status !== 0 && rouges) ok++;
  }
  console.log(`\n${ok}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(ok === Object.keys(MUTATIONS).length ? 0 : 1);
}

// ── A. L'inventaire ─────────────────────────────────────────────────────────
// [famille, fichier où la porte doit se lire (porte seulement), raison]
const FONCTIONS = {
  'ai.js': ['libre', null, 'aucun mode actif depuis le 28 nov. (ia-sans-cle) : répond « retiré »'],
  'compte.js': ['inventaire', null, 'chaque mode ci-dessous'],
  'ebay.js': ['porte', 'api/ebay.js', 'pilote eBay pour le vendeur'],
  'email-inbound.js': ['libre', null, 'on ne jette aucun e-mail (§5) : reçu et rangé, payeur ou non'],
  'email-rattacher.js': ['libre', null, 'rattacher un e-mail en quarantaine à SA boîte (propriétaire), aucune action chez un tiers'],
  'push.js': ['porte', 'api/_lib/push.js', 'l’envoi des notifications est coupé sans abonnement'],
  'relais.js': ['porte', 'api/relais.js', 'relais vers les sites pour le vendeur'],
  'ship-reminders.js': ['porte', 'api/ship-reminders.js', 'tâches planifiées : chaque vendeur passe par accesVendeur'],
  'vinted-connect.js': ['porte', 'api/vinted-connect.js', 'relier un compte Vinted'],
  'vinted-proxy.js': ['base', null, 'lecture seule (POST/PUT/DELETE refusés), sa réserve s’écrit au nom du vendeur (RLS)'],
  'vinted-refresh.js': ['base', null, 'renouvelle ses jetons Vinted au nom du vendeur (RLS)'],
  'widget.js': ['porte', 'api/widget.js', 'le widget iPhone se tait sans abonnement'],
};
const MODES = {
  // porte : la règle d'accès est lue
  agenda: ['porte', 'api/compte.js', 'agenda partagé'], comptable: ['porte', 'api/_lib/comptable-lien.js', 'lien comptable'],
  aidant: ['porte', 'api/_lib/aidant-lien.js', 'lien de l’aidant (20 déc.)'], 'lien-aide': ['porte', 'api/_lib/lien-aide.js', 'lien d’aide'],
  'facture-pro': ['porte', 'api/compte.js', 'facture Pro'], 'facture-autre': ['porte', 'api/compte.js', 'autre facture'],
  superpdp: ['porte', 'api/compte.js', 'facturation électronique'], favoris: ['porte', 'api/_lib/favoris.js', 'messages aux favoris'],
  operations: ['porte', 'api/_lib/operations.js', 'Organisation (écrit pour un membre)'], catalogue: ['porte', 'api/_lib/catalogue-prive.js', 'catalogue privé'],
  // (21 déc., train 7 de main) Gratuit et Extension : la décision du serveur lit l'accès (`deps.accesDe`) et l'offre (`deps.planDe`).
  automatismes: ['porte', 'api/_lib/automatismes.js', 'réglages des automatismes (accès + offre lus)'], 'lignes-geste': ['porte', 'api/_lib/lignes-geste.js', 'lignes de travail d’un geste (accès + offre lus)'],
  numeroter: ['porte', 'api/_lib/numeroter-serveur.js', 'le N° dès la capture (accès + offre lus, 27 déc.)'],
  'commande-etat': ['porte', 'api/_lib/lignes-geste.js', 'prise et issue d’une commande à distance, comparer-et-échanger (accès + offre lus, 23 déc.)'],
  'lignes-tiers': ['porte', 'api/_lib/tiers-comptes.js', 'lignes lues chez Kops / V-Tools / Souk : la porte des gestes pour chaque compte Vinted (accès + offre lus, 24 déc.)'],
  'lecture-ponctuelle': ['porte', 'api/_lib/lecture-ponctuelle.js', 'fenêtre de lecture du Gratuit (accès + offre lus, 22 déc.)'],
  // (28 déc., lot v18-mcp) le connecteur Claude (OAuth) : l'accord donne à Claude la lecture de SES données ⇒ l'accès est lu (402 sinon).
  claude: ['porte', 'api/_lib/claude-acces.js', 'connecteur Claude : l’accord lit l’accès (abonnement coupé ⇒ 402, aucun jeton)'],
  'bilan-mois': ['porte', 'api/_lib/bilan-mois.js', 'e-mail du bilan'], 'bilan-semaine-mail': ['porte', 'api/_lib/bilan-semaine-mail.js', 'e-mail de la semaine'],
  // base : au nom du vendeur (RLS) ou fonction SQL qui vérifie vrm_acces_pour
  commandes: ['base', null, 'ventes et achats légers : jeton du vendeur, fonctions SQL « security invoker » (042)'],
  equipe: ['base', null, 'fonctions SQL 016 : vrm_acces_pour'], communaute: ['base', null, 'fonctions SQL 018-047 : vrm_acces_pour'],
  // libre : permis sans abonnement, chacun sa raison
  retractation: ['libre', null, 'renoncer au contrat (L221-21) ; la liste et le remboursement, propriétaire seulement'],
  risques: ['libre', null, 'SA preuve d’avoir lu les risques (27 déc.) : sa session, sa ligne seule, avant même de payer'],
  abonnement: ['libre', null, 'lire son abonnement'], checkout: ['libre', null, 'payer'], portail: ['libre', null, 'gérer son paiement'],
  'changer-plan': ['libre', null, 'changer d’offre'], resilier: ['libre', null, 'résilier'], reprendre: ['libre', null, 'reprendre'],
  pause: ['libre', null, 'mettre en pause (23 déc.)'], 'reprendre-pause': ['libre', null, 'reprendre après une pause'],
  factures: ['libre', null, 'ses factures VRM (Stripe)'], subscription: ['libre', null, 'abonnement (ancien nom)'], webhook: ['libre', null, 'Stripe → serveur'],
  'stripe-lien': ['libre', null, 'lien de paiement'], parrainage: ['libre', null, 'son code de parrainage'], affiliation: ['libre', null, 'ses codes, liens et gains de parrain ou de créateur ; tableau du propriétaire et de son délégué (23 déc.)'], partenaire: ['libre', null, 'programme partenaire'],
  partenaires: ['libre', null, 'propriétaire seulement'], 'compte-vendeur': ['libre', null, 'son compte'], supprimer: ['libre', null, 'supprimer son compte (RGPD art. 17)'],
  fermer: ['libre', null, 'fermer son compte'], 'supprimer-annuler': ['libre', null, 'annuler la suppression'], 'suppression-prevue': ['libre', null, 'suppression prévue'],
  'mes-donnees': ['libre', null, 'ses données personnelles (RGPD art. 15/20) — question posée à Julien'], 'oauth-sans-compte': ['libre', null, 'annuler un compte OAuth neuf'],
  'qr-connexion': ['libre', null, 'se connecter'], 'session-extension': ['libre', null, 'connecter l’extension (elle n’agit plus sans abonnement, 5.635)'],
  discord: ['libre', null, 'connexion Discord'], 'discord-debut': ['libre', null, 'connexion Discord'], 'discord-attente': ['libre', null, 'connexion Discord'], 'discord-deja': ['libre', null, 'connexion Discord'],
  appareils: ['libre', null, 'ses appareils connectés (sécurité)'], aide: ['libre', null, 'demander de l’aide'], signalement: ['libre', null, 'signaler un problème'],
  avis: ['libre', null, 'donner son avis'], 'rapport-extension': ['libre', null, 'rapport d’erreur de l’extension'], 'mail-essai': ['libre', null, 'un e-mail d’essai à soi-même'],
  relances: ['libre', null, 'se désinscrire / s’inscrire aux conseils'], entreprise: ['libre', null, 'chercher au registre public (lecture)'],
  photo: ['libre', null, 'afficher une photo (lecture)'], sante: ['libre', null, 'santé du service'], drapeaux: ['libre', null, 'drapeaux de déploiement (29 déc.) : lecture d’un réglage du serveur, rien du vendeur'], 'vinted-pris': ['libre', null, 'lecture'],
  'commandes-lire': ['libre', null, 'lecture (027 : la base laisse lire)'], demarrage: ['libre', null, 'lecture au démarrage'], journal: ['libre', null, 'lecture'],
  'config-extension': ['libre', null, 'public, données signées'], 'asset-absent': ['libre', null, 'public'], 'facture-lien': ['libre', null, 'lien de facture déjà émise (client)'],
  annonce: ['libre', null, 'annonce publique (propriétaire écrit)'], formateur: ['libre', null, 'page publique'], pilotage: ['libre', null, 'propriétaire seulement'],
  'profil-avatar': ['libre', null, 'sa photo de profil (son compte) ; la carte de la communauté, elle, est gardée par vrm_acces_pour'],
  'avatar-public': ['libre', null, 'public'], 'places-lancement': ['libre', null, 'public : places restantes de l’offre de lancement (deux nombres)'], 'configuration-auth': ['libre', null, 'public : réglages de connexion'], confidentialite: ['libre', null, 'lecture : vérifier le cloisonnement'],
  // (20 déc., branche des offres) rangés d'avance : ni l'un ni l'autre ne rend une donnée du vendeur.
  permis: ['libre', null, 'dit si un geste est permis : la décision du serveur (lit rpc/vrm_acces), aucune donnée'],
  'essai-sans-carte': ['libre', null, 'commencer l’essai de 3 jours (un par compte) : sans abonnement par définition'],
  parcours: ['libre', null, 'l’état du parcours de démarrage (affichage seul, aucun droit) : lu et rangé aussi au Gratuit, après l’essai'],   // (23 déc., accueil-parcours)
  // (22 déc., admin-visible) « est-ce le propriétaire ? » : un booléen sur SON propre compte (vrm_acces), aucune donnée.
  proprietaire: ['libre', null, 'dit si SON compte est le propriétaire (lecture de vrm_acces), aucune donnée'],
  // (21 déc., premier lancement, train ext 11) libérer la place d'UN de SES comptes Vinted : le propriétaire est celui de la session,
  // aucune donnée rendue (le rang libéré), migration 065 absente ⇒ 503 « pas su », rien changé.
  'liberer-place': ['libre', null, 'libérer la place d’un de ses comptes Vinted (sa session, aucune donnée rendue)'],
  // (22 déc., erreurs-rgpd) le journal des erreurs : POST = SA session range SES erreurs (re-nettoyées, bornées) ; GET = le propriétaire seul.
  erreurs: ['libre', null, 'journal des erreurs : ses erreurs nettoyées (sa session) ; la liste, propriétaire seulement'],
  mesures: ['libre', null, 'mesures anonymes'], usage: ['libre', null, 'mesures'], visite: ['libre', null, 'mesures'], alertes: ['libre', null, 'propriétaire seulement'],
  // (24 déc., train app 7) les modes arrivés avec les branches du 24 déc. : aucun n'agit chez un tiers ni ne rend une donnée de vente.
  canal: ['libre', null, 'canal test : statut de testeur (sa session) ; « Valider », propriétaire seulement (22 déc.)'],
  'compteur-public': ['libre', null, 'public : le compteur de la vitrine (nombres agrégés, prop. 94)'],
  'essai-dessus': ['libre', null, 'l’essai de l’offre du dessus d’un abonné qui paie (une fois, lu par le serveur)'],
  'prolonger-essai': ['libre', null, 'prolonger UNE fois un essai sans carte (080 ; sans abonnement par définition)'],
  'passage-calculs-vu': ['libre', null, 'marque « passage à l’offre vu » sur SON compte, aucune donnée'],
  idees: ['libre', null, 'boîte à idées : proposer et voter (support-24dec)'],
  'statut-abonnement': ['libre', null, 'e-mail de statut de SON abonnement (comptes-confiance) : choix lu et rangé sur son compte'],
  'statut-desabonner': ['libre', null, 'se désinscrire de ces e-mails (lien signé)'],
  lettre: ['libre', null, 'lettre des nouveautés et « préviens-moi » : opt-in sur son compte (arrivee-client)'],
};

(async () => {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (d != null && !c ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : '')); };
  const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' a levé : ' + (e && e.message)); } };
  const src = {};
  const lireSrc = (rel) => (src[rel] != null ? src[rel] : (src[rel] = fs.readFileSync(path.join(RACINE, rel), 'utf8')));
  for (const rel of [L, C, E, LS]) lireSrc(rel);
  if (mut) { const [f, a, b] = MUTATIONS[mut] || []; if (!f) { console.log('mutation inconnue'); process.exit(2); } if (!src[f].includes(a)) { console.log('❌ ancre introuvable : ' + mut); process.exit(1); } src[f] = src[f].replace(a, b); }
  const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|[^:'"`])\/\/.*$/, '$1')).join('\n');

  console.log('── A. L’inventaire des portes serveur');
  const fonctions = fs.readdirSync(path.join(RACINE, 'api')).filter((f) => f.endsWith('.js'));
  const nonRangees = fonctions.filter((f) => !FONCTIONS[f]);
  dit(nonRangees.length === 0, `chacune des ${fonctions.length} fonctions api/ est rangée (porte, base ou libre)`, nonRangees.join(', '));
  const modes = [...new Set([...sansCommentaires(lireSrc(C)).matchAll(/\bmode\s*===\s*'([a-z0-9-]+)'/g)].map((m) => m[1]))];
  const modesNonRanges = modes.filter((m) => !MODES[m]);
  dit(modes.length > 40 && modesNonRanges.length === 0, `chacun des ${modes.length} modes de api/compte.js est rangé`, modesNonRanges.join(', '));
  const portes = [...Object.entries(FONCTIONS), ...Object.entries(MODES)].filter(([, v]) => v[0] === 'porte');
  const sansPorte = portes.filter(([, [, f]]) => !/\baccesVendeur\b|\bdecisionServeur\b|\bdeps\.accesDe\b|rpc\/vrm_acces\b|\bdeps\.acces\b|\bacces\s*\(|typeof acces === 'function'|acces:\s*accesVendeur/.test(sansCommentaires(lireSrc(f))));
  dit(sansPorte.length === 0, `les ${portes.length} portes lisent la règle d’accès de la base`, sansPorte.map(([k, v]) => `${k} (${v[1]})`).join(', '));
  {
    const ligne = sansCommentaires(lireSrc(C)).split('\n').find((l) => /traiterAidant\(\{/.test(l)) || '';
    dit(/acces:\s*accesVendeur/.test(ligne), 'la route de l’aidant passe la règle d’accès à sa logique', ligne.trim().slice(0, 200));
  }
  // 027 : la base laisse LIRE (l'aperçu) mais WITH CHECK et DELETE gardent l'accès — la barrière des écritures « base ».
  {
    const m027 = fs.readFileSync(path.join(RACINE, 'supabase', 'migrations', '027-abonnement-apercu-et-parrainage.sql'), 'utf8');
    const m006 = fs.readFileSync(path.join(RACINE, 'supabase', 'migrations', '006-acces-abonnement.sql'), 'utf8');
    dit(/as restrictive for all to authenticated\s*\n\s*using \(\(select public\.vrm_acces_ok\(\)\)\) with check \(\(select public\.vrm_acces_ok\(\)\)\)/.test(m006)
      && /alter policy abonnement_requis on public\.%I using \(true\)/.test(m027) && /abonnement_requis_effacer/.test(m027) && !/with check \(true\)/i.test(m027),
      'la base (006 + 027) : lire oui, écrire et effacer seulement avec l’accès');
  }

  // ── B. Le lien de l'aidant, exécuté ───────────────────────────────────────
  console.log('\n── B. Le lien de l’aidant : payeur ⇒ partagé ; abonnement coupé ⇒ rien de partagé');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-acces-payeur-'));
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  fs.cpSync(path.join(RACINE, 'api', '_lib'), path.join(dir, 'api', '_lib'), { recursive: true });
  fs.writeFileSync(path.join(dir, L), src[L]);
  fs.cpSync(path.join(RACINE, 'src', 'i18n'), path.join(dir, 'src', 'i18n'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'src', 'abonnement'), { recursive: true });
  fs.writeFileSync(path.join(dir, E), src[E]);
  fs.writeFileSync(path.join(dir, LS), src[LS]);
  const A = await import(pathToFileURL(path.join(dir, L)).href);
  const ET = await import(pathToFileURL(path.join(dir, E)).href);
  const lignes = new Map();
  const journal = { ecritures: 0 };
  const lirePath = (data, p) => { let v = data; for (const seg of p.split(/->>|->/)) v = v == null ? null : v[seg]; return v; };
  const fetch = async (url, opt = {}) => {
    const u = new URL(url);
    const owner = (u.searchParams.get('owner') || '').replace(/^eq\./, '');
    const id = (u.searchParams.get('id') || '').replace(/^eq\./, '');
    const m = (opt.method || 'GET').toUpperCase();
    if (m === 'GET') {
      const sel = u.searchParams.get('select') || '';
      const d = lignes.get(`${owner}|${id}`);
      if (!d) return { ok: true, status: 200, json: async () => [] };
      const out = {};
      for (const part of sel.split(',')) { const [alias, chemin] = part.split(':'); const v = lirePath(d, chemin.replace(/^data(->>|->)/, '')); out[alias] = /->>/.test(chemin) && v != null && typeof v !== 'object' ? String(v) : v; }
      return { ok: true, status: 200, json: async () => [out] };
    }
    journal.ecritures++;
    if (m === 'POST') { for (const r of JSON.parse(opt.body)) lignes.set(`${r.owner}|${r.id}`, JSON.parse(JSON.stringify(r.data))); return { ok: true, status: 201, json: async () => [] }; }
    if (m === 'DELETE') { lignes.delete(`${owner}|${id}`); return { ok: true, status: 204, json: async () => [] }; }
    return { ok: false, status: 405 };
  };
  const T0 = Date.parse('2026-12-20T10:00:00Z');
  const base = { base: 'https://base.invalide', cle: 'cle-service-inventee', env: { AIDANT_SECRET: 'secret-de-banc-invente' }, fetch, origine: 'https://vrm.center', maintenant: T0 };
  const P = '11111111-1111-4111-8111-111111111111', N = '22222222-2222-4222-8222-222222222222';   // P paie, N ne paie plus
  const acces = { [P]: true, [N]: false };
  const accesDe = async (o) => (o in acces ? acces[o] : null);
  const vue = { items: [{ num: '12', lieu: 'Garage · case 1', titre: 'Basket inventée 42', photo: '' }] };
  const vendeur = (user, corps) => A.traiterAidant({ ...base, methode: 'POST', user: { id: user }, corps, acces: accesDe });
  const lien = (jeton) => A.traiterAidant({ ...base, methode: 'GET', jeton, acces: accesDe });
  const jetonDe = (r) => (r.body && r.body.liens && r.body.liens[0] ? r.body.liens[0].url.split('/a/')[1] : '');

  let jP = '', jN = '';
  await essaie('payeur', async () => {
    const r = await vendeur(P, { action: 'creer', vue });
    jP = jetonDe(r);
    dit(r.status === 200 && !!jP, 'payeur : le lien se crée', r);
    const g = await lien(jP);
    dit(g.status === 200 && g.body.vue && g.body.vue.items.length === 1, 'payeur : l’aidant lit le stock', g);
  });
  await essaie('coupé', async () => {
    // N a créé son lien quand il payait, puis l'abonnement a pris fin.
    acces[N] = true; jN = jetonDe(await vendeur(N, { action: 'creer', vue })); acces[N] = false;
    const avant = journal.ecritures;
    const c = await vendeur(N, { action: 'creer', vue });
    dit(c.status === 402 && c.body.erreur === 'abonnement', 'abonnement coupé : aucun nouveau lien (402 abonnement)', c);
    const p = await vendeur(N, { action: 'publier', vue });
    dit(p.status === 402, '… ni stock publié (402)', p);
    dit(journal.ecritures === avant, '… et RIEN n’est écrit dans la base', journal.ecritures - avant);
    const g = await lien(jN);
    dit(g.status === 404 && g.body.raison === 'coupe' && !g.body.vue, 'un lien déjà donné ne sert plus rien (404, aucun stock)', g);
    const l = await A.traiterAidant({ ...base, methode: 'GET', user: { id: N }, acces: accesDe });
    const id = l.body && l.body.liens && l.body.liens[0] && l.body.liens[0].id;
    const k = await vendeur(N, { action: 'couper', id });
    dit(l.status === 200 && k.status === 200 && k.body.liens.length === 0, '« couper » reste permis (retirer un partage n’est jamais refusé)', k);
  });
  await essaie('pas su', async () => {
    const Q = '33333333-3333-4333-8333-333333333333';   // la base n'a pas répondu (null)
    const r = await vendeur(Q, { action: 'creer', vue });
    dit(r.status === 200, '« pas su » ne coupe pas (un hoquet de la base ne prive pas un payeur)', r);
  });

  // ── C. Le navigateur : payeur ⇒ tout ; non-payeur ⇒ aperçu, aucune écriture ──
  console.log('\n── C. L’état d’abonnement et la garde d’écriture du navigateur');
  const finDans = (j) => new Date(Date.now() + j * 864e5).toISOString();
  const payeurs = {
    essai: { acces: true, lecture: true, statut: 'trialing', finPeriode: finDans(3) },
    actif: { acces: true, lecture: true, statut: 'active', finPeriode: finDans(20) },
    'résilié, période en cours': { acces: true, lecture: true, statut: 'active', annuleFinPeriode: true, finPeriode: finDans(9) },
    'impayé encore ouvert': { acces: true, lecture: true, statut: 'past_due' },
    propriétaire: { acces: true, lecture: true, proprietaire: true },
  };
  for (const [nom, x] of Object.entries(payeurs)) { const e = ET.etatAbonnement(x); dit(e.lectureSeule === false && e.etat !== 'expire', `payeur (${nom}) : accès complet, jamais l’aperçu`, e); }
  const fin = ET.etatAbonnement({ acces: false, lecture: true, statut: 'canceled', peutGerer: true });
  dit(fin.lectureSeule === true && fin.etat === 'expire', 'abonnement fini (base fermée, aperçu ouvert) : lecture seule', fin);
  const neuf = ET.etatAbonnement({ acces: false, lecture: true });
  dit(neuf.lectureSeule === true && neuf.etat === 'sans', 'jamais abonné, base fermée : lecture seule aussi (l’offre lui est montrée)', neuf);
  const ps = ET.etatAbonnement(null);
  dit(ps.etat === 'pas-su' && ps.lectureSeule !== true, '« pas su » n’enferme personne en lecture seule', ps);
  {
    const B = 'https://base.test';
    const partis = [];
    const orig = async (u, o) => { partis.push(`${(o && o.method) || 'GET'} ${u}`); return new Response('[]', { status: 200 }); };
    let seule = true;
    const g = ET.creerGardeEcriture(orig, B, () => seule);
    const essais = [['POST', '/rest/v1/app_data'], ['PATCH', '/rest/v1/app_data?id=eq.x'], ['DELETE', '/rest/v1/app_data?id=eq.x'], ['PUT', '/storage/v1/object/photos/a.jpg']];
    const refus = [];
    for (const [m, p] of essais) { const r = await g(B + p, { method: m }); const j = await r.json().catch(() => ({})); refus.push(r.status === 403 && j.code === ET.CODE_LECTURE_SEULE); }
    dit(refus.every(Boolean) && partis.length === 0, 'non-payeur : écrire, modifier, effacer, déposer une photo — refusé AVANT de partir', { refus, partis });
    const lu = await g(B + '/rest/v1/app_data?select=id', { method: 'GET' });
    dit(lu.status === 200 && partis.length === 1, '… et ses lectures passent (l’extrait se lit)', partis);
    seule = false; partis.length = 0;
    for (const [m, p] of essais) await g(B + p, { method: m });
    dit(partis.length === essais.length, 'payeur : chaque écriture part', partis);
  }

  console.log(ko ? `\n❌ audit-acces-payeur : ${ko} rouge(s)` : '\n✅ audit-acces-payeur : tout est vert');
  process.exit(ko ? 1 : 0);
})();
