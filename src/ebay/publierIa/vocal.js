// ════════════════════════════════════════════════════════════════════════════
//  LA COMMANDE VOCALE (23 déc. 2026, lot ebay-publier-ia)
// ════════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « commande vocale (« publie l'article 12 sur eBay à 39 € », reconnaissance vocale du navigateur) ».
//  · La reconnaissance est celle du NAVIGATEUR (SpeechRecognition) : aucune clé, aucun service payé (§2.9). Absente
//    ⇒ le micro ne s'affiche pas (rien de promis).
//  · La phrase est LUE par une règle stricte : un verbe (publie, mets en ligne), un N° (« article 12 », « numéro B125 »),
//    un site (eBay), un prix (« à 39 € », « 39 euros 50 »). Un morceau manquant ou douteux ⇒ rien ne se fait, la phrase
//    entendue est dite, avec ce qui manque.
//  · La commande OUVRE la publication eBay de CET article (identité : le N°, `cleNum`) avec ce prix — elle ne PUBLIE
//    pas : le récapitulatif, la question du prix et SON toucher « Publier » restent (aucune confirmation retirée).
// ════════════════════════════════════════════════════════════════════════════

const MOTS_NOMBRES = Object.freeze({ zero: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10,
  onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60, cent: 100 });
const norme = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, ' ');
const nombreMot = (m) => (Object.prototype.hasOwnProperty.call(MOTS_NOMBRES, m) ? MOTS_NOMBRES[m] : null);

// Lit la phrase. Rend { ok: true, action: 'publier', site: 'ebay', numero, prixC } ou { ok: false, manque: [..], entendu }.
export function lireCommande(phrase) {
  const t = ' ' + norme(phrase).replace(/[^a-z0-9,.€ ]+/g, ' ').replace(/\s+/g, ' ') + ' ';
  const manque = [];
  const verbe = /\b(publie|publier|publiez|mets en ligne|met en ligne|mettre en ligne|vends|vendre)\b/.test(t);
  if (!verbe) manque.push('verbe');
  const site = /\b(e ?bay|ibay|ebe)\b/.test(t) ? 'ebay' : '';
  if (!site) manque.push('site');
  let numero = '';
  const mn = /\b(?:article|numero|n|no|num)\s*(?:n\s*)?([a-z]?\s?\d{1,6})\b/.exec(t);
  if (mn) numero = mn[1].replace(/\s+/g, '').toUpperCase();
  else { const mw = /\b(?:article|numero)\s+([a-z]+)\b/.exec(t); const v = mw ? nombreMot(mw[1]) : null; if (v != null && v > 0) numero = String(v); }
  if (!numero) manque.push('numero');
  let prixC = null;
  const mp = /\b(?:a|pour|au prix de)\s+(\d{1,5})(?:\s*[,.]\s*(\d{1,2}))?\s*(?:€|euros?)?(?:\s+(\d{1,2})\b(?!\s*(?:article|numero)))?/.exec(t);
  if (mp) {
    const e = Number(mp[1]); const c = mp[2] != null ? Number(mp[2].padEnd(2, '0')) : mp[3] != null ? Number(String(mp[3]).padEnd(2, '0')) : 0;
    if (e > 0 && c < 100) prixC = e * 100 + c;
  }
  if (prixC == null) manque.push('prix');
  if (manque.length) return { ok: false, manque, entendu: String(phrase || '').trim().slice(0, 200) };
  return { ok: true, action: 'publier', site, numero, prixC, entendu: String(phrase || '').trim().slice(0, 200) };
}

export function reconnaissanceDisponible(w = (typeof window !== 'undefined' ? window : null)) {
  return !!(w && (w.SpeechRecognition || w.webkitSpeechRecognition));
}

// Écoute UNE phrase. Rend une promesse { ok: true, phrase } ou { ok: false, raison: 'absente'|'refus'|'rien'|'panne' }.
export function ecouterUnePhrase({ langue = 'fr-FR', w = (typeof window !== 'undefined' ? window : null), delaiMs = 8000 } = {}) {
  return new Promise((resolve) => {
    const R = w && (w.SpeechRecognition || w.webkitSpeechRecognition);
    if (!R) { resolve({ ok: false, raison: 'absente' }); return; }
    let fini = false; const fin = (x) => { if (!fini) { fini = true; try { rec.stop(); } catch (_) {} resolve(x); } };
    const rec = new R();
    rec.lang = langue; rec.interimResults = false; rec.maxAlternatives = 1; rec.continuous = false;
    rec.onresult = (e) => { const p = e && e.results && e.results[0] && e.results[0][0] ? String(e.results[0][0].transcript || '') : ''; fin(p ? { ok: true, phrase: p } : { ok: false, raison: 'rien' }); };
    rec.onerror = (e) => fin({ ok: false, raison: e && (e.error === 'not-allowed' || e.error === 'service-not-allowed') ? 'refus' : e && e.error === 'no-speech' ? 'rien' : 'panne' });
    rec.onend = () => fin({ ok: false, raison: 'rien' });
    try { rec.start(); } catch (_) { fin({ ok: false, raison: 'panne' }); }
    setTimeout(() => fin({ ok: false, raison: 'rien' }), delaiMs);
  });
}
