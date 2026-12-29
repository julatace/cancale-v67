// ═══════════════════════════════════════════════════════════════════════════
// LE SERVEUR MCP DE VRM — CE QUE CLAUDE PEUT LIRE (28 déc., lot v18-mcp)
// ═══════════════════════════════════════════════════════════════════════════
// Le transport : MCP « Streamable HTTP » (POST JSON-RPC sur https://vrm.center/mcp, réponse `application/json`, sans état :
// aucun identifiant de session). GET et DELETE ⇒ 405. Servi par api/ship-reminders.js (`?moment=mcp`, vercel.json) : c'est
// là que vivent les lectures du bilan (`lireDonneesBilan`) — AUCUNE fonction `api/` de plus (12 au plus, §6).
// L'accès : un jeton OAuth vérifié AVANT tout (api/_lib/claude-acces.js) ; le vendeur vient du JETON, jamais d'un argument.
//
// LES RÈGLES NE SONT PAS ICI (§5, « une seule règle par notion ») :
//   · vendu (nombre, montant, part de chaque site) = `calculerBilan(...).vendu` (api/_lib/bilan-semaine.js), le miroir EXACT
//     de `ventesFaites` de l'app (api/_lib/ventes-regle.js, refabriqué par script) — au jour de la VENTE ;
//   · reçu (le CA déclaré, au jour du VERSEMENT) = `calculerBilan(...).recu` (`ventesDeclarables`) ;
//   · bénéfice brut = la publication de l'écran Ventes (`vrm_benefice_jours`) par `beneficeSemaine` (la règle de Ma semaine,
//     jamais « au moins » devant un bénéfice : sa couverture « sur N ventes » à côté) ;
//   · colis à envoyer = la règle du widget et de Colis (`colisAExpedier`) ; à retirer = `colisDuResume` (la publication) ;
//   · en ligne = `enLigneWidget` (la photo de l'app, jamais un nombre de plus de 2 jours) ; non lus = la même photo ;
//   · messages aux favoris = `attribuerVentesFavoris` (src/favorisVentes.js, la règle de l'app et de l'extension) ;
//   · écart en % = `ecartPct` (src/statsVentes.js, la règle de Statistiques).
// TROIS ÉTATS PARTOUT : « complet » (le nombre) · « au moins » (une partie n'est pas lue : le manque NOMMÉ) · « pas su »
// (`null`, jamais 0). Une période pas lue dans une série est un TROU (`null`), jamais un zéro.
// L'OFFRE : sans les calculs (gratuit, 9,99 €), les outils d'argent et de ventes disent « pas dans ton offre » (la règle du
// widget, `calculsOuverts`) ; 9,99 € Vinted (l'extension seule) ⇒ aucun outil ne lit rien ; abonnement coupé ⇒ rien.
// AUCUN OUTIL N'ÉCRIT. Les réponses sont petites (projections, 90 points au plus), sans secret ni identifiant interne.
// Tenu par scripts/audit-claude-mcp.cjs.
// ═══════════════════════════════════════════════════════════════════════════
import { calculerBilan, beneficeSemaine } from './bilan-semaine.js';
import { colisDuResume } from './bilan-mois.js';
import { enLigneWidget } from './enligne-widget.js';
import { minuitParis, dateParis, plusJours } from './semaine-paris.js';
import { attribuerVentesFavoris } from '../../src/favorisVentes.js';
import { ecartPct } from '../../src/statsVentes.js';
import { calculsOuverts, porteeApp, routeAppOuverte, OFFRE_CIBLE_CALCULS } from './plan-regle.js';

// LES DROITS D'UN APPEL, la règle du widget (api/widget.js) : `acces` = `accesVendeur` (false ⇒ rien) ; `regle` = `regleDuVendeur`
// (null = pas su ⇒ rien de bridé). 9,99 € Vinted (l'app fermée, `routeAppOuverte(…, 'widget')`) ⇒ rien ; sans les calculs
// (`calculsOuverts`) ⇒ ni argent ni ventes.
export function droitsDeRegle(acces, regle) {
  const plan = regle ? regle.plan : null;
  return { acces: acces === false ? false : acces === true ? true : null,
    extensionSeule: !!(regle && !routeAppOuverte(porteeApp(regle.plan, regle.plateforme), 'widget')),
    calculs: plan == null ? null : calculsOuverts(plan), offreCalculs: OFFRE_CIBLE_CALCULS };
}

