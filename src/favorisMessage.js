// ── MESSAGE ET OFFRE DES FAVORIS, INSPIRÉS DE VINTEX (29 octobre) ─────────
// Julien, captures de Vintex à l'appui : « inspire-toi si tu trouves ça bien ».
// Repris : les variables du message ({username}, {a|b} variante) et l'offre
// « Diminuer (% ou €) / Fixer à », avec arrondi.
// ⚠️ Ce bloc est RECOPIÉ dans l'extension (background.js, entre les balises
// <favoris-message-regle>) : le test `favoris-message.test.mjs` exige les deux
// copies identiques. Changer l'une sans l'autre le rend rouge.
// <favoris-message-regle>
// (12 nov., 5.370 — sa demande) {pseudo} (= {username}), {article} (le titre de l'annonce
// lu dans CE fil, sinon « cet article ») et {prix} (le prix de l'offre faite, sinon celui de
// l'annonce ; inconnu ⇒ le message ne part pas : `prixRequisFavori`).
const VARIABLES_FAVORI = ['username', 'pseudo', 'article', 'prix'];
function erreurVariablesFavori(modele) {
  const texte = String(modele || '');
  const reste = texte.replace(/\{([^{}]*)\}/g, (tout, dedans) => {
    if (VARIABLES_FAVORI.includes(dedans)) return '';
    const options = dedans.split('|');
    if (options.length >= 2 && options.every((o) => o.length <= 200)) return '';
    return '\u0000' + tout + '\u0000';
  });
  const inconnue = /\u0000(\{[^{}]*\})\u0000/.exec(reste);
  if (inconnue) return 'Variable inconnue : ' + inconnue[1].slice(0, 40) + '. Utilise {pseudo}, {article}, {prix} ou {a|b} (au moins deux choix séparés par |).';
  if (/[{}]/.test(reste)) return 'Une accolade n’est pas fermée. Utilise {pseudo}, {article}, {prix} ou {a|b}.';
  return '';
}
function prixRequisFavori(modele) { return /\{prix\}/.test(String(modele || '')); }
// 30 déc. : `langue` (celle du message, ex. « en ») ⇒ le montant écrit comme dans CE pays (Intl : en « €60.80 », nl « € 60,80 »,
//   fr/de/es/it/pt/pl « 60,80 € ») ; sans langue, l'écriture d'avant, inchangée (« 60,80 € », « 61 € »).
const PRIX_LOCALES_FAVORI = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE', nl: 'nl-NL', pt: 'pt-PT', pl: 'pl-PL' };
function prixTexteFavori(v, langue) {
  const n = Number(v);
  if (!(isFinite(n) && n > 0)) return '';
  const c = Math.round(n * 100);
  const loc = langue && PRIX_LOCALES_FAVORI[langue];
  if (loc && typeof Intl !== 'undefined') {
    try { return new Intl.NumberFormat(loc, { style: 'currency', currency: 'EUR', minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: c % 100 ? 2 : 0, useGrouping: false }).format(c / 100).replace(/[\u00a0\u202f]/g, ' '); } catch (_) {}
  }
  return (c % 100 ? (c / 100).toFixed(2).replace('.', ',') : String(c / 100)) + ' €';
}
// (30 déc., Julien : « les messages favoris doivent être mieux ») LE NOM COURT de l'article pour {article} : le titre de l'annonce sans sa taille,
//   son état ni ses mots-clés (« Nike Dunk Low Panda taille 42 TBE #sneakers » ⇒ « Nike Dunk Low Panda ») — un message humain ne recopie pas
//   un titre de 80 caractères. Rien n'est inventé : seuls des mots du titre restent, dans leur ordre ; trop peu ⇒ le titre tel quel (coupé).
const ARTICLE_COURT_MAX = 42;
function articleCourtFavori(titre) {
  const t0 = String(titre == null ? '' : titre).replace(/[{}]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t0) return '';
  let t = t0.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, ' ').replace(/#[\p{L}\p{N}_-]+/gu, ' ')
    .split(/\s+[-–—|\/•·]\s+|\s*[|•]\s*|\s*\(/)[0]
    .replace(/\b(?:taille|pointure|size|talla|taglia|gr(?:ö|oe)(?:ß|ss)e|gr\.|t\.?)\s*:?\s*\d{2}(?:[.,]5|\s?½|\s1\/2|\s2\/3|\s1\/3)?\b/giu, ' ')
    .replace(/\b(?:taille|size|talla|taglia)\s*:?\s*(?:xxs|xs|s|m|l|xl|xxl|xxxl)\b/giu, ' ')
    .replace(/\b(?:eu|eur|fr|us|uk)\s*\d{1,2}(?:[.,]5)?\b|\b\d{1,2}(?:[.,]5)?\s*(?:eu|eur|fr|us|uk)\b/giu, ' ')
    .replace(/\b(?:(?:tr[èe]s\s+)?bon\s+[ée]tat|excellent\s+[ée]tat|parfait\s+[ée]tat|[ée]tat\s+neuf|comme\s+neu(?:f|ve|fs|ves)|neu(?:f|ve|fs|ves)|jamais\s+port[ée]e?s?|avec\s+[ée]tiquettes?|sans\s+[ée]tiquettes?|tbe|be|nwt|vnds|ds|brand\s+new|like\s+new|ottim[eoi]\s+(?:condizioni|stato)|buon[eo]\s+(?:condizioni|stato)|perfett[eoi]\s+condizioni|come\s+nuov[aoie]|buen\s+estado|perfecto\s+estado|como\s+nuev[ao]s?|sehr\s+gut(?:er\s+zustand)?|guter\s+zustand|wie\s+neu|nuov[aoie]|nuev[aoe]s?|neuwertig|ungetragen)\b/giu, ' ')
    .replace(/\s+/g, ' ').replace(/^[\s,.;:!-]+|[\s,.;:!-]+$/g, '').replace(/\s(?:3[4-9]|4[0-9])(?:[.,]5)?$/, '').trim();
  if (t.replace(/[^\p{L}]/gu, '').length < 3) t = t0;
  if (t.length > ARTICLE_COURT_MAX) { const m = t.slice(0, ARTICLE_COURT_MAX + 1).split(' '); if (m.length > 1) m.pop(); t = m.join(' ').replace(/[\s,.;:!-]+$/g, ''); }
  return t.slice(0, ARTICLE_COURT_MAX) || t0.slice(0, ARTICLE_COURT_MAX);
}
function personnaliserMessageFavori(modele, pseudo, hasard, infos) {
  const tirer = typeof hasard === 'function' ? hasard : Math.random;
  const nom = typeof pseudo === 'string' ? pseudo.replace(/[{}\s]+/g, ' ').trim().slice(0, 80) : '';
  const x = infos && typeof infos === 'object' ? infos : {};
  const article = typeof x.article === 'string' && x.article.replace(/[{}\s]+/g, ' ').trim() ? articleCourtFavori(x.article) || 'cet article' : 'cet article';
  const prix = prixTexteFavori(x.prix, typeof x.langue === 'string' ? x.langue : '');
  return String(modele || '')
    .replace(/\{([^{}]*)\}/g, (tout, dedans) => {
      if (dedans === 'username' || dedans === 'pseudo') return nom;
      if (dedans === 'article') return article;
      if (dedans === 'prix') return prix;
      const options = dedans.split('|');
      if (options.length < 2) return tout;
      return options[Math.min(options.length - 1, Math.floor(tirer() * options.length))];
    })
    .split('\n').map((l) => l.replace(/[ \t]{2,}/g, ' ').replace(/ +([,.])/g, '$1').trim()).join('\n')
    .replace(/\n{3,}/g, '\n\n').trim();
}
// Le prix de l'offre, au centime, comme Vinted l'écrit (« 45.00 ») ; jamais ≥ au
// prix de l'annonce, jamais sous 1 €. offre = {mode:'pct'|'euros'|'prix', valeur, arrondi}.
function prixOffreFavori(montant, offre) {
  const m = Number(montant);
  if (!(isFinite(m) && m > 0) || !offre || typeof offre !== 'object') return null;
  const base = Math.round(m * 100), v = Number(offre.valeur);
  let c;
  if (offre.mode === 'pct') { if (!(Number.isInteger(v) && v >= 1 && v <= 99)) return null; c = Math.round(base * (100 - v) / 100); }
  else if (offre.mode === 'euros') { if (!(isFinite(v) && v > 0)) return null; c = base - Math.round(v * 100); }
  else if (offre.mode === 'prix') { if (!(isFinite(v) && v > 0)) return null; c = Math.round(v * 100); }
  else return null;
  if (offre.arrondi === true) c = Math.floor(c / 100) * 100;
  if (c < 100 || c >= base) return null;
  return (c / 100).toFixed(2);
}
// </favoris-message-regle>
export { articleCourtFavori, erreurVariablesFavori, personnaliserMessageFavori, prixOffreFavori, prixRequisFavori, prixTexteFavori, VARIABLES_FAVORI };
export const aDesVariablesFavori = (m) => /[{}]/.test(String(m || ''));
