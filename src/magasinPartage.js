// ════════════════════════════════════════════════════════════════════════════
//  UNE SEULE COPIE DES DONNÉES LUES, PARTAGÉE PAR TOUS LES MOTEURS (13 nov., source unique)
//
//  Ventes monte deux `Comptabilite` (À expédier + la liste), Achats trois : chacun lisait,
//  fusionnait, triait et gardait SA copie des 20 000 ventes. Ce magasin garde UNE valeur
//  par clé (ex. « les ventes Vinted de ce vendeur »), servie à chaque instance abonnée ;
//  une écriture (`poser`) la change pour toutes dans le même rendu.
//
//  Ce que ce module NE fait PAS : il ne lit rien, n'écrit rien en base. Les règles de
//  lecture restent celles de l'appelant (lecture ratée ⇒ « pas su », liste partielle qui
//  n'écrase jamais une complète, etc.). Il ne garde que l'état et la lecture EN COURS.
//
//  · `lire(cle, init)`      : la valeur (créée par `init()` la première fois).
//  · `poser(cle, v | f)`    : remplace (ou `f(avant)`), prévient les abonnés.
//  · `abonner(cle, f, init)`: un moteur monté ; le dernier parti, la clé est OUBLIÉE (au
//                             prochain tour) ⇒ un écran remonté plus tard repart de `init`,
//                             exactement comme un `useState` neuf.
//  · `numero(cle)` / `estCourant(cle, n)` : un numéro de lecture PARTAGÉ — deux lectures
//                             qui se croisent, seule la plus récente écrit (tous moteurs).
//  · `partager(cle, sig, lancer)` : une lecture identique (même `sig`) déjà EN COURS est
//                             rejointe au lieu d'être relancée ; finie, elle est oubliée.
// ════════════════════════════════════════════════════════════════════════════

import { egalBorne } from './poseEgale.js';

// (18 nov., lot rendus-groupes) LES ABONNÉS SONT PRÉVENUS ENSEMBLE. `poser` change la valeur tout de suite (`lire` la
// rend), mais les abonnés de TOUTES les clés posées dans la même fenêtre (`grouper`, par défaut la tâche suivante) sont
// prévenus en UNE passe : React rend les moteurs une fois pour les ventes, les achats, les versements et les suivis arrivés
// ensemble, au lieu d'une fois par clé (`useSyncExternalStore` rend à chaque prévenance). `grouper: null` : tout de suite.
// (31 déc., v19-vitesse) UNE RELECTURE QUI RAMÈNE LA MÊME CHOSE N'EST PAS UNE NOUVELLE LISTE. Mesuré (sonde _causes-rendus) : à l'ouverture
// d'Achats, les ventes gardées sont relues ; chaque ligne est refaite (`{ ...o, _acc }`), la liste prend une identité neuve et 83 calculs
// repartent dans CHAQUE moteur monté pour le même résultat. Ici chaque ligne au contenu identique garde son objet d'avant ; toutes les
// mêmes, dans le même ordre ⇒ la liste d'avant ; tout l'état pareil ⇒ aucun rendu. Une ligne comparée par `egalBorne` : au moindre doute
// (valeur cachée, trop grosse), elle est « différente » et la neuve passe. Jamais une ligne rapprochée d'une AUTRE : le même rang seulement,
// sinon la même `transaction_id`.
const cleDe = (o) => (o && typeof o === 'object' && o.transaction_id != null ? String(o.transaction_id) : null);
export function garderIdentites(avant, apres) {
  if (Object.is(avant, apres) || !avant || !apres || typeof avant !== 'object' || typeof apres !== 'object') return apres;
  try { if (globalThis.__vrmSansPoseEgale) return apres; } catch (_) {}
  if (Array.isArray(avant) && Array.isArray(apres)) {
    if (Object.getPrototypeOf(apres) !== Array.prototype || Object.keys(apres).length !== apres.length) return apres;   // une liste qui porte autre chose que ses lignes : telle quelle
    let parCle = null, gardees = 0;
    const l = apres.map((x, i) => {
      let y = avant[i]; const k = cleDe(x);
      if (k != null && cleDe(y) !== k) { if (!parCle) { parCle = new Map(); for (const a of avant) { const c = cleDe(a); if (c != null && !parCle.has(c)) parCle.set(c, a); } } y = parCle.get(k); }
      if (y !== undefined && egalBorne(y, x)) { gardees++; return y; }
      return x; });
    if (!gardees && apres.length) return apres;
    return gardees === apres.length && avant.length === apres.length && l.every((x, i) => Object.is(x, avant[i])) ? avant : l;
  }
  if (Array.isArray(avant) || Array.isArray(apres)) return apres;
  if (Array.isArray(avant.items) && Array.isArray(apres.items)) {
    const items = garderIdentites(avant.items, apres.items); const v = items === apres.items ? apres : { ...apres, items };
    const k = Object.keys(v);
    return items === avant.items && k.length === Object.keys(avant).length && k.every((c) => Object.prototype.hasOwnProperty.call(avant, c) && egalBorne(avant[c], v[c])) ? avant : v;
  }
  return apres;
}

