// ── LA CARTE DE LA COMMUNAUTÉ, CÔTÉ SERVEUR (api/compte.js?mode=communaute) ──
// Migration 018. Toutes les garanties vivent dans la BASE : les fonctions
// `vrm_communaute_*` prennent l'identité dans le jeton (`auth.uid()`), jamais
// dans un paramètre ; elles arrondissent la position, ne rendent jamais
// l'identifiant du compte ni l'email, et ne laissent lire que ses propres
// conversations. Cette route ne fait que relayer, AVEC LE JETON DE L'APPELANT
// (jamais la clé de service), et géocode une ville (OpenStreetMap, gratuit) :
//   GET                                        → { ok, carte, conversations }
//   POST { action: 'rejoindre', pseudo, ville, pays, lat, lon }
//   POST { action: 'quitter' }
//   POST { action: 'ecrire', pid, texte }
//   POST { action: 'fil', conv }               (marque lus les messages reçus)
//   POST { action: 'bloquer', conv, oui }
//   POST { action: 'signaler', conv, raison }
//   POST { action: 'ville', q } | { action: 'ville', lat, lon }
//   POST { action: 'discord', discord }        (019 — vide ⇒ retiré)
//   POST { action: 'classement', periode }     (019 — jour|semaine|mois|annee ; le
//                                               chiffre est COMPTÉ par la base)
//   POST { action: 'inscrire', oui }           (019 — opt-in au classement)
//   POST { action: 'classement', periode, groupe }  (020 — le classement d'UN groupe)
//   POST { action: 'groupe-creer', nom }       (020 — rend le code du groupe)
//   POST { action: 'groupe-entrer', code }     (020 — le code d'un accompagnement)
//   POST { action: 'groupe-quitter', groupe }  (020)
//   POST { action: 'groupe-code', groupe }     (020 — le créateur change le code)
//   POST { action: 'discord-compte' }          (20 oct. — le Discord relié au COMPTE,
//                                               sans être sur la carte : app_data
//                                               `vrm_discord`, lu et écrit avec la
//                                               session de l'appelant, RLS)
//   POST { action: 'discord-compte-verifie', discord, preuve }
//   POST { action: 'discord-compte-retirer' }
//   POST { action: 'accomp-…' }               (025 — les groupes d'accompagnement :
//                                               api/_lib/accompagnement.js)
//   POST { action: 'pro-…' }                  (051 — groupes pro : api/_lib/groupesPro.js)
//   POST { action: 'ann-…' }                  (081 — annuaire des groupes : api/_lib/annuaire-groupes.js)
//   POST { action: 'form-…' }                 (032 — l'espace formateur :
//                                               api/_lib/formateur.js)
// TROIS ÉTATS, JAMAIS DEUX :
//   · 200 `ok: true`                — lu / fait ;
//   · 503 `erreur: 'non-installe'`  — la base n'a pas la 018 (PGRST202) : « la
//     carte n'est pas encore activée sur ta base », jamais une carte vide ;
//   · 503 `erreur: 'pas-su'`        — la base n'a pas répondu : rien n'est
//     affirmé (ni « personne », ni « refusé ») ;
//   · 4xx `erreur: <raison>`        — un refus RÉEL, dit en clair.
import {lierPhotoAuProfil,retirerPhotoDeCarte,ajouterPhotosPersonnelles} from './profil-avatar.js';
import { jetonDe } from './session.js';
import { sbCle } from './cle.js';
import { rpcEquipe } from './equipe.js';
import { routeAccompagnement, effacerAccompagnement } from './accompagnement.js';
import { effacerCoucous, routeCarteCoucou, effacerCoucousCarte } from './coucou.js';
export const MESSAGES_RETIRES = new Set(['ecrire', 'fil', 'bloquer', 'signaler']);
export const MESSAGES_RETIRES_TEXTE = 'Les messages se font sur Discord : VRM n’a plus de messagerie. Demande-lui « Veux-tu m’ajouter sur Discord ? ».';
import { routeFormateur, effacerFormateur } from './formateur.js';
import { routeDemandeDiscord, effacerDemandesDiscord } from './demande-discord.js';
import { routeGroupesPro, effacerGroupesPro } from './groupesPro.js';
import { routeAnnuaire, effacerAnnuaire } from './annuaire-groupes.js';
import { discordConfigure, lirePreuve } from './discord.js';
import {lireIdentiteDiscord,signerAvatarPublic,avatarPublicVerifie,ajouterAvatars,urlAvatarDiscord,signerIdDiscord} from './avatar-discord.js';
import { roleEcran, roleApresReponse } from './discord-role.js';   // (26 déc.) le rôle « Abonné » sur le serveur Discord
import { fetchAvecDelai } from './fetch-delai.js';   // (11 nov.) chaque appel sortant a un délai

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ANON = process.env.SUPABASE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxnb254enJ6amNxdGhqdGJkcHpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk1ODIyMjYsImV4cCI6MjA5NTE1ODIyNn0.QJQSKILJLEpbDvBP4w7xD-olxoUjX1H2rxrYdo63GWQ';
const commeAppelant = (jeton) => ({ apikey: ANON, Authorization: `Bearer ${jeton}` });

