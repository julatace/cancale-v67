// ════════════════════════════════════════════════════════════════════════════
//  LE CALCUL FAIT SEUL, ET CE QU'ON EN DIT (31 déc. 2026, revue critique, constat 2)
//  Avant, un écran sans la publication d'un autre disait « Ouvre Ventes une fois » : le client faisait le travail de VRM.
//  Maintenant l'instance cachée (`only="calculs"`, App.jsx `CalculArgentSeul`) lit et publie ce que l'écran OUVERT attend, et l'écran
//  dit « VRM calcule… », puis le chiffre ; si rien n'est arrivé, « Réessayer » sur place.
//  Module PUR (localStorage injecté) : `scripts/audit-calcul-fond.cjs` l'exécute.
// ════════════════════════════════════════════════════════════════════════════
export const AGE_CALCUL_MS = 6 * 3600000;
// Ce que chaque écran attend ; la publication qui le prouve (`lue` : sa forme est la bonne).
export const PUBLICATIONS = Object.freeze({
  stock: { cle: 'vrm_stats_stock', lue: (v) => !!(v && v.dort && typeof v.dort === 'object' && v.enVente) },
  achats: { cle: 'vrm_achats_stats', lue: (v) => !!(v && Array.isArray(v.L)) },
  aposter: { cle: 'vrm_colis_aposter', lue: (v) => !!(v && Array.isArray(v.liste)) },
  // (1er janv. 2027) Le Stock ouvert EN PREMIER affichait « 21 sans N° » pour toujours : la numérotation vit dans Annonces et Aujourd'hui.
  // Il dit combien en attendent (`demanderNumeros`) ; l'instance cachée les numérote par SA règle (§5), rien n'est décidé ici.
  numeros: { cle: '', lue: () => numerosAttendus === 0 },
});
let numerosAttendus = 0, numerosDemandes = 0;
// Une demande par nombre croissant : un article qui attend SON accord, ou que la règle laisse sans N°, ne relance pas le calcul sans fin.
export function demanderNumeros(n) {
  numerosAttendus = Number.isFinite(n) && n > 0 ? n : 0;
  if (numerosAttendus <= numerosDemandes) return false;
  numerosDemandes = numerosAttendus; demanderCalcul(); return true;
}
export const BESOINS_ECRAN = Object.freeze({ dashboard: Object.freeze(['stock', 'achats']), etiquetage: Object.freeze(['aposter']), garage: Object.freeze(['numeros']) });
export const besoinsDe = (ecran) => BESOINS_ECRAN[ecran] || [];
// Les écrans de sommes (fermés hors offre) ; Étiquetage n'en est pas un, mais il attend une publication de Ventes.
export const ECRANS_CALCULS = new Set(['dashboard', 'semaine', 'compta', 'comptabilite']);
export const calculMonte = (ecran, calculsOuverts) => (ECRANS_CALCULS.has(ecran) ? calculsOuverts === true : besoinsDe(ecran).length > 0);

// Les besoins de cet écran qui manquent encore : jamais publiés, ou d'une autre forme. Une publication ancienne sert (elle est datée ailleurs) :
// elle est refaite sans que l'écran attende.
export function manquants(ecran, lire) {
  return besoinsDe(ecran).filter((b) => { try { return !PUBLICATIONS[b].lue(lire(PUBLICATIONS[b].cle)); } catch (_) { return true; } });
}
// À refaire : manquant, ou publié il y a plus de six heures (`at` absent = pas de date : on ne le refait pas pour ça).
export function aRefaire(ecran, lire, maintenant = Date.now()) {
  const m = new Set(manquants(ecran, lire));
  return besoinsDe(ecran).filter((b) => { if (m.has(b)) return true; let v = null; try { v = lire(PUBLICATIONS[b].cle); } catch (_) { return true; } const at = Number(v && v.at); return Number.isFinite(at) && at > 0 && maintenant - at > AGE_CALCUL_MS; });
}

// ── L'ÉTAT DU CALCUL, dit aux écrans : 'attente' (il va partir) · 'calcul' · 'fini'. Hors d'un écran de calculs : 'fini' (rien ne tourne). ──
export const EVT_CALCUL = 'vrm:calcul-fond', EVT_CALCUL_DEMANDE = 'vrm:calcul-fond-demande';
let etat = 'fini';
export const etatCalcul = () => etat;
export function poserEtatCalcul(e) { if (e === etat) return; etat = e; try { window.dispatchEvent(new Event(EVT_CALCUL)); } catch (_) { /* hors navigateur */ } }
export const demanderCalcul = () => { try { window.dispatchEvent(new Event(EVT_CALCUL_DEMANDE)); } catch (_) { /* hors navigateur */ } };
// Ce que l'écran dit d'une donnée absente : 'calcul' (VRM s'en occupe) ou 'echec' (le geste : Réessayer).
export const ditAbsent = (e = etat) => (e === 'fini' ? 'echec' : 'calcul');
