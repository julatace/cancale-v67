// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// « QU'EST-CE QUI T'AIDE, QU'EST-CE QUI TE GÊNE ? » — LA QUESTION APRÈS UNE SEMAINE (22 déc. 2026, lot admin-stats)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Julien : une question posée après une semaine ; les réponses arrivent dans l'Administration (onglet Retours).
// Même grammaire que « VRM t'aide-t-il ? » (src/satisfaction.js), dont elle reprend le nettoyage et le masquage :
//   · jamais au propriétaire ; « pas su » (abonnement, sa ligne) ⇒ on ne demande pas ;
//   · pas avant 7 jours depuis la CRÉATION du compte ;
//   · UNE fois : répondu ou « Non merci » ⇒ plus jamais ; « Plus tard » ⇒ 3 jours de silence ;
//   · SA ligne `vrm_retour_semaine` (app_data, owner = lui, RLS) ; le serveur ne projette que les deux textes et le jour,
//     jamais le propriétaire de la ligne, et masque une adresse, un lien ou un numéro (`motSansIdentite`).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { nettoyerMot, motSansIdentite } from '../satisfaction.js';
import { jourParis } from '../dateParis.js';   // (22 déc.) le jour à l'heure de Paris (audit-dates-paris)

export const ID_RETOUR_SEMAINE = 'vrm_retour_semaine';
export const JOURS_AVANT = 7;
export const JOURS_PLUS_TARD = 3;
export const TEXTE_MAX = 400;
const JOUR_MS = 864e5;
const ms = (iso) => { const t = Date.parse(String(iso || '')); return Number.isFinite(t) ? t : null; };
const objet = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const texte = (x) => nettoyerMot(String(x == null ? '' : x).slice(0, TEXTE_MAX * 2)).slice(0, TEXTE_MAX);
export const repondu = (e) => { const r = objet(objet(e).reponse); return !!(texte(r.aide) || texte(r.gene)); };

export function questionSemaineDue({ maintenant = Date.now(), compteCreeLe, proprietaire, etat } = {}) {
  if (proprietaire === true) return { montrer: false, raison: 'proprietaire' };
  if (proprietaire !== false) return { montrer: false, raison: 'pas-su' };
  if (etat === undefined) return { montrer: false, raison: 'pas-su' };
  const e = objet(etat);
  if (repondu(e)) return { montrer: false, raison: 'repondu' };
  if (ms(e.jamais) != null) return { montrer: false, raison: 'jamais' };
  const tard = ms(e.plusTard);
  if (tard != null && maintenant - tard < JOURS_PLUS_TARD * JOUR_MS) return { montrer: false, raison: 'plus-tard' };
  const cree = ms(compteCreeLe);
  if (cree == null) return { montrer: false, raison: 'pas-su' };
  if (maintenant - cree < JOURS_AVANT * JOUR_MS) return { montrer: false, raison: 'trop-tot' };
  return { montrer: true, raison: 'due' };
}

// La ligne après un geste ; `null` = rien à écrire (réponse vide, geste inconnu).
export function etatSemaineApres(etat, geste, { maintenant = Date.now(), aide, gene } = {}) {
  const e = { ...objet(etat), v: 1 };
  const at = new Date(maintenant).toISOString();
  if (geste === 'plus-tard') return { ...e, plusTard: at };
  if (geste === 'jamais') return { ...e, jamais: at };
  if (geste === 'repondre') {
    const a = texte(aide), g = texte(gene);
    if (!a && !g) return null;
    return { ...e, reponse: { ...(a ? { aide: a } : {}), ...(g ? { gene: g } : {}), at } };
  }
  return null;
}

// L'agrégat de l'Administration. `lignes` : [{ aide, gene, at, jamais }] projetées SANS propriétaire.
// → { reponses, refus, aide: [{ mot, jour }], gene: [{ mot, jour }] } (les 30 plus récents de chaque, masqués).
export function agregerRetours(lignes, max = 30) {
  if (!Array.isArray(lignes)) return null;
  let reponses = 0, refus = 0;
  const aide = [], gene = [];
  for (const l of lignes) {
    if (!l) continue;
    const a = motSansIdentite(l.aide), g = motSansIdentite(l.gene);
    const t = ms(l.at);
    if (a || g) {
      reponses++;
      const jour = t != null ? jourParis(t) : null;
      if (a) aide.push({ mot: a, jour, t: t || 0 });
      if (g) gene.push({ mot: g, jour, t: t || 0 });
    } else if (ms(l.jamais) != null) refus++;
  }
  const tri = (L) => L.sort((x, y) => y.t - x.t).slice(0, max).map(({ mot, jour }) => ({ mot, jour }));
  return { reponses, refus, aide: tri(aide), gene: tri(gene) };
}
