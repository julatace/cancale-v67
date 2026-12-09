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
  if (v.enLigne === true) return { etat: 'enligne', code: 'vue' };
  const av = v.avant;
  if (av && av.code === 'choisir') return { etat: 'geste', geste: 'choisir', champ: str((av.champs || [])[0]) || 'categorie', code: 'avant' };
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
  if (t.etat === 'attente') return { etat: 'file', code: str(t.raison) ? 'attend' : 'file' };
  if (t.etat === 'en-cours') return { etat: 'cours', code: 'envoi' };
  if (t.etat === 'fait') return { etat: 'cours', code: 'lecture' };          // publiée : « En ligne » seulement relue
  if (t.etat === 'a-choisir') { const q = (Array.isArray(t.questions) ? t.questions : [])[0]; return { etat: 'geste', geste: 'choisir', champ: str(q && q.champ) || 'categorie', code: 'a-choisir' }; }
  if (t.etat === 'pas-su') return { etat: 'geste', geste: 'verifier', code: 'pas-su' };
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
export function demandesFile({ fiche, choix, taches = {}, avant = {}, cle, reponses = {} }) {
  const f = fiche || {};
  const out = [];
  for (const site of ['vinted', 'leboncoin', 'vestiaire']) {
    if (!choix || !choix[site]) continue;
    if (avant[site]) continue;
    const t = taches[site + ':' + cle(f.numero)];
    if (t && ACTIVES.includes(t.etat)) continue;
    out.push({ site, brouillon: str(f.id), numero: str(f.numero), compte: str(choix[site]), reponses: { ...((t && t.reponses) || {}), ...((reponses && reponses[site]) || {}) }, pct: 0 });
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
