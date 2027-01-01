// L'IA, DITE PARTOUT PAREIL (27 déc., Julien : « on ne sait pas trop ce que l'IA fait… il faut vraiment qu'on soit au courant de tout »).
// Règles pures, sans écran ni réseau : ce qu'elle fait à CHAQUE endroit, si elle ENVOIE seule ou PROPOSE, et QUELLE IA travaille.
// L'app les dessine par src/ia/IaClair.jsx, l'extension par vrm-ui.js (`iaClair`) : ce bloc y est recopié mot pour mot
// (node scripts/audit-v18-ia-clair.cjs --recopie). Les phrases : src/i18n/langues/*/iaClair.js, recopiées de la même façon.
// Aucun nombre d'offre ici : le compteur et son total viennent du serveur (`etatEnLigne` → { utilise, total }).
// <ia-clair-regle>
// `compte` : le compteur que cet endroit use ('reponses' | 'annonces' | '' = aucun) ; `seule` : elle peut envoyer sans lui.
export const LIEUX_IA = Object.freeze({
  reponses: { compte: 'reponses', seule: true }, offres: { compte: 'reponses', seule: true }, favoris: { compte: 'reponses', seule: true }, relances: { compte: 'reponses', seule: true },
  absence: { compte: '', seule: true }, proposer: { compte: 'reponses', seule: false }, annonce: { compte: 'annonces', seule: false }, texte: { compte: 'annonces', seule: false }, vrac: { compte: 'annonces', seule: false },
  prix: { compte: 'annonces', seule: false }, reecriture: { compte: 'annonces', seule: false }, email: { compte: '', seule: false } });
