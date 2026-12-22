// ════════════════════════════════════════════════════════════════════════════
// AUDIT : NOTIFICATIONS UTILES SEULEMENT — JAMAIS DEUX FOIS LE MÊME ÉVÉNEMENT (22 déc. 2026, lot finitions-22dec)
//         node scripts/audit-notif-doublon.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// Idée lancée par Julien : « notifications utiles seulement (vente, colis à retirer, offre), choisies, jamais en double ».
// EXÉCUTE api/_lib/notif-groupe.js (la clé d'idempotence et la décision de la cloche, `deciderEntree`) :
//   D1 un ÉVÉNEMENT (une vente, une étape d'envoi, une offre nommée par son identité) relu le LENDEMAIN ne resonne pas ;
//   D2 un RAPPEL (le soir, le bilan, une panne) garde son jour : il peut sonner demain ;
//   D3 un message SANS identité garde « objet + jour » : un 2e message la semaine suivante n'est pas avalé ;
//   D4 la route qui sonne (api/_lib/push.js) donne la CATÉGORIE à la clé (sinon tout redevient « par jour ») ;
//   D5 aucun rappel REFUSÉ par Julien le 11 oct. ne revient (messages sans réponse 24 h, évaluations à laisser, achat
//      jamais arrivé, argent bloqué, sauvegarde hebdomadaire) : ni famille, ni catégorie, ni étiquette ;
//   D6 l'écran « Tes notifications » : chaque type que le serveur envoie a son interrupteur (familles = rangées).
// `--prouve` : chaque mutation (appliquée au fichier, puis remise) doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
const ENFANT = process.env.AUDIT_ND_ENFANT === '1';
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!ENFANT) console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + String(d).slice(0, 240) : '')); };
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

const LUNDI = Date.parse('2026-12-21T10:00:00Z'), MARDI = Date.parse('2026-12-22T10:00:00Z'), LUNDI_SUIVANT = Date.parse('2026-12-28T10:00:00Z');

async function cles() {
  let G;
  let J;
  try { G = await import('file://' + path.join(R, 'api', '_lib', 'notif-groupe.js')); J = await import('file://' + path.join(R, 'api', '_lib', 'journal-notifs.js')); } catch (e) { dit(false, 'api/_lib/notif-groupe.js et journal-notifs.js se chargent', e.message); return; }
  // Une entrée sonnée lundi, la même relue mardi : la cloche dit-elle « doublon » ?
  const rejoue = (n, t1, t2) => {
    const k1 = G.cleDuJour(n, t1);
    const j = { entrees: [{ seq: 1, at: new Date(t1).toISOString(), cle: k1, etat: 'envoyee', cat: n.cat, titre: n.title }] };
    const k2 = G.cleDuJour(n, t2);
    return { k1, k2, doublon: !!J.deciderEntree(j, { cat: n.cat, titre: n.title, etat: 'envoyee', cle: k2 }, { maintenant: t2 }).doublon };
  };
  let r = rejoue({ cat: 'vente', tag: 'sale-tx4471', title: 'Vendu 65 € · Veste en jean' }, LUNDI, MARDI);
  dit(r.doublon, 'D1 une vente (étiquette de SA transaction) relue le lendemain ne resonne pas', JSON.stringify(r));
  r = rejoue({ cat: 'envoi', tag: 'envoi-tx9-arrive', title: 'Arrivé chez l’acheteur' }, LUNDI, LUNDI_SUIVANT);
  dit(r.doublon, 'D1b une étape d’envoi relue une semaine après ne resonne pas', JSON.stringify(r));
  r = rejoue({ cat: 'offre', cle: 'offre-conv88-msg12', tag: 'vrm-capte-x', title: 'Offre de 55 €' }, LUNDI, MARDI);
  dit(r.doublon, 'D1c une offre nommée par son identité (`cle`) ne resonne pas le lendemain', JSON.stringify(r));
  r = rejoue({ cat: 'compte', tag: 'compte-relie-123', title: 'Nouveau compte relié' }, LUNDI, LUNDI_SUIVANT);
  dit(r.doublon, 'D1d un compte relié ne sonne qu’une fois', JSON.stringify(r));
  r = rejoue({ cat: 'soir', tag: 'soir-x', title: 'Demain : 2 colis' }, LUNDI, MARDI);
  dit(!r.doublon && r.k1 !== r.k2, 'D2 un rappel du soir garde son jour (il peut sonner demain)', JSON.stringify(r));
  r = rejoue({ cat: 'bilan', tag: 'bilan-sem', title: 'Ta semaine' }, LUNDI, LUNDI_SUIVANT);
  dit(!r.doublon, 'D2b le bilan garde son jour', JSON.stringify(r));
  r = rejoue({ cat: 'capture', cle: 'srv-verif-1', title: 'Vinted demande une vérification' }, LUNDI, MARDI);
  dit(!r.doublon, 'D2c une panne qui revient le lendemain peut sonner (famille « pannes »)', JSON.stringify(r));
  r = rejoue({ cat: 'rappel', cle: 'rappel-perso-7', title: 'Rappel : appeler le transporteur' }, LUNDI, MARDI);
  dit(!r.doublon, 'D2d un rappel nommé (`cle`) reste un rappel : il peut sonner le lendemain', JSON.stringify(r));
  r = rejoue({ cat: 'message', tag: 'vrm-msg-conv5', title: 'Nouveau message · Veste' }, LUNDI, LUNDI_SUIVANT);
  dit(!r.doublon, 'D3 un message sans identité : la semaine suivante, ce n’est pas le même événement', JSON.stringify(r));
  r = rejoue({ cat: 'message', tag: 'vrm-msg-conv5', title: 'Nouveau message · Veste' }, LUNDI, LUNDI + 3600e3);
  dit(r.doublon, 'D3b … mais le même message, le même jour, ne sonne qu’une fois', JSON.stringify(r));
  dit(G.cleDuJour({ cat: 'vente', title: 'Vendu' }, LUNDI) === null, 'D3c sans objet nommé (ni `cle` ni étiquette) : rien à comparer (pas de faux doublon)');
}

