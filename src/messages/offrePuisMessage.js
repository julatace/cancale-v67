// ── src/messages/offrePuisMessage.js — « ENVOYER AVEC L'OFFRE » : L'OFFRE D'ABORD, LE MESSAGE ENSUITE (28 déc., v18) ────────────
// Avant : l'offre et le message qui la promet étaient déposés ensemble. « Déposé » n'est pas « parti » : l'extension pouvait
// refuser l'offre (garde du prix, article vendu) et le message la promettait quand même ; l'écran disait « en file » pour toujours.
// Désormais : l'offre est déposée et SUIVIE jusqu'à son issue RÉELLE (src/agir/suivi.js) ; le message n'est déposé qu'à « fait ».
//   depot · offre (en file, suivie) · message (l'offre est partie, le message se dépose) · ok · refus (offre refusée, périmée ou
//   pas sûre : le message ne part PAS) · sansMessage (offre partie, message pas déposé : « Réessayer ») · attente (offre encore en
//   file après 30 min : le message n'est pas parti).
// (29 déc., revue messages n° 22 et 27) · aVerifier : l'issue de l'offre n'est PAS SÛRE (« incertain ») — elle est peut-être chez
//   l'acheteur : AUCUNE nouvelle course tant qu'il n'a pas dit « J'ai vérifié sur Vinted » (`verifieOffre`) ; « périmée » et
//   « annulée » gardent leur cause (`raison`), dite par l'écran. Une course « ok » bloque une nouvelle offre pendant 10 min
//   (`BLOQUE_OK_MS`) : revenir sur la conversation avant que le fil relu montre le message ne renvoie jamais la même offre.
// Le suivi vit HORS de l'écran (une table par conversation) : quitter la conversation ne perd pas le message ; revenir relit l'état.
// Module PUR : `envoyer` et `suivre` sont donnés par l'appelant (src/agir/porte.js). Audit : scripts/audit-v18-ventes-messages.cjs.
const FINIS = ['fait', 'refuse', 'incertain', 'perimee', 'annulee'];
export const ATTENTE_OFFRE_MS = 31 * 60000;
export const BLOQUE_OK_MS = 10 * 60000;
const courses = new Map();   // conv → { etat, raison, relancer, abonnes }
const noter = (c, etat, raison = '') => { c.etat = etat; c.raison = raison; c.at = Date.now(); for (const f of [...c.abonnes]) { try { f(etat, raison); } catch (_) {} } };
export const etatOffrePuisMessage = (cle) => { const c = courses.get(String(cle)); return c ? { etat: c.etat, raison: c.raison, at: c.at } : null; };
export function suivreOffrePuisMessage(cle, f) {
  const c = courses.get(String(cle)); if (!c) return () => {};
  c.abonnes.add(f); return () => c.abonnes.delete(f);
}
// L'issue de l'offre qui n'est pas « fait » : pas sûre ⇒ à vérifier (bloquée) ; périmée, annulée ⇒ leur cause ; sinon refus.
function finOffre(c, v) {
  const r = typeof v.raison === 'string' ? v.raison.trim() : '';
  if (v.etat === 'incertain') noter(c, 'aVerifier', r);
  else noter(c, 'refus', r || (v.etat === 'perimee' || v.etat === 'annulee' ? v.etat : ''));
}
// « J'ai vérifié sur Vinted » : la course « à vérifier » est close ; une nouvelle offre redevient possible (son toucher).
export function verifieOffre(cle) { const c = courses.get(String(cle)); if (c && c.etat === 'aVerifier') noter(c, 'refus', 'verifie'); }
async function deposerMessage(c) {
  noter(c, 'message');
  let r = null; try { r = await c.envoyer(c.message); } catch (_) { r = null; }
  // « déjà en file » : CE message y est ⇒ il part.
  noter(c, r && (r.ok || r.raison === 'deja') ? 'ok' : 'sansMessage', r && r.raison ? r.raison : '');
}
export async function lancerOffrePuisMessage(cle, { offre, message, envoyer, suivre, minuteur = setTimeout, annuler = clearTimeout }) {
  const k = String(cle); const avant = courses.get(k);
  if (avant && ['depot', 'offre', 'message', 'aVerifier'].includes(avant.etat)) return avant.etat;   // jamais deux courses sur une conversation
  if (avant && avant.etat === 'ok' && Date.now() - (Number(avant.at) || 0) < BLOQUE_OK_MS) return avant.etat;   // (29 déc.) la même offre, jamais deux fois
  const c = { etat: 'depot', raison: '', abonnes: avant ? avant.abonnes : new Set(), envoyer, message };
  courses.set(k, c); noter(c, 'depot');
  let r1 = null; try { r1 = await envoyer(offre); } catch (_) { r1 = null; }
  const id = r1 && (r1.ok || r1.raison === 'deja') ? r1.id : '';
  if (!id) { noter(c, 'refus', (r1 && r1.raison) || 'base'); return c.etat; }
  noter(c, 'offre');
  Object.assign(c, { id, suivre, minuteur, annuler });   // (29 déc.) gardés : « Revérifier » relit CETTE commande, jamais une 2de offre
  let fini = false, stop = null, garde = null;
  const finir = () => { fini = true; if (garde) annuler(garde); if (typeof stop === 'function') stop(); };
  garde = minuteur(() => { if (fini) return; finir(); noter(c, 'attente'); }, ATTENTE_OFFRE_MS);
  stop = suivre(id, (v) => {
    if (fini || !v || !FINIS.includes(v.etat)) return;   // pas relu, en file, en cours : on attend
    finir();
    if (v.etat === 'fait') deposerMessage(c); else finOffre(c, v);
  });
  if (fini && typeof stop === 'function') stop();
  return c.etat;
}
// « Réessayer » après une offre partie sans son message : le message SEUL (jamais une seconde offre).
export function reessayerMessage(cle) { const c = courses.get(String(cle)); if (c && c.etat === 'sansMessage') return deposerMessage(c); return Promise.resolve(); }
// (29 déc., revue messages) « Revérifier » après 31 min d'attente : la MÊME commande d'offre relue (jamais une seconde offre) ; partie ⇒ le
// message ; refusée ⇒ dit ; toujours en file ⇒ « attente » à nouveau après le même délai.
export function reprendreOffre(cle) {
  const c = courses.get(String(cle));
  if (!c || c.etat !== 'attente' || !c.id || typeof c.suivre !== 'function') return Promise.resolve();
  noter(c, 'offre');
  let fini = false, stop = null, garde = null;
  const finir = () => { fini = true; if (garde) (c.annuler || clearTimeout)(garde); if (typeof stop === 'function') stop(); };
  garde = (c.minuteur || setTimeout)(() => { if (fini) return; finir(); noter(c, 'attente'); }, ATTENTE_OFFRE_MS);
  stop = c.suivre(c.id, (v) => {
    if (fini || !v || !FINIS.includes(v.etat)) return;
    finir();
    if (v.etat === 'fait') deposerMessage(c); else finOffre(c, v);
  });
  if (fini && typeof stop === 'function') stop();
  return Promise.resolve();
}
