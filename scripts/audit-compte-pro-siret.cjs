// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « BRAVO, TON COMPTE VINTED EST UN COMPTE PRO » → SIRET → REGISTRE OFFICIEL (16 déc.)
//  La règle PURE (src/compteProSiret.js) et la route serveur (api/_lib/entreprise.js), EXÉCUTÉES.
//  Réponse du registre FABRIQUÉE à la forme RÉELLE de l'API « Recherche d'entreprises »
//  (recherche-entreprises.api.gouv.fr/search, mesurée le 16 déc. : `results[].siren`, `nom_complet`,
//  `nom_raison_sociale`, `nature_juridique`, `etat_administratif`, `activite_principale`,
//  `section_activite_principale`, `date_creation`, `tva` (null pour une EI sans TVA), `complements.
//  est_entrepreneur_individuel`, `siege` / `matching_etablissements[]` : `siret`, `adresse`, `code_postal`,
//  `libelle_commune`, `etat_administratif`) — valeurs INVENTÉES (dépôt public).
//   L  la clé de Luhn (SIRET à 14 chiffres, La Poste à part) ;          T  la clé de TVA calculée ;
//   C  « cessée » / établissement fermé ⇒ rien écrit ;                  N  nom différent du compte Vinted Pro ⇒ rien écrit ;
//   S  une saisie à la main n'est JAMAIS écrasée ;                      R  le régime jamais deviné, le taux une suggestion ;
//   P  le SIRET du profil Vinted lu sans nom de champ inventé ;         B  « Bravo » une fois par compte PROUVÉ Pro ;
//   V  la route : date de création + section lues, hôte unique, débit par vendeur ; A l'app monte la feuille.
//  `--prouve` : chaque mutation de la règle doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');

const luhn = (s) => { let t = 0; for (let i = 0; i < s.length; i++) { let n = +s[s.length - 1 - i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } t += n; } return t % 10 === 0; };
const SIREN = ['912345670', '912345671', '912345672', '912345673', '912345674', '912345675', '912345676', '912345677', '912345678', '912345679'].find(luhn);
const SIRET = (() => { for (let k = 10; k < 100000; k++) { const s = SIREN + String(k).padStart(5, '0'); if (luhn(s)) return s; } })();
const FAUX = SIRET.slice(0, 13) + String((Number(SIRET[13]) + 1) % 10);
const cleTva = (s) => `FR${String((12n + 3n * (BigInt(s) % 97n)) % 97n).padStart(2, '0')}${s}`;   // refait AUTREMENT (BigInt)

const etab = (o = {}) => ({ siret: SIRET, adresse: '8 RUE DE L’EXEMPLE 35000 RENNES', code_postal: '35000', libelle_commune: 'RENNES', etat_administratif: 'A', activite_principale: '47.91B', activite_principale_registre_metier: null, est_siege: true, ...o });
const unite = (o = {}, e = {}) => { const s = etab(e); return { siren: SIREN, nom_complet: 'ATELIER EXEMPLE SNEAKERS', nom_raison_sociale: null, sigle: null, nature_juridique: '1000', etat_administratif: 'A',
  activite_principale: '47.91B', section_activite_principale: 'G', date_creation: '2021-03-15', siege: s, matching_etablissements: [s], complements: { est_entrepreneur_individuel: true }, tva: null, ...o }; };
const api = (r) => ({ results: [{ siren: '999999999', nom_complet: 'QUI RESSEMBLE', siege: { siret: '99999999900011' } }, r], total_results: 2, page: 1, per_page: 5, total_pages: 1 });

