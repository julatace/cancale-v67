// ══════════════════════════════════════════════════════════════════════════════
//  LE PROFIL DU VENDEUR, VU PAR LE ROBOT (19 déc. 2026, app-intelligente)
// ══════════════════════════════════════════════════════════════════════════════
//  Julien (19 déc.) : « une application qui apprend avec l'utilisateur… s'adapter parfaitement à la personne… bravo, je
//  vois que tu as 4 comptes Vinted connectés… je vois que tu es sur Kops… bravo, je vois que tu as un compte pro ».
//  PUR (aucun React, aucune lecture) : tout arrive en paramètre, déjà LU par l'app (scripts/audit-robot-conseils.cjs).
//  ⚠️ CHAQUE SIGNAL EST PROUVÉ, et l'INCONNU vaut SILENCE (§5 : « pas su » ne vaut pas « oui ») : un signal est
//     `undefined` (on lit) · `null` (pas su) · sa valeur LUE. Un message ne parle que d'un signal LU.
//  ⚠️ AUCUNE IA, AUCUNE CLÉ (§2.9) : des règles écrites sur SES données.
//
//  faits = {
//    vinted     : undefined · null · [{ uid, login, pro }]   — ses comptes Vinted reliés (retirés écartés) ; `pro` : la règle
//                 `typeCompteVinted` lue dans SON profil (`harvest_{uid}_profile`) : true · false · null (pas lu)
//    sites      : { vinted, leboncoin, vestiaire, ebay } — `etatSite` (src/mesSites/regle.js) : { etat, n }
//    outils     : { kops, vtools } — `etatSuiviOutil` (src/outilSuivi.js) : { etat, achats } · undefined · null
//    ext        : 'ok' · 'retard' · 'absente' · undefined (src/mesSites/regle.js `etatExtension`)
//    telephone  : vrai au téléphone (l'extension ne tourne pas ici, sauf Orion)
//    orion      : vrai si une extension a été ENTENDUE dans ce navigateur de téléphone (Orion sur iPhone) ; sinon faux/undefined
//    inscritLe  : ms (la date de création de SON compte VRM, `AUTH.user.created_at`) · null
//    prixAchat  : { connus, total } — ventes au prix d'achat connu · undefined · null
//    plateformes: ses réponses à « Où vends-tu ? » (src/plateformesAffichage.js) · null
//    langue     : 'fr' · 'en' · 'es' · 'it' · 'de'
//    usage      : { [ecran]: nombre d'ouvertures } — ce que le robot a appris (src/robot/guide.js `noterEcran`)
//  }
// ══════════════════════════════════════════════════════════════════════════════
export const SEMAINE_MS = 7 * 86400e3;
const SITES_AUTRES = ['leboncoin', 'vestiaire', 'ebay'];
const relie = (x) => !!x && (x.etat === 'relie' || x.etat === 'arouvrir');
const lu = (x) => !!x && x.etat !== 'lecture' && x.etat !== 'passu';

export function profilVendeur(faits = {}, maintenant = Date.now()) {
  const f = faits || {};
  const sites = f.sites && typeof f.sites === 'object' ? f.sites : null;
  const tousLus = !!sites && ['vinted', ...SITES_AUTRES].every((s) => lu(sites[s]));
  // Vinted : le NOMBRE de comptes reliés (lu), pas une estimation.
  const nVinted = f.vinted === undefined ? undefined : Array.isArray(f.vinted) ? f.vinted.filter((c) => c && /^\d{1,20}$/.test(String(c.uid || ''))).length : null;
  // Pro : vrai si UN compte le prouve ; faux seulement si TOUS ses comptes sont lus « particulier » ; sinon pas su.
  let pro;
  if (Array.isArray(f.vinted) && f.vinted.length) {
    const p = f.vinted.map((c) => (c ? c.pro : null));
    pro = p.some((x) => x === true) ? true : p.every((x) => x === false) ? false : null;
  } else pro = f.vinted === undefined ? undefined : null;
  const comptesPro = Array.isArray(f.vinted) ? f.vinted.filter((c) => c && c.pro === true).map((c) => String(c.login || c.uid)) : [];
  // Les autres sites : relié · pas relié (lu) · pas su.
  const site = (s) => (!sites || !sites[s] || sites[s].etat === 'lecture' ? undefined : sites[s].etat === 'passu' ? null : relie(sites[s]));
  const autres = Object.fromEntries(SITES_AUTRES.map((s) => [s, site(s)]));
  const nSites = tousLus ? ['vinted', ...SITES_AUTRES].filter((s) => relie(sites[s])).length : (sites ? null : undefined);
  // Les outils d'achat (Kops, VTools) : relié = l'outil a été LU au moins une fois (`relie`, `fini`, `marche` avec des achats).
  const outil = (o) => (o === undefined ? undefined : !o || o.etat === 'passu' ? null : ['relie', 'fini'].includes(o.etat) || (o.etat === 'marche' && Number(o.achats) > 0));
  const outils = { kops: outil(f.outils && f.outils.kops), vtools: outil(f.outils && f.outils.vtools) };
  const achatsOutil = (o) => (o && Number.isInteger(Number(o.achats)) && Number(o.achats) > 0 ? Number(o.achats) : null);
  // L'ancienneté : la PREMIÈRE semaine (date du compte VRM lue), ou un habitué ; pas lue ⇒ pas su.
  const t = Number(f.inscritLe);
  const anciennete = Number.isFinite(t) && t > 0 ? (maintenant - t < SEMAINE_MS ? 'semaine1' : 'habitue') : null;
  const pa = f.prixAchat;
  const sansPrixAchat = pa === undefined ? undefined : !pa || !Number.isInteger(pa.total) || !Number.isInteger(pa.connus) ? null : pa.total >= 3 && pa.connus === 0;
  return {
    nVinted, pro, comptesPro,
    autres, nSites,
    seulVinted: nSites == null ? nSites : nSites === 1 && relie(sites.vinted) && outils.kops !== true && outils.vtools !== true,
    plusieurs: nSites == null ? nSites : nSites >= 2,
    outils, achatsKops: achatsOutil(f.outils && f.outils.kops), achatsVtools: achatsOutil(f.outils && f.outils.vtools),
    ext: f.telephone ? undefined : f.ext,
    telephone: !!f.telephone, orion: f.telephone ? (f.orion === true ? true : undefined) : undefined,
    anciennete, sansPrixAchat,
    plateformes: Array.isArray(f.plateformes) ? f.plateformes : null,
    fermes: Array.isArray(f.fermes) ? f.fermes : [],   // (26 déc.) les sites « Bientôt » pour ce vendeur : jamais proposés
    langue: ['fr', 'en', 'es', 'it', 'de'].includes(f.langue) ? f.langue : 'fr',
    usage: f.usage && typeof f.usage === 'object' ? f.usage : {},
  };
}
