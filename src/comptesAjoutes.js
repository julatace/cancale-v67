// ═══════════════════════════════════════════════════════════════════════════
// LES COMPTES AJOUTÉS À LA MAIN (2 déc., lot ajout-compte) — module PUR, exécuté par scripts/audit-ajout-compte.cjs
// ═══════════════════════════════════════════════════════════════════════════
// Julien (2 déc., capture de l'écran « Comptes » de Kops) : « Je veux que les comptes soient ajoutés à VRM même s'ils
// ne sont pas connectés à Vinted. » Il colle le lien de son profil (ou tape son pseudo) ; le compte apparaît TOUT DE
// SUITE dans « Mes comptes », « Pas encore connecté », et passe « Connecté » dès que l'extension voit CE compte
// (même identifiant) — sans geste de plus.
//
// L'IDENTITÉ (CLAUDE.md §5) : l'identifiant, jamais le pseudo seul.
//   · Vinted : `vinted.fr/member/123456-pseudo` ⇒ 123456 (le `vinted_user_id`, celui de la table `vinted_accounts`
//     et de `https://www.vinted.fr/member/{uid}`). C'est le SEUL lien d'où VRM tire une identité : sa forme est
//     celle que l'app construit elle-même. Le pseudo du lien est gardé comme NOM affiché (lu dans le lien, jamais
//     deviné) ; il ne sert jamais à relier.
//   · Un pseudo tapé seul (ou un lien Leboncoin, eBay, Vestiaire, dont VRM n'a jamais VU que l'identifiant de leur
//     lien est celui que l'extension relève) ⇒ le compte est ajouté « à confirmer » : il n'est relié à un compte
//     vu par l'extension que par SON toucher (« C'est ce compte »), jamais par ressemblance du pseudo — même un
//     pseudo identique au caractère près ne relie rien tout seul.
//   · Un nombre tapé seul n'est PAS une identité (un pseudo peut être fait de chiffres) : « à confirmer ».
//   · AUCUN mot de passe n'est demandé, jamais : il n'y a pas de champ pour, et un texte qui en a l'air est refusé
//     sans être gardé (`motDePasseProbable`).
//
// LA LIGNE `vrm_comptes_ajoutes` (à SON nom, par `withOwner`, comparer-et-échanger sur `data.rev`, src/ligneCas.js) :
//   { v: 1, rev, comptes: [{ site, id, pseudo, lien, at }] }   — liste blanche (`entreeAjout`), 200 au plus.
//   · `id`    l'identifiant tiré du lien (Vinted), ou posé par SON toucher « C'est ce compte » ; sinon null ;
//   · `pseudo` le nom affiché (lu dans le lien ou tapé), jamais une identité ;
//   · `lien`  le lien nettoyé (sans requête ni fragment), seulement s'il était sur le domaine du site ;
//   · `at`    l'heure de l'ajout (ms).
// Une lecture ratée n'écrit RIEN (§5) : c'est `modifierLigne` qui relit avant d'écrire, et `ajouter`/`retirer` ici
// rendent `undefined` quand il n'y a rien à écrire. L'extension n'écrit jamais cette ligne ; la ligne `main` n'est
// jamais touchée. Retirer un compte ajouté ne supprime RIEN chez Vinted ni dans les données déjà lues.
//
// LE STATUT d'une rangée de « Mes comptes » (`listeComptes`) :
//   · 'connecte'  le compte est VU par l'extension (table `vinted_accounts`, comptes lus des autres sites, ou le
//                 compte de l'onglet de CETTE extension connectée à CE compte VRM), même identifiant ;
//   · 'attente'   ajouté, pas encore vu (« Pas encore connecté ») ; « à confirmer » s'il n'a pas d'identifiant ;
//   · 'averifier' pas su : la liste de ce site n'a pas pu être lue (« pas su » ne vaut pas « pas connecté »), ou
//                 l'état du compte connu est « pas su ».
// Un compte ajouté ET vu est UNE rangée (même site, même identifiant) : jamais compté deux fois.
// ═══════════════════════════════════════════════════════════════════════════

export const LIGNE_COMPTES_AJOUTES = 'vrm_comptes_ajoutes';
export const SITES_AJOUT = Object.freeze(['vinted', 'leboncoin', 'ebay', 'vestiaire']);
export const MAX_AJOUTS = 200;
export const STATUTS = Object.freeze(['connecte', 'attente', 'averifier']);

