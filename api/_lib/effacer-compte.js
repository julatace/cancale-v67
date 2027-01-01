// api/_lib/effacer-compte.js
// ════════════════════════════════════════════════════════════════════════════
// L'EFFACEMENT D'UN COMPTE — UNE fonction (9 novembre), celle de « Supprimer mon
// compte » (api/compte.js, `?mode=supprimer`) ET du départ des clients partis
// (api/_lib/clients-partis.js, 12 mois après la fin de l'abonnement).
// Elle ne vérifie RIEN de l'identité : l'appelant a déjà prouvé qui est `owner`
// (jeton + confirmation forte, ou statut Stripe relu), refusé le propriétaire
// de l'installation, et fait l'inventaire (une lecture ratée ⇒ jamais ici).
//
// ⚠️ L'ORDRE, CHOISI POUR QU'UN ÉCHEC SE RATTRAPE : chaque étape n'a lieu que si
//    la précédente a réussi ; le compte de connexion part EN DERNIER (tant qu'il
//    existe, la suppression se relance — elle est idempotente : rejouée, chaque
//    étape efface 0 ligne, un compte déjà parti (404) compte comme parti).
// ⚠️ CE QUI EST GARDÉ : ses FACTURES PRO émises (`email_invoice_*`) — pièces
//    comptables que la loi garde 10 ans (art. L123-22 C. com.) — restent sous son
//    identifiant, figées, sans accès (plus de compte), et une ligne neutre
//    `vrm_factures_gardees_{uid}` dit jusqu'à quand ; `purgerFacturesGardees`
//    (cron du matin) les efface à l'échéance.
// ⚠️ CHAQUE suppression porte `owner=eq.<lui>` (ou, sous le neutre, `data->>owner`
//    / `data->>de` = lui) : `scripts/audit-supprimer-compte.cjs` sert deux
//    vendeurs et exige que l'autre reste intact.
import { sbCle } from './cle.js';
import { PROPRIETAIRE_NEUTRE } from './proprietaire-email.js';
import { PREFIXE_LIGNE_QR } from './qr-connexion.js';   // (30 déc., revue onboarding) ses connexions par QR
import { effacerEquipe, rpcEquipe } from './equipe.js';
import { effacerCommunaute } from './communaute.js';
import { effacerFavorisDe } from './favoris-confidentialite.js';
import { lignesPriveesProfil } from './profil-avatar.js';
import { requetes } from './suppression-compte.js';
import { beneficiaireDe } from './affiliation-iban.js';
import { idFile, idFreq } from './mails-file.js';
import { effacerUsage } from './usage-pilotage.js';
import { adressesDuVendeur, effacerQuarantainesDe } from './purge-quarantaine.js';   // (29 déc., RGPD) ses e-mails sans vendeur
import { fetchAvecDelai } from './fetch-delai.js';   // (11 nov.) chaque appel sortant a un délai

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const FACTURES_ANS = 10;
export const PREFIXE_FACTURES_GARDEES = 'vrm_factures_gardees_';
export const idFacturesGardees = (owner) => PREFIXE_FACTURES_GARDEES + String(owner).toLowerCase().replace(/-/g, '');
const nb = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;

// Supprime au nom du SERVEUR. Le nombre effacé (`Content-Range: */N`), 0 si la
// table n'existe pas ici (404), `null` si la base a refusé ou n'a pas répondu.
export async function effacer(url, service, chemin) {
  try {
    const r = await fetchAvecDelai(`${url}/rest/v1/${chemin}`, { method: 'DELETE', headers: { ...sbCle(service), Prefer: 'count=exact,return=minimal' } });
    if (r.status === 404) return 0;
    if (!r.ok) return null;
    const m = /\/(\d+)\s*$/.exec((r.headers && r.headers.get && r.headers.get('content-range')) || '');
    return m ? Number(m[1]) : 0;
  } catch (_) { return null; }
}

