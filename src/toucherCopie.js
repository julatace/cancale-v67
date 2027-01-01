// ════════════════════════════════════════════════════════════════════════════
//  UN TOUCHER SUR LA COPIE D'UN ÉCRAN N'EST JAMAIS PERDU (27 déc. 2026, lot v18-iphone)
//
//  Julien, sur son iPhone : « J'appuie sur des boutons, il se passe rien. » La cause : à l'ouverture d'un écran, sa dernière COPIE
//  (src/CopieEcran.jsx) est montrée à la place de l'écran vrai le temps des lectures — jusqu'à 20 s sur un gros compte. Elle a
//  l'air vivante, tous ses boutons sont dessinés, mais elle est INERTE : chaque toucher disparaissait.
//
//  Ici : le bouton touché s'enfonce tout de suite (la copie répond), l'écran vrai prend la place dès qu'il a ses données
//  (`vrm:copie-touchee`, src/AttenteEcran.jsx), et le toucher est REFAIT une fois sur le MÊME bouton de l'écran vrai.
//
//  LE MÊME BOUTON (§5, jamais une ressemblance) : même balise, mêmes repères `data-*` et même nom, dans la même rangée (l'ancêtre
//  qui porte un identifiant). Zéro ou deux candidats ⇒ rien n'est touché. Un geste qui engage (supprimer, envoyer, accepter,
//  payer, publier…) n'est JAMAIS refait : l'écran vrai s'ouvre, et c'est lui qui touche. Passé 15 s, s'il touche ailleurs ou change d'écran : oublié.
// ════════════════════════════════════════════════════════════════════════════
//
//  (1er janv. 2027) L'APERÇU POSÉ AU TOUCHER D'UN ONGLET (src/apercuInstant.js) montre la copie de l'écran VISÉ par-dessus l'écran QUITTÉ, encore là
//  dessous. Le doigt passait au travers : il touchait un bouton de l'ancien écran, qu'on ne voyait plus. Maintenant le toucher s'arrête à l'aperçu (sauf la
//  vraie barre d'onglets), se retient comme sur toute copie, et n'est refait que sur l'écran visé, jamais sur celui qu'on quitte.
// ════════════════════════════════════════════════════════════════════════════
export const VIE_TOUCHER_MS = 15000;
const APERCU = '[data-apercu-instant]', BARRES = '[data-n-onglets], [data-n-laterale], [aria-modal="true"]';
const apercuSous = (x, y) => { const a = document.querySelector(APERCU); if (!a || a.parentElement !== document.body) return null; const r = a.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom ? a : null; };
// Le doigt est-il sur l'aperçu, et non sur la vraie barre (elle reste vivante : il peut changer d'avis) ?
export const surApercu = (cible, x, y) => { const a = (x > 0 || y > 0) ? apercuSous(x, y) : null; if (!a) return null; if (a.contains(cible)) return a; return cible && cible.closest && cible.closest(BARRES) ? null : a; };
const TOUCHABLE = 'button, a[href], summary, [role="button"], [role="tab"], [role="radio"], [role="switch"], [role="menuitem"]';
// Dans les cinq langues, et par le repère des boutons rouges. Mieux vaut un toucher à refaire qu'un geste de trop.
export const RE_ENGAGE = /supprim|envo[iy]|accept|refus|pa[iy]e|publi|republi|retir|annul|imprim|masqu|delet|remov|send|decline|\bpay|publish|print|hide|cancel|elimin|borrar|enviar|acepta|rechaz|pagar|imprim|ocult|invia|accett|rifiut|paga|stamp|nascond|lösch|entfern|senden|annehm|ablehn|zahl|veröff|druck|ausblend|storn/i;
const txt = (s) => String(s || '').replace(/\s+/g, ' ').trim();
// (1er janv. 2027) UNE CONVERSATION (`data-fil`, son identifiant) se reconnaît à lui seul : son aperçu change à chaque message, et il contient souvent
// « accepté », « envoyé », « payé » — pris pour un geste qui engage, le toucher n'était jamais refait. L'ouvrir n'engage rien.
const filDe = (e) => e.getAttribute('data-fil') || '';
const nomDe = (e) => txt(e.getAttribute('aria-label') || e.textContent).slice(0, 120);
// Les repères stables : ni l'état (choisi, ouvert…), ni un nombre d'affichage qui a pu changer depuis la copie.
// (1er janv. 2027) …ni ce que la COPIE retire (src/copieEcran.js `DATA_INTERDITS`) : la barre d'onglets y perd `data-n-onglet`, son vrai bouton n'était donc
// JAMAIS reconnu — un toucher sur « Argent » pendant l'ouverture s'enfonçait puis se perdait. `fiche-ligne` / `fiche-paire` restent comparés exprès : ils
// disent QUEL article, et la copie ne le sait plus ⇒ rien n'est touché (§5). Banc copie-premier-toucher.cjs, audit-toucher-copie.cjs.
const IGNORES = /^data-(copie|touche|vu|n-photo|vrm-d\d|banc|n-etat|attente|demarrage|n-onglet$|reactroot)/;
const reperes = (e) => filDe(e) ? 'data-fil=' + filDe(e) : [...e.attributes].filter((a) => a.name.startsWith('data-') && !IGNORES.test(a.name)).map((a) => a.name + '=' + (/^\d{1,4}$/.test(a.value) ? '#' : a.value)).sort().join('|');
// La rangée : le plus proche ancêtre dont un repère porte un identifiant (cinq chiffres ou plus, ou un n° de suivi).
export function rangeeDe(e, borne) {
  for (let p = e; p && p !== borne && p !== document.body; p = p.parentElement) for (const a of p.attributes) if (a.name.startsWith('data-') && !IGNORES.test(a.name) && /\d{5,}|^[A-Z]{2}\d{6,}/.test(a.value) && a.value.length < 90) return a.name + '=' + a.value;
  return '';
}
export const signature = (e, borne) => ({ balise: e.tagName, reperes: reperes(e), nom: filDe(e) ? '' : nomDe(e), rangee: rangeeDe(e, borne) });
// Un onglet, un filtre (« À retirer », « Annulées ») porte un état : il range l'écran, il n'engage rien.
const range = (e) => /^(tab|radio)$/.test(e.getAttribute('role') || '') || ['aria-pressed', 'aria-selected', 'aria-current', 'aria-checked'].some((a) => e.getAttribute(a) != null);
export const engage = (e) => !filDe(e) && !range(e) && (RE_ENGAGE.test(nomDe(e)) || /danger|suppr|envoy|imprim/i.test(e.getAttribute('data-n-variante') || '') || !!e.closest('form'));
export function memeBouton(sig, racine, exclure = '[data-copie-ecran], [data-journee-instantane], #vrm-apercu') {
  if (!sig || (!sig.reperes && !sig.nom)) return null;
  const L = [...racine.querySelectorAll(sig.balise.toLowerCase())].filter((e) => e.isConnected && !e.closest(exclure) && !e.disabled && e.getAttribute('aria-disabled') !== 'true');
  const pareil = (e, nom) => { const s = signature(e, null); return s.reperes === sig.reperes && s.rangee === sig.rangee && (!nom || s.nom === sig.nom); };
  let c = L.filter((e) => pareil(e, true));
  // Le nom porte un nombre qui a changé (« À répondre 7 » ⇒ « 13 ») : les repères suffisent s'ils disent quelque chose.
  if (!c.length && sig.reperes) c = L.filter((e) => pareil(e, false) && e.textContent && nomDe(e).replace(/[\d\s.,]+/g, '') === sig.nom.replace(/[\d\s.,]+/g, ''));
  return c.length === 1 ? c[0] : null;
}
const sousLeDoigt = (copie, x, y) => { let m = null, aire = Infinity; for (const e of copie.querySelectorAll(TOUCHABLE)) { const r = e.getBoundingClientRect(); if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue; const a = r.width * r.height; if (a <= aire) { m = e; aire = a; } } return m; };

