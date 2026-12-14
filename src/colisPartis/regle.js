// ── src/colisPartis/regle.js — « 3 COLIS PARTIS » : LE DÉPART CONSTATÉ, EN ÉVÉNEMENTS DU JOURNAL (11 déc. 2026, lot colis-partis-popup) ─────────
// Julien (11 déc.) : « je veux un pop-up quand l'app pense que j'ai expédié les colis » ; « quand elle déduit avec les numéros
// de suivi, etc. ». Module PUR (aucune lecture, aucune écriture) : exécuté tel quel par scripts/audit-decisions-expliquees.cjs.
//
// LA SOURCE : la règle unique du départ, `raisonDepartVente` (api/_lib/depart-vente.js), calculée par l'écran propriétaire
// (Colis, `partisVinted` dans Comptabilite) — jamais refaite ici. Une vente devient un événement seulement si :
//   · Vinted la dit encore « à expédier » (`aExpedier`, la règle de chaque côté) : c'est la vente qui QUITTE « À envoyer » ;
//   · une PREUVE de départ existe — jamais une absence (pas de raison ⇒ rien) ;
//   · la preuve n'est pas SON geste (« Colis fait », « expédié » à la main, « traité » depuis le panneau) : il le sait déjà,
//     c'est constaté, pas déclaré — et aucun geste de dépôt n'est proposé (§3 « Gestes d'envoi ») ;
// Ce module rend des ÉVÉNEMENTS du journal « Ce que VRM a fait » (src/journalVrmPlus.js les y verse) ; le pop-up « VRM a
// décidé » (src/decisions/) les trie comme tout le reste : 48 h, une fois, réglage (src/decisions/regle.js).
// DEUX FORCES :
//   · 'sur'    — le n° de suivi EXACT du bordereau de CETTE transaction, lu chez le transporteur (prise en charge) ou dans
//                l'e-mail du transporteur ; le détail de CETTE transaction lu chez Vinted côté vendeur ; la vente finalisée ;
//   · 'faible' — une seule source faible : l'e-mail Vinted qui porte le n° de la transaction et dont seul le SUJET constate le
//                départ (`email-tx`). Elle va dans « à vérifier », jamais dans « partis ». Annoncée « à vérifier » puis
//                confirmée par une preuve sûre ⇒ annoncée une fois dans « partis ».
// (11 déc., colis-deduits) 'recue' : l'e-mail « <acheteur> a reçu sa commande » relié à CETTE vente par identité (conversation,
// sinon pseudo d'UNE vente en cours — api/_lib/recues-relier.js) : une preuve sûre.
export const TYPES_SURS = Object.freeze(['transporteur', 'email', 'vinted', 'finalisee', 'recue']);
export const TYPES_FAIBLES = Object.freeze(['email-tx']);
export const TYPES_GESTES = Object.freeze(['colis-fait', 'expedie-main', 'panneau']);

const txPropre = (t) => { const s = String(t == null ? '' : t).trim(); return /^\d{4,20}$/.test(s) ? s : ''; };

// La force d'une raison de départ : 'sur' · 'faible' · null (pas une preuve, ou SON geste).
export function forceDepart(r) {
  if (!r || typeof r !== 'object') return null;
  if (TYPES_SURS.includes(r.type)) return 'sur';
  if (TYPES_FAIBLES.includes(r.type)) return 'faible';
  return null;
}

// LA SOURCE de la déduction, en données (le texte vient de `tr()` dans la feuille, avec ces champs) :
//   { cle: 'suivi'|'email-depot'|'email'|'vinted'|'finalisee'|'email-vinted', carrier, etat, at, heure: bool }
// `heure` : l'heure est celle du DÉPÔT lu chez le transporteur (prise en charge) — seule celle-là se dit « déposé à HH h ».
export function sourceDepart(r) {
  if (!r || typeof r !== 'object') return null;
  const at = Number.isFinite(r.at) ? r.at : null;
  if (r.type === 'transporteur') return { cle: 'suivi', carrier: String(r.carrier || ''), etat: '', at, heure: at != null };
  if (r.type === 'email') return { cle: r.depot ? 'email-depot' : 'email', carrier: String(r.carrier || ''), etat: String(r.status || ''), at, heure: false };
  if (r.type === 'vinted') return { cle: 'vinted', carrier: '', etat: String(r.ss || ''), at, heure: false };
  if (r.type === 'finalisee') return { cle: 'finalisee', carrier: '', etat: '', at, heure: false };
  if (r.type === 'recue') return { cle: 'recue', carrier: '', etat: '', at, heure: false };
  if (r.type === 'email-tx') return { cle: 'email-vinted', carrier: String(r.carrier || ''), etat: String(r.status || ''), at, heure: false };
  return null;
}

// LES ÉVÉNEMENTS DU JOURNAL (la forme de « Ce que VRM a fait ») : une vente « à expédier » chez Vinted qui a une preuve de
// départ qui n'est pas SON geste ⇒ `colis_parti` (preuve sûre) ou `colis_a_verifier` (une seule source faible). Jamais une
// absence (pas de raison ⇒ rien) ; une raison sans heure garde `at: null` (le pop-up la tait, le journal la range « En cours »).
// `ventes` : [{ tx, aExpedier, raison, titre, photo, num, compte, suivi }] (publiées par Colis) ; null ⇒ null (pas su).
export function evenementsColisPartis(ventes) {
  if (!Array.isArray(ventes)) return null;
  const out = []; const deja = new Set();
  for (const v of ventes) {
    if (!v || typeof v !== 'object') continue;
    const tx = txPropre(v.tx);
    if (!tx || deja.has(tx) || v.aExpedier !== true) continue;
    const force = forceDepart(v.raison);
    if (!force) continue;
    deja.add(tx);
    const at = v.raison && Number.isFinite(v.raison.at) ? v.raison.at : null;
    out.push({ at, type: force === 'sur' ? 'colis_parti' : 'colis_a_verifier', site: 'vinted', compte: /^\d{1,20}$/.test(String(v.compte || '')) ? String(v.compte) : null,
      cle: { tx }, resultat: 'ok', auto: true, source: 'depart', depart: sourceDepart(v.raison),
      num: String(v.num || ''), titre: String(v.titre || '').slice(0, 120), photo: String(v.photo || ''), suivi: String(v.suivi || (v.raison && v.raison.suivi) || '') });
  }
  return out;
}

// ── LA PUBLICATION (le même motif que src/departVente.js) : Colis publie, la coque lit ─────────────────────────────────
// `null` = pas encore publié (la coque se tait). La version ne monte que si le contenu change (plusieurs instances de
// l'écran gardé publient la même liste).
let _ventes = null, _sig = '', _rev = 0;
const _abonnes = new Set();
const signature = (l) => l.map((v) => `${v.tx}|${v.aExpedier ? 1 : 0}|${v.raison ? v.raison.type + ':' + v.raison.at : ''}|${v.num}|${v.photo ? 1 : 0}`).join(';');
export function publierDepartsConstates(liste) {
  if (!Array.isArray(liste)) return;
  const s = signature(liste);
  if (_ventes && s === _sig) return;
  _ventes = liste; _sig = s; _rev++;
  for (const f of [..._abonnes]) { try { f(); } catch (_) {} }
}
export const departsConstates = () => _ventes;
export const versionDeparts = () => _rev;
export const abonnerDeparts = (f) => { _abonnes.add(f); return () => _abonnes.delete(f); };
