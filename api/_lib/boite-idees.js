// ═══════════════════════════════════════════════════════════════════════════
// LA BOÎTE À IDÉES (24 déc., proposition 100 validée par Julien) — route `api/compte.js?mode=idees`
// ═══════════════════════════════════════════════════════════════════════════
// Les clients proposent une idée et votent (un vote par compte et par idée, retirable) ; Julien (le propriétaire de
// l'installation) voit ce qui est demandé et pose un statut (prévue, faite, pas prévue) ou retire une idée.
// OÙ ÇA VIT : UNE ligne `boite_idees` chez le PROPRIÉTAIRE, écrite par le serveur seul (clé de service, comparer-et-
// échanger sur `rev`) : un client ne peut ni la forger ni voter deux fois. L'auteur et les votants (identifiants de
// compte) ne sortent JAMAIS du serveur : un client voit le texte, le nombre de votes, « j'ai voté », « c'est la mienne ».
// Texte MASQUÉ comme une demande d'aide (src/supportRegle.js `normaliserIdee`) ; 3 idées par jour et par compte.
// ═══════════════════════════════════════════════════════════════════════════
import crypto from 'node:crypto';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { modifierLigneCas } from './cas.js';
import { proprietaireInstallation } from './signalement.js';
import { lireJson } from './demande-aide.js';
import { prendreDebit } from './debit-vendeur.js';   // (24 déc., revue sécurité) le frein par compte du mode idées
import { ID_IDEES, IDEES_PAR_JOUR, IDEES_MAX, STATUTS_IDEE, normaliserIdee, ideePublique, trierIdees } from '../../src/supportRegle.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ID_IDEE = /^i_[0-9a-z]{6,20}$/;
const cfg = (env) => ({ url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: env.SUPABASE_SERVICE_KEY || '' });
// (24 déc., revue sécurité) Le frein par compte (lecture et action : la ligne est lue en entier à chaque appel) ; et proposer
// demande un compte de 24 h au moins OU un abonnement vivant — 100 comptes jetables ne remplissent pas la boîte (IDEES_MAX).
// « Pas su » (âge illisible, abonnement pas lu) ne vaut pas « oui ».
export const FREIN_IDEES = Object.freeze({ idees: { parMinute: 30, parHeure: 300 } });
export const AGE_MIN_PROPOSER_MS = 24 * 3600e3;
async function peutProposer(c, utilisateur, maintenant, fetcher) {
  const cree = Date.parse(String((utilisateur && utilisateur.created_at) || ''));
  if (Number.isFinite(cree) && maintenant - cree >= AGE_MIN_PROPOSER_MS) return true;
  const rows = await lireJson(fetcher, `${c.url}/rest/v1/abonnements?owner=eq.${c.moi}&select=statut&limit=1`, sbCle(c.service));
  return !!(rows && rows[0] && ['active', 'trialing'].includes(String(rows[0].statut || '')));
}
const liste = (d) => (d && Array.isArray(d.idees) ? d.idees.filter((i) => i && ID_IDEE.test(String(i.id || ''))) : []);

async function contexte({ utilisateur, env, fetcher, maintenant }) {
  const { url, service } = cfg(env);
  if (!service) return { erreur: { code: 503, corps: { ok: false, raison: 'non-configure' } } };
  const moi = String((utilisateur && utilisateur.id) || '').toLowerCase();
  if (!UUID.test(moi)) return { erreur: { code: 401, corps: { ok: false, raison: 'session' } } };
  const frein = prendreDebit('idees', moi, { regles: FREIN_IDEES, ...(Number.isFinite(maintenant) ? { maintenant } : {}) });
  if (!frein.ok) return { erreur: { code: 429, corps: { ok: false, raison: 'trop-vite', reessayerDans: frein.reessayerS } } };
  const proprio = await proprietaireInstallation({ env, fetcher });
  if (!proprio) return { erreur: { code: 503, corps: { ok: false, raison: 'destinataire-inconnu' } } };
  return { url, service, moi, proprio, estProprio: moi === proprio };
}
const reponse = (c, idees) => ({ code: 200, corps: { ok: true, proprietaire: c.estProprio, idees: trierIdees(idees.map((i) => ideePublique(i, c.moi))) } });

// GET : la liste, triée par votes.
export async function listerIdees({ utilisateur, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  const c = await contexte({ utilisateur, env, fetcher, maintenant });
  if (c.erreur) return c.erreur;
  const rows = await lireJson(fetcher, `${c.url}/rest/v1/app_data?owner=eq.${c.proprio}&id=eq.${ID_IDEES}&select=data&limit=1`, sbCle(c.service));
  if (!rows) return { code: 503, corps: { ok: false, raison: 'base' } };
  return reponse(c, liste(rows[0] && rows[0].data));
}

// POST { action: 'proposer' | 'voter' | 'statut' | 'retirer', ... }
export async function agirIdee({ utilisateur, corps, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  const c = await contexte({ utilisateur, env, fetcher, maintenant });
  if (c.erreur) return c.erreur;
  const action = String((corps && corps.action) || '');
  if (action === 'proposer' && !c.estProprio && !(await peutProposer(c, utilisateur, maintenant, fetcher))) return { code: 403, corps: { ok: false, raison: 'compte-recent' } };
  const at = new Date(maintenant).toISOString(), jour = at.slice(0, 10);
  let refus = null, finale = null;
  const modifier = (d) => {
    const idees = liste(d);
    const trouver = () => idees.find((i) => i.id === String(corps.id || ''));
    if (action === 'proposer') {
      const texte = normaliserIdee(corps.texte);
      if (!texte) { refus = { code: 400, raison: 'texte' }; return undefined; }
      if (idees.filter((i) => i.de === c.moi && String(i.at).slice(0, 10) === jour).length >= IDEES_PAR_JOUR) { refus = { code: 429, raison: 'jour' }; return undefined; }
      if (idees.length >= IDEES_MAX) { refus = { code: 429, raison: 'pleine' }; return undefined; }
      idees.push({ id: 'i_' + crypto.randomBytes(6).toString('hex'), texte, at, de: c.moi, votes: [c.moi], statut: '' });
    } else if (action === 'voter') {
      const i = trouver();
      if (!i) { refus = { code: 404, raison: 'idee' }; return undefined; }
      const v = new Set(Array.isArray(i.votes) ? i.votes : []);
      if (corps.vote === false) v.delete(c.moi); else v.add(c.moi);
      i.votes = [...v];
    } else if (action === 'statut') {
      if (!c.estProprio) { refus = { code: 403, raison: 'proprietaire' }; return undefined; }
      const i = trouver();
      if (!i) { refus = { code: 404, raison: 'idee' }; return undefined; }
      if (!STATUTS_IDEE.includes(corps.statut)) { refus = { code: 400, raison: 'statut' }; return undefined; }
      i.statut = corps.statut;
    } else if (action === 'retirer') {
      const i = trouver();
      if (!i) { refus = { code: 404, raison: 'idee' }; return undefined; }
      if (!c.estProprio && i.de !== c.moi) { refus = { code: 403, raison: 'auteur' }; return undefined; }
      idees.splice(idees.indexOf(i), 1);
    } else { refus = { code: 400, raison: 'action' }; return undefined; }
    finale = idees;
    return { idees };
  };
  const r = await modifierLigneCas({ url: c.url, entetes: sbCle(c.service), owner: c.proprio, id: ID_IDEES, fetcher, modifier });
  if (refus) return { code: refus.code, corps: { ok: false, raison: refus.raison } };
  if (r !== true) return { code: 503, corps: { ok: false, raison: 'base' } };
  return reponse(c, finale);
}
