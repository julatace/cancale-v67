// CE QUE LE SERVEUR RÉPOND DANS LE MODE EXEMPLE (1er janv. 2027). L'abonnement : la réponse de `/api/compte?mode=abonnement` pour une vendeuse inventée à l'offre
// complète, répondue sur place (src/modeExemple.js). Les droits et les sites ouverts viennent des règles du serveur, jamais recopiés.
import { droitsDuPlan, PLAN_ILLIMITE } from '../api/_lib/plan-regle.js';
import { plateformesOuvertes, plateformeOuverte } from '../api/_lib/plateformes-ouvertes.js';
export function abonnementExemple(now = Date.now()) {
  const pour = { proprietaire: false };
  return {
    ok: true, exemple: true, proprietaire: false, configure: true, actif: true, acces: true, lecture: true, lectureSeule: false,
    statut: 'active', plan: PLAN_ILLIMITE, annuleFinPeriode: false, peutGerer: false, finPeriode: new Date(now + 20 * 86400000).toISOString(),
    droits: droitsDuPlan(PLAN_ILLIMITE), quotas: null, comptesVinted: null, ouvertes: plateformesOuvertes(pour),
    plateformes: Object.fromEntries(['vinted', 'leboncoin', 'vestiaire', 'ebay'].map((s) => [s, plateformeOuverte(pour, s)])),
  };
}
// Les LECTURES eBay (formes de la route : scripts/bancs/coutures-ebay.cjs). Toute autre action rend null : rien n'est « fait ».
const EUR = (v) => ({ v, c: 'EUR' });
export function lectureEbayExemple(corps, now = Date.now()) {
  const c = corps && typeof corps === 'object' ? corps : {}, iso = (j) => new Date(now - j * 86400000).toISOString();
  const solde = { dispo: EUR(68), enCours: EUR(0), retenu: EUR(0), total: EUR(68) };
  const versements = [[7, 81], [13, 54], [20, 85], [35, 61]].map(([j, v], i) => ({ id: 'EX' + i, statut: 'SUCCEEDED', date: iso(j), montant: EUR(v), n: 1, vers: '' }));
  switch (c.action) {
    case 'status': return { ok: true, connected: true, comptes: [{ cle: 'e0e0e0e0e0e0e0e1', pseudo: 'vendeuse_a', principal: true, relie: true, ajouteLe: now - 90 * 86400000, type: 'particulier', site: 'FR', siteLu: true, jeton: null, lecture: { okA: now - 60000, essaiA: now - 60000, raison: null, echecs: 0, depuis: null }, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' } }] };
    case 'tableau': return { ok: true, capturedAt: now - 60000, argent: { solde, versements }, trafic: { debut: iso(30), fin: iso(1), annonces: [], invisibles: { invisibles: [], sansChiffres: [] } }, sante: { niveau: null, aCorriger: [], conformite: [] }, evaluations: null, litiges: { paiement: [], reclamations: [], cas: [] }, offres: { n: 0, auMoins: false }, messages: { n: 0, auMoins: false, lu: now } };
    case 'messages': return { ok: true, messages: [], page: 1, totalPages: 1 };
    case 'offresrecues': return { ok: true, offres: [], page: 1, totalPages: 1 };
    case 'argent': return { ok: true, solde, versements, complet: true, depuis: iso(90), commandes: {}, horsVente: {} };
    case 'parametres': return { ok: true, compte: { politiquesActivees: true, paiement: [{ id: '1', nom: 'eBay' }], retour: [{ id: '2', nom: '14 jours' }], expedition: [{ id: '3', nom: 'Mondial Relay' }] } };
    default: return null;
  }
}

// Les FAVORIS (forme de `/api/compte?mode=favoris`, api/_lib/favoris-carte.js) : une personne par notification du jeu, la même annonce,
// la même photo, le même prix. Les deux plus anciennes ont déjà reçu un message ; la file est au repos.
export function lectureFavorisExemple(lignes, uid, quoi, now = Date.now()) {
  const data = (id) => ((lignes || []).find((l) => l.id === id) || {}).data || {}, id = String(uid || '');
  const annonces = new Map((((data(`harvest_${id}_listings`).payload || {}).items) || []).map((x) => [String(x.id), x]));
  const tous = (((data(`harvest_${id}_notifications`).payload || {}).notifications) || []).map((n) => {
    const itemId = String((/\/items\/(\d+)\//.exec(n.link || '') || [])[1] || ''), a = annonces.get(itemId); if (!a) return null;
    const p = a.price && typeof a.price === 'object' ? a.price.amount : a.price, ph = a.photo || (a.photos || [])[0] || {};
    return { id: String(n.id), itemId, acheteurId: String(n.user_id), pseudo: String(n.body || '').split(' ')[0], titre: a.title, prix: Number(p), date: n.created_at, photo: ph.url || '', envoi: 'a_envoyer', cochable: true };
  }).filter(Boolean).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  const faits = tous.slice(-2); for (const x of faits) { x.envoi = 'envoye'; x.cochable = false; }
  if (quoi === 'vue') return { ok: true, uid: id, serveur: now, vue: { active: false, lot: '', prochain: 0, raison: '', jobs: faits.map((x, i) => ({ notificationId: x.id, etat: 'envoye', lot: 'EX', envoyeLe: now - (i + 3) * 3600000 })) } };
  return { ok: true, uid: id, serveur: now, apercu: { etat: 'pret', reglages: { offreMode: 'pct', pourcentage: 10, arrondi: false }, tous } };
}
