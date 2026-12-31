// « MON STYLE » — ÉCRIRE LE TITRE ET LA DESCRIPTION D'UN ARTICLE DANS SON STYLE (30 déc. 2026, lot creation-parfaite).
// D'abord l'IA DU NAVIGATEUR (src/iaNavigateur.js : aucune clé, aucun serveur, rien de payant — §2.9), avec SES exemples
// donnés en modèle ; sa réponse n'est prise que si elle n'invente RIEN (`reponseSure`). Sinon (pas d'IA, réponse douteuse) : la
// règle qui recopie la forme de ses exemples (`ecrireDansSonStyle`). `variante` : « Régénérer » (un autre de ses exemples en modèle).
import { analyserStyle, ecrireDansSonStyle, reponseSure, monStylePermis } from './regles.js';

const s = (v) => String(v == null ? '' : v).trim();
const FAITS = ['marque', 'modele', 'taille', 'couleur', 'etat', 'matiere', 'defauts'];
export const faitsDe = (v) => Object.fromEntries(FAITS.map((k) => [k, s(v && v[k])]).filter(([, x]) => x));

export async function ecrireCommeLui({ v, rangement, marques = [], variante = 0, ia = null, langue = 'fr' } = {}) {
  const ex = rangement && Array.isArray(rangement.exemples) ? rangement.exemples : [];
  if (!ex.length || !(rangement && rangement.valide)) return null;
  const faits = faitsDe(v);
  // « Régénérer » : un AUTRE de ses exemples sert de modèle (tous restent lus pour les phrases qui reviennent).
  const tourne = variante ? [...ex.slice(variante % ex.length), ...ex.slice(0, variante % ex.length)] : ex;
  const style = variante ? analyserStyle(tourne, { marques }) : rangement.style;
  const regle = ecrireDansSonStyle(faits, style);
  const porte = monStylePermis({ iaPermise: !!(ia && ia.permise) });
  if (porte.ia && ia && typeof ia.ouvrirSession === 'function' && variante % 2 === 0) {
    let session = null;
    try {
      session = await ia.ouvrirSession({ langue, systeme: 'Tu écris une annonce de vente d’occasion EXACTEMENT dans le style des exemples du vendeur (ordre, séparateurs, emoji, phrases, hashtags, longueur). '
        + 'Tu n’utilises QUE les faits donnés. Un fait absent n’est jamais écrit ni deviné. Réponds en JSON {"titre": "...", "description": "..."}.' });
      if (session) {
        const exemples = tourne.slice(0, 6).map((e, i) => `Exemple ${i + 1}\nTITRE: ${s(e.titre)}\nDESCRIPTION:\n${s(e.description)}`).join('\n\n');
        const r = await ia.demanderJSON(session, `${exemples}\n\nFAITS (seulement ceux-ci): ${JSON.stringify(faits)}\nÉcris le titre et la description.`,
          { type: 'object', properties: { titre: { type: 'string' }, description: { type: 'string' } }, required: ['titre', 'description'] });
        const sure = r && r.ok ? reponseSure(r.objet, faits, { marques }) : null;
        if (sure) return { ...sure, manque: regle ? regle.manque : [] };
      }
    } catch (_) { /* l'IA a buté : la règle */ } finally { try { if (session && ia.fermerSession) ia.fermerSession(session); } catch (_) {} }
  }
  return regle;
}
