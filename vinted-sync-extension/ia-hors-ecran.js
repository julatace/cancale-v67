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
    if (msg.quoi === 'vrac-etat') { let etat = 'absente'; try { if (api) etat = String(await api.availability({ expectedInputs: [{ type: 'text' }, { type: 'image' }] })); } catch (_) {} return { etat, image: etat === 'available' }; }
    if (msg.quoi === 'vrac-remplir' && msg.moteur === 'en-ligne') return vracRemplir(msg, null);
    if (!api) return msg.quoi === 'etat' ? { etat: 'unavailable' } : { ok: false };
    let options = msg.options && typeof msg.options === 'object' ? msg.options : {};
    if (msg.quoi === 'etat') {
      try { let a = await api.availability(options); if (a === 'unavailable') a = await api.availability(); return { etat: String(a) }; } catch (_) { return { etat: 'unavailable' }; }
    }
    if (msg.quoi === 'demande') {
      // (27 déc.) Langue inconnue de ce Chrome, mais son IA prête : sans la contrainte de langue, comme « etat » ci-dessus (l'appelant vérifie le texte).
      try { let a = await api.availability(options); if (a === 'unavailable') { a = await api.availability(); options = {}; } if (a !== 'available') return { ok: false }; } catch (_) { return { ok: false }; }
      let s = null;
      try {
        s = await api.create(Object.assign({ initialPrompts: [{ role: 'system', content: String(msg.systeme || '').slice(0, 4000) }] }, options));
        const sortie = await s.prompt(String(msg.texte || '').slice(0, 12000), msg.schema ? { responseConstraint: msg.schema } : {});
        return { ok: true, sortie: String(sortie || '').slice(0, 4000) };
      } catch (_) { return { ok: false }; }
      finally { try { if (s) s.destroy(); } catch (_) {} }
    }
    // (26 déc.) « Photos en vrac » : l'entrée image est-elle PRÊTE ; puis UN article rempli par les règles de l'app (vrm-vrac-ia.js).
    if (msg.quoi === 'vrac-remplir' && msg.moteur === 'chrome') {
      try { if ((await api.availability({ expectedInputs: [{ type: 'text' }, { type: 'image' }] })) !== 'available') return { ok: false, code: 'image' }; } catch (_) { return { ok: false, code: 'image' }; }
      return vracRemplir(msg, api);
    }
    return { ok: false };
  })().then(repondre, () => repondre({ ok: false }));
  return true;
});
// Un article de la série : les photos (data: JPEG), les listes de Vinted captées ; le fond rend le schéma d'une catégorie et porte la
// demande à l'IA en ligne (SA session). Rien n'est gardé ici.
async function vracRemplir(msg, api) {
  const R = globalThis.VRM_VRAC_IA; if (!R) return { ok: false };
  const demander = (m) => new Promise((ok) => { try { chrome.runtime.sendMessage(Object.assign({ from: 'vrm-ia-hors-ecran' }, m), (r) => { void chrome.runtime.lastError; ok(r || null); }); } catch (_) { ok(null); } });
  const images = []; for (const u of Array.isArray(msg.images) ? msg.images.slice(0, 4) : []) { try { const b = atob(String(u).split(',')[1]), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); images.push(new Blob([o], { type: 'image/jpeg' })); } catch (_) {} }
  let dernier = null;
  const enLigne = async (_u, o) => { let c = null; try { c = JSON.parse(o.body); } catch (_) {} if (c && msg.refaire === true) c.nouvelle = true;   /* « Refaire » : jamais la réponse déjà rendue */ dernier = await demander({ action: 'vracEnLigne', corps: c }); return { ok: !!(dernier && dernier.ok === true), status: dernier ? 200 : 0, json: async () => dernier }; };
  const r = await R.remplirVrac({ moteur: msg.moteur, images, brouillon: String(msg.brouillon || ''), catalogue: msg.catalogue || null, marques: msg.marques || null, couleurs: msg.couleurs || null, champsDe: (cat) => demander({ action: 'vracChampsIa', cat: String(cat) }), enLigne, api, etatIA: msg.etatIA || null });
  const d = dernier && typeof dernier === 'object' ? dernier : {}, raison = String(d.raison || '');
  return Object.assign({}, r, r && !r.ok && raison === 'quota' ? { code: 'epuise' } : {}, r && !r.ok && /hors-offre|non-abonne/.test(raison) ? { code: 'hors-offre' } : {}, { utilise: Number.isInteger(d.utilise) ? d.utilise : null, total: Number.isInteger(d.total) ? d.total : null });
}
