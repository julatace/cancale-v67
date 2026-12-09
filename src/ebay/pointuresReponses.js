// ═════════════════════════════════════════════════════════════════════════════
//  LES RÉPONSES D'UNE PAIRE AUX QUESTIONS eBay (9 déc. 2026, lot ebay-fiche-texte)
// ═════════════════════════════════════════════════════════════════════════════
// Prolonge les modèles du CRM (src/crm/ModelesReponse.jsx) : des réponses toutes faites, remplies avec les
// infos CERTAINES de CETTE paire (reliée par l'ItemID puis le N° de SON SKU — jamais par titre) :
//   • la taille de la fiche, et ses conversions seulement par la table de SA marque et de SON genre
//     (src/ebay/pointures.js) — sans table, la taille seule ;
//   • l'état enregistré sur Vinted ; les défauts, la taille réelle, la semelle en cm qu'IL a saisis
//     (src/infosPaire.js) ;
//   • le lien de l'annonce eBay (ses photos).
// Une réponse dont une info manque n'est pas proposée remplie : elle dit ce qui manque (jamais un « {taille} »
// envoyé, jamais une info inventée). Un toucher REMPLIT le champ ; il relit, il envoie par SON « Envoyer »
// (la route `repondre`, confirmée) — ce module n'envoie rien.
// Les mots sont ENVOYÉS à l'acheteur : ils suivent la langue de son message (comme src/infosPaire.js),
// pas la langue de l'écran ; les libellés de l'écran passent par tr().
// Module PUR, exécuté par scripts/audit-ebay-fiche-texte.cjs.
// ═════════════════════════════════════════════════════════════════════════════
import { convertirPointure, lirePointure, texteValeur } from './pointures.js';
import { motEtat } from './titre.js';

const PH = {
  fr: { bonjour: 'Bonjour,', merci: 'Merci pour votre question !', taille: 'La paire est en taille {t}.', conv: 'Soit US {us} et UK {uk} (table {table}).',
    etat: 'État : {e}.', defauts: 'Défauts : {d}.', reelle: 'Taille réelle : {r}.', semelle: 'Longueur de semelle intérieure : {cm} cm.', photos: 'Toutes les photos sont sur l’annonce : {lien}', fin: 'Bonne journée !' },
  en: { bonjour: 'Hello,', merci: 'Thanks for your question!', taille: 'This pair is size {t}.', conv: 'That is US {us} and UK {uk} ({table} chart).',
    etat: 'Condition: {e}.', defauts: 'Flaws: {d}.', reelle: 'True fit: {r}.', semelle: 'Insole length: {cm} cm.', photos: 'All photos are on the listing: {lien}', fin: 'Have a nice day!' },
  de: { bonjour: 'Hallo,', merci: 'Danke für Ihre Frage!', taille: 'Das Paar hat Größe {t}.', conv: 'Also US {us} und UK {uk} (Tabelle {table}).',
    etat: 'Zustand: {e}.', defauts: 'Mängel: {d}.', reelle: 'Passform: {r}.', semelle: 'Innensohle: {cm} cm.', photos: 'Alle Fotos sind im Angebot: {lien}', fin: 'Einen schönen Tag!' },
  it: { bonjour: 'Buongiorno,', merci: 'Grazie per la domanda!', taille: 'Il paio è taglia {t}.', conv: 'Cioè US {us} e UK {uk} (tabella {table}).',
    etat: 'Condizioni: {e}.', defauts: 'Difetti: {d}.', reelle: 'Vestibilità: {r}.', semelle: 'Lunghezza soletta: {cm} cm.', photos: 'Tutte le foto sono nell’inserzione: {lien}', fin: 'Buona giornata!' },
  es: { bonjour: 'Hola,', merci: '¡Gracias por su pregunta!', taille: 'El par es talla {t}.', conv: 'Es decir US {us} y UK {uk} (tabla {table}).',
    etat: 'Estado: {e}.', defauts: 'Defectos: {d}.', reelle: 'Talla real: {r}.', semelle: 'Largo de plantilla: {cm} cm.', photos: 'Todas las fotos están en el anuncio: {lien}', fin: '¡Que tenga un buen día!' },
};
const GENRE = { fr: { homme: 'homme', femme: 'femme' }, en: { homme: 'men', femme: 'women' }, de: { homme: 'Herren', femme: 'Damen' }, it: { homme: 'uomo', femme: 'donna' }, es: { homme: 'hombre', femme: 'mujer' } };
const MARQUE_TABLE = { nike: 'Nike', adidas: 'adidas', newbalance: 'New Balance', asics: 'ASICS', puma: 'PUMA', converse: 'Converse', vans: 'Vans', salomon: 'Salomon' };
const remplir = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] == null ? '' : String(v[k])));
const propre = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
export const LIEN_EBAY = /^https:\/\/(www\.)?ebay\.(fr|de|it|es|co\.uk|com)\/itm\/\d{6,19}$/;

