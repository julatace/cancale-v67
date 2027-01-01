// ══════════════════════════════════════════════════════════════════════════════
//  « PUBLIER SUR N SITES » DEPUIS L'ATELIER — LA RÈGLE (9 déc., lot atelier-publier ; maquettes A9, A10, A11, O3, O4)
//  Julien : « Ok pour publier sur les 3 sites d'un seul bouton depuis l'atelier, mais ça doit bien être fait. »
// ══════════════════════════════════════════════════════════════════════════════
// Module PUR (aucune lecture, aucun rendu, aucune langue) : l'écran (src/atelier/Publier.jsx) et
// scripts/audit-atelier-publier.cjs exécutent CES fonctions.
//  · LES COMPTES : un compte par site (une IDENTITÉ : uid Vinted, id Leboncoin / Vestiaire, réf. eBay) ; par défaut le premier,
//    ou celui de SA dernière fois (`vrm_atv_sites`, une commodité de CET appareil) ; il peut éteindre un site. Jamais deux comptes
//    du même site : un N° ne vit qu'une fois par site (la file refuse « déjà », l'extension refuse « N° pris »).
//  · LES CHEMINS : seulement ceux qui EXISTENT — Vinted, Leboncoin, Vestiaire par la file par site (`vrm_aussi_file`, lancée par
//    l'extension connectée qui a CE compte dans son onglet) ; eBay par son API (brouillon, frais annoncés, `programmer`).
//  · LE SUIVI (`etatSite`) : En file → En cours → « En ligne » SEULEMENT quand l'annonce est VUE (relue par identité : une annonce
//    de Vinted qui porte ce N°, l'identifiant Leboncoin / Vestiaire relié et présent dans SES annonces lues, l'ItemID rendu par
//    l'API d'eBay). « Publiée » par l'extension mais pas encore relue = « En cours · lecture », jamais « En ligne ».
//  · UN GESTE PRÉCIS quand ça bloque (`geste` : choisir · frais · ouvrir · verifier · finir · ebay), jamais une phrase vague.
//  · « Reconnue partout » seulement si TOUS les sites choisis sont « En ligne ».
export const SITES_PUB = Object.freeze(['vinted', 'leboncoin', 'ebay', 'vestiaire']);
export const CLE_SITES_ATV = 'vrm_atv_sites';
const str = (v) => String(v == null ? '' : v).trim();

// Les comptes connus ⇒ les lignes de l'écran, dans l'ordre des sites. `comptes[site]` : [{ uid, login }] (null/absent = aucun connu).
export function lignesComptes(comptes) {
  const out = [];
  for (const site of SITES_PUB) {
    const l = Array.isArray(comptes && comptes[site]) ? comptes[site] : [];
    const vus = new Set();
    for (const c of l) {
      const uid = str(c && c.uid);
      if (!uid || vus.has(uid)) continue;
      vus.add(uid);
      out.push({ site, uid, login: str(c.login) || uid, cle: site + ':' + uid });
    }
  }
  return out;
}

