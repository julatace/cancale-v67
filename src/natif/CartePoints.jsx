// ── src/natif/CartePoints.jsx — LA CARTE DES POINTS RELAIS (21 nov., « Colis à aller chercher ») ─────────────────
// Julien : « une carte avec les colis à aller chercher pour chaque point relais, comme ça on peut faire les prévisions ».
// Un repère par point qui a une position SÛRE (`repere` de `pointsARetirer` : la liste de points de Vinted, lue — jamais un
// géocodage deviné, aucune API payante) ; sur le repère, le nombre de colis À RETIRER (plein) ou EN ROUTE (cerclé). Fond
// OpenFreeMap (src/fondCarte.js, sans clé), MapLibre chargé seulement quand la carte est ouverte. Toucher un repère =
// aller à la carte du point dans la liste. Pas de WebGL, fond injoignable ⇒ RIEN n'est dessiné : la liste reste.
import React from 'react';
import { chargerMaplibre, poserFond, webglDispo, ATTRIBUTION_TEXTE } from '../fondCarte.js';
import { reunir } from './placeCarte.js';

export const PICTO_COLIS = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8 12 4l8 4v8l-8 4-8-4V8Z"/><path d="M4 8l8 4 8-4M12 12v8"/></svg>';
// ── L'IMAGE DE LA CARTE (27 déc., vitesse — Julien : « la carte prend un temps infini ») ──
// Une fois le fond entièrement dessiné, la carte garde SA photo (une petite image, sous la limite de src/copieEcran.js) avec la place exacte de ses
// repères. La copie de l'écran la reprend telle quelle : à la réouverture, la carte est là tout de suite. L'écran vrai la relit pendant que le
// moteur se charge — seulement pour les MÊMES points (`cle`), sinon rien. Aucun rangement de plus : elle part avec la copie (déconnexion comprise).
let derniereVue = null;
export const cleDesReperes = (l) => (l || []).map((r) => `${r.cle}:${r.lat},${r.lon}:${r.n}:${r.sorte}`).join('|');
// `points` : [{ cle, n }] de la carte à montrer. Tous les repères de la photo doivent y être, avec le MÊME nombre (les positions peuvent encore arriver).
export const themeSombre = () => { try { return document.documentElement.getAttribute('data-theme') === 'dark'; } catch (_) { return false; } };
// Le thème de l'app, suivi : la carte est claire en clair, sombre en sombre (1er janv. 2027 : elle restait noire au milieu de l'écran clair).
export function useThemeSombre() {
  const [s, setS] = React.useState(themeSombre);
  React.useEffect(() => { const f = () => setS(themeSombre()); f(); let o = null; try { o = new MutationObserver(f); o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); } catch (_) {} return () => { if (o) o.disconnect(); }; }, []);
  return s;
}
export function vueGardee(points, sombre = true) {
  if (!derniereVue) {
    try { const i = document.querySelector('[data-copie-ecran] img[data-cp-vue]') || window.__vrmCartePhoto, v = i && { cle: i.getAttribute('data-cp-vue'), src: i.getAttribute('src'), sombre: i.getAttribute('data-cp-sombre') !== '0', places: JSON.parse(i.getAttribute('data-cp-places') || '[]') };
      if (v && v.src && Array.isArray(v.places) && v.places.length) derniereVue = v; } catch (_) { /* pas de photo : le dessin de secours */ }
  }
  if (!derniereVue || derniereVue.sombre !== sombre) return null;   // la photo d'un autre thème ne se montre pas
  const ici = new Map((points || []).map((x) => [String(x.cle), Number(x.n)])), la = derniereVue.cle.split('|').map((t) => /^(.*):-?[\d.]+,-?[\d.]+:(\d+):\w+$/.exec(t));
  return la.length && la.every((m) => m && ici.get(m[1]) === Number(m[2])) ? derniereVue : null;
}
const PHOTO_MAX = 39000;   // sous `MAX_DATA_IMAGE` (40 000) de src/copieEcran.js
function photographier(canvas, L, H) {
  for (const [e, q] of [[1.5, 0.7], [1.25, 0.6], [1, 0.55], [1, 0.4]]) {
    const c = document.createElement('canvas'); c.width = Math.round(L * e); c.height = Math.round(H * e);
    const x = c.getContext('2d'); if (!x) return '';
    x.drawImage(canvas, 0, 0, c.width, c.height);
    const d = c.toDataURL('image/jpeg', q); if (/^data:image\/jpeg;base64,/.test(d) && d.length <= PHOTO_MAX) return d;
  }
  return '';
}
// [{ cle, lat, lon, n, sorte: 'aretirer' | 'enroute', nom }]
// `fige` : pas de déplacement au doigt (la page défile par-dessus) ; `marge` : l'air autour des repères ; `picto` : un colis devant le nombre ;
// `onEtat` : 'dessine' | 'echec' (l'hôte garde sa place et son dessin de secours).
// (31 déc., Julien : « elle bug quand même pas mal ») UNE carte pour toute la vie de l'écran. Avant, chaque donnée relue (un colis de plus, l'adresse d'un
// point trouvée) la DÉTRUISAIT et la refaisait : elle clignotait autant de fois qu'il y a de points. Maintenant les repères se mettent à jour dessus. Et :
// · le contexte graphique repris par le téléphone (retour d'arrière-plan) laissait un carré noir : la photo revient, la carte se refait seule ;
// · hors ligne à l'ouverture, elle ne se redessinait jamais : elle se retente au retour du réseau, ou quand on revient sur l'écran ;
// · pincer la faisait tourner et basculer sans retour possible : à deux doigts elle s'approche et se déplace, rien d'autre ;
// · figée, elle prenait le doigt tant que son fond se chargeait : la page défile dès la première image.
const reduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const plat = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\b(st|ste)\b/g, (x) => (x === 'st' ? 'saint' : 'sainte')).trim();
export function CartePoints({ reperes = [], onPoint = null, label = '', fige = false, marge = 48, picto = false, noir = false, actif = '', onEtat = null, vers = null }) {
  const boite = React.useRef(null);
  const [etat, setEtat] = React.useState('attente');   // attente · dessine · echec
  const [essai, setEssai] = React.useState(0);
  const reps = React.useRef(new Map());
  const vue = React.useRef(null), refs = React.useRef({}); refs.current = { onPoint, fige, marge, vers, reperes, onEtat };
  const cleVers = (vers || []).map((r) => r.cle).join('|');
  const poser = (e) => { setEtat(e); const f = refs.current.onEtat; if (f) f(e); };
  const doigt = (c, fig) => { for (const k of ['dragPan', 'scrollZoom', 'touchZoomRotate', 'doubleClickZoom']) { try { c[k][fig ? 'disable' : 'enable'](); } catch (_) {} } try { c.touchZoomRotate.disableRotation(); } catch (_) {} };
  const cle = cleDesReperes(reperes), avec = reperes.length > 0;
  const [photo, setPhoto] = React.useState(null);
  React.useEffect(() => {
    if (!avec || !boite.current) return undefined;
    if (!webglDispo()) { poser('echec'); return undefined; }
    let carte = null, fini = false, perdue = false, attend = 0;
    // Refaire la carte : seulement écran à l'écran et réseau là (sinon au prochain retour).
    const refaire = () => { if (fini || !perdue || document.visibilityState === 'hidden' || (typeof navigator !== 'undefined' && navigator.onLine === false)) return; perdue = false; clearTimeout(attend); attend = setTimeout(() => { if (!fini) { poser('attente'); setEssai((n) => n + 1); } }, 120); };
    const perdre = () => { if (fini || perdue) return; perdue = true; poser('attente'); refaire(); };
    document.addEventListener('visibilitychange', refaire); window.addEventListener('online', refaire);
    (async () => {
      try {
        const ml = await chargerMaplibre(); if (fini || !boite.current) return;
        const R = refs.current.reperes;
        carte = new ml.Map({ container: boite.current, style: { version: 8, sources: {}, layers: [] }, center: [Number(R[0].lon), Number(R[0].lat)], zoom: 13, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, fadeDuration: reduit() ? 0 : 150 });
        doigt(carte, refs.current.fige);
        carte.getCanvas().addEventListener('webglcontextlost', perdre);
        await poserFond(carte, { sombre: noir || (!picto && themeSombre()), annule: () => fini, lisible: noir });
        if (fini) return;
        const cadre = (l, duree = 0) => { const x = l.map((q) => Number(q.lon)), y = l.map((q) => Number(q.lat));
          carte.fitBounds([[Math.min(...x), Math.min(...y)], [Math.max(...x), Math.max(...y)]], { padding: refs.current.marge, maxZoom: l.length > 1 && duree ? 16 : 13.5, duration: reduit() ? 0 : duree }); };
        const cadrer = (duree = 0) => { const v = refs.current.vers; cadre(v && v.length ? v : refs.current.reperes, duree); };
        // Deux repères qui se toucheraient n'en font qu'un, avec leur somme ; en s'approchant, ils se séparent (relu PENDANT le geste, pas à la fin).
        const separer = () => { if (!picto) return; const L = carte.getContainer().clientWidth, H = carte.getContainer().clientHeight; if (L < 2) return;
          const poses = reunir([...reps.current].map(([k, x]) => { const p = carte.project([Number(x.r.lon), Number(x.r.lat)]); return { cle: k, n: x.r.n, x: p.x, y: p.y }; })), montres = new Set(poses.map((y) => y.cle)), nomsVus = [];
          for (const [k, x] of reps.current) { const v = montres.has(k) ? '' : 'none'; if (x.cache !== v) { x.cache = v; if (v) x.el.style.setProperty('display', 'none', 'important'); else x.el.style.removeProperty('display'); } }
          for (const y of poses) { const el = reps.current.get(y.cle).el, l = y.cles.map((k) => reps.current.get(k).r);
            // Le nom de la ville sous le repère, seulement s'il ne recouvre ni un autre repère ni un autre nom.
            const court = [...new Set(l.map((r) => r.court).filter(Boolean))], nom = court.length > 1 ? `${court[0]} +${court.length - 1}` : court[0] || '', large = nom.length * 6.6 + 8, b = { g: y.x - large / 2, d: y.x + large / 2, h: y.y + 14, b: y.y + 32 };
            const gene = (c) => b.g < c.d && b.d > c.g && b.h < c.b && b.b > c.h;
            const libre = nom && b.g > 2 && b.d < L - 2 && b.b < H && !nomsVus.some(gene) && !poses.some((z) => z !== y && gene({ g: z.x - 26, d: z.x + 26, h: z.y - 15, b: z.y + 15 })); if (libre) nomsVus.push(b);
            const dit = [y.n, y.cles.join(','), libre ? nom : ''].join('|'); if (el.__dit === dit) continue; el.__dit = dit;
            el.querySelector('.n-cp-n').textContent = String(y.n); el.querySelector('.n-cp-nom').textContent = libre ? nom : ''; el.setAttribute('aria-label', l.map((r) => `${r.nom || ''} · ${r.n}`).join(', ')); el.setAttribute('data-cp-n', String(y.n)); el.setAttribute('data-cp-ensemble', y.cles.join(',')); } };
        const neuf = (r) => { const el = document.createElement('button'); el.type = 'button';
          if (picto) { el.insertAdjacentHTML('afterbegin', PICTO_COLIS); for (const c of ['n-cp-n', 'n-cp-nom']) { const x = document.createElement('span'); x.className = c; el.append(x); } }
          el.setAttribute('data-cp-repere', r.cle);
          el.addEventListener('click', (e) => { e.stopPropagation();
            // Plusieurs points sous un seul repère : toucher les SÉPARE (la carte s'approche) ; un seul : on va à sa carte dans la liste.
            const seul = el.dataset.cpEnsemble ? el.dataset.cpEnsemble.split(',') : [r.cle], l = seul.map((k) => reps.current.get(k)).filter(Boolean);
            if (l.length > 1 && carte && carte.getZoom() < 15.5) { cadre(l.map((x) => x.r), 320); return; }
            const f = refs.current.onPoint, x = reps.current.get(r.cle); if (f) f(r.cle, x ? x.r : r); });
          return { el, r, m: new ml.Marker({ element: el }).setLngLat([Number(r.lon), Number(r.lat)]).addTo(carte) }; };
        // Les repères d'aujourd'hui sur la MÊME carte : posés, déplacés, retirés ; elle se recadre si leur place a changé et qu'on ne l'a pas bougée.
        let touchee = false, places = '';
        const mettre = () => { const l = refs.current.reperes, ici = new Set(l.map((r) => r.cle));
          for (const [k, x] of [...reps.current]) if (!ici.has(k)) { x.m.remove(); reps.current.delete(k); }
          for (const r of l) { let x = reps.current.get(r.cle); if (!x) { x = neuf(r); reps.current.set(r.cle, x); } else { x.r = r; x.m.setLngLat([Number(r.lon), Number(r.lat)]); }
            x.el.classList.add('n-cp-repere'); x.el.classList.toggle('is-enroute', r.sorte === 'enroute'); if (!picto) { x.el.textContent = String(r.n); x.el.setAttribute('aria-label', `${r.nom || ''} · ${r.n}`); } }
          const p = l.map((r) => `${r.lat},${r.lon}`).join('|'); if (p !== places) { const premier = !places; places = p; if (!touchee) cadrer(premier ? 0 : 240); } separer(); };
        const bougee = (e) => { if (e && e.originalEvent) touchee = true; };   // SES gestes seulement (pas un recadrage de la carte)
        carte.on('dragstart', bougee); carte.on('zoomstart', bougee); carte.on('moveend', separer);
        let zoomVu = null; carte.on('zoom', () => { const z = carte.getZoom(); if (zoomVu != null && Math.abs(z - zoomVu) < 0.12) return; zoomVu = z; separer(); });
        // Une carte née trop petite (l'écran se posait) restait au zoom d'un pays : elle se recadre quand sa taille change, tant qu'on ne l'a pas bougée.
        carte.on('resize', () => { if (carte.getContainer().clientWidth < 2) return; if (!touchee) cadrer(); separer(); });
        // Le fond écrit déjà ces villes : on y efface les noms que nos repères portent (jamais deux fois le même mot l'un sur l'autre).
        if (picto) { const effaces = new Set(), couches = (carte.getStyle().layers || []).filter((l) => /^place_/.test(l.id)).map((l) => ({ id: l.id, f: l.filter || null }));
          if (couches.length) carte.on('idle', () => { try { const miens = new Set(refs.current.reperes.map((r) => plat(r.court)).filter(Boolean)); let change = false; for (const x of carte.queryRenderedFeatures({ layers: couches.map((c) => c.id) })) for (const n of [x.properties && x.properties.name, x.properties && x.properties['name:fr']]) if (n && miens.has(plat(n)) && !effaces.has(n)) { effaces.add(n); change = true; }
            if (change) for (const c of couches) carte.setFilter(c.id, ['all', ...(c.f ? [c.f] : []), ['!', ['in', ['get', 'name'], ['literal', [...effaces]]]]]); } catch (_) { /* un fond sans noms */ } }); }
        mettre();
        // La photo : au premier repos complet (toutes les tuiles là), cadrage d'ouverture intact. Lue PENDANT le dessin (le tampon WebGL est vidé après).
        const prendre = () => { if (fini || !picto) return; const t = carte.getContainer(), L = t.clientWidth, H = t.clientHeight, c0 = cleDesReperes(refs.current.reperes);
          if (touchee || !refs.current.fige || L < 80 || H < 80) return;
          carte.once('render', () => { try { const src = photographier(carte.getCanvas(), L, H); if (!src || fini) return;
            const pl = [...reps.current].filter(([, x]) => x.cache !== 'none').map(([k, x]) => { const p = carte.project([Number(x.r.lon), Number(x.r.lat)]); return { cle: k, x: Math.round(p.x / L * 1000) / 10, y: Math.round(p.y / H * 1000) / 10, n: Number(x.el.getAttribute('data-cp-n')) || Number(x.r.n) || 0 }; }).filter((p) => p.x > 0 && p.x < 100 && p.y > 0 && p.y < 100);
            if (!pl.length) return; derniereVue = { cle: c0, src, places: pl, sombre: noir }; setPhoto(derniereVue); } catch (_) { /* pas de photo : la carte reste */ } });
          carte.triggerRepaint(); };
        const photoPlusTard = () => { carte.once('idle', prendre); };
        vue.current = { carte, cadrer: (d, force) => { if (force) touchee = false; if (!touchee) cadrer(d); }, mettre: () => { mettre(); photoPlusTard(); } };
        photoPlusTard();
        poser('dessine');
      } catch (_) { if (fini) return; perdue = true; poser('echec'); try { if (carte) carte.remove(); } catch (__) {} carte = null; }
    })();
    return () => { fini = true; clearTimeout(attend); document.removeEventListener('visibilitychange', refaire); window.removeEventListener('online', refaire); vue.current = null; reps.current = new Map();
      try { if (carte) { carte.getCanvas().removeEventListener('webglcontextlost', perdre); carte.remove(); } } catch (_) {} carte = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [avec, essai, noir, picto]);
  React.useEffect(() => { const v = vue.current; if (v) v.mettre(); }, [cle]);
  // Agrandie ou réduite : la carte reprend sa taille, se recadre, et ne se déplace au doigt que grande.
  React.useEffect(() => { const v = vue.current; if (!v) return; try { v.carte.resize(); v.cadrer(0, true); doigt(v.carte, fige); } catch (_) {} }, [fige]);   // eslint-disable-line react-hooks/exhaustive-deps
  // L'hôte vise un autre groupe de points : la carte y va.
  React.useEffect(() => { const v = vue.current; if (v && etat === 'dessine') { try { v.cadrer(320); } catch (_) {} } }, [cleVers]);
  // Le point qu'on regarde dans la liste : son repère se marque, la carte glisse vers lui.
  React.useEffect(() => { for (const [k, x] of reps.current) x.el.classList.toggle('is-actif', k === actif); const v = vue.current, x = reps.current.get(actif); if (!v || !x || reps.current.size < 2) return;
    // À l'ordinateur seulement, où la carte reste en vue à côté de la liste. Au téléphone elle part avec la page : la faire glisser hors de vue la rendait
    // décadrée au retour (et prenait du temps au défilement).
    try { if (!window.matchMedia('(pointer: fine)').matches) return; } catch (_) {}
    // Déjà sous les yeux : il se marque, la carte ne bouge pas (sinon les autres points sortaient du cadre).
    try { const p = v.carte.project([Number(x.r.lon), Number(x.r.lat)]), c = v.carte.getContainer(); if (p.x > 20 && p.x < c.clientWidth - 20 && p.y > 14 && p.y < c.clientHeight - 14) return; } catch (_) {}
    try { let doux = true; try { doux = !window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {} v.carte.easeTo({ center: [Number(x.r.lon), Number(x.r.lat)], duration: doux ? 300 : 0 }); } catch (_) {} }, [actif, etat]);
  if (!reperes.length || etat === 'echec') return null;
  return (
    <div className="n-cp" data-cp={etat} data-cp-n={String(reperes.length)} role="region" aria-label={label}>
      {photo && photo.cle === cle && photo.sombre === noir ? <img className="n-cp-image" alt="" src={photo.src} data-cp-vue={photo.cle} data-cp-sombre={photo.sombre ? '1' : '0'} data-cp-places={JSON.stringify(photo.places)}/> : null}
      <div className="n-cp-fond" ref={boite}/>
      {etat === 'dessine' ? (picto ? <details className="n-cp-attr n-cp-attr-pli"><summary aria-label={ATTRIBUTION_TEXTE}>i</summary><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">{ATTRIBUTION_TEXTE}</a></details> : <span className="n-cp-attr">{ATTRIBUTION_TEXTE}</span>) : null}
    </div>
  );
}

export default CartePoints;
