// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LE ROBOT QUI CONSEILLE (11 déc. 2026, robot-conseiller)
//         node scripts/audit-robot-conseiller.cjs [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// EXÉCUTE le vrai moteur (src/conseils/moteur.js), les vraies règles (src/conseils/regles.js) et les vraies sources
// (src/conseils/sources.js) sur des jeux FICTIFS (aucune donnée réelle) :
//   · chaque règle : un cas VRAI (un conseil, son geste, sa preuve chiffrée), un cas FAUX (rien), PAS SU (`null` ⇒
//     aucun conseil, jamais « Tout est à jour ») et EN COURS (`undefined`) ;
//   · le tri (presse > vend > entretien), un seul conseil par id, le filtre par écran, Ma journée voit tout ;
//   · « Pas maintenant » : le même fait ne revient pas ; un fait changé revient le LENDEMAIN, jamais le jour même ;
//   · les INTERDITS de CLAUDE.md §3 : aucune règle livrée n'en porte un ; une règle qui en porte un est refusée ;
//   · les sources : une publication vieille de plus de 12 h n'est pas crue ; absente = en cours puis pas sue ;
//   · chaque phrase et chaque geste a sa clé en français ; « article », jamais « paire » (décision du 11 déc.) ;
//   · (23 déc., nouvel-article-anime — Julien : « une animation avec le robot qui remplit tout ») la barre du robot de « Créer une
//     nouvelle annonce » (src/enAttente/Remplissage.jsx) est permise, comme la fiche guidée.
//   · (12 déc., notifs-iphone — Julien : « Le robot, ce n'est pas du tout ce que je veux ») AUCUNE tête de robot dans l'app :
//     ni composant, ni dessin, ni classe `vrm-robot` sous src/ ; ce que le moteur dit arrive comme une notification (src/natif/Ile.jsx).
// `--prouve` : chaque MUTATION du code (copié dans un dossier temporaire, réaffaibli) doit rendre la suite ROUGE.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const SRC = path.join(R, 'src', 'conseils');

const J = 86400000;
const MAINTENANT = Date.UTC(2026, 11, 11, 10, 0, 0);   // 11 déc. 2026, 11 h à Paris
const jour = (d) => new Date(MAINTENANT + d * J).toISOString().slice(0, 10);

async function charger(dossier) {
  const u = (f) => pathToFileURL(path.join(dossier, f)).href + '?t=' + Date.now() + Math.random();
  const M = await import(u('moteur.js'));
  const G = await import(pathToFileURL(path.join(dossier, 'regles.js')).href + '?t=' + Math.random());
  const S = await import(u('sources.js'));
  return { M, G, S };
}