// Le choix par défaut : { [site]: uid } — UN compte par site (sa mémoire d'abord si ce compte est encore là ; '' = il avait
// éteint ce site), sinon le premier. `peut(site, uid)` : la porte (un compte qui ne peut pas agir n'est pas allumé d'office).
// (23 déc., navigation « comme Boursorama ») Le « + » d'un ESPACE de site prépare l'article pour CE site : le choix se réduit à lui,
// avec son compte (celui du choix d'office, sinon le premier compte qui PEUT publier, `peut`). Aucun compte qui peut ⇒ le choix d'office
// tel quel (rien n'est deviné, rien n'est caché : il coche lui-même). Une publication déjà lancée ne passe jamais par ici.
export function choixDansEspace(choix, site, lignes, peut = () => true) {
  const c = choix && typeof choix === 'object' ? choix : {};
  if (!site) return c;
  if (c[site] && peut(site, c[site])) return { [site]: c[site] };
  const l = (lignes || []).find((x) => x.site === site && peut(site, x.uid));
  return l ? { [site]: l.uid } : c;
}
export function choixParDefaut(lignes, memo = null, peut = () => true) {
  const m = memo && typeof memo === 'object' ? memo : {};
  const out = {};
  for (const site of SITES_PUB) {
    const l = (lignes || []).filter((x) => x.site === site);
    if (!l.length) continue;
    if (Object.prototype.hasOwnProperty.call(m, site) && str(m[site]) === '') continue;
    const mem = l.find((x) => x.uid === str(m[site]) && peut(site, x.uid));
    const pr = mem || l.find((x) => peut(site, x.uid));
    if (pr) out[site] = pr.uid;
  }
  return out;
}
// Toucher un compte : il devient LE compte de ce site (l'autre s'éteint) ; toucher le compte allumé éteint le site.
export function basculer(choix, site, uid) {
  const o = { ...(choix || {}) };
  if (o[site] === uid) delete o[site]; else o[site] = uid;
  return o;
}
// Ce qui se retient sur CET appareil : chaque site connu, '' s'il l'a éteint.
export function memoDuChoix(choix, lignes) {
  const o = {};
  for (const site of SITES_PUB) if ((lignes || []).some((x) => x.site === site)) o[site] = str((choix || {})[site]);
  return o;
}

// Le prix et le prix mini (centimes). La garde du prix (src/gardePrix.js) est appliquée par l'écran ; ici, la lecture.
export function centimes(v) {
  const t = str(v).replace(/\s|€/g, '').replace(',', '.');
  if (!t) return null;
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(t)) return NaN;
  const n = Math.round(Number(t) * 100);
  return n > 0 ? n : NaN;
}

