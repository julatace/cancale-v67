// ── src/natif/PopEvenements.jsx — la carte d'un événement qui arrive (23 nov.) ─────────────────────────────────────────────
// Julien : « quand une vente arrive, un achat, etc., je veux un beau pop-up, là c'est moche ». Quand l'app est ouverte et au
// premier plan, la notification envoyée par le serveur (api/_lib/push.js, mise en forme par api/_lib/notif-belle.js) n'est plus
// la bannière du système : le service worker la passe à l'app (`vrm-evenement`, public/sw.js) et elle s'affiche ICI, avec les
// MÊMES données — titre, texte, adresse, photo prouvée (images*.vinted.net seulement), geste. Rien n'est inventé : sans photo,
// l'icône de la famille ; le site n'est dit que si l'étiquette de l'émetteur le nomme (`sale-`/`offer-` Vinted, `vc-` Vestiaire).
// Carte flottante en haut à droite (ordinateur) ou sous l'encoche (iPhone) ; trois au plus, les autres attendent ; elle part
// seule après 7 s, sauf survolée ou sous le doigt/le clavier ; elle attend qu'une feuille ou une confirmation se ferme (jamais
// par-dessus une action en cours) ; Échap ferme la plus récente. `prefers-reduced-motion` : un fondu, sans mouvement.
// Le bus `vrm:evenement` { title, body, url, image, tag, genre, actions } sert la même carte (bancs, autres modules).
// (3 déc., popups-beaux — Julien : « Île dynamique je veux que des pop up comme ça donc applique à tout ») La carte n'est
// plus dessinée ici : chaque événement entre dans la FILE DE L'ÎLE (src/natif/ile.js, rendue par src/natif/Ile.jsx) — la
// pilule noire en haut, une à la fois. Le montant d'une vente ou d'une offre (écrit par le serveur dans SON titre) passe à
// droite, vert pour une vente seulement ; un toucher fait le geste (« Voir ») ; « Où est-elle ? » reste un bouton.
// Elle attend toujours qu'une feuille ou une page poussée se ferme (`attendre`). Les données restent celles d'avant.
import React from 'react';
import { numeroPropre } from './Jeu.jsx';
import { tr } from '../i18n/index.js';
import { ICONE_FAMILLE } from '../../api/_lib/notif-belle.js';
import { demanderOuEst } from '../ouEstDemande.js';   // (1er déc., lot ou-est-la-paire)
import { montrerIle, retirerIle, dureeIle } from './ile.js';

const RE_PHOTO = /^https:\/\/images\d*\.vinted\.net\/[^\s"'<>]{8,480}$/i;
// (24 nov., « comme un jeu vidéo ») une icône par sorte d'événement : favori (cœur), Vinted a agi (œil), erreur (alerte).
const ICONE_GENRE = { vente: 'cash', offre: 'tag', arrivee: 'pin', message: 'chat', bordereau: 'box', argent: 'wallet', rappel: 'clock', favori: 'heart', avis: 'star', moderation: 'eye', erreur: 'alert' };
const genreDeTag = (t) => { t = String(t || ''); if (/^(sale|vc-vente|vendu-leboncoin|vendu-ebay)-/.test(t)) return 'vente'; if (/^(fav|favoris-[a-z]+)-/.test(t)) return 'favori'; if (/^vrm-(moderation|compte-bloque)-/.test(t)) return 'moderation'; if (/^offer-/.test(t)) return 'offre'; if (/^(relais|retrait-code)-/.test(t)) return 'arrivee'; if (/^msg-/.test(t)) return 'message'; if (/^bord-/.test(t)) return 'bordereau'; if (/^final-/.test(t)) return 'argent'; if (/^rappel-/.test(t)) return 'rappel'; return ''; };
const siteDeTag = (t) => { t = String(t || ''); if (/^vc-/.test(t)) return 'vestiaire'; if (/^(sale|offer)-/.test(t)) return 'vinted'; if (/^lbc-/.test(t)) return 'leboncoin'; if (/^ebay-/.test(t)) return 'ebay'; return ''; };
const NOM_SITE = { vinted: 'Vinted', vestiaire: 'Vestiaire Collective', leboncoin: 'Leboncoin', ebay: 'eBay' };
const chemin = (u) => (typeof u === 'string' && u.startsWith('/') && !u.startsWith('//') ? u : '');
const texte = (s, n) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, n) : '');
// La galerie du propriétaire (données d'exemple) montre les photos d'EXEMPLE de l'app (public/exemple/, crédits
// public/exemple/CREDITS.md) ; une vraie notification, seulement une photo Vinted prouvée.
const RE_PHOTO_EXEMPLE = /^\/exemple\/[a-z0-9-]{3,80}-(120|400)\.webp$/;
// (24 nov.) Le N° de l'étiquette : celui que l'émetteur a POSÉ (`numero`), sinon celui qu'il a ÉCRIT dans son texte (« N°124 »,
// tiré par le serveur de ses propres règles d'identité) — jamais deviné ici. Il est retiré du texte (un nombre ne s'écrit pas
// deux fois, CLAUDE.md §7).
const RE_N = /N°\s?([A-Z]{0,2}\d{1,6})\b/;
export const numeroDeEvenement = (ev) => { const p = numeroPropre(ev && ev.numero); if (p) return p; for (const s of [ev && ev.title, ev && ev.body]) { const m = RE_N.exec(String(s || '')); if (m) return numeroPropre(m[1]); } return ''; };
const sansNumero = (s, n) => { if (!n || !s) return s; const t = s.replace(new RegExp('\\s*(·\\s*)?N°\\s?' + n + '\\b(\\s*·)?\\s*'), (m, a, b) => (a && b ? ' · ' : ' ')).trim().replace(/^·\s*/, ''); return t && t !== s ? t.charAt(0).toUpperCase() + t.slice(1) : s; };

