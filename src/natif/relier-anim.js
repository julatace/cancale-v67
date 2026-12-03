// ── src/natif/relier-anim.js — deux articles qui se RELIENT, DANS L'ÎLE (3 déc., lot animations-voyage) ──────────────────
// Julien : « je veux aussi que quand on relie deux articles il y ait une animation » ; puis : « je veux que ça soit modifié
// avec le visuel du pop-up ».
//
// ⚠️ LA RÈGLE : « Reliés » ne se dit QU'APRÈS l'écriture réussie (`issue` rend { ok: true }) — jamais sur l'intention. Tant
// que l'écriture n'a pas répondu, l'île montre les deux photos côte à côte et le fil « en cours » : rien n'est affirmé.
// Refusée ({ ok: false }) : « Pas reliés » et la raison. Pas su ({ ok: null }, délai dépassé) : l'île se referme sans rien
// dire de plus (la pilule « Annuler / Enregistré » de l'app dit déjà l'état réel).
//
// Le visuel EST le pop-up : l'île dynamique (./Ile.jsx), une seule, qui change d'état sur place (ressort vif ≤ 0,4 s) :
// les deux photos glissent l'une dans l'autre (une courte vibration), « Reliés · N°412 » ; un toucher ouvre la paire
// (`vrm:fiche-paire`, « Tout sur le N° »). Mouvement réduit : le fondu de l'île. Rien ne bloque ni ne retarde l'écriture.
// Ce que le banc juge : `data-lien-etat` (attente | relie | separe) et `data-lien-numero` sur l'île, le journal
// `data-lien-journal` posé sur <html> (« relie; », « separe; », « efface; »).
import { montrerIle, fermerIle, lireIle, dureeIle } from './ile.js';
import { tr } from '../i18n/index.js';

const noter = (mot) => { try { const h = document.documentElement; h.setAttribute('data-lien-journal', (h.getAttribute('data-lien-journal') || '') + mot + ';'); } catch (_) {} };
let suite = 0;

// Ce qu'on garde d'une source AVANT que sa feuille se ferme : { el, r, photo, numero, titre } ⇒ { photo, numero, titre }.
function instantane(x) {
  const o = x && typeof x === 'object' ? x : {};
  let photo = o.photo || '';
  try { const n = o.el && o.el.nodeType === 1 ? o.el : null; const img = n ? (n.tagName === 'IMG' ? n : n.querySelector('img')) : null; if (!photo && img) photo = img.currentSrc || img.src || ''; } catch (_) {}
  return { photo, numero: o.numero == null ? '' : String(o.numero), titre: String(o.titre || '') };
}
const ficheDe = (n) => (/^[A-Za-z]{0,2}\d{1,7}$/.test(n) ? () => { try { window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: n })); } catch (_) {} } : null);

// `relierDeux({ a, b, numero, issue, ouvrir })` — a, b : { el, photo, numero, titre } ; `numero` : le N° de la paire reliée ;
// `issue` : Promise de { ok: true } | { ok: false, raison } | { ok: null } ; `ouvrir` : false (rien), une fonction, sinon
// la fiche du N°. Rend la clé de l'île.
export function relierDeux({ a, b, numero = '', issue, ouvrir } = {}) {
  if (typeof document === 'undefined') return null;
  const A = instantane(a), B = instantane(b);
  const unN = String(numero || A.numero || B.numero || '');
  const titre = A.titre || B.titre;
  const cle = 'lien:' + (++suite) + ':' + unN;
  const base = { cle, photos: [A.photo, B.photo], icone: 'link', enPlace: true, sorte: 'lien' };
  const quoi = [unN ? tr('voy.plaque', { n: unN }) : '', titre].filter(Boolean).join(' · ');
  montrerIle({ ...base, t0: quoi, t1: tr('lienAnim.enCours'), progres: true, garder: true, attrs: { 'data-lien-etat': 'attente', 'data-lien-numero': unN } });
  const ouvre = ouvrir === false ? null : typeof ouvrir === 'function' ? ouvrir : ficheDe(unN);
  const relie = () => {
    noter('relie');
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (_) {}
    montrerIle({ ...base, fusion: true, t0: titre, t1: unN ? tr('lienAnim.reliesN', { n: unN }) : tr('lienAnim.relies'), duree: 2500, ouvrir: ouvre,
      attrs: { 'data-lien-etat': 'relie', 'data-lien-numero': unN } });
  };
  const separe = (raison) => {
    noter('separe');
    // La raison en petite ligne AU-DESSUS (deux lignes au plus : l'île reste basse, elle ne descend pas sur l'écran).
    montrerIle({ ...base, t0: String(raison || '') || quoi, t1: unN ? tr('lienAnim.pasReliesN', { n: unN }) : tr('lienAnim.pasRelies'), duree: dureeIle(raison, { erreur: true }),
      attrs: { 'data-lien-etat': 'separe', 'data-lien-numero': unN, 'data-lien-raison': String(raison || '') } });
  };
  const efface = () => { noter('efface'); const i = lireIle().find((y) => y.cle === cle); if (i) fermerIle(i.id); };
  Promise.resolve(issue).then((r) => (r && r.ok === true ? relie() : r && r.ok === false ? separe(r.raison || '') : efface()), () => efface());
  return cle;
}

