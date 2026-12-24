// ── LE N° MODIFIÉ AU TOUCHER (24 déc. 2026, lot etiquetage-depart) ───────────────────────────────────────────────────
// Julien : « il faut un emplacement dédié pour chaque article, même s'il n'y a pas de numéro ; on peut à chaque fois le
// modifier à la main en cliquant dessus ». La règle : src/etiquetage/modeles.js `numeroManuel` (pure, exécutée par l'audit).
// Ici les lectures et l'écriture, comme le lien « relier » de Paramètres (ReglagesPanneaux.jsx) :
//   · la porte de l'offre d'abord (`numerosVrm`, 19,99 € et 24,99 € ; plan `null` = tout) : fermée ⇒ RIEN, l'écran propose l'offre ;
//   · la numérotation relue (`numerotationPermise`), aucune écriture de N° en vol, les N° servis relus (`numerosServisLus`) — pas su ⇒ rien ;
//   · un N° porté par un AUTRE article ⇒ refusé (deux articles sous un N°) ; un N° déjà servi ⇒ refusé (jamais redonné) ; la lettre
//     de l'archive ⇒ refusée ;
//   · l'écriture : la fiche de CETTE annonce Vinted (par son identifiant), `manuelAt`, `auto: false` ; le N° tapé entre au pool
//     (append-only) ; l'ancien N° reste au pool (brûlé, jamais redonné). Le journal des N° le note (`noterJournalNumeros`).
// Une annonce d'un autre site (sans fiche Vinted) : son N° se modifie depuis sa fiche (dit, rien écrit).
import { load, save, cleNum, entreePool, triPool, noterJournalNumeros, numerotationPermise, CLES_ECRITURE_NUMEROS, _saveTimers, numerosServisLus, archiveNumeros, emettreClesRelues } from '../App.jsx';
import { numeroManuel } from './modeles.js';
import { numerosVrmPermis } from '../abonnement/numerosOffre.js';
import { reglePlanCourante } from '../abonnement/planVentes.js';

export const offreNumerosOuverte = () => { try { return numerosVrmPermis((reglePlanCourante() || {}).plan); } catch (_) { return false; } };

// L'identifiant de l'annonce VINTED d'un article (src/articles/modele.js : `annonces[].site`, `.id`) ; '' si aucune.
export function annonceVintedDe(a) {
  const l = Array.isArray(a && a.annonces) ? a.annonces : [];
  const v = l.find((x) => x && x.site === 'vinted' && /^\d{1,15}$/.test(String(x.id || '')));
  return v ? String(v.id) : '';
}

// Rend { ok, numero } ou { ok: false, refus }.
export async function poserNumeroManuel(a, saisie) {
  if (!offreNumerosOuverte()) return { ok: false, refus: 'offre' };
  const id = annonceVintedDe(a);
  if (!id) return { ok: false, refus: 'site' };
  if (!numerotationPermise() || CLES_ECRITURE_NUMEROS.some((k) => _saveTimers[k])) return { ok: false, refus: 'pasSu' };
  const servisLus = await numerosServisLus();
  if (!servisLus) return { ok: false, refus: 'pasSu' };
  const fiches = load('vinted_annonce_numeros', {}) || {};
  const f = fiches[id] || {};
  const porteurs = (k) => Object.keys(fiches).find((x) => x !== id && fiches[x] && cleNum(fiches[x].numero) === k) || '';
  const d = numeroManuel({ saisie, actuel: f.numero || '', servis: servisLus.cles, porteurs, archive: archiveNumeros() || 'B' });
  if (!d.ok) return d;
  const at = new Date().toISOString();
  const apres = { ...fiches, [id]: { ...f, numero: d.numero, auto: false, manuelAt: at, ...(f.numero ? { numeroRendu: { de: String(f.numero), at } } : {}) } };
  noterJournalNumeros(fiches, apres);
  save('vinted_annonce_numeros', apres);
  const pool = (load('vinted_used_numeros', []) || []).slice();
  const ep = entreePool(d.numero);
  if (ep != null && !pool.map(cleNum).includes(cleNum(ep))) { pool.push(ep); save('vinted_used_numeros', pool.sort(triPool)); }
  try { emettreClesRelues(['vinted_annonce_numeros', 'vinted_used_numeros']); } catch (_) {}
  return { ok: true, numero: d.numero };
}
