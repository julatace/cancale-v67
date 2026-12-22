// ════════════════════════════════════════════════════════════════════════════
//  LE CANAL TEST — LE REGISTRE DES NOUVEAUTÉS « EN TEST » ET LA PORTE UNIQUE (22 déc. 2026)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « il faudrait deux versions : une version test et une version pour tout le monde. Sinon les choses que je
// teste et qui ne marchent pas, tous les utilisateurs les ont. » Mode d'emploi : docs/passation/2026-12-22-canal-test.md.
//
// UNE nouveauté risquée se livre « en test » : elle entre dans EN_TEST ci-dessous, et son code ne s'allume que derrière
// `enTest(id, compte)` — LA porte, la seule. Rien d'autre ne décide.
//
// L'ÉTAT de chaque nouveauté vit CÔTÉ SERVEUR (api/_lib/canal-test.js, ligne `vrm_canal_test` du propriétaire NEUTRE,
// écrite avec la clé de service seule, sur le toucher du propriétaire dans Administration → « En test ») :
//   · aucune entrée  ⇒ 'test'   : allumée pour les TESTEURS seuls ;
//   · 'tous'         ⇒ allumée pour tout le monde (« Valider pour tous » : aucun déploiement) ;
//   · 'retire'       ⇒ éteinte pour tout le monde, testeurs compris (« Retirer »).
// La liste des testeurs vit au même endroit ; le propriétaire de l'installation en fait toujours partie.
//
// `compte` = ce que le serveur a répondu pour CETTE session : { testeur: bool, etats: { id: 'test'|'tous'|'retire' } }.
// « Pas su » (lecture en cours, ratée, forme inconnue) ⇒ comportement PUBLIC d'avant : la nouveauté reste ÉTEINTE.
// Un identifiant absent du registre ⇒ éteint (une porte mal écrite ne s'ouvre pas).
//
// Après « Valider pour tous », le train suivant RETIRE la porte et l'entrée du registre (le code devient normal) :
// une nouveauté validée ne doit pas dépendre d'une lecture réseau plus longtemps que nécessaire.
// Tenu par scripts/audit-canal-test.cjs. Le serveur importe ce fichier (identifiants permis) : rien de React ici.
// ════════════════════════════════════════════════════════════════════════════

// id : minuscules, chiffres, tirets (3 à 40). date : jour de mise en test. description : en français, pour le dépôt
// (l'écran affiche la clé de traduction `canal.nv.<id>`). extension : true si la nouveauté vit AUSSI dans l'extension
// (son état voyage alors dans la configuration distante signée, `enTestExt` de background.js).
export const EN_TEST = Object.freeze([
  Object.freeze({
    id: 'essai-canal',
    date: '2026-12-22',
    description: "Essai du canal test : un encadré « Le canal test marche » en tête de Réglages, vu des testeurs seuls. À RETIRER après l'avoir vu (ne pas valider).",
    extension: false,
  }),
]);

export const ETATS_CANAL = Object.freeze(['test', 'tous', 'retire']);
export const RE_ID_CANAL = /^[a-z][a-z0-9-]{2,39}$/;
export const idsEnTest = (registre = EN_TEST) => registre.map((n) => n.id);
export const nouveauteEnTest = (id, registre = EN_TEST) => registre.find((n) => n && n.id === id) || null;

// LA PORTE. true = la nouveauté est allumée pour CE compte ; false sinon (et dans le doute).
export function enTest(id, compte, registre = EN_TEST) {
  if (!nouveauteEnTest(id, registre)) return false;
  if (!compte || typeof compte !== 'object' || typeof compte.testeur !== 'boolean') return false;   // pas su ⇒ public
  const etats = compte.etats && typeof compte.etats === 'object' ? compte.etats : null;
  if (!etats) return false;                                                                         // forme inconnue ⇒ public
  const e = Object.prototype.hasOwnProperty.call(etats, id) ? etats[id] : 'test';
  if (e === 'retire') return false;
  if (e === 'tous') return true;
  if (e !== 'test') return false;
  return compte.testeur === true;
}

// L'état d'une nouveauté dans la ligne serveur (partagé avec api/_lib/canal-test.js).
export function etatNouveaute(data, id) {
  const n = data && data.nouveautes && typeof data.nouveautes === 'object' ? data.nouveautes[id] : null;
  return n && (n.etat === 'tous' || n.etat === 'retire') ? n.etat : 'test';
}