// L'issue d'un geste annulable de l'app (`gesteVrm` ⇒ id, `_gestes`, src/gesteAnnulable.js) : « enregistré » ou « gardé
// sur l'appareil » = écrit ; « échec » = refusé ; rien de sûr après `delai` ⇒ pas su.
export function issueGeste(gestes, id, delai = 13000) {
  return new Promise((rendre) => {
    if (!gestes || typeof gestes.etatDe !== 'function' || id == null) { rendre({ ok: null }); return; }
    let fait = false, off = null, t = null, vu = '';
    const finir = (r) => { if (fait) return; fait = true; clearInterval(t); try { off && off(); } catch (_) {} rendre(r); };
    const regarder = () => {
      const e = gestes.etatDe(id);
      if (e) vu = e;
      if (e === 'enregistre' || e === 'garde') finir({ ok: true });
      else if (e === 'echec') finir({ ok: false, raison: tr('lienAnim.pasEnregistre') });
      else if (e === 'annule' || e === 'annulation') finir({ ok: null });
      else if (e == null && vu) finir(vu === 'enregistre' || vu === 'garde' ? { ok: true } : { ok: null });
    };
    try { if (typeof gestes.abonner === 'function') off = gestes.abonner(regarder); } catch (_) {}
    t = setInterval(regarder, 150);
    setTimeout(() => finir({ ok: null }), delai);
    regarder();
  });
}

// Ce qu'on garde d'un élément AVANT l'écriture (sa ligne peut disparaître une fois reliée) : { r, photo }.
export function mesurer(n) {
  try {
    if (!n || n.nodeType !== 1) return { r: null, photo: '' };
    const q = n.getBoundingClientRect(), img = n.tagName === 'IMG' ? n : n.querySelector('img');
    const vu = q.width > 4 && q.height > 4 && q.bottom > 0 && q.top < (window.innerHeight || 844);
    return { r: vu ? { x: q.left, y: q.top, w: q.width, h: q.height } : null, photo: img ? (img.currentSrc || img.src || '') : '' };
  } catch (_) { return { r: null, photo: '' }; }
}

// « Relier achats et ventes » (src/RelierGlisser.jsx) : l'achat et la vente / l'annonce, mesurés AVANT SON « Oui » ;
// `avant` : le dernier geste connu avant l'écriture. L'aimant suit le geste lancé par l'écriture (`dernierId` > avant) ;
// l'écriture refusée (`ok` faux) ⇒ elles s'écartent ; aucun geste lancé ⇒ rien d'affirmé (efface).
export function relierAchatCible({ a, b, numero = '', gestes = null, avant = 0, ok = false, raison = '' }) {
  try {
    if (typeof document === 'undefined') return null;
    const id = gestes && typeof gestes.dernierId === 'function' ? gestes.dernierId() : 0;
    const issue = !ok ? Promise.resolve({ ok: false, raison: raison || tr('lienAnim.pasEnregistre') })
      : id > avant ? issueGeste(gestes, id) : Promise.resolve({ ok: null });
    return relierDeux({ a, b, numero, issue });
  } catch (_) { return null; }
}

// « C'est la même paire » (src/AtelierPaire.jsx `FeuilleFusion`) : les deux côtés de l'aperçu, lus AVANT que la feuille se
// ferme ; `id` : le geste lancé par `gesteVrm`.
export function relierFusion(ap, gestes, id) {
  try {
    if (!ap || !ap.a || !ap.b || typeof document === 'undefined') return null;
    const cote = (x) => ({ el: document.querySelector(`[data-fusion-cote="${String(x.id).replace(/["\\]/g, '')}"] .vrm-atl-photo`) || document.querySelector(`[data-fusion-cote="${String(x.id).replace(/["\\]/g, '')}"]`), numero: x.num || '', titre: x.titre || '' });
    const nums = Array.isArray(ap.nums) ? ap.nums : [];
    return relierDeux({ a: cote(ap.a), b: cote(ap.b), numero: nums.length === 2 && !ap.memeNum ? nums.join(' = N°') : (nums[0] || ''), issue: issueGeste(gestes, id) });
  } catch (_) { return null; }
}