export const VERSIONS_PROTOCOLE = ['2025-11-25', '2025-06-18', '2025-03-26'];
export const NOM_SERVEUR = { name: 'vrm', title: 'VRM', version: '1.0.0' };
const PLATEFORMES = ['Vinted', 'Leboncoin', 'eBay', 'Vestiaire', 'Ailleurs'];
const RE_YMD = /^\d{4}-\d{2}-\d{2}$/;
// (29 déc., revue api) Une date qui EXISTE : « 2026-02-31 » ne roule plus au 3 mars (fenêtre inversée, étiquette fausse).
const jourReel = (x) => RE_YMD.test(x) && Number.isFinite(Date.parse(x + 'T00:00:00Z')) && new Date(Date.parse(x + 'T00:00:00Z')).toISOString().slice(0, 10) === x;
const r2 = (x) => Math.round(Number(x) * 100) / 100;

// ── LES PÉRIODES, À PARIS ───────────────────────────────────────────────────
export const PERIODES = ['aujourdhui', 'hier', 'cette_semaine', 'semaine_derniere', 'ce_mois', 'mois_dernier', 'cette_annee', 'annee_derniere', '7_jours', '30_jours', '90_jours', '12_mois'];
const jourSemaine = (ymd) => { const [y, m, d] = ymd.split('-').map(Number); return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; };   // 0 = lundi
const finMois = (ymd) => { const [y, m] = ymd.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); };
const moisAvant = (ymd, k = 1) => { const [y, m] = ymd.split('-').map(Number); return new Date(Date.UTC(y, m - 1 - k, 1)).toISOString().slice(0, 10); };
// { du, au (inclus), libelle } — ou { erreur }.
export function calendrier(args, maintenant = Date.now()) {
  const a = args && typeof args === 'object' ? args : {};
  const auj = dateParis(maintenant);
  if (a.du != null || a.au != null) {
    const du = String(a.du || ''), au0 = String(a.au || auj);
    if (!jourReel(du) || !jourReel(au0)) return { erreur: 'Dates au format AAAA-MM-JJ (du, au).' };
    if (du > au0) return { erreur: '« du » doit précéder « au ».' };
    if (du > auj) return { erreur: 'Cette période est dans le futur.' };
    const au = au0 > auj ? auj : au0;
    if ((Date.parse(au) - Date.parse(du)) / 864e5 > 1100) return { erreur: 'Trois ans au plus par question.' };
    return { du, au, libelle: `du ${du} au ${au}` };
  }
  const p = String(a.periode || 'cette_semaine');
  const lundi = plusJours(auj, -jourSemaine(auj));
  const m1 = auj.slice(0, 8) + '01';
  switch (p) {
    case 'aujourdhui': return { du: auj, au: auj, libelle: "aujourd'hui" };
    case 'hier': { const h = plusJours(auj, -1); return { du: h, au: h, libelle: 'hier' }; }
    case 'cette_semaine': return { du: lundi, au: auj, libelle: 'cette semaine (depuis lundi)' };
    case 'semaine_derniere': return { du: plusJours(lundi, -7), au: plusJours(lundi, -1), libelle: 'la semaine dernière' };
    case 'ce_mois': return { du: m1, au: auj, libelle: 'ce mois-ci' };
    case 'mois_dernier': { const d = moisAvant(m1); return { du: d, au: finMois(d), libelle: 'le mois dernier' }; }
    case 'cette_annee': return { du: auj.slice(0, 4) + '-01-01', au: auj, libelle: 'cette année' };
    case 'annee_derniere': { const y = Number(auj.slice(0, 4)) - 1; return { du: `${y}-01-01`, au: `${y}-12-31`, libelle: "l'année dernière" }; }
    case '7_jours': return { du: plusJours(auj, -6), au: auj, libelle: 'les 7 derniers jours' };
    case '30_jours': return { du: plusJours(auj, -29), au: auj, libelle: 'les 30 derniers jours' };
    case '90_jours': return { du: plusJours(auj, -89), au: auj, libelle: 'les 90 derniers jours' };
    case '12_mois': return { du: plusJours(auj, -364), au: auj, libelle: 'les 12 derniers mois' };
    default: return { erreur: `Période inconnue : ${PERIODES.join(', ')}, ou du/au.` };
  }
}
// Les instants d'une période de calendrier : [debut, fin) bornée à maintenant ; la fraîcheur (`seuilCapture`) d'une période
// EN COURS se juge sur « lu aujourd'hui » (la règle du bilan du dimanche soir, `semaineCourante`).
export function instants({ du, au }, maintenant = Date.now()) {
  const debut = minuitParis(du), finCal = minuitParis(plusJours(au, 1));
  const enCours = finCal > maintenant;
  const fin = enCours ? maintenant : finCal;
  return { debut, fin, enCours, seuilCapture: enCours ? Math.min(fin, minuitParis(dateParis(maintenant))) : fin };
}

