// ═══════════════════════════════════════════════════════════════════════════
// SES RÉGLAGES DE MISE EN LIGNE (15 déc. 2026, lot publier-prepare-robot — Julien : « tout doit être parfaitement accompagné »)
// ═══════════════════════════════════════════════════════════════════════════
// Une ligne synchronisée (`main.vrm_publier_reglages`, SYNC_KEYS : la même sur chaque appareil, lue par l'extension), écrite
// sur SON toucher seulement (Réglages → Stock et rangement → Mise en ligne) :
//   · `description` : SA description type, écrite une fois, avec {marque} {modèle} {taille} {état} {N°} — une globale et,
//     s'il le veut, une par compte vendeur (`comptes['vinted:123']`). Posée sur chaque NOUVEL article dont la description est
//     vide (src/publier/pretRobot.js `prPoserDescriptionType`) ; une description déjà écrite n'est jamais écrasée ;
//   · `sites` : SES sites et comptes habituels ({ vinted: ['123'], leboncoin: ['lbc-id'] … }) : chaque article neuf est
//     préparé pour eux par défaut (il décoche) — un compte restreint, suspendu ou absent n'est JAMAIS coché d'office ;
//   · `seul` (22 déc. soir) : « Publier tout seul », PAR COMPTE, éteint par défaut (src/publier/publierSeul.js) ; `marge` : SA marge
//     cible (le prix proposé = achat × marge quand SES ventes ne suffisent pas ; 1,5 par défaut) ;
//   · `validerPrix` (23 déc., article-pilote) : « Valider le prix », ALLUMÉ par défaut — VRM demande « Tu es d'accord avec ce
//     prix ? » ; éteint seulement sur SON « Oui » à « Ne plus te demander ? » ou dans Réglages (src/publier/prixAccord.js) ;
//     `accords` : SES prix acceptés d'affilée sans changement (remis à zéro dès qu'il change un prix, ou s'il refuse la proposition) ;
//   · `ouverture` (27 déc., publications) : à l'ouverture du compte visé, l'extension 'proposer' (par défaut : elle demande) ou 'seule'
//     (les articles prêts partent sans redemander, dans ses plafonds) ;
//   · `brouillon` : « Brouillon d'abord » (éteint par défaut) : sur Vinted, l'article part en brouillon ; « Mettre en ligne »
//     est SON toucher (VRM ou le robot), « en ligne » seulement VU.
// La notification « N° 12 en ligne » est dans Réglages → Notifications (`push_prefs.enligne`, allumée par défaut).
// Pur : aucune lecture, aucune écriture.
// ═══════════════════════════════════════════════════════════════════════════
export const CLE_PUBLIER_REGLAGES = 'vrm_publier_reglages';
export const SITES_PUBLIER = ['vinted', 'leboncoin', 'vestiaire', 'ebay'];
const s = (v) => String(v == null ? '' : v);

// La ligne, toujours complète (forme fausse ⇒ le défaut : rien de coché, aucune description, brouillon éteint).
export function lireReglagesPublier(v) {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const d = o.description && typeof o.description === 'object' ? o.description : {};
  const comptes = {};
  for (const [k, t] of Object.entries(d.comptes && typeof d.comptes === 'object' ? d.comptes : {}).slice(0, 60)) {
    if (/^(vinted|leboncoin|vestiaire|ebay):[\w.@-]{1,64}$/.test(k) && typeof t === 'string' && t.trim()) comptes[k] = t.slice(0, 5000);
  }
  const sites = {};
  for (const site of SITES_PUBLIER) {
    const l = o.sites && Array.isArray(o.sites[site]) ? o.sites[site] : [];
    const propres = [...new Set(l.map((x) => s(x).trim()).filter((x) => /^[\w.@-]{1,64}$/.test(x)))].slice(0, 20);
    if (propres.length) sites[site] = propres;
  }
  // (22 déc. soir) « Publier tout seul » PAR COMPTE (éteint par défaut : liste vide) et SA marge cible (prix = achat × marge, 1,5).
  const seul = [...new Set((Array.isArray(o.seul) ? o.seul : []).map((x) => s(x).trim()).filter((x) => /^(vinted|leboncoin|vestiaire|ebay):[\w.@-]{1,64}$/.test(x)))].slice(0, 20);
  const mg = Number(o.marge);
  const marge = Number.isFinite(mg) && mg >= 1.1 && mg <= 4 ? Math.round(mg * 100) / 100 : 1.5;
  // (23 déc., article-pilote) « Valider le prix » : allumé sauf un `false` écrit ; le compteur d'accords, entier borné.
  const ac = Number(o.accords);
  const accords = Number.isInteger(ac) && ac >= 0 ? Math.min(ac, 1000) : 0;
  return { v: 1, brouillon: o.brouillon === true, description: { global: typeof d.global === 'string' ? d.global.slice(0, 5000) : '', comptes }, sites, seul, marge, validerPrix: o.validerPrix !== false, accords, ouverture: o.ouverture === 'seule' ? 'seule' : 'proposer' };
}

