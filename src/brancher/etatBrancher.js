// ═══════════════════════════════════════════════════════════════════════════
// « BRANCHER VRM » — L'ÉTAT GLOBAL ET LA CHECKLIST (1er déc., lot brancher-vrm)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : une app qu'un DÉBUTANT comprend en 3 secondes. Quatre écrans parlaient du même sujet (extension, comptes,
// ordinateur allumé, « Tout va bien ? ») et se contredisaient (« Lié » à côté de quatre étapes « pas encore » ; « Tout
// est à jour » à côté de « Pour agir, ouvre VRM sur ton ordinateur »). Ici, UNE règle pure, sans React ni réseau, qui
// rend l'état en quatre étapes et UN verdict. Elle ne recalcule rien : elle LIT les règles existantes —
//   · `pageExtension` (src/extension/peutFaire.js : `etatNavigateur`, l'ouverture et la dernière lecture de chaque
//     compte, la vérification, « Tout arrêter ») ;
//   · la fraîcheur des lectures (la règle « En ligne » du §5 : plus de 24 h ⇒ « à confirmer ») ;
//   · `lignesServeur` (src/ordinateurServeur.js) pour l'étape facultative.
// Trois états partout (§5) : 'lecture' (on lit) · 'passu' (pas su, AVEC sa raison) · 'fait' / 'afaire'.
// ⚠️ LA règle qui compte : le verdict n'est JAMAIS « prêt » si une étape REQUISE (1, 2, 3) n'est pas 'fait' — une
//    étape 'passu' ou 'lecture' ne vaut pas 'fait' (« pas su » ≠ « oui »). L'étape 4 est facultative : elle ne bloque
//    rien et ne rend jamais « prêt » à elle seule. Vérifié par scripts/audit-brancher-vrm.cjs (et par mutation).
// ═══════════════════════════════════════════════════════════════════════════

export const LECTURE_FRAICHE_MS = 24 * 3600000;   // la règle « En ligne » (§5) : plus de 24 h ⇒ à confirmer
export const ETAPES_REQUISES = ['installer', 'connecter', 'comptes'];
export const SITES_BRANCHER = ['vinted', 'leboncoin', 'vestiaire', 'ebay'];
const VERIFS = new Set(['verification', 'captcha', 'moderation', 'deconnecte']);

const etape = (cle, etat, x = {}) => ({ cle, etat, raison: '', geste: null, vars: {}, ...x });

// ── 1. INSTALLER — l'extension existe-t-elle quelque part pour CE compte VRM ? ──────────────────────────────
// Ordinateur : la règle du navigateur (`etatNavigateur`). Téléphone (pas d'extension ici) : le relais de son
// ordinateur, sinon ses lignes `ext_appareil_*` (écrites sous SA session : une ligne = une extension de CE compte).
function etapeInstaller(nav, f, autres) {
  if (!nav) return etape('installer', 'lecture');
  const c = nav.code;
  if (c.startsWith('telephone') || (f.telephone && !(f.ext && f.ext.present))) {
    const rl = f.relais || {};
    if (rl.niveau === 'vivant') return etape('installer', 'fait', { raison: 'relais' });
    if (rl.niveau === 'retard') return etape('installer', 'afaire', { raison: 'relais-retard', geste: 'maj-ordinateur', vars: { attendue: f.attendue || '' } });
    if (rl.niveau === 'verif' || c === 'verif') return etape('installer', 'lecture');
    if (f.appareils === undefined) return etape('installer', 'lecture');
    if (f.appareils === null) return etape('installer', 'passu', { raison: 'appareils', geste: 'revoir' });
    // (12 déc., une-verite) Une extension AILLEURS ne vaut « fait » que si elle est À JOUR : une 5.375 sur son Mac ne peut
    // qu'en lecture seule (Connexions le dit) — l'étape 1 ne peut pas dire « Fait » pendant que Connexions dit « mets à jour ».
    if (autres.length) {
      const ajour = autres.find((a) => a.aJour);
      if (ajour) return etape('installer', 'fait', { raison: 'ailleurs', vars: { ou: ajour.nom || '' } });
      return etape('installer', 'afaire', { raison: 'relais-retard', geste: 'maj-ordinateur', vars: { attendue: f.attendue || '', ou: autres[0].nom || '', ver: autres[0].ver || '' } });
    }
    return etape('installer', 'afaire', { raison: 'ordinateur', geste: 'ordinateur' });
  }
  if (c === 'verif') return etape('installer', 'lecture');
  if (c === 'absente' || c === 'ailleurs') return etape('installer', 'afaire', { raison: 'pas-ici', geste: 'installer', vars: nav.vars || {} });
  if (c === 'muette') return etape('installer', 'passu', { raison: 'muette', geste: 'recharger' });
  // (30 déc., revue onboarding) `perime` (mise à jour faite, l'ancien code tourne encore) a SON geste : la relancer — jamais
  // « Une seule extension » à qui n'en a qu'une.
  if (c === 'plusieurs') return etape('installer', 'afaire', { raison: c, geste: 'extensions', vars: nav.vars || {} });
  if (c === 'perime') return etape('installer', 'afaire', { raison: c, geste: 'relancer', vars: nav.vars || {} });
  if (c === 'retard') return etape('installer', 'afaire', { raison: 'retard', geste: 'mettre-a-jour', vars: nav.vars || {} });
  return etape('installer', 'fait', { raison: c === 'maj' ? 'maj' : 'ici', vars: nav.vars || {} });
}