// ── LE SUIVI ─────────────────────────────────────────────────────────────────────────────────────────────────────
// `site` ; `x` = { enLigne (vue par identité), tache (la tâche de la file, Vinted / Leboncoin / Vestiaire), ebay (l'état local
// de l'envoi eBay), avant (ce qui l'a retenu AVANT tout envoi : { code: 'choisir', champs } · { code: 'porte', verdict }) }.
// Rend { etat: 'enligne' | 'cours' | 'file' | 'geste' | 'arret' | 'attente', geste, champ, code, progres }.
export function etatSite(site, x = {}) {
  const v = x || {};
  // (23 déc., ext-publication) Publiée, mais RELUE autrement que ce qui devait partir (`ecarts` posés par l'extension après la
  // relecture de l'annonce par son identifiant) : le geste « vérifier », les champs nommés — même vue dans le dressing.
  { const t0 = v.tache; if (site !== 'ebay' && t0 && t0.etat === 'fait' && Array.isArray(t0.ecarts) && t0.ecarts.length) return { etat: 'geste', geste: 'verifier', code: 'ecart', ecarts: t0.ecarts.slice(0, 12).map(str) }; }
  // (23 déc., ext-publication) Leboncoin, Vestiaire : l'annonce publiée est RELUE EN LIGNE par l'extension (`relecture` sur la tâche).
  //   Pas encore relue ⇒ jamais « en ligne » (même vue dans une liste) ; relue en partie ⇒ « en ligne » et ce que le site ne montre pas.
  { const t1 = v.tache; if ((site === 'leboncoin' || site === 'vestiaire') && t1 && t1.etat === 'fait' && t1.relecture) {
    if (t1.relecture === 'attente') return { etat: 'cours', code: 'relecture' };
    if (t1.relecture === 'partiel') return { etat: 'enligne', code: 'partiel', nonRelus: (Array.isArray(t1.nonRelus) ? t1.nonRelus : []).slice(0, 12).map(str) };
    if (t1.relecture === 'ok') return { etat: 'enligne', code: 'relue' };
  } }
  if (v.enLigne === true) return { etat: 'enligne', code: 'vue' };
  const av = v.avant;
  if (av && av.code === 'choisir') return { etat: 'geste', geste: 'choisir', champ: str((av.champs || [])[0]) || 'categorie', code: 'avant' };
  if (av && av.code === 'passu') return { etat: 'geste', geste: 'relire', code: 'passu' };   // (1er janv. 2027) eBay : les champs de la catégorie pas lus ⇒ rien n'est parti, « Réessayer »
  if (av && av.code === 'porte') return { etat: 'geste', geste: 'ouvrir', code: str(av.verdict && av.verdict.raison) || 'porte' };
  if (site === 'ebay') {
    const e = v.ebay;
    if (!e) return { etat: 'attente', code: 'rien' };
    if (e.etat === 'cours') return { etat: 'cours', code: str(e.etape) || 'envoi', progres: e.progres || null };
    if (e.etat === 'en-ligne' && /^\d{6,20}$/.test(str(e.itemId))) return { etat: 'enligne', code: 'api' };   // l'ItemID rendu par l'API d'eBay
    if (e.etat === 'choisir') return { etat: 'geste', geste: 'choisir', champ: 'categorie', code: 'ebay' };
    if (e.etat === 'frais') return { etat: 'geste', geste: 'frais', code: 'frais', frais: typeof e.fees === 'number' ? e.fees : null };
    if (e.etat === 'manque') return { etat: 'geste', geste: 'ebay', code: 'manque' };
    if (e.etat === 'incertain') return { etat: 'geste', geste: 'verifier', code: 'incertain' };
    return { etat: 'arret', geste: 'ebay', code: 'refus' };
  }
  const t = v.tache;
  if (!t) return { etat: 'attente', code: 'rien' };
  // (15 déc., publier-prepare-robot) Enregistrée « pour plus tard » : elle attend SON accord au robot (`plustard`), puis, accordée,
  // son tour dans l'onglet du site (`accord`). Une tâche sans `attendre` (envoyée extension allumée) part seule : extension éteinte
  // depuis ⇒ « en file » (elle repart à l'allumage, comme avant).
  if (t.etat === 'attente' && t.prog) return { etat: 'file', code: 'programmee' };   // (22 déc.) programmée : SON heure
  if (t.etat === 'attente' && t.attendre === true) return { etat: 'file', code: Number(t.confirme) > 0 ? 'accord' : 'plustard' };
  if (t.etat === 'attente') return { etat: 'file', code: v.plusTard ? 'eteinte' : str(t.raison) ? 'attend' : 'file' };   // (14 déc.) plusTard : la porte refuse MAINTENANT (extension éteinte) — la tâche attend l'allumage
  if (t.etat === 'en-cours') return { etat: 'cours', code: 'envoi' };
  // (15 déc.) « Brouillon d'abord » : rangé en brouillon sur Vinted, il attend SON « Mettre en ligne » ; touché ⇒ en cours.
  if (t.etat === 'brouillon') {
    const touche = Number(t.enLigne) > 0 && (Number(t.enLigne) > Number(t.enLignePris || 0) || (Number(t.enLignePris) >= Number(t.enLigne) && !str(t.raison)));
    return touche ? { etat: 'cours', code: 'enligne' } : { etat: 'geste', geste: 'enligne', code: 'brouillon', lien: /^https:\/\/www\.vinted\.fr\/items\/\d{4,15}\/edit$/.test(str(t.lien)) ? str(t.lien) : '' };
  }
  if (t.etat === 'fait') return { etat: 'cours', code: 'lecture' };          // publiée : « En ligne » seulement relue
  if (t.etat === 'a-choisir') { const q = (Array.isArray(t.questions) ? t.questions : [])[0]; return { etat: 'geste', geste: 'choisir', champ: str(q && q.champ) || 'categorie', code: 'a-choisir' }; }
  if (t.etat === 'pas-su') return { etat: 'geste', geste: 'verifier', code: 'pas-su' };
  if (t.etat === 'annule' && t.code === 'lui') return { etat: 'attente', code: 'annule' };   // (14 déc.) SON « Annuler » : rien n'est parti, rien n'est dit « vendue »
  if (t.etat === 'annule') return { etat: 'arret', code: 'vendue' };
  if (t.etat === 'arrete' && t.code === 'brouillon-arret') return { etat: 'geste', geste: 'finir', code: 'brouillon' };
  return { etat: 'arret', geste: 'remettre', code: str(t.code) || 'arrete' };
}
// « k sur N » : k = les sites VUS en ligne, N = les sites choisis.
export function compteEnLigne(choisis, etats) {
  const l = (choisis || []).filter((s) => SITES_PUB.includes(s));
  return { k: l.filter((s) => etats && etats[s] && etats[s].etat === 'enligne').length, n: l.length, gestes: l.filter((s) => etats && etats[s] && etats[s].etat === 'geste').length };
}
// « Reconnue partout » : vrai SEULEMENT si chaque site choisi est vu en ligne (aucun choisi ⇒ faux).
export function reconnuePartout(choisis, etats) {
  const c = compteEnLigne(choisis, etats);
  return c.n > 0 && c.k === c.n;
}

