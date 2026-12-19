#!/usr/bin/env node
// ══════════════════════════════════════════════════════════════════════════════
//  audit-fiabilite — L'APP SAIT QUAND UN CHIFFRE EST FIABLE, ET LE DIT À JULIEN SEUL (19 déc. 2026, app-intelligente)
// ══════════════════════════════════════════════════════════════════════════════
//  Julien (19 déc.) : « une application intelligente qui sait lorsque les données sont fiables ou ne sont pas fiables et
//  n'affiche pas les données qui ne sont pas fiables » ; puis : « si c'est affiché pour l'utilisateur, ça sert à rien…
//  il faut que tu fasses un compte rendu pour qu'après, moi, j'ai ça dans mes statistiques ».
//  Ce banc EXÉCUTE src/fiabilite/verdict.js, rapport.js, src/design/carteChiffres.js, src/resumeCarte.js :
//   1. le verdict d'une notion : on lit (undefined) · pas su · périmé · partiel · sûr · contradiction ;
//   2. un chiffre qui se contredit s'écrit « — » (carte, badge, widget : `valeurChiffre`, `aExpedierPourCarte`) ;
//   3. la photo du jour : des CODES seulement (notion, état, raison), jamais un texte ni un nombre du vendeur ;
//   4. la ligne `vrm_fiabilite` : la forme convenue avec l'Administration (v1, at, jours AAAA-MM-JJ, 30 jours, la
//      dernière photo du jour gagne), écrite par `withOwner`, une lecture ratée n'écrit RIEN, 30 min entre deux écritures ;
//   5. RIEN n'est montré au vendeur : aucun texte de fiabilité, aucune clé synchronisée, le robot ne dessine rien ;
//   6. la porte : seul le propriétaire de l'installation lit l'agrégat (`proprietaireInstallation`, route de
//      l'Administration — exécutée si elle est dans l'arbre ou sur sa branche) ;
//   7. les fenêtres = celles des propriétaires (24 h, 2 j, 12 h).
//  `--prouve` : chaque règle réaffaiblie dans une copie ⇒ rouge.
// ══════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.resolve(__dirname, '..');
const BRANCHE_ADMIN = 'origin/claude/admin-technique-19dec';