const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const RE_UID = /^\d{1,20}$/;
const RE_PSEUDO = /^[\p{L}\p{N}._-]{1,40}$/u;
// Les domaines de Vinted (le même compte n'existe que sur SON pays, l'identifiant est celui du lien).
const RE_VINTED = /^(?:[a-z0-9-]+\.)*vinted\.(?:fr|be|es|it|de|nl|pl|lt|cz|sk|at|lu|pt|se|fi|dk|ro|hu|hr|gr|ie|co\.uk|com)$/i;
const DOMAINES = {
  leboncoin: /^(?:[a-z0-9-]+\.)*leboncoin\.fr$/i,
  ebay: /^(?:[a-z0-9-]+\.)*ebay\.(?:fr|com|de|it|es|co\.uk|be|nl|at|ch|ie|pl|ca|com\.au)$/i,
  vestiaire: /^(?:[a-z0-9-]+\.)*vestiairecollective\.(?:com|fr|it|de|es|co\.uk)$/i,
};

// Un texte qui ressemble à un mot de passe ou à des identifiants de connexion n'est jamais gardé : une adresse e-mail,
// « mdp », « password », un « : » entre deux mots, des espaces dans un pseudo.
export function motDePasseProbable(texte) {
  const s = String(texte == null ? '' : texte);
  return /mot\s*de\s*passe|\bmdp\b|passw(?:or)?[dt]|contrase|\bpwd\b/i.test(s) || /[^\s@]+@[^\s@]+\.[^\s@]+/.test(s) || /^[^\s/:]+:[^\s/]+$/.test(s.trim());
}

function urlDe(texte) {
  const s = String(texte || '').trim();
  if (!/[./]/.test(s) || /\s/.test(s)) return null;
  try { const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : 'https://' + s); return /^https?:$/.test(u.protocol) ? u : null; } catch (_) { return null; }
}

// LIRE CE QU'IL A COLLÉ OU TAPÉ. Rend :
//   { ok: true, site, id, pseudo, lien, aConfirmer }    — `id` seulement s'il est tiré d'un lien Vinted ;
//   { ok: false, raison: 'vide' | 'autre-site' | 'illisible' | 'secret' }.
export function lireSaisieCompte(site, texte) {
  if (!SITES_AJOUT.includes(site)) return { ok: false, raison: 'illisible' };
  const s = String(texte == null ? '' : texte).trim().slice(0, 300);
  if (!s) return { ok: false, raison: 'vide' };
  if (motDePasseProbable(s)) return { ok: false, raison: 'secret' };
  const u = urlDe(s);
  if (u) {
    const hote = u.hostname.toLowerCase();
    const bon = site === 'vinted' ? RE_VINTED.test(hote) : DOMAINES[site].test(hote);
    if (!bon) {
      const autre = RE_VINTED.test(hote) || Object.values(DOMAINES).some((r) => r.test(hote));
      return { ok: false, raison: autre ? 'autre-site' : 'illisible' };
    }
    const lien = `https://${hote}${u.pathname.replace(/\/+$/, '')}`.slice(0, 200);
    const parts = u.pathname.split('/').filter(Boolean).map((x) => { try { return decodeURIComponent(x); } catch (_) { return x; } });
    if (site === 'vinted') {
      // /member/123456-pseudo · /member/123456 · /fr/member/123456-pseudo · /member/general/… (pas une identité)
      const i = parts.findIndex((x) => /^members?$/i.test(x));
      const seg = i >= 0 ? String(parts[i + 1] || '') : '';
      const m = seg.match(/^(\d{1,20})(?:-(.+))?$/);
      if (m) {
        const pseudo = m[2] && RE_PSEUDO.test(m[2]) ? m[2] : null;
        return { ok: true, site, id: m[1], pseudo, lien, aConfirmer: false };
      }
      return { ok: false, raison: 'illisible' };
    }
    // Leboncoin, eBay, Vestiaire : le dernier morceau du chemin, gardé comme NOM affiché ; jamais une identité.
    const dernier = [...parts].reverse().find((x) => RE_PSEUDO.test(x) && !/^(?:profil|profile|usr|members?|offers|annonces|shop|str)$/i.test(x)) || null;
    if (!dernier) return { ok: false, raison: 'illisible' };
    return { ok: true, site, id: null, pseudo: dernier.replace(/\.shtml$/i, '').slice(0, 40), lien, aConfirmer: true };
  }
  if (!RE_PSEUDO.test(s)) return { ok: false, raison: 'illisible' };
  return { ok: true, site, id: null, pseudo: s, lien: null, aConfirmer: true };
}