// Une forme sûre, ou `null` (rien d'affiché pour un message sans titre).
export function evenementPropre(ev) {
  if (!ev || typeof ev !== 'object') return null;
  const titre = texte(ev.title, 90); if (!titre) return null;
  const tag = texte(ev.tag, 120);
  const genre = (typeof ev.genre === 'string' && ICONE_GENRE[ev.genre] ? ev.genre : '') || genreDeTag(tag);
  const actions = (Array.isArray(ev.actions) ? ev.actions : []).filter((a) => a && texte(a.title, 30)).slice(0, 1).map((a) => ({ titre: texte(a.title, 30), url: chemin(a.url) || chemin(ev.url) }));
  const icone = ICONE_GENRE[genre] || (typeof ev.famille === 'string' && ICONE_FAMILLE[ev.famille]) || 'bell2';
  const numero = numeroDeEvenement(ev);
  const image = RE_PHOTO.test(String(ev.image || '')) ? String(ev.image) : (ev.galerie === true && RE_PHOTO_EXEMPLE.test(String(ev.image || '')) ? String(ev.image) : '');
  return { cle: tag || titre + '|' + texte(ev.body, 40), titre: sansNumero(titre, numero), detail: sansNumero(texte(ev.body, 160), numero), numero, url: chemin(ev.url), image, genre, icone, site: siteDeTag(tag), action: actions[0] || null };
}

const aller = (u) => { if (!u) return; try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: u.replace(/^\//, '') })); } catch (_) {} };
// « Vendu 65 € · Nike Air Max 90 » ⇒ { mot: 'Vendu', montant: '65 €', reste: 'Nike Air Max 90' } — seulement le montant ÉCRIT en
// tête du titre par le serveur (jamais calculé ici) ; sinon null.
const RE_TETE = /^(Vendu|Offre de|Offre)\s+(\d[\d\s\u00a0\u202f]*(?:[.,]\d{1,2})?\s?€)\s*(?:·\s*)?(.*)$/;
export function teteMontant(titre) {
  const m = RE_TETE.exec(String(titre || '')); if (!m) return null;
  return { mot: m[1] === 'Offre de' ? 'Offre' : m[1], montant: m[2].replace(/\s+(?=€)/, '\u00a0'), reste: m[3].trim() };
}
// L'île d'un événement (pure, exportée pour le banc).
export function ileDeEvenement(e) {
  const tm = (e.genre === 'vente' || e.genre === 'offre') ? teteMontant(e.titre) : null;
  const n = e.numero ? 'N°' + e.numero : '';
  if (tm && tm.reste) return { t0: [tm.mot, n, NOM_SITE[e.site] || ''].filter(Boolean).join(' · '), t1: tm.reste, droite: tm.montant, vert: e.genre === 'vente' };
  return e.detail ? { t0: [e.titre, n].filter(Boolean).join(' · '), t1: e.detail } : { t0: n, t1: e.titre };
}

export function PopEvenements({ photoDe = null }) {
  const ids = React.useRef(new Set());
  const poser = React.useCallback((ev) => {
    const e = evenementPropre(ev); if (!e) return false;
    const geste = e.action || (e.url ? { titre: tr('pop.voir'), url: e.url } : null);
    const vue = ileDeEvenement(e);
    const actions = e.genre === 'vente' && e.numero ? [{ libelle: tr('oe.bouton'), icone: 'pin', attrs: { 'data-n-pop-ou-est': e.numero, 'data-oe-ouvrir': 'pop' },
      faire: () => demanderOuEst(e.numero, { titre: e.titre, photo: e.image || '' }) }] : [];
    const id = montrerIle(Object.assign({}, vue, {
      cle: 'ev:' + e.cle, sorte: 'evenement', photo: e.image, icone: e.icone, attendre: !(ev && ev.galerie),
      photoDe: !e.image && typeof photoDe === 'function' ? () => photoDe(e) : null,
      ouvrir: geste && geste.url ? () => aller(geste.url) : null, actions,
      duree: dureeIle(vue.t1, { action: actions.length > 0 }),
      attrs: { 'data-n-pop': e.genre || 'autre', 'data-n-pop-numero': e.numero || '', 'data-n-pop-geste': geste && geste.url ? '1' : '0' },
      onFin: () => ids.current.delete(id),
    }));
    if (id) ids.current.add(id);
    return !!id;
  }, [photoDe]);
  React.useEffect(() => {
    const sw = (m) => { const d = m && m.data; if (!d || d.type !== 'vrm-evenement') return; const ok = poser(d.ev); try { if (m.ports && m.ports[0]) m.ports[0].postMessage({ montree: ok }); } catch (_) {} };
    const bus = (x) => poser(x && x.detail);
    const vider = () => { for (const i of [...ids.current]) retirerIle(i, 'videe'); ids.current.clear(); };
    try { if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', sw); } catch (_) {}
    window.addEventListener('vrm:evenement', bus); window.addEventListener('vrm:evenements-vider', vider);
    return () => { try { if (navigator.serviceWorker) navigator.serviceWorker.removeEventListener('message', sw); } catch (_) {} window.removeEventListener('vrm:evenement', bus); window.removeEventListener('vrm:evenements-vider', vider); };
  }, [poser]);
  return null;
}
export default PopEvenements;