// Le cache de photos détourées (compartiment privé `detourage`, dossier `{owner}/`).
export async function viderCacheDetourage(url, service, owner) {
  let n = 0;
  try {
    for (let tour = 0; tour < 50; tour++) {
      const l = await fetchAvecDelai(`${url}/storage/v1/object/list/detourage`, { method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json' }, body: JSON.stringify({ prefix: owner, limit: 100, offset: 0 }) });
      if (l.status === 404 || l.status === 400) return n;
      if (!l.ok) return null;
      const items = await l.json();
      if (!Array.isArray(items)) return null;
      const noms = items.map((x) => x && x.name).filter((x) => typeof x === 'string' && x && !x.includes('/') && x !== '.emptyFolderPlaceholder');
      if (!noms.length) return n;
      const d = await fetchAvecDelai(`${url}/storage/v1/object/detourage`, { method: 'DELETE', headers: { ...sbCle(service), 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: noms.map((x) => `${owner}/${x}`) }) });
      if (!d.ok) return null;
      n += noms.length;
    }
    return null;                                      // trop long : on ne dit pas « fini »
  } catch (_) { return null; }
}

// (24 déc., studio-storage) Les photos du studio rangées dans Storage (seau privé `studio`, `{owner}/{N°}/{fichier}`,
// migration 078). Seau absent (migration pas appliquée) ⇒ 0, rien à effacer. Rend le nombre effacé · null (pas fini).
export async function viderStudioStockage(url, service, owner) {
  const lister = async (prefix) => {
    const l = await fetchAvecDelai(`${url}/storage/v1/object/list/studio`, { method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json' }, body: JSON.stringify({ prefix, limit: 100, offset: 0 }) });
    if (l.status === 404 || l.status === 400) return 'absent';
    if (!l.ok) return null;
    const j = await l.json();
    return Array.isArray(j) ? j : null;
  };
  let n = 0;
  try {
    for (let tour = 0; tour < 200; tour++) {
      const dossiers = await lister(`${owner}/`);
      if (dossiers === 'absent') return n;
      if (!dossiers) return null;
      const noms = dossiers.map((x) => x && x.name).filter((x) => typeof x === 'string' && /^[A-Za-z0-9]{1,12}$/.test(x));
      const fichiersRacine = dossiers.filter((x) => x && x.id && typeof x.name === 'string' && /\.(jpg|png|webp)$/.test(x.name)).map((x) => `${owner}/${x.name}`);
      if (!noms.length && !fichiersRacine.length) return n;
      const aEffacer = [...fichiersRacine];
      for (const d of noms) {
        const f = await lister(`${owner}/${d}/`);
        if (f === 'absent') return n;
        if (!f) return null;
        for (const x of f) if (x && typeof x.name === 'string' && /\.(jpg|png|webp)$/.test(x.name)) aEffacer.push(`${owner}/${d}/${x.name}`);
      }
      if (!aEffacer.length) return n;
      const del = await fetchAvecDelai(`${url}/storage/v1/object/studio`, { method: 'DELETE', headers: { ...sbCle(service), 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: aEffacer }) });
      if (!del.ok) return null;
      n += aEffacer.length;
    }
    return null;
  } catch (_) { return null; }
}

async function poserFacturesGardees(url, service, owner, n, maintenant) {
  const at = new Date(maintenant).toISOString();
  const jusque = new Date(maintenant + FACTURES_ANS * 365.25 * 864e5).toISOString();
  try {
    const r = await fetchAvecDelai(`${url}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST',
      headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{ owner: PROPRIETAIRE_NEUTRE, id: idFacturesGardees(owner), data: { owner: String(owner).toLowerCase(), n, depuis: at, jusque }, updated_at: at }]),
    });
    return r.ok;
  } catch (_) { return false; }
}

// (12 déc., lot abonnement) L'AGENT eBAY ET LE COFFRE (migration 014, en place en production) : ses tâches, commandes,
// journal (le texte des messages envoyés en son nom), compteurs, mémos, routes, le COFFRE (ses accès chiffrés), ses
// titulaires et l'index de ses annonces eBay, ses preuves. La base porte UNE fonction pour ça (`vrm_agent_effacer_vendeur`,
// clé de service seule, verrou et pierre tombale) — elle existait, personne ne l'appelait : « Supprimer mon compte »
// laissait tout. Fonction absente de la base (404 / PGRST202) ⇒ 0 ; refus ou panne ⇒ `null` (l'étape n'est pas faite,
// le compte de connexion reste, la suppression se relance). Rend le nombre de lignes effacées.
export async function effacerAgent(owner, service) {
  if (!UUID.test(String(owner || '')) || owner === PROPRIETAIRE_NEUTRE || !service) return null;
  const r = await rpcEquipe('vrm_agent_effacer_vendeur', { p_owner: owner }, sbCle(service));
  if (r.etat === 'absent') return 0;
  if (r.etat !== 'ok' || !r.data || typeof r.data !== 'object' || Array.isArray(r.data)) return null;
  let n = 0;
  for (const v of Object.values(r.data)) { const k = Number(v); if (!Number.isFinite(k) || k < 0) return null; n += k; }
  return n;
}

// (27 déc., pf-serveur) L'IBAN de SES gains de parrainage : la table (072) n'accepte pas de suppression, la ligne est VIDÉE
// (comme « Retirer mon IBAN »). Les versements déjà faits restent (comptabilité), sans IBAN.
export async function effacerIban(url, service, owner) {
  const b = beneficiaireDe('parrain', owner);
  if (!b) return null;
  try {
    const r = await fetchAvecDelai(`${url}/rest/v1/affiliation_iban?beneficiaire=eq.${encodeURIComponent(b)}`, { method: 'PATCH',
      headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ chiffre: null, pays: null, fin4: null, maj: new Date().toISOString() }) });
    return r.ok || r.status === 404 ? 0 : null;
  } catch (_) { return null; }
}
// (29 déc., revue sécurité v18 — RGPD) LE REGISTRE DES ESSAIS (`essais_gratuits`, 022) garde l'identité qui a déjà eu un
// essai (anti-abus, intérêt légitime : un compte supprimé puis recréé n'en a pas un second) — mais plus QUI ni QUEL abonnement :
// `owner` devient le propriétaire NEUTRE (jamais null : « pris par un autre compte » reste vrai pour tous les lecteurs) et
// `abonnement_stripe` est vidé. L'essai de l'offre du dessus (`dessus:<son id>`) n'identifie que lui : effacé.
// Table absente (404) ⇒ 0 ; refus ou panne ⇒ null (l'étape n'est pas faite, la suppression se relance).
export async function anonymiserEssais(url, service, owner) {
  if (!UUID.test(String(owner || '')) || owner === PROPRIETAIRE_NEUTRE || !service) return null;
  const o = encodeURIComponent(owner);
  try {
    const r = await fetchAvecDelai(`${url}/rest/v1/essais_gratuits?owner=eq.${o}&cle=not.like.dessus:*`, { method: 'PATCH',
      headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ owner: PROPRIETAIRE_NEUTRE, abonnement_stripe: null }) });
    if (!(r.ok || r.status === 404)) return null;
    if (r.status === 404) return 0;
    const d = await effacer(url, service, `essais_gratuits?cle=eq.${encodeURIComponent('dessus:' + owner)}&owner=eq.${o}`);
    return d === null ? null : 0;
  } catch (_) { return null; }
}
// Ce qui porte son identifiant hors de ses lignes : la file de ses e-mails, ses N° copiés, l'historique de l'IA.
async function effacerRestes(url, service, owner) {
  const o = encodeURIComponent(owner);
  for (const c of [`app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=in.(${idFile(owner)},${idFreq(owner)})`, `numeros_gardes?owner=eq.${o}`, `ia_generations?owner=eq.${o}`]) {
    if ((await effacer(url, service, c)) === null) return null;
  }
  return 0;
}

// `inv` : l'inventaire lu juste avant (api/_lib/suppression-compte.js).
// Rend { ok, etapes, fait, pasFait } — `fait`/`pasFait` en phrases.
export async function effacerCompte({ url, service, owner, proprio, inv, maintenant = Date.now() }) {
  if (!UUID.test(String(owner || '')) || owner === PROPRIETAIRE_NEUTRE || !service) return { ok: false, etapes: {}, fait: [], pasFait: ['tout'] };
  const q = requetes(owner, proprio);
  const etapes = {};
  const fait = [], pasFait = [];
  const enchaine = [
    ['profilPrive', () => effacer(url, service, `app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=in.(${lignesPriveesProfil(owner).join(',')})`), 'ta photo de profil'],
    // (29 déc., RGPD art. 17) Les e-mails mis de côté adressés à SES adresses — lues AVANT que le registre et les preuves partent.
    ['quarantaines', async () => { const ad = await adressesDuVendeur({ url, entetes: sbCle(service), owner }); return ad === null ? null : effacerQuarantainesDe({ url, entetes: sbCle(service), adresses: ad }); }, 'tes e-mails mis de côté'],
    ['preuvesAdresse', () => effacer(url, service, q.preuvesAdresse), 'tes adresses de réception confirmées'],
    ['indexJetons', () => effacer(url, service, q.indexJetons), 'tes adresses VRM (réception, widget, SMS)'],
    ['favoris', () => effacerFavorisDe(owner), 'la file des messages aux favoris'],
    ['signalements', () => (q.signalements ? effacer(url, service, q.signalements) : 0), 'tes signalements de problème'],
    // Les factures Pro d'abord MISES DE CÔTÉ (la ligne qui dit jusqu'à quand),
    // puis toutes ses lignes SAUF elles.
    ['facturesGardees', async () => (inv && inv.facturesPro > 0 ? ((await poserFacturesGardees(url, service, owner, inv.facturesPro, maintenant)) ? inv.facturesPro : null) : 0), 'la mise de côté de tes factures Pro'],
    ['donnees', () => effacer(url, service, `${q.donnees}&id=not.like.email_invoice_*`), 'tes données'],
    ['comptesVinted', () => effacer(url, service, q.comptesVinted), 'tes comptes Vinted'],
    ['compteurs', () => effacer(url, service, `detourage_usage?owner=eq.${encodeURIComponent(owner)}`), 'tes compteurs de détourage'],
    ['iban', () => effacerIban(url, service, owner), 'ton IBAN'],
    ['essais', () => anonymiserEssais(url, service, owner), 'ton nom dans le registre des essais gratuits'],
    ['restes', () => effacerRestes(url, service, owner), 'tes e-mails en attente et l’historique de l’IA'],
    // La page de confidentialité le promet : la mesure d'usage part avec le compte (avant : seulement un compte VIDE, jamais après les 30 jours).
    ['usage', async () => ((await effacerUsage(owner)) === 'non-efface' ? null : 0), 'tes mesures d’usage'],
    // (30 déc., revue onboarding) Chaque connexion par QR approuvée laisse `qrc_<id>` sous le NEUTRE avec SON uid, son e-mail
    // et le nom de l'appareil (api/_lib/qr-connexion.js) : rangées par `data->>uid`, jamais par `data->>owner` — elles
    // restaient après « Supprimer mon compte ». Elles partent ici, les siennes seulement (uid = lui).
    ['connexionsQr', () => effacer(url, service, `app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=like.${PREFIXE_LIGNE_QR}*&data->>uid=eq.${encodeURIComponent(String(owner).toLowerCase())}`), 'tes connexions par QR code'],
    ['equipe', () => effacerEquipe(owner, service), 'ton équipe'],
    ['communaute', () => effacerCommunaute(owner, service), 'ta présence sur la carte de la communauté'],
    ['agent', () => effacerAgent(owner, service), 'tes accès eBay et le journal de l’agent'],
    ['photos', () => viderCacheDetourage(url, service, owner), 'tes photos détourées'],
    ['photosStudio', () => viderStudioStockage(url, service, owner), 'tes photos du studio'],
  ];
  let casse = false;
  for (const [k, f, nom] of enchaine) {
    if (casse) { etapes[k] = null; pasFait.push(nom); continue; }
    let v; try { v = await f(); } catch (_) { v = null; }
    if (v === null || v === undefined) { etapes[k] = null; casse = true; pasFait.push(nom); } else etapes[k] = v;
  }
  let connexion = false;
  if (!casse) {
    try {
      const r = await fetchAvecDelai(`${url}/auth/v1/admin/users/${encodeURIComponent(owner)}`, { method: 'DELETE', headers: sbCle(service) });
      connexion = r.ok || r.status === 404;           // déjà parti : rejoué, c'est fait
    } catch (_) { connexion = false; }
  }
  etapes.connexion = connexion ? 'supprimee' : 'conservee';
  if (!connexion) pasFait.push('ton compte de connexion');
  if (etapes.donnees != null) fait.push(`tes données effacées (${nb(etapes.donnees, 'élément', 'éléments')})`);
  if (etapes.comptesVinted != null) fait.push(nb(etapes.comptesVinted, 'compte Vinted délié', 'comptes Vinted déliés'));
  if (etapes.preuvesAdresse > 0) fait.push('tes adresses de réception confirmées effacées');
  if (etapes.quarantaines > 0) fait.push(nb(etapes.quarantaines, 'e-mail mis de côté effacé', 'e-mails mis de côté effacés'));
  if (etapes.indexJetons > 0) fait.push('tes adresses VRM désactivées');
  if (etapes.signalements > 0) fait.push(nb(etapes.signalements, 'signalement effacé', 'signalements effacés'));
  if (etapes.equipe > 0) fait.push(nb(etapes.equipe, 'invitation d’équipe effacée', 'invitations d’équipe effacées'));
  if (etapes.communaute > 0) fait.push('ta présence sur la carte de la communauté effacée');
  if (etapes.agent > 0) fait.push('tes accès eBay et le journal de l’agent effacés');
  if (etapes.photos > 0) fait.push(nb(etapes.photos, 'photo détourée effacée', 'photos détourées effacées'));
  if (etapes.photosStudio > 0) fait.push(nb(etapes.photosStudio, 'photo du studio effacée', 'photos du studio effacées'));
  if (connexion) fait.push('ton compte de connexion supprimé');
  if (etapes.facturesGardees > 0) fait.push(`${nb(etapes.facturesGardees, 'facture Pro gardée', 'factures Pro gardées')} 10 ans (obligation légale), sans accès`);
  return { ok: !casse && connexion, etapes, fait, pasFait };
}

// Les factures Pro gardées dont les 10 ans sont passés : effacées, puis leur
// ligne neutre. Une lecture ratée n'efface rien. Borné à `max` par passage.
export async function purgerFacturesGardees({ url, service, maintenant = Date.now(), max = 20 }) {
  if (!service) return { fait: false, raison: 'non-configure' };
  let rows;
  try {
    const r = await fetchAvecDelai(`${url}/rest/v1/app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=like.${PREFIXE_FACTURES_GARDEES}*&data->>jusque=lt.${encodeURIComponent(new Date(maintenant).toISOString())}&select=id,o:data->>owner&limit=${max}`, { headers: sbCle(service) });
    if (!r.ok) return { fait: false, raison: 'lecture' };
    rows = await r.json();
    if (!Array.isArray(rows)) return { fait: false, raison: 'lecture' };
  } catch (_) { return { fait: false, raison: 'lecture' }; }
  let purges = 0;
  for (const x of rows) {
    const o = String((x && x.o) || '').toLowerCase();
    if (!UUID.test(o) || o === PROPRIETAIRE_NEUTRE || x.id !== idFacturesGardees(o)) continue;
    const n = await effacer(url, service, `app_data?owner=eq.${o}&id=like.email_invoice_*`);
    if (n === null) continue;
    if ((await effacer(url, service, `app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=eq.${x.id}`)) !== null) purges++;
  }
  return { fait: true, purges };
}
