// ═══════════════════════════════════════════════════════════════════════════
// src/achatsKops.js — ACHATS « COMME KOPS » : ONGLETS DE STATUT, DÉLAI DE RETRAIT, FRISE DU COLIS (2 déc.)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (3 captures d'un outil concurrent) : « voici à quoi ressemblent les achats sur Kops, je veux que tu fasses pareil
// pour VRM ». On reprend l'ORGANISATION (onglets de statut à compteurs, tableau, groupement par point, fenêtre de suivi),
// jamais une règle neuve. Module PUR : l'écran lui passe l'étape DÉJÀ calculée (`etapeAchat`, App.jsx) et ce qu'il a
// relié PAR IDENTITÉ (le colis de SA transaction, la ligne du transporteur de SON n°, le suivi Vinted de SA transaction).
//   · `ongletAchat` — l'onglet d'un achat, à partir de SA catégorie (`categorieAchat`) et du statut Vinted LU :
//       paye ⇒ preparation · route ⇒ livraison · retirer ⇒ retirer · arrive non finalisé ⇒ valider · arrive finalisé ⇒
//       terminees · renvoyer / retourne ⇒ litige · annule ⇒ annulees. Un statut que `etapeAchat` n'a pas reconnu
//       (`etape.inconnu`) va dans « À vérifier » : « pas su » n'est jamais rangé dans un autre onglet.
//   · `compterOnglets` / `lignesDeLOnglet` — LE MÊME `ongletAchat` compte et montre : le compteur d'un onglet est la
//     longueur de la liste qu'il ouvre (« Toutes » = la somme).
//   · `delaiRetrait` — la date limite LUE (e-mail du transporteur, api/_lib/retrait-colis.js) dit les jours restants et
//     « Dépassé » quand elle est passée ; sans elle, la garde de SON transporteur depuis l'arrivée LUE (`limiteEstimee`),
//     marquée « estimée », qui ne dit JAMAIS « Dépassé » (§5 : une estimation n'est qu'un plancher) ; sinon rien.
//   · `friseSuivi` — les événements DÉJÀ rangés (suivi Vinted `harvest_{uid}_suivi_{tx}.etapes` : { at, code, t } ;
//     lecture du transporteur `transp_{transporteur}_{n°}.evenements` : { at, code, libelle, lieu, cp }), datés, du plus
//     récent au plus ancien, sans doublon ; un événement sans date valable n'est pas montré ; rien n'est inventé.
// ═══════════════════════════════════════════════════════════════════════════
import { joursAvantLimite, jourParis, limiteEstimee } from '../api/_lib/retrait-colis.js';

export const ONGLETS_ACHAT = ['toutes', 'preparation', 'livraison', 'retirer', 'valider', 'terminees', 'litige', 'annulees', 'averifier'];

// Le statut Vinted d'une commande FINALISÉE (la même règle que `etapeAchat` : « finalisée », ou `transaction_user_status`
// « completed »). Arrivé sans cela ⇒ « À valider » (livré, à confirmer chez Vinted).
const FINALISE = /finalis/i;
export function ongletAchat({ statut = '', etape = null, statutVinted = '', tus = '' } = {}) {
  if (etape && etape.inconnu) return 'averifier';
  switch (statut) {
    case 'paye': return 'preparation';
    case 'route': return 'livraison';
    case 'retirer': return 'retirer';
    case 'renvoyer': case 'retourne': return 'litige';
    case 'annule': return 'annulees';
    case 'arrive': return FINALISE.test(String(statutVinted || '')) || String(tus || '') === 'completed' ? 'terminees' : 'valider';
    default: return 'averifier';
  }
}