async function suite(dossier, dire) {
  const { M, G, S } = await charger(dossier);
  let ko = 0;
  const ok = (c, m, d) => { if (!c) ko++; if (dire) console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d ? ' — ' + d : '')); };
  const regle = (id) => G.REGLES.find((r) => r.id === id);
  const un = (id, v, ecran = 'journee', contexte = {}) => M.conseiller({ donnees: { [regle(id).source]: v }, regles: [regle(id)], ecran, maintenant: MAINTENANT, contexte });

  // ── 1. chaque règle : vrai · faux · pas su · en cours ─────────────────────────────────────────────────────────────
  const CAS = [
    ['colis-envoyer', { n: 3, enRetard: 0, premier: { jour: jour(1), heure: '12:00', estimee: false } }, { n: 0, enRetard: 0, premier: null }, 3],
    ['colis-retirer', { n: 2, urgents: 1, premier: jour(0) }, { n: 0, urgents: 0, premier: null }, 2],
    ['numeros-double', { n: 1, nums: ['12'] }, { n: 0, nums: [] }, 1],
    ['vendu-en-ligne', { n: 4, tab: 'leboncoin', sig: 'leboncoin:4' }, { n: 0, tab: null, sig: '' }, 4],
    ['urssaf', { aFaire: true, label: 'novembre', dueIso: jour(20), proche: false }, { aFaire: false }, null],
    ['offres-attente', { n: 5, sig: 'a,b' }, { n: 0, sig: '' }, 5],
    ['prix-mini', { offresAuto: true, total: 10, nbMini: 4 }, { offresAuto: false, total: 10, nbMini: 4 }, 6],
    ['prix-achat', { n: 12 }, { n: 0 }, 12],
    ['repub-interrompue', { n: 1, sig: 'x' }, { n: 0 }, 1],
    ['compte-a-relire', [{ login: 'compte_1', jours: 3 }], [], 1],
    ['extension', 'retard', 'ok', null],
  ];
  ok(CAS.length === G.REGLES.length && G.REGLES.every((r) => CAS.some((c) => c[0] === r.id)), `chaque règle livrée a ses cas (${G.REGLES.length})`, G.REGLES.map((r) => r.id).join(','));
  for (const [id, vrai, faux, n] of CAS) {
    if (!regle(id)) { ok(false, `${id} : règle absente`); continue; }
    const a = un(id, vrai, 'journee', { appareil: 'ordinateur' });
    const c = a.liste[0];
    ok(a.etat === 'conseils' && c && c.id === id && c.phrase && c.phrase.cle && c.geste && c.geste.cle && c.geste.tab && c.preuve && c.preuve.ouvre && typeof c.fait === 'string' && c.fait.length > 0,
      `${id} · vrai ⇒ un conseil, son geste, sa preuve`, JSON.stringify(a).slice(0, 200));
    ok(!c || n == null || c.preuve.n === n, `${id} · le chiffre de la preuve est le nombre publié (${n})`, c && String(c.preuve.n));
    ok(un(id, faux).etat === 'ajour', `${id} · faux ⇒ aucun conseil, « Tout est à jour »`);
    // Une source d'écran (requis:false) se juge sur SON écran ; ailleurs elle ne retient pas « Tout est à jour ».
    const ec = regle(id).requis === false ? regle(id).ecrans[0] : 'journee';
    const ps = un(id, null, ec);
    ok(ps.etat === 'passu' && ps.liste.length === 0, `${id} · pas su (null) ⇒ aucun conseil, jamais « Tout est à jour »`, ps.etat);
    ok(un(id, undefined, ec).etat === 'encours', `${id} · en cours (undefined) ⇒ en cours`);
  }
  const FR = (await import(pathToFileURL(path.join(R, 'src', 'i18n', 'langues', 'fr', 'robotConseiller.js')).href)).default;
  // (banc du 11 déc.) Ma journée écrit TOUS ses nombres : chaque conseil a sa phrase sans nombre, même sans date connue.
  for (const [id, v] of [['colis-envoyer', { n: 30, enRetard: 0, premier: null }], ['colis-envoyer', { n: 2, enRetard: 0, premier: { jour: jour(1), estimee: true } }], ['colis-retirer', { n: 3, urgents: 0, premier: null }], ...CAS.map((c) => [c[0], c[1]])]) {
    const c = un(id, v, 'journee', { appareil: 'ordinateur' }).liste[0];
    ok(!c || !(c.phrase.v && c.phrase.v.n != null) || (c.phraseSansN && c.phraseSansN.cle && !/\{n\}/.test(String(FR[c.phraseSansN.cle] && (FR[c.phraseSansN.cle].other || FR[c.phraseSansN.cle])) ) || (c.phraseSansN && c.phraseSansN.v && c.phraseSansN.v.n !== v.n)),
      `${id} · une phrase SANS le nombre publié (Ma journée l'écrit déjà)`, c && JSON.stringify(c.phraseSansN));
  }
  // L'extension : jamais sur un téléphone (il n'en a pas).
  ok(un('extension', 'absente', 'journee', { appareil: 'telephone' }).liste.length === 0, 'extension · aucun conseil sur un téléphone');
  // Une date limite ESTIMÉE n'est jamais dite (§5) : la phrase sans « au plus tard ».
  { const a = un('colis-envoyer', { n: 2, enRetard: 0, premier: { jour: jour(1), estimee: true } }); ok(a.liste[0] && a.liste[0].phrase.cle === 'rc.envoyer.n', 'colis-envoyer · une limite estimée n’est jamais dite comme une date'); }
  // Deux articles sous un N° : le seul « souci » rouge.
  { const a = un('numeros-double', { n: 2, nums: ['1', '2'] }); ok(a.liste[0] && a.liste[0].doublon === true && a.liste[0].attitude === 'souci', 'numeros-double · le seul rouge (doublon) et le robot soucieux'); }
  ok(G.REGLES.filter((r) => r.id !== 'numeros-double').every((r) => { const cas = CAS.find((c) => c[0] === r.id); const x = cas ? un(r.id, cas[1], 'journee', { appareil: 'ordinateur' }).liste[0] : null; return !x || !x.doublon; }), 'aucune autre règle ne porte le rouge');

  // ── 2. tri, un conseil par id, filtre par écran ─────────────────────────────────────────────────────────────────
  const tout = { colisEnvoyer: CAS[0][1], prixAchat: { n: 12 }, offres: { n: 5 }, numerosDouble: { n: 1 }, comptes: [{ login: 'b', jours: 2 }] };
  const t = M.conseiller({ donnees: tout, regles: G.REGLES, ecran: 'journee', maintenant: MAINTENANT });
  const rangs = t.liste.map((c) => M.URGENCES.indexOf(c.urgence));
  ok(rangs.every((x, i) => i === 0 || rangs[i - 1] <= x) && t.liste[0].urgence === 'presse' && t.liste[t.liste.length - 1].urgence === 'entretien', 'tri : ce qui presse > ce qui fait vendre > entretien', t.liste.map((c) => c.id + ':' + c.urgence).join(' '));
  ok(new Set(t.liste.map((c) => c.id)).size === t.liste.length, 'jamais deux fois le même conseil');
  const v = M.conseiller({ donnees: tout, regles: G.REGLES, ecran: 'ventes', maintenant: MAINTENANT });
  ok(v.liste.every((c) => !c.ecrans || c.ecrans.includes('ventes')) && !v.liste.some((c) => c.id === 'prix-achat'), 'un écran ne montre que ses conseils (Ventes : pas les prix d’achat)');
  ok(t.liste.some((c) => c.id === 'prix-achat') && t.liste.some((c) => c.id === 'colis-envoyer'), 'Ma journée : tous les conseils, tous sites mêlés');
  // Une source d'écran (requis:false) ne bloque pas « Tout est à jour » ailleurs, mais bloque sur son écran.
  const base = { colisEnvoyer: CAS[0][2], colisRetirer: CAS[1][2], numerosDouble: { n: 0 }, venduesEnLigne: { n: 0 }, urssaf: { aFaire: false }, prixAchat: { n: 0 }, comptes: [], extension: 'ok' };
  ok(M.conseiller({ donnees: base, regles: G.REGLES, ecran: 'journee', maintenant: MAINTENANT }).etat === 'ajour', 'tout lu, rien à faire ⇒ « Tout est à jour »');
  ok(M.conseiller({ donnees: { ...base, comptes: null }, regles: G.REGLES, ecran: 'journee', maintenant: MAINTENANT }).etat === 'passu', 'une source nécessaire pas sue ⇒ pas « Tout est à jour »');
  ok(M.conseiller({ donnees: base, regles: G.REGLES, ecran: 'messages', maintenant: MAINTENANT }).etat === 'encours', 'Messages attend SES offres (source d’écran en cours)');
  // (11 déc., urgence ventes) UNE seule voix sur la fraîcheur d'un compte : sur Ventes et Ma journée, un compte que la note
  // « X · ventes lues le … » nomme déjà (`contexte.pasRelues`) n'est pas redit par le robot, qui ne dit pas non plus « Tout est à jour » ;
  // ailleurs il nomme ce qui est vieux (« Ventes de X lues le … »), jamais « n'a pas été relu ».
  { const vieux = [{ login: 'compte_a', uid: '111', lu: MAINTENANT - 20 * 864e5, jours: 20 }];
    const sur = (ecran, pr) => M.conseiller({ donnees: { ...base, comptes: vieux }, regles: G.REGLES, ecran, maintenant: MAINTENANT, contexte: { pasRelues: pr } });
    const ve = sur('ventes', new Set(['111']));
    ok(ve.etat === 'ailleurs' && !ve.liste.length, 'Ventes, compte nommé par la note ⇒ le robot se tait, jamais « Tout est à jour »', ve.etat);
    const jo = sur('journee', new Set(['111']));
    ok(!jo.liste.some((c) => c.id === 'compte-a-relire'), 'Ma journée, compte nommé par la note ⇒ pas redit par le robot');
    const ac = sur('achats', new Set(['111'])), c = ac.liste.find((x) => x.id === 'compte-a-relire');
    ok(c && c.phrase.cle === 'rc.compte.ventes' && c.phrase.v.compte === 'compte_a' && c.phrase.v.date, 'Achats (pas de note) ⇒ « Ventes de compte_a lues le … »', JSON.stringify(c && c.phrase));
    const sans = sur('ventes', new Set()), c2 = sans.liste.find((x) => x.id === 'compte-a-relire');
    ok(c2 && c2.phrase.cle === 'rc.compte.ventes', 'Ventes sans note pour ce compte ⇒ le robot le dit (nommé)'); }

  // ── 3. « Pas maintenant » ────────────────────────────────────────────────────────────────────────────────────────
  const c0 = un('prix-achat', { n: 12 }).liste[0];
  const mem = M.ecarter(M.memoireVide(), c0, MAINTENANT);
  const avec = (n, quand) => M.conseiller({ donnees: { prixAchat: { n } }, regles: [regle('prix-achat')], ecran: 'journee', memoire: mem, maintenant: quand });
  ok(avec(12, MAINTENANT + 3600e3).liste.length === 0, 'écarté : le même fait ne revient pas (le jour même)');
  ok(avec(12, MAINTENANT + 5 * J).liste.length === 0, 'écarté : le même fait ne revient pas (5 jours plus tard)');
  ok(avec(13, MAINTENANT + 3600e3).liste.length === 0, 'écarté : un fait changé ne revient pas le jour même');
  ok(avec(13, MAINTENANT + J).liste.length === 1, 'écarté : un fait changé revient le lendemain');
  ok(M.normaliserMemoire(JSON.parse(JSON.stringify(mem))).ecartes['prix-achat'].f === c0.fait, 'la mémoire se relit telle qu’écrite (synchronisée)');
  // Lecture ratée ⇒ rien n'est écrit (§5).
  { let ecrit = 0; const r = await M.modifierMemoire(async () => null, async () => { ecrit++; return 'ok'; }, (x) => M.ecarter(x, c0, MAINTENANT)); ok(r.etat === 'ko' && ecrit === 0, 'lecture ratée ⇒ aucune écriture'); }
  { let n = 0; const r = await M.modifierMemoire(async () => ({ existe: true, data: { rev: 3, ecartes: {} } }), async ({ rev }) => (++n === 1 ? 'conflit' : rev === 3 ? 'ok' : 'ko'), (x) => M.ecarter(x, c0, MAINTENANT)); ok(r.etat === 'ok' && r.data.rev === 4 && n === 2, 'conflit ⇒ relu puis réécrit (comparer-et-échanger sur rev)'); }

  // ── 4. interdits (§3) ───────────────────────────────────────────────────────────────────────────────────────────
  ok(G.REGLES.every((r) => !M.interditDe(r)), 'aucune règle livrée ne porte un interdit de §3', G.REGLES.filter((r) => M.interditDe(r)).map((r) => r.id).join(','));
  const faux = ['prix-conseille', 'badge-bonne-affaire', 'saisonnalite', 'acheteurs-fideles', 'messages-sans-reponse', 'evaluations-a-laisser', 'achat-jamais-arrive', 'argent-bloque', 'imprimer-la-journee'];
  ok(faux.every((id) => M.interditDe({ id })) && M.reglesPermises(faux.map((id) => ({ id, source: 'x', juger: () => ({}) }))).length === 0, `les ${faux.length} refus du 11 octobre sont reconnus et refusés`);

  // ── 5. sources ──────────────────────────────────────────────────────────────────────────────────────────────────
  const pub = { total: 3, enRetard: 1, at: MAINTENANT - 3600e3, liste: [{ jour: jour(2), heure: '', estimee: false }, { jour: jour(1), heure: '18:00', estimee: false }, { jour: jour(0), estimee: true }] };
  const d = S.donneesRobot({ pret: true, aposter: pub, retirer: { total: 2, urgents: 1, at: MAINTENANT, colis: [[jour(3)], [jour(1)]] }, notifs: [{ dv: 'num', n: 2 }, { dv: true, n: 1, tab: 'leboncoin' }, { job: 'urssaf', urssaf: { label: 'nov.', dueIso: jour(5), proche: true } }], pubs: { 'achats-sans-prix': { n: 7, at: MAINTENANT } }, comptes: [], chiffres: { 'coque.extension': 'absente' }, extensionPosee: false }, MAINTENANT);
  ok(d.colisEnvoyer.n === 3 && d.colisEnvoyer.premier.jour === jour(1) && d.colisEnvoyer.enRetard === 1, 'source colis à envoyer : la date LUE la plus proche (une estimée écartée)');
  ok(d.colisRetirer.premier === jour(1) && d.colisRetirer.urgents === 1, 'source colis à retirer : le premier jour limite');
  ok(d.numerosDouble.n === 2 && d.venduesEnLigne.n === 1 && d.urssaf.aFaire === true && d.prixAchat.n === 7, 'sources du centre de notifications et de « À trancher »');
  ok(d.extension === undefined, 'extension « absente » pas encore sûre ⇒ en cours (jamais un faux « installe »)');
  const vieux = S.donneesRobot({ pret: true, aposter: { ...pub, at: MAINTENANT - 13 * 3600e3 }, notifs: undefined, pubs: { 'achats-sans-prix': { n: 7, at: MAINTENANT - 13 * 3600e3 } } }, MAINTENANT);
  ok(vieux.colisEnvoyer === null && vieux.prixAchat === null && vieux.numerosDouble === undefined, 'une publication de plus de 12 h n’est pas crue (pas su) ; centre pas calculé ⇒ en cours');
  ok(S.donneesRobot({ pret: false }, MAINTENANT).colisEnvoyer === undefined, 'publication absente avant le nuage ⇒ en cours, jamais 0');

  // ── 6. textes ───────────────────────────────────────────────────────────────────────────────────────────────────
  const fr = (await import(pathToFileURL(path.join(R, 'src', 'i18n', 'langues', 'fr', 'robotConseiller.js')).href)).default;
  const srcR = fs.readFileSync(path.join(dossier, 'regles.js'), 'utf8');
  const cles = [...new Set((srcR.match(/'rc\.[A-Za-z.]+'/g) || []).map((x) => x.slice(1, -1)))];
  ok(cles.length > 20 && cles.every((k) => fr[k]), `chaque phrase et chaque geste a sa clé française (${cles.length})`, cles.filter((k) => !fr[k]).join(','));
  ok(!/\bpaires?\b/i.test(JSON.stringify(fr)), '« article », jamais « paire » (décision du 11 déc.)');
  return ko;
}