let attente = null;
const oublier = () => { if (!attente) return; clearInterval(attente.t); try { attente.vu.removeAttribute('data-touche'); } catch (_) {} attente = null; };
function essayer() {
  const a = attente; if (!a) return;
  if (Date.now() - a.at > VIE_TOUCHER_MS) { oublier(); return; }
  if (a.engage) { if (!a.copie.isConnected) oublier(); return; }   // l'écran vrai est là : à lui de toucher
  const app = document.querySelector('.vrm-app-shell') || document.getElementById('root'); if (!app) return;
  // L'aperçu de l'onglet touché est encore là : dessous, c'est l'écran QUITTÉ. Puis la copie de l'écran visé prend sa place : elle apprend qu'on l'a touchée.
  if (a.copie.isConnected && a.copie.closest(APERCU)) return;
  if (a.ecran && !a.copie.isConnected) { const c = [...document.querySelectorAll(`[data-copie-ecran="${a.ecran}"]`)].find((x) => x.getClientRects().length); if (c) { if (!a.redit) { a.redit = true; annoncer(a.ecran); } return; } if (!document.querySelector(`[data-attente-ecran="${a.ecran}"]`)) return; }
  // L'écran vrai d'abord affiché : une feuille ouverte par un écran encore caché s'ouvrirait sur une copie.
  if (a.copie.isConnected && !a.copie.closest('#vrm-apercu')) return;
  if (document.getElementById('vrm-apercu') && a.copie.isConnected) { const d = document.getElementById('vrm-demarrage'); if (d && !d.hasAttribute('data-sortie')) return; }
  const ici = a.ecran ? [...document.querySelectorAll(`[data-attente-ecran="${a.ecran}"]`)].find((x) => x.getClientRects().length) : null;   // l'écran visé d'abord (les écrans gardés, cachés, ont leurs jumeaux)
  const e = (ici && memeBouton(a.sig, ici)) || memeBouton(a.sig, app); if (!e || !e.getClientRects().length || e.closest('.vrm-attente-cache')) return;
  oublier(); try { e.click(); window.dispatchEvent(new CustomEvent('vrm:copie-toucher-refait')); } catch (_) { /* rien */ }
}
const annoncer = (ecran) => { try { window.dispatchEvent(new CustomEvent('vrm:copie-touchee', { detail: { ecran } })); } catch (_) { /* rien */ } };
const COPIES = '[data-copie-ecran], [data-journee-instantane]';
const copieSous = (x, y) => [...document.querySelectorAll(COPIES)].reverse().find((c) => { if (!c.getClientRects().length) return false; const r = c.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }) || null;
// Ce que le doigt a visé dans la copie : { copie, vu (le bouton copié ou null), sig }. null : pas sur une copie, ou un vrai bouton était au-dessus.
function viser(cible, x, y) {
  if (!(x > 0 || y > 0)) return null;
  const copie = copieSous(x, y); if (!copie) return null;
  // Un vrai bouton est au-dessus de la copie (« Réessayer », la barre d'onglets, une feuille) : il reçoit le toucher lui-même.
  const ap = surApercu(cible, x, y); if (!ap && copie.closest(APERCU)) return null;   // la vraie barre, sous le dessin de la barre
  const vrai = !ap && cible && cible.closest && cible.closest(TOUCHABLE + ', [aria-modal="true"]'); if (vrai && !copie.contains(vrai)) return null;
  const contenu = copie.classList.contains('vrm-ce-contenu') ? copie : copie.querySelector('.vrm-ce-contenu') || copie;
  const vu = sousLeDoigt(contenu, x, y);
  return { copie, contenu, vu: vu && !vu.hasAttribute('disabled') && vu.getAttribute('aria-disabled') !== 'true' ? vu : null, x, y, at: Date.now() };
}
let doigt = null;   // posé sur la copie ; le clic arrive parfois après que l'écran vrai a pris la place (téléphone occupé)
export function toucherSurCopie(ev) {
  const d = doigt; doigt = null;
  const v = d && Date.now() - d.at < 2500 && Math.abs(d.x - ev.clientX) < 14 && Math.abs(d.y - ev.clientY) < 14 ? d : viser(ev.target, ev.clientX, ev.clientY);
  if (!v) return false;
  const ecran = v.copie.getAttribute('data-copie-ecran') || ''; annoncer(ecran);
  if (!v.vu) return true;
  oublier(); v.vu.setAttribute('data-touche', '');
  attente = { copie: v.copie, vu: v.vu, sig: v.sig || signature(v.vu, v.contenu), engage: engage(v.vu), ecran: v.copie.closest(APERCU) ? ecran : '', at: Date.now(), t: setInterval(essayer, 80) };
  return true;
}
function poserDoigt(e) {
  doigt = null; if (e.isPrimary === false) return;
  const v = viser(e.target, e.clientX, e.clientY); if (!v) { oublier(); return; }   // il touche ailleurs : l'ancien toucher ne compte plus
  if (v.vu) v.sig = signature(v.vu, v.contenu); doigt = v;
}
let pose = false;
export function demarrerToucherCopie() {
  if (pose || typeof window === 'undefined') return; pose = true;
  // Rien ne passe au travers de l'aperçu : ni l'appui, ni le relâchement, ni le clic (le doigt reste vu par les écoutes de la fenêtre).
  for (const g of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click']) window.addEventListener(g, (e) => { const d = (e.changedTouches && e.changedTouches[0]) || e; if (!surApercu(e.target, d.clientX, d.clientY)) return; e.stopPropagation(); if (g === 'click' && e.cancelable) e.preventDefault(); }, { capture: true, passive: g.startsWith('touch') });
  window.addEventListener('click', (e) => { if (e.isTrusted === false && !window.__vrmBanc) return; toucherSurCopie(e); }, { capture: true, passive: true });
  window.addEventListener('pointerdown', poserDoigt, { capture: true, passive: true });
  window.addEventListener('pointercancel', () => { doigt = null; }, { capture: true, passive: true });   // il fait défiler : pas un toucher
  for (const ev of ['vrm:aller', 'popstate']) window.addEventListener(ev, oublier);
}
demarrerToucherCopie();
