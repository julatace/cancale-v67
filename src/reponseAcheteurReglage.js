// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════
//  RÉPONDRE AUX ACHETEURS — SON RÉGLAGE (22 déc., train ext 14 ; la règle : src/reponseAcheteur.js)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════
// Les bornes et la lecture du réglage `repondreAcheteurs` (par compte), séparées de la règle pour que l'app les lise au
// démarrage (src/reglagesAutoLigne.js) sans télécharger toute la règle (budget de vitesse). Ce bloc est recopié TEL QUEL
// dans vinted-sync-extension/background.js, juste avant <reponse-acheteur-regle> (node scripts/audit-reponse-acheteur.cjs --recopie).
// <reponse-acheteur-reglage>
const RAC_PROFILS = ['gentil', 'ecoute', 'questions', 'ferme', 'court'];
const RAC_STYLES = ['souple', 'equilibre', 'ferme'];
const RAC_LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const RAC_TOURS_DEFAUT = 3, RAC_TOURS_MIN = 1, RAC_TOURS_MAX = 8, RAC_PCT_DEFAUT = 10, RAC_TEXTE_MAX = 500;
const raEnt = (v, a, b, d) => { const n = Number(v); return Number.isInteger(n) && n >= a && n <= b ? n : d; };
// SON réglage, PAR COMPTE (section `repondreAcheteurs` de `vinted_bleam`). ÉTEINT par défaut ; allumé = il agit (22 déc., autonomie) ; l'ESSAI est facultatif (rien ne part,
// le journal dit « j'aurais envoyé ») ; passer en réel = SA confirmation (reglageAutoNormalise).
function raReglage(o) {
  const x = o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  return {
    actif: x.actif === true,
    // (22 déc., décision de Julien : « elle doit tout faire toute seule ») : allumé = il agit pour de vrai ; « Essayer sans
    // envoyer » est un interrupteur FACULTATIF, éteint par défaut.
    essai: x.essai === true,
    // (22 déc., Julien) LA LANGUE : par défaut celle de VRM du VENDEUR ; « S'adapter à la langue de l'acheteur » (éteint par
    // défaut) ⇒ celle détectée SÛREMENT sur son message, sinon celle du vendeur.
    langueAcheteur: x.langueAcheteur === true,
    profil: RAC_PROFILS.includes(x.profil) ? x.profil : 'gentil',
    style: RAC_STYLES.includes(x.style) ? x.style : 'equilibre',
    tours: raEnt(x.tours, RAC_TOURS_MIN, RAC_TOURS_MAX, RAC_TOURS_DEFAUT),
    allumeAt: Number.isFinite(Number(x.allumeAt)) && Number(x.allumeAt) > 0 ? Number(x.allumeAt) : null,
    // (30 déc., Julien : « au début c'est une phase de test et après on valide et ça répond à tout le monde ») l'heure où IL a dit
    // « C'est bon, réponds tout seul » (ESSAI ⇒ AUTOMATIQUE). Allumer la première fois = l'ESSAI (rien ne part sans lui).
    valideAt: Number.isFinite(Number(x.valideAt)) && Number(x.valideAt) > 0 ? Number(x.valideAt) : null,
    eviter: raEviter(x.eviter),
  };
}
// ACHETEURS À ÉVITER (Julien, 22 déc.) : ALLUMÉ par défaut (il ne fait qu'empêcher une offre automatique) ; seuil de note
// 4,0/5 avec au moins 3 avis ; `pardon` = SA liste « Ne plus éviter » (id Vinted ⇒ date), bornée.
const RAC_EVITER_SEUIL = 4.0, RAC_EVITER_MIN_AVIS = 3, RAC_EVITER_PARDON_MAX = 200;
function raEviter(x) {
  const v = x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  const s0 = Number(v.seuil), m0 = Number(v.minAvis);
  const p = v.pardon && typeof v.pardon === 'object' && !Array.isArray(v.pardon) ? v.pardon : {};
  const pardon = Object.fromEntries(Object.keys(p).filter((k) => /^\d{1,20}$/.test(k) && Number(p[k]) > 0).slice(0, RAC_EVITER_PARDON_MAX).map((k) => [k, Number(p[k])]));
  return { actif: v.actif !== false, seuil: Number.isFinite(s0) && s0 >= 1 && s0 <= 5 ? Math.round(s0 * 10) / 10 : RAC_EVITER_SEUIL,
    minAvis: Number.isInteger(m0) && m0 >= 1 && m0 <= 100 ? m0 : RAC_EVITER_MIN_AVIS, pardon };
}
// </reponse-acheteur-reglage>
export { RAC_PROFILS, RAC_STYLES, RAC_LANGUES, RAC_TOURS_DEFAUT, RAC_TOURS_MIN, RAC_TOURS_MAX, RAC_PCT_DEFAUT, RAC_TEXTE_MAX, raEnt, raReglage, raEviter, RAC_EVITER_SEUIL, RAC_EVITER_MIN_AVIS, RAC_EVITER_PARDON_MAX };