// ── LES CHIFFRES D'UNE PÉRIODE (les règles de l'app, rien d'autre) ──────────
const couverture = (x, manque = []) => ({ etat: !x || x.etat === 'pas-su' ? 'pas su' : x.etat === 'partiel' ? 'au moins' : 'complet', manque: (Array.isArray(manque) ? manque : []).slice(0, 8).map((m) => String(m).slice(0, 120)) });
// Un nombre « au moins 0 » ne se dit jamais : partiel et nul ⇒ pas su.
const valeur = (etat, v) => (etat === 'pas-su' || v == null || !Number.isFinite(Number(v)) ? null : etat === 'partiel' && !(Number(v) > 0) ? null : Number(v));
function chiffresPeriode(d, pub, cal, maintenant) {
  const t = instants(cal, maintenant);
  const b = calculerBilan({ ...d, debut: t.debut, fin: t.fin, seuilCapture: t.seuilCapture, maintenant });
  const v = b.vendu;
  const n = valeur(v.etat, v.n), eur = valeur(v.etat, v.eur);
  const etatV = v.etat === 'partiel' && n == null ? 'pas-su' : v.etat;
  return {
    t, vendu: { etat: etatV, n, eur, panier: n && eur != null && v.etat === 'su' ? r2(eur / n) : null, manque: v.manque || [], parPlateforme: v.parPlateforme || {}, vintedIllisible: !!v.vintedIllisible, comptesPasRelus: v.comptesPasRelus || [] },
    recu: { etat: b.recu.etat === 'partiel' && !(b.recu.eur > 0) ? 'pas-su' : b.recu.etat, eur: valeur(b.recu.etat, b.recu.eur), manque: b.recu.manque || [] },
    benefice: beneficeSemaine(pub, { lundi: cal.du, dimanche: cal.au }, b.vendu),
  };
}
const periodeDite = (cal, t) => ({ du: cal.du, au: cal.au, libelle: cal.libelle, enCours: t.enCours, fuseau: 'Europe/Paris' });
const beneficeDit = (be) => (be && (be.etat === 'su' || be.etat === 'partiel')
  ? { brut: be.eur, ventesComptees: be.nCout, ventesDeLaPeriode: be.n, couverture: be.etat === 'su' ? 'complet' : `sur ${be.nCout} vente(s) de ${be.n} : les autres n'ont pas de prix d'achat connu`, note: 'Vente − prix d’achat, seulement sur les ventes au prix d’achat connu (jamais deviné). Pas un plancher.' }
  : { brut: null, couverture: 'pas su', raison: be && be.raison === 'achats' ? 'aucun prix d’achat connu sur ces ventes' : 'l’écran Ventes de VRM n’a pas encore publié ces jours (ouvre Ventes une fois)' });

