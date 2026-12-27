// ── src/natif/CartePoints.jsx — LA CARTE DES POINTS RELAIS (21 nov., « Colis à aller chercher ») ─────────────────
// Julien : « une carte avec les colis à aller chercher pour chaque point relais, comme ça on peut faire les prévisions ».
// Un repère par point qui a une position SÛRE (`repere` de `pointsARetirer` : la liste de points de Vinted, lue — jamais un
// géocodage deviné, aucune API payante) ; sur le repère, le nombre de colis À RETIRER (plein) ou EN ROUTE (cerclé). Fond
// OpenFreeMap (src/fondCarte.js, sans clé), MapLibre chargé seulement quand la carte est ouverte. Toucher un repère =
// aller à la carte du point dans la liste. Pas de WebGL, fond injoignable ⇒ RIEN n'est dessiné : la liste reste.
import React from 'react';
import { chargerMaplibre, poserFond, webglDispo, ATTRIBUTION_TEXTE } from '../fondCarte.js';

export const PICTO_COLIS = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8 12 4l8 4v8l-8 4-8-4V8Z"/><path d="M4 8l8 4 8-4M12 12v8"/></svg>';
// ── L'IMAGE DE LA CARTE (27 déc., vitesse — Julien : « la carte prend un temps infini ») ──
// Une fois le fond entièrement dessiné, la carte garde SA photo (une petite image, sous la limite de src/copieEcran.js) avec la place exacte de ses
// repères. La copie de l'écran la reprend telle quelle : à la réouverture, la carte est là tout de suite. L'écran vrai la relit pendant que le
// moteur se charge — seulement pour les MÊMES points (`cle`), sinon rien. Aucun rangement de plus : elle part avec la copie (déconnexion comprise).
let derniereVue = null;
export const cleDesReperes = (l) => (l || []).map((r) => `${r.cle}:${r.lat},${r.lon}:${r.n}:${r.sorte}`).join('|');
// `points` : [{ cle, n }] de la carte à montrer. Tous les repères de la photo doivent y être, avec le MÊME nombre (les positions peuvent encore arriver).
export function vueGardee(points) {
  if (!derniereVue) {
    try { const i = document.querySelector('[data-copie-ecran] img[data-cp-vue]') || window.__vrmCartePhoto, v = i && { cle: i.getAttribute('data-cp-vue'), src: i.getAttribute('src'), places: JSON.parse(i.getAttribute('data-cp-places') || '[]') };
      if (v && v.src && Array.isArray(v.places) && v.places.length) derniereVue = v; } catch (_) { /* pas de photo : le dessin de secours */ }
  }
  if (!derniereVue) return null;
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
export function CartePoints({ reperes = [], onPoint = null, label = '', fige = false, marge = 48, picto = false, noir = false, actif = '', onEtat = null, vers = null }) {
  const boite = React.useRef(null);
  const [etat, setEtat] = React.useState('attente');   // attente · dessine · echec
  const reps = React.useRef(new Map());
  const vue = React.useRef(null), refs = React.useRef({}); refs.current = { onPoint, fige, marge, vers };
  const cleVers = (vers || []).map((r) => r.cle).join('|');
  const poser = (e) => { setEtat(e); if (onEtat) onEtat(e); };
  const doigt = (c, fig) => { for (const k of ['dragPan', 'scrollZoom', 'touchZoomRotate', 'doubleClickZoom']) { try { c[k][fig ? 'disable' : 'enable'](); } catch (_) {} } };
  const cle = cleDesReperes(reperes);
  const [photo, setPhoto] = React.useState(null);
  React.useEffect(() => {
    if (!reperes.length || !boite.current) return undefined;
    if (!webglDispo()) { poser('echec'); return undefined; }
    let carte = null, fini = false;
    const sombre = () => { try { return document.documentElement.getAttribute('data-theme') === 'dark'; } catch (_) { return false; } };
    (async () => {
      try {
        const ml = await chargerMaplibre(); if (fini || !boite.current) return;
        const lons = reperes.map((r) => Number(r.lon)), lats = reperes.map((r) => Number(r.lat));
        carte = new ml.Map({ container: boite.current, style: { version: 8, sources: {}, layers: [] }, center: [lons[0], lats[0]], zoom: 13, attributionControl: false, dragRotate: false, pitchWithRotate: false });
        await poserFond(carte, { sombre: noir || sombre(), annule: () => fini, lisible: noir });
        if (fini) return;
        for (const r of reperes) {
          const el = document.createElement('button');
          el.type = 'button';
          el.className = 'n-cp-repere' + (r.sorte === 'enroute' ? ' is-enroute' : '');
          if (picto) { el.insertAdjacentHTML('afterbegin', PICTO_COLIS); for (const [t, c] of [[String(r.n), 'n-cp-n'], [r.court || '', 'n-cp-nom']]) { const x = document.createElement('span'); x.className = c; x.textContent = t; el.append(x); } }
          else el.textContent = String(r.n);
          el.setAttribute('aria-label', `${r.nom || ''} · ${r.n}`);
          el.setAttribute('data-cp-repere', r.cle);
          el.addEventListener('click', (e) => { e.stopPropagation();
            // Plusieurs points sous un seul repère : toucher les SÉPARE (la carte s'approche) ; un seul : on va à sa carte dans la liste.
            const seul = el.dataset.cpEnsemble ? el.dataset.cpEnsemble.split(',') : [r.cle], l = seul.map((k) => reps.current.get(k)).filter(Boolean);
            if (l.length > 1 && carte && carte.getZoom() < 15.5) { cadre(l.map((x) => x.r), 320); return; }
            const f = refs.current.onPoint; if (f) f(r.cle, r); });
          reps.current.set(r.cle, { el, r });
          new ml.Marker({ element: el }).setLngLat([Number(r.lon), Number(r.lat)]).addTo(carte);
        }
        // Deux repères qui se toucheraient n'en font qu'un, avec leur somme ; en s'approchant, ils se séparent (recalculé à chaque arrêt).
        const separer = () => { if (!picto) return; const poses = [];
          for (const [k, x] of reps.current) { const p = carte.project([Number(x.r.lon), Number(x.r.lat)]); const v = poses.find((y) => Math.abs(y.p.x - p.x) < 52 && Math.abs(y.p.y - p.y) < 32); if (v) { v.n += Number(x.r.n) || 0; v.l.push([k, x]); } else poses.push({ p, x, n: Number(x.r.n) || 0, l: [[k, x]] }); }
          const nomsVus = [];
          for (const y of poses) { for (const [, x] of y.l) { if (x === y.x) x.el.style.removeProperty('display'); else x.el.style.setProperty('display', 'none', 'important'); }
            const el = y.x.el; el.querySelector('.n-cp-n').textContent = String(y.n); el.setAttribute('aria-label', y.l.map(([, q]) => `${q.r.nom || ''} · ${q.r.n}`).join(', ')); el.setAttribute('data-cp-n', String(y.n)); el.setAttribute('data-cp-ensemble', y.l.map(([k]) => k).join(','));
            // Le nom de la ville sous le repère, seulement s'il ne recouvre ni un autre repère ni un autre nom.
            const court = [...new Set(y.l.map(([, q]) => q.r.court).filter(Boolean))], nom = court.length > 1 ? `${court[0]} +${court.length - 1}` : court[0] || '', large = nom.length * 6.6 + 8, b = { g: y.p.x - large / 2, d: y.p.x + large / 2, h: y.p.y + 14, b: y.p.y + 32 };
            const gene = (c) => b.g < c.d && b.d > c.g && b.h < c.b && b.b > c.h, L = carte.getContainer().clientWidth, H = carte.getContainer().clientHeight;
            const libre = nom && b.g > 2 && b.d < L - 2 && b.b < H && !nomsVus.some(gene) && !poses.some((z) => z !== y && gene({ g: z.p.x - 26, d: z.p.x + 26, h: z.p.y - 15, b: z.p.y + 15 }));
            el.querySelector('.n-cp-nom').textContent = libre ? nom : ''; if (libre) nomsVus.push(b); } };
        const cadre = (l, duree = 0) => { const x = l.map((q) => Number(q.lon)), y = l.map((q) => Number(q.lat)); let d = duree; try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) d = 0; } catch (_) {}
          carte.fitBounds([[Math.min(...x), Math.min(...y)], [Math.max(...x), Math.max(...y)]], { padding: typeof refs.current.marge === 'object' ? refs.current.marge : Number(refs.current.marge), maxZoom: l.length > 1 && duree ? 16 : 13.5, duration: d }); };
        const cadrer = (duree = 0) => cadre(refs.current.vers && refs.current.vers.length ? refs.current.vers : reperes, duree);
        // Une carte née trop petite (l'écran se posait) restait au zoom d'un pays : elle se recadre quand sa taille change, tant qu'on ne l'a pas bougée.
        let touchee = false; carte.on('dragstart', () => { touchee = true; }); carte.on('moveend', separer); carte.on('resize', () => { if (!touchee) cadrer(); separer(); });
        // Le fond écrit déjà ces villes : on y efface les noms que nos repères portent (jamais deux fois le même mot l'un sur l'autre).
        if (picto) { const plat = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\b(st|ste)\b/g, (x) => (x === 'st' ? 'saint' : 'sainte')).trim();
          const miens = new Set(reperes.map((r) => plat(r.court)).filter(Boolean)), effaces = new Set(), couches = (carte.getStyle().layers || []).filter((l) => /^place_/.test(l.id)).map((l) => ({ id: l.id, f: l.filter || null }));
          carte.on('idle', () => { try { let neuf = false; for (const x of carte.queryRenderedFeatures({ layers: couches.map((c) => c.id) })) for (const n of [x.properties && x.properties.name, x.properties && x.properties['name:fr']]) if (n && miens.has(plat(n)) && !effaces.has(n)) { effaces.add(n); neuf = true; }
            if (neuf) for (const c of couches) carte.setFilter(c.id, ['all', ...(c.f ? [c.f] : []), ['!', ['in', ['get', 'name'], ['literal', [...effaces]]]]]); } catch (_) { /* un fond sans noms */ } }); }
        cadrer(); separer(); doigt(carte, refs.current.fige);
        vue.current = { carte, cadrer };
        // La photo : au premier repos complet (toutes les tuiles là), cadrage d'ouverture intact. Lue PENDANT le dessin (le tampon WebGL est vidé après).
        if (picto) { const prendre = () => { if (fini) return; const t = carte.getContainer(), L = t.clientWidth, H = t.clientHeight;
          if (touchee || !refs.current.fige || L < 80 || H < 80) return;
          carte.once('render', () => { try { const src = photographier(carte.getCanvas(), L, H); if (!src || fini) return;
            const places = [...reps.current].filter(([, x]) => x.el.style.display !== 'none').map(([k, x]) => { const p = carte.project([Number(x.r.lon), Number(x.r.lat)]); return { cle: k, x: Math.round(p.x / L * 1000) / 10, y: Math.round(p.y / H * 1000) / 10, n: Number(x.el.getAttribute('data-cp-n')) || Number(x.r.n) || 0 }; }).filter((p) => p.x > 0 && p.x < 100 && p.y > 0 && p.y < 100);
            if (!places.length) return; derniereVue = { cle, src, places }; setPhoto(derniereVue); } catch (_) { /* pas de photo : la carte reste */ } });
          carte.triggerRepaint(); };
          carte.once('idle', prendre); }
        poser('dessine');
      } catch (_) { if (!fini) poser('echec'); try { if (carte) carte.remove(); } catch (__) {} carte = null; }
    })();
    return () => { fini = true; vue.current = null; try { if (carte) carte.remove(); } catch (_) {} carte = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);
  // Agrandie ou réduite : la carte reprend sa taille, se recadre, et ne se déplace au doigt que grande.
  React.useEffect(() => { const v = vue.current; if (!v) return; try { v.carte.resize(); v.cadrer(); doigt(v.carte, fige); } catch (_) {} }, [fige]);   // eslint-disable-line react-hooks/exhaustive-deps
  // L'hôte vise un autre groupe de points : la carte y va.
  React.useEffect(() => { const v = vue.current; if (v) { try { v.cadrer(320); } catch (_) {} } }, [cleVers]);
  // Le point qu'on regarde dans la liste : son repère se marque, la carte glisse vers lui.
  React.useEffect(() => { for (const [k, x] of reps.current) x.el.classList.toggle('is-actif', k === actif); const v = vue.current, x = reps.current.get(actif); if (!v || !x || reps.current.size < 2) return;
    // Déjà sous les yeux : il se marque, la carte ne bouge pas (sinon les autres points sortaient du cadre).
    try { const p = v.carte.project([Number(x.r.lon), Number(x.r.lat)]), c = v.carte.getContainer(); if (p.x > 20 && p.x < c.clientWidth - 20 && p.y > 14 && p.y < c.clientHeight - 14) return; } catch (_) {}
    try { let doux = true; try { doux = !window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {} v.carte.easeTo({ center: [Number(x.r.lon), Number(x.r.lat)], duration: doux ? 300 : 0 }); } catch (_) {} }, [actif, etat]);
  if (!reperes.length || etat === 'echec') return null;
  return (
    <div className="n-cp" data-cp={etat} data-cp-n={String(reperes.length)} role="region" aria-label={label}>
      {photo && photo.cle === cle ? <img className="n-cp-image" alt="" src={photo.src} data-cp-vue={photo.cle} data-cp-places={JSON.stringify(photo.places)}/> : null}
      <div className="n-cp-fond" ref={boite}/>
      {etat === 'dessine' ? (picto ? <details className="n-cp-attr n-cp-attr-pli"><summary aria-label={ATTRIBUTION_TEXTE}>i</summary><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">{ATTRIBUTION_TEXTE}</a></details> : <span className="n-cp-attr">{ATTRIBUTION_TEXTE}</span>) : null}
    </div>
  );
}

export default CartePoints;