// Les FAITS d'une paire qu'une réponse peut dire : { taille, us, uk, table, etat, defauts, reelle, semelle, lien }
// (chaque champ absent = pas su). `fiche` : celle de src/ebay/titreSources.js `ficheTitre` ; `infos` : src/infosPaire.js.
export function faitsReponse(fiche, infos, lien, langue = 'fr') {
  const L = PH[langue] ? langue : 'fr';
  const virgule = L !== 'en';
  const f = fiche || {};
  const out = {};
  const p = f.pointure && f.pointure.sys ? f.pointure : lirePointure(f.taille, 'EU');
  if (p) {
    const c = convertirPointure({ marque: f.marque, genre: f.genre, taille: p });
    out.taille = `${p.sys} ${texteValeur(p.val, virgule)}`;
    if (c.etat === 'ok') {
      out.taille = `EU ${texteValeur(c.valeurs.EU, virgule)}`;
      out.us = texteValeur(c.valeurs.US, virgule); out.uk = texteValeur(c.valeurs.UK, virgule);
      const [m, g] = c.table.split('-');
      out.table = `${MARQUE_TABLE[m] || m} ${(GENRE[L] || GENRE.fr)[g] || g}`;
    }
  }
  const e = motEtat(f.etat, L); if (e) out.etat = e;
  const i = infos && typeof infos === 'object' && !infos.cachee ? infos : {};
  if (propre(i.defauts)) out.defauts = propre(i.defauts);
  if (propre(i.taille)) out.reelle = propre(i.taille);
  if (Number.isFinite(Number(i.semelle)) && Number(i.semelle) >= 10 && Number(i.semelle) <= 40) out.semelle = virgule ? String(i.semelle).replace('.', ',') : String(i.semelle);
  if (LIEN_EBAY.test(String(lien || ''))) out.lien = String(lien);
  return out;
}

// Les modèles : [{ id, texte (rempli) | '', manque: [champ] }]. `texte` vide ⇒ grisé, `manque` dit quoi.
export function modelesPaire(faits, langue = 'fr') {
  const L = PH[langue] ? langue : 'fr';
  const P = PH[L], F = faits || {};
  const phTaille = () => [remplir(P.taille, { t: F.taille }), F.us && F.uk && F.table ? remplir(P.conv, { us: F.us, uk: F.uk, table: F.table }) : ''].filter(Boolean).join(' ');
  const morceaux = {
    taille: F.taille ? [phTaille(), F.reelle ? remplir(P.reelle, { r: F.reelle }) : ''] : null,
    etat: F.etat ? [remplir(P.etat, { e: F.etat }), F.defauts ? remplir(P.defauts, { d: F.defauts }) : ''] : null,
    mesures: F.semelle ? [remplir(P.semelle, { cm: F.semelle })] : null,
    photos: F.lien ? [remplir(P.photos, { lien: F.lien })] : null,
  };
  const habiller = (corps) => [P.bonjour, ...corps.filter(Boolean), P.fin].join('\n');
  const out = ['taille', 'etat', 'mesures', 'photos'].map((id) => ({ id, texte: morceaux[id] ? habiller(morceaux[id]) : '', manque: morceaux[id] ? [] : [id === 'mesures' ? 'semelle' : id === 'photos' ? 'lien' : id] }));
  const tout = ['taille', 'etat', 'mesures', 'photos'].filter((k) => morceaux[k]);
  out.push({ id: 'tout', texte: tout.length >= 2 ? habiller([P.merci, ...tout.flatMap((k) => morceaux[k])]) : '', manque: tout.length >= 2 ? [] : ['deux'] });
  return out;
}