// ── LES OUTILS ──────────────────────────────────────────────────────────────
const SCHEMA_PERIODE = {
  periode: { type: 'string', enum: PERIODES, description: 'Période à l’heure de Paris. Par défaut : cette_semaine.' },
  du: { type: 'string', description: 'Début AAAA-MM-JJ (inclus), à la place de « periode ».' },
  au: { type: 'string', description: 'Fin AAAA-MM-JJ (incluse). Par défaut : aujourd’hui.' },
};
const LECTURE = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
export const OUTILS = [
  { name: 'ventes', title: 'Ventes d’une période', calcul: true,
    description: 'Nombre de ventes et montant vendu sur une période (date de la VENTE, toutes plateformes, comptes écartés exclus), la part de chaque site, le panier moyen, et la couverture (complet / au moins / pas su).',
    inputSchema: { type: 'object', properties: { ...SCHEMA_PERIODE, plateforme: { type: 'string', enum: PLATEFORMES, description: 'Un seul site (facultatif).' } }, additionalProperties: false } },
  { name: 'argent', title: 'Argent reçu et bénéfice', calcul: true,
    description: 'Argent reçu sur une période (CA déclaré, daté au jour du VERSEMENT) et bénéfice brut (vente − prix d’achat connu) avec sa couverture.',
    inputSchema: { type: 'object', properties: { ...SCHEMA_PERIODE }, additionalProperties: false } },
  { name: 'evolution', title: 'Comparer avec la période d’avant', calcul: true,
    description: 'Compare la semaine, le mois ou l’année en cours avec la précédente, à nombre de jours égal : ventes, montant vendu, panier moyen, bénéfice brut, et l’écart en %. Un écart n’est donné que si les deux côtés sont complets.',
    inputSchema: { type: 'object', properties: { grain: { type: 'string', enum: ['semaine', 'mois', 'annee'], description: 'Par défaut : semaine.' } }, additionalProperties: false } },
  { name: 'serie', title: 'Série pour un graphique', calcul: true,
    description: 'Ventes et montant vendu par jour, semaine ou mois (la dernière période est en cours). Une période pas lue vaut null : un trou dans le graphique, jamais zéro.',
    inputSchema: { type: 'object', properties: { grain: { type: 'string', enum: ['jour', 'semaine', 'mois'], description: 'Par défaut : jour.' }, nombre: { type: 'integer', minimum: 2, maximum: 90, description: 'Nombre de périodes (jour : 90 au plus, semaine : 52, mois : 36).' } }, additionalProperties: false } },
  { name: 'colis', title: 'Colis à envoyer et à retirer',
    description: 'Colis à envoyer (ventes à poster, tous sites) et colis à retirer au point relais (achats arrivés), avec leur couverture.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'annonces_en_ligne', title: 'Annonces en ligne',
    description: 'Nombre d’annonces en ligne compté par l’app sur des annonces toutes lues, avec sa date. Plus de 2 jours ⇒ null et la raison.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'messages', title: 'Conversations non lues',
    description: 'Nombre de conversations non lues compté par l’app, avec la date du compte.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'favoris', title: 'Messages aux favoris', calcul: true,
    description: 'Messages aux favoris réellement partis sur une période (relus par l’extension) : envoyés, relus, réponses, offres acceptées.',
    inputSchema: { type: 'object', properties: { ...SCHEMA_PERIODE }, additionalProperties: false } },
];
export const listeOutils = () => OUTILS.map(({ name, title, description, inputSchema }) => ({ name, title, description, inputSchema, annotations: { title, ...LECTURE } }));

const PORTEE_TOUT = 'Tous tes comptes et sites lus par VRM, sauf les comptes que tu as écartés et les comptes personnels (ton choix dans VRM).';
const sansOffre = (offre) => ({ disponible: false, raison: 'Ce chiffre n’est pas dans ton offre VRM.', offre: offre || null });