// UNE entrée propre (liste blanche) — `null` si elle n'a pas la forme attendue.
export function entreeAjout(x) {
  const o = objet(x); if (!o) return null;
  const site = String(o.site || '');
  if (!SITES_AJOUT.includes(site)) return null;
  const id = o.id == null || o.id === '' ? null : String(o.id);
  if (id != null && !(site === 'vinted' ? RE_UID.test(id) : /^[\w:-]{1,64}$/.test(id))) return null;
  const pseudo = o.pseudo == null || o.pseudo === '' ? null : String(o.pseudo);
  if (pseudo != null && !RE_PSEUDO.test(pseudo)) return null;
  if (id == null && pseudo == null) return null;
  const lien = typeof o.lien === 'string' && /^https:\/\/[^\s]{4,200}$/.test(o.lien) ? o.lien : null;
  const at = Number(o.at);
  return { site, id, pseudo, lien, at: Number.isSafeInteger(at) && at > 0 ? at : 0 };
}
// La clé d'une entrée : son identifiant quand il y en a un, sinon son pseudo (en minuscules : la clé du registre,
// pour ne pas l'ajouter deux fois — jamais une règle de rapprochement avec un compte vu).
export const cleAjout = (e) => (e ? `${e.site}:${e.id != null ? 'id:' + e.id : 'p:' + String(e.pseudo).toLowerCase()}` : '');

export function comptesDeLigne(data) {
  const d = objet(data);
  if (!d) return [];
  const vus = new Set(), out = [];
  for (const x of Array.isArray(d.comptes) ? d.comptes : []) { const e = entreeAjout(x); const k = cleAjout(e); if (e && !vus.has(k)) { vus.add(k); out.push(e); } }
  return out.slice(0, MAX_AJOUTS);
}

// AJOUTER (la donnée relue ⇒ la donnée à écrire, ou `undefined` : déjà là, illisible ou plein).
export function ajouterCompte(data, saisie, maintenant = Date.now()) {
  if (!saisie || saisie.ok !== true) return undefined;
  const e = entreeAjout({ site: saisie.site, id: saisie.id, pseudo: saisie.pseudo, lien: saisie.lien, at: maintenant });
  if (!e) return undefined;
  const l = comptesDeLigne(data);
  const k = cleAjout(e);
  if (l.some((x) => cleAjout(x) === k)) return undefined;
  if (l.length >= MAX_AJOUTS) return undefined;
  return { v: 1, comptes: [e, ...l] };
}
// RETIRER DE VRM (sa clé) : seulement l'entrée de la ligne ; rien d'autre n'est effacé.
export function retirerCompte(data, cle) {
  const l = comptesDeLigne(data);
  const r = l.filter((x) => cleAjout(x) !== cle);
  return r.length === l.length ? undefined : { v: 1, comptes: r };
}
// « C'EST CE COMPTE » : SON toucher pose l'identifiant d'un compte vu sur une entrée « à confirmer ».
// Refusé si l'entrée a déjà un identifiant, si le site diffère, ou si une autre entrée porte déjà cet identifiant.
export function confirmerCompte(data, cle, site, id) {
  const l = comptesDeLigne(data);
  const i = l.findIndex((x) => cleAjout(x) === cle);
  if (i < 0 || l[i].id != null || l[i].site !== site) return undefined;
  const sid = String(id == null ? '' : id);
  if (!(site === 'vinted' ? RE_UID.test(sid) : /^[\w:-]{1,64}$/.test(sid))) return undefined;
  if (l.some((x) => x.site === site && x.id === sid)) return undefined;
  const n = [...l]; n[i] = { ...l[i], id: sid };
  return { v: 1, comptes: n };
}