// lignes : [{ onglet }] (déjà posé par `ongletAchat`). Rend { toutes, preparation, … } — chaque nombre = `lignesDeLOnglet(…).length`.
export function compterOnglets(lignes) {
  const c = {}; for (const o of ONGLETS_ACHAT) c[o] = 0;
  for (const l of Array.isArray(lignes) ? lignes : []) { const o = l && ONGLETS_ACHAT.includes(l.onglet) ? l.onglet : 'averifier'; c[o] += 1; c.toutes += 1; }
  return c;
}
export function lignesDeLOnglet(lignes, onglet) {
  const L = Array.isArray(lignes) ? lignes : [];
  if (!onglet || onglet === 'toutes') return L;
  return L.filter((l) => (l && ONGLETS_ACHAT.includes(l.onglet) ? l.onglet : 'averifier') === onglet);
}

// Le délai de retrait d'un colis À RETIRER.
//   limite     'AAAA-MM-JJ' LUE (l'e-mail du transporteur ou de Vinted) — ou ''
//   arriveeMs  l'instant de l'arrivée au point, LU (étape « disponible » datée) — ou null
//   transporteur  la clé LUE (jamais devinée) ; maintenant (ms)
// Rend null (rien de su) ou { jours, sure: true, depasse } (date lue) ou { jours, estimee: true, jour } (estimation : `depasse`
// n'existe jamais ; une estimation passée rend { estimee: true, passee: true } — « à vérifier », jamais « Dépassé »).
export function delaiRetrait({ limite = '', arriveeMs = null, transporteur = '' } = {}, maintenant = Date.now()) {
  const auj = jourParis(maintenant);
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(limite || ''))) {
    const j = joursAvantLimite(limite, auj);
    if (j == null) return null;
    return { jours: j, sure: true, depasse: j < 0, jour: limite };
  }
  const e = limiteEstimee({ arriveeMs: Number(arriveeMs) || null, transporteur });
  if (!e) return null;
  const j = joursAvantLimite(e.jour, auj);
  if (j == null) return null;
  return j < 0 ? { estimee: true, passee: true, jour: e.jour } : { jours: j, estimee: true, jour: e.jour };
}

// L'arrivée au point LUE dans la frise (le plus ancien « disponible / prêt à retirer » daté), sinon null.
const ARRIVEE = /^(?:available_for_pickup|ready_for_pickup)$/;
export function arriveeDeFrise(evs) {
  const t = (Array.isArray(evs) ? evs : []).filter((e) => e && ARRIVEE.test(String(e.code || ''))).map((e) => e.ms).filter(Number.isFinite);
  return t.length ? Math.min(...t) : null;
}

const texte = (v, max = 120) => { const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); return s.length > max ? s.slice(0, max - 1) + '…' : s; };
const msDe = (v) => { const ms = Date.parse(String(v || '')); return Number.isFinite(ms) ? ms : null; };
// vinted : [{ at, code, t }] · transporteur : [{ at, code, libelle, lieu, cp }]. Rend [{ cle, ms, at, libelle, code, lieu, source }],
// du plus récent au plus ancien. Deux événements de la même source au même instant avec le même texte n'en font qu'un ;
// les deux sources gardent chacune leurs événements (ce sont deux témoins différents), triés ensemble.
export function friseSuivi({ vinted = null, transporteur = null } = {}) {
  const out = [], vus = new Set();
  const ajouter = (e, source) => {
    if (!e || typeof e !== 'object') return;
    const ms = msDe(e.at); if (ms == null) return;
    const libelle = texte(source === 'vinted' ? e.t : (e.libelle || e.t));
    const code = texte(e.code, 40);
    if (!libelle && !code) return;
    const cle = source + '|' + ms + '|' + (libelle || code).toLowerCase();
    if (vus.has(cle)) return; vus.add(cle);
    const lieu = source === 'transporteur' ? texte([e.lieu, e.cp].filter(Boolean).join(' '), 80) : '';
    out.push({ cle, ms, at: new Date(ms).toISOString(), libelle, code, lieu, source });
  };
  for (const e of Array.isArray(vinted) ? vinted.slice(0, 60) : []) ajouter(e, 'vinted');
  for (const e of Array.isArray(transporteur) ? transporteur.slice(0, 60) : []) ajouter(e, 'transporteur');
  return out.sort((a, b) => b.ms - a.ms || (a.source === b.source ? 0 : a.source === 'transporteur' ? -1 : 1));
}
