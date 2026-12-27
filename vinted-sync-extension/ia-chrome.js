// ia-chrome.js (27 déc., `favorislot30`) — INSTALLER L'IA DE GOOGLE CHROME. Julien : « soit avec l'IA de Google, si on est sur Google Chrome ».
// Chrome ne télécharge son modèle qu'après un VRAI geste dans une page (jamais depuis le fond ni un document caché) : ce bouton, dans une page de
// l'extension. L'avancée est celle que Chrome donne (`downloadprogress`), partagée avec le panneau (`vrmIaChromeInstal`). Rien n'est lu, rien ne part.
(() => {
  'use strict';
  const U = globalThis.VRM_UI, T = (k, v) => (U ? U.T(k, v) : k), $ = (id) => document.getElementById(id), CLE = 'vrmIaChromeInstal';
  try { document.documentElement.lang = U ? U.langue() : 'fr'; } catch (_) {}
  const L = { expectedInputs: [{ type: 'text', languages: ['fr'] }], expectedOutputs: [{ type: 'text', languages: ['fr'] }] };   // la langue des messages aux favoris (background.js `fiaMoteurChrome`)
  const api = globalThis.LanguageModel && typeof globalThis.LanguageModel.create === 'function' ? globalThis.LanguageModel : null;
  let options = L, vol = false;
  $('titre').textContent = T('ic18_t'); $('texte').textContent = T('ic18_s'); $('installer').textContent = T('ic18_installer'); $('fermer').textContent = T('ic18_fermer'); $('barre').setAttribute('aria-label', T('ic18_t'));
  const ranger = (x) => { try { const r = x ? chrome.storage.local.set({ [CLE]: Object.assign({ at: Date.now() }, x) }) : chrome.storage.local.remove(CLE); if (r && r.catch) r.catch(() => {}); } catch (_) {} };
  function dire(etat, p) {
    document.body.setAttribute('data-ia-chrome', etat);
    const pc = typeof p === 'number' ? Math.floor(Math.max(0, Math.min(1, p)) * 100) : null;
    $('etat').textContent = etat === 'cours' && pc != null ? T('ic18_cours_p', { p: pc }) : T('ic18_e_' + etat);
    $('aide').textContent = T('ic18_a_' + etat); $('aide').hidden = !$('aide').textContent;
    $('barre').hidden = pc == null; if (pc != null) { $('barre').setAttribute('aria-valuenow', pc); $('barre').firstElementChild.style.transform = 'scaleX(' + pc / 100 + ')'; }
    $('installer').hidden = !(etat === 'installer' || etat === 'rate' || (etat === 'cours' && !vol));
  }
  async function lire() {
    if (!api) return dire('absente');
    let a = 'unavailable'; try { a = String(await api.availability(options)); if (a === 'unavailable') { const b = String(await api.availability()); if (b !== 'unavailable') { options = {}; a = b; } } } catch (_) {}
    if (vol) return;
    dire(a === 'available' ? 'prete' : a === 'downloadable' ? 'installer' : a === 'downloading' ? 'cours' : 'absente');
  }
  $('installer').addEventListener('click', () => {
    if (vol || !api) return; vol = true;
    // DANS le geste : la création (qui lance le téléchargement) part avant toute attente.
    let s; try { s = api.create(Object.assign({ monitor: (m) => { m.addEventListener('downloadprogress', (e) => { const p = Math.max(0, Math.min(1, Number(e.loaded) || 0)); dire('cours', p); ranger({ p }); }); } }, options)); } catch (e) { s = Promise.reject(e); }
    dire('cours', 0); ranger({ p: 0 });
    const bat = setInterval(() => { try { const n = Number($('barre').getAttribute('aria-valuenow')); if (vol) ranger({ p: n / 100 }); } catch (_) {} }, 8000);
    Promise.resolve(s).then((x) => { try { if (x && x.destroy) x.destroy(); } catch (_) {} vol = false; clearInterval(bat); ranger(null); dire('prete'); $('fermer').focus(); }, () => { vol = false; clearInterval(bat); ranger(null); dire('rate'); });
  });
  $('fermer').addEventListener('click', () => { try { window.close(); } catch (_) {} });
  lire();
})();