const MUTATIONS = [
  ['pas su vaut « rien à faire »', 'moteur.js', "if (v === null) { if (compte) pasSu.push(r.id); continue; }", 'if (v === null) { continue; }'],
  ['en cours vaut pas su', 'moteur.js', "if (v === undefined) { if (compte) enCours.push(r.id); continue; }", 'if (v === undefined) { if (compte) pasSu.push(r.id); continue; }'],
  ['tri inversé', 'moteur.js', 'const rang = (c) => URGENCES.indexOf(c.urgence);', 'const rang = (c) => -URGENCES.indexOf(c.urgence);'],
  ['un écarté revient le jour même', 'moteur.js', "  return jourDe(e.at) === jourDe(maintenant);\n}", '  return false;\n}'],
  ['écarté pour toujours', 'moteur.js', "  return jourDe(e.at) === jourDe(maintenant);\n}", '  return true;\n}'],
  ['interdits ignorés', 'moteur.js', 'filter((r) => r && typeof r.juger === \'function\' && !interditDe(r))', 'filter((r) => r && typeof r.juger === \'function\')'],
  ['une règle interdite livrée', 'regles.js', 'export const REGLES = [', "export const REGLES = [\n  { id: 'badge-bonne-affaire', source: 'prixAchat', urgence: 'vend', juger: () => null },"],
  ['seuil des colis réaffaibli', 'regles.js', "if (!v || !entier(v.n) || v.n < 1) return null;\n      const p = v.premier", "if (!v || !entier(v.n) || v.n < 0) return null;\n      const p = v.premier"],
  ['limite estimée dite', 'regles.js', 'const quand = p && !p.estimee ? quandDe(p.jour, maintenant) : null;', 'const quand = p ? quandDe(p.jour, maintenant) : null;'],
  ['le rouge ailleurs', 'regles.js', "urgence: 'vend', bulle: 'prix-mini',", "urgence: 'vend', bulle: 'prix-mini', doublon: true,"],
  ['extension sur téléphone', 'regles.js', "appareil: 'ordinateur', poids: 4,", 'poids: 4,'],
  ['publication périmée crue', 'sources.js', 'maintenant - Number(pub.at) < FRAIS_MS &&', 'true &&'],
  ['absente = 0', 'sources.js', 'const absente = (ing) => (ing.pret ? null : undefined);', 'const absente = () => ({ n: 0, total: 0 });'],
];

