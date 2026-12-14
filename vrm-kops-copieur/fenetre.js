// VRM Kops · fenetre.js — la fenêtre (8 déc., le « copieur » de découverte). Un compteur, « Tout copier », « Vider », et
// ce qui a été vu : la page Kops est-elle ouverte, pages, réponses, messages WebSocket, taille, dernière adresse, et
// combien d'éléments NOUVEAUX depuis la dernière copie. Rien n'est lancé d'ici : aucun onglet ouvert, aucune lecture.
'use strict';
const TEXTES = {
  fr: { copies: 'éléments copiés', copie1: 'élément copié', phrase: 'Ouvre tes pages Kops, puis Tout copier.', copier: 'Tout copier', vider: 'Vider', ouverte: 'Page Kops ouverte', pages: 'Pages vues', reponses: 'Réponses copiées', ws: 'Messages WebSocket', taille: 'Taille', url: 'Dernière adresse vue', oui: 'oui', non: 'non', dernier: 'Dernière capture : {d}', rien: 'Rien de copié pour l’instant', depuis: '{n} nouveaux depuis la dernière copie', depuis1: '1 nouveau depuis la dernière copie', depuis0: 'Rien de nouveau depuis la dernière copie', sur: '{t} sur {m}', fait: 'Fichier enregistré et copié.', faitSansPP: 'Fichier enregistré.', vide: 'Copie vidée.', confirmer: 'Vider la copie ?', echec: 'Pas réussi : réessaie.' },
  en: { copies: 'items copied', copie1: 'item copied', phrase: 'Open your Kops pages, then Copy all.', copier: 'Copy all', vider: 'Clear', ouverte: 'Kops page open', pages: 'Pages seen', reponses: 'Responses copied', ws: 'WebSocket messages', taille: 'Size', url: 'Last address seen', oui: 'yes', non: 'no', dernier: 'Last capture: {d}', rien: 'Nothing copied yet', depuis: '{n} new since the last copy', depuis1: '1 new since the last copy', depuis0: 'Nothing new since the last copy', sur: '{t} of {m}', fait: 'File saved and copied.', faitSansPP: 'File saved.', vide: 'Copy cleared.', confirmer: 'Clear the copy?', echec: 'Didn’t work: try again.' },
  es: { copies: 'elementos copiados', copie1: 'elemento copiado', phrase: 'Abre tus páginas de Kops y luego Copiar todo.', copier: 'Copiar todo', vider: 'Vaciar', ouverte: 'Página de Kops abierta', pages: 'Páginas vistas', reponses: 'Respuestas copiadas', ws: 'Mensajes WebSocket', taille: 'Tamaño', url: 'Última dirección vista', oui: 'sí', non: 'no', dernier: 'Última captura: {d}', rien: 'Nada copiado todavía', depuis: '{n} nuevos desde la última copia', depuis1: '1 nuevo desde la última copia', depuis0: 'Nada nuevo desde la última copia', sur: '{t} de {m}', fait: 'Archivo guardado y copiado.', faitSansPP: 'Archivo guardado.', vide: 'Copia vaciada.', confirmer: '¿Vaciar la copia?', echec: 'No funcionó: inténtalo de nuevo.' },
  it: { copies: 'elementi copiati', copie1: 'elemento copiato', phrase: 'Apri le tue pagine Kops, poi Copia tutto.', copier: 'Copia tutto', vider: 'Svuota', ouverte: 'Pagina Kops aperta', pages: 'Pagine viste', reponses: 'Risposte copiate', ws: 'Messaggi WebSocket', taille: 'Dimensione', url: 'Ultimo indirizzo visto', oui: 'sì', non: 'no', dernier: 'Ultima cattura: {d}', rien: 'Ancora niente copiato', depuis: '{n} nuovi dall’ultima copia', depuis1: '1 nuovo dall’ultima copia', depuis0: 'Niente di nuovo dall’ultima copia', sur: '{t} su {m}', fait: 'File salvato e copiato.', faitSansPP: 'File salvato.', vide: 'Copia svuotata.', confirmer: 'Svuotare la copia?', echec: 'Non è riuscito: riprova.' },
  de: { copies: 'Elemente kopiert', copie1: 'Element kopiert', phrase: 'Öffne deine Kops-Seiten, dann Alles kopieren.', copier: 'Alles kopieren', vider: 'Leeren', ouverte: 'Kops-Seite offen', pages: 'Gesehene Seiten', reponses: 'Kopierte Antworten', ws: 'WebSocket-Nachrichten', taille: 'Größe', url: 'Zuletzt gesehene Adresse', oui: 'ja', non: 'nein', dernier: 'Letzte Erfassung: {d}', rien: 'Noch nichts kopiert', depuis: '{n} neu seit der letzten Kopie', depuis1: '1 neu seit der letzten Kopie', depuis0: 'Nichts Neues seit der letzten Kopie', sur: '{t} von {m}', fait: 'Datei gespeichert und kopiert.', faitSansPP: 'Datei gespeichert.', vide: 'Kopie geleert.', confirmer: 'Kopie leeren?', echec: 'Hat nicht geklappt: noch einmal.' },
};
const LANGUE = (() => { const l = String((navigator.language || 'fr')).slice(0, 2).toLowerCase(); return TEXTES[l] ? l : 'fr'; })();
const T = (k, v) => String(TEXTES[LANGUE][k] || TEXTES.fr[k] || k).replace(/\{(\w+)\}/g, (_, x) => (v && v[x] != null ? v[x] : ''));
const MOTIFS = ['https://kops.gg/*', 'https://*.kops.gg/*'];
const $ = (s) => document.querySelector(s);
const nf = (n) => Number(n || 0).toLocaleString(LANGUE);
const mo = (o) => (Number(o) || 0) < 1024 * 1024 ? `${nf(Math.ceil((Number(o) || 0) / 1024))} Ko` : `${(o / 1024 / 1024).toLocaleString(LANGUE, { maximumFractionDigits: 1 })} Mo`;
const dateCourte = (iso) => { const d = new Date(iso); return Number.isFinite(d.getTime()) ? d.toLocaleString(LANGUE, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''; };
const poser = (sel, texte, val) => { const e = $(sel); e.textContent = texte; e.setAttribute(sel.slice(1, -1), String(val)); };

document.documentElement.lang = LANGUE;
for (const e of document.querySelectorAll('[data-t]')) e.textContent = T(e.getAttribute('data-t'));

let dernierN = -1;
async function rafraichir() {
  let r = null;
  try { r = await chrome.runtime.sendMessage({ kopsFenetre: 'resume' }); } catch (_) { r = null; }
  r = r || {};
  const n = Number(r.n) || 0;
  poser('[data-k-n]', nf(n), n);
  $('[data-t="copies"]').textContent = n === 1 ? T('copie1') : T('copies');
  poser('[data-k-dernier]', r.dernierA ? T('dernier', { d: dateCourte(r.dernierA) }) : T('rien'), r.dernierA || '');
  const d = Number(r.depuisCopie) || 0;
  poser('[data-k-depuis]', n === 0 ? '' : d === 0 ? T('depuis0') : d === 1 ? T('depuis1') : T('depuis', { n: nf(d) }), d);
  poser('[data-k-pages]', nf(r.pages), Number(r.pages) || 0);
  poser('[data-k-reponses]', nf(r.reponses), Number(r.reponses) || 0);
  poser('[data-k-ws]', nf(r.ws), Number(r.ws) || 0);
  poser('[data-k-taille]', T('sur', { t: mo(r.total), m: mo(r.max) }), Number(r.total) || 0);
  poser('[data-k-url]', r.derniereUrl || '—', r.derniereUrl || '');
  let ouverte = null;
  try { ouverte = (await chrome.tabs.query({ url: MOTIFS })).length > 0; } catch (_) { ouverte = null; }
  const o = $('[data-k-ouverte]');
  o.textContent = ouverte == null ? '—' : ouverte ? T('oui') : T('non');
  o.setAttribute('data-k-ouverte', ouverte == null ? '' : ouverte ? 'oui' : 'non');
  o.className = ouverte ? 'ok' : '';
  $('[data-k-copier]').disabled = n === 0;
  $('[data-k-vider]').disabled = n === 0 && !(Number(r.vues) > 0);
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
  rafraichir();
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