export function creerMagasinPartage(options = {}) {
  const planifier = options.planifier || ((f) => setTimeout(f, 0));
  const grouper = options.grouper === undefined ? ((f) => setTimeout(f, 0)) : options.grouper;
  const aPrevenir = new Set();
  let prevuGroupe = false;
  const prevenir = (e) => {
    if (!grouper) { for (const f of [...e.abonnes]) { try { f(); } catch (_) { /* un abonné ne casse pas les autres */ } } return; }
    aPrevenir.add(e);
    if (prevuGroupe) return;
    prevuGroupe = true;
    grouper(() => {
      prevuGroupe = false;
      const l = [...aPrevenir]; aPrevenir.clear();
      for (const x of l) for (const f of [...x.abonnes]) { try { f(); } catch (_) { /* un abonné ne casse pas les autres */ } }
    });
  };
  const entrees = new Map();
  const entree = (cle, init) => {
    let e = entrees.get(cle);
    if (!e) {
      e = { v: typeof init === 'function' ? init() : init, abonnes: new Set(), seq: 0, enCours: new Map() };
      entrees.set(cle, e);
    }
    return e;
  };
  return {
    lire(cle, init) { return entree(cle, init).v; },
    poser(cle, suite) {
      const e = entrees.get(cle);
      if (!e) return;
      const v = garderIdentites(e.v, typeof suite === 'function' ? suite(e.v) : suite);
      if (Object.is(v, e.v)) return;
      e.v = v;
      prevenir(e);
    },
    abonner(cle, f, init) {
      const e = entree(cle, init);
      e.abonnes.add(f);
      return () => {
        e.abonnes.delete(f);
        if (e.abonnes.size) return;
        planifier(() => { if (!e.abonnes.size && entrees.get(cle) === e) entrees.delete(cle); });
      };
    },
    numero(cle) { const e = entree(cle); e.seq += 1; return e.seq; },
    estCourant(cle, n) { const e = entrees.get(cle); return !!e && e.seq === n; },
    partager(cle, sig, lancer) {
      const e = entree(cle);
      const deja = e.enCours.get(sig);
      if (deja) return deja;
      let p;
      try { p = Promise.resolve(lancer()); } catch (err) { p = Promise.reject(err); }
      const fin = () => { if (e.enCours.get(sig) === p) e.enCours.delete(sig); };
      e.enCours.set(sig, p);
      p.then(fin, fin);
      return p;
    },
    abonnes(cle) { const e = entrees.get(cle); return e ? e.abonnes.size : 0; },
    oublier(cle) { if (cle == null) entrees.clear(); else entrees.delete(cle); },
  };
}