function route() {
  const P = sansCommentaires(lire('api/_lib/push.js'));
  dit(/cleDuJour\(\{ cle: cleBrute, tag: brut\.tag, title: notif\.title, cat \}, t\)/.test(P), 'D4 la route qui sonne donne la catégorie à la clé (événement sans jour)');
  dit(/if \(e\.cle && avant\.some\(\(x\) => x && x\.cle === e\.cle && ETATS_DOUBLON\.has\(x\.etat\)\)\) return \{ doublon: true \};/.test(lire('api/_lib/journal-notifs.js')), 'D4b la cloche refuse une clé déjà sonnée (comparer-et-échanger)');
}

async function refus() {
  const T = await import('file://' + path.join(R, 'api', '_lib', 'notif-textes.js'));
  const REFUS = /sans.?r[ée]ponse|non.?r[ée]pondu|[ée]valuation|evaluer|jamais.?arriv|argent.?bloqu|bloque.?argent|sauvegarde/i;
  const fams = T.FAMILLES.map((f) => f.id + ' ' + f.titre).filter((x) => REFUS.test(x));
  const cats = Object.keys(T.FAMILLE_DE).filter((c) => REFUS.test(c));
  dit(!fams.length && !cats.length, 'D5 aucune famille ni catégorie d’un rappel refusé le 11 oct.', [...fams, ...cats].join(', '));
  const trouves = [];
  const parcours = (d) => { for (const f of fs.readdirSync(path.join(R, d), { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) parcours(p); else if (/\.js$/.test(f.name)) {
    const t = sansCommentaires(lire(p));
    for (const m of t.matchAll(/sendPushToAll\(\{[^;]{0,400}/g)) { const s = m[0]; const cat = (/cat:\s*'([^']+)'/.exec(s) || [])[1] || ''; const tag = (/tag:\s*[`'"]([^`'"]+)/.exec(s) || [])[1] || ''; if (REFUS.test(cat) || REFUS.test(tag)) trouves.push(`${p}: ${cat || tag}`); }
  } } };
  parcours('api');
  dit(!trouves.length, 'D5b aucun envoi d’un rappel refusé (catégorie ou étiquette)', trouves.join(' · '));
}