// ── 2. CONNECTER — l'extension parle-t-elle à CE compte VRM ? ─────────────────────────────────────────────────
function etapeConnecter(nav, f, autres, avant) {
  if (!nav) return etape('connecter', 'lecture');
  if (avant.etat === 'lecture') return etape('connecter', 'lecture');
  if (avant.etat === 'passu') return etape('connecter', 'passu', { raison: avant.raison, geste: avant.geste, attend: true });
  if (avant.etat !== 'fait') return etape('connecter', 'afaire', { raison: 'attend', attend: true });
  if (avant.raison === 'relais') return etape('connecter', 'fait', { raison: 'relais' });
  if (avant.raison === 'ailleurs') {
    // Une extension de CE compte existe ; donne-t-elle signe de vie (24 h, `AILLEURS_VIVANTE_MS`) ?
    const vive = autres.find((a) => a.vivante && a.aJour);
    return vive ? etape('connecter', 'fait', { raison: 'ailleurs', vars: { ou: vive.nom || '' } })
      : etape('connecter', 'afaire', { raison: 'eteint', geste: 'ordinateur', vars: { ou: autres[0].nom || '' } });
  }
  const c = nav.code;
  if (c === 'ok' || c === 'maj' || c === 'retard') return etape('connecter', 'fait', { raison: 'ici' });   // `retard` : la session est vérifiée AVANT la version
  if (c === 'vrm' || c === 'autre-vrm') return etape('connecter', 'afaire', { raison: c, geste: f.brancheEnCours ? null : 'brancher', vars: nav.vars || {} });
  if (c === 'vrm-encours') return etape('connecter', 'lecture');
  return etape('connecter', 'passu', { raison: 'vrm-passu', geste: 'recharger' });
}

// ── 3. LES COMPTES — chaque compte vendeur est-il LU (ouvert, ou lu il y a moins de 24 h) ? ────────────────────
// Un compte = { site, id, nom, etat: 'branche' | 'aouvrir' | 'verif' | 'delie' | 'passu', geste, lu }.
export function etatCompteBrancher(c, f) {
  const maintenant = f.maintenant || Date.now();
  if (c.site === 'ebay') {
    if (c.delie) return { etat: 'delie', geste: 'relier-ebay' };
    return { etat: 'branche', geste: null };
  }
  const code = c.etat && c.etat.code;
  if (c.site === 'vinted' && VERIFS.has(code)) return { etat: 'verif', geste: 'reprendre' };
  const ouvert = c.site === 'vinted' ? (c.ouverture === 'ici' || c.ouverture === 'relais') : (code === 'ouvert');
  const lu = c.lu && Number(c.lu.at) > 0 ? Number(c.lu.at) : null;
  if (ouvert || (lu && maintenant - lu < LECTURE_FRAICHE_MS)) return { etat: 'branche', geste: null, lu };
  // (30 déc., revue onboarding) Les dates de lecture ENCORE en lecture (`lusSu === undefined`) : on lit — jamais « à ouvrir »
  // avec son bouton pendant 1 à 3 s, puis « Prêt » (§5 : `undefined` en cours ≠ valeur lue).
  if (c.site === 'vinted' && f.lusSu === undefined && 'lusSu' in f && !lu) return { etat: 'lecture', geste: null, lu: null };
  // Rien de frais : si la lecture des dates n'a PAS abouti, on ne sait pas (jamais « à ouvrir » sur un « pas su »).
  if (c.site === 'vinted' && f.lusSu === false && !lu) return { etat: 'passu', geste: 'revoir', lu: null };
  // (30 déc., revue onboarding) Pas d'extension ICI (téléphone : relais de l'ordinateur ou extension ailleurs) : « Ouvrir Vinted »
  // ouvrirait vinted.fr sur ce téléphone, où rien ne lit — le geste est « sur ton ordinateur ».
  if (f.sansExtensionIci && c.site !== 'ebay') return { etat: 'aouvrir', geste: 'ordinateur', lu };
  return { etat: 'aouvrir', geste: 'ouvrir-' + c.site, lu };
}