async function verifier(racine, { muet = false } = {}) {
  let ko = 0;
  const dit = (bon, quoi, det) => { if (!bon) ko++; if (!muet || !bon) console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 300) : ''}`); };
  const imp = (p) => import(pathToFileURL(path.join(racine, p)).href + '?v=' + Math.random());
  let P, S, D;
  try { P = await imp('src/compteProSiret.js'); S = await imp('api/_lib/entreprise.js'); D = await imp('api/_lib/debit-vendeur.js'); }
  catch (e) { dit(false, 'les modules se chargent (src/compteProSiret.js, api/_lib/entreprise.js)', e.message); return ko + 1; }
  const lu = (r, saisi = SIRET) => S.lireReponseEntreprise(api(r), saisi);

  // ── L : la clé de Luhn ──
  const laPoste = '35600000000001';   // SIRET de La Poste : somme des chiffres multiple de 5 (pas Luhn)
  dit(P.siretSaisi(SIRET).etat === 'ok' && P.siretSaisi(FAUX).etat === 'cle' && P.siretSaisi(SIREN).etat === 'court' && P.siretSaisi('').etat === 'vide'
    && P.siretSaisi(SIRET.replace(/(\d{3})(\d{3})(\d{3})(\d{5})/, '$1 $2 $3 $4')).etat === 'ok', 'L1 SIRET : 14 chiffres, clé de Luhn (un chiffre changé ⇒ refusé, 9 chiffres ⇒ « un SIRET en a 14 »)',
    [P.siretSaisi(SIRET), P.siretSaisi(FAUX), P.siretSaisi(SIREN)]);
  dit(P.siretSaisi(laPoste).etat === 'ok' && P.siretSaisi('35600000000002').etat === 'cle', 'L2 La Poste (SIREN 356000000) : somme des chiffres multiple de 5', [P.siretSaisi(laPoste), P.siretSaisi('35600000000002')]);

  // ── T : la clé de TVA ──
  dit(P.cleTvaIntra(SIREN) === cleTva(SIREN) && P.cleTvaIntra('552032534') === 'FR27552032534' && P.cleTvaIntra('12') === '', 'T1 n° de TVA = FR + (12 + 3 × (SIREN mod 97)) mod 97 + SIREN (FR27552032534 : le n° que le registre réel porte pour ce SIREN public)', [P.cleTvaIntra(SIREN), cleTva(SIREN)]);

  // ── V : la route ──
  const rep = lu(unite());
  dit(rep && rep.etat === 'trouve' && rep.dateCreation === '2021-03-15' && rep.section === 'G' && rep.ape === '47.91B' && rep.tva === null && rep.ei === true, 'V1 le serveur rend date de création, section NAF, code APE, EI ; `tva: null` reste « pas su »', rep);
  dit(S.urlRegistre && S.urlRegistre(SIRET) === `https://recherche-entreprises.api.gouv.fr/search?q=${SIRET}&per_page=5&page=1` && S.HOTE_REGISTRE === 'recherche-entreprises.api.gouv.fr', 'V2 un seul hôte appelé : recherche-entreprises.api.gouv.fr, en https', S.urlRegistre && S.urlRegistre(SIRET));
  { const appels = []; const r = await S.routeEntreprise(SIRET, async (u) => { appels.push(u); return { ok: true, json: async () => api(unite()) }; });
    dit(r.status === 200 && appels.length === 1 && new URL(appels[0]).host === 'recherche-entreprises.api.gouv.fr', 'V3 la route appelle le registre une fois, rien d’autre', appels); }
  { const t0 = Date.UTC(2026, 11, 16); let n = 0; for (let i = 0; i < 20; i++) if (D.prendreDebit('entreprise', 'vendeur-banc', { maintenant: t0 + i }).ok) n++;
    const autre = D.prendreDebit('entreprise', 'autre-vendeur', { maintenant: t0 + 30 }).ok;
    dit(D.DEBITS.entreprise && n === D.DEBITS.entreprise.parMinute && n <= 10 && autre, 'V4 débit PAR VENDEUR sur le registre (≤ 10/min ; un autre vendeur n’est pas freiné)', { n, autre, regle: D.DEBITS.entreprise }); }
  { const src = fs.readFileSync(path.join(racine, 'api/compte.js'), 'utf8'); const f = (src.match(/async function entreprise\(req, res\) \{[\s\S]*?\n\}/) || [''])[0];
    dit(/prendreDebit\('entreprise', vendeur\.id\)/.test(f) && f.indexOf('prendreDebit') < f.indexOf('routeEntreprise'), 'V5 /api/compte?mode=entreprise : session, puis débit, puis registre', f.slice(0, 200)); }

  // ── C : cessée / fermée ⇒ rien ──
  const fiche0 = {};
  const cessee = lu(unite({ etat_administratif: 'C' }));
  const rvC = P.revueRegistre(cessee, { fiche: fiche0, saisi: SIRET });
  dit(rvC.etat === 'ferme' && rvC.montre.some((m) => m.cle === 'etat' && m.valeur === 'cessee') && rvC.champs.length === 0 && P.ecritureCestMoi(rvC, { reponses: { regime: 'micro', tvaRegime: 'franchise', email: 'a@b.fr' } }) === null,
    'C1 entreprise CESSÉE : dite, rien proposé, « C’est bien moi » n’écrit rien', rvC);
  const fermeEt = lu(unite({}, { etat_administratif: 'F' }));
  const rvF = P.revueRegistre(fermeEt, { fiche: fiche0, saisi: SIRET });
  dit(rvF.etat === 'etab-ferme' && P.ecritureCestMoi(rvF, {}) === null, 'C2 établissement FERMÉ : dit, rien écrit', rvF.etat);
  dit(P.ecritureCestMoi(P.revueRegistre({ etat: 'passu' }), {}) === null && P.ecritureCestMoi(P.revueRegistre({ etat: 'inconnu' }), {}) === null, 'C3 registre muet ou inconnu : rien écrit');

  // ── N : nom différent du compte Vinted Pro ──
  const rvN = P.revueRegistre(rep, { fiche: fiche0, nomsVinted: ['Boutique Tout Autre'], saisi: SIRET });
  dit(rvN.etat === 'nom-different' && P.ecritureCestMoi(rvN, { reponses: { regime: 'micro' } }) === null, 'N1 nom du registre ≠ nom du compte Vinted Pro : dit, rien écrit', rvN.etat);
  const rvOk = P.revueRegistre(rep, { fiche: fiche0, nomsVinted: ['Atelier Exemple'], saisi: SIRET });
  dit(rvOk.etat === 'trouve' && P.revueRegistre(rep, { fiche: fiche0, nomsVinted: [], saisi: SIRET }).etat === 'trouve', 'N2 même nom (ou aucun nom dans le profil Vinted) : rien n’est bloqué', rvOk.etat);

  // ── Ce que le registre dit, montré ──
  const cles = rvOk.montre.map((m) => m.cle);
  dit(['nom', 'siren', 'siret', 'adresse', 'naf', 'forme', 'creation', 'etat', 'ei'].every((c) => cles.includes(c)) && rvOk.montre.find((m) => m.cle === 'naf').valeur.startsWith('47.91B · Vente à distance'),
    'M1 la revue montre dénomination, SIREN, SIRET, adresse, NAF en mots, forme, date de création, état, EI', cles);
  dit(rvOk.tva && rvOk.tva.numero === cleTva(SIREN) && rvOk.tva.auRegistre === false, 'M2 TVA calculée montrée « à confirmer » (pas au registre)', rvOk.tva);

  // ── S : une saisie n'est jamais écrasée, rien sans le toucher ──
  const ficheMain = { nom: 'Mon nom à moi', adresse: '', codePostal: '', ville: 'Saint-Malo', siret: '' };
  const rvS = P.revueRegistre(rep, { fiche: ficheMain, saisi: SIRET });
  const wS = P.ecritureCestMoi(rvS, { actuels: { fiche: ficheMain } });
  dit(wS && !('nom' in wS.fiche) && !('ville' in wS.fiche) && wS.fiche.adresse === '8 RUE DE L’EXEMPLE' && wS.fiche.codePostal === '35000' && wS.fiche.siret === SIRET && wS.fiche.forme === 'EI',
    'S1 « C’est bien moi » : les champs VIDES seulement ; « Mon nom à moi » et « Saint-Malo » restent', wS && wS.fiche);
  dit(rvS.champs.find((c) => c.champ === 'nom').cas === 'garde', 'S2 la revue dit « on garde le tien » pour un champ écrit autrement', rvS.champs);
  const frais = { ...ficheMain, adresse: 'Tapé entre-temps' };
  const wS3 = P.ecritureCestMoi(rvS, { actuels: { fiche: frais } });
  dit(wS3 && !('adresse' in wS3.fiche), 'S3 une valeur tapée APRÈS la revue (fiche relue) n’est pas écrasée', wS3 && wS3.fiche);
  const wS4 = P.ecritureCestMoi(rvS, { corrections: { adresse: '8 bis rue de l’Exemple' }, actuels: { fiche: ficheMain } });
  dit(wS4 && wS4.fiche.adresse === '8 bis rue de l’Exemple', 'S4 chaque champ est modifiable avant le toucher (sa correction gagne)', wS4 && wS4.fiche);
  const wE = P.ecritureCestMoi(rvS, { reponses: { email: 'contact@exemple.fr' }, actuels: { fiche: { ...ficheMain, email: 'deja@moi.fr' } } });
  dit(wE && !('email' in wE.fiche), 'S5 son e-mail de facturation déjà écrit n’est jamais remplacé', wE && wE.fiche);
  { const src = fs.readFileSync(path.join(racine, 'src/CompteProSiret.jsx'), 'utf8');
    const confirmer = (src.match(/const confirmer = async \(\) => \{[\s\S]*?\n {2}\};/) || [''])[0];
    const horsConfirmer = src.replace(confirmer, '');
    dit(!!confirmer && /lireReglage\(ID_FICHE\)/.test(confirmer) && /frais === null \|\| frais === undefined/.test(confirmer) && !/ecrireReglage\((?!CLE_BRAVO_LIGNE)|save\('vinted_|save\(CLE_(?!BRAVO_ATTENTE)|poser\('vinted/.test(horsConfirmer),
      'S6 aucune écriture hors de « C’est bien moi » (et de la ligne `vrm_pro_bravo` : « Plus tard », « fait », et son attente sur l’appareil) ; fiche RELUE juste avant, lecture ratée ⇒ rien'); }

  // ── R : régime jamais deviné, taux suggéré ──
  const wR0 = P.ecritureCestMoi(rvOk, { actuels: { fiche: {} } });
  dit(wR0 && !('regime' in wR0) && !('taux' in wR0) && !('tva_regime' in wR0.fiche) && !('tva' in wR0.fiche), 'R1 sans sa réponse : ni statut, ni taux, ni régime de TVA, ni n° de TVA', wR0);
  const wR1 = P.ecritureCestMoi(rvOk, { reponses: { regime: 'jsp', tvaRegime: 'jsp' }, actuels: { fiche: {} } });
  dit(wR1 && !('regime' in wR1) && !('tva_regime' in wR1.fiche), 'R2 « Je ne sais pas » ne pose rien', wR1);
  const wR2 = P.ecritureCestMoi(rvOk, { reponses: { regime: 'micro', tvaRegime: 'franchise', taux: true }, actuels: { fiche: {}, regime: null, taux: null } });
  dit(wR2 && wR2.regime === 'micro' && wR2.taux === 12.4 && wR2.microOptions && wR2.microOptions.activite === 'vente' && wR2.fiche.tva_regime === 'franchise' && !('tva' in wR2.fiche),
    'R3 micro + commerce (NAF 47) ⇒ 12,4 % SUGGÉRÉ et posé sur son choix ; franchise ⇒ pas de n° de TVA', wR2);
  const wR3 = P.ecritureCestMoi(rvOk, { reponses: { regime: 'micro', taux: false }, actuels: { fiche: {} } });
  dit(wR3 && !('taux' in wR3), 'R4 suggestion décochée ⇒ aucun taux', wR3);
  const wR4 = P.ecritureCestMoi(rvOk, { reponses: { regime: 'micro', taux: true }, actuels: { fiche: {}, regime: 'societe', taux: 22 } });
  dit(wR4 && !('regime' in wR4) && !('taux' in wR4), 'R5 un statut et un taux déjà posés ne changent jamais', wR4);
  const wR5 = P.ecritureCestMoi(rvOk, { reponses: { tvaRegime: 'normal' }, actuels: { fiche: {} } });
  dit(wR5 && wR5.fiche.tva === cleTva(SIREN), 'R6 TVA classique choisie ⇒ le n° calculé est écrit', wR5 && wR5.fiche);
  const services = P.revueRegistre(lu(unite({ activite_principale: '62.01Z', section_activite_principale: 'J' }, { activite_principale: '62.01Z' })), { saisi: SIRET });
  dit(services.suggestion === null, 'R7 activité hors commerce : aucun taux suggéré', services.suggestion);

  // ── P : le SIRET du profil Vinted Pro, sans nom de champ inventé ──
  dit(P.siretDuProfilVinted({ id: 5, quelconque: SIRET }) && P.siretDuProfilVinted({ id: 5, quelconque: SIRET }).cle === 'quelconque'
    && P.siretDuProfilVinted({ a: { b: SIRET } }).cle === 'a.b' && P.siretDuProfilVinted({ x: FAUX }) === null && P.siretDuProfilVinted({ x: SIRET, y: laPoste }) === null && P.siretDuProfilVinted(null) === null,
    'P1 un SIRET valide UNIQUE parmi les valeurs du profil Pro est lu (avec sa clé) ; faux, deux, ou rien ⇒ rien');

  // ── B : « Bravo » une fois, compte PROUVÉ Pro seulement ──
  const typeCompte = (j) => { const u = j && j.user; if (!u) return null; if (u.business === true || (u.business_account && typeof u.business_account === 'object')) return true; if (u.business === false) return false; return null; };
  const profils = [{ uid: '111', business: true, business_account: { id: 9 }, login: 'pro.banc' }, { uid: '222', business: false, business_account: null }, { uid: '333', business: null }];
  const f1 = P.comptesProAFeliciter(profils, typeCompte, null);
  dit(f1.length === 1 && f1[0].uid === '111', 'B1 seul le compte PROUVÉ Pro est félicité (particulier et « pas su » : rien)', f1);
  dit(P.comptesProAFeliciter(profils, typeCompte, P.marquerVu(null, '111')).length === 0, 'B2 une fois par compte (« vu » posé)');

  // ── F (19 déc., bug de Julien : la feuille revenait à chaque ouverture) : tout se lit dans SON compte ──
  if (typeof P.bravoAMontrer !== 'function') dit(false, 'F0 la règle « la feuille ne revient pas » existe (src/compteProSiret.js §9)');
  else {
    const now = Date.parse('2026-12-19T12:00:00Z');
    dit(P.bravoAMontrer({ fiche: {}, etat: {}, uid: '111', maintenant: now }) === true, 'F1 rien rempli, rien reporté ⇒ la feuille se montre');
    // (27 déc., Julien : « c'est une fois ») Dit par UNE voix (feuille, « Compte pro détecté », robot) ⇒ aucune autre ; retenu dès l'affichage.
    { const D = P.proDejaDit || (() => null), k = 'vinted:111', H = fs.readFileSync(path.join(racine, 'src/CompteProSiret.jsx'), 'utf8'), M = fs.readFileSync(path.join(racine, 'src/vu/MomentPro.jsx'), 'utf8');
      dit(D({}) === false && D({ registre: { vus: { [k]: 1 } } }) === true && D({ questions: { q: { ['comptePro:' + k]: { r: 'vu', at: 1 } } } }) === true && D({ robot: { m: { pro: { etat: 'dit' } } } }) === true
        && P.bravoAMontrer({ fiche: {}, etat: {}, dejaDit: true }) === false, 'F1b déjà dit par « Compte pro détecté » ou par le robot ⇒ la feuille se tait');
      dit(/if \(!vue\) return;[\s\S]{0,260}marquerBravo\(deps, \(e\) => etatFerme\(e\)/.test(H) && /noterReponse\(registre, vues, 'vu'\)\);\s*setEtat\(/.test(M), 'F1c les deux feuilles sont retenues dès l’AFFICHAGE (page rechargée sans fermer ⇒ rien ne revient)'); }
    dit(P.bravoAMontrer({ fiche: { siret: SIRET }, etat: {}, uid: '111', maintenant: now }) === false
      && P.bravoAMontrer({ fiche: { siret: SIRET.replace(/(\d{3})(\d{3})(\d{3})(\d{5})/, '$1 $2 $3 $4') }, etat: {}, uid: '111', maintenant: now }) === false,
      'F2 Ma facture porte un SIRET valide ⇒ plus jamais (même écrit avec des espaces)');
    dit(P.bravoAMontrer({ fiche: { siret: FAUX }, etat: {}, uid: '111', maintenant: now }) === false, 'F3 (20 déc.) même un SIRET à la clé fausse = fiche entamée : il la finit dans Ma facture, jamais redemandé ici');
    dit(P.bravoAMontrer({ fiche: null, etat: {}, uid: '111', maintenant: now }) === false && P.bravoAMontrer({ fiche: {}, etat: null, uid: '111', maintenant: now }) === false,
      'F4 une lecture ratée (fiche ou ligne `null`) ⇒ la feuille se tait (« pas su »)');
    // (20 déc., Julien : « ça m'a encore proposé de renseigner mon entreprise ») UNE fois, pour de bon (remplace le « 7 jours »).
    const fe = P.etatFerme({}, now);
    dit(!!fe.fermee && P.bravoAMontrer({ fiche: {}, etat: fe, maintenant: now + 400 * 86400000 }) === false,
      'F5 « Non merci » / la croix ⇒ plus JAMAIS (ni dans 7 jours, ni dans un an), pour aucun compte', fe);
    dit(P.bravoAMontrer({ fiche: {}, etat: P.etatFait({}, '111', now), maintenant: now + 400 * 86400000 }) === false
      && P.bravoAMontrer({ fiche: {}, etat: { reporte: { 111: '2026-12-20T00:00:00Z' } }, maintenant: now + 400 * 86400000 }) === false,
      'F6 « C’est bien moi » réussi, ou un ancien « Plus tard » (19 déc.) ⇒ plus jamais');
    dit(P.bravoAMontrer({ fiche: { nom: 'Atelier', prefixe: 'FA' }, etat: {} }) === false && P.bravoAMontrer({ fiche: { email: 'a@b.fr' }, etat: {} }) === false
      && P.bravoAMontrer({ fiche: { tva_regime: 'franchise' }, etat: {} }) === false,
      'F8 Ma facture ENTAMÉE (nom, e-mail ou régime de TVA, sans SIRET) ⇒ plus jamais');
    dit(P.bravoAMontrer({ fiche: { prefixe: 'FA', couleur: '#000', envoiPar: 'vrm', copie: true, rev: 2 }, etat: {} }) === true,
      'F9 les défauts de la fiche (préfixe, couleur, envoi) ne comptent pas pour « entamée »');
    dit(P.bravoAMontrer({ fiche: {}, etat: {}, vuLocal: { uids: ['111'] } }) === false, 'F10 l’ancien drapeau du navigateur (avant le 19 déc.) dit « déjà vue » ⇒ plus jamais');
    const src = fs.readFileSync(path.join(racine, 'src/CompteProSiret.jsx'), 'utf8').replace(/\/\/.*$/gm, '');
    dit(!/save\(\s*(ANCIEN_DRAPEAU|CLE_BRAVO_VU|'vrm_pro_bravo_vu')|localStorage/.test(src) && /CLE_BRAVO_LIGNE/.test(src) && /ecrireReglage\(CLE_BRAVO_LIGNE/.test(src) && /deps\.save\(CLE_BRAVO_ATTENTE/.test(src),
      'F7 le choix est rangé dans SON compte (ligne vrm_pro_bravo par ecrireReglage) ; l’appareil ne garde qu’une ATTENTE à renvoyer (22 déc.), jamais l’ancien drapeau');
    dit(/pros\.slice\(0, 1\)/.test(src) && !/etatReporte/.test(src), 'F11 une seule invitation par vendeur (jamais un deuxième compte Pro après la première), plus de « 7 jours »');
    const app = fs.readFileSync(path.join(racine, 'src/App.jsx'), 'utf8');
    const er = (app.match(/const ecrireReglage = async \(id, data, avant\) => \{[\s\S]*?\n\};/) || [''])[0];
    dit(/ok && id === 'vrm_pro_facture'[\s\S]{0,80}vrm:profil-fiscal/.test(er),
      'F12 « vrm:profil-fiscal » (lu comme la fiche Ma facture) n’est annoncé que pour `vrm_pro_facture` : « Non merci » ne vide plus « Ton entreprise »');
  }

  // ── E (22 déc., Julien : « dès que je me connecte sur mon ordi, ça me demande de renseigner mon entreprise, au moins
  //    10 fois ») : un DEUXIÈME appareil, une lecture lente ou ratée, une ancienne clé, un « Non merci » pas arrivé ──
  if (typeof P.bravoAMontrer === 'function') {
    const complete = { nom: 'Atelier Exemple', forme: 'EI', siret: SIRET, adresse: '8 rue de l’Exemple', codePostal: '35000', ville: 'Rennes', tva_regime: 'franchise', email: 'factures@exemple.fr', prefixe: 'FA', rev: 3 };
    // Un appareil neuf : aucun drapeau du navigateur, aucune attente ; ce qu'il lit vient du nuage (ou ne vient pas).
    dit(P.bravoAMontrer({ fiche: complete, etat: {}, vuLocal: null }) === false, 'E1 deuxième appareil, entreprise renseignée dans le nuage, rien fermé ⇒ aucune question');
    dit(P.bravoAMontrer({ fiche: null, etat: {} }) === false && P.bravoAMontrer({ fiche: undefined, etat: {} }) === false && P.bravoAMontrer({ fiche: complete, etat: undefined }) === false,
      'E2 lecture lente (pas encore rendue) ou ratée ⇒ aucune question');
    const anc = typeof P.entrepriseDesAnciennes === 'function';
    dit(anc && P.bravoAMontrer({ fiche: {}, etat: {}, anciennes: { invoiceSettings: { companyName: 'Atelier Ancien', companyAddress: '', siret: SIRET, footer: 'Merci pour votre achat !' } } }) === false
      && P.bravoAMontrer({ fiche: {}, etat: {}, anciennes: { entreprises: [{ id: 'ent_1', companyName: 'Atelier Ancien', siret: '', footer: 'Merci' }] } }) === false
      && P.bravoAMontrer({ fiche: { companyName: 'Atelier Ancien', prefixe: 'FA' }, etat: {} }) === false,
      'E3 son entreprise sous une ANCIENNE clé (réglages de reçu d’avant « Ma facture », ou ancien nom de champ) ⇒ reprise, aucune question');
    dit(anc && P.bravoAMontrer({ fiche: {}, etat: {}, anciennes: { invoiceSettings: { companyName: '', companyType: '', companyAddress: '', siret: '', footer: 'Merci pour votre achat !' }, entreprises: [{ id: 'ent_1', footer: 'Merci' }] } }) === true,
      'E4 les anciennes clés VIDES (défauts : pied de reçu « Merci… ») ne comptent pas : l’information manque vraiment ⇒ la question, une fois');
    const att = { at: '2026-12-22T09:00:00Z', quoi: 'fermee' };
    dit(typeof P.attenteValide === 'function' && P.bravoAMontrer({ fiche: {}, etat: {}, attente: att }) === false
      && P.bravoAMontrer({ fiche: {}, etat: {}, attente: { quoi: 'n’importe' } }) === true
      && !!(P.etatDepuisAttente({}, att) || {}).fermee && !!((P.etatDepuisAttente({}, { at: att.at, quoi: 'fait', uid: '111' }) || {}).fait || {})['111'],
      'E5 « Non merci » dont l’écriture n’est pas arrivée : gardé en attente ⇒ aucune question, et l’attente se renvoie dans SON compte (fermee / fait)');
    const srcH = fs.readFileSync(path.join(racine, 'src/CompteProSiret.jsx'), 'utf8').replace(/\/\/.*$/gm, '');
    dit(/isCloudReady\(\)/.test(srcH) && /CLE_BRAVO_ATTENTE/.test(srcH) && /for \(const ms of ESSAIS_MS\)[\s\S]{0,220}\n {2}\}\n {2}if \(attente\) poserAttente\(deps, attente\);/.test(srcH) && /'vinted_invoice_settings'/.test(srcH) && /'vinted_entreprises'/.test(srcH)
      && /isCloudReady/.test((fs.readFileSync(path.join(racine, 'src/App.jsx'), 'utf8').match(/const DEPS_COMPTE_PRO = \{[^}]*\}/) || [''])[0]),
      'E6 la feuille attend le nuage (isCloudReady), lit les anciennes clés de `main`, retente l’écriture et renvoie l’attente');
  }

  // ── A : l'app monte la feuille ──
  const app = fs.readFileSync(path.join(racine, 'src/App.jsx'), 'utf8');
  dit(/import\('\.\/CompteProSiret\.jsx'\)/.test(app) && /<CompteProSiretHote\b/.test(app), 'A1 l’app charge et rend la feuille (à la demande)');
  dit(!/impots\.gouv\.fr\/[a-z]/i.test(fs.readFileSync(path.join(racine, 'src/CompteProSiret.jsx'), 'utf8')) && !/fetch\(/.test(fs.readFileSync(path.join(racine, 'src/CompteProSiret.jsx'), 'utf8')),
    'A2 la feuille n’appelle aucun site elle-même (ni impots.gouv, ni API) : la route du serveur seulement');

  // ── X (retour de main, 16 déc.) : un trait d'union ordinaire dans les textes de la feuille, 5 langues ──
  // U+2011 (insécable) et U+2010 sont mal dessinés par la police système (« Micro - entreprise ») : jamais dans ces clés.
  const malTirets = [];
  for (const lg of ['fr', 'en', 'es', 'it', 'de']) {
    const fic = path.join(racine, 'src/i18n/langues', lg, 'compteProSiret.js');
    if (!fs.existsSync(fic)) { malTirets.push(lg + ' : fichier absent'); continue; }
    for (const [k, v] of Object.entries(require(fic).default || require(fic))) if (/[\u2010\u2011]/.test(String(v))) malTirets.push(`${lg} ${k}`);
  }
  for (const f of ['src/nouveautes.js', 'src/nouveautesLangues.js']) {
    const t = fs.readFileSync(path.join(racine, f), 'utf8'); const i = t.indexOf('compte-pro-siret');
    if (i >= 0 && /[\u2010\u2011]/.test(t.slice(i, i + 1500))) malTirets.push(f);
  }
  dit(malTirets.length === 0, 'X1 aucun trait d’union U+2010/U+2011 dans les textes cps.* (5 langues) ni dans « Quoi de neuf »', malTirets);
  return ko;
}

const MUTATIONS = [
  ['src/compteProSiret.js', "verifierSiret(ch).etat === 'ok' ? { etat: 'ok'", "true ? { etat: 'ok'"],
  ['src/compteProSiret.js', "if (l.cas !== 'vide' || propre(fiche[l.champ])) continue;", "if (false) continue;"],
  ['src/compteProSiret.js', "if (!revue || revue.etat !== 'trouve') return null;", "if (!revue) return null;"],
  ['src/compteProSiret.js', "if (nomCorrespond(rep.nom, nomsVinted) === 'non') etat = 'nom-different';", ""],
  ['src/compteProSiret.js', "if (!regimeDeja && (r.regime === 'micro' || r.regime === 'societe')) out.regime = r.regime;", "if (!regimeDeja) out.regime = r.regime || 'micro';"],
  ['src/compteProSiret.js', "revue.suggestion && r.taux === true", "revue.suggestion"],
  ['src/compteProSiret.js', "if (trouves.size !== 1) return null;", "if (!trouves.size) return null;"],
  ['src/entrepriseRecherche.js', "const cle = (12 + 3 * (Number(s) % 97)) % 97;", "const cle = (12 + 3 * (Number(s) % 97)) % 96;"],
  ['src/compteProSiret.js', "if (!objet(fiche) || !objet(etat)) return false;", "if (!objet(fiche)) fiche = {}; if (!objet(etat)) etat = {};"],
  ['src/compteProSiret.js', "if (entrepriseConnue(fiche, anciennes)) return false;", "if (ficheEntamee(fiche)) return false;"],
  ['src/compteProSiret.js', "if (attenteValide(attente)) return false;", ""],
  ['src/compteProSiret.js', "for (const [a, n] of Object.entries(ANCIENS_CHAMPS)) if (propre(o[a]) !== '' && !out[n])", "for (const [a, n] of Object.entries(ANCIENS_CHAMPS)) if (o[a] != null && !out[n])"],
  ['src/CompteProSiret.jsx', "if (typeof deps.isCloudReady === 'function' && !deps.isCloudReady()) { setListe([]); return; }", ""],
  ['src/CompteProSiret.jsx', "if (attente) poserAttente(deps, attente);", ""],
  ['api/_lib/entreprise.js', "return u.protocol === 'https:' && u.host === HOTE_REGISTRE ? u.toString() : null;", "return u.toString().replace('recherche-entreprises.api.gouv.fr', 'exemple.com');"],
];

(async () => {
  if (process.argv.includes('--prouve')) {
    let tues = 0;
    for (const [f, a, b] of MUTATIONS) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cps-'));
      for (const d of ['src', 'api']) fs.cpSync(path.join(RACINE, d), path.join(tmp, d), { recursive: true });
      const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8');
      if (!s.includes(a)) { console.log(`?? mutation introuvable : ${a.slice(0, 60)}`); continue; }
      fs.writeFileSync(p, s.replace(a, b));
      const ko = await verifier(tmp, { muet: true });
      console.log(`${ko ? 'tuée ' : 'VIVANTE'}  ${f} : ${a.slice(0, 70)}`);
      if (ko) tues++;
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    console.log(`\n${tues}/${MUTATIONS.length} mutations tuées`);
    process.exit(tues === MUTATIONS.length ? 0 : 1);
  }
  const racine = process.env.AUDIT_RACINE || RACINE;
  const ko = await verifier(racine);
  console.log(ko ? `\n❌ audit-compte-pro-siret : ${ko} rouge(s)` : '\n✅ audit-compte-pro-siret : tout est vert');
  process.exit(ko ? 1 : 0);
})();
