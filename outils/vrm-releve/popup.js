// VRM Relevé — la fenêtre : compteur par site, « Tout effacer », « Exporter le relevé » (un fichier JSON daté, fait ICI à
// partir de `chrome.storage.local` : rien ne part sur le réseau).
const NOMS = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective' };
const $ = (id) => document.getElementById(id);
const pl = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
async function lire() { try { return (await chrome.storage.local.get('vrmReleve')).vrmReleve || {}; } catch (_) { return null; } }
async function rendre() {
  const R = await lire();
  const ul = $('sites'); ul.textContent = '';
  let total = 0;
  for (const s of Object.keys(NOMS)) {
    const S = (R && R[s]) || { chemins: {}, pages: {}, refusees: 0 };
    const nc = Object.keys(S.chemins || {}).length, np = Object.keys(S.pages || {}).length;
    total += nc + np;
    const li = document.createElement('li'); li.setAttribute('data-site', s); li.setAttribute('data-chemins', String(nc)); li.setAttribute('data-pages', String(np));
    const b = document.createElement('b'); b.textContent = NOMS[s];
    const sp = document.createElement('span'); sp.textContent = R ? `${pl(nc, 'réponse')} · ${pl(np, 'page')}${S.refusees ? ` · ${S.refusees} hors bornes` : ''}` : '—';
    li.append(b, sp); ul.append(li);
  }
  $('exporter').disabled = !total; $('effacer').disabled = !total;
}
function horodatage() { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`; }
$('exporter').addEventListener('click', async () => {
  const R = await lire();
  if (!R) { $('etat').textContent = 'Le relevé n’a pas pu être lu. Réessaie.'; return; }
  const fichier = { outil: 'VRM Relevé — test', version: chrome.runtime.getManifest().version, exporteLe: new Date().toISOString(), regle: 'formes seulement : chemins, noms des paramètres, clés, types, longueurs — aucune valeur', sites: R };
  const url = URL.createObjectURL(new Blob([JSON.stringify(fichier, null, 1)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = `vrm-releve-${horodatage()}.json`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  $('etat').textContent = 'Relevé exporté.';
});
$('effacer').addEventListener('click', async () => {
  try { await chrome.storage.local.remove('vrmReleve'); $('etat').textContent = 'Tout est effacé.'; } catch (_) { $('etat').textContent = 'Pas effacé. Réessaie.'; }
  rendre();
});
rendre();