// LES COMPTES VUS PAR L'EXTENSION, par site : `undefined` on lit · `null` pas su · [{ id, nom, etat }].
// LA LISTE DE « MES COMPTES » : les comptes vus (dans leur ordre), puis les ajoutés pas encore vus.
//   vus      : { vinted, leboncoin, vestiaire, ebay } (chacun : undefined | null | [{ id, nom, etat }]) ;
//   ajoutes  : `undefined` on lit · `null` pas su · [entrées] ;
//   masques  : Set de `site:id` — les comptes qu'il a retirés de ses totaux : ni montrés ni comptés (comme avant), et un
//              ajout qui porte leur identifiant non plus (le compte est connu, il l'a mis de côté).
// Rend [{ cle, site, id, nom, statut, etat, ajoute, aConfirmer, lien, at }].
export function listeComptes({ vus = {}, ajoutes = [], masques = null } = {}) {
  const out = [], index = new Map();
  const cache = (site, id) => !!(masques && id != null && masques.has(`${site}:${id}`));
  for (const site of SITES_AJOUT) {
    const l = vus[site];
    if (!Array.isArray(l)) continue;
    for (const c of l) {
      if (!c || c.id == null || cache(site, c.id)) continue;
      const k = `${site}:id:${c.id}`;
      if (index.has(k)) continue;
      const r = { cle: k, site, id: String(c.id), nom: String(c.nom || ''), statut: c.etat === 'passu' ? 'averifier' : 'connecte', etat: c.etat || null, ajoute: false, aConfirmer: false, lien: null, at: 0 };
      index.set(k, r); out.push(r);
    }
  }
  for (const e of Array.isArray(ajoutes) ? ajoutes : []) {
    const x = entreeAjout(e); if (!x || cache(x.site, x.id)) continue;
    // (7 déc., ext. 5.577) un compte lu sur l'outil de ses comptes d'achat : « via Kops », un compte d'ACHAT ; l'étiquette
    // seulement — il rejoint un compte vu par l'extension par le MÊME identifiant, jamais par le pseudo.
    const via = e && (e.via === 'kops' || e.via === 'vtools' || e.via === 'souk' || e.via === 'outil') ? e.via : null;   // (5.578) + « via VTools » ; (5.753) + « via Souk »
    if (x.id != null) {
      const deja = index.get(`${x.site}:id:${x.id}`);
      if (deja) { if (via) deja.via = deja.via || via; else deja.ajoute = true; deja.lien = deja.lien || x.lien; deja.at = deja.at || x.at; if (!deja.nom && x.pseudo) deja.nom = x.pseudo; continue; }
    }
    // (11 déc., revue — « atelier_b » montré deux fois) Un compte que l'outil ne montre QUE par son pseudo, alors qu'un
    // compte de la liste porte exactement ce pseudo sur le même site : sur Vinted un pseudo désigne un seul compte, on ne
    // le liste pas une seconde fois. AFFICHAGE seulement : rien n'est relié ni recopié (ni `via`, ni achats) sur l'autre
    // rangée ; deux rangées au même pseudo (ambigu) ⇒ on ne choisit pas, la rangée de l'outil reste.
    if (via && x.id == null && x.pseudo) {
      const p = String(x.pseudo).toLowerCase();
      const memes = out.filter((r) => r.site === x.site && r.id != null && String(r.nom || '').toLowerCase() === p);
      if (memes.length === 1) continue;
    }
    const k = cleAjout(x);
    if (index.has(k)) { if (via && !index.get(k).via) index.get(k).via = via; continue; }
    const liste = vus[x.site];
    const statut = Array.isArray(liste) ? 'attente' : 'averifier';   // la liste du site pas lue ⇒ pas su
    const r = { cle: k, site: x.site, id: x.id, nom: x.pseudo || (x.id ? `n° ${x.id}` : ''), statut, etat: null, ajoute: !via, aConfirmer: x.id == null && !via, lien: x.lien, at: x.at };
    if (via) { r.via = via; r.achat = true; }
    index.set(k, r); out.push(r);
  }
  return out;
}
// Les compteurs des onglets : chaque rangée est comptée UNE fois.
export function compteurs(liste) {
  const n = { tous: 0, connecte: 0, attente: 0, averifier: 0 };
  for (const r of Array.isArray(liste) ? liste : []) { n.tous++; if (n[r.statut] != null) n[r.statut]++; }
  return n;
}
// Les comptes vus qu'on peut proposer pour une entrée « à confirmer » : même site, connectés, qu'aucune autre entrée
// ajoutée ne porte déjà. Une PROPOSITION : c'est son toucher qui relie. Un pseudo égal la met en tête, sans plus.
export function propositions(entree, liste) {
  if (!entree || !entree.aConfirmer) return [];
  const p = String(entree.nom || '').toLowerCase();
  const c = (Array.isArray(liste) ? liste : []).filter((r) => r.site === entree.site && r.statut === 'connecte' && !r.ajoute);
  return c.sort((a, b) => (String(b.nom).toLowerCase() === p) - (String(a.nom).toLowerCase() === p)).slice(0, 6);
}
// HORS OFFRE : la règle existante (api/_lib/plan-regle.js `venteHorsPlan` / `venteAutreHorsPlan`), appliquée à
// l'identifiant ; un compte d'achats ou personnel n'est jamais hors offre (comptes d'achat illimités) ; sans
// identifiant (« à confirmer ») ou règle pas sue ⇒ jamais. Rien n'est supprimé : une étiquette.
export function horsOffre(r, { venteHorsPlan, venteAutreHorsPlan, regle, role = () => 'vente' } = {}) {
  if (!r || r.id == null || !regle) return false;
  if (r.via && r.statut !== 'connecte') return false;   // (7 déc.) un compte d'achat lu sur son outil : jamais hors offre
  if (r.site === 'vinted') return role(r.id) === 'vente' && !!(venteHorsPlan && venteHorsPlan(regle, r.id));
  return !!(venteAutreHorsPlan && venteAutreHorsPlan(regle, r.site, r.id));
}