function etapeComptes(vm, f) {
  const ecarte = typeof f.ecarte === 'function' ? f.ecarte : () => false;
  const listes = f.listes || {};
  const comptes = [];
  for (const s of (vm && vm.sites) || []) for (const c of s.comptes) {
    if (ecarte(s.site, String(c.id))) continue;
    comptes.push({ site: s.site, id: String(c.id), nom: c.nom || '', ...etatCompteBrancher({ ...c, site: s.site }, f) });
  }
  for (const c of Array.isArray(listes.ebay) ? listes.ebay : []) {
    const id = String(c.ref || c.id || ''); if (!id || ecarte('ebay', id)) continue;
    comptes.push({ site: 'ebay', id, nom: String(c.nom || c.login || c.id || ''), ...etatCompteBrancher({ ...c, site: 'ebay' }, f) });
  }
  const enLecture = SITES_BRANCHER.filter((p) => listes[p] === undefined);
  const passuSites = SITES_BRANCHER.filter((p) => listes[p] === null);
  const n = comptes.filter((c) => c.etat === 'branche').length;
  const total = comptes.length;
  const premier = comptes.find((c) => c.etat !== 'branche' && c.etat !== 'passu' && c.etat !== 'lecture');
  if (premier) return etape('comptes', 'afaire', { raison: premier.etat, geste: premier.geste, vars: { compte: premier.nom || premier.id, site: premier.site }, compte: premier, comptes, n, total });
  if (passuSites.length || comptes.some((c) => c.etat === 'passu')) return etape('comptes', 'passu', { raison: 'lecture-comptes', geste: 'revoir', vars: { sites: passuSites }, comptes, n, total });
  if (!vm || enLecture.length || comptes.some((c) => c.etat === 'lecture')) return etape('comptes', 'lecture', { comptes, n, total });
  // (17 déc., brancher-sites — audit UX S1.4) Aucun compte : le geste nomme SES sites (« Où vends-tu ? », `f.sites`), jamais
  // « Ouvre Vinted » à qui ne vend pas sur Vinted. Sites pas sus ⇒ Vinted, comme avant.
  if (!total) {
    const ch = Array.isArray(f.sites) && f.sites.length ? f.sites : null;
    const site = !ch || ch.includes('vinted') ? 'vinted' : ['leboncoin', 'vestiaire', 'ebay'].find((x) => ch.includes(x)) || 'vinted';
    return etape('comptes', 'afaire', { raison: site === 'vinted' ? 'aucun' : 'aucun-' + site, geste: site === 'ebay' ? 'relier-ebay' : 'ouvrir-' + site, comptes, n, total });
  }
  return etape('comptes', 'fait', { comptes, n, total });
}

// ── 4. (facultatif) MODE ORDINATEUR ALLUMÉ — un profil prêt au moins ? ─────────────────────────────────────────
function etapeServeur(lignes) {
  if (lignes === undefined) return etape('serveur', 'lecture', { facultatif: true });
  if (!Array.isArray(lignes)) return etape('serveur', 'passu', { facultatif: true, raison: 'presences', geste: 'serveur' });
  const prets = lignes.filter((l) => l && l.code === 'pret').length;
  const autres = lignes.filter((l) => l && l.compte && l.code !== 'pret' && l.code !== 'off').length;
  if (prets) return etape('serveur', 'fait', { facultatif: true, n: prets, geste: 'serveur' });
  if (autres) return etape('serveur', 'afaire', { facultatif: true, n: 0, raison: 'arret', geste: 'serveur' });
  return etape('serveur', 'facultatif', { facultatif: true, n: 0, geste: 'serveur' });
}

// ── LE VERDICT ────────────────────────────────────────────────────────────────────────────────────────────────
// La PREMIÈRE étape requise qui n'est pas faite le dit ; toutes faites (et rien d'arrêté) ⇒ « prêt ».
export function verdictBrancher(etapes, { arret = false } = {}) {
  for (const cle of ETAPES_REQUISES) {
    const e = etapes.find((x) => x.cle === cle);
    if (!e || e.etat === 'lecture') return { code: 'lecture', etape: cle };
    if (e.etat === 'passu') return { code: 'passu', etape: cle, raison: e.raison, geste: e.geste, vars: e.vars };
    if (e.etat !== 'fait') return { code: 'afaire', etape: cle, raison: e.raison, geste: e.geste, vars: e.vars };
  }
  if (arret) return { code: 'afaire', etape: 'arret', raison: 'tout-arrete', geste: 'reprendre-tout', vars: {} };
  const c = etapes.find((x) => x.cle === 'comptes');
  // (30 déc., revue onboarding) Prête mais plus ancienne que la version attendue (`maj`) : elle MARCHE (« Prêt »), et le verdict
  // porte le geste « Mettre à jour » — Premiers pas et le voyant disent « À mettre à jour » et envoient ici : le bouton y est.
  const inst = etapes.find((x) => x.cle === 'installer');
  if (inst && inst.raison === 'maj') return { code: 'pret', etape: null, raison: 'maj', geste: 'mettre-a-jour', vars: { n: c ? c.n : 0, ...(inst.vars || {}) } };
  return { code: 'pret', etape: null, raison: '', geste: null, vars: { n: c ? c.n : 0 } };
}