// Ce qui doit partir par la file : une demande par site choisi (Vinted, Leboncoin, Vestiaire), sauf ceux qui ont déjà une tâche
// ACTIVE pour ce N° (jamais deux : la file le refuserait) ou qu'un champ retient AVANT. `taches` : { 'site:N°': tâche }.
const ACTIVES = ['attente', 'en-cours', 'fait', 'pas-su'];
// (15 déc.) `attendre` : { [site]: true } — enregistrée pour plus tard (extension éteinte) ⇒ elle attend SON accord au robot.
export function demandesFile({ fiche, choix, taches = {}, avant = {}, cle, reponses = {}, attendre = {} }) {
  const f = fiche || {};
  const out = [];
  for (const site of ['vinted', 'leboncoin', 'vestiaire']) {
    if (!choix || !choix[site]) continue;
    if (avant[site]) continue;
    const t = taches[site + ':' + cle(f.numero)];
    if (t && ACTIVES.includes(t.etat)) continue;
    out.push({ site, brouillon: str(f.id), numero: str(f.numero), compte: str(choix[site]), reponses: { ...((t && t.reponses) || {}), ...((reponses && reponses[site]) || {}) }, pct: 0, ...(attendre && attendre[site] ? { attendre: true } : {}) });
  }
  return out;
}

// « En ligne » VU, site par site, par IDENTITÉ seulement (jamais un titre) :
//  · Vinted : l'identifiant d'une annonce qui porte CE N° (rendu par le dépôt à la tâche, ou `vinted_annonce_numeros`) est dans
//    la dernière lecture « en ligne » du dressing de ce compte (`harvest_{uid}_enligne.ids`) — un BROUILLON lié au N° ne compte pas ;
//  · Leboncoin / Vestiaire : l'identifiant relié à la fiche (`lienLbc.adId` / `lienVc.productId`) est dans SES annonces lues ;
//  · eBay : une annonce eBay lue portant le SKU de CE N° (l'ItemID rendu par l'API se juge dans `etatSite`).
// `lu` : { vinted: Set ids en ligne | null, numerosVinted: { [id]: { numero } }, leboncoin: Set | null, vestiaire: Set | null,
//          ebay: Set N° | null } ; `idVinted` : l'identifiant rendu à la tâche Vinted (s'il y en a un).
export function vusEnLigne(fiche, lu = {}, cle, idVinted = '') {
  const f = fiche || {}, k = cle(f.numero);
  const dans = (s, v) => s instanceof Set && str(v) !== '' && s.has(str(v));
  const idsN = Object.entries((lu && lu.numerosVinted) || {}).filter(([, e]) => e && k && cle(e.numero) === k).map(([id]) => id);
  return {
    vinted: !!k && (dans(lu.vinted, idVinted) || idsN.some((id) => dans(lu.vinted, id))),
    leboncoin: !!(f.lienLbc && dans(lu.leboncoin, f.lienLbc.adId)),
    vestiaire: !!(f.lienVc && dans(lu.vestiaire, f.lienVc.productId)),
    ebay: !!k && dans(lu.ebay, k),
  };
}

