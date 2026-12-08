// VRM Kops · fenetre.js — la fenêtre (8 déc., le « copieur »). Un compteur, « Tout copier », « Vider », et les YEUX :
// la page Kops est-elle ouverte, combien de réponses vues, combien d'achats reconnus, la dernière adresse vue. Rien
// n'est lancé d'ici : aucun onglet ouvert, aucune lecture déclenchée.
'use strict';
const TEXTES = {
  fr: { copies: 'éléments copiés', copie1: 'élément copié', phrase: 'Ouvre tes pages Kops, puis Tout copier.', copier: 'Tout copier', vider: 'Vider', ouverte: 'Page Kops ouverte', vues: 'Réponses vues', achats: 'Achats reconnus', url: 'Dernière adresse vue', oui: 'oui', non: 'non', dernier: 'Dernière copie : {d}', rien: 'Rien de copié pour l’instant', fait: 'Fichier enregistré et copié.', faitSansPP: 'Fichier enregistré.', vide: 'Copie vidée.', confirmer: 'Vider la copie ?', echec: 'Pas réussi : réessaie.' },
  en: { copies: 'items copied', copie1: 'item copied', phrase: 'Open your Kops pages, then Copy all.', copier: 'Copy all', vider: 'Clear', ouverte: 'Kops page open', vues: 'Responses seen', achats: 'Purchases recognised', url: 'Last address seen', oui: 'yes', non: 'no', dernier: 'Last copy: {d}', rien: 'Nothing copied yet', fait: 'File saved and copied.', faitSansPP: 'File saved.', vide: 'Copy cleared.', confirmer: 'Clear the copy?', echec: 'Didn’t work: try again.' },
  es: { copies: 'elementos copiados', copie1: 'elemento copiado', phrase: 'Abre tus páginas de Kops y luego Copiar todo.', copier: 'Copiar todo', vider: 'Vaciar', ouverte: 'Página de Kops abierta', vues: 'Respuestas vistas', achats: 'Compras reconocidas', url: 'Última dirección vista', oui: 'sí', non: 'no', dernier: 'Última copia: {d}', rien: 'Nada copiado todavía', fait: 'Archivo guardado y copiado.', faitSansPP: 'Archivo guardado.', vide: 'Copia vaciada.', confirmer: '¿Vaciar la copia?', echec: 'No funcionó: inténtalo de nuevo.' },
  it: { copies: 'elementi copiati', copie1: 'elemento copiato', phrase: 'Apri le tue pagine Kops, poi Copia tutto.', copier: 'Copia tutto', vider: 'Svuota', ouverte: 'Pagina Kops aperta', vues: 'Risposte viste', achats: 'Acquisti riconosciuti', url: 'Ultimo indirizzo visto', oui: 'sì', non: 'no', dernier: 'Ultima copia: {d}', rien: 'Ancora niente copiato', fait: 'File salvato e copiato.', faitSansPP: 'File salvato.', vide: 'Copia svuotata.', confirmer: 'Svuotare la copia?', echec: 'Non è riuscito: riprova.' },
  de: { copies: 'Elemente kopiert', copie1: 'Element kopiert', phrase: 'Öffne deine Kops-Seiten, dann Alles kopieren.', copier: 'Alles kopieren', vider: 'Leeren', ouverte: 'Kops-Seite offen', vues: 'Gesehene Antworten', achats: 'Erkannte Käufe', url: 'Zuletzt gesehene Adresse', oui: 'ja', non: 'nein', dernier: 'Letzte Kopie: {d}', rien: 'Noch nichts kopiert', fait: 'Datei gespeichert und kopiert.', faitSansPP: 'Datei gespeichert.', vide: 'Kopie geleert.', confirmer: 'Kopie leeren?', echec: 'Hat nicht geklappt: noch einmal.' },
};
const LANGUE = (() => { const l = String((navigator.language || 'fr')).slice(0, 2).toLowerCase(); return TEXTES[l] ? l : 'fr'; })();
const T = (k, v) => String(TEXTES[LANGUE][k] || TEXTES.fr[k] || k).replace(/\{(\w+)\}/g, (_, x) => (v && v[x] != null ? v[x] : ''));
const MOTIFS = ['https://kops.gg/*', 'https://*.kops.gg/*'];
const $ = (s) => document.querySelector(s);
const nf = (n) => Number(n || 0).toLocaleString(LANGUE);
const dateCourte = (iso) => { const d = new Date(iso); return Number.isFinite(d.getTime()) ? d.toLocaleString(LANGUE, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''; };

document.documentElement.lang = LANGUE;
for (const e of document.querySelectorAll('[data-t]')) e.textContent = T(e.getAttribute('data-t'));

let dernierN = -1;
async function rafraichir() {
  let etat = {};
  try { etat = (await chrome.storage.local.get('k_etat')).k_etat || {}; } catch (_) {}
  const n = Number(etat.n) || 0;
  $('[data-k-n]').textContent = nf(n);
  $('[data-k-n]').setAttribute('data-k-n', String(n));
  $('[data-t="copies"]').textContent = n === 1 ? T('copie1') : T('copies');
  $('[data-k-dernier]').textContent = etat.dernierA ? T('dernier', { d: dateCourte(etat.dernierA) }) : T('rien');
  $('[data-k-dernier]').setAttribute('data-k-dernier', etat.dernierA || '');
  $('[data-k-vues]').textContent = nf(etat.vues); $('[data-k-vues]').setAttribute('data-k-vues', String(Number(etat.vues) || 0));
  const nA = Array.isArray(etat.achats) ? etat.achats.length : 0;
  $('[data-k-achats]').textContent = nf(nA); $('[data-k-achats]').setAttribute('data-k-achats', String(nA));
  $('[data-k-url]').textContent = etat.derniereUrl || '—'; $('[data-k-url]').setAttribute('data-k-url', etat.derniereUrl || '');
  let ouverte = null;
  try { ouverte = (await chrome.tabs.query({ url: MOTIFS })).length > 0; } catch (_) { ouverte = null; }
  const o = $('[data-k-ouverte]');
  o.textContent = ouverte == null ? '—' : ouverte ? T('oui') : T('non');
  o.setAttribute('data-k-ouverte', ouverte == null ? '' : ouverte ? 'oui' : 'non');
  o.className = ouverte ? 'ok' : '';
  $('[data-k-copier]').disabled = n === 0;
  $('[data-k-vider]').disabled = n === 0 && !(Number(etat.vues) > 0);
  dernierN = n;
}

const dire = (t) => { $('[data-k-note]').textContent = t; };
const aujourdhui = () => { const d = new Date(); const z = (x) => String(x).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };

$('[data-k-copier]').addEventListener('click', async () => {
  const b = $('[data-k-copier]'); b.disabled = true; dire('');
  try {
    const c = await chrome.runtime.sendMessage({ kopsFenetre: 'copie' });
    if (!c || c.format !== 'vrm-kops-copie') throw new Error('copie');
    const texte = JSON.stringify(c, null, 1);
    const url = URL.createObjectURL(new Blob([texte], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = `VRM-Kops-copie-${aujourdhui()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    let pp = false;
    try { await navigator.clipboard.writeText(texte); pp = true; } catch (_) {}
    document.body.setAttribute('data-k-copie', pp ? 'fichier+presse-papiers' : 'fichier');
    dire(pp ? T('fait') : T('faitSansPP'));
  } catch (_) { dire(T('echec')); }
  b.disabled = dernierN === 0;
});
$('[data-k-vider]').addEventListener('click', async () => {
  if (!confirm(T('confirmer'))) return;
  try { const r = await chrome.runtime.sendMessage({ kopsFenetre: 'vider' }); dire(r && r.ok ? T('vide') : T('echec')); } catch (_) { dire(T('echec')); }
  rafraichir();
});
try { chrome.storage.onChanged.addListener(() => { rafraichir(); }); } catch (_) {}
rafraichir();
setInterval(rafraichir, 1000);
