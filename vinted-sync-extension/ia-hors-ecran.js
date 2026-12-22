// (22 déc., revue — `reponsesia`) LE DOCUMENT HORS ÉCRAN de l'IA de Chrome : le service worker n'expose pas toujours
// l'API Prompt (`LanguageModel`) ; une page de l'extension, si. Il ne fait QUE deux choses, à la demande du fond :
// dire l'état du modèle (`availability`, jamais un téléchargement : il faut SON geste dans VRM) et poser UNE question
// (sortie contrainte par le schéma), puis détruire la session. Aucun stockage, aucun réseau, aucune autre page.
'use strict';
chrome.runtime.onMessage.addListener((msg, sender, repondre) => {
  if (!msg || msg.cible !== 'vrm-ia-hors-ecran' || !sender || sender.id !== chrome.runtime.id) return false;
  const LM = globalThis.LanguageModel;   // (train ext 14) lu sur globalThis, comme le fond (audit-portee-modules)
  const api = LM && typeof LM.create === 'function' ? LM : null;
  (async () => {
    if (!api) return msg.quoi === 'etat' ? { etat: 'unavailable' } : { ok: false };
    const options = msg.options && typeof msg.options === 'object' ? msg.options : {};
    if (msg.quoi === 'etat') {
      try { let a = await api.availability(options); if (a === 'unavailable') a = await api.availability(); return { etat: String(a) }; } catch (_) { return { etat: 'unavailable' }; }
    }
    if (msg.quoi === 'demande') {
      try { if ((await api.availability(options)) !== 'available') return { ok: false }; } catch (_) { return { ok: false }; }
      let s = null;
      try {
        s = await api.create(Object.assign({ initialPrompts: [{ role: 'system', content: String(msg.systeme || '').slice(0, 4000) }] }, options));
        const sortie = await s.prompt(String(msg.texte || '').slice(0, 12000), msg.schema ? { responseConstraint: msg.schema } : {});
        return { ok: true, sortie: String(sortie || '').slice(0, 4000) };
      } catch (_) { return { ok: false }; }
      finally { try { if (s) s.destroy(); } catch (_) {} }
    }
    return { ok: false };
  })().then(repondre, () => repondre({ ok: false }));
  return true;
});
