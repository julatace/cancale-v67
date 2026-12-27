// (27 déc.) CE QUE L'IA DE CHROME A ÉCRIT DANS L'APP ⇒ le journal « Ce que l'IA a fait » (api/ai.js?mode=en-ligne, action `journal`,
// api/_lib/ia-journal.js). Les questions d'une même annonce sont regroupées 4 s (une requête, pas dix). Jamais attendu, jamais
// bloquant ; sans indication de l'appelant, la sorte est « autre » (une aide de l'IA), jamais devinée.
import { deposerJournalIa } from '../iaEnLigne.js';
// (27 déc., audit) Ce que l'IA de l'appareil a LU ne part jamais au serveur : seulement le titre de l'article, ce qu'elle a écrit, la suite.
const titreDonne = (t) => { const m = /(?:^|\n)\s*(?:titre(?: actuel)?|article)\s*:\s*([^\n]{2,120})/i.exec(String(t || '')); return m ? m[1].trim() : ''; };
export function temoinJournal(entetes, { fetcher = null, attente = 4000 } = {}) {
  const lots = new Map();
  const partir = async (k) => {
    const l = lots.get(k); lots.delete(k); if (!l) return;
    const o = {}; let texte = '';
    for (const x of l.sorties) { try { const j = JSON.parse(x.slice(x.indexOf('{'), x.lastIndexOf('}') + 1)); for (const [c, v] of Object.entries(j)) { if (o[c] === undefined) o[c] = v; else if (typeof v === 'string' && typeof o[c] === 'string' && !o[c].split(', ').includes(v)) o[c] += ', ' + v; } } catch (_) { texte = texte || x; } }
    try {
      await deposerJournalIa({ sorte: l.sorte, article: l.article, titre: titreDonne(l.donnees), images: l.images, sortie: (Object.keys(o).length ? JSON.stringify(o) : texte).slice(0, 8000) }, { fetcher: fetcher || undefined, entetes });
    } catch (_) { /* le journal manque une ligne, rien d'autre */ }
  };
  return ({ donnees = '', images = 0, sortie = '', sorte = '', article = '' }) => {
    const s = sorte || 'autre', k = (s === 'categorie' ? 'annonce' : s) + '|' + (article || '');
    const l = lots.get(k);
    if (l) { l.sorties.push(sortie); l.images = Math.max(l.images, images); if (s !== l.sorte) l.sorte = 'annonce'; return; }
    lots.set(k, { sorte: s, article: article || '', donnees, images, sorties: [sortie] }); setTimeout(() => partir(k), attente);
  };
}
