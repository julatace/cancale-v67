// ══════════════════════════════════════════════════════════════════════════════
// AUDIT : UN RÉGLAGE DE PARAMÈTRES EST GARDÉ, PUIS SUIVI (31 déc.)
//         node scripts/audit-reglages-appliques.cjs      (BAVARD=1 : tout dire)
// Hors automatisations. Ne refait pas ce qu'un autre audit prouve déjà (familles de notifications : audit-notif-choix ;
// heures calmes, groupes : audit-notifs-groupees ; imprimante : audit-colis-plus ; pays, régime, objectif, thème…).
//   S  le réglage part au nuage (SYNC_KEYS), sauf ceux qui disent « cet appareil » ;
//   L  la valeur ÉCRITE change la décision du vrai lecteur (fonction EXÉCUTÉE), le défaut est celui annoncé ;
//   U  un seul endroit décide ; P  la phrase à l'écran dit la vérité.
// Aucune base, aucun réseau. Lecture seule. VRM_RACINE=<arbre> juge un autre arbre.
// ══════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), url = require('url');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!c || process.env.BAVARD) console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d ? ' — ' + d : '')); };
const essai = async (m, f) => { try { await f(); } catch (e) { dit(false, m, 'contrôle cassé : ' + String((e && e.message) || e).slice(0, 160)); } };
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n');
const imp = (f) => import(url.pathToFileURL(path.join(R, f)).href);
const fichiers = (d) => fs.readdirSync(path.join(R, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'node_modules' ? [] : fichiers(d + '/' + e.name)) : /\.jsx?$/.test(e.name) ? [d + '/' + e.name] : []));

// Le stockage de l'appareil, en mémoire.
const boite = new Map();
globalThis.localStorage = { getItem: (k) => (boite.has(k) ? boite.get(k) : null), setItem: (k, v) => boite.set(k, String(v)), removeItem: (k) => boite.delete(k), key: (i) => [...boite.keys()][i] ?? null, get length() { return boite.size; } };

