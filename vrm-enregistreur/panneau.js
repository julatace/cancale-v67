// VRM Enregistreur — le panneau. Démarrer / Arrêter posent `vrmRecActif` ; le rapport est un TEXTE à copier (rien ne part ailleurs).
'use strict';
const $ = (id) => document.getElementById(id);
function ligne(e) {
  const t = `${String(e.n).padStart(3, ' ')}  +${e.t}s  `;
  switch (e.type) {
    case 'requête': return `${t}REQUÊTE ${e.via} ${e.m} ${e.chemin}\n        en-têtes : ${(e.entetes || []).join(', ') || '—'}${e.corps ? `\n        corps : ${e.corps}` : ''}\n        réponse : ${e.statut} ${e.reponse || ''}`;
    case 'clic': return `${t}CLIC ${e.role}${e.libelle ? ` « ${e.libelle} »` : ''} ${e.selecteur}${e.lien ? ` → ${e.lien}` : ''}  (page ${e.page})`;
    case 'saisie': return `${t}SAISIE ${e.champ}${e.libelle ? ` « ${e.libelle} »` : ''} : ${e.longueur} caractères  (page ${e.page})`;
    case 'navigation': return `${t}NAVIGATION → ${e.page}${e.retour ? ' (retour)' : ''}${e.remplace ? ' (remplacée)' : ''}`;
    case 'page': return `${t}PAGE ${e.page}${e.chargee ? ' (chargée)' : ''}`;
    case 'jeton': return `${t}JETON — où il est lisible :\n        ` + (e.sources || []).join('\n        ');
    default: return `${t}${e.type}`;
  }
}
async function rapport() {
  const { vrmRecJournal, vrmRecDebut, vrmRecFin } = await chrome.storage.local.get(['vrmRecJournal', 'vrmRecDebut', 'vrmRecFin']);
  const j = Array.isArray(vrmRecJournal) ? vrmRecJournal : [];
  const tete = `VRM Enregistreur ${chrome.runtime.getManifest().version} · ${j.length} événements · ${vrmRecDebut || '?'} → ${vrmRecFin || 'en cours'}`;
  return [tete, ...j.map(ligne)].join('\n');
}
async function rafraichir() {
  const { vrmRecActif, vrmRecJournal } = await chrome.storage.local.get(['vrmRecActif', 'vrmRecJournal']);
  const n = Array.isArray(vrmRecJournal) ? vrmRecJournal.length : 0;
  $('etat').textContent = vrmRecActif ? '● Enregistrement en cours' : 'Arrêté';
  $('etat').dataset.actif = vrmRecActif ? '1' : '0';
  $('compte').textContent = `${n} événement${n > 1 ? 's' : ''}`;
  $('demarrer').disabled = !!vrmRecActif; $('arreter').disabled = !vrmRecActif;
  $('apercu').textContent = await rapport();
}
$('demarrer').addEventListener('click', async () => { await chrome.storage.local.set({ vrmRecJournal: [], vrmRecDebut: new Date().toLocaleString('fr-FR'), vrmRecFin: null, vrmRecActif: true }); rafraichir(); });
$('arreter').addEventListener('click', async () => { await chrome.storage.local.set({ vrmRecActif: false, vrmRecFin: new Date().toLocaleString('fr-FR') }); rafraichir(); });
$('effacer').addEventListener('click', async () => { await chrome.storage.local.set({ vrmRecJournal: [], vrmRecActif: false, vrmRecDebut: null, vrmRecFin: null }); rafraichir(); });
$('copier').addEventListener('click', async () => { const r = await rapport(); try { await navigator.clipboard.writeText(r); $('compte').textContent += ' · rapport copié'; } catch (_) { $('compte').textContent += ' · copie impossible : sélectionne le texte'; } });
chrome.storage.onChanged.addListener(() => rafraichir());
rafraichir();