export const COMMUNAUTE_NON_INSTALLE = "La carte de la communauté n'est pas encore activée sur ta base.";
export const COMMUNAUTE_PAS_SU = "Je n'ai pas pu joindre la base — rien n'a changé. Réessaie dans un instant.";
const RAISONS = {
  session: 'Connecte-toi à VRM pour faire ça.',
  abonnement: "Ton abonnement n'est pas actif : la carte de la communauté est fermée pour l'instant.",
  pseudo: 'Ce pseudo ne va pas : 30 caractères au plus, sans « @ » (jamais ton adresse email).',
  'pseudo-pris': 'Ce pseudo est déjà pris sur la carte : choisis-en un autre.',
  ville: 'Choisis une ville.',
  pays: "Ce pays n'est pas reconnu.",
  position: 'Je ne retrouve pas cette ville sur la carte. Choisis-en une dans la liste.',
  texte: 'Un message fait de 1 à 500 caractères.',
  invisible: 'Mets-toi sur la carte pour écrire aux autres : on n’écrit qu’entre personnes visibles.',
  introuvable: "Cette personne n'est plus sur la carte.",
  soi: "C'est toi !",
  'tu-as-bloque': 'Tu as bloqué cette personne. Débloque-la pour lui écrire.',
  'plafond-heure': '20 messages par heure au plus — réessaie un peu plus tard.',
  'plafond-jour': '5 nouvelles conversations par jour au plus — réessaie demain.',
  'nom-groupe': 'Le nom du groupe fait de 2 à 40 caractères, sans « @ ».',
  code: 'Ce code ne correspond à aucun groupe. Vérifie-le (8 caractères, lettres et chiffres).',
  'trop-crees': 'Tu as déjà créé 5 groupes : c’est le maximum.',
  'trop-groupes': 'Tu es déjà dans 10 groupes : quittes-en un d’abord.',
  'groupe-plein': 'Ce groupe est complet (200 membres).',
  'pas-createur': 'Seule la personne qui a créé le groupe peut faire ça.',
  'refuse-recemment': 'Ta demande a été refusée : tu pourras redemander dans 30 jours.',
  'plafond-demandes': '10 demandes de groupe par jour au plus. Réessaie demain.',
  demande: 'Cette demande n’attend plus de réponse.',
  reponse: 'Réponds Oui ou Non.',
  groupe: 'Tu ne fais pas partie de ce groupe.',
  'classement-dabord': 'Entre d’abord au classement, puis partage tes montants.',
  discord: 'Ce pseudo Discord ne va pas : 2 à 32 caractères, lettres minuscules, chiffres, « . » ou « _ », sans « @ ».',
};
export const CLASSEMENT_NON_INSTALLE = "Le classement n'est pas encore activé sur ta base.";
export const GROUPES_NON_INSTALLE = "Les groupes ne sont pas encore activés sur ta base.";
export const GROUPES_CONFIRMES_NON_INSTALLE = "La confirmation des entrées n’est pas encore activée sur ta base.";
// Un code de groupe : 8 caractères parmi l'alphabet sans I, O, 0, 1 (la forme de la 020).
export const codeGroupe = (x) => String(x || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
export const CODE_GROUPE_RE = /^[A-HJ-NP-Z2-9]{8}$/;
export const PERIODES_CLASSEMENT = ['jour', 'semaine', 'mois', 'annee'];
export const CRITERES_PALMARES = ['ventes', 'vendu', 'panier_vente', 'achats', 'depense', 'panier_achat'];
export const PALMARES_NON_INSTALLE = "Le palmarès détaillé n'est pas encore activé sur ta base.";
// La forme des pseudos Discord actuels (la même que la contrainte de la 019).
export const DISCORD_RE = /^[a-z0-9._]{2,32}$/;
export const discordValide = (d) => DISCORD_RE.test(d) && !d.includes('..');

// Arrondi à 0,05° (≈ 5 km) : le serveur n'envoie jamais plus précis, et la
// base arrondit encore (elle refuse toute autre valeur).
export const arrondi = (x) => Math.round(Number(x) * 20) / 20;

// ── LE GÉOCODAGE D'UNE VILLE — trois sources gratuites, sans clé ─────────────
//   1. la Base Adresse Nationale (api-adresse.data.gouv.fr) : les communes de
//      France, l'État la sert sans quota pour ce volume ;
//   2. Photon (komoot, données OpenStreetMap) : le reste du monde ;
//   3. Nominatim (OpenStreetMap) seulement si les deux autres n'ont rien rendu.
// Chacune a 4 s ; une source muette ne fait pas échouer les autres. « Aucune
// source n'a répondu » se dit (ok:false), jamais « aucune ville ».
const UA = { 'User-Agent': 'VRM/1.0 (https://vrm.center)', 'Accept-Language': 'fr' };
const enTemps = (f, url) => f(url, { headers: UA, signal: AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined });
const ville = (nom, pays, region, lat, lon) => {
  const la = Number(lat), lo = Number(lon);
  if (!nom || !Number.isFinite(la) || !Number.isFinite(lo)) return null;
  return { nom: String(nom).slice(0, 80), pays: String(pays || 'FR').toUpperCase().slice(0, 2) || 'FR', region: String(region || '').slice(0, 80), lat: arrondi(la), lon: arrondi(lo) };
};
function villeNominatim(j) {
  const a = (j && j.address) || {};
  return ville(a.city || a.town || a.village || a.municipality || a.hamlet || (j && j.name), a.country_code, a.state || a.county || a.country, j && j.lat, j && j.lon);
}
const villesBan = (j) => (j && Array.isArray(j.features) ? j.features : []).map((f) => {
  const p = f.properties || {}, c = (f.geometry && f.geometry.coordinates) || [];
  const region = String(p.context || '').split(',').map((x) => x.trim()).filter(Boolean).slice(1).join(', ');
  return ville(p.city || p.name, 'FR', region, c[1], c[0]);
});
const TYPES_VILLE = new Set(['city', 'town', 'village', 'locality', 'district', 'county']);
const villesPhoton = (j) => (j && Array.isArray(j.features) ? j.features : []).filter((f) => {
  const p = f.properties || {};
  return TYPES_VILLE.has(p.type) || p.osm_value === 'city' || p.osm_value === 'town' || p.osm_value === 'village';
}).map((f) => {
  const p = f.properties || {}, c = (f.geometry && f.geometry.coordinates) || [];
  return ville(p.type === 'city' || p.type === 'town' || p.type === 'village' ? p.name : (p.city || p.name), p.countrycode, p.state || p.country, c[1], c[0]);
});
const lireJson = async (f, url) => { try { const r = await enTemps(f, url); if (!r.ok) return null; return await r.json(); } catch (_) { return null; } };
function sansDoublons(villes) {
  const vus = new Set();
  return villes.filter(Boolean).filter((v) => { const k = v.nom.toLowerCase() + '|' + v.pays + '|' + v.lat + '|' + v.lon; if (vus.has(k)) return false; vus.add(k); return true; });
}
export async function geocoderVille({ q, lat, lon }, f = fetchAvecDelai) {
  try {
    if (q != null && String(q).trim() !== '') {
      const t = String(q).trim().slice(0, 80);
      if (t.length < 2) return { ok: true, villes: [] };
      const e = encodeURIComponent(t);
      const [ban, photon] = await Promise.all([
        lireJson(f, `https://api-adresse.data.gouv.fr/search/?q=${e}&type=municipality&autocomplete=1&limit=6`),
        lireJson(f, `https://photon.komoot.io/api/?q=${e}&limit=8&lang=fr`),
      ]);
      let villes = sansDoublons([...villesBan(ban), ...villesPhoton(photon)]);
      if (!villes.length && ban === null && photon === null) {
        const j = await lireJson(f, `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&featureType=settlement&q=${e}`);
        if (!Array.isArray(j)) return { ok: false };
        villes = sansDoublons(j.map(villeNominatim));
      }
      return { ok: true, villes: villes.slice(0, 8) };
    }
    const la = Number(lat), lo = Number(lon);
    if (!Number.isFinite(la) || !Number.isFinite(lo)) return { ok: true, villes: [] };
    const ban = await lireJson(f, `https://api-adresse.data.gouv.fr/reverse/?lon=${lo}&lat=${la}&type=municipality&limit=1`);
    let villes = villesBan(ban).filter(Boolean);
    if (!villes.length) villes = villesPhoton(await lireJson(f, `https://photon.komoot.io/reverse?lon=${lo}&lat=${la}&lang=fr`)).filter(Boolean);
    if (!villes.length) {
      const j = await lireJson(f, `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=10&lat=${la}&lon=${lo}`);
      if (j === null && ban === null) return { ok: false };
      const v = j && villeNominatim(j); if (v) villes = [v];
    }
    return { ok: true, villes: villes.slice(0, 1) };
  } catch (_) { return { ok: false }; }
}

// ── LE DISCORD DU COMPTE (20 oct.) ───────────────────────────────────────────
// « Connecter mon compte Discord à mon compte déjà connecté » : sans présence
// sur la carte, `vrm_communaute_discord` (019) refuse (« invisible »). Le pseudo
// VÉRIFIÉ vit donc dans une ligne `app_data` propre au compte (`vrm_discord`),
// écrite par CETTE route avec le jeton de l'appelant (RLS : owner = lui) et
// seulement après la preuve signée. ⚠️ RLS laisse aussi le navigateur écrire sa
// propre ligne : la confiance est celle de la saisie à la main de la carte, qui
// est permise — la ligne ne sert qu'à lui (Mon compte, proposition sur la carte).
// Aucune migration. Trois états : objet lu · `null` (aucune) · `undefined` pas su.
export const DISCORD_COMPTE_ID = 'vrm_discord';
const SB_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
async function lireDiscordCompte(owner, qui) {
  try {
    const r = await fetchAvecDelai(`${SB_URL}/rest/v1/app_data?id=eq.${DISCORD_COMPTE_ID}&owner=eq.${encodeURIComponent(owner)}&select=discord:data->>discord,at:data->>at,avatar:data->>avatar,pid:data->>pid,signatureAvatar:data->>signatureAvatar`, { headers: qui });
    if (!r.ok) return undefined;
    const rows = await r.json();
    if (!Array.isArray(rows)) return undefined;
    const d = rows[0] && String(rows[0].discord || '');
    return d && discordValide(d) ? { discord: d, at: rows[0].at || null,avatar:rows[0].avatar||'',pid:rows[0].pid||'',signatureAvatar:rows[0].signatureAvatar||'' } : null;
  } catch (_) { return undefined; }
}
async function rangerDiscordCompte(owner, qui, d, preuve = null) {
  const identite=lireIdentiteDiscord(preuve,owner,d),avatar=urlAvatarDiscord(identite);
  const photo=avatar?{avatar,pid:"",signatureAvatar:signerAvatarPublic(owner,d,"",avatar)}:{};
  // (17 nov., coucou) L'identifiant Discord, signé : « Lui écrire sur Discord » ouvre son profil.
  const sid=identite?signerIdDiscord(owner,d,identite.id):'';
  if(sid){photo.did=identite.id;photo.signatureId=sid;}
  try {
    const r = await fetchAvecDelai(`${SB_URL}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST', headers: { ...qui, 'content-type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{ owner, id: DISCORD_COMPTE_ID, data: { v: 2, discord: d, verifie: true, ...photo, at: new Date().toISOString() } }]),
    });
    return r.ok;
  } catch (_) { return false; }
}
async function effacerDiscordCompte(owner, qui) {
  try {
    const r = await fetchAvecDelai(`${SB_URL}/rest/v1/app_data?id=eq.${DISCORD_COMPTE_ID}&owner=eq.${encodeURIComponent(owner)}`, { method: 'DELETE', headers: { ...qui, Prefer: 'return=minimal' } });
    return r.ok;
  } catch (_) { return false; }
}

async function lierAvatarAuProfil(owner,qui,moi){
  if(!moi?.pid)return;
  const d=await lireDiscordCompte(owner,qui);
  if(!d||!avatarPublicVerifie(owner,d)||d.discord!==moi.discord||d.pid===moi.pid)return;
  const data={v:2,...d,verifie:true,pid:moi.pid,signatureAvatar:signerAvatarPublic(owner,d.discord,moi.pid,d.avatar)};
  try{await fetchAvecDelai(`${SB_URL}/rest/v1/app_data?id=eq.${DISCORD_COMPTE_ID}&owner=eq.${encodeURIComponent(owner)}&data->>signatureAvatar=eq.${d.signatureAvatar}`,{method:'PATCH',headers:{...qui,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({data}),signal:AbortSignal.timeout(6000)});}catch(_){}
}

const objet = (v) => (v && typeof v === 'object' ? v : null);

export async function routeCommunaute(req, res, { utilisateur, corps }) {
  const jeton = jetonDe(req);
  const dire = (code, c) => res.status(code).json(c);
  const nonInstalle = () => dire(503, { ok: false, erreur: 'non-installe', message: COMMUNAUTE_NON_INSTALLE });
  const pasSu = () => dire(503, { ok: false, erreur: 'pas-su', message: COMMUNAUTE_PAS_SU });
  const refus = (raison, code = 400) => dire(raison === 'session' ? 401 : raison === 'abonnement' ? 403 : code, { ok: false, erreur: raison, message: RAISONS[raison] || `La base a refusé (${raison}).` });
  if (!utilisateur || !jeton) return refus('session');
  const qui = commeAppelant(jeton);

  if (req.method === 'GET') {
    // (17 nov., Julien : « pas échanger des messages dans mon app, mais sur Discord »)
    // Les conversations de la carte ne sont plus lues : plus de « non lus », plus de
    // fil. Elles restent en base (018), intactes ; l'app ne les montre plus.
    const c = await rpcEquipe('vrm_communaute_carte', {}, qui);
    if (c.etat === 'absent') return nonInstalle();
    if (c.etat !== 'ok') return pasSu();
    const carte = objet(c.data);
    if (!carte) return refus('session');
    if (carte.acces === false) return refus('abonnement');
    if (!Array.isArray(carte.profils)) return pasSu();
    await lierAvatarAuProfil(utilisateur.id,qui,objet(carte.moi));
    await lierPhotoAuProfil(utilisateur.id,objet(carte.moi)?.pid).catch(()=>{});
    // (18 déc., Julien : « aucune donnée personnelle avant le Oui ») Le Discord des AUTRES
    // n'est plus rendu par la route, même par une base sans le 066 : il ne se voit
    // qu'après un Oui (action `dd-lire`, contacts acceptés).
    const sansDiscord = carte.profils.map((p) => (p && typeof p === 'object' && p.moi !== true ? { ...p, discord: null } : p));
    const profils=await ajouterPhotosPersonnelles(await ajouterAvatars(sansDiscord));
    const moi=objet(carte.moi);
    const c2 = { moi: moi?{...moi,avatar:profils.find(p=>p.pid===moi.pid)?.avatar||''}:null, profils };
    if (Array.isArray(carte.groupes)) c2.groupes = carte.groupes;   // 020 installée
    return dire(200, { ok: true, carte: c2, discordConnexion: discordConfigure() });
  }

  const action = String((corps && corps.action) || '');
  // (5 nov.) Les groupes d'accompagnement (025) : leur propre fichier, la même session.
  if (action.startsWith('accomp-')) return routeAccompagnement(req, res, { corps, qui, action, utilisateur });
  // (10 nov., lot AR) L'espace formateur (032) : son propre fichier, la même session.
  if (action.startsWith('form-')) return routeFormateur(req, res, { corps, qui, action });
  // (1er déc.) Les groupes « pro » (051) : rôles, règles, membres paginés, classement, analyses.
  if (action.startsWith('pro-')) return routeGroupesPro(req, res, { corps, qui, action });
  // (26 déc.) L'annuaire, la fiche et la somme d'un groupe (081) : leur propre fichier, la même session.
  if (action.startsWith('ann-')) return routeAnnuaire(req, res, { corps, qui, action });
  if (action === 'ville') {
    const g = await geocoderVille({ q: corps.q, lat: corps.lat, lon: corps.lon });
    if (!g.ok) return dire(503, { ok: false, erreur: 'geocodage', message: "Je n'ai pas pu chercher la ville (le service de carte ne répond pas). Réessaie dans un instant." });
    return dire(200, { ok: true, villes: g.villes });
  }
  const conv = String((corps && corps.conv) || '');
  const appel = async (nom, args, forme) => {
    const r = await rpcEquipe(nom, args, qui);
    if (r.etat === 'absent') { nonInstalle(); return undefined; }
    if (r.etat !== 'ok' || !forme(r.data)) { pasSu(); return undefined; }
    return r.data;
  };
  if (action === 'rejoindre') {
    const lat = Number(corps.lat), lon = Number(corps.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return refus('position');
    const d = await appel('vrm_communaute_rejoindre', { p_pseudo: String(corps.pseudo || '').slice(0, 60), p_ville: String(corps.ville || '').slice(0, 120),
      p_pays: String(corps.pays || 'FR').slice(0, 4), p_lat: arrondi(lat), p_lon: arrondi(lon) }, objet);
    if (d === undefined) return;
    return d.ok === true ? dire(200, { ok: true, pid: d.pid, pseudo: d.pseudo || null }) : refus(String(d.raison || 'inconnue'), d.raison === 'pseudo-pris' ? 409 : 400);
  }
  if (action === 'quitter') {
    const d = await appel('vrm_communaute_quitter', {}, (x) => typeof x === 'boolean');
    if (d === undefined) return;
    if(d)await retirerPhotoDeCarte(utilisateur.id).catch(()=>{});
    return dire(200, { ok: true, retire: d });
  }
  // (17 nov.) Le coucou de la carte (047) ; et PLUS AUCUN message : écrire, lire un
  // fil, bloquer ou signaler depuis un fil sont retirés (410), l'historique reste en base.
  // (18 déc.) « Veux-tu m'ajouter sur Discord ? » : Oui / Non, bloquer, signaler (066).
  if (action.startsWith('dd-')) return routeDemandeDiscord(req, res, { corps, qui, action, utilisateur });
  if (action.startsWith('carte-coucou')) return routeCarteCoucou(req, res, { corps, qui, action, utilisateur });
  if (MESSAGES_RETIRES.has(action)) return dire(410, { ok: false, erreur: 'retire', message: MESSAGES_RETIRES_TEXTE });
  if (action === 'ecrire') {
    const pid = String(corps.pid || '');
    if (!UUID_RE.test(pid)) return refus('introuvable');
    const texte = String(corps.texte || '');
    if (!texte.trim() || texte.length > 500) return refus('texte');
    const d = await appel('vrm_communaute_ecrire', { p_pid: pid, p_texte: texte }, objet);
    if (d === undefined) return;
    return d.ok === true ? dire(200, { ok: true, conv: d.conv }) : refus(String(d.raison || 'inconnue'), 409);
  }
  if (action === 'fil' || action === 'bloquer' || action === 'signaler') {
    if (!UUID_RE.test(conv)) return dire(404, { ok: false, erreur: 'conv', message: "Cette conversation n'existe pas." });
    if (action === 'fil') {
      const r = await rpcEquipe('vrm_communaute_fil', { p_conv: conv }, qui);
      if (r.etat === 'absent') return nonInstalle();
      if (r.etat !== 'ok') return pasSu();
      if (r.data === null) return dire(404, { ok: false, erreur: 'conv', message: "Cette conversation n'existe pas." });
      if (!objet(r.data) || !Array.isArray(r.data.messages)) return pasSu();
      return dire(200, { ok: true, fil: r.data });
    }
    const d = action === 'bloquer'
      ? await appel('vrm_communaute_bloquer', { p_conv: conv, p_oui: corps.oui !== false }, (x) => typeof x === 'boolean')
      : await appel('vrm_communaute_signaler', { p_conv: conv, p_raison: String(corps.raison || '').slice(0, 300) }, (x) => typeof x === 'boolean');
    if (d === undefined) return;
    return d ? dire(200, { ok: true }) : dire(409, { ok: false, erreur: 'refuse', message: action === 'signaler' ? "Je n'ai pas pu ranger ton signalement (20 par jour au plus)." : "Rien n'a changé." });
  }
  if (action === 'discord') {
    const d = String((corps && corps.discord) || '').trim().toLowerCase();
    if (d && !discordValide(d)) return refus('discord');
    const r = await rpcEquipe('vrm_communaute_discord', { p_discord: d }, qui);
    if (r.etat === 'absent') return dire(503, { ok: false, erreur: 'non-installe', message: CLASSEMENT_NON_INSTALLE.replace('Le classement', 'Le pseudo Discord') });
    if (r.etat !== 'ok' || !objet(r.data)) return pasSu();
    return r.data.ok === true ? dire(200, { ok: true, discord: r.data.discord || null }) : refus(String(r.data.raison || 'inconnue'));
  }
  if (action === 'discord-compte') {
    const lu = await lireDiscordCompte(utilisateur.id, qui);
    if (lu === undefined) return pasSu();
    const role = lu ? await roleEcran(utilisateur.id) : null;   // 'actif' · 'rejoindre' · null (rien à dire, ou pas réglé)
    return dire(200, { ok: true, discord: lu ? lu.discord : null, depuis: lu ? lu.at : null, discordConnexion: discordConfigure(), ...(role ? { roleAbonne: role } : {}) });
  }
  if (action === 'discord-compte-verifie') {
    // Même preuve que la carte : le pseudo lu chez Discord, lié à CE compte VRM.
    const d = String((corps && corps.discord) || '').trim().toLowerCase();
    if (!discordValide(d) || !lirePreuve(corps && corps.preuve, utilisateur.id, d))
      return dire(400, { ok: false, erreur: 'preuve', message: 'Ce lien Discord a expiré ou ne vient pas de toi : reconnecte-toi avec Discord.' });
    if (!(await rangerDiscordCompte(utilisateur.id, qui, d, corps.preuve))) return pasSu();
    // Déjà sur la carte ? On y met aussi le pseudo (la 019 refuse sinon : « invisible », sans effet).
    const r = await rpcEquipe('vrm_communaute_discord', { p_discord: d }, qui);
    const carte = r.etat === 'ok' && objet(r.data) && r.data.ok === true;
    dire(200, { ok: true, discord: d, carte });
    return roleApresReponse(utilisateur.id);
  }
  if (action === 'discord-compte-retirer') {
    const lu = await lireDiscordCompte(utilisateur.id, qui);
    if (lu === undefined) return pasSu();
    if (!(await effacerDiscordCompte(utilisateur.id, qui))) return pasSu();
    // Sur la carte, on ne retire le pseudo que s'il est CELUI du compte (un pseudo tapé à la main reste).
    let carte = false;
    if (lu) {
      const c = await rpcEquipe('vrm_communaute_carte', {}, qui);
      const moi = c.etat === 'ok' && objet(c.data) && objet(c.data.moi);
      if (moi && moi.discord === lu.discord) {
        const r = await rpcEquipe('vrm_communaute_discord', { p_discord: '' }, qui);
        carte = r.etat === 'ok' && objet(r.data) && r.data.ok === true;
      }
    }
    dire(200, { ok: true, discord: null, carte });
    return roleApresReponse(utilisateur.id);
  }
  if (action === 'discord-verifie') {
    // Le pseudo vient de Discord (OAuth) : la preuve signée le lie à CE compte VRM.
    const d = String((corps && corps.discord) || '').trim().toLowerCase();
    if (!discordValide(d) || !lirePreuve(corps && corps.preuve, utilisateur.id, d))
      return dire(400, { ok: false, erreur: 'preuve', message: 'Ce lien Discord a expiré ou ne vient pas de toi : reconnecte-toi avec Discord.' });
    const r = await rpcEquipe('vrm_communaute_discord', { p_discord: d }, qui);
    if (r.etat === 'absent') return dire(503, { ok: false, erreur: 'non-installe', message: CLASSEMENT_NON_INSTALLE.replace('Le classement', 'Le pseudo Discord') });
    if (r.etat !== 'ok' || !objet(r.data)) return pasSu();
    if (r.data.ok !== true) return refus(String(r.data.raison || 'inconnue'));
    await rangerDiscordCompte(utilisateur.id, qui, d, corps.preuve);   // relié aussi au compte (Mon compte)
    dire(200, { ok: true, discord: r.data.discord || null });
    return roleApresReponse(utilisateur.id);
  }
  if (action === 'inscrire') {
    const r = await rpcEquipe('vrm_communaute_classement_inscrire', { p_oui: corps.oui === true }, qui);
    if (r.etat === 'absent') return dire(503, { ok: false, erreur: 'non-installe', message: CLASSEMENT_NON_INSTALLE });
    if (r.etat !== 'ok' || !objet(r.data)) return pasSu();
    return r.data.ok === true ? dire(200, { ok: true, classement: r.data.classement === true }) : refus(String(r.data.raison || 'inconnue'));
  }
  // (18 déc., brouillon 068) LE PALMARÈS PAR CRITÈRE et le PARTAGE des montants et achats (opt-in, défaut non).
  // Seuls la période, le critère et le groupe partent : les chiffres sont comptés PAR LA BASE.
  if (action === 'partage') {
    const r = await rpcEquipe('vrm_communaute_partage', { p_oui: corps.oui === true }, qui);
    if (r.etat === 'absent') return dire(503, { ok: false, erreur: 'non-installe', message: PALMARES_NON_INSTALLE });
    if (r.etat !== 'ok' || !objet(r.data)) return pasSu();
    return r.data.ok === true ? dire(200, { ok: true, partage: r.data.partage === true }) : refus(String(r.data.raison || 'inconnue'));
  }
  if (action === 'palmares') {
    const periode = String((corps && corps.periode) || ''), critere = String((corps && corps.critere) || '');
    if (!PERIODES_CLASSEMENT.includes(periode)) return dire(400, { ok: false, erreur: 'periode', message: 'Période inconnue.' });
    if (!CRITERES_PALMARES.includes(critere)) return dire(400, { ok: false, erreur: 'critere', message: 'Critère inconnu.' });
    const groupe = corps && corps.groupe ? String(corps.groupe) : '';
    if (groupe && !UUID_RE.test(groupe)) return refus('groupe', 404);
    const r = await rpcEquipe('vrm_communaute_palmares', { p_periode: periode, p_critere: critere, p_groupe: groupe || null }, qui);
    if (r.etat === 'absent') return dire(503, { ok: false, erreur: 'non-installe', message: PALMARES_NON_INSTALLE });
    if (r.etat !== 'ok') return pasSu();
    const c = objet(r.data);
    if (!c) return refus('session');
    if (c.acces === false) return refus('abonnement');
    if (c.erreur === 'groupe') return refus('groupe', 404);
    if (!Array.isArray(c.lignes) || !Number.isFinite(Number(c.n))) return pasSu();
    const num = (v) => (v === null || v === undefined || !Number.isFinite(Number(v)) ? null : Number(v));
    const propre = (l) => ({ ...l, valeur: num(l.valeur), nb: num(l.nb), manque: num(l.manque) || 0, rang: num(l.rang) });
    const photos = await ajouterPhotosPersonnelles(await ajouterAvatars(c.lignes.map(propre)));
    return dire(200, { ok: true, palmares: { periode: c.periode, critere: c.critere, n: Number(c.n), masques: Number(c.masques) || 0,
      inscrit: c.inscrit === true, visible: c.visible === true, partage: c.partage === true, groupe: c.groupe || null,
      moi: c.moi ? propre(c.moi) : null, lignes: photos } });
  }
  if (action === 'classement') {
    const periode = String((corps && corps.periode) || '');
    if (!PERIODES_CLASSEMENT.includes(periode)) return dire(400, { ok: false, erreur: 'periode', message: 'Période inconnue.' });
    const groupe = corps && corps.groupe ? String(corps.groupe) : '';
    if (groupe && !UUID_RE.test(groupe)) return refus('groupe', 404);
    // Seule la PÉRIODE (et le groupe) part : aucun chiffre n'est jamais transmis à la base.
    const r = groupe
      ? await rpcEquipe('vrm_communaute_classement_groupe', { p_periode: periode, p_groupe: groupe }, qui)
      : await rpcEquipe('vrm_communaute_classement', { p_periode: periode }, qui);
    if (r.etat === 'absent') return dire(503, { ok: false, erreur: 'non-installe', message: groupe ? GROUPES_NON_INSTALLE : CLASSEMENT_NON_INSTALLE });
    if (r.etat !== 'ok') return pasSu();
    const c = objet(r.data);
    if (!c) return refus('session');
    if (c.acces === false) return refus('abonnement');
    if (c.erreur === 'groupe') return refus('groupe', 404);
    if (!Array.isArray(c.lignes) || !Number.isFinite(Number(c.n))) return pasSu();
    const photos=await ajouterPhotosPersonnelles(await ajouterAvatars([...c.lignes,...(c.moi?[c.moi]:[])]));
    return dire(200, { ok: true, classement: { periode: c.periode, debut: c.debut, fin: c.fin, n: Number(c.n), inscrit: c.inscrit === true,
      visible: c.visible === true, moi: c.moi?photos[photos.length-1]:null, lignes: photos.slice(0,c.lignes.length), groupe: c.groupe || null } });
  }
  if (action.startsWith('groupe-')) {
    const nonInst = () => dire(503, { ok: false, erreur: 'non-installe', message: GROUPES_NON_INSTALLE });
    // (18 déc., brouillon 067) Le créateur CONFIRME chaque entrée : demandes à trancher, et l'état des miennes.
    if (action === 'groupe-attente' || action === 'groupe-mes-demandes') {
      const r = await rpcEquipe(action === 'groupe-attente' ? 'vrm_communaute_groupe_attente' : 'vrm_communaute_groupe_mes_demandes', {}, qui);
      if (r.etat === 'absent') return dire(503, { ok: false, erreur: 'non-installe', message: GROUPES_CONFIRMES_NON_INSTALLE });
      if (r.etat !== 'ok') return pasSu();
      if (action === 'groupe-mes-demandes') return Array.isArray(r.data) ? dire(200, { ok: true, demandes: r.data }) : pasSu();
      const d = objet(r.data);
      if (!d) return refus('session');
      if (d.acces === false) return refus('abonnement');
      return Array.isArray(d.demandes) ? dire(200, { ok: true, demandes: d.demandes }) : pasSu();
    }
    let nom, args;
    if (action === 'groupe-creer') {
      const n = String((corps && corps.nom) || '').trim();
      if (n.length < 2 || n.length > 40 || /[@<>]/.test(n)) return refus('nom-groupe');
      nom = 'vrm_communaute_groupe_creer'; args = { p_nom: n };
    } else if (action === 'groupe-entrer') {
      const c = codeGroupe(corps && corps.code);
      if (!CODE_GROUPE_RE.test(c)) return refus('code');
      nom = 'vrm_communaute_groupe_rejoindre'; args = { p_code: c };
    } else if (action === 'groupe-decider' || action === 'groupe-retirer') {
      const g = String((corps && corps.groupe) || ''), pid = String((corps && corps.pid) || '');
      if (!UUID_RE.test(g) || !UUID_RE.test(pid)) return refus('groupe', 404);
      if (action === 'groupe-decider' && corps.oui !== true && corps.oui !== false) return refus('reponse');
      nom = action === 'groupe-decider' ? 'vrm_communaute_groupe_decider' : 'vrm_communaute_groupe_retirer';
      args = action === 'groupe-decider' ? { p_groupe: g, p_pid: pid, p_oui: corps.oui } : { p_groupe: g, p_pid: pid };
    } else if (action === 'groupe-quitter' || action === 'groupe-code') {
      const g = String((corps && corps.groupe) || '');
      if (!UUID_RE.test(g)) return refus('groupe', 404);
      nom = action === 'groupe-quitter' ? 'vrm_communaute_groupe_quitter' : 'vrm_communaute_groupe_code'; args = { p_groupe: g };
    } else return dire(400, { ok: false, erreur: 'action', message: 'Action inconnue.' });
    const r = await rpcEquipe(nom, args, qui);
    if (r.etat === 'absent') return (action === 'groupe-decider' || action === 'groupe-retirer') ? dire(503, { ok: false, erreur: 'non-installe', message: GROUPES_CONFIRMES_NON_INSTALLE }) : nonInst();
    if (r.etat !== 'ok' || !objet(r.data)) return pasSu();
    if (r.data.ok !== true) return refus(String(r.data.raison || 'inconnue'), 409);
    const { ok: _ok, ...reste } = r.data;
    return dire(200, { ok: true, ...reste });
  }
  return dire(400, { ok: false, erreur: 'action', message: 'Action inconnue.' });
}

// « Fermer mon compte » (clé de service) : nombre effacé, 0 si la base n'a pas
// la 018, `null` si la base n'a pas répondu.
export async function effacerCommunaute(owner, SERVICE) {
  if (!UUID_RE.test(String(owner || ''))) return null;
  if (!SERVICE) return null;
  const r = await rpcEquipe('vrm_communaute_effacer', { p_owner: owner }, sbCle(SERVICE));
  if (r.etat !== 'absent' && r.etat !== 'ok') return null;
  const n = r.etat === 'absent' ? 0 : Number(r.data);
  if (!Number.isFinite(n)) return null;
  // (10 nov.) + l'espace formateur (032) : page dépubliée et détachée, accords retirés —
  // AVANT la 025 (qui détache ses groupes : la vitrine se lit par leur créateur).
  const f = await effacerFormateur(owner, SERVICE);
  if (f === null) return null;
  // (5 nov.) + les groupes d'accompagnement (025) : partages vidés, adhésions et groupes détachés.
  // (17 nov.) + les coucous (046) : AVANT la 025, ses coucous et sourdines détachés.
  const k = await effacerCoucous(owner, SERVICE);
  if (k === null) return null;
  const kc = await effacerCoucousCarte(owner, SERVICE);
  if (kc === null) return null;
  // (18 déc.) + les demandes Discord (066) : détachées, jamais effacées.
  const dd = await effacerDemandesDiscord(owner, SERVICE, sbCle);
  if (dd === null) return null;
  // (26 déc.) + l'annuaire (081) : accords éteints, fiches vidées, images retirées — AVANT la 025, qui détache les groupes.
  const an = await effacerAnnuaire(owner, SERVICE);
  if (an === null) return null;
  // (1er déc.) + les groupes « pro » (051) : AVANT la 025 (ses ajouts se relisent par le compte).
  const gp = await effacerGroupesPro(owner, SERVICE);
  if (gp === null) return null;
  const a = await effacerAccompagnement(owner, SERVICE);
  return a === null ? null : n + f + k + kc + dd + an + gp + a;
}
