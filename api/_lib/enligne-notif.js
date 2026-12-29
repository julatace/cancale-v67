// ═══════════════════════════════════════════════════════════════════════════
// « N° 12 EN LIGNE SUR VINTED » — LA NOTIFICATION (15 déc. 2026, lot publier-prepare-robot, ext. 5.666.0)
// ═══════════════════════════════════════════════════════════════════════════
// Julien veut savoir sur son iPhone quand un article qu'il a préparé est VU en ligne (pas au simple envoi).
// L'extension, après une tâche de la file « publier » passée « faite », appelle `/api/push` (action `enligne`) avec la
// CLÉ de la tâche seulement (`vinted:12`). Ici, au nom du vendeur de la session, avec la clé de service :
//   · la file `vrm_aussi_file` DE CE VENDEUR est relue (projection, §4.4) : le corps ne prouve rien — la tâche doit être
//     « faite » (« faite » = l'identifiant rendu par le site après « Publier », relu : src/enAttente/fileAussi.js) ;
//   · le lien est REFAIT ici depuis le site et l'identifiant (jamais celui du corps ni de la ligne) ;
//   · ALLUMÉE par défaut ; seul `push_prefs.enligne === false` (Réglages → Notifications) l'éteint ;
//   · UNE PAR ARTICLE ET PAR SITE : le mémo `vrm_enligne_dit` (écrit par le serveur seul) retient `site:N°:id`, écrit
//     AVANT d'envoyer — illisible ou pas écrit ⇒ rien n'est envoyé (jamais deux fois la même).
// Aucune nouvelle fonction serverless (12 au plus) : une action de plus dans `api/push.js`.
// ═══════════════════════════════════════════════════════════════════════════
import { proprietaireCourant } from './owner.js';
import { sendPushToAll, pushCategorieActive, prefsDuVendeur } from './push.js';
import { getRowVendeur, ecrireVendeur } from './veille-chiffres.js';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const cleService = () => process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY || '';
export const MEMO_ENLIGNE_DIT = 'vrm_enligne_dit';
export const CAT_ENLIGNE = 'enligne';
export const RE_CLE_ENLIGNE = /^(vinted|leboncoin|vestiaire):[A-Z]{0,3}\d{1,7}$/;
const NOMS = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective' };
const JOUR = 864e5;

export const enLigneAllumee = (prefs) => !(prefs && typeof prefs === 'object' && prefs.enligne === false);
// Le lien de l'annonce, refait depuis le site et SON identifiant (mal formé ⇒ '' : la notification ouvre l'app).
export function lienAnnonceEnLigne(site, id) {
  const i = String(id == null ? '' : id).trim();
  if (site === 'vinted' && /^\d{4,15}$/.test(i)) return 'https://www.vinted.fr/items/' + i;
  if (site === 'leboncoin' && /^\d{6,15}$/.test(i)) return 'https://www.leboncoin.fr/ad/x/' + i;
  if (site === 'vestiaire' && /^[\w-]{1,40}$/.test(i)) return 'https://fr.vestiairecollective.com/' + i + '.shtml';
  return '';
}
// Le texte (le N° de la tâche relue, jamais un titre ni un prix venu du corps).
export function texteEnLigne(job) {
  const n = String((job && job.numero) || '').slice(0, 12);
  const site = NOMS[job && job.site] || '';
  if (!n || !site) return null;
  return { title: `N° ${n} en ligne sur ${site}`, body: 'Vue en ligne. Touche pour ouvrir l’annonce.' };
}

// `lireJobs()` : objet des tâches · null (ligne absente) · undefined (pas su). `getRow`/`ecrire` : le mémo.
export async function notifierEnLigne({ cle, lireJobs, prefs, getRow, ecrire, pousser, active = async () => true, maintenant = Date.now() }) {
  const k = String(cle == null ? '' : cle);
  if (!RE_CLE_ENLIGNE.test(k)) return { envoye: false, raison: 'tâche invalide' };
  if (!enLigneAllumee(await prefs())) return { envoye: false, raison: 'désactivé par le vendeur' };
  if (!(await active())) return { envoye: false, raison: 'désactivé par le vendeur' };
  const jobs = await lireJobs();
  if (jobs === undefined) return { envoye: false, raison: 'file illisible — rien envoyé' };
  const j = jobs && typeof jobs === 'object' ? jobs[k] : null;
  if (!j || j.etat !== 'fait' || j.raison === 'deja') return { envoye: false, raison: 'pas vue en ligne' };
  const lien = lienAnnonceEnLigne(j.site, j.id);
  if (!lien || k !== `${j.site}:${String(j.numero)}`) return { envoye: false, raison: 'pas vue en ligne' };
  const memo = await getRow(MEMO_ENLIGNE_DIT);
  if (memo === undefined) return { envoye: false, raison: 'mémo illisible — rien envoyé' };
  const m = memo && typeof memo === 'object' ? memo : {};
  const cles = {};
  for (const [c, v] of Object.entries(m.cles && typeof m.cles === 'object' ? m.cles : {})) { const at = Number(v); if (Number.isFinite(at) && maintenant - at < 90 * JOUR) cles[c] = at; }
  const id = `${k}:${String(j.id)}`;
  if (cles[id]) return { envoye: false, raison: 'déjà dite' };
  const t = texteEnLigne(j);
  if (!t) return { envoye: false, raison: 'texte vide' };
  cles[id] = maintenant;
  const garde = Object.fromEntries(Object.entries(cles).sort((a, b) => b[1] - a[1]).slice(0, 400));
  if (!(await ecrire(MEMO_ENLIGNE_DIT, { cles: garde, at: new Date(maintenant).toISOString() }))) return { envoye: false, raison: 'mémo non écrit — rien envoyé' };
  // (29 déc., revue api) rédigée dans la langue du vendeur (sorte `enLigne`) ; le texte français reste le repli.
  const envoi = await pousser({ cat: CAT_ENLIGNE, ...t, redaction: { sorte: 'enLigne', numero: String(j.numero || '').slice(0, 12), site: NOMS[j.site] || '' }, tag: 'vrm-enligne-' + id.replace(/[^\w-]/g, '-'), cle: 'enligne:' + id, url: lien });
  return { envoye: true, envoi: envoi && (envoi.coupe || envoi.erreur || envoi.sent) };
}

async function jobsDuVendeur() {
  const owner = proprietaireCourant();
  if (!owner || !cleService()) return undefined;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vrm_aussi_file&owner=eq.${encodeURIComponent(owner)}&select=jobs:data->jobs`, { headers: sbCle(cleService()) });
    if (!r || !r.ok) return undefined;
    const l = await r.json();
    if (!Array.isArray(l)) return undefined;
    return (l[0] && l[0].jobs) || null;
  } catch (_) { return undefined; }
}
// La version « route » (`/api/push`, action `enligne`) : au nom du vendeur de la session.
export async function notifierEnLigneDuVendeur(body, { maintenant = Date.now() } = {}) {
  if (!proprietaireCourant()) return { status: 401, envoye: false, raison: 'vendeur inconnu' };
  const r = await notifierEnLigne({ cle: body && body.cle, lireJobs: jobsDuVendeur, prefs: prefsDuVendeur, getRow: getRowVendeur, ecrire: ecrireVendeur, pousser: sendPushToAll,
    active: () => pushCategorieActive(CAT_ENLIGNE), maintenant });
  return { status: r.raison === 'tâche invalide' ? 400 : /illisible|non écrit/.test(String(r.raison || '')) ? 503 : 200, ...r };
}
