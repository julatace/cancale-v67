// ════════════════════════════════════════════════════════════════════════════
//  LA DESCRIPTION eBAY ÉCRITE PAR L'IA (23 déc. 2026, lot ebay-publier-ia) — RÈGLES PURES
// ════════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « l'IA écrit la description (bien présentée sur mobile, sans code refusé), en s'appuyant sur les
// modèles de description du vendeur s'il en a (ses textes / conditions par catégorie) ».
//  · Le TEXTE de l'IA est nettoyé : aucune balise, aucun lien, e-mail ni téléphone (eBay interdit de faire sortir
//    l'acheteur d'eBay), borné.
//  · SON MODÈLE (par catégorie eBay, sinon son modèle général) est la charpente : {description}, {mesures}, {etat},
//    {titre} y sont remplacés ; un modèle sans {description} reçoit le texte de l'IA AU-DESSUS (ses conditions
//    restent en bas, mot pour mot). Rien de SON texte n'est réécrit.
//  · Le HTML envoyé à eBay est SIMPLE et lisible au téléphone (police 16 px, aucune largeur fixe, listes, gras) et
//    ne contient AUCUN « contenu actif » qu'eBay refuse : ni script, ni iframe, ni objet, ni formulaire, ni attribut
//    on…, ni javascript:, ni lien (https://www.ebay.fr/help/policies/listing-policies/links-policy?id=4251 et
//    « contenu actif » : https://www.ebay.fr/help/selling/listings/creating-managing-listings/active-content?id=4729).
//    `codeRefuse` le vérifie sur ce qui partira.
// ════════════════════════════════════════════════════════════════════════════

export const DESCRIPTION_IA_MAX = 1500;     // le texte de l'IA (sans le modèle)
export const MODELE_MAX = 4000;
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const RE_LIEN = /(https?:\/\/\S+|www\.\S+|\b[a-z0-9-]+\.(com|fr|net|org|io|me|ly|shop|store)\b\S*)/gi;
const RE_EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/gi;
const RE_TEL = /(\+\d[\d\s.-]{7,}\d|\b0\d([\s.-]?\d{2}){4}\b)/g;

// Le texte rendu par l'IA, rendu SÛR : sans balise, sans lien / e-mail / téléphone, espaces propres, borné.
export function nettoyerTexteIa(s, max = DESCRIPTION_IA_MAX) {
  let t = String(s == null ? '' : s).replace(/<\s*(script|style)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(RE_EMAIL, '').replace(RE_LIEN, '').replace(RE_TEL, '');
  t = t.replace(/\r/g, '').split('\n').map((l) => l.replace(/[ \t]+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (t.length > max) { const c = t.slice(0, max); const p = Math.max(c.lastIndexOf('. '), c.lastIndexOf('\n')); t = (p > max * 0.6 ? c.slice(0, p + 1) : c).trim(); }
  return t;
}

// SON modèle pour cette catégorie : `modeles` = { parCategorie: { [categoryId]: texte }, general: texte } (SES textes).
export function modeleDuVendeur(modeles, categorieId) {
  const m = modeles && typeof modeles === 'object' ? modeles : {};
  const pc = m.parCategorie && typeof m.parCategorie === 'object' ? m.parCategorie : {};
  const id = String(categorieId || '');
  const t = (id && typeof pc[id] === 'string' && pc[id].trim()) ? pc[id] : (typeof m.general === 'string' ? m.general : '');
  return String(t || '').slice(0, MODELE_MAX);
}

// La description (texte) : SON modèle comme charpente, le texte de l'IA dedans. `etat` : { label, definition } (nom
// officiel d'eBay) ; `mesures` : le bloc de mesures.js ; `titre`.
export function composerDescriptionIa({ texteIa = '', modele = '', mesures = '', etat = null, titre = '' } = {}) {
  const texte = nettoyerTexteIa(texteIa);
  const lEtat = etat && etat.label ? ('État : ' + etat.label + (etat.definition ? ' — ' + etat.definition : '')) : '';
  const m = String(modele || '').trim();
  if (!m) return [texte, lEtat, mesures].filter((x) => String(x || '').trim()).join('\n\n');
  const a = m.includes('{description}');
  let out = m.replace(/\{description\}/g, texte).replace(/\{mesures\}/g, mesures || '').replace(/\{etat\}/g, lEtat).replace(/\{titre\}/g, String(titre || ''));
  if (!a) out = [texte, !m.includes('{etat}') ? lEtat : '', !m.includes('{mesures}') ? mesures : '', out].filter((x) => String(x || '').trim()).join('\n\n');
  return out.replace(/\n{3,}/g, '\n\n').trim();
}

// Le HTML pour eBay, lisible au téléphone. Lignes « • » ou « - » ⇒ liste ; une ligne seule qui finit par « : » ou un
// titre de bloc court suivi d'une liste ⇒ gras ; le reste ⇒ paragraphes. Tout le texte est échappé.
export function htmlMobile(texte) {
  const blocs = String(texte == null ? '' : texte).replace(/\r/g, '').split(/\n{2,}/).map((b) => b.split('\n').map((l) => l.trim()).filter(Boolean)).filter((b) => b.length);
  const h = [];
  for (const b of blocs) {
    let i = 0;
    const puce = (l) => /^[•\-–]\s+/.test(l);
    if (b.length > 1 && !puce(b[0]) && b.slice(1).every(puce) && b[0].length <= 60) { h.push('<p style="margin:16px 0 6px"><b>' + esc(b[0].replace(/:\s*$/, '')) + '</b></p>'); i = 1; }
    let liste = [];
    const fermer = () => { if (liste.length) { h.push('<ul style="margin:0 0 12px;padding-left:20px">' + liste.map((x) => '<li style="margin:2px 0">' + esc(x) + '</li>').join('') + '</ul>'); liste = []; } };
    const para = [];
    const fermerP = () => { if (para.length) { h.push('<p style="margin:0 0 12px">' + para.map(esc).join('<br>') + '</p>'); para.length = 0; } };
    for (; i < b.length; i++) {
      if (puce(b[i])) { fermerP(); liste.push(b[i].replace(/^[•\-–]\s+/, '')); } else { fermer(); para.push(b[i]); }
    }
    fermer(); fermerP();
  }
  return '<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#111111;max-width:100%;word-wrap:break-word">' + h.join('') + '</div>';
}

// Le code qu'eBay refuse, trouvé dans un HTML : [] = rien. (Une description qui le contient n'est pas envoyée.)
const REFUS = Object.freeze([
  ['script', /<\s*script\b/i], ['iframe', /<\s*i?frame\b/i], ['objet', /<\s*(object|embed|applet)\b/i],
  ['formulaire', /<\s*(form|input|button|select|textarea)\b/i], ['evenement', /\son[a-z]+\s*=/i], ['javascript', /javascript\s*:/i],
  ['lien', /<\s*a\b[^>]*\bhref\s*=/i], ['import', /@import|<\s*link\b|<\s*meta\b|<\s*base\b/i], ['http', /\bsrc\s*=\s*["']?\s*http:/i],
]);
// Seules les BALISES sont jugées (un texte échappé, « &lt;img onerror=… », n'est que du texte affiché).
export function codeRefuse(html) {
  const s = (String(html == null ? '' : html).match(/<[^>]*>?/g) || []).join(' ');
  return REFUS.filter(([, re]) => re.test(s)).map(([k]) => k);
}