// f = {
//   telephone, ext, relais, attendue, brancheEnCours, maintenant,   — les mêmes faits que `pageExtension`
//   appareils: undefined | null | [...]                             — ses navigateurs (trois états)
//   listes: { vinted, leboncoin, vestiaire, ebay }                  — chaque liste de comptes : undefined | null | []
//   lusSu: true | false                                             — les dates de lecture Vinted ont-elles été lues ?
//   serveur: undefined | null | lignes de `lignesServeur`
//   ecarte(site, id)                                                — un compte retiré de ses totaux n'est pas compté
// }
// `vm` = pageExtension(f) (ou undefined tant qu'on lit) ; `autres` = autresNavigateurs(f) (déjà dans vm.autres).
export function etatBrancher(vm, f = {}) {
  const nav = vm ? vm.navigateur : null;
  const autres = vm && Array.isArray(vm.autres) ? vm.autres : [];
  const e1 = etapeInstaller(nav, f, autres);
  const e2 = etapeConnecter(nav, f, autres, e1);
  const sansExtensionIci = e1.etat === 'fait' && (e1.raison === 'relais' || e1.raison === 'ailleurs');
  let e3 = etapeComptes(vm, { ...f, sansExtensionIci });
  // Tant que l'extension n'est pas installée et connectée, ouvrir un compte ne lirait rien : l'étape 3 ATTEND (sans bouton).
  // (12 déc., une-verite) ET jamais « Fait » tant que les étapes 1-2 ne le sont pas : « Comptes · Fait » après « Extension · À faire »
  // se contredisait (un compte LU par une vieille extension ailleurs n'est pas « branché » pour agir).
  if (e2.etat !== 'fait' && (e3.etat === 'afaire' || e3.etat === 'fait')) e3 = { ...e3, etat: 'afaire', raison: 'attend', geste: null, attend: true };
  const e4 = etapeServeur(f.serveur);
  const etapes = [e1, e2, e3, e4];
  const arret = !!(vm && Array.isArray(vm.avertissements) && vm.avertissements.some((a) => a.code === 'tout-arrete'));
  return { etapes, comptes: e3.comptes || [], global: verdictBrancher(etapes, { arret }) };
}

// La clé de la phrase courte du verdict (≤ 3 mots après « Prêt » / « À faire » / « Pas su ») et son bouton.
export function texteVerdict(g) {
  if (!g || g.code === 'lecture') return { titre: 'br.g.lecture', bouton: null };
  if (g.code === 'pret') return { titre: 'br.g.pret', bouton: g.geste === 'mettre-a-jour' ? 'br.b.maj' : null };
  if (g.code === 'passu') return { titre: 'br.g.passu.' + (g.etape || 'comptes'), bouton: g.geste === 'recharger' ? 'br.b.recharger' : 'br.b.revoir' };
  const k = g.etape === 'comptes' ? 'comptes.' + (g.raison || 'aouvrir') : g.etape === 'installer' || g.etape === 'connecter' ? g.etape + '.' + (g.geste || 'attend') : 'arret';
  return { titre: 'br.g.af.' + k, bouton: BOUTONS[g.geste] || 'br.b.voir' };
}
export const BOUTONS = Object.freeze({
  installer: 'br.b.installer', 'mettre-a-jour': 'br.b.maj', extensions: 'br.b.voir', relancer: 'br.b.voir', recharger: 'br.b.recharger', brancher: 'br.b.connecter',
  ordinateur: 'br.b.commentFaire', 'maj-ordinateur': 'br.b.commentFaire', 'ouvrir-vinted': 'br.b.ouvrirVinted', 'ouvrir-leboncoin': 'br.b.ouvrirLbc',
  'ouvrir-vestiaire': 'br.b.ouvrirVc', 'relier-ebay': 'br.b.relier', reprendre: 'br.b.reprendre', 'reprendre-tout': 'br.b.reprendre', revoir: 'br.b.revoir', serveur: 'br.b.brancherCompte',
});
