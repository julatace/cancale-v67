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
import { trOu } from '../i18n/index.js';

export const EN_TEST = Object.freeze([
  Object.freeze({
    id: 'essai-canal',
    date: '2026-12-22',
    // la description est le REPLI de la clé `canal.nv.essai-canal` (traduite dans les 5 langues, src/i18n/langues/*/canalTest.js)
    description: trOu('canal.nv.essai-canal', "Essai du canal test : un encadré « Le canal test marche » en tête de Réglages, vu des testeurs seuls. À RETIRER après l'avoir vu (ne pas valider)."),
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

// Le canal d'une extension, lu dans le numéro qu'elle annonce (background.js `CANAL_EXT`) : dernier chiffre ≥ 900 ⇒ 'test'.
// null = pas su (pas de numéro, forme inconnue).
export const canalDeVersion = (v) => { const m = /^\d+\.\d+\.(\d+)$/.exec(String(v || '')); return !m ? null : Number(m[1]) >= 900 ? 'test' : 'public'; };

// UNE CAPACITÉ DE L'EXTENSION LIVRÉE « EN TEST » (src/App.jsx `EXT_CAPACITES_EN_TEST`, règle `EXT_CAPACITES` §8) : l'app ne
// la promet que si l'extension l'a vraiment ALLUMÉE — validée pour tous (les deux paquets l'allument), ou en test pour un
// TESTEUR dont l'extension installée est le paquet TEST (le paquet public la garde éteinte). Le reste ⇒ aucune promesse.
export function promesseExtEnTest(id, compte, versionExt, registre = EN_TEST) {
  const n = nouveauteEnTest(id, registre);
  if (!n || n.extension !== true || !enTest(id, compte, registre)) return false;
  const e = Object.prototype.hasOwnProperty.call(compte.etats, id) ? compte.etats[id] : 'test';
  if (e === 'tous') return true;
  return canalDeVersion(versionExt) === 'test';
}
