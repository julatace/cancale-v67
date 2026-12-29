// LE JOURNAL DE L'IA, CÔTÉ LECTURE (27 déc., Julien : « On doit voir tout ce que l'IA fait ») — règles pures, sans écran.
// La ligne `vrm_ia_journal` du vendeur (écrite par le serveur : api/_lib/ia-journal.js). Rien n'est deviné : « Envoyé » seulement si
// la suite est PROUVÉE (`i`) ; « Préparé » = un message écrit dont l'envoi n'est pas prouvé ;
// « Écrit » = l'IA a répondu, la suite n'est pas connue.
import { raisonIa } from './iaClair.js';
// L'activité des réponses (app seule) vit AVANT FILTRES_IA : tout ce qui suit FILTRES_IA est recopié mot pour mot dans le panneau
// (<ia-journal-regle> de vrm-badge.js, audit-ia-journal X3).
// ── ACTIVITÉ : LES RÉPONSES AUX ACHETEURS (28 déc., Julien : « clair et visuel ») ─────────────────────────────────────────────
// Les décisions du fond (`vrm_ra_{uid}`), rangées en trois groupes : ce qui VA PARTIR (le prochain d'abord), ce qui est ENVOYÉ (« fait »
// = confirmé par Vinted), ce qui n'est PAS ENVOYÉ et pourquoi (rendu au vendeur, refusé, à vérifier, pas sûr que ce soit SA vente).
// Rien n'est deviné : un envoi « en vol » depuis plus de 10 min est « pas envoyé · à vérifier » ; un essai n'est jamais « envoyé ».
export const ACTIVITE_JOURS = 7;
export function etatActivite(x, maintenant) {
  if (!x || typeof x !== 'object') return null;
  if (x.essai) return x.etat === 'saute' ? null : 'essai';
  if (x.etat === 'fait') return 'envoyee';
  if (x.etat === 'envol') return maintenant - (Number(x.envolAt) || Number(x.at) || 0) > 600000 ? 'pasenvoyee' : 'avenir';
  if (x.etat === 'prevu' || x.etat === 'attente') return 'avenir';
  if (['au_vendeur', 'refuse', 'incertain'].includes(x.etat) || (x.etat === 'saute' && x.raison === 'role_pas_su')) return 'pasenvoyee';
  return null;
}
export function activiteReponses(l, maintenant, jours = ACTIVITE_JOURS) {
  const g = { avenir: [], envoyee: [], pasenvoyee: [] };
  for (const x of Array.isArray(l) ? l : []) {
    if (!x || !x.conv || !(Number(x.at) > maintenant - jours * 864e5)) continue;
    const e = etatActivite(x, maintenant); if (!e) continue;
    const quand = e === 'envoyee' ? Number(x.finAt) || Number(x.at) : e === 'avenir' ? Number(x.du) || Number(x.at) : Number(x.finAt) || Number(x.at);
    const photo = /^https:\/\/[\w.-]+\//.test(String(x.photo || '')) ? String(x.photo) : '';
    const r = { cle: String(x.uid || '') + ':' + String(x.id || ''), uid: String(x.uid || ''), conv: String(x.conv), pseudo: String(x.pseudo || ''), titre: String(x.titre || ''), photo, etat: e, attente: x.etat === 'attente' || !!x.attend, quand, texte: String(x.texte || ''), raison: e === 'pasenvoyee' ? raisonIa(x) : '' };
    (e === 'essai' ? g.pasenvoyee : g[e]).push(r);
  }
  g.avenir.sort((a, b) => a.quand - b.quand); g.envoyee.sort((a, b) => b.quand - a.quand); g.pasenvoyee.sort((a, b) => b.quand - a.quand);
  return g;
}
export const FILTRES_IA = Object.freeze({ tout: null, envoyes: 'envoye', prepares: 'prepare', messages: ['favori', 'reponse'], annonces: ['annonce', 'categorie'], prix: ['prix'], emails: ['email'] });
export const MOTS_CHAMPS_IA = Object.freeze({ message: 'message', texte: 'message', reponse: 'message', titre: 'titre', description: 'description', categorie: 'categorie', choix: 'choix', marque: 'marque', modele: 'modele', taille: 'taille', etat: 'etat',
  couleur: 'couleur', couleurs: 'couleur', couleur2: 'couleur', matiere: 'matiere', matieres: 'matiere', prix: 'prix', prixEstime: 'prix', min: 'min', max: 'max', confiance: 'confiance', raison: 'raison', motsCles: 'mots', defautsVus: 'defauts',
  code: 'code', suivi: 'suivi', lieu: 'lieu', limite: 'limite', transaction: 'transaction', montant: 'montant' });
export const etatIa = (x) => (x && x.i === 'envoye' ? 'envoye' : x && x.i === 'fiche' ? 'fiche' : x && x.r === 'rate' ? 'rate' : x && ['favori', 'reponse'].includes(x.s) ? 'prepare' : 'ecrit');
// L'heure qui compte : celle de l'envoi (ou de la fiche) quand il est prouvé, sinon celle où l'IA a écrit.
export const quandIa = (x) => Number((x && x.i && x.iAt) || (x && x.at)) || 0;
export function actionsIa(liste, filtre = 'tout') {
  const f = FILTRES_IA[filtre] || null;
  return (Array.isArray(liste) ? liste : []).filter((x) => x && Number(x.at) > 0 && (!f || (Array.isArray(f) ? f.includes(x.s) : etatIa(x) === f))).sort((a, b) => quandIa(b) - quandIa(a));
}
// Par jour (celui de l'écran), le plus récent d'abord : [{ jour: minuit en ms, l: [...] }].
export function joursIa(l) {
  const r = [];
  for (const x of l) { const d = new Date(quandIa(x)); d.setHours(0, 0, 0, 0); const j = d.getTime(), der = r[r.length - 1]; if (der && der.jour === j) der.l.push(x); else r.push({ jour: j, l: [x] }); }
  return r;
}
// Le texte principal d'une action : ce qui est VRAIMENT parti, sinon le message, sinon la description ou le titre écrits.
export function texteIa(x) {
  if (!x) return ''; if (x.p) return String(x.p);
  const e = Array.isArray(x.e) ? x.e : [];
  if (x.s === 'prix') { const v = (k) => Number((e.find((y) => y[0] === k) || [])[1]); const p = v('prix'), c = (e.find((y) => y[0] === 'raison') || [])[1] || ''; if (p > 0) return `${p} €${v('min') > 0 && v('max') > 0 ? ` (${v('min')} – ${v('max')} €)` : ''}${c ? ' · ' + c : ''}`; }
  for (const k of ['message', 'texte', 'reponse', 'description', 'titre']) { const c = e.find((y) => y[0] === k); if (c) return String(c[1]); }
  return e.slice(0, 4).map((c) => c[1]).join(' · ');
}
export function champsIa(x) {
  const vus = new Set();
  return (Array.isArray(x && x.e) ? x.e : []).filter((c) => { const k = c.join('\u0001'); if (vus.has(k)) return false; vus.add(k); return true; }).map(([k, v]) => ({ cle: MOTS_CHAMPS_IA[k] || 'autre', valeur: String(v) }));
}
export function comptesIa(liste, debutJour) {
  const l = actionsIa(liste); return { jour: l.filter((x) => Number(x.at) >= debutJour).length, envoyes: l.filter((x) => x.i === 'envoye').length, total: l.length,
    envoyesJour: l.filter((x) => etatIa(x) === 'envoye' && quandIa(x) >= debutJour).length, preparesJour: l.filter((x) => etatIa(x) === 'prepare' && quandIa(x) >= debutJour).length };
}
