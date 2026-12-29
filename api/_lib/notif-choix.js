// api/_lib/notif-choix.js
// ────────────────────────────────────────────────────────────────────────────
// (20 déc., Julien : « bien paramétré, bien visuel, qu'on voit les messages qu'on va
// recevoir » ; puis « au début, quand tu acceptes les notifications, tu es redirigé
// sur un onglet qui te montre les notifications que tu vas recevoir et tu acceptes
// celles que tu voudras ») L'ÉCRAN « TES NOTIFICATIONS » : une rangée par type que
// VRM envoie VRAIMENT, son aperçu d'écran verrouillé, son interrupteur.
//
// Une règle, un propriétaire : les TYPES sont les familles de notif-textes.js (celles
// que `sendPushToAll` lit avant d'envoyer, `decisionNotif`) ; les TEXTES de l'aperçu
// sortent des vraies fabriques (notif-apercus.js), sur des données d'exemple
// inventées. Ce fichier ne fait que les ranger pour l'écran et pour l'essai :
//   · `famillesChoix()`   les types montrés — jamais un type qui ne part plus :
//                         « Vinted cache ou limite » est retiré depuis le 17 déc.
//                         (Julien : « Arrête la modération ça me soule »,
//                         `ALERTE_MODERATION`), il n'a donc ni rangée ni essai ;
//   · `groupesChoix()`    rangés en quatre ou cinq groupes (un type inconnu va dans
//                         « Autres », jamais caché) ;
//   · `poserFamille()`    l'écriture de l'interrupteur : `familles[id] = oui/non`,
//                         la MÊME forme que l'ancien panneau (le serveur la lit) ;
//   · `apercuChoix()`     l'aperçu d'un type DANS SA LANGUE (21 déc., CLAUDE.md §7 :
//                         tout texte visible par tr()) : les clés `notifChoix.ex.<id>.t/.c`
//                         des 5 dictionnaires (src/i18n/langues/*/notifChoix.js) ; le
//                         français y est le texte EXACT de la vraie fabrique
//                         (`apercuFabrique`, notif-apercus.js) — scripts/audit-notif-choix.cjs
//                         rougit s'ils divergent ;
//   · `essaiFamille()`    le texte de « Tester » : cet aperçu, dans la langue demandée
//                         (fr · en · es · it · de, sinon fr), corps préfixé « Exemple : »
//                         — fabriqué ICI, jamais un texte envoyé par le navigateur
//                         (api/push.js, action « test »).
// Pur : aucune lecture, aucune écriture — l'app et le serveur l'importent.
// ────────────────────────────────────────────────────────────────────────────
import { FAMILLES, familleActive } from './notif-textes.js';
import { apercuFamille } from './notif-apercus.js';
import { embellir } from './notif-belle.js';
import { ALERTE_MODERATION } from '../../src/moderationVinted.js';
import FR from '../../src/i18n/langues/fr/notifChoix.js';
import EN from '../../src/i18n/langues/en/notifChoix.js';
import ES from '../../src/i18n/langues/es/notifChoix.js';
import IT from '../../src/i18n/langues/it/notifChoix.js';
import DE from '../../src/i18n/langues/de/notifChoix.js';

// Les langues de l'essai : celles de l'app ; toute autre valeur ⇒ le français (jamais un texte venu du navigateur).
export const TEXTES_CHOIX = { fr: FR, en: EN, es: ES, it: IT, de: DE };
export const langueChoix = (l) => (Object.prototype.hasOwnProperty.call(TEXTES_CHOIX, l) ? l : 'fr');

// Les types qui ne partent plus, quel que soit le réglage : pas de rangée, pas d'essai.
export const FAMILLES_HORS_CHOIX = new Set(ALERTE_MODERATION ? [] : ['moderation']);

export const GROUPES_CHOIX = [
  { id: 'ventes', ids: ['ventes', 'doublevente', 'bilan'] },
  { id: 'echanges', ids: ['offres', 'messages', 'favoris', 'automatismes'] },
  { id: 'colis', ids: ['poster', 'arrives', 'retires', 'colisdanger', 'envois'] },
  { id: 'compte', ids: ['pannes', 'comptes', 'avis', 'rappels'] },
  { id: 'achats', ids: ['achatsoutil', 'alertesebay', 'communaute', 'parrainage'] },
];

export const famillesChoix = () => FAMILLES.filter((f) => !FAMILLES_HORS_CHOIX.has(f.id));
export const estFamilleChoix = (id) => famillesChoix().some((f) => f.id === id);

export function groupesChoix() {
  const fs = famillesChoix();
  const vus = new Set();
  const out = GROUPES_CHOIX.map((g) => {
    const familles = g.ids.map((id) => fs.find((f) => f.id === id)).filter(Boolean);
    familles.forEach((f) => vus.add(f.id));
    return { id: g.id, familles };
  }).filter((g) => g.familles.length);
  const reste = fs.filter((f) => !vus.has(f.id));
  if (reste.length) out.push({ id: 'autres', familles: reste });
  return out;
}

// L'état montré (la même règle que le serveur) et l'écriture de l'interrupteur.
export const familleChoixActive = (prefs, id) => familleActive(prefs || {}, id);
export function poserFamille(prefs, id, on) {
  const p = prefs && typeof prefs === 'object' ? prefs : {};
  return { ...p, familles: { ...(p.familles && typeof p.familles === 'object' ? p.familles : {}), [id]: !!on } };
}
export const nombreActives = (prefs) => famillesChoix().filter((f) => familleChoixActive(prefs, f.id)).length;

// Le texte de la VRAIE fabrique (le premier exemple du type, mis en forme comme il partira) : la référence du français.
export function apercuFabrique(id) {
  if (!estFamilleChoix(id)) return null;
  const ap = apercuFamille(id);
  const e = ap && ap.exemples && ap.exemples[0];
  if (!e) return null;
  const v = embellir({ title: e.title, body: e.body });
  return { title: v.title, body: v.body };
}

// Les clés de l'aperçu d'un type (l'app les lit par tr(), le serveur dans le dictionnaire de la langue).
export const clesApercu = (id) => ({ t: `notifChoix.ex.${id}.t`, c: `notifChoix.ex.${id}.c` });

// L'aperçu d'écran verrouillé dans une langue : la clé de cette langue, sinon le français, sinon la fabrique.
export function apercuChoix(id, langue = 'fr') {
  if (!estFamilleChoix(id)) return null;
  const k = clesApercu(id), D = TEXTES_CHOIX[langueChoix(langue)];
  const t = D[k.t] || FR[k.t], c = D[k.c] || FR[k.c];
  if (!t || !c) return apercuFabrique(id);
  const v = embellir({ title: t, body: c });
  return { title: v.title, body: v.body };
}

// Le texte de « Tester » : le titre de l'aperçu (coupé à 40 par la règle de forme, un préfixe le ferait
// descendre dans le corps) et un corps qui commence par « Exemple : » — on ne le prend jamais pour une vraie vente.
export const PREFIXE_ESSAI = FR['notifChoix.exemple'];
export function essaiFamille(id, langue = 'fr') {
  const l = langueChoix(langue);
  const a = apercuChoix(id, l);
  if (!a) return null;
  return { title: a.title, body: `${TEXTES_CHOIX[l]['notifChoix.exemple'] || PREFIXE_ESSAI} ${a.body}` };
}