export async function appelerOutil(nom, args, L, droits, maintenant = Date.now()) {
  const outil = OUTILS.find((o) => o.name === nom);
  if (!outil) return { erreur: `Outil inconnu : ${String(nom).slice(0, 40)}` };
  const a = args && typeof args === 'object' && !Array.isArray(args) ? args : {};
  const permis = Object.keys(outil.inputSchema.properties);
  const inconnu = Object.keys(a).find((k) => !permis.includes(k));
  if (inconnu) return { erreur: `Argument inconnu : ${String(inconnu).slice(0, 40)}` };
  if (outil.calcul && droits.calculs === false) return { resultat: sansOffre(droits.offreCalculs) };
  const pasSu = (quoi) => ({ resultat: { valeur: null, couverture: 'pas su', raison: `${quoi} : la base n’a pas répondu, réessaie dans un instant.` } });

  if (nom === 'ventes' || nom === 'argent') {
    const cal = calendrier(a, maintenant);
    if (cal.erreur) return { erreur: cal.erreur };
    const d = await L.donnees();
    if (!d) return pasSu('Ventes');
    const pub = nom === 'argent' ? await L.pub() : null;
    const c = chiffresPeriode(d, pub, cal, maintenant);
    const periode = periodeDite(cal, c.t);
    if (nom === 'argent') {
      return { resultat: { portee: PORTEE_TOUT, periode,
        recu: { montant: c.recu.eur, couverture: couverture(c.recu, c.recu.manque), regle: 'Daté au jour du versement (le CA à déclarer), comme l’écran Argent.' },
        beneficeBrut: beneficeDit(c.benefice) } };
    }
    const pf = a.plateforme ? String(a.plateforme) : '';
    let n = c.vendu.n, eur = c.vendu.eur, cv = couverture(c.vendu, c.vendu.manque), panier = c.vendu.panier;
    if (pf) {
      const illisible = pf === 'Vinted' ? c.vendu.vintedIllisible : c.vendu.manque.some((m) => String(m).startsWith(`${pf} (illisible)`));
      // Un manque compte pour CE site s'il ne nomme pas un AUTRE site (ni un compte Vinted, quand le site n'est pas Vinted).
      const ailleurs = (m) => PLATEFORMES.some((q) => q !== pf && String(m).includes(q))
        || (pf !== 'Vinted' && c.vendu.comptesPasRelus.some((x) => String(m).startsWith(String(x.nom))));
      const partiel = c.vendu.etat === 'pas-su' || c.vendu.manque.some((m) => !ailleurs(m));
      const part = c.vendu.parPlateforme[pf] || { n: 0, eur: 0 };
      const etat = illisible ? 'pas-su' : partiel ? 'partiel' : 'su';
      n = valeur(etat, part.n); eur = valeur(etat, part.eur);
      const etatDit = etat === 'partiel' && n == null ? 'pas-su' : etat;
      cv = couverture({ etat: etatDit }, c.vendu.manque);
      panier = etatDit === 'su' && n ? r2(eur / n) : null;
    }
    return { resultat: { portee: pf ? `${pf} seulement. ${PORTEE_TOUT}` : PORTEE_TOUT, periode, ventes: n, montantVendu: eur, panierMoyen: panier,
      ...(pf ? {} : { parPlateforme: c.vendu.etat === 'pas-su' ? null : Object.fromEntries(Object.entries(c.vendu.parPlateforme).map(([k, v]) => [k, { ventes: v.n, montant: v.eur }])) }),
      couverture: cv, regle: 'Vendu = date de la vente, comme l’écran Ventes de VRM. « au moins » : une partie n’est pas encore lue (nommée dans « manque »).' } };
  }

  if (nom === 'evolution') {
    const grain = String(a.grain || 'semaine');
    if (!['semaine', 'mois', 'annee'].includes(grain)) return { erreur: 'grain : semaine, mois ou annee.' };
    const d = await L.donnees();
    if (!d) return pasSu('Ventes');
    const pub = await L.pub();
    const auj = dateParis(maintenant);
    const du = grain === 'semaine' ? plusJours(auj, -jourSemaine(auj)) : grain === 'mois' ? auj.slice(0, 8) + '01' : auj.slice(0, 4) + '-01-01';
    const pdu = grain === 'semaine' ? plusJours(du, -7) : grain === 'mois' ? moisAvant(du) : `${Number(du.slice(0, 4)) - 1}-01-01`;
    const pau = plusJours(du, -1);
    const jours = Math.round((Date.parse(auj) - Date.parse(du)) / 864e5);   // jours pleins avant aujourd'hui
    const pMeme = plusJours(pdu, jours) > pau ? pau : plusJours(pdu, jours);
    const A = chiffresPeriode(d, pub, { du, au: auj, libelle: `${grain} en cours` }, maintenant);
    const P = chiffresPeriode(d, pub, { du: pdu, au: pMeme, libelle: `${grain} précédent(e), même nombre de jours` }, maintenant);
    const T = chiffresPeriode(d, pub, { du: pdu, au: pau, libelle: `${grain} précédent(e) en entier` }, maintenant);
    const bloc = (c, cal) => ({ periode: { du: cal.du, au: cal.au }, ventes: c.vendu.n, montantVendu: c.vendu.eur, panierMoyen: c.vendu.panier,
      beneficeBrut: c.benefice && (c.benefice.etat === 'su' || c.benefice.etat === 'partiel') ? c.benefice.eur : null,
      couverture: couverture(c.vendu, c.vendu.manque).etat });
    const sur = (x, y, k) => (x.vendu.etat === 'su' && y.vendu.etat === 'su' ? ecartPct(x.vendu[k], y.vendu[k]) : null);
    const beneficeComplet = (c) => c.benefice && c.benefice.etat === 'su';
    return { resultat: { portee: PORTEE_TOUT, regle: 'La période en cours (jusqu’à maintenant) contre la précédente sur le même nombre de jours, à l’heure de Paris. Un écart n’est donné que si les deux côtés sont complets.',
      enCours: bloc(A, { du, au: auj }), precedenteMemeDuree: bloc(P, { du: pdu, au: pMeme }), precedenteEntiere: bloc(T, { du: pdu, au: pau }),
      ecartPct: { ventes: sur(A, P, 'n'), montantVendu: sur(A, P, 'eur'), panierMoyen: sur(A, P, 'panier'),
        beneficeBrut: beneficeComplet(A) && beneficeComplet(P) ? ecartPct(A.benefice.eur, P.benefice.eur) : null } } };
  }

  if (nom === 'serie') {
    const grain = String(a.grain || 'jour');
    const max = { jour: 90, semaine: 52, mois: 36 }[grain];
    if (!max) return { erreur: 'grain : jour, semaine ou mois.' };
    const nb = a.nombre == null ? { jour: 30, semaine: 12, mois: 12 }[grain] : Number(a.nombre);
    if (!Number.isInteger(nb) || nb < 2 || nb > max) return { erreur: `nombre : de 2 à ${max} pour ${grain}.` };
    const d = await L.donnees();
    if (!d) return pasSu('Ventes');
    const auj = dateParis(maintenant);
    const periodes = [];
    let du = grain === 'jour' ? auj : grain === 'semaine' ? plusJours(auj, -jourSemaine(auj)) : auj.slice(0, 8) + '01';
    for (let i = 0; i < nb; i++) {
      const au = grain === 'jour' ? du : grain === 'semaine' ? plusJours(du, 6) : finMois(du);
      periodes.unshift({ du, au: au > auj ? auj : au });
      du = grain === 'jour' ? plusJours(du, -1) : grain === 'semaine' ? plusJours(du, -7) : moisAvant(du);
    }
    const points = periodes.map((p) => {
      const c = chiffresPeriode(d, null, { ...p, libelle: '' }, maintenant);
      return { du: p.du, au: p.au, ventes: c.vendu.n, montantVendu: c.vendu.eur, couverture: couverture(c.vendu).etat, ...(c.t.enCours ? { enCours: true } : {}) };
    });
    return { resultat: { portee: PORTEE_TOUT, grain, fuseau: 'Europe/Paris', points,
      regle: 'Vendu = date de la vente. null = période pas lue (un trou, pas zéro) ; « au moins » = une partie pas encore lue.' } };
  }

  if (nom === 'colis') {
    const [env, main] = await Promise.all([L.colis(), L.main()]);
    const relecture = main ? await L.relecture(main) : null;
    const ret = colisDuResume(main || null, maintenant, relecture);
    return { resultat: { portee: PORTEE_TOUT,
      aEnvoyer: env && Number.isInteger(env.n) ? { colis: env.auMoins && !(env.n > 0) ? null : env.n, couverture: env.auMoins ? (env.n > 0 ? 'au moins' : 'pas su') : 'complet', manque: env.manque || [] } : { colis: null, couverture: 'pas su' },
      aRetirer: ret.etat === 'pas-su' ? { colis: null, couverture: 'pas su', raison: 'ouvre Colis dans VRM une fois' }
        : { colis: ret.etat === 'partiel' && !(ret.n > 0) ? null : ret.n, couverture: ret.etat === 'partiel' ? (ret.n > 0 ? 'au moins' : 'pas su') : 'complet', aVerifier: ret.aVerifier || 0, compteLe: ret.at ? new Date(ret.at).toISOString() : null } } };
  }

  if (nom === 'annonces_en_ligne') {
    const w = await L.widget();
    if (w === undefined) return pasSu('Annonces');
    const e = enLigneWidget(w || null, maintenant);
    return { resultat: { portee: PORTEE_TOUT, enLigne: e.online, compteLe: e.onlineAt, ageJours: e.onlineAge, ...(e.online == null ? { couverture: 'pas su', raison: e.onlineRaison || 'pas encore compté' } : { couverture: 'complet' }),
      regle: 'Compté par l’app VRM sur des annonces toutes lues ; plus de 2 jours ⇒ pas su.' } };
  }

  if (nom === 'messages') {
    const w = await L.widget();
    if (w === undefined) return pasSu('Messages');
    const n = w && typeof w.unread === 'number' && Number.isFinite(w.unread) ? w.unread : null;
    const at = w && w.updatedAt ? String(w.updatedAt).slice(0, 30) : null;
    return { resultat: { portee: PORTEE_TOUT, nonLues: n, compteLe: at, couverture: n == null ? 'pas su' : 'complet',
      regle: 'Compté par l’app VRM à sa dernière ouverture (date à côté). La liste des conversations reste dans VRM → Messages.' } };
  }

  if (nom === 'favoris') {
    const cal = calendrier(a, maintenant);
    if (cal.erreur) return { erreur: cal.erreur };
    const rows = await L.favoris();
    if (!Array.isArray(rows)) return pasSu('Favoris');
    const t = instants(cal, maintenant);
    const vus = new Set(), envois = [];
    for (const r of rows) {
      const m = /^favoris_reponses_(\d{1,20})_[A-Za-z0-9-]{1,64}$/.exec(String((r && r.id) || ''));
      if (!m || !Array.isArray(r.e)) continue;
      for (const e of r.e) { const k = m[1] + ':' + (e && e.t) + ':' + (e && e.i); if (!e || vus.has(k)) continue; vus.add(k); envois.push({ ...e, compte: m[1] }); }
    }
    const f = attribuerVentesFavoris({ envois, ventes: null, de: t.debut, a: t.fin });
    const tot = (f && f.total) || {};
    return { resultat: { portee: PORTEE_TOUT, periode: periodeDite(cal, t),
      envoyes: Number(tot.contactes) || 0, relus: Number(tot.relues) || 0, reponses: Number(tot.reponses) || 0, offresAcceptees: Number(tot.offresAcceptees) || 0, envoisAuto: Number(tot.auto) || 0,
      tauxReponsePct: f ? f.tauxReponse : null,
      ventesObtenues: null, ventesObtenuesRaison: 'Les ventes obtenues par ces messages se lisent dans VRM → Statistiques (le relevé des ventes reste sur ton appareil).',
      regle: 'Seuls les messages réellement partis (relus par l’extension) comptent.' } };
  }
  return { erreur: 'Outil inconnu.' };
}