async function verifier(racine, { bavard = true } = {}) {
  let ko = 0, ok = 0;
  const dit = (cond, quoi, detail = '') => { if (cond) { ok++; if (bavard) console.log(`  ✓ ${quoi}`); } else { ko++; if (bavard) console.log(`  ✗ ${quoi}${detail ? ' — ' + detail : ''}`); } };
  const titre = (t) => { if (bavard) console.log(t); };
  const imp = async (rel) => import(pathToFileURL(path.join(racine, rel)).href);
  let V, RP, CC, RC;
  try { V = await imp('src/fiabilite/verdict.js'); RP = await imp('src/fiabilite/rapport.js'); }
  catch (e) { dit(false, 'les modules de fiabilité se chargent (src/fiabilite/verdict.js, rapport.js)', e.message); return { ok, ko }; }
  try { CC = await imp('src/design/carteChiffres.js'); RC = await imp('src/resumeCarte.js'); } catch (e) { dit(false, 'la carte des chiffres se charge', e.message); }
  const T = Date.parse('2026-12-17T13:00:00Z');
  const H = 3600e3, J = 86400e3;

  titre('── 1. Le verdict d’une notion');
  dit(V.verdict({ notion: 'ventes', valeur: undefined, maintenant: T }) === undefined, 'en lecture : aucun verdict (on attend)');
  const ps = V.verdict({ notion: 'ventes', valeur: null, maintenant: T });
  dit(ps && ps.etat === 'pas_su' && ps.raisons[0] === 'lecture_ratee', 'lecture ratée : pas_su (jamais 0, jamais « sûr »)');
  const vieux = V.verdict({ notion: 'ventes', valeur: 3, at: T - 25 * H, raisonPerime: 'ventes_24h', maintenant: T });
  dit(vieux && vieux.etat === 'perime' && vieux.raisons[0] === 'ventes_24h', 'ventes lues il y a 25 h : périmé');
  dit(V.verdict({ notion: 'ventes', valeur: 3, at: T - 23 * H, maintenant: T }).etat === 'sur', 'lues il y a 23 h : sûr');
  dit(V.verdict({ notion: 'ventes', valeur: 3, at: null, maintenant: T }).etat === 'pas_su', 'une notion à fenêtre sans date de lecture : pas su');
  dit(V.verdict({ notion: 'ventes', valeur: 3, at: T, manque: ['site_pas_lu'], maintenant: T }).etat === 'partiel', 'un site du total pas lu : partiel');
  const cd = V.verdict({ notion: 'ventes', valeur: 3, at: T, contredit: true, maintenant: T });
  dit(cd.etat === 'pas_su' && cd.raisons[0] === 'contradiction', 'deux chiffres qui se contredisent : pas su, raison « contradiction »');
  dit(V.verdict({ notion: 'inventee', valeur: 1 }) === undefined, 'une notion inconnue : rien');
  dit(V.verdict({ notion: 'ventes', valeur: 3, at: T + 5 * 60e3, maintenant: T }).etat === 'sur', 'une date un peu dans le futur (horloges) : pas « vieille »');
  const lec = V.verdictsLectures({ annonces: { 1: T - H, 2: T - 30 * H }, ventes: { 1: T - H }, achats: { 1: T - H, 2: T - H } }, [{ uid: '1' }, { uid: '2' }], { maintenant: T });
  dit(lec.annonces.etat === 'perime' && lec.ventes.etat === 'partiel' && lec.ventes.raisons[0] === 'compte_jamais_relu' && lec.achats.etat === 'sur', 'les lectures des comptes : le plus vieux décide, un compte jamais relu rend partiel');
  dit(V.verdictsLectures({}, [], { maintenant: T }).ventes === undefined, 'aucun compte Vinted : rien à juger (pas un défaut)');
  const ben = V.verdictBenefice({ connus: 4, total: 5 });
  dit(ben.etat === 'partiel' && ben.raisons[0] === 'prix_achat_manquants' && V.verdictBenefice({ connus: 5, total: 5 }).etat === 'sur' && V.verdictBenefice({ connus: 6, total: 5 }).etat === 'pas_su', 'le bénéfice : sur N (partiel), complet (sûr), connus > total (contradiction)');
  const tup = (arr, carrier = 'GLS', ident = 'X') => ['2026-12-20', arr, carrier, ident, 1, '', 0, 'Article'];
  const ret = { total: 2, colis: [tup(T - 25 * J), tup(T - J, '')], at: T };
  dit(V.verdictRetrait(ret, { maintenant: T }).etat === 'perime' && V.verdictRetrait({ ...ret, colis: [tup(T - J)], total: 1 }, { maintenant: T }).etat === 'sur', 'un colis « à retirer » arrivé il y a 25 jours : statut périmé (garde dépassée)');
  const tr0 = V.verdictTransporteur(ret, { maintenant: T });
  dit(tr0.etat === 'partiel' && tr0.connus === 1 && tr0.total === 2, 'un colis sans transporteur lu : partiel (1 sur 2)');
  dit(V.verdictExtension('ok').etat === 'sur' && V.verdictExtension('retard').etat === 'partiel' && V.verdictExtension('ok', { telephone: true }) === undefined, 'l’extension : à jour, en retard, rien au téléphone');
  dit(V.verdictSites({ vinted: { etat: 'relie' }, ebay: { etat: 'arouvrir' } }).etat === 'perime' && V.verdictSites({ vinted: { etat: 'lecture' } }) === undefined, 'Mes sites : un site à rouvrir rend périmé ; en lecture, rien');
  const aff = V.affichage(vieux);
  dit(aff.tiret === true && aff.montrer === false && aff.geste === 'ms.p.arouvrir.vinted', 'l’écran d’un chiffre périmé : « — » et au plus le geste qui existe déjà (aucun texte neuf)');
  dit(V.affichage(V.verdict({ notion: 'ventes', valeur: 3, at: T, manque: ['site_pas_lu'], maintenant: T })).auMoins === true, 'partiel : « au moins »');

  titre('── 2. Un chiffre qui se contredit s’écrit « — »');
  const ap = (o) => ({ total: 2, vinted: 2, ebay: 0, leboncoin: 0, vestiaire: 0, enRetard: 0, at: T, liste: [{ num: '1' }, { num: '2' }], ...o });
  dit(!V.invariantsColisEnvoyer(ap()).length, 'une publication cohérente : aucun invariant cassé');
  dit(V.invariantsColisEnvoyer(ap({ total: 0, vinted: 0 })).includes('liste_differe_nombre'), '« 0 colis » avec deux colis dans la liste : cassé');
  dit(V.invariantsColisEnvoyer(ap({ total: 5 })).includes('total_somme_sites'), 'un total qui n’est pas la somme des sites : cassé');
  dit(V.invariantsColisEnvoyer(ap({ enRetard: 3 })).includes('retard_plus_que_total'), 'plus de colis en retard que de colis : cassé');
  dit(V.invariantsColisRetirer({ total: 0, colis: [tup(T)] }).includes('liste_differe_nombre') && !V.invariantsColisRetirer({ total: 1, colis: [tup(T)] }).length, 'à retirer : « 0 » avec un colis dans la liste : cassé');
  if (CC && RC) {
    const val = (id, src) => CC.valeurChiffre(id, { id }, src, { site: 'toutes' }, {}, T).valeur;
    dit(val('aposter', { colisAPoster: ap() }) === 2 && val('aposter', { colisAPoster: ap({ total: 0, vinted: 0 }) }) == null, 'la carte des chiffres : 2 si cohérent, « — » si la publication se contredit');
    dit(val('retirer', { colisARetirer: { total: 1, colis: [tup(T)], at: T } }) === 1 && val('retirer', { colisARetirer: { total: 0, colis: [tup(T)], at: T } }) == null, 'à retirer : 1 si cohérent, « — » sinon');
    dit(RC.aExpedierPourCarte(ap(), T).n === 2 && RC.aExpedierPourCarte(ap({ total: 0, vinted: 0 }), T).n === null, 'le badge et le widget (`aExpedierPourCarte`) : « — » sur une contradiction');
    dit(CC.PUB_COLIS_MAX_MS === V.COLIS_FRAIS_MS, 'la fenêtre des colis = celle de la carte (12 h, un seul propriétaire)');
  }
  try {
    const CL = await imp('src/comptesLies.js'); const FP = await imp('src/fraicheurPublie.js');
    dit(V.NOTIONS.ventes.fenetre === CL.A_RELIRE_MS && V.NOTIONS.achats.fenetre === FP.FRAICHEUR_ACHATS_J * J, 'les fenêtres des lectures = celles des écrans (24 h, 2 j)');
  } catch (e) { dit(false, 'les fenêtres des écrans se lisent', e.message); }

  titre('── 3. La photo du jour : des codes, rien d’autre');
  const photo = V.photoDuJour([vieux, ben, tr0, V.verdictExtension('ok'), { notion: 'ventes', etat: 'sur', raisons: ['Paul Dupont 42 €'] }, { notion: 'Mot libre', etat: 'sur' }]);
  const plat = JSON.stringify(photo);
  dit(Object.keys(photo).every((k) => V.CODE.test(k) && V.NOTIONS[k]) && Object.values(photo).every((x) => Object.keys(x).every((c) => c === 'e' || c === 'r') && V.VERDICTS.includes(x.e) && (x.r == null || (V.CODE.test(x.r) && V.RAISONS.includes(x.r)))), 'chaque entrée : { e, r? }, des codes de la liste fermée', plat);
  dit(!/€|\d{2,}|Dupont|Mot libre/.test(plat), 'aucun nom, aucun montant, aucun texte libre ne part', plat);
  dit(photo.extension && photo.extension.r === undefined, 'un verdict sûr : pas de raison');
  dit(V.scoreFiabilite({ a: { e: 'sur' }, b: { e: 'partiel' }, c: { e: 'perime' }, d: { e: 'pas_su' } }) === 38, 'le score : sûr 1, partiel ½, le reste 0 (la règle de l’Administration)');

  titre('── 4. La ligne vrm_fiabilite (forme convenue avec l’Administration)');
  dit(RP.LIGNE_FIABILITE === 'vrm_fiabilite' && RP.JOURS_GARDES === 30, 'id `vrm_fiabilite`, 30 jours gardés');
  const jours = {};
  for (let k = 0; k < 40; k++) jours[new Date(T - (k + 1) * J).toISOString().slice(0, 10)] = { ventes: { e: 'sur' } };
  const d1 = RP.fusionnerRapport({ v: 1, jours }, '2026-12-17', { ventes: { e: 'perime', r: 'ventes_24h' }, inconnue: { e: 'sur' }, achats: { e: 'oui' } }, T);
  const cles = Object.keys(d1.jours).sort();
  dit(d1.v === 1 && typeof d1.at === 'string' && !Number.isNaN(Date.parse(d1.at)) && cles.length === 30 && cles[29] === '2026-12-17', 'v1, at ISO, 30 jours au plus (le plus ancien retiré)', cles.length + ' jours');
  dit(cles.every((j) => /^\d{4}-\d{2}-\d{2}$/.test(j)) && !d1.jours['2026-12-17'].inconnue && !d1.jours['2026-12-17'].achats, 'jours AAAA-MM-JJ ; notion inconnue et état inventé écartés');
  const d2 = RP.fusionnerRapport(d1, '2026-12-17', { ventes: { e: 'sur' } }, T + H);
  dit(d2 && d2.jours['2026-12-17'].ventes.e === 'sur' && d2.jours['2026-12-17'].ventes.r === undefined, 'la dernière photo du jour gagne');
  dit(RP.fusionnerRapport(d2, '2026-12-17', { ventes: { e: 'sur' } }, T + 2 * H) === null, 'rien de neuf : rien à écrire');
  dit(RP.fusionnerRapport(d2, '17/12/2026', { ventes: { e: 'sur' } }, T) === null && RP.fusionnerRapport(d2, '2026-12-18', {}, T) === null, 'jour illisible ou photo vide : rien');
  // L'écriture, sur un faux réseau.
  const OWNER = '11111111-2222-3333-4444-555555555555';
  const banc = (reponses, garder = false) => {
    const appels = [];
    RP.brancherRapport({ url: 'https://banc.invalid', auth: () => ({ apikey: 'k' }), withOwner: (r) => ({ ...r, owner: OWNER }), owner: () => OWNER,
      fetcher: async (u, o = {}) => { appels.push({ u, m: o.method || 'GET', b: o.body }); const x = reponses.shift() || { s: 500 }; return { ok: x.s < 300, status: x.s, json: async () => x.j }; } });
    if (!garder) RP.oublierRapport();
    return appels;
  };
  let a = banc([{ s: 500 }]);
  let r = await RP.envoyerRapport('2026-12-17', { ventes: { e: 'sur' } }, { maintenant: T });
  dit(r === 'ko' && a.length === 1 && a.every((x) => x.m === 'GET'), 'une lecture ratée n’écrit RIEN', JSON.stringify(a.map((x) => x.m)));
  a = banc([{ s: 200, j: [] }, { s: 201 }]);
  r = await RP.envoyerRapport('2026-12-17', { ventes: { e: 'sur' } }, { maintenant: T });
  const post = a[1] && JSON.parse(a[1].b)[0];
  dit(r === 'ok' && a[1].m === 'POST' && post.id === 'vrm_fiabilite' && post.owner === OWNER && post.data.v === 1 && post.data.jours['2026-12-17'].ventes.e === 'sur', 'ligne absente : créée par `withOwner` (owner = le vendeur), forme v1');
  dit(/id=eq\.vrm_fiabilite/.test(a[0].u) && /owner=eq\./.test(a[0].u), 'la lecture vise SA ligne seulement (id + owner)');
  dit(Object.keys(post.data).every((k) => ['v', 'at', 'jours', 'rev'].includes(k)), 'data = { v, at, jours } (+ rev, la garde d’écriture)', Object.keys(post.data).join(','));
  a = banc([], true);
  r = await RP.envoyerRapport('2026-12-17', { ventes: { e: 'perime', r: 'ventes_24h' } }, { maintenant: T + 10 * 60e3 });
  RP.oublierRapport();
  dit(r === 'rien' && a.length === 0, 'une nouvelle écriture dans les 30 min : rien ne part (la base n’est pas inondée)');
  a = banc([{ s: 200, j: [{ data: { v: 1, rev: 4, jours: { '2026-12-17': { ventes: { e: 'sur' } } } } }] }, { s: 200, j: [{ id: 'vrm_fiabilite' }] }]);
  r = await RP.envoyerRapport('2026-12-17', { ventes: { e: 'perime', r: 'ventes_24h' } }, { maintenant: T, force: true });
  dit(r === 'ok' && a[1].m === 'PATCH' && /data-%3E%3Erev=eq\.4|data->>rev=eq\.4/.test(a[1].u) && JSON.parse(a[1].b).data.rev === 5, 'ligne présente : mise à jour comparer-et-échanger sur `rev`');
  a = banc([{ s: 200, j: [{ data: { v: 1, rev: 4, jours: {} } }] }, { s: 200, j: [] }, { s: 500 }]);
  r = await RP.envoyerRapport('2026-12-17', { ventes: { e: 'sur' } }, { maintenant: T, force: true });
  dit(r === 'ko' && a.filter((x) => x.m !== 'GET').length === 1, 'écrite ailleurs entre-temps puis relue ratée : rien d’écrasé');

  titre('── 5. Rien n’est montré au vendeur');
  const lire = (rel) => { try { return fs.readFileSync(path.join(racine, rel), 'utf8'); } catch (_) { return ''; } };
  const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const app = lire('src/App.jsx');
  const sync = (app.match(/SYNC_KEYS\s*=\s*\[[\s\S]*?\]/) || [''])[0];
  dit(!!sync && !/vrm_fiabilite/.test(sync) && /vrm_robot_guide/.test(sync), 'vrm_fiabilite n’est PAS une clé synchronisée (sa ligne à lui, hors `main`) ; la mémoire du robot l’est');
  const fichiers = cp.execSync(`grep -rlE --include=*.js --include=*.jsx -e "from '[./]*fiabilite/(verdict|rapport)" src`, { cwd: racine, encoding: 'utf8' }).split('\n').filter(Boolean).sort();
  const permis = ['src/design/carteChiffres.js', 'src/resumeCarte.js', 'src/robot/Intelligence.jsx', 'src/robot/anomalies.js', 'src/fiabilite/rapport.js'];
  dit(fichiers.every((f) => permis.includes(f)), 'seuls la carte, le badge (invariants → « — ») et le robot invisible lisent la fiabilité', fichiers.join(', '));
  const usagesRapport = fichiers.filter((f) => /from '[./]*fiabilite\/rapport/.test(lire(f)));
  dit(usagesRapport.every((f) => f === 'src/robot/Intelligence.jsx'), 'le compte rendu ne part que du robot invisible', usagesRapport.join(', '));
  const intel = sansCom(lire('src/robot/Intelligence.jsx'));
  dit(/export default function Intelligence[\s\S]*?return null;\s*\}/.test(intel), 'le composant ne dessine rien (return null)');
  // Les mots ajoutés par ce chantier (le robot) : aucun ne dit l'état d'un chiffre (« sûr », « partiel », « périmé », « fiable »).
  const textes = ['fr', 'en', 'es', 'it', 'de'].map((l) => lire(`src/i18n/langues/${l}/robotGuide.js`)).join('\n');
  const valeurs = [...textes.matchAll(/"([^"]+)"\s*:\s*"([^"]*)"/g)].map((m) => m[1] + ' ' + m[2]).join('\n');
  dit(textes.length > 1000 && !/fiab|reliab|fiable|zuverl|affidab|périmé|partiel\b|\bsûr\b|verdict/i.test(valeurs), 'aucun mot de fiabilité dans les textes du robot (ni « sûr / partiel / périmé / fiable »)');
  const ecrans = cp.execSync(`grep -rln --include=*.jsx -e "scoreFiabilite\\|photoDuJour\\|vrm_fiabilite" src`, { cwd: racine, encoding: 'utf8' }).split('\n').filter(Boolean);
  dit(ecrans.every((f) => f === 'src/robot/Intelligence.jsx'), 'aucun écran ne montre un score ou la photo du jour', ecrans.join(', '));

  titre('── 6. La porte : le propriétaire seul lit l’agrégat');
  let admin = null, srcAdmin = lire('api/_lib/admin-technique.js'), tmpAdmin = null;
  if (!/assemblerFiabilite/.test(srcAdmin)) {
    try { srcAdmin = cp.execSync(`git show ${BRANCHE_ADMIN}:api/_lib/admin-technique.js`, { cwd: RACINE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch (_) { srcAdmin = ''; }
    if (/assemblerFiabilite/.test(srcAdmin)) { tmpAdmin = path.join(racine, 'api/_lib', `.banc-admin-technique-${process.pid}.js`); fs.writeFileSync(tmpAdmin, srcAdmin); }
  }
  try { if (/assemblerFiabilite/.test(srcAdmin)) admin = await import(pathToFileURL(tmpAdmin || path.join(racine, 'api/_lib/admin-technique.js')).href); } catch (e) { if (bavard) console.log('  · route de l’Administration pas chargée : ' + e.message); }
  finally { if (tmpAdmin) try { fs.unlinkSync(tmpAdmin); } catch (_) {} }
  if (admin && admin.assemblerFiabilite) {
    const ligne = { owner: OWNER, jours: d2.jours };
    const ag = admin.assemblerFiabilite([ligne, { owner: '00000000-0000-0000-0000-000000000000', jours: d2.jours }, { owner: 'pas-un-uuid', jours: d2.jours }], { maintenant: T });
    dit(ag && ag.mesures === 1 && ag.comptes[OWNER] && ag.comptes[OWNER].score === 100, 'notre ligne se lit telle quelle par l’Administration (`assemblerFiabilite`) : 1 vendeur compté', JSON.stringify(ag && { m: ag.mesures, c: ag.comptes }));
    const ag2 = admin.assemblerFiabilite([{ owner: OWNER, jours: { '2026-12-17': V.photoDuJour([vieux, ben]) } }], { maintenant: T });
    const vn = ag2.notions.find((n) => n.notion === 'ventes');
    dit(vn && vn.perime === 1 && ag2.raisons.some((x) => x.raison === 'ventes_24h') && ag2.raisons.some((x) => x.raison === 'prix_achat_manquants'), 'les compteurs s’agrègent : ventes périmées 1, raisons comptées');
    if (admin.routeTechniqueAdmin) {
      const urls = [];
      const env = { VRM_OWNER_UID: OWNER, SUPABASE_URL: 'https://banc.invalid', SUPABASE_SERVICE_KEY: 'banc' };
      const fetcher = async (u) => { urls.push(String(u)); return { ok: true, status: 200, json: async () => [], text: async () => '[]', headers: { get: () => null } }; };
      const autre = await admin.routeTechniqueAdmin({ utilisateur: { id: '99999999-2222-3333-4444-555555555555' }, env, fetcher, maintenant: T, frais: true });
      dit(autre.code === 403 && !urls.some((u) => /vrm_fiabilite/.test(u)), 'un autre compte : 403, la ligne vrm_fiabilite n’est même pas lue');
      urls.length = 0;
      const lui = await admin.routeTechniqueAdmin({ utilisateur: { id: OWNER }, env, fetcher, maintenant: T, frais: true }).catch((e) => ({ code: 0, e }));
      dit(lui.code === 200 && urls.some((u) => /id=eq\.vrm_fiabilite&select=owner,jours:data->jours/.test(decodeURIComponent(u))), 'le propriétaire : la route lit owner + jours seulement (jamais select=data)', String(lui.code));
    }
  } else if (bavard) console.log('  · l’Administration (assemblerFiabilite) n’est ni dans l’arbre ni sur ' + BRANCHE_ADMIN + ' : la porte se vérifie dans son banc (audit-admin-technique)');
  return { ok, ko };
}

const MUTATIONS = [
  ['src/fiabilite/verdict.js', "if (age > f) return v(notion, 'perime', [raisonPerime], { age });", '', 'jamais périmé'],
  ['src/fiabilite/verdict.js', "if (contredit) return v(notion, 'pas_su', ['contradiction']);", '', 'contradiction ignorée'],
  ['src/fiabilite/verdict.js', "if (valeur === null) return v(notion, 'pas_su', [raisonPasSu]);", "if (valeur === null) return v(notion, 'sur');", 'pas su = sûr'],
  ['src/fiabilite/verdict.js', "pub.liste.length !== pub.vinted", 'false', '« 0 colis » avec une liste'],
  ['src/fiabilite/verdict.js', "if (Array.isArray(pub.colis) && pub.colis.length !== pub.total) casses.push('liste_differe_nombre');", '', 'à retirer contradictoire'],
  ['src/fiabilite/verdict.js', 'maintenant - c.arrivee > GARDE_MAX_MS', 'false', 'garde ignorée'],
  ['src/fiabilite/verdict.js', "const manque = ages.some((t) => t == null) ? ['compte_jamais_relu'] : [];", 'const manque = [];', 'compte jamais relu oublié'],
  ['src/fiabilite/verdict.js', "out[vd.notion] = r ? { e: vd.etat, r } : { e: vd.etat };", 'out[vd.notion] = { ...vd };', 'la photo emporte tout'],
  ['src/design/carteChiffres.js', "if (invariantsColisEnvoyer(pub).length) return vide('pasSu');", '', 'la carte montre le nombre contradictoire'],
  ['src/resumeCarte.js', 'if (invariantsColisEnvoyer(pub).length) return { n: null, auMoins: false, at };', '', 'le badge montre le nombre contradictoire'],
  ['src/fiabilite/rapport.js', "if (d === undefined) return 'ko';", "if (d === undefined) d = null;", 'lecture ratée ⇒ écriture'],
  ['src/fiabilite/rapport.js', '.slice(-(JOURS_GARDES - 1))', '', '30 jours non bornés'],
  ['src/fiabilite/rapport.js', 'const jourNeuf = { ...avant, ...p };', 'const jourNeuf = { ...p, ...avant };', 'la première photo gagne'],
  ['src/fiabilite/rapport.js', "if (!force && maintenant - B.dernier < ECART_ECRITURE_MS) return 'rien';", '', 'sans frein d’écriture'],
  ['src/fiabilite/rapport.js', 'body: JSON.stringify([B.withOwner({ id: LIGNE_FIABILITE, data })])', 'body: JSON.stringify([{ id: LIGNE_FIABILITE, data }])', 'sans withOwner'],
  ['src/App.jsx', "const SYNC_KEYS = [", "const SYNC_KEYS = ['vrm_fiabilite',", 'clé synchronisée'],
];

(async () => {
  if (process.argv.includes('--prouve')) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fiab-prouve-'));
    let rouges = 0;
    try {
      fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
      fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
      fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
      for (const [f, de, vers, nom] of MUTATIONS) {
        const p = path.join(tmp, f);
        const avant = fs.readFileSync(p, 'utf8');
        if (!avant.includes(de)) { console.log(`  ✗ mutation « ${nom} » : texte introuvable dans ${f}`); continue; }
        fs.writeFileSync(p, avant.replace(de, vers));
        const enfant = cp.spawnSync(process.execPath, [__filename, '--racine', tmp], { encoding: 'utf8' });
        fs.writeFileSync(p, avant);
        const rouge = enfant.status !== 0;
        console.log(`  ${rouge ? '✓' : '✗'} mutation « ${nom} » ⇒ ${rouge ? 'rouge' : 'VERT : le banc ne la voit pas'}`);
        if (rouge) rouges++;
      }
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
    console.log(`\n${rouges}/${MUTATIONS.length} mutations attrapées`);
    process.exit(rouges === MUTATIONS.length ? 0 : 1);
  }
  const iR = process.argv.indexOf('--racine');
  const r = await verifier(iR > 0 ? process.argv[iR + 1] : RACINE, { bavard: iR < 0 });
  console.log(`\n${r.ok} vert(s), ${r.ko} rouge(s)`);
  process.exit(r.ko ? 1 : 0);
})();
