// ── src/relier/suggestionsTableau.js — LES SUGGESTIONS DU TABLEAU « RELIER », pour l'article CHOISI (31 déc. 2026, v19-relier) ──
// Depuis le 30 déc., tout « Relier » ouvre LE tableau (src/RelierGlisser.jsx) ; il ne marquait que l'affectation « très probable »,
// et les suggestions de l'ancienne feuille (la règle pondérée, puis les achats PROCHES) n'étaient plus montrées nulle part.
// Ici : les MÊMES règles qu'avant, dans le même ordre (src/liaisonAchat.js → src/relierPropositions.js → src/relier/feuilleRelier.js),
// rangées pour le tableau. Module PUR : rien n'est écrit, rien n'est relié — c'est SON toucher, puis « Oui », qui relie (§5).
//   cible   : la ligne de droite choisie { key, titre, marque, taille, photo, ts, prix, genre }
//   achats  : les achats qu'on PEUT relier (libres et chez lui — le tableau les a déjà triés) : une suggestion n'en sort jamais
//   refus   : « Pas celui-ci » (vrm_liaison_refus) ; regles : { marqueDe, couleursDe, modeleDe, receptionDe }
// Rend [{ tx, sur, morceaux }], 5 au plus ; `sur` = la règle dit « très probable ». Rien d'assez proche ⇒ [].
// Contrôle : scripts/audit-relier-article.cjs (avec mutations).
import { propositionsArticle, pistesArticle } from '../liaisonAchat.js';
import { rangerPropositions, raisonsProposition } from '../relierPropositions.js';
import { sectionsRelier } from './feuilleRelier.js';

const txDe = (a) => String((a && a.transaction_id) || '');
const ms = (v) => { const n = typeof v === 'number' ? v : Date.parse(String(v || '')); return Number.isFinite(n) && n > 0 ? (n < 1e12 ? n * 1000 : n) : null; };

export function suggestionsTableau({ cible, achats, liens = null, refus = null, regles = {}, prixDe = null, photoDe = null, max = 5 } = {}) {
  if (!cible || !cible.key || !Array.isArray(achats) || !achats.length) return [];
  const { marqueDe = null, couleursDe = null, modeleDe = null, receptionDe = null } = regles;
  const key = String(cible.key), ts = ms(cible.ts);
  const c = { titre: cible.titre || '', marque: cible.marque || '', taille: cible.taille || '', couleur: cible.couleur || '', dateRef: ts != null ? new Date(ts).toISOString() : null, curTx: '', key, photo: cible.photo || '' };
  const o = { cible: c, achats, liens, refus, marqueDe, couleursDe, modeleDe, receptionDe };
  let tres = [], pistes = [];
  try { tres = propositionsArticle(o) || []; } catch (_) { tres = []; }
  try { pistes = pistesArticle(o) || []; } catch (_) { pistes = []; }
  const montrables = new Set(achats.map(txDe));
  const r = rangerPropositions({ tres, pistes, montrable: (a) => montrables.has(txDe(a)), refus, key });
  const prix = (a) => { try { return typeof prixDe === 'function' ? prixDe(a) : null; } catch (_) { return null; } };
  const conv = (p) => (p && p.achat ? { cle: txDe(p.achat), morceaux: raisonsProposition(p, { prixVente: cible.prix, prixAchat: prix(p.achat) }) } : null);
  const refuses = new Set(Object.keys(refus || {}).filter((k) => k.startsWith(key + '>')).map((k) => k.slice(key.length + 1)));
  const elements = achats.filter((a) => !refuses.has(txDe(a))).map((a) => { let rec = null; try { rec = typeof receptionDe === 'function' ? receptionDe(a) : null; } catch (_) { rec = null; }
    const t = ms(a.date), recMs = rec && Number.isFinite(Number(rec.ms)) ? Number(rec.ms) : null;
    return { cle: txDe(a), titre: a.title || '', photo: typeof photoDe === 'function' ? photoDe(a) || '' : '', prix: prix(a), t, tFrais: recMs != null ? recMs : t, recuMs: recMs, recuSource: recMs != null ? (rec.source === 'clic' ? 'clic' : 'livraison') : '' }; });
  const px = Number(cible.prix);
  const s = sectionsRelier({ elements, propositions: { meilleure: conv(r.meilleure), autres: (r.autres || []).map(conv).filter(Boolean), egalite: !!r.egalite }, max,
    cible: { titre: c.titre, marque: c.marque, taille: c.taille, couleur: c.couleur, photo: c.photo, avantMs: ts, refuses, enLigneMs: cible.genre === 'annonce' ? ts : null, prix: Number.isFinite(px) && px > 0 ? px : null, description: '' },
    lecture: { marqueDe, couleursDe, modeleDe } });
  const surs = new Set(tres.filter((p) => p && p.niveau === 'tres-probable').map((p) => txDe(p.achat)));
  return s.suggestions.map((x) => ({ tx: String(x.el.cle), sur: surs.has(String(x.el.cle)), morceaux: x.morceaux || [] }));
}
// L'ordre de la liste de gauche : les suggestions (la « très probable » de l'affectation d'abord), puis tous les autres, chacun une fois.
export function rangerGauche(liste, suggestions = []) {
  if (!Array.isArray(liste)) return { sugg: [], reste: liste };
  const par = new Map(liste.map((x) => [String(x.tx), x])), vus = new Set(), sugg = [];
  const poser = (x, s) => { if (!x || vus.has(x.tx)) return; vus.add(x.tx); sugg.push({ ...x, pour: !!(x.pour || (s && s.sur)), morceaux: (s && s.morceaux) || [] }); };
  const parS = new Map((suggestions || []).map((s) => [String(s.tx), s]));
  for (const x of liste) if (x.pour) poser(x, parS.get(String(x.tx)));
  for (const s of suggestions || []) poser(par.get(String(s.tx)), s);
  return { sugg, reste: sugg.length ? liste.filter((x) => !vus.has(x.tx)) : liste };
}