(async () => {
  const APP = lire('src/App.jsx');
  const SRC = Object.fromEntries([...fichiers('src'), ...fichiers('api')].map((f) => [f, lire(f)]));
  // ── Les clés synchronisées, constantes CLE_* comprises.
  const deb = APP.indexOf('const SYNC_KEYS = ['); const bloc = deb < 0 ? '' : sansCom(APP.slice(deb, APP.indexOf('\n];', deb)));
  const constantes = {};
  for (const f in SRC) for (const m of SRC[f].matchAll(/const (CLE_[A-Z0-9_]+)\s*=\s*'([^']+)'/g)) (constantes[m[1]] = constantes[m[1]] || new Set()).add(m[2]);
  const SYNC = new Set([...bloc.matchAll(/'([^']+)'/g)].map((m) => m[1]));
  for (const m of bloc.matchAll(/\bCLE_[A-Z0-9_]+/g)) for (const v of constantes[m[0]] || []) SYNC.add(v);
  dit(SYNC.size > 100, 'S0 la liste SYNC_KEYS se lit', String(SYNC.size));

  // ── S · chaque réglage suit le vendeur d'un appareil à l'autre
  const REGLAGES = {
    'imprimante': 'vrm_imprimante', 'tampons': 'vrm_tampons', 'carte de remerciement': 'vrm_carte_merci', 'format de colis': 'vrm_format_colis',
    'lettre des N°': 'vrm_num_prefixe', 'méthode d’étiquetage': 'vrm_etiquetage', 'modèle de N°': 'vrm_modele_numeros', 'départ de la numérotation': 'vrm_etiquetage_depart',
    'ce que je vends': 'vrm_je_vends', 'pays': 'vrm_pays', 'régime': 'vinted_regime', 'date de début d’activité': 'vrm_debut_activite', 'objectif du mois': 'vrm_objectif_mois', 'achats masqués': 'vinted_purchases_hidden',
    'thème': 'vrm_apparence', 'langue': 'vrm_langue', 'affichage simple ou complet': 'vrm_affichage', 'onglets de la barre': 'vrm_barres',
    'cartes d’Aujourd’hui': 'vrm_journee_perso', 'ordre des sites': 'vrm_ordre_sites', 'fête des ventes': 'vrm_fete_ventes', 'règles de stream': 'vrm_stream_regles',
    'prénom': 'vrm_prenom', 'sites affichés': 'vrm_plateformes_affichees', 'comptes dans les totaux': 'vrm_comptes_exclus', 'décisions': 'vrm_decisions_pop', 'rappels': 'vrm_rappels',
  };
  for (const [nom, k] of Object.entries(REGLAGES)) dit(SYNC.has(k), `S  « ${nom} » part au nuage (${k})`, 'absent de SYNC_KEYS (src/App.jsx) : ni l’autre appareil ni le serveur ne le reçoivent');

  // ── L · la valeur écrite change la décision
  await essai('L1 résumé du soir', async () => {
    const T = await imp('api/_lib/notif-textes.js');
    const a = (h) => Date.parse(`2026-11-18T${String(h - 1).padStart(2, '0')}:05:00Z`);   // h heure de Paris (hiver)
    dit(T.soirALHeure({}, a(20)) === true && T.soirALHeure({}, a(19)) === false, 'L1 résumé du soir sans choix : 20 h, pas 19 h');
    dit(T.soirALHeure({ soirHeure: 18 }, a(18)) === true && T.soirALHeure({ soirHeure: 22 }, a(20)) === false, 'L1b résumé du soir : SON heure est suivie');
    dit(T.resumeSoirActif({}) === true && T.resumeSoirActif({ soirActif: false }) === false, 'L1c résumé du soir éteint ⇒ éteint');
  });
  await essai('L2 « en ligne »', async () => {
    const E = await imp('api/_lib/enligne-notif.js');
    const joue = async (prefs) => { let n = 0; await E.notifierEnLigne({ cle: 'vinted:12', lireJobs: async () => ({ 'vinted:12': { site: 'vinted', numero: '12', id: '123456', etat: 'fait' } }), prefs: async () => prefs, getRow: async () => null, ecrire: async () => true, pousser: async () => { n++; return { sent: 1 }; } }); return n; };
    const on = await joue({}), off = await joue({ enligne: false });
    dit(on === 1 && off === 0, 'L2 « annonce en ligne » : envoyée par défaut, rien une fois éteinte', `par défaut ${on}, éteinte ${off}`);
  });
  await essai('L3 fête des ventes', async () => {
    const F = await imp('src/feteVente.js');
    dit(F.feteActive(null) === true && F.feteActive({ actif: false }) === false, 'L3 fête des ventes : allumée par défaut, éteinte si éteinte');
  });
  await essai('L4 ordre des sites', async () => {
    const S = await imp('src/accueilSites.js'); const m = {};
    S.brancherOutilsAccueil({ load: (k, d) => (k in m ? JSON.parse(m[k]) : d), save: (k, v) => { m[k] = JSON.stringify(v); } });
    S.publierVentesAccueil([]); S.publierSitesRelies(['vinted', 'ebay']); S.poserOrdreSites(['ebay', 'vinted']); const a = S.ordreSitesCourant().cases.join();
    S.poserOrdreSites(['vinted', 'ebay']); const b = S.ordreSitesCourant().cases.join();
    dit(a === 'ebay,vinted' && b === 'vinted,ebay', 'L4 ordre des sites : les cases d’Aujourd’hui suivent SON ordre', `${a} puis ${b}`);
  });
  await essai('L5 sites affichés', async () => {
    const P = await imp('src/plateformesAffichage.js');
    const f = (sites, relies) => P.plateformesAffichees(sites && { sites }, relies || {}).join();
    dit(f(null) === 'vinted' && f(['ebay']) === 'ebay' && f(['ebay'], { vinted: true }).split(',').includes('vinted'), 'L5 sites affichés : SON choix ; un site relié reste visible');
  });
  await essai('L6 rangement des onglets', async () => {
    const F = await imp('src/filtrePlateforme.js'); const avant = F.lireRangement(); F.ecrireRangement('ensemble'); const apres = F.lireRangement();
    dit(avant === 'site' && apres === 'ensemble', 'L6 rangement des onglets : gardé sur l’appareil et relu', `${avant} puis ${apres}`);
  });
  await essai('L7 aider à améliorer VRM', async () => {
    const U = await imp('src/usage/collecte.js'); const C = [...(constantes.CLE_CHOIX_USAGE || [])][0];
    const a = U.usageAutorise(); localStorage.setItem(C, JSON.stringify({ on: false })); const b = U.usageAutorise();
    dit(a === true && b === false, 'L7 « Aider à améliorer VRM » coupé ⇒ plus rien n’est mesuré', `${a} puis ${b}`);
  });
  await essai('L8 format de colis', async () => {
    const F = await imp('src/iaCinq/formatColis.js');
    dit(typeof F.proposerFormat === 'function', 'L8 la règle du format de colis existe');
    const vm = require('vm'), src = lire('src/iaCinq/useFormatColis.js');
    const corps = src.slice(src.indexOf('export function formatAPoser'), src.indexOf('export function useFormatColis')).replace('export ', '');
    const c = vm.createContext({ proposerFormat: F.proposerFormat }); vm.runInContext(corps + '; this.f = formatAPoser;', c);
    const T = 'Hommes › Vêtements › T-shirts', C = 'Hommes > Chaussures > Baskets';
    dit(c.f({ categorie: T }) === 'petit' && c.f({ categorie: C }) === 'moyen', 'L8b colis vide ⇒ le plus petit format qui convient se pose', [c.f({ categorie: T }), c.f({ categorie: C })].join());
    dit(c.f({ categorie: T, reglage: F.reglageFormat('moi') }) === '' && c.f({ categorie: T, colis: 'grand' }) === '' && c.f({ categorie: C, colis: 'petit', pose: 'petit' }) === 'moyen', 'L8c « Je choisis » ou un choix à la main ⇒ rien ; la catégorie change ⇒ le format posé par la règle suit');
    const ecrans = ['src/atelier/Atelier.jsx', 'src/depot/PreparerFiche.jsx', 'src/publier/PublierDeuxSites.jsx', 'src/enAttente/EnAttente.jsx'].filter((f) => !/\buseFormatColis\(\{/.test(sansCom(SRC[f] || '')));
    dit(!ecrans.length, 'L8d les quatre formulaires de publication lisent le réglage', ecrans.join());
  });
  await essai('L9 alertes', async () => {
    const m = /useEffect\(\(\)=>\{\s*(if\(typeof Notification==='undefined'\) return;[\s\S]*?)\n[^\n]*\n?\s*\},\[\]\);/.exec(APP);
    if (!m) { dit(false, 'L9 l’effet « Alertes » du démarrage se lit', 'motif introuvable dans src/App.jsx'); return; }
    const joue = (stocke) => { const ecrit = []; const load = (k, d) => (stocke === null ? d : stocke);
      new Function('Notification', 'notifEnabled', 'setNotifEnabled', 'save', 'load', sansCom(m[1]))({ permission: 'granted' }, stocke === true, () => {}, (k, v) => ecrit.push(v), load); return ecrit; };
    dit(joue(null).includes(true), 'L9 « Alertes » : permission accordée, jamais réglé ⇒ allumé');
    dit(!joue(false).includes(true), 'L9b « Alertes » éteint RESTE éteint au rechargement', 'l’effet du démarrage réécrit vinted_notif_enabled = true');
  });
  await essai('L10 modèle de N°', async () => {
    const M = await imp('src/etiquetage/modeles.js');
    const ecrit = Object.fromEntries(M.ecrituresModele({ id: 'annee', lettre: 'Y' }, { archive: 'B' }).ecritures.map((e) => [e.cle, e.valeur]));
    const nuage = Object.fromEntries(Object.entries(ecrit).filter(([k]) => SYNC.has(k)));
    const neuf = (x) => M.numeroNeuf({ modele: M.lireModele(x[M.CLE_MODELE] || null, x.vrm_num_prefixe || ''), pris: new Set(['7']), maintenant: Date.parse('2026-12-15') }).numero;
    dit(neuf(nuage) === neuf(ecrit), 'L10 modèle de N° : même N° neuf sur cet appareil et sur les autres', `ici ${neuf(ecrit)}, ailleurs et au serveur ${neuf(nuage)}`);
    const plusTard = M.reponseDepart(false, null, '2026-12-24T00:00:00Z'), creeMs = Date.parse('2026-12-01');
    const ici = M.retenuDepart({ depart: plusTard, poolVide: false, creeMs }), la = M.retenuDepart({ depart: SYNC.has(M.CLE_DEPART) ? plusTard : null, poolVide: false, creeMs });
    dit(ici === la, 'L11 « Plus tard » retient la numérotation sur tous les appareils', `retenue ici : ${ici}, ailleurs : ${la}`);
    // U · « Numéros de rangement » écrit SA lettre : le modèle déjà choisi la suit-il ?
    const fn = /const poser = \(v\) => \{\s*touche\.current = true;[\s\S]*?\n  \};/.exec(SRC['src/ecrans/Reglages.jsx']);
    if (!fn) { dit(false, 'U1 le geste « Numéros de rangement » se lit', 'motif introuvable'); return; }
    const passeParModele = /ecrituresModele|CLE_MODELE|vrm_modele_numeros/.test(sansCom(fn[0]));
    const apres = { ...ecrit, vrm_num_prefixe: 'D' };
    dit(passeParModele || /^D/.test(neuf(apres)), 'U1 la lettre choisie dans « Numéros de rangement » est celle des N° neufs', `lettre D enregistrée, N° neuf ${neuf(apres)} (la Méthode d’étiquetage décide)`);
  });

  // ── P · la phrase dit la vérité
  await essai('P1 avis', async () => {
    const A = await imp('src/avisNegatif.js');
    const f = (/"notifFam\.court\.avis":\s*"([^"]+)"/.exec(lire('src/i18n/langues/fr/notifFamilles.js')) || [])[1] || '';
    dit(!(A.avisTousAllume({}) && /3\s*★ ou moins/.test(f)), 'P1 la ligne « avis » dit ce qui sonne vraiment', `« ${f} », alors que tous les avis sonnent par défaut (avisTous)`);
  });

  console.log(ko ? `\n${ok} contrôle(s) OK, ${ko} en échec` : `\n✅ ${ok} contrôle(s) OK`);
  process.exit(ko ? 1 : 0);
})();
