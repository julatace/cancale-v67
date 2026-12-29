// ═══════════════════════════════════════════════════════════════════════════
//  « ACHAT VIA KOPS » SUR UN E-MAIL (29 déc., lot kops-achats — Julien : « les mails de Kops doivent être reliables… quand on les
//  reçoit, ça doit afficher pareil dans l'extension, si l'achat vient de Kops ») — module PUR, partagé par le serveur et l'app.
//  ⚠️ §5 IDENTITÉ : un e-mail se relie à un achat lu sur Kops par SON n° de transaction (reçu d'achat), SON n° de suivi ou SON code
//     de retrait (e-mail du transporteur, colis entrant) — jamais par le sujet, le titre, la marque ou la taille. Une identité portée
//     par DEUX achats ne relie à aucun (« ! » dans l'index).
//  ⚠️ Le propriétaire : l'index est la ligne `kops_index` de CE vendeur (filtre `owner`, la même que la ligne de l'e-mail, rangée
//     par SON adresse de réception) ; aucune autre ligne n'est lue.
//  L'index est publié par l'app (src/App.jsx `publierKopsASuivre`, sur les achats Kops rangés par l'extension) : `i` = { clé → « état|tx » }.
//  Le serveur le lit en SCALAIRES, une projection par identité de la page (`data->i->>xNNN`), jamais `select=data`.
// ═══════════════════════════════════════════════════════════════════════════
export const ID_KOPS_INDEX = 'kops_index';
export const KOPS_INDEX_MAX = 3000;
// Les états d'un achat, tels que l'écran Achats les dit (src/App.jsx `etapeAchat`), en codes courts (traduits par l'écran).
export const ETATS_ACHAT_EMAIL = ['paye', 'encours', 'route', 'retirer', 'arrive', 'valide', 'annule', 'rembourse', 'retour', 'litige', 'suspendue', 'averifier'];
export const normIdent = (v) => String(v == null ? '' : v).toUpperCase().replace(/[^A-Z0-9]/g, '');
const BON = /^[A-Z0-9]{4,40}$/;
// Les identités d'achat qu'un RÉSUMÉ d'e-mail porte (api/_lib/resume-email.js) : n° de transaction d'un reçu d'achat Vinted ;
// n° de suivi et code de retrait d'un colis ENTRANT. Une vente, un bordereau, un colis sortant : aucune.
export function identitesResume(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return [];
  const out = [];
  if (r.t === 'achat') { const tx = normIdent(r.tx); if (/^\d{5,20}$/.test(tx)) out.push('x' + tx); }
  if (r.t === 'suivi' && r.sens !== 'sortant') {
    const s = normIdent(r.s); if (BON.test(s) && s.length >= 8) out.push('s' + s);
    const c = normIdent(r.code); if (BON.test(c)) out.push('c' + c);
  }
  return out;
}
// L'index à publier, depuis les achats Kops (`{ cle → rec }`) et l'état que l'écran Achats leur donne (`etatDe(rec)` → un code
// d'ETATS_ACHAT_EMAIL). Une identité portée par deux achats ⇒ « ! » (ne relie à aucun). `null` si les achats ne sont pas lus.
export function indexKops(achats, etatDe) {
  if (!achats || typeof achats !== 'object') return null;
  const i = {}, ajout = (k, v) => { if (!(k in i)) i[k] = v; else if (i[k] !== v) i[k] = '!'; };
  let n = 0;
  const recs = Object.values(achats).filter((r) => r && r.via === 'kops')
    .sort((a, b) => (Date.parse(b.commandee || '') || 0) - (Date.parse(a.commandee || '') || 0) || String(a.cle).localeCompare(String(b.cle)));
  for (const r of recs) {
    const tx = normIdent(r.tx); if (!/^\d{5,20}$/.test(tx)) continue;
    let e = ''; try { e = etatDe ? etatDe(r) : ''; } catch (_) { e = ''; }
    if (!ETATS_ACHAT_EMAIL.includes(e)) e = 'averifier';
    const v = e + '|' + tx;
    ajout('x' + tx, v);
    const s = normIdent(r.suivi); if (BON.test(s) && s.length >= 8) ajout('s' + s, v);
    const c = normIdent(r.codeRetrait); if (BON.test(c)) ajout('c' + c, v);
    if (++n >= KOPS_INDEX_MAX) break;
  }
  return i;
}
// L'achat Kops d'UN e-mail : ses identités, lues dans l'index (`valeurs` : { clé → « état|tx » | « ! » | absent }). Deux identités
// du même e-mail qui désignent deux achats différents, ou une identité ambiguë ⇒ null (jamais deviné). Rend { via, tx, etat }.
export function achatKopsDe(resume, valeurs) {
  if (!valeurs || typeof valeurs !== 'object') return null;
  let trouve = null;
  for (const k of identitesResume(resume)) {
    const v = valeurs[k];
    if (v == null || v === '') continue;
    if (v === '!') return null;
    const m = /^([a-z]{3,12})\|(\d{5,20})$/.exec(String(v));
    if (!m || !ETATS_ACHAT_EMAIL.includes(m[1])) continue;
    if (trouve && trouve.tx !== m[2]) return null;
    trouve = { via: 'kops', tx: m[2], etat: m[1] };
  }
  return trouve;
}
// La projection d'une page d'e-mails : une colonne par identité (alias k0, k1…), au plus 150. Rend { select, cles } ou null.
export function projectionIndex(resumes) {
  const cles = [...new Set((resumes || []).flatMap(identitesResume))].slice(0, 150);
  if (!cles.length) return null;
  return { cles, select: cles.map((k, j) => `k${j}:data->i->>${k}`).join(',') };
}
// Pose `achatOutil` sur chaque e-mail de la page, d'UNE lecture de SA ligne `kops_index`. Lecture ratée ⇒ rien posé (pas su ≠ rien).
export async function annoterAchatsKops(emails, { lire, owner }) {
  const liste = Array.isArray(emails) ? emails : [];
  const p = projectionIndex(liste.map((e) => e && e.resume));
  if (!p || typeof lire !== 'function' || !owner) return liste;
  let r = null;
  try { r = await lire(`owner=eq.${encodeURIComponent(owner)}&id=eq.${ID_KOPS_INDEX}&select=${p.select}&limit=1`); } catch (_) { r = null; }
  if (!Array.isArray(r) || !r[0]) return liste;
  const valeurs = {}; p.cles.forEach((k, j) => { if (r[0]['k' + j] != null) valeurs[k] = r[0]['k' + j]; });
  for (const e of liste) { const a = e && achatKopsDe(e.resume, valeurs); if (a) e.achatOutil = a; }
  return liste;
}
// L'étape d'un achat (src/App.jsx `etapeAchat`) ⇒ son code. « pas su » (aucune étape, état inconnu) ⇒ « à vérifier », jamais deviné.
export function codeEtapeAchat(st) {
  if (!st || typeof st !== 'object') return 'averifier';
  if (st.suspendue) return 'suspendue';
  if (st.litige) return 'litige';
  if (st.retour) return 'retour';
  if (st.inconnu || st.aVerifier) return 'averifier';
  if (st.step === 0) return st.label === 'Remboursé' ? 'rembourse' : 'annule';
  if (st.step === 4) return st.valide ? 'valide' : 'arrive';
  if (st.step === 3) return 'retirer';
  if (st.step === 2) return 'route';
  if (st.label === 'Payé') return 'paye';
  if (st.label === 'En cours') return 'encours';
  return 'averifier';
}
// L'empreinte d'un index (l'app ne réécrit pas une ligne inchangée).
export function empreinteIndex(i) {
  const t = JSON.stringify(Object.keys(i || {}).sort().map((k) => [k, i[k]]));
  let h = 5381; for (let j = 0; j < t.length; j++) h = ((h * 33) ^ t.charCodeAt(j)) >>> 0;
  return h.toString(36) + '.' + t.length.toString(36);
}
