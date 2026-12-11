// ── src/colisPartis/regle.js — « 3 COLIS PARTIS » : QUOI ANNONCER, UNE FOIS (11 déc. 2026, lot colis-partis-popup) ─────────
// Julien (11 déc.) : « je veux un pop-up quand l'app pense que j'ai expédié les colis » ; « quand elle déduit avec les numéros
// de suivi, etc. ». Module PUR (aucune lecture, aucune écriture) : exécuté tel quel par scripts/audit-colis-partis.cjs.
//
// LA SOURCE : la règle unique du départ, `raisonDepartVente` (api/_lib/depart-vente.js), calculée par l'écran propriétaire
// (Colis, `partisVinted` dans Comptabilite) — jamais refaite ici. Une vente entre dans le pop-up seulement si :
//   · Vinted la dit encore « à expédier » (`aExpedier`, la règle de chaque côté) : c'est la vente qui QUITTE « À envoyer » ;
//   · une PREUVE de départ existe — jamais une absence (pas de raison ⇒ rien) ;
//   · la preuve n'est pas SON geste (« Colis fait », « expédié » à la main, « traité » depuis le panneau) : il le sait déjà,
//     c'est constaté, pas déclaré — et aucun geste de dépôt n'est proposé (§3 « Gestes d'envoi ») ;
//   · la preuve est DATÉE et récente (48 h) : un dépôt ancien, ou sans date (« pas su » ne vaut pas « récent »), se tait ;
//   · elle n'a pas déjà été annoncée (registre `CLE_VUS`, par n° de transaction, synchronisé : vu ici, vu partout).
// DEUX FORCES :
//   · 'sur'    — le n° de suivi EXACT du bordereau de CETTE transaction, lu chez le transporteur (prise en charge) ou dans
//                l'e-mail du transporteur ; le détail de CETTE transaction lu chez Vinted côté vendeur ; la vente finalisée ;
//   · 'faible' — une seule source faible : l'e-mail Vinted qui porte le n° de la transaction et dont seul le SUJET constate le
//                départ (`email-tx`). Elle va dans « à vérifier », jamais dans « partis ». Annoncée « à vérifier » puis
//                confirmée par une preuve sûre ⇒ annoncée une fois dans « partis ».
export const CLE_VUS = 'vrm_colis_partis_vus';
export const CLE_REGLAGE = 'vrm_colis_partis_pop';
export const FENETRE_MS = 48 * 3600 * 1000;
export const AVANCE_MS = 10 * 60 * 1000;          // une horloge un peu en avance : une preuve « dans 5 min » reste récente
export const GARDE_MS = 30 * 86400000;            // le registre oublie une annonce après 30 jours (la fenêtre est de 48 h)
export const MEMO_MAX = 400;
export const TYPES_SURS = Object.freeze(['transporteur', 'email', 'vinted', 'finalisee']);
export const TYPES_FAIBLES = Object.freeze(['email-tx']);
export const TYPES_GESTES = Object.freeze(['colis-fait', 'expedie-main', 'panneau']);

const estObjet = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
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
  if (r.type === 'email-tx') return { cle: 'email-vinted', carrier: String(r.carrier || ''), etat: String(r.status || ''), at, heure: false };
  return null;
}

// `ventes` : [{ tx, aExpedier, raison, titre, photo, num, compte, suivi }] (publiées par Colis) ; `vus` : le registre
// { [tx]: { at, f: 'p'|'v' } } ; rend { partis: [...], aVerifier: [...] } — chacun { tx, force, source, at, … } trié du
// plus récent au plus ancien. `vus` illisible (null) ⇒ rien : on n'annonce pas deux fois plutôt qu'une.
export function aAnnoncer(ventes, vus, maintenant = Date.now()) {
  const out = { partis: [], aVerifier: [] };
  if (!Array.isArray(ventes) || !estObjet(vus)) return out;
  const deja = new Set();
  for (const v of ventes) {
    if (!v || typeof v !== 'object') continue;
    const tx = txPropre(v.tx);
    if (!tx || deja.has(tx)) continue;
    if (v.aExpedier !== true) continue;
    const force = forceDepart(v.raison);
    if (!force) continue;
    const at = v.raison && Number.isFinite(v.raison.at) ? v.raison.at : null;
    if (at == null) continue;                                         // sans date : on ne sait pas si c'est récent
    if (at < maintenant - FENETRE_MS || at > maintenant + AVANCE_MS) continue;
    const vu = estObjet(vus[tx]) ? vus[tx] : null;
    if (vu && vu.f === 'p') continue;                                 // déjà annoncée « partie »
    if (vu && force === 'faible') continue;                           // déjà annoncée « à vérifier »
    deja.add(tx);
    const l = { tx, force, at, source: sourceDepart(v.raison), titre: String(v.titre || ''), photo: String(v.photo || ''), num: String(v.num || ''), compte: String(v.compte || ''), suivi: String(v.suivi || (v.raison && v.raison.suivi) || '') };
    (force === 'sur' ? out.partis : out.aVerifier).push(l);
  }
  const ordre = (a, b) => b.at - a.at || (a.tx < b.tx ? -1 : 1);
  out.partis.sort(ordre); out.aVerifier.sort(ordre);
  return out;
}

// Le registre après une annonce : chaque tx montrée posée avec sa force ('p' partis, 'v' à vérifier) ; une 'p' n'est jamais
// rétrogradée en 'v' ; les entrées de plus de 30 jours tombent ; 400 au plus (les plus récentes).
export function marquerVus(vus, annonce, maintenant = Date.now()) {
  const o = {};
  for (const [k, e] of Object.entries(estObjet(vus) ? vus : {})) {
    if (!txPropre(k) || !estObjet(e) || !Number.isFinite(e.at)) continue;
    if (e.at < maintenant - GARDE_MS) continue;
    o[k] = { at: e.at, f: e.f === 'p' ? 'p' : 'v' };
  }
  const a = annonce && typeof annonce === 'object' ? annonce : {};
  for (const l of Array.isArray(a.aVerifier) ? a.aVerifier : []) { const t = txPropre(l && l.tx); if (t && !(o[t] && o[t].f === 'p')) o[t] = { at: maintenant, f: 'v' }; }
  for (const l of Array.isArray(a.partis) ? a.partis : []) { const t = txPropre(l && l.tx); if (t) o[t] = { at: maintenant, f: 'p' }; }
  return Object.fromEntries(Object.entries(o).sort((x, y) => y[1].at - x[1].at).slice(0, MEMO_MAX));
}
// Deux registres (cet appareil, le nuage) : le plus fort gagne pour chaque vente ('p' > 'v').
export function fusionVus(a, b) {
  const o = {};
  for (const src of [a, b]) for (const [k, e] of Object.entries(estObjet(src) ? src : {})) {
    if (!txPropre(k) || !estObjet(e) || !Number.isFinite(e.at)) continue;
    const x = o[k];
    if (!x || (e.f === 'p' && x.f !== 'p') || (e.f === x.f && e.at > x.at)) o[k] = { at: e.at, f: e.f === 'p' ? 'p' : 'v' };
  }
  return o;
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