// ── LE TRANSPORT (JSON-RPC 2.0) ─────────────────────────────────────────────
const rpcErreur = (id, code, message) => ({ jsonrpc: '2.0', id: id == null ? null : id, error: { code, message } });
const ORIGINES = /^https:\/\/([a-z0-9-]+\.)*claude\.(ai|com)$|^https:\/\/vrm\.center$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
export const INSTRUCTIONS = 'VRM est l’outil de gestion d’un revendeur (Vinted, Leboncoin, eBay, Vestiaire). Ces outils LISENT ses chiffres avec les règles de l’app : '
  + 'dis toujours la période et la couverture. « au moins » = une partie n’est pas lue ; null = pas su (ne jamais dire 0) ; un bénéfice n’est jamais « au moins ». '
  + 'Aucun outil n’écrit : pour agir, le vendeur ouvre vrm.center.';

// deps : { methode, entetes, corps, lecteurs, droits, maintenant } ⇒ { status, entetes, corps (objet ou null) }
export async function traiterMcp(deps) {
  const json = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
  if (deps.methode !== 'POST') return { status: 405, entetes: { Allow: 'POST' }, corps: { erreur: 'POST seulement' } };
  const origine = deps.entetes && deps.entetes.origin ? String(deps.entetes.origin) : '';
  if (origine && !ORIGINES.test(origine)) return { status: 403, entetes: json, corps: rpcErreur(null, -32600, 'Origine refusée') };
  let m = deps.corps;
  if (typeof m === 'string') { try { m = JSON.parse(m); } catch (_) { return { status: 400, entetes: json, corps: rpcErreur(null, -32700, 'JSON illisible') }; } }
  if (!m || typeof m !== 'object' || Array.isArray(m) || m.jsonrpc !== '2.0' || typeof m.method !== 'string') return { status: 400, entetes: json, corps: rpcErreur(null, -32600, 'Requête JSON-RPC invalide') };
  // Une notification (sans id) ou une réponse du client : rien à rendre.
  if (m.id === undefined) return { status: 202, entetes: {}, corps: null };
  const id = m.id;
  const ok = (result) => ({ status: 200, entetes: json, corps: { jsonrpc: '2.0', id, result } });
  if (m.method === 'initialize') {
    const v = m.params && m.params.protocolVersion;
    return ok({ protocolVersion: VERSIONS_PROTOCOLE.includes(v) ? v : VERSIONS_PROTOCOLE[0], capabilities: { tools: { listChanged: false } }, serverInfo: NOM_SERVEUR, instructions: INSTRUCTIONS });
  }
  if (m.method === 'ping') return ok({});
  if (m.method === 'tools/list') return ok({ tools: listeOutils() });
  if (m.method === 'tools/call') {
    const p = m.params && typeof m.params === 'object' ? m.params : {};
    const D = deps.droits || {};
    const texte = (o, erreur = false) => ok({ content: [{ type: 'text', text: JSON.stringify(o) }], ...(erreur ? { isError: true } : { structuredContent: o }) });
    if (D.acces === false) return texte({ erreur: 'Ton abonnement VRM n’est plus actif : aucun chiffre n’est lu.' }, true);
    if (D.extensionSeule) return texte({ erreur: 'À 9,99 €, ton VRM est dans l’extension : passe à l’offre à 19,99 € pour lire tes chiffres depuis Claude.' }, true);
    let r;
    try { r = await appelerOutil(String(p.name || ''), p.arguments, deps.lecteurs, D, deps.maintenant || Date.now()); }
    catch (_) { return texte({ erreur: 'Lecture impossible pour l’instant. Réessaie dans un instant.' }, true); }
    return r.erreur ? texte({ erreur: r.erreur }, true) : texte(r.resultat);
  }
  return { status: 200, entetes: json, corps: rpcErreur(id, -32601, 'Méthode inconnue') };
}
