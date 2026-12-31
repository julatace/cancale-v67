require(require('path').join(__dirname, '_horloge-notif.cjs'));   // heures calmes : midi (Paris)
// ═══════════════════════════════════════════════════════════════════════════
// LES CLIENTS PARTIS (9 nov., validé par Julien) — LE PASSAGE DU CRON, EXÉCUTÉ
// ═══════════════════════════════════════════════════════════════════════════
// (30 déc. 2026, décision de Julien — remplace « 12 mois ») Un abonnement terminé : données gardées 6 MOIS (183 j) ;
// 30 j avant (à 5 mois) un e-mail, UNE fois ; puis la suppression par la fonction de « Supprimer mon compte ».
// Les « mois » ci-dessous sont les ÉTAPES de l'ancien calendrier, posées sur le nouveau : 10 = 140 j (rien), 11 = 153 j
// (l'avis), 12 = 184 j (30 j après l'avis), 13 = 214 j. Les gardes neuves (a–e) : scripts/audit-purge-inactifs.cjs.
// Exécute le VRAI api/_lib/clients-partis.js (celui qu'appelle le cron du matin,
// api/ship-reminders.js) sur la fausse base à deux vendeurs, horloge simulée :
//   · 10 mois : rien ; 11 mois : un e-mail à A, une fois (rejoué : aucun autre) ;
//   · 12 mois : A supprimé (sauf ses factures Pro, gardées 10 ans), B intact ;
//   · un abonnement actif, Stripe muet, Stripe qui dit « vivant », le mode test,
//     le propriétaire de l'installation, le propriétaire « pas su » ⇒ RIEN ;
//   · borné (N par passage) et rejouable.
// `--prouve` : sur origin/main (le passage n'existe pas) et sur une MUTATION
// (la garde du propriétaire retirée), il doit être ROUGE.
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
const RACINE = arg('--src') ? path.resolve(arg('--src')) : path.join(__dirname, '..');

if (process.argv.includes('--prouve')) {
  const ici = path.join(__dirname, '..');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-partis-'));
  const avant = path.join(tmp, 'avant'), mut = path.join(tmp, 'mutation');
  fs.mkdirSync(avant); fs.mkdirSync(mut);
  cp.execSync(`git -C "${ici}" archive origin/main api src public | tar -x -C "${avant}"`);
  // (30 déc.) `tar -T` (une seule archive) : `xargs tar` en faisait plusieurs, et `tar -x` s'arrêtait à la première — la copie
  // perdait des fichiers (src/satisfaction.js…) et la mutation était « rouge » pour une mauvaise raison.
  cp.execSync(`cd "${ici}" && git ls-files -z api src public | tar --null -T - -cf - | tar -x -C "${mut}"`, { shell: '/bin/bash' });
  let nm = ici; while (!fs.existsSync(path.join(nm, 'node_modules')) && path.dirname(nm) !== nm) nm = path.dirname(nm);
  for (const d of [avant, mut]) fs.symlinkSync(path.join(nm, 'node_modules'), path.join(d, 'node_modules'));
  const f = path.join(mut, 'api', '_lib', 'clients-partis.js');
  const src = fs.readFileSync(f, 'utf8');
  const muté = src.replace("if (owner === proprio || owner === envProprio) { ign('proprietaire'); continue; }", '');
  if (muté === src) { console.log('❌ la mutation ne trouve pas la garde du propriétaire'); process.exit(1); }
  fs.writeFileSync(f, muté);
  const lancer = (r) => cp.spawnSync(process.execPath, [__filename, '--src', r], { encoding: 'utf8' });
  const ra = lancer(avant), rm = lancer(mut), ri = lancer(ici);
  const rouges = (r) => (r.stdout || '').split('\n').filter((l) => l.startsWith('❌')).slice(0, 6).map((l) => '     ' + l.slice(0, 160)).join('\n');
  console.log(`${ra.status ? '✅' : '❌'} sur origin/main : ROUGE\n${rouges(ra)}`);
  console.log(`${rm.status ? '✅' : '❌'} sur la mutation « garde du propriétaire retirée » : ROUGE\n${rouges(rm)}`);
  console.log(`${!ri.status ? '✅' : '❌'} sur ce code : VERT`);
  process.exit(ra.status && rm.status && !ri.status ? 0 : 1);
}

