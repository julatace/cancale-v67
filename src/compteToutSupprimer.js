// ═══════════════════════════════════════════════════════════════════════════
//  « TOUT SUPPRIMER » POUR UN COMPTE VINTED (1er déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
//  Julien : « je veux que tu ajoutes dans les paramètres, en plus de la fonction
//  désactiver un compte, de tout supprimer (pour un compte Vinted) ».
//
//  LA RÈGLE, ICI, SANS REACT ET SANS RÉSEAU (les lectures et écritures arrivent en
//  argument : `api`). Exécutée telle quelle par scripts/audit-compte-tout-supprimer.cjs.
//
//  CE QUI APPARTIENT À UN COMPTE VINTED (mesuré en base le 1er déc., lecture seule,
//  identifiants seulement — l'inventaire complet : docs/passation/2026-12-01-compte-tout-supprimer.md) :
//    · `harvest_{uid}_…`  ce que l'extension capte (annonces, ventes, achats, messages,
//                         bordereaux, relevés, suivis, traces des requêtes, profil…) ;
//    · `coffre_{uid}_…`   les annonces archivées (republication) ;
//    · `{préfixe}{uid}_…` ses courbes, son journal d'actions, ses traces de republication… ;
//    · `{préfixe}{uid}`   ses réglages de favoris, ses relances, son frein, son suivi… ;
//    · `vinted_brouillon_…` dont `data.uid` est le sien (ses brouillons) ;
//    · la ligne `vinted_accounts` (ses jetons) ;
//    · SES entrées dans les cartes partagées de `main` (nom, e-mail, téléphone, rôle,
//      masqué, annonces / messages retirés, choix « compte bloqué »).
//  ⚠️ PRÉFIXE EXACT, toujours : le compte « 35 » ne touche jamais « 352… » (le `_` de
//     LIKE est un joker : la lecture l'échappe, et ce module revérifie l'id en entier).
//
//  CE QUI NE PART JAMAIS (et pourquoi — c'est écrit dans la feuille) :
//    · les N° de rangement et leurs fiches (`vinted_used_numeros`, `vinted_annonce_numeros`) :
//      un N° est écrit sur un carton, il n'est jamais libéré, renuméroté ni redonné (§5) ;
//      la fiche reste, son annonce n'est plus lue (le compte est écarté partout) ;
//    · le registre « J'ai déclaré ce mois » (`vrm_urssaf_declare`) : ses mois gardent leur
//      montant déclaré ; et les factures émises (`email_invoice_*`) — des pièces légales ;
//    · PAR DÉFAUT, ses ventes, ses achats et ses versements (`garderCompta`) : le livre
//      des achats-reventes et la preuve de ce qu'il a déclaré. Gardés en base, HORS de ses
//      totaux (le compte est écarté), et retrouvés s'il rajoute le compte. Il peut
//      décocher : la feuille dit alors, en clair, ce qu'il perd.
//    · les lignes tenues par l'extension pour TOUS les comptes (`panel_comptes_etat`,
//      `vrm_avis_bas`, `relais_ext`, `discretion_partagee`) : l'app n'y écrit pas (elle
//      écraserait l'extension) ; le compte écarté, l'extension cesse d'y écrire pour lui.
//
//  L'ORDRE (une lecture ratée n'écrit rien ; « pas su » n'est jamais « fait ») :
//    1. ÉCARTER d'abord (`vrm_blocked_accounts` : uids + logins + `conserver`) — sans ça,
//       l'extension recapterait le compte pendant qu'on efface. Liste illisible ou écriture
//       refusée ⇒ RIEN n'est effacé.
//    2. INVENTAIRE complet (toutes les pages, préfixe exact). Une lecture ratée ⇒ rien
//       n'est effacé (le compte reste écarté, la feuille le dit, « Réessayer »).
//    3. EFFACER par lots (`DELETE … id=in.(…)&owner=eq.lui`, la base rend les ids
//       vraiment effacés : un « 200 sans ligne » ne compte pas).
//    4. La ligne `vinted_accounts`, puis les cartes de `main`.
//    5. RELIRE : ce qui reste est NOMMÉ (nombre). « Tout est supprimé » seulement si
//       chaque étape a réussi ET la relecture ne trouve plus rien.
//  Rejouable : relancer reprend là où ça s'est arrêté (rien n'est effacé deux fois).
// ═══════════════════════════════════════════════════════════════════════════

const RE_UID = /^\d{1,20}$/;
export const estUid = (u) => RE_UID.test(String(u == null ? '' : u).trim());