// SA description type pour un article de ce site et de ce compte : celle du compte, sinon la globale, sinon ''.
export function descriptionTypePour(reglages, site, compte) {
  const R = lireReglagesPublier(reglages);
  const k = `${s(site)}:${s(compte)}`;
  return R.description.comptes[k] || R.description.global || '';
}

// Les sites cochés d'office pour un article neuf : ses habituels, MOINS tout compte qui ne peut pas recevoir l'article
// (`exclus(site, compte)` ⇒ la raison : 'restreint' | 'suspendu' | 'absent' | '' ; « pas su » compte comme exclu).
// Rend { coches: { site: compte }, ecartes: [{ site, compte, raison }] } — un écarté est DIT, jamais coché en silence.
export function sitesParDefaut(reglages, exclus = () => '') {
  const R = lireReglagesPublier(reglages);
  const coches = {}, ecartes = [];
  for (const [site, comptes] of Object.entries(R.sites)) {
    for (const compte of comptes) {
      let r = ''; try { r = s(exclus(site, compte)); } catch (_) { r = 'pas-su'; }
      if (r) { ecartes.push({ site, compte, raison: r }); continue; }
      if (!coches[site]) coches[site] = compte;   // un compte par site (le premier qu'il a rangé)
    }
  }
  return { coches, ecartes };
}

// SON toucher : un réglage changé. Rend la nouvelle ligne (jamais un mélange avec une forme fausse).
export function changerReglagePublier(v, quoi, valeur) {
  const R = lireReglagesPublier(v);
  if (quoi === 'brouillon') R.brouillon = valeur === true;
  else if (quoi === 'description') R.description.global = s(valeur).slice(0, 5000);
  else if (quoi === 'seul') {
    const { site, compte, actif } = valeur || {};
    if (!SITES_PUBLIER.includes(site) || !/^[\w.@-]{1,64}$/.test(s(compte))) return R;
    const l = new Set(R.seul); const k = site + ':' + s(compte);
    if (actif === true) l.add(k); else l.delete(k);
    R.seul = [...l];
  } else if (quoi === 'ouverture') R.ouverture = valeur === 'seule' ? 'seule' : 'proposer';
  else if (quoi === 'marge') R.marge = Number(valeur);
  else if (quoi === 'validerPrix') { R.validerPrix = valeur !== false; R.accords = 0; }
  else if (quoi === 'accords') R.accords = Number(valeur);
  else if (quoi === 'site') {
    const { site, compte, coche } = valeur || {};
    if (!SITES_PUBLIER.includes(site) || !/^[\w.@-]{1,64}$/.test(s(compte))) return R;
    const l = new Set(R.sites[site] || []);
    if (coche) l.add(s(compte)); else l.delete(s(compte));
    if (l.size) R.sites[site] = [...l].slice(0, 20); else delete R.sites[site];
  }
  return lireReglagesPublier(R);
}