const F = require('./_faux-compte-rgpd.cjs');
const { A, B, P, NEUTRE, etat, reset } = F;
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${d ? ' — ' + d : ''}`); };
const essaie = async (m, f) => { try { await f(); } catch (e) { dit(false, m, String((e && e.stack) || e).split('\n').slice(0, 2).join(' ')); } };
global.fetch = F.faux;

const JOUR = 864e5;
const T0 = Date.parse('2025-09-15T10:00:00Z');                 // la fin de l'abonnement de A, chez Stripe
const ETAPE = { 10: 140, 11: 153, 12: 184, 13: 214 };
const mois = (n, j = 1) => T0 + (ETAPE[n] + j) * JOUR;
// A : abonnement terminé (la ligne ET Stripe le disent). B : actif. P : le propriétaire, terminé aussi.
const prepare = () => {
  reset();
  const b = etat.base;
  b.abonnements[A] = { owner: A, statut: 'canceled', client_stripe: 'cus_A', abonnement_stripe: 'sub_A', mode_test: false };
  b.subs.sub_A = { id: 'sub_A', customer: 'cus_A', status: 'canceled', ended_at: Math.floor(T0 / 1000) };
  b.abonnements[P] = { owner: P, statut: 'canceled', client_stripe: 'cus_P', abonnement_stripe: 'sub_P', mode_test: false };
  b.subs.sub_P = { id: 'sub_P', customer: 'cus_P', status: 'canceled', ended_at: Math.floor(T0 / 1000) };
};
let mails;
const envoyer = async (m) => { mails.push(m); return { issue: 'envoye' }; };

(async () => {
  process.env.SUPABASE_SERVICE_KEY = F.SERVICE;
  process.env.STRIPE_SECRET_KEY = 'sk_live_banc';
  Object.assign(process.env, { RELANCES_SMTP_HOTE: 'smtp.exemple.test', RELANCES_SMTP_PORT: '465', RELANCES_SMTP_UTILISATEUR: 'u', RELANCES_SMTP_MOT_DE_PASSE: 'p', RELANCES_EXPEDITEUR: 'vrm@exemple.test' });
  let mod;
  try { mod = await import('file://' + path.join(RACINE, 'api', '_lib', 'clients-partis.js')); }
  catch (e) { dit(false, 'api/_lib/clients-partis.js se charge', e.message.split('\n')[0]); console.log(`\n${ko} en échec`); process.exit(1); }
  // (30 déc.) L'accès est OFFERT aujourd'hui (rien n'est effacé — audit-purge-inactifs) : ici, le calendrier d'un accès PAYANT.
  let oublier = () => {}; try { oublier = (await import('file://' + path.join(RACINE, 'api', '_lib', 'abonnement.js'))).oublierAcces || oublier; } catch (_) {}
  const passe = (maintenant, o = {}) => { oublier(); return mod.passageClientsPartis({ maintenant, envoyer, accesOffert: false, ...o }); };

  await essaie('le cron l’appelle', async () => {
    const sr = fs.readFileSync(path.join(RACINE, 'api', 'ship-reminders.js'), 'utf8').replace(/\/\/[^\n]*/g, '');
    dit(/import \{ passageClientsPartis \} from '\.\/_lib\/clients-partis\.js'/.test(sr) && /if \(globales && !soir && !reveil\) \{ try \{ clientsPartis = await passageClientsPartis\(/.test(sr), 'le cron du matin (api/ship-reminders.js) lance le passage, une fois par jour');
  });

  console.log('── L’horloge avance');
  await essaie('10 mois', async () => {
    prepare(); mails = [];
    const r = await passe(mois(10, 12));   // 152 j : la veille de l'avis
    dit(r.fait && !mails.length && etat.base.utilisateurs.has(A) && !etat.deletes.length, '10 mois après la fin : rien (ni e-mail, ni suppression)', JSON.stringify(r.ignores));
  });
  await essaie('11 mois', async () => {
    prepare(); mails = [];
    const r = await passe(mois(11, 1));
    dit(mails.length === 1 && mails[0].a === F.EMAIL[A], '11 mois : UN e-mail, à A', mails.map((m) => m.a).join(','));
    const le = new Date(mois(12, 0)).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: 'numeric' });
    dit(mails[0] && mails[0].sujet.includes('seront supprimées le ' + le) && /vue=compte/.test(mails[0].texte) && /Tout télécharger/.test(mails[0].texte), '… qui dit la date (30 j après l’avis, fin lue chez Stripe + 183 j au moins) et comment garder', mails[0] && mails[0].sujet);
    dit(etat.base.utilisateurs.has(A) && !etat.deletes.length, '… et rien n’est supprimé');
    await passe(mois(11, 2)); await passe(mois(11, 9));
    dit(mails.length === 1, 'les passages suivants (J+1, J+8) : aucun autre e-mail (une fois)', String(mails.length));
    dit(r.avis === 1, 'le passage le compte', JSON.stringify(r));
  });
  await essaie('11 mois sans SMTP', async () => {
    prepare(); mails = [];
    const h = process.env.RELANCES_SMTP_HOTE; delete process.env.RELANCES_SMTP_HOTE;
    const r = await passe(mois(11, 1));
    process.env.RELANCES_SMTP_HOTE = h;
    dit(!mails.length && r.fait === false && /smtp non configure/.test(r.arret || ''), 'SMTP pas configuré : aucun e-mail, et le passage le dit', JSON.stringify(r));
  });
  await essaie('12 mois', async () => {
    prepare(); await passe(mois(11, 1));          // (11 nov.) l'avis est PARTI d'abord
    await passe(mois(12, 0)); mails = [];         // (16 nov., H30) le 1er constat, la veille
    const r = await passe(mois(12, 1));
    const restent = etat.base.app_data.filter((l) => l.owner === A).map((l) => l.id).sort().join(',');
    dit(r.supprimes === 1 && !etat.base.utilisateurs.has(A) && restent === 'email_invoice_av902,email_invoice_tx901', '12 mois : A est supprimé — il ne reste que ses factures Pro', restent);
    dit(etat.base.app_data.some((l) => l.owner === NEUTRE && l.id === 'vrm_factures_gardees_' + A.replace(/-/g, '')), '… mises de côté 10 ans');
    dit(etat.base.utilisateurs.has(B) && etat.base.app_data.filter((l) => l.owner === B).length === 3 && etat.base.vinted_accounts.some((l) => l.owner === B), 'B (abonnement actif) : intact');
    dit(etat.base.utilisateurs.has(P) && etat.base.app_data.some((l) => l.owner === P && l.id === 'main'), 'P (le propriétaire, abonnement terminé aussi) : intact');
    const j = etat.base.app_data.find((l) => l.owner === NEUTRE && /^vrm_suppression_/.test(l.id));
    dit(!!j && j.data.nombres.depart === 1 && !JSON.stringify(j).includes(A) && !/@/.test(JSON.stringify(j)), 'le journal minimal : sans identifiant ni e-mail', JSON.stringify(j && j.data).slice(0, 120));
    dit(mails.length === 1 && /est supprimé|Confirmation de suppression/.test(mails[0].sujet), 'l’e-mail de confirmation part (adresse lue AVANT la suppression)', mails.map((m) => m.sujet).join(' | '));
    const vrais = () => etat.deletes.filter((x) => !/vrm_suppression_|vrm_factures_gardees_/.test(x)).length;
    const n = vrais(); mails = [];
    const r2 = await passe(mois(12, 2));
    dit(r2.fait && r2.supprimes === 0 && vrais() === n && !mails.length, 'rejoué le lendemain : plus rien à faire (idempotent)', JSON.stringify(r2.ignores));
  });

  console.log('\n── (11 nov.) Jamais effacé sans l’avis PROUVÉ parti');
  await essaie('12 mois sans avis', async () => {
    prepare(); mails = [];
    const h = process.env.RELANCES_SMTP_HOTE; delete process.env.RELANCES_SMTP_HOTE;
    const r = await passe(mois(12, 1)); const r2 = await passe(mois(13, 1));
    process.env.RELANCES_SMTP_HOTE = h;
    dit(etat.base.utilisateurs.has(A) && !etat.deletes.length && !r.supprimes && !r2.supprimes && /smtp non configure/.test(r2.arret || ''),
      '12 et 13 mois, SMTP jamais configuré (aucun avis parti) : RIEN n’est effacé, et le passage dit pourquoi', JSON.stringify(r2));
  });
  await essaie('avis incertain', async () => {
    prepare(); mails = [];
    const r0 = await passe(mois(11, 1), { envoyer: async (m) => { mails.push(m); return { issue: 'incertain' }; } });
    const r = await passe(mois(13, 1));
    dit(r0.avis === 1 && etat.base.utilisateurs.has(A) && !etat.deletes.length && r.ignores['avis pas prouve : rien efface'] === 1,
      'avis « incertain » (pas prouvé parti) : rien n’est effacé, c’est dit', JSON.stringify(r.ignores));
  });
  await essaie('avis tardif', async () => {
    prepare(); mails = [];
    const r = await passe(mois(12, 5));
    dit(r.avis === 1 && r.supprimes === 0 && etat.base.utilisateurs.has(A), 'à 12 mois sans avis : l’avis part maintenant, rien n’est effacé', JSON.stringify(r));
    const le = new Date(mois(12, 5) + 30 * JOUR).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: 'numeric' });
    dit(mails[0] && mails[0].sujet.includes('seront supprimées le ' + le), '… et la date annoncée est décalée (au moins 30 j après l’avis)', mails[0] && mails[0].sujet);
    const r2 = await passe(mois(12, 20));
    dit(r2.supprimes === 0 && etat.base.utilisateurs.has(A), '15 jours après l’avis : toujours rien', JSON.stringify(r2.ignores));
    await passe(mois(13, 9));                     // (16 nov., H30) le 1er constat, la veille
    const r3 = await passe(mois(13, 10));
    dit(r3.supprimes === 1 && !etat.base.utilisateurs.has(A), '35 jours après l’avis : effacé', JSON.stringify(r3));
  });

  console.log('\n── Jamais : actif, pas su, test, propriétaire');
  await essaie('Stripe dit vivant', async () => {
    prepare(); mails = []; etat.base.subs.sub_A.status = 'active'; delete etat.base.subs.sub_A.ended_at;
    const r = await passe(mois(13));
    dit(etat.base.utilisateurs.has(A) && !mails.length && r.ignores['pas fini chez Stripe'] === 1, 'la ligne dit « terminé », Stripe dit « actif » : rien', JSON.stringify(r.ignores));
  });
  await essaie('Stripe muet', async () => {
    prepare(); mails = []; etat.pannes.add('stripe');
    const r = await passe(mois(13));
    dit(etat.base.utilisateurs.has(A) && !mails.length && !etat.deletes.length && r.ignores['stripe pas su'] >= 1, 'Stripe muet (statut illisible) : rien', JSON.stringify(r.ignores));
  });
  await essaie('autre client', async () => {
    prepare(); etat.base.subs.sub_A.customer = 'cus_X';
    const r = await passe(mois(13));
    dit(etat.base.utilisateurs.has(A) && r.ignores['pas son client'] === 1, 'l’abonnement Stripe n’est pas de son client : rien', JSON.stringify(r.ignores));
  });
  await essaie('mode test', async () => {
    prepare(); etat.base.abonnements[A].mode_test = true;
    const r = await passe(mois(13));
    dit(etat.base.utilisateurs.has(A) && r.ignores['mode test'] >= 1, 'un abonnement du mode TEST de Stripe : rien', JSON.stringify(r.ignores));
  });
  await essaie('propriétaire env', async () => {
    prepare(); etat.proprioReglage = null; process.env.VRM_OWNER_UID = A;
    const r = await passe(mois(13), { env: process.env });
    delete process.env.VRM_OWNER_UID;
    dit(etat.base.utilisateurs.has(A) && r.ignores.proprietaire >= 1, 'A déclaré propriétaire (VRM_OWNER_UID) : rien', JSON.stringify(r.ignores));
  });
  await essaie('propriétaire pas su', async () => {
    prepare(); mails = []; etat.pannes.add('reglages');
    const r = await passe(mois(13));
    dit(!r.fait && r.arret === 'proprietaire pas su' && etat.base.utilisateurs.has(A) && !etat.deletes.length && !mails.length, 'le propriétaire « pas su » : le passage s’arrête, rien', JSON.stringify(r));
  });
  await essaie('abonnements illisibles', async () => {
    prepare(); etat.pannes.add('abonnements');
    const r = await passe(mois(13));
    dit(!r.fait && etat.base.utilisateurs.has(A) && !etat.deletes.length, 'la liste des abonnements ne se lit pas : rien', JSON.stringify(r));
  });
  await essaie('inventaire illisible', async () => {
    prepare(); await passe(mois(11, 1)); etat.pannes.add('lecture-app_data');
    const r = await passe(mois(13));
    dit(etat.base.utilisateurs.has(A) && !etat.deletes.length, 'une lecture ratée (avis, inventaire) : rien n’est effacé', JSON.stringify(r.ignores));
  });
  await essaie('borné', async () => {
    prepare(); etat.base.abonnements[B] = { owner: B, statut: 'canceled', client_stripe: 'cus_B', abonnement_stripe: 'sub_B', mode_test: false };
    etat.base.subs.sub_B = { id: 'sub_B', customer: 'cus_B', status: 'canceled', ended_at: Math.floor(T0 / 1000) };
    await passe(mois(11, 1));
    await passe(mois(13, 0), { maxSuppressions: 1 });   // (16 nov., H30) les 1ers constats, la veille
    const r = await passe(mois(13), { maxSuppressions: 1 });
    dit(r.supprimes === 1 && [A, B].filter((x) => etat.base.utilisateurs.has(x)).length === 1, 'deux comptes à supprimer, plafond 1 : un seul par passage', JSON.stringify(r.ignores));
    const r2 = await passe(mois(13, 2), { maxSuppressions: 1 });
    dit(r2.supprimes === 1 && !etat.base.utilisateurs.has(A) && !etat.base.utilisateurs.has(B), '… l’autre au passage suivant');
  });

  console.log('\n── (16 nov.) H20 : tous ses abonnements chez Stripe · H30 : double constat, un échec arrête');
  await essaie('H30 premier constat', async () => {
    prepare(); await passe(mois(11, 1)); mails = [];
    const r = await passe(mois(12, 1));
    dit(r.supprimes === 0 && etat.base.utilisateurs.has(A) && r.ignores['premier constat : effacement au prochain passage'] === 1, 'H30 : le 1er passage éligible NOTE le constat et n’efface rien', JSON.stringify(r.ignores));
    const r2 = await passe(mois(12, 1) + 6 * 3600e3);
    dit(r2.supprimes === 0 && etat.base.utilisateurs.has(A) && r2.ignores['second constat trop tot'] === 1, 'H30 : 6 h plus tard (même jour) : toujours rien', JSON.stringify(r2.ignores));
    const r3 = await passe(mois(12, 2));
    dit(r3.supprimes === 1 && !etat.base.utilisateurs.has(A), 'H30 : le lendemain, même verdict : effacé', JSON.stringify(r3.ignores));
  });
  await essaie('H20 réabonné', async () => {
    prepare(); await passe(mois(11, 1));
    etat.base.subs.sub_A2 = { id: 'sub_A2', customer: 'cus_A', status: 'active' };   // réabonné, webhook perdu
    mails = [];
    const r0 = await passe(mois(12, 0)); const r = await passe(mois(12, 1)); const r2 = await passe(mois(13, 1));
    dit(etat.base.utilisateurs.has(A) && !etat.deletes.length && r.ignores['autre abonnement vivant'] === 1 && r2.supprimes === 0 && r0.supprimes === 0,
      'H20 : réabonné sous un NOUVEL abonnement (ligne restée « terminé ») : jamais effacé', JSON.stringify(r.ignores));
  });
  await essaie('H20 pas su', async () => {
    prepare(); await passe(mois(11, 1)); await passe(mois(12, 0));
    const vrai = global.fetch;
    global.fetch = async (u, o) => (/api\.stripe\.com\/v1\/subscriptions\?/.test(String(u)) ? new Response('{}', { status: 500 }) : vrai(u, o));
    const r = await passe(mois(12, 1));
    global.fetch = vrai;
    dit(etat.base.utilisateurs.has(A) && r.supprimes === 0 && r.ignores['stripe pas su'] >= 1, 'H20 : la liste des abonnements du client ne se lit pas : rien', JSON.stringify(r.ignores));
  });
  await essaie('H30 échec arrête', async () => {
    prepare(); etat.base.abonnements[B] = { owner: B, statut: 'canceled', client_stripe: 'cus_B', abonnement_stripe: 'sub_B', mode_test: false };
    etat.base.subs.sub_B = { id: 'sub_B', customer: 'cus_B', status: 'canceled', ended_at: Math.floor(T0 / 1000) };
    await passe(mois(11, 1)); await passe(mois(13, 0), { maxSuppressions: 5 });
    const vrai = global.fetch; let deletes = 0;
    global.fetch = async (u, o) => { if ((o && o.method) === 'DELETE' && deletes++ === 0) return new Response('{}', { status: 500 }); return vrai(u, o); };
    const r = await passe(mois(13), { maxSuppressions: 5 });
    global.fetch = vrai;
    dit(r.incomplets === 1 && r.supprimes === 0 && [A, B].every((x) => etat.base.utilisateurs.has(x)), 'H30 : un effacement incomplet ARRÊTE les suivants (plafond 5, rien d’autre effacé)', JSON.stringify(r));
  });

  console.log('\n── Les factures Pro gardées, effacées après 10 ans');
  await essaie('10 ans', async () => {
    prepare(); await passe(mois(11, 1)); await passe(mois(12, 0)); await passe(mois(12, 1));
    const m = await import('file://' + path.join(RACINE, 'api', '_lib', 'effacer-compte.js'));
    const r9 = await m.purgerFacturesGardees({ url: 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: F.SERVICE, maintenant: Date.now() + 9 * 365 * JOUR });
    dit(r9.purges === 0 && etat.base.app_data.some((l) => l.owner === A && /^email_invoice_/.test(l.id)), 'à 9 ans : gardées');
    const r11 = await m.purgerFacturesGardees({ url: 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: F.SERVICE, maintenant: Date.now() + 11 * 365 * JOUR });
    dit(r11.purges === 1 && !etat.base.app_data.some((l) => l.owner === A) && etat.base.app_data.some((l) => l.owner === B && l.id === 'email_invoice_tx77'), 'après 10 ans : effacées (celles de B restent)', JSON.stringify(r11));
  });

  console.log(`\n${ok} contrôle(s) OK, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