// Ce qui se passe quand elle a fini d'écrire : elle envoie (une annonce : elle est publiée), elle propose, elle essaie (rien ne part), ou elle est éteinte.
export const modeIa = (lieu, { actif = null, essai = false, seule = null } = {}) => (actif === false ? 'eteinte' : essai ? 'essai' : (seule === null ? !!(LIEUX_IA[lieu] || {}).seule : seule) ? ((LIEUX_IA[lieu] || {}).compte === 'annonces' ? 'publie' : 'seule') : 'propose');
// QUELLE IA, dans l'ordre du vrai choix (Chrome prêt ⇒ Chrome ; sinon celle de VRM ; sinon aucune). `chrome` : 'disponible' = prête sur cet
// appareil. `etat` : la réponse du serveur ({ actif, branche, offertes, illimite, reponses, annonces }) ; null = pas lue. `hors` : pas dans
// son offre. Rend { k, u, t } : k = la phrase (`iaC.moteur.<k>`), u = déjà faites ce mois-ci, t = le total. Pas su ⇒ 'passu', jamais « gratuite ».
export function moteurIa({ lieu = '', chrome = '', etat = null, hors = false } = {}) {
  const c = (LIEUX_IA[lieu] || {}).compte, q = etat && typeof etat === 'object' && c ? etat[c] : null;
  const su = !!q && Number.isInteger(q.utilise) && Number.isInteger(q.total) && q.total > 0, u = su ? Math.min(q.utilise, q.total) : null, t = su ? q.total : null;
  if (lieu === 'absence') return { k: 'sans', u: null, t: null };
  if (hors) return { k: 'hors', u: null, t: null };
  const pret = chrome === 'disponible' || chrome === 'pret' || chrome === 'available';
  if (etat && etat.offertes === true) return !su ? { k: 'passu', u, t } : u >= t ? { k: 'finies', u, t } : { k: pret ? 'chromeN' : etat.actif === true && etat.branche === true ? 'vrmN' : 'absente', u, t };
  if (pret) return { k: 'chrome', u: null, t: null };
  if (!etat) return { k: 'passu', u: null, t: null };
  if (etat.actif !== true || etat.branche !== true) return { k: 'absente', u: null, t: null };
  if (etat.illimite === true) return { k: 'vrm', u: null, t: null };
  return !su ? { k: 'passu', u, t } : { k: u >= t ? 'finies' : 'vrmN', u, t };
}
// Ce qui reste ce mois-ci, par compteur : [{ quoi, u, t, reste }] ; null = pas su ; [] = rien de compté (l'IA de Chrome, sans compteur).
export function resteIa(etat) {
  if (!etat || etat.ok === false) return null; if (etat.illimite === true) return [];
  return ['reponses', 'annonces'].map((k) => ({ quoi: k, u: etat[k] && etat[k].utilise, t: etat[k] && etat[k].total })).filter((x) => Number.isInteger(x.u) && Number.isInteger(x.t) && x.t > 0).map((x) => ({ quoi: x.quoi, u: Math.min(x.u, x.t), t: x.t, reste: Math.max(0, x.t - x.u) }));
}
// Les décisions de l'IA qui répond (journal du fond), rangées : ce qui va partir, et ce qui l'attend, lui. Un essai n'est ni l'un ni l'autre.
export function rangerDecisionsIa(l, maintenant, joursMax = 2) {
  const d = (Array.isArray(l) ? l : []).filter((x) => x && !x.essai), jeune = (x) => Number(x.at) > maintenant - joursMax * 864e5;
  // (29 déc., revue messages) la règle d'Activité : un envoi « en vol » depuis plus de 10 min n'est plus « va partir », il est à vérifier.
  const vole = (x) => x.etat === 'envol' && maintenant - (Number(x.envolAt) || Number(x.at) || 0) > 600000;
  return { prevues: d.filter((x) => (x.etat === 'prevu' || x.etat === 'attente' || (x.etat === 'envol' && !vole(x))) && jeune(x)).sort((a, b) => (Number(a.du) || 9e15) - (Number(b.du) || 9e15)),
    atoi: d.filter((x) => (x.etat === 'au_vendeur' || x.etat === 'refuse' || x.etat === 'incertain' || vole(x) || (x.etat === 'saute' && x.raison === 'role_pas_su')) && jeune(x)).sort((a, b) => Number(b.at) - Number(a.at)) };
}
// POURQUOI elle t'a laissé la main, ou n'a rien écrit : un code du fond ⇒ une phrase (`iaC.r.<k>`) et quoi faire. Inconnu ⇒ 'autre'.
export function raisonIa(x) {
  const r = String((x && (x.raison || x.attend || x.fin)) || ''), m = String((x && x.manque) || '');
  if (x && x.etat === 'incertain') return 'incertain'; if (m || /^(info_absente|info_manquante|photos|authenticite|mesures)$/.test(r)) return 'manque';
  if (/^risque_/.test(r)) return 'risque'; if (/^filtre_|texte_interdit|ia_forme/.test(r)) return 'passur'; if (/^(sans_plancher|prix_inconnu|plancher_inconnu)$/.test(r)) return 'sansmini';
  if (/^(paliers_epuises|dernier_prix_dit|sous_plancher|deux_refus|tours|sous_bas|proposition_pas_confirmee)$/.test(r)) return 'prix'; if (/^(ia_absente|ia_injoignable)$/.test(r)) return 'iaabsente'; if (r === 'ia_quota') return 'quota';
  if (/^(fil_pas_relu|garde|trop_vieux|plafond|jour|type|rodage)$/.test(r)) return 'troptard'; if (/^eviter_/.test(r)) return 'eviter'; if (r === 'dispo_pas_prouvee' || r === 'annonce_pas_lue') return 'dispo';
  if (/^pas_de_question/.test(r)) return 'question';   // (30 déc.) <besoin-reponse-regle> : l'acheteur n'a rien demandé ⇒ rien n'est parti
  if (r === 'role_pas_su') return 'role';   // v18 (28 déc.) pas su si la conversation est SA vente (<ra-role-regle>) : aucune réponse
  if (r === 'lot') return 'lot'; if (r === 'vinted_refuse' || (x && x.etat === 'refuse')) return 'refus'; return 'autre';
}
// </ia-clair-regle>
