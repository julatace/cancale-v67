// VRM Relevé — la fenêtre : compteur par site, « Tout effacer », « Télécharger le relevé » (un fichier JSON daté par
// site, fait ICI à partir de la base locale de l'extension : rien ne part sur le réseau).
/* global SITES_RELEVE, RELEVE_MAX_OCTETS, etatReleve, entreesDuSite, toutEffacer */
const NOMS = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective' };
const mo = (o) => (o / 1048576).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' Mo';
const $ = (id) => document.getElementById(id);
let etat = null;
async function rendre() {
  try { etat = await etatReleve(); } catch (_) { etat = null; }
  const ul = $('sites'); ul.textContent = '';
  for (const s of Object.keys(SITES_RELEVE)) {
    const p = (etat && etat.parSite && etat.parSite[s]) || { n: 0, octets: 0, pages: 0 };
    const ref = (etat && etat.refusees && etat.refusees[s]) || 0;
    const li = document.createElement('li'); li.setAttribute('data-site', s); li.setAttribute('data-n', String(p.n));
    const b = document.createElement('b'); b.textContent = NOMS[s];
    const sp = document.createElement('span');
    sp.textContent = etat ? `${p.n} relevé${p.n > 1 ? 's' : ''} · ${mo(p.octets)}${ref ? ` · ${ref} refusé${ref > 1 ? 's' : ''} (plein)` : ''}` : '—';
    li.append(b, sp); ul.append(li);
  }
  $('total').textContent = etat ? `${mo(etat.octets)} sur ${mo(RELEVE_MAX_OCTETS)}` : 'Relevé illisible';
  const vide = !etat || !etat.octets;
  $('telecharger').disabled = vide; $('effacer').disabled = vide;
}
function horodatage() { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`; }
$('telecharger').addEventListener('click', async () => {
  $('etat').textContent = 'Préparation…';
  let n = 0;
  try {
    const quand = horodatage();
    for (const s of Object.keys(SITES_RELEVE)) {
      const entrees = await entreesDuSite(s);
      if (!entrees.length) continue;
      const fichier = { outil: 'VRM Relevé', version: chrome.runtime.getManifest().version, site: s, telechargeLe: new Date().toISOString(),
        n: entrees.length, refusees: (etat && etat.refusees && etat.refusees[s]) || 0, entrees };
      const url = URL.createObjectURL(new Blob([JSON.stringify(fichier, null, 1)], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = `vrm-releve-${s}-${quand}.json`;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      n++;
    }
    $('etat').textContent = n ? `${n} fichier${n > 1 ? 's' : ''} téléchargé${n > 1 ? 's' : ''}.` : 'Rien à télécharger.';
  } catch (_) { $('etat').textContent = 'Le relevé n’a pas pu être lu. Réessaie.'; }
});
$('effacer').addEventListener('click', async () => {
  try { await toutEffacer(); $('etat').textContent = 'Tout est effacé.'; } catch (_) { $('etat').textContent = 'Pas effacé. Réessaie.'; }
  rendre();
});
rendre();