// Les têtes de robot dans l'app : tout src/ (hors textes traduits), commentaires retirés. `ajout` : un fichier imaginé (mutation).
function tetesDeRobot(ajout = {}) {
  const out = [], fichiers = {};
  const parcourir = (d) => { for (const e of fs.readdirSync(path.join(R, d), { withFileTypes: true })) { const q = path.join(d, e.name); if (e.isDirectory()) { if (!/i18n$/.test(q)) parcourir(q); } else if (/\.(jsx?|css)$/.test(e.name)) fichiers[q.split(path.sep).join('/')] = fs.readFileSync(path.join(R, q), 'utf8'); } };
  parcourir('src');
  Object.assign(fichiers, ajout);
  const RE = /robot\/Robot(\.jsx)?['"]|<Robot[\s/>]|ROBOT_CORPS|\bvrm-robot\b|data-robot-attitude/;
  // (14 déc., filigrane-dossiers — Julien : « avec de vraies animations, avec le robot ») Le robot revient pour UN usage : la marque
  // invisible (« Reconnu par VRM »). Seuls ces fichiers le portent ; partout ailleurs (les conseils d'abord) il reste refusé.
  // (15 déc., premier-jour et mentor — Julien : « le petit robot de l'extension devient le conseiller et la mascotte de VRM »)
  // Le composant du conseiller (src/mentor/) et les Premiers pas le portent aussi.
  // (20 déc., demos-anim — Julien : « le robot qui va se mettre à parler, à se déplacer dans l'application ») Les démos animées
  // (src/demos/) le portent : il y dit la légende et change de place.
  // (21 déc., fête du robot — Julien : « Oui on garde la fête du robot, fait une belle animation, je le vois bien tourner en rond
  // comme ça autour de l'écran. Et après exploser tu vois en confetti. ») Son « oui » au robot pour les VENTES : la fête d'une vente
  // prouvée (src/ecrans/FeteVente.jsx) le porte aussi — ce fichier seul ; ses styles vivent sous src/robot/ (fete.css).
  // (21 déc., moment 8 choisi par Julien) l'arrivée d'un bordereau : le robot dit UNE fois « Bordereau capté · N° … ».
  // (23 déc., parcours d'essai et publier-ia eBay) Deux fichiers de plus, mêmes décisions : le parcours des premiers gestes
  // (Julien : « il faut faire un parcours pour l'utilisateur dès le début… avec le robot, tu fais une animation pas mal ») et
  // « L'IA remplit l'annonce » d'eBay (le même usage que Remplissage.jsx : « une animation avec le robot qui remplit tout »).
  // (24 déc., train app 7) le film d'accueil de 30 s (src/accueil/FilmVente.jsx, fusionné le 24 déc. avec « iPhone : film d'accueil ») montre
  // l'app telle qu'elle est — la fête d'une vente avec le robot (le même usage que src/ecrans/FeteVente.jsx).
  const PERMIS = /^src\/(accueil\/FilmVente\.jsx$|serie\/vrac\/Vrac\.jsx$|parcoursEssai\/PremiersGestes\.jsx$|ebay\/publierIa\/AidesIaEbay\.jsx$|enAttente\/FicheGuidee\.jsx$|enAttente\/fiche-guidee\.css$|enAttente\/Remplissage\.jsx$|enAttente\/remplissage\.css$|robot\/|reconnu\/|mentor\/|premiersPas\/|demos\/|colis\/ArriveeBordereau\.jsx$|natif\/Ile\.jsx$|natif\/ile\.css$|atelier\/Studio\.jsx$|atelier\/Articles\.jsx$|atelier\/atelier-vente\.css$|ecrans\/FeteVente\.jsx$)/;
  for (const [f, t] of Object.entries(fichiers)) { if (PERMIS.test(f) && !(f in ajout)) continue; const sans = t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/.*$/gm, '$1'); if (RE.test(sans)) out.push(f); }
  return out;
}