// `{p}{uid}_…` : une famille de lignes par compte.
export const PREFIXES_SOUS = Object.freeze(['harvest_', 'coffre_', 'actions_compte_', 'courbes_annonces_', 'journal_vrm_', 'favoris_reponses_', 'repub_trace_', 'observation_vinted_']);
// `{p}{uid}` : une ligne par compte.
export const LIGNES_SEULES = Object.freeze(['vrm_frein_relais_', 'photo_emprunte_', 'vinted_suivi_', 'import_vinted_', 'vrm_favoris_reglages_', 'vrm_relances_', 'moderation_vinted_']);
export const PREFIXE_BROUILLON = 'vinted_brouillon_';

// Les cartes de `main` rangées par compte (clé = uid, ou tableau d'uids).
export const CARTES_PAR_COMPTE = Object.freeze(['vinted_account_emails', 'vinted_account_phones', 'vrm_roles_comptes', 'vinted_accounts_hidden', 'vrm_annonces_retirees', 'vrm_messages_retires', 'vrm_comptes_bloques']);
export const CARTE_NOMS = 'vinted_account_labels';

// La ligne appartient-elle à CE compte ? (préfixe exact ; `u` : le `data->>uid` lu, pour un brouillon)
export function ligneDuCompte(id, uid, u = null) {
  const s = String(id == null ? '' : id), c = String(uid == null ? '' : uid).trim();
  if (!estUid(c)) return false;
  if (PREFIXES_SOUS.some((p) => s.startsWith(`${p}${c}_`))) return true;
  if (LIGNES_SEULES.some((p) => s === `${p}${c}`)) return true;
  if (s.startsWith(PREFIXE_BROUILLON) && u != null && String(u) === c) return true;
  return false;
}

// La famille d'une ligne du compte (ce que la feuille compte et ce qui peut être gardé).
//   ventes · achats · versements  ⇒ la compta (gardée par défaut)
//   annonces · messages · bordereaux · suivis · reglages · traces ⇒ effacées
export function familleDe(id, uid, u = null) {
  if (!ligneDuCompte(id, uid, u)) return null;
  const s = String(id), c = String(uid).trim();
  if (s.startsWith(`coffre_${c}_`) || s.startsWith(`courbes_annonces_${c}_`) || s.startsWith(PREFIXE_BROUILLON)) return 'annonces';
  if (s.startsWith(`favoris_reponses_${c}_`) || s === `vrm_favoris_reglages_${c}` || s === `vrm_relances_${c}` || s === `vrm_frein_relais_${c}`) return 'reglages';
  if (s === `vinted_suivi_${c}`) return 'suivis';
  if (!s.startsWith(`harvest_${c}_`)) return 'traces';
  const r = s.slice(`harvest_${c}_`.length);
  if (/^(orders_sold$|txn_|transaction)/.test(r)) return 'ventes';
  if (/^(orders_purchased$|orders_bought$|receipt_)/.test(r)) return 'achats';
  if (/^(billing$|releve_|versement_|forme_releve$)/.test(r)) return 'versements';
  if (/^(listings$|enligne$|item_|supprimees$)/.test(r)) return 'annonces';
  if (/^(conv_|inbox$|notifications$|favoris_archive$|feedbacks$)/.test(r)) return 'messages';
  if (/^label_/.test(r)) return 'bordereaux';
  if (/^(suivi_|retour_|ship_|litige_|pickup_points$|complaints$)/.test(r)) return 'suivis';
  return 'traces';
}
export const FAMILLES_COMPTA = Object.freeze(['ventes', 'achats', 'versements']);
export const estLigneCompta = (id, uid, u = null) => FAMILLES_COMPTA.includes(familleDe(id, uid, u));
// Ce que CETTE suppression efface (la compta gardée ou non).
export const aEffacer = (l, uid, garderCompta) => !!l && ligneDuCompte(l.id, uid, l.u) && !(garderCompta && estLigneCompta(l.id, uid, l.u));
// Ce qui RESTE à effacer : une ligne encore là et pas déjà vidée (`{supprime:true}`, le chemin de repli).
export const resteAEffacer = (l, uid, garderCompta) => aEffacer(l, uid, garderCompta) && !l.vide;

// ── LES LECTURES (toutes rendues par `lire(requete)` : un tableau, ou `null` = pas su) ──
// Le motif LIKE est ÉCHAPPÉ (`_`, `%`, `\`) ; chaque id rendu est revérifié en entier.
export const echapperLike = (t) => String(t).replace(/[\\%_]/g, (c) => '\\' + c);
export const SELECT_INVENTAIRE = 'id,n:data->>nItems,u:data->>uid,sup:data->>supprime';
export function requetesInventaire(uid) {
  const c = String(uid).trim();
  const enc = (x) => encodeURIComponent(x);
  return [
    ...PREFIXES_SOUS.map((p) => `id=like.${enc(echapperLike(`${p}${c}_`))}*&select=${SELECT_INVENTAIRE}`),
    `id=in.(${LIGNES_SEULES.map((p) => enc(`"${p}${c}"`)).join(',')})&select=${SELECT_INVENTAIRE}`,
    `id=like.${enc(echapperLike(PREFIXE_BROUILLON))}*&select=${SELECT_INVENTAIRE}`,
  ];
}