async function ecran() {
  const C = await import('file://' + path.join(R, 'api', '_lib', 'notif-choix.js'));
  const T = await import('file://' + path.join(R, 'api', '_lib', 'notif-textes.js'));
  const montres = new Set(C.groupesChoix().flatMap((g) => g.familles.map((f) => f.id)));
  const envoyees = new Set(Object.values(T.FAMILLE_DE).filter((f) => !C.FAMILLES_HORS_CHOIX.has(f)));
  const sans = [...envoyees].filter((f) => !montres.has(f));
  dit(!sans.length, 'D6 chaque type envoyé a son interrupteur dans « Tes notifications »', sans.join(', '));
  dit(montres.has('poster') && montres.has('arrives') && montres.has('offres') && montres.has('ventes') && montres.has('pannes'), 'D6b vente, colis à poster (date limite), à retirer, offre, pannes (extension à mettre à jour) : réglables');
}

const MUT = [
  ['catégorie oubliée par la route', 'api/_lib/push.js', 'title: notif.title, cat }, t)', 'title: notif.title }, t)'],
  ['rappels rendus permanents', 'api/_lib/notif-groupe.js', "export const FAMILLES_RAPPEL = new Set(['rappels', 'bilan', 'pannes']);", "export const FAMILLES_RAPPEL = new Set(['pannes']);"],
  ['vente datée', 'api/_lib/notif-groupe.js', "export const CATS_EVENEMENT_TAG = new Set(['vente', 'argent', 'compte', 'avis', 'coucou', 'envoi']);", "export const CATS_EVENEMENT_TAG = new Set(['argent', 'compte', 'avis', 'coucou']);"],
  ['tout message permanent', 'api/_lib/notif-groupe.js', "  return !!String(tag || '').trim() && CATS_EVENEMENT_TAG.has(cat);", "  return !!String(tag || '').trim();"],
  ['rappel refusé revenu', 'api/_lib/notif-textes.js', "  envoi: 'envois',\n};", "  envoi: 'envois',\n  sansreponse: 'rappels',\n};"],
  ['type sans interrupteur', 'api/_lib/notif-choix.js', "export const FAMILLES_HORS_CHOIX = new Set(ALERTE_MODERATION ? [] : ['moderation']);", "export const FAMILLES_HORS_CHOIX = new Set(ALERTE_MODERATION ? [] : ['moderation', 'arrives']);"],
];

(async () => {
  if (PROUVE && !ENFANT) {
    let rouges = 0;
    for (const [nom, f, a, b] of MUT) {
      const p = path.join(R, f), t = fs.readFileSync(p, 'utf8');
      if (!t.includes(a)) { console.log('❌ mutation impossible (motif absent) : ' + nom); process.exit(2); }
      fs.writeFileSync(p, t.replace(a, b));
      let rouge = false;
      try { execFileSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_ND_ENFANT: '1' }, stdio: 'pipe' }); } catch (_) { rouge = true; }
      finally { fs.writeFileSync(p, t); }
      console.log((rouge ? '  ✅ rouge : ' : '  ❌ RESTE VERT : ') + nom); if (rouge) rouges++;
    }
    console.log(rouges === MUT.length ? `✅ --prouve : ${rouges}/${MUT.length} mutations rougissent` : `❌ --prouve : ${MUT.length - rouges} mutation(s) restent vertes`);
    process.exit(rouges === MUT.length ? 0 : 1);
  }
  console.log('── La clé d’un événement (api/_lib/notif-groupe.js exécuté)'); await cles();
  console.log('── La route'); route();
  console.log('── Les rappels refusés le 11 oct.'); await refus();
  console.log('── L’écran « Tes notifications »'); await ecran();
  console.log(ko ? `❌ audit-notif-doublon : ${ok} verts, ${ko} rouge(s)` : `✅ audit-notif-doublon : ${ok} verts, 0 rouge`);
  process.exit(ko ? 1 : 0);
})();