(async () => {
  const prouve = process.argv.includes('--prouve');
  let rc = 0;
  { const t = tetesDeRobot(); if (t.length) { rc++; console.log('  ❌ une tête de robot dans l’app : ' + t.join(', ')); } else if (!prouve) console.log('  ✅ aucune tête de robot dans l’app (composant, dessin, classe) — la notification d’iPhone parle'); }
  const ko = await suite(SRC, !prouve);
  if (!prouve) {
    console.log(ko + rc ? `\n❌ audit-robot-conseiller : ${ko + rc} rouge(s)` : '\n✅ audit-robot-conseiller : le moteur, les règles et les sources tiennent');
    process.exit(ko + rc ? 1 : 0);
  }
  if (ko + rc) { console.log(`❌ la suite est rouge sur le code livré (${ko + rc})`); process.exit(1); }
  let rouges = 0;
  for (const [nom, fichier, avant, apres] of MUTATIONS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'robot-mut-'));
    for (const f of fs.readdirSync(SRC)) if (f.endsWith('.js')) fs.copyFileSync(path.join(SRC, f), path.join(tmp, f));
    const p = path.join(tmp, fichier), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(avant)) { console.log(`  ❌ mutation « ${nom} » : le texte à muter est introuvable`); fs.rmSync(tmp, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, s.replace(avant, apres));
    let k = 0; try { k = await suite(tmp, false); } catch (e) { k = 1; }
    fs.rmSync(tmp, { recursive: true, force: true });
    console.log((k ? '  ✅ ' : '  ❌ ') + `mutation « ${nom} » ⇒ ${k ? 'rouge' : 'VERT'}`);
    if (k) rouges++;
  }
  // Un robot remis dans l'app (sa tête dans un écran) ⇒ rouge.
  { const r = tetesDeRobot({ 'src/conseils/LigneConseil.jsx': "import Robot from '../robot/Robot.jsx'; <Robot attitude=\"afaire\"/>" }).length ? 1 : 0;
    console.log((r ? '  ✅ ' : '  ❌ ') + `mutation « le robot remis dans une ligne » ⇒ ${r ? 'rouge' : 'VERT'}`); if (r) rouges++; }
  const total = MUTATIONS.length + 1;
  console.log(rouges === total ? `\n✅ audit-robot-conseiller --prouve : ${rouges}/${total} mutations rouges` : `\n❌ audit-robot-conseiller --prouve : ${total - rouges} mutation(s) restent vertes`);
  process.exit(rouges === total ? 0 : 1);
})();