// L'inventaire d'un compte : { lignes:[{id,famille,n,u}], comptes:{…} } ou `null` (une lecture ratée).
export async function inventaireCompte(uid, lire) {
  if (!estUid(uid)) return null;
  const vus = new Map();
  for (const q of requetesInventaire(uid)) {
    let rows; try { rows = await lire(q); } catch (_) { rows = null; }
    if (!Array.isArray(rows)) return null;
    for (const r of rows) {
      if (!r || r.id == null) continue;
      const id = String(r.id);
      if (!ligneDuCompte(id, uid, r.u)) continue;
      vus.set(id, { id, famille: familleDe(id, uid, r.u), n: r.n, u: r.u == null ? null : String(r.u), vide: String(r.sup) === 'true' });
    }
  }
  const lignes = [...vus.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return { lignes, comptes: compter(lignes, uid) };
}

// Les nombres de la feuille. `null` = pas su (« — »), jamais 0 inventé.
const nItems = (lignes, id) => { const l = lignes.find((x) => x.id === id); if (!l) return 0; const n = Number(l.n); return l.n != null && l.n !== '' && Number.isFinite(n) && n >= 0 ? n : null; };
export function compter(lignes, uid) {
  const c = String(uid).trim();
  const par = (f) => lignes.filter((l) => l.famille === f).length;
  const re = (rx) => lignes.filter((l) => rx.test(l.id)).length;
  return {
    lignes: lignes.length,
    ventes: nItems(lignes, `harvest_${c}_orders_sold`),
    achats: nItems(lignes, `harvest_${c}_orders_purchased`),
    annonces: nItems(lignes, `harvest_${c}_listings`),
    archivees: re(new RegExp(`^coffre_${c}_`)),
    brouillons: lignes.filter((l) => l.id.startsWith(PREFIXE_BROUILLON)).length,
    conversations: re(new RegExp(`^harvest_${c}_conv_`)),
    bordereaux: re(new RegExp(`^harvest_${c}_label_\\d`)),
    versements: par('versements'),
    compta: lignes.filter((l) => FAMILLES_COMPTA.includes(l.famille)).length,
  };
}

// ── L'EXCLUSION (vrm_blocked_accounts) ─────────────────────────────────────
// Ajoute le compte (uid + login) et note ce qui est GARDÉ (`conserver[uid].compta`) :
// la purge du démarrage (App.jsx `purgerComptesSupprimes`) ne vide jamais ces lignes.
export function avecExclusion(noire, uid, login, garderCompta, at) {
  const cur = noire && typeof noire === 'object' && !Array.isArray(noire) ? noire : {};
  const uids = Array.isArray(cur.uids) ? cur.uids.map(String) : [];
  const logins = Array.isArray(cur.logins) ? cur.logins.map(String) : [];
  const c = String(uid).trim();
  if (!uids.includes(c)) uids.push(c);
  if (login && !logins.includes(String(login))) logins.push(String(login));
  const conserver = { ...(cur.conserver && typeof cur.conserver === 'object' ? cur.conserver : {}) };
  conserver[c] = { compta: !!garderCompta, at };
  return { ...cur, uids, logins, conserver, note: 'tout supprimé depuis l\'app' };
}
export const comptaConservee = (noire, uid) => !!(noire && noire.conserver && noire.conserver[String(uid)] && noire.conserver[String(uid)].compta);

// ── LES CARTES PARTAGÉES (main) ────────────────────────────────────────────
// Retire CE compte d'une carte (clé = uid) ou d'un tableau d'uids ; rien d'autre ne bouge.
export function sansCompte(valeur, uid) {
  const c = String(uid).trim();
  if (Array.isArray(valeur)) { const v = valeur.filter((x) => String(x) !== c); return { valeur: v, change: v.length !== valeur.length }; }
  if (valeur && typeof valeur === 'object' && Object.prototype.hasOwnProperty.call(valeur, c)) { const v = { ...valeur }; delete v[c]; return { valeur: v, change: true }; }
  return { valeur, change: false };
}
export const cartesANettoyer = (garderCompta) => (garderCompta ? [...CARTES_PAR_COMPTE] : [...CARTES_PAR_COMPTE, CARTE_NOMS]);

// ── LA SUPPRESSION ─────────────────────────────────────────────────────────
// api = {
//   lire(requete)          → lignes | null      (toutes les pages, sans le filtre des comptes supprimés)
//   lireNoire()            → data | null        (vrm_blocked_accounts ; {} si la ligne n'existe pas)
//   ecrireNoire(data)      → bool
//   supprimer(ids)         → ids effacés | null (DELETE … return=representation)
//   vider(ids, uid)        → bool  (repli : la ligne VIDÉE `{supprime:true}` si la base n'a pas effacé — facultatif)
//   supprimerCompte(uid)   → bool               (vinted_accounts)
//   nettoyerCartes(uid, cles) → bool
// }
export const LOT_SUPPRESSION = 100;
export async function toutSupprimerCompte({ uid, login = '', garderCompta = true, api, at = new Date().toISOString() }) {
  const c = String(uid == null ? '' : uid).trim();
  const res = { ok: false, etape: '', exclu: false, effacees: 0, gardees: 0, restantes: null, compte: false, cartes: false };
  if (!estUid(c) || !api) { res.etape = 'compte'; return res; }
  // 1. Écarter d'abord.
  let noire; try { noire = await api.lireNoire(); } catch (_) { noire = null; }
  if (noire == null) { res.etape = 'exclusion'; return res; }
  let ecrit = false; try { ecrit = !!(await api.ecrireNoire(avecExclusion(noire, c, login, garderCompta, at))); } catch (_) { ecrit = false; }
  if (!ecrit) { res.etape = 'exclusion'; return res; }
  res.exclu = true;
  // 2. Inventaire.
  const inv = await inventaireCompte(c, api.lire);
  if (!inv) { res.etape = 'lecture'; return res; }
  const cibles = inv.lignes.filter((l) => resteAEffacer(l, c, garderCompta)).map((l) => l.id);
  res.gardees = inv.lignes.filter((l) => !aEffacer(l, c, garderCompta)).length;
  // 3. Effacer par lots ; seuls les ids que la base REND comme effacés comptent.
  const effaces = new Set();
  let lotRate = false;
  for (let i = 0; i < cibles.length; i += LOT_SUPPRESSION) {
    const lot = cibles.slice(i, i + LOT_SUPPRESSION);
    let r; try { r = await api.supprimer(lot); } catch (_) { r = null; }
    if (!Array.isArray(r)) { lotRate = true; continue; }
    const demande = new Set(lot);
    for (const id of r) if (demande.has(String(id))) effaces.add(String(id));
  }
  // Repli : ce que la base n'a pas effacé (droit DELETE absent, « 200 sans ligne ») est VIDÉ — le contenu part,
  // il ne reste que `{ supprime: true, uid, purgedAt }` (le chemin historique de deleteVintedAccount).
  const pasParties = cibles.filter((id) => !effaces.has(id));
  if (pasParties.length && typeof api.vider === 'function') {
    for (let i = 0; i < pasParties.length; i += LOT_SUPPRESSION) {
      const lot = pasParties.slice(i, i + LOT_SUPPRESSION);
      let ok = false; try { ok = !!(await api.vider(lot, c)); } catch (_) { ok = false; }
      if (ok) lot.forEach((id) => effaces.add(id)); else lotRate = true;
    }
  } else if (pasParties.length) lotRate = true;
  if (effaces.size === cibles.length) lotRate = false;
  res.effacees = effaces.size;
  // 4. Le compte (jetons) et les cartes de `main`.
  try { res.compte = !!(await api.supprimerCompte(c)); } catch (_) { res.compte = false; }
  try { res.cartes = !!(await api.nettoyerCartes(c, cartesANettoyer(garderCompta))); } catch (_) { res.cartes = false; }
  // 5. Relire : ce qui reste est nommé.
  const apres = await inventaireCompte(c, api.lire);
  res.restantes = apres ? apres.lignes.filter((l) => resteAEffacer(l, c, garderCompta)).length : null;
  res.ok = !lotRate && res.restantes === 0 && res.compte && res.cartes;
  res.etape = res.ok ? 'fini' : res.restantes == null ? 'verification' : res.restantes > 0 || lotRate ? 'effacement' : !res.compte ? 'compte' : 'cartes';
  return res;
}

// Le nom tapé confirme-t-il CE compte ? (espaces et casse ignorés ; vide ⇒ non)
export const nomConfirme = (tape, nom) => {
  const n = (x) => String(x == null ? '' : x).trim().replace(/\s+/g, ' ').toLocaleLowerCase('fr');
  return !!n(nom) && n(tape) === n(nom);
};
