// ── src/robotVoix.js — ce que le robot DIT à voix haute, parmi ce qui a changé (26 déc., extrait de src/robotChangements.js) ──
// Le reste se lit dans son journal, sans être dit. Module à part : la coque le lit au démarrage, sans emporter les phrases du journal.
const RC_VOIX = { ventes: ['nouv', 'finie', 'annulee'], achats: ['relais', 'annulee'], offres: ['nouv'], annonces: [], messages: [], aimes: ['nouv'] };
export const rcAVoix = (ph) => !!ph && (RC_VOIX[ph.s] || []).includes(ph.g);