// ── « ENREGISTRER POUR PLUS TARD » (14 déc., lot publier-article) ───────────────────────────────────────────────────
// Julien : « Il suffit de dire : l'extension n'est pas allumée mais je peux enregistrer ça si tu le veux. » — un compte que
// la porte refuse pour une raison PASSAGÈRE (extension absente, onglet pas ouvert, autre compte dans l'onglet, version à
// mettre à jour, pause, lecture en cours) reste CHOISISSABLE : sa tâche entre dans la file `vrm_aussi_file` (synchronisée, en
// base) et l'extension la lance SEULE quand CE compte est ouvert — ses gardes à elle (compte de l'onglet, 50/h, une requête à
// la fois, pause 429/403) s'appliquent à ce moment-là, rien n'est contourné. JAMAIS « plus tard » : eBay (son API, pas
// l'extension), un compte qui n'est pas une identité, « Tout arrêter » posé par lui, un compte Vinted restreint / suspendu /
// banni (Vinted l'interdit), un geste inconnu.
const PASSAGERES = /^(aucune|pas-ouvert|autre-compte|ici-absente|ici-seulement|nav-[a-z-]+|retard|version-passu|depassee|captcha|pause|session|lecture|passu)$/;
export function plusTardPossible(site, v) {
  if (!v || v.ok || site === 'ebay' || !SITES_PUB.includes(site)) return false;
  return PASSAGERES.test(str(v.raison));
}
// Le verdict d'un compte pour « Où vendre » : 'ok' (part maintenant) · 'plustard' (enregistré, part à l'allumage) · '' (non).
export function modeCompte(site, v) { return v && v.ok ? 'ok' : plusTardPossible(site, v) ? 'plustard' : ''; }
// Le bouton plein : « Publier » si au moins un site part maintenant, « Enregistrer pour plus tard » si TOUS attendent l'extension.
export function libellePublier(choisis, modes) {
  const l = (choisis || []).filter((s) => SITES_PUB.includes(s));
  if (!l.length) return { cle: 'rien', n: 0, plusTard: 0 };
  const pt = l.filter((s) => modes && modes[s] === 'plustard').length;
  return { cle: pt === l.length ? 'plustard' : 'publier', n: l.length, plusTard: pt };
}
// Une tâche de la file qu'il peut encore ANNULER : rien n'est parti (en attente, ou un champ à choisir). En cours / faite : trop tard.
export const annulable = (t) => !!t && (t.etat === 'attente' || t.etat === 'a-choisir');
// Le lien de l'annonce EN LIGNE (vue par identité) : rendu par le site à la tâche, sinon bâti de SON identifiant. Jamais deviné.
// (29 déc., revue) eBay : `marcheEbay` = le marché du COMPTE (eBay.co.uk, .de…, api/_lib/ebay-marches-table.js) ; absent ⇒ ebay.fr.
export function lienAnnonce(site, { tache = null, ebay = null, fiche = null, idVinted = '', marcheEbay = null } = {}) {
  const t = tache || {};
  if (site === 'ebay') { const id = str(ebay && ebay.itemId); return /^\d{6,20}$/.test(id) ? 'https://' + ((marcheEbay && /^www\.ebay\.[a-z.]{2,8}$/.test(str(marcheEbay.domaine))) ? str(marcheEbay.domaine) : 'www.ebay.fr') + '/itm/' + id : ''; }
  if (/^https:\/\/([a-z0-9-]+\.)*(vinted\.fr|leboncoin\.fr|vestiairecollective\.com)\//i.test(str(t.lien))) return str(t.lien);
  if (site === 'vinted') { const id = str(t.id) || str(idVinted); return /^\d{4,15}$/.test(id) ? 'https://www.vinted.fr/items/' + id : ''; }
  if (site === 'leboncoin') { const id = str(fiche && fiche.lienLbc && fiche.lienLbc.adId) || str(t.id); return /^\d{6,14}$/.test(id) ? 'https://www.leboncoin.fr/ad/x/' + id : ''; }
  return '';
}
// La ligne de l'article dans « À publier » (le dossier En attente) : où en est SA publication lancée, d'un mot.
// '' (pas lancée, ou rien de lu) · 'geste' (un site attend SON toucher) · 'cours' · 'file' (enregistrée, part seule) · 'publiee'.
// eBay suit son API (l'état est sur la fiche) ; les autres sites, leur tâche de la file. « Pas su » (file pas lue) ⇒ ''.
export function resumePublication(fiche, taches, cle) {
  const f = fiche || {}, p = f.atelierPub || {};
  if (!p.lance || !p.sites || typeof p.sites !== 'object') return '';
  const sites = Object.keys(p.sites).filter((s) => SITES_PUB.includes(s));
  if (!sites.length) return '';
  const etats = [];
  for (const s of sites) {
    if (p.avant && p.avant[s]) { etats.push('geste'); continue; }
    if (s === 'ebay') { const e = p.ebay || {}; etats.push(e.etat === 'en-ligne' ? 'publiee' : e.etat === 'cours' ? 'cours' : e.etat ? 'geste' : 'file'); continue; }
    if (!taches || typeof taches !== 'object') return '';
    const t = taches[s + ':' + cle(f.numero)];
    if (!t) { etats.push('file'); continue; }
    etats.push(t.etat === 'attente' && t.attendre === true && !t.prog && !(Number(t.confirme) > 0) ? 'robot' : t.etat === 'attente' ? 'file' : t.etat === 'en-cours' ? 'cours' : t.etat === 'fait' ? 'publiee' : t.etat === 'annule' && t.code === 'lui' ? 'publiee' : 'geste');
  }
  for (const k of ['geste', 'cours', 'robot', 'file']) if (etats.includes(k)) return k;   // (15 déc.) 'robot' : prêt, attend SON accord au robot
  return 'publiee';
}

// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  (21 déc., publier-refonte) LE PARCOURS GUIDÉ ET LE SUIVI EN DIRECT — Julien : « créer une publication c'est de la merde »,
//  « pas du tout guidé, accompagné ». Les règles PURES de src/atelier/PublierGuide.jsx (scripts/bancs/publier-refonte.cjs les exécute).
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// LES ÉTAPES : « Étape N sur 4 », une phrase, un bouton plein.
export const ETAPES_PUBLIER = Object.freeze(['sites', 'details', 'prix', 'verifier']);

// LA PORTE DE L'OFFRE (api/_lib/plan-regle.js `plateformeDansOffre`, la même au serveur, dans l'extension et ici) :
//   '' = permis · 'offre' = site hors de SON offre (Leboncoin, Vestiaire, eBay : Tout VRM seul) · 'compte' = compte Vinted au-delà
//   de SON offre (`horsPlan(uid)` : vrai seulement quand c'est SÛR — src/abonnement/planVentes.js `venteHorsPlanUid`).
//   `plan` : null (pas exigé / pas su côté app ⇒ tout, comme avant) · 'gratuit' · 'extension' · 'pro' · undefined (pas su ⇒ Vinted seul).
export function verrouOffre(dansOffre, plan, site, uid, horsPlan = () => false) {
  if (!SITES_PUB.includes(site)) return 'offre';
  if (typeof dansOffre === 'function' && !dansOffre(plan, site)) return 'offre';
  if (site === 'vinted' && typeof horsPlan === 'function' && horsPlan(uid) === true) return 'compte';
  return '';
}
// Le choix SANS ce que l'offre ferme : ce qui part. Un site verrouillé n'entre JAMAIS dans une demande (ni maintenant ni « plus tard »).
export function choixPermis(choix, verrou) {
  const o = {};
  for (const [site, uid] of Object.entries(choix || {})) if (uid && !(typeof verrou === 'function' && verrou(site, uid))) o[site] = uid;
  return o;
}

// LA FRISE D'UN SITE : Envoyé → Photos envoyées → Brouillon → En ligne. Chaque pas : 'fait' · 'cours' · 'attente' · 'erreur'.
//   · « Photos » et « Brouillon » sont faits sur la PREUVE rendue par l'extension (`tache.etapes`, posée au moment exact par le fond,
//     ext. 5.750 `publierfrise`) — ou impliqués par une issue qui les exige (un brouillon rangé, une annonce publiée) ;
//   · « En ligne » est fait SEULEMENT si l'annonce est RELUE (`enLigne`, `vusEnLigne` : le dressing, SES annonces lues, l'ItemID
//     rendu par l'API d'eBay). Publiée mais pas relue ⇒ « En ligne » reste « en cours » (« relecture… »), jamais coché.
export const PAS_FRISE = Object.freeze(['envoi', 'photos', 'brouillon', 'enligne']);
export function friseSite(site, { etat = null, tache = null, ebay = null, enLigne = false } = {}) {
  const e = etat || {};
  const t = tache || {};
  const et = t.etapes && typeof t.etapes === 'object' ? t.etapes : {};
  const out = { envoi: 'attente', photos: 'attente', brouillon: 'attente', enligne: 'attente' };
  const jusqua = (k, v) => { for (const p of PAS_FRISE) { if (p === k) { out[p] = v; break; } out[p] = 'fait'; } };
  if (enLigne === true) { for (const p of PAS_FRISE) out[p] = 'fait'; return out; }
  if (site === 'ebay') {
    const b = ebay || {};
    if (b.etat === 'cours') jusqua(b.etape === 'photos' ? 'photos' : 'brouillon', 'cours');
    else if (b.etat === 'en-ligne') jusqua('enligne', 'cours');
    else if (b.etat) jusqua(b.etat === 'choisir' ? 'envoi' : 'brouillon', 'erreur');
    return out;
  }
  if (e.etat === 'file') { out.envoi = 'cours'; return out; }
  if (!tache) { if (e.etat === 'geste' || e.etat === 'arret') out.envoi = 'erreur'; return out; }
  if (t.etat === 'en-cours') {
    if (et.brouillon) jusqua('enligne', 'cours');
    else if (et.photos) jusqua('brouillon', 'cours');
    else jusqua('photos', 'cours');
    return out;
  }
  if (t.etat === 'brouillon') { jusqua('enligne', e.etat === 'cours' ? 'cours' : 'attente'); return out; }
  if (t.etat === 'fait') { jusqua('enligne', 'cours'); return out; }   // publiée : « En ligne » seulement RELUE
  if (t.etat === 'a-choisir') { jusqua('envoi', 'erreur'); return out; }
  if (t.etat === 'attente') { out.envoi = 'cours'; return out; }
  if (t.etat === 'annule' && t.code === 'lui') return out;
  // Arrêtée : l'erreur se pose sur le pas où elle est tombée (sa dernière preuve + 1).
  const dernier = et.brouillon ? 'enligne' : et.photos ? 'brouillon' : t.etat === 'pas-su' || t.etat === 'arrete' ? 'photos' : 'envoi';
  jusqua(dernier, 'erreur');
  return out;
}

// L'ÉCRAN FINAL n'est JAMAIS une impasse : chaque site a SON état et SA prochaine action, et l'écran a toujours un bouton plein.
//   Rend { fini (tous terminés : en ligne, ou un geste à lui), partout (tous en ligne), suite: [{ site, action }] }.
//   action : 'voir' (en ligne : le lien) · 'geste' (le geste du site) · 'attendre' (en cours, ça continue seul) · 'robot' (il le
//   publiera au robot) · 'annuler' (en file, rien n'est parti).
export function suitePublication(choisis, etats) {
  const l = (choisis || []).filter((s) => SITES_PUB.includes(s));
  const suite = l.map((s) => { const e = (etats && etats[s]) || {};
    return { site: s, action: e.etat === 'enligne' ? 'voir' : e.etat === 'geste' || e.etat === 'arret' ? 'geste' : e.etat === 'file' && (e.code === 'plustard' || e.code === 'accord') ? 'robot' : e.etat === 'file' ? 'annuler' : 'attendre' }; });
  return { fini: l.length > 0 && suite.every((x) => x.action === 'voir' || x.action === 'geste' || x.action === 'robot'), partout: reconnuePartout(l, etats), suite };
}
