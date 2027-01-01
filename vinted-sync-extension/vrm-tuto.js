// vrm-tuto.js — LE TUTO À CÔTÉ DES OFFRES (26 déc.)
//
// Julien : « Ça prend un article qu'il a dans son catalogue, ça attribue un numéro automatiquement dès qu'il publie : animation de
// publication, hop, un numéro est tamponné sur l'article. Après, quand il est vendu […] hop, il est tamponné sur le bordereau. Et
// après, l'animation où tu relies avec l'achat. » Il s'affiche À CÔTÉ des offres (au-dessus, compact, sur téléphone).
//
// Ce fichier DESSINE et rien d'autre : aucun message au fond, aucune lecture chez Vinted, aucun rangement. Le numéro montré est un
// EXEMPLE écrit en dur, dit à l'écran : jamais un vrai numéro, jamais réservé. Le bordereau est dessiné ici, sans adresse ni code.
//
//   vrmTuto.sait(sujet)                      → ce sujet a-t-il un tuto ?
//   vrmTuto.monter(hote, sujet, article)     → true si monté ; article facultatif { id, titre, photo } (sinon une illustration)
//   vrmTuto.arreter()                        → tout s'arrête et l'hôte est rendu vide
//
// UNE scène, UNE horloge : chaque élément porte une seule piste (transform ou opacity) de la même durée, toutes lancées au même
// instant. Le contact du tampon, l'empreinte et le recul partagent donc exactement la même image. Mouvement réduit ⇒ l'état final.
// Ajouter un sujet : une entrée de SUJETS (scène, durée). Statistiques, Comptabilité et Acheteurs viendront avec leurs écrans.
(() => {
  'use strict';
  const G = typeof globalThis !== 'undefined' ? globalThis : window;
  if (G.vrmTuto) return;
  const T = (k) => (G.VRM_UI && G.VRM_UI.T ? G.VRM_UI.T(k) : k);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const NUMERO = '128';   // l'exemple, le même aux trois endroits
  // Arrivée · déplacement · frappe (elle accélère jusqu'au contact, comme une main) · retour.
  const E = { sort: 'cubic-bezier(.23,1,.32,1)', va: 'cubic-bezier(.77,0,.175,1)', frappe: 'cubic-bezier(.5,0,.9,.5)', lin: 'linear' };

  // Deux mises en page, en pixels de scène. `e` : l'empreinte (largeur, hauteur, retrait depuis le coin haut droit de l'objet).
  const FORMATS = {
    haut: { W: 460, H: 424, carte: [196, 256], achat: [424, 92], e: [88, 34, 9, 9], outil: 1,
      A: { depart: [132, 104, 1], ligne: [126, 76, 1.06], vendu: [18, 84, 1], fin: [18, 8, 1] }, B: [246, 84], monte: 76, C: [18, 320], bouton: [132, 376, 196], pas: 220, lien: [115, 264, 2, 56] },
    bas: { W: 356, H: 138, carte: [96, 130], achat: [96, 130], e: [56, 22, 5, 5], outil: .64,
      A: { depart: [130, 4, 1], ligne: [130, 4, 1], vendu: [130, 4, 1], fin: [130, 4, 1] }, B: [250, 4], monte: 0, C: [10, 4], bouton: [240, 50, 106], pas: 120, lien: [106, 66, 24, 2] },
  };

  const ICONE = '<svg viewBox="0 0 48 48" width="40%" height="40%" style="margin-top:12%" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M17 8 6 14l4 9 5-2v19h18V21l5 2 4-9-11-6c-1 4-4 6-7 6s-6-2-7-6Z"/></svg>';
  // L'empreinte : un cadre, un aplat, le numéro. L'encre a manqué par endroits et les bords tremblent : tout est tracé (aucun filtre,
  // qui coûterait des secondes au premier dessin) à partir d'une graine fixe, donc la même usure aux trois endroits.
  const hasard = (g) => () => { g = (g * 16807) % 2147483647; return g / 2147483647; };
  function bord(x, y, w, h, tremble, r) {   // un rectangle au bord irrégulier, coins à peine coupés
    const p = [], c = h * .07, pas = h * .16, v = () => (r() - .5) * 2 * tremble, ligne = (x1, y1, x2, y2) => { const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / pas)); for (let i = 0; i < n; i++) p.push(`${(x1 + (x2 - x1) * i / n + v()).toFixed(2)} ${(y1 + (y2 - y1) * i / n + v()).toFixed(2)}`); };
    ligne(x + c, y, x + w - c, y); ligne(x + w, y + c, x + w, y + h - c); ligne(x + w - c, y + h, x + c, y + h); ligne(x, y + h - c, x, y + c); return `M${p.join('L')}Z`;
  }
  const empreinte = ([w, h]) => {
    const r = hasard(4711), t = h * .012, e = h * .06, cadre = bord(0, 0, w, h, t, r) + bord(e, e, w - 2 * e, h - 2 * e, t, r), plein = bord(h * .13, h * .13, w - h * .26, h * .74, t, r); let trous = '';
    for (let i = 0; i < 95; i++) { const x = r() * w, y = r() * h, a = h * (.008 + r() * r() * .034); trous += `<ellipse cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" rx="${a.toFixed(2)}" ry="${(a * (.5 + r() * .7)).toFixed(2)}"/>`; }
    return `<svg class="emp" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" data-tuto-numero="${NUMERO}"><mask id="m" maskUnits="userSpaceOnUse" x="-2" y="-2" width="${w + 4}" height="${h + 4}"><rect x="-2" y="-2" width="${w + 4}" height="${h + 4}" fill="#fff"/><g fill="#000">${trous}</g></mask><g mask="url(#m)" fill="#5EC8CF"><path fill-rule="evenodd" d="${cadre}"/><path d="${plein}"/></g><text x="${w / 2}" y="${h / 2}" dy=".355em" text-anchor="middle" font-size="${h * .53}" font-weight="750" fill="#07191B">N° ${NUMERO}</text></svg>`;
  };
  // Le tampon, vu de face : pommeau, col, socle. Le socle couvre exactement l'empreinte, qui se pose dessous.
  const OUTIL = '<svg viewBox="0 0 108 132" width="108" height="132"><defs><linearGradient id="bois" x1="0" x2="1"><stop offset="0" stop-color="#2A2F36"/><stop offset=".32" stop-color="#565E68"/><stop offset=".6" stop-color="#343A42"/><stop offset="1" stop-color="#1A1D22"/></linearGradient><linearGradient id="socle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3B424B"/><stop offset=".12" stop-color="#2A2F36"/><stop offset="1" stop-color="#1B1F24"/></linearGradient></defs><g transform="translate(0 15.1) scale(1 .82)"><path d="M54 3c13 0 22 8 22 19 0 9-6 15-10 22-3 6-4 14-4 26H46c0-12-1-20-4-26-4-7-10-13-10-22C32 11 41 3 54 3Z" fill="url(#bois)" stroke="#4A515B" stroke-width="1"/><path d="M40 70h28l6 14H34Z" fill="url(#bois)" stroke="#4A515B" stroke-width="1"/></g><rect x="1.5" y="84" width="105" height="43" rx="3" fill="url(#socle)" stroke="#4F5762" stroke-width="1"/><rect x="2" y="122" width="104" height="5" rx="1.5" fill="#5EC8CF"/></svg>';
  // Un faux code-barres : des largeurs choisies pour l'œil, il ne code rien.
  const barres = () => { let x = 0, s = ''; const l = [3, 1, 2, 1, 1, 3, 1, 2, 4, 1, 1, 2, 3, 1, 1, 1, 2, 4, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 4, 1, 2, 1, 1, 3, 2, 1]; l.forEach((n, i) => { if (i % 2 === 0) s += `<rect x="${x}" width="${n}" height="30"/>`; x += n; }); return `<svg class="barres" viewBox="0 0 ${x} 30" preserveAspectRatio="none" fill="#14171B">${s}</svg>`; };

  const CSS = `:host{all:initial;display:block;width:100%;height:100%}*{box-sizing:border-box;margin:0}
.t{position:relative;display:grid;grid-template-rows:auto minmax(0,1fr) auto;width:100%;height:100%;overflow:hidden;background:#0B0B0D;color:#F4F5F7;font:400 14px/20px Inter,-apple-system,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.h{position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;height:52px;padding:0 16px 0 20px}
.ex{padding:3px 8px;border:1px solid rgba(255,255,255,.22);border-radius:4px;font-weight:600;font-size:12px;line-height:16px;color:#C9CED6;background:#0B0B0D}
.re{appearance:none;display:inline-flex;align-items:center;gap:7px;height:44px;padding:0 6px;border:0;background:none;color:#5EC8CF;font:600 14px/20px Inter,-apple-system,system-ui,sans-serif;cursor:pointer;opacity:0;pointer-events:none;transition:opacity 200ms ease,transform 140ms ease-out}
.t[data-fin="1"] .re{opacity:1;pointer-events:auto}.re:active{filter: brightness(.93)}.re:focus-visible{outline:2px solid #5EC8CF;outline-offset:-4px;border-radius:8px}.t[data-calme="1"] .re{display:none}
.z{position:relative;min-width:0;min-height:0}.s{position:absolute;left:50%;top:50%;transform-origin:0 0}
.s>*{position:absolute;left:0;top:0;transform-origin:0 0}
.b{padding:8px 24px 24px;text-align:center}.p{display:grid;place-items:center;min-height:56px}.p>*{grid-area:1/1;font-weight:650;font-size:20px;line-height:28px;letter-spacing:-.012em;text-wrap:balance;opacity:0}
.j{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;max-width:220px;margin:12px auto 0}.j i{display:block;height:2px;background:rgba(255,255,255,.14);overflow:hidden}.j b{display:block;height:100%;background:#5EC8CF;transform-origin:0 50%}
.o{position:relative;width:100%;height:100%;overflow:hidden;border-radius:6px;background:#17171A;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
.an{position:absolute;inset:0;border:1.5px solid #5EC8CF;border-radius:6px;opacity:0}
.f{position:relative;display:grid;place-items:center;overflow:hidden;background:#222328;color:#7C828C}.f img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.c .f{border-radius:6px 6px 0 0}.x{padding:10px 12px}.ti{height:52px;overflow:hidden;overflow-wrap:anywhere;font-weight:500;color:#F4F5F7}
.et{display:grid;margin-top:6px;font-weight:600;font-size:12.5px;line-height:18px}.et>span{grid-area:1/1;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.et svg,.et u{flex:0 0 auto}.et u{width:7px;height:7px;border-radius:50%;background:#5EC8CF}.et .gr{color:#A3A9B3}.et .gr u{background:#6B717B}
.emp{position:absolute;display:block;overflow:visible;transform-origin:50% 50%;font-family:Inter,-apple-system,system-ui,sans-serif;font-variant-numeric:tabular-nums}
.bt{display:grid;place-items:center;border-radius:6px;background:#5EC8CF;color:#07191B;font-weight:650;font-size:14px;transform-origin:50% 50%!important}
.fa{border-radius:6px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.09);background:#101013}.fa i{display:block;background:#17171A;border-radius:6px 6px 0 0}.fa b{display:block;height:7px;margin:14px 12px 0;border-radius:2px;background:#1E1F23}.fa b+b{width:46%;margin-top:9px}
.fe{overflow:hidden}.t[data-format="bas"] .pa{padding-top:9px}.fe .pa{position:relative;width:100%;height:100%;background:#F6F7F8;border-radius:2px;color:#14171B}.pa em{display:block;font-style:normal;font-weight:700;font-size:12px;line-height:16px}.pa hr{height:0;border:0;border-top:1px dashed #A9AFB7}.pa i{display:block;height:6px;border-radius:1px;background:#D3D7DC}.barres{display:block;width:100%;height:100%}
.fn{border-radius:3px;background:#2B3037;box-shadow:inset 0 0 0 1px #4A515B}
.ac{display:flex;align-items:center;gap:14px;padding:0 12px}.ac .f{flex:0 0 auto;border-radius:4px}.ac div.m b{display:block;font-weight:650;font-size:15px;line-height:20px}.ac div.m small{display:block;font-size:13px;line-height:18px;color:#5EC8CF}
.l{background:#5EC8CF}.pt{width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:#5EC8CF;transform-origin:50% 50%!important}
.ou{width:108px;height:132px}.om{width:108px;height:14px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.75),transparent)}
.lu{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.t[data-format="bas"] .h{position:absolute;left:0;right:0;top:0;height:44px;padding:0 6px 0 12px;pointer-events:none}.t[data-format="bas"] .ex{font-size:11.5px;line-height:15px;padding:2px 6px}.t[data-format="bas"]{grid-template-rows:minmax(0,1fr) auto;padding-top:36px}
.t[data-format="bas"] .b{padding:4px 12px 10px}.t[data-format="bas"] .p{min-height:20px}.t[data-format="bas"] .p>*{font-size:14px;line-height:20px;letter-spacing:0}.t[data-format="bas"] .j{margin-top:6px;max-width:160px}
.t[data-format="bas"] .c .x{display:grid;align-items:center;height:42px;padding:0 9px}.t[data-format="bas"] .et{margin:0;font-size:12px}.t[data-format="bas"] .ac{display:block;padding:0}.t[data-format="bas"] .ac .f{border-radius:6px 6px 0 0}.t[data-format="bas"] .ac .m{display:grid;align-items:center;height:42px;padding:0 9px}.t[data-format="bas"] .ac .m b{font-size:12px;line-height:18px}.t[data-format="bas"] .bt{font-size:13px}`;

  // ── Le sujet « stock » : le numéro, de la publication à l'achat relié. ────────────────────────────────────────────────────
  const COCHE = '<svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="#5EC8CF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 6.4 2.7 2.7L10 3.4"/></svg>';
  function dessinStock(nom, F, art) {
    const bas = nom === 'bas', [cw, ch] = F.carte, [aw, ah] = F.achat, ph = bas ? 88 : 158, vig = bas ? [96, 88] : [68, 68];
    const photo = (w, h) => `<span class="f" style="width:${w}px;height:${h}px">${ICONE}${art.src ? `<img src="${esc(art.src)}" alt="" decoding="async" referrerpolicy="no-referrer">` : ''}</span>`;
    const etat = `<div class="et"><span class="gr" data-e="brouillon"><u></u>${esc(T('tu_brouillon'))}</span><span data-e="ligne"><u></u>${esc(T('tu_en_ligne'))}</span><span data-e="vendu">${COCHE}${esc(T('tu_vendu'))}</span></div>`;
    const emp = (w) => `<span data-e="emp" style="position:absolute;left:${w - F.e[0] - F.e[2]}px;top:${F.e[3]}px;width:${F.e[0]}px;height:${F.e[1]}px">${empreinte(F.e)}</span>`;
    const fantome = `<i style="height:${ph}px"></i><b></b><b></b>`;
    const papier = bas
      ? `<i style="width:20px;margin-left:9px"></i><i style="width:14px;margin:5px 0 0 9px"></i><hr style="margin:15px 9px 11px"><div style="padding:0 9px;height:36px">${barres()}</div><em style="position:absolute;left:9px;bottom:10px;font-size:12px;line-height:18px">${esc(T('tu_bordereau_court'))}</em>`
      : `<em style="padding:14px 0 0 12px;max-width:100px">${esc(T('tu_bordereau_court'))}</em><i style="width:52px;margin:7px 0 0 12px"></i><hr style="margin:20px 12px 16px"><i style="width:112px;margin-left:12px"></i><i style="width:138px;margin:8px 0 0 12px"></i><i style="width:84px;margin:8px 0 0 12px"></i><hr style="margin:18px 12px 16px"><div style="padding:0 12px;height:58px">${barres()}</div><i style="width:96px;margin:9px auto 0"></i>`;
    return `<div data-e="fg" class="fa" style="width:${cw}px;height:${ch}px">${fantome}</div><div data-e="fd" class="fa" style="width:${cw}px;height:${ch}px">${fantome}</div>
<div data-e="bouton" class="bt" style="width:${F.bouton[2]}px;height:${bas ? 34 : 40}px">${esc(T('tu_publier'))}</div>
<div data-e="lien" class="l" style="width:${F.lien[2]}px;height:${F.lien[3]}px"></div>
<div data-e="achat" style="width:${aw}px;height:${ah}px"><div class="o ac">${photo(vig[0], vig[1])}<div class="m"><b>${esc(T('tu_achete'))}</b>${bas ? '' : `<small data-e="relie">${esc(T('tu_relie'))}</small>`}</div></div>${emp(aw)}</div>
<div data-e="carte" style="width:${cw}px;height:${ch}px"><span class="an" data-e="anneau"></span><div data-e="recul-a" style="width:100%;height:100%"><div class="o c">${photo(cw, ph)}<div class="x">${bas ? '' : `<p class="ti">${esc(art.titre)}</p>`}${etat}</div></div>${emp(cw)}</div></div>
<div data-e="feuille" class="fe" style="width:${cw}px;height:${ch}px"><div data-e="papier" style="width:100%;height:100%"><div data-e="recul-b" style="width:100%;height:100%"><div class="pa">${papier}${emp(cw)}</div></div></div></div>
<div data-e="fente" class="fn" style="width:${cw + (bas ? 12 : 20)}px;height:${bas ? 6 : 8}px"></div>
<div data-e="pt1" class="pt"></div><div data-e="pt2" class="pt"></div>
<div data-e="ombre" class="om"></div><div data-e="outil" class="ou">${OUTIL}</div>`;
  }
  function pistesStock(nom, F) {
    const bas = nom === 'bas', pos = ([x, y, s = 1]) => `translate(${x}px,${y}px) scale(${s})`, [cw, ch] = F.carte, P = [];
    const tr = (n, ...k) => P.push([n, 'transform', k]), op = (n, ...k) => P.push([n, 'opacity', k]);
    // 1 · Publier : le bouton s'enfonce, la carte rejoint les autres annonces.
    const bt = [F.bouton[0], F.bouton[1]];
    tr('bouton', [0, pos(bt)], [430, pos(bt), E.sort], [540, `translate(${F.bouton[0]}px,${F.bouton[1]}px) scale(.96)`, E.sort], [700, pos(bt)]);
    op('bouton', [0, 1], [620, 1, E.sort], [820, 0]);
    tr('carte', [0, pos(F.A.depart)], [660, pos(F.A.depart), E.va], [1260, pos(F.A.ligne)], [3560, pos(F.A.ligne), E.va], [4160, pos(F.A.vendu)], [6700, pos(F.A.vendu), E.va], [7240, pos(F.A.fin)]);
    const [lx, ly, ls] = F.A.ligne, fy = ly + ch * (ls - 1) / 2;
    [['fg', -1], ['fd', 1]].forEach(([n, s], i) => { const cx = lx + cw * (ls - 1) / 2 + s * (F.pas + cw * (ls - 1) / 2); tr(n, [0, pos([cx + s * 22, fy])], [760 + i * 60, pos([cx + s * 22, fy]), E.sort], [1320 + i * 60, pos([cx, fy])]); op(n, [0, 0], [760 + i * 60, 0, E.sort], [1200 + i * 60, 1], [3480, 1, E.sort], [3680, 0]); });
    tr('anneau', [0, 'scale(1)'], [1240, 'scale(1)', E.sort], [1860, bas ? 'scale(1.1)' : 'scale(1.12)']); op('anneau', [0, 0], [1239, 0], [1240, .9, E.sort], [1860, 0]);
    const vie = (n, a, b) => op(n, ...(a ? [[0, 0], [a, 0, E.sort], [a + 160, 1]] : [[0, 1]]), ...(b ? [[b, 1, E.sort], [b + 120, 0]] : []));
    vie('brouillon', 0, 1080); vie('ligne', 1200, 4140); vie('vendu', 4260);
    // 2 et 3 · Le tampon : il arrive, prend son élan, frappe, tient, repart. `C` : l'instant du contact, le même pour l'empreinte et le recul.
    const k = F.outil, [ew, eh, er, et] = F.e, C1 = 2620, C2 = 6080;
    const cible = (x, y, s) => [x + s * (cw - er - ew / 2) - 54 * k * s, y + s * (et + eh / 2) - 105.5 * k * s, k * s];
    const c1 = cible(...F.A.ligne), c2 = cible(...F.B, 1), t = ([x, y, s], dx, dy, m = 1, r = -4) => `translate(${x + dx * k}px,${y + dy * k}px) rotate(${r}deg) scale(${s * m})`;
    const coup = (c, C) => [[C - 620, t(c, 46, -92, 1.06, 5), E.sort], [C - 210, t(c, 0, -34, 1.03, -2), E.sort], [C - 110, t(c, 0, -40, 1.035, -2), E.frappe], [C, t(c, 0, 0)], [C + 110, t(c, 0, 0), E.sort], [C + 520, t(c, 26, -88, 1.05, 3)]];
    tr('outil', [0, t(c1, 46, -92, 1.06, 5)], ...coup(c1, C1), [C1 + 521, t(c2, 46, -92, 1.06, 5)], ...coup(c2, C2));
    const vu = (C) => [[C - 620, 0, E.sort], [C - 430, 1], [C + 190, 1, E.sort], [C + 420, 0]]; op('outil', [0, 0], ...vu(C1), ...vu(C2));
    const om = (c, dy, m) => `translate(${c[0]}px,${c[1] + (118 + dy) * k}px) scale(${c[2] * m},${c[2]})`;
    tr('ombre', [0, om(c1, 14, 1.2)], [C1 - 110, om(c1, 14, 1.2), E.frappe], [C1, om(c1, 2, 1)], [C1 + 110, om(c1, 2, 1), E.sort], [C1 + 420, om(c1, 14, 1.25)], [C1 + 521, om(c2, 14, 1.2)], [C2 - 110, om(c2, 14, 1.2), E.frappe], [C2, om(c2, 2, 1)], [C2 + 110, om(c2, 2, 1), E.sort], [C2 + 420, om(c2, 14, 1.25)]);
    const omb = (C) => [[C - 500, 0, E.sort], [C - 210, .4], [C - 110, .4, E.frappe], [C, 1], [C + 110, 1, E.sort], [C + 330, 0]]; op('ombre', [0, 0], ...omb(C1), ...omb(C2));
    const recul = (n, C) => tr(n, [0, 'none'], [C - 1, 'scale(1)'], [C, 'scale(1)', E.sort], [C + 50, 'scale(.982)'], [C + 110, 'scale(.982)', E.sort], [C + 290, 'scale(1.004)', E.sort], [C + 420, 'scale(1)']);
    recul('recul-a', C1); recul('recul-b', C2);
    op('emp-a', [0, 0], [C1, 0], [C1, 1]); op('emp-b', [0, 0], [C2, 0], [C2, 1]);
    // 3 · Vendu : le bordereau sort de la fente en trois poussées.
    const [bx, by] = F.B, d = bas ? 6 : 10; tr('feuille', [0, pos([bx, by])], [6700, pos([bx, by]), E.va], [7240, pos([bx, by - F.monte])]);
    tr('papier', [0, 'translateY(-101%)'], [4420, 'translateY(-101%)', E.sort], [4760, 'translateY(-66%)'], [4840, 'translateY(-66%)', E.sort], [5160, 'translateY(-30%)'], [5240, 'translateY(-30%)', E.sort], [5560, 'translateY(0%)']);
    op('feuille', [0, 0], [4400, 0], [4400, 1]);
    tr('fente', [0, pos([bx - d, by - (bas ? 3 : 4)])]); op('fente', [0, 0], [4180, 0, E.sort], [4380, 1], [5580, 1, E.sort], [5780, 0]);
    // 4 · L'achat arrive, le trait monte jusqu'à la vente, le numéro s'y pose à l'instant où il la touche.
    const L = 7660, [x4, y4] = F.C, [tx, ty, tw, th] = F.lien, saut = bas ? [x4 - 12, y4] : [x4, y4 + 22];
    tr('achat', [0, pos(saut)], [6880, pos(saut), E.sort], [7300, pos([x4, y4])]); op('achat', [0, 0], [6880, 0, E.sort], [7140, 1]);
    const pose = (sx, sy) => `translate(${tx}px,${ty}px) scale(${sx},${sy})`;
    if (bas) tr('lien', [0, pose(.001, 1)], [7360, pose(.001, 1), E.va], [L, pose(1, 1)]);
    else tr('lien', [0, `translate(${tx}px,${ty + th}px) scale(1,.001)`], [7360, `translate(${tx}px,${ty + th}px) scale(1,.001)`, E.va], [L, `translate(${tx}px,${ty}px) scale(1,1)`]);
    op('lien', [0, 0], [7360, 0], [7361, 1]);
    const a = bas ? [tx, ty + 1] : [tx + 1, ty + th], b = bas ? [tx + tw, ty + 1] : [tx + 1, ty];
    [['pt1', a, 7280], ['pt2', b, L]].forEach(([n, p, q]) => { tr(n, [0, pos([...p, .6])], [q, pos([...p, .6]), E.sort], [q + 200, pos(p)]); op(n, [0, 0], [q, 0, E.sort], [q + 100, 1]); });
    op('emp-c', [0, 0], [L, 0, E.sort], [L + 140, 1]); if (!bas) op('relie', [0, 0], [L + 60, 0, E.sort], [L + 260, 1]);
    // Les trois numéros répondent ensemble, une fois : c'est le même.
    ['emp-a', 'emp-b', 'emp-c'].forEach((n) => tr(n + '-t', [0, 'rotate(-4deg)'], [L, `rotate(-4deg) scale(${n === 'emp-c' ? 1.12 : 1})`, E.sort], ...(n === 'emp-c' ? [[L + 180, 'rotate(-4deg)']] : []), [8000, 'rotate(-4deg) scale(1)', E.sort], [8160, 'rotate(-4deg) scale(1.09)', E.sort], [8480, 'rotate(-4deg) scale(1)']));
    return P;
  }
  // Un sujet = ses phrases avec leur début, sa durée, son dessin, ses pistes.
  const SUJETS = {
    stock: { duree: 9100, phrases: [['tu_s_publie', 0], ['tu_s_numero', 1900], ['tu_s_vendu', 3560], ['tu_s_achat', 6760], ['tu_s_fin', 8560]], dessin: dessinStock, pistes: pistesStock },
  };

  let cours = null;   // le tuto monté : un seul à la fois

  // Le titre entier, plus petit s'il est long ; jamais de points de suspension tant qu'il tient à 10 px.
  function ajuster(p) { if (!p) return; for (let c = 14; c >= 10; c -= .5) { p.style.fontSize = c + 'px'; p.style.lineHeight = Math.min(18, Math.round(c * 1.3)) + 'px'; if (p.scrollHeight <= p.clientHeight + 1) return; } p.style.cssText += ';display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4'; }

  function construire(c, nom) {
    const depuis = c.anims.length ? Number(c.anims[0].currentTime) || 0 : 0, S = c.S, F = FORMATS[nom];
    c.anims.forEach((a) => a.cancel()); c.anims = []; c.nom = nom; c.F = F;
    const calme = c.calme;
    c.racine.innerHTML = `<style>${CSS}</style><section class="t" data-tuto-scene="${c.sujet}" data-format="${nom}" data-calme="${calme ? 1 : 0}" data-fin="0">
      <p class="lu">${esc(T('tu_exemple'))}. ${S.phrases.map(([k]) => esc(T(k))).join(' ')}</p>
      <header class="h"><span class="ex" data-tuto-exemple>${esc(T('tu_exemple'))}</span><button type="button" class="re" data-tuto-revoir tabindex="-1"><svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 8a5.5 5.5 0 1 0 1.8-4.1L2.5 5.6M2.5 2.4v3.2h3.2"/></svg>${esc(T('tu_revoir'))}</button></header>
      <div class="z" aria-hidden="true"><div class="s" style="width:${F.W}px;height:${F.H}px">${S.dessin(nom, F, c.art)}</div></div>
      <div class="b" aria-hidden="true"><div class="p">${S.phrases.map(([k], i) => `<span data-tuto-phrase="${i + 1}">${esc(T(k))}</span>`).join('')}</div><div class="j">${S.phrases.slice(0, -1).map(() => '<i><b></b></i>').join('')}</div></div></section>`;
    const r = c.racine, el = {}; c.t = r.querySelector('.t'); c.s = r.querySelector('.s');
    r.querySelectorAll('[data-e]').forEach((x) => { const n = x.dataset.e; if (n !== 'emp') el[n] = x; });
    [['a', 'carte'], ['b', 'feuille'], ['c', 'achat']].forEach(([l, o]) => { const e = el[o] && el[o].querySelector('[data-e="emp"]'); if (e) { el['emp-' + l] = e; el['emp-' + l + '-t'] = e.firstElementChild; } });
    // Le recul part du point d'impact : l'objet s'enfonce sous le tampon, l'empreinte ne bouge pas.
    ['recul-a', 'recul-b'].forEach((n) => { if (el[n]) el[n].style.transformOrigin = `${F.carte[0] - F.e[2] - F.e[0] / 2}px ${F.e[3] + F.e[1] / 2}px`; });
    if (el.anneau) el.anneau.style.transformOrigin = '50% 50%';
    r.querySelectorAll('img').forEach((i) => i.addEventListener('error', () => i.remove(), { once: true }));
    placer(c); ajuster(r.querySelector('.ti'));
    const D = S.duree, joue = (x, prop, k) => { const im = k.map(([t, v, e]) => ({ offset: t / D, [prop]: v, easing: e || 'linear' })); if (im[0].offset > 0) im.unshift({ ...im[0], offset: 0 }); const z = im[im.length - 1]; if (z.offset < 1) im.push({ offset: 1, [prop]: z[prop], easing: 'linear' }); c.anims.push(x.animate(im, { duration: D, fill: 'both' })); };
    S.pistes(nom, F).forEach(([n, prop, k]) => { if (el[n]) joue(el[n], prop, k); });
    const ph = [...r.querySelectorAll('[data-tuto-phrase]')], seg = [...r.querySelectorAll('.j b')], fins = S.phrases.map((x, i) => (S.phrases[i + 1] || [0, D])[1]);
    ph.forEach((x, i) => { const a = S.phrases[i][1], b = i < ph.length - 1 ? fins[i] : 0; joue(x, 'opacity', [...(a ? [[0, 0], [a, 0, E.sort], [a + 200, 1]] : [[0, 1]]), ...(b ? [[b - 120, 1, E.sort], [b, 0]] : [])]); if (a) joue(x, 'transform', [[0, 'translateY(6px)'], [a, 'translateY(6px)', E.sort], [a + 260, 'none']]); });
    seg.forEach((x, i) => joue(x, 'transform', [[0, 'scaleX(0)'], [S.phrases[i][1], 'scaleX(0)'], [fins[i], 'scaleX(1)']]));
    const b = r.querySelector('[data-tuto-revoir]');
    const finir = () => { if (cours !== c) return; c.t.dataset.fin = '1'; b.tabIndex = 0; };
    b.addEventListener('click', () => { if (c.t.dataset.fin !== '1') return; c.t.dataset.fin = '0'; b.tabIndex = -1; c.anims.forEach((a) => { a.currentTime = 0; a.play(); }); });
    c.anims[0].addEventListener('finish', finir);
    c.anims.forEach((a) => { if (calme || depuis >= D) a.finish(); else { a.currentTime = depuis; if (document.hidden) a.pause(); } });
    if (calme || depuis >= D) finir();
  }
  function placer(c) {
    const z = c.s.parentElement, w = z.clientWidth, h = z.clientHeight, F = c.F, k = Math.max(.4, Math.min((w - 24) / F.W, h / F.H, 1.3));
    c.s.style.transform = `translate(${-F.W * k / 2}px,${-F.H * k / 2}px) scale(${k})`;
  }
  function arreter() {
    const c = cours; if (!c) return; cours = null;
    try { c.ro.disconnect(); } catch (_) {}
    document.removeEventListener('visibilitychange', c.vue);
    c.anims.forEach((a) => { try { a.cancel(); } catch (_) {} }); c.anims = [];
    c.boite.remove();
  }
  function monter(hote, sujet, article) {
    if (!hote || !sait(sujet)) return false;
    arreter();
    const a = article && typeof article === 'object' ? article : {}, src = /^(https:\/\/|data:image\/|blob:)/.test(String(a.photo || '')) ? String(a.photo) : '';
    const boite = document.createElement('div'); boite.setAttribute('data-tuto-boite', sujet); boite.style.cssText = 'display:block;width:100%;height:100%';
    const c = { sujet, S: SUJETS[sujet], boite, racine: boite.attachShadow({ mode: 'open' }), anims: [], nom: '', art: { titre: String(a.titre || '').trim() || T('tu_ton_article'), src } };
    try { c.calme = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { c.calme = false; }
    // Onglet caché : tout se met en pause, et reprend au même endroit.
    c.vue = () => { c.anims.forEach((x) => { if (document.hidden) { if (x.playState === 'running') x.pause(); } else if (x.playState === 'paused') x.play(); }); };
    document.addEventListener('visibilitychange', c.vue);
    hote.appendChild(boite); cours = c;
    const mesure = () => {
      if (cours !== c) return;
      if (!hote.isConnected || !boite.isConnected) { if (c.nom) arreter(); return; }
      const w = boite.clientWidth, h = boite.clientHeight; if (w < 40 || h < 40) return;
      const nom = h < 330 ? 'bas' : 'haut';
      if (nom !== c.nom) construire(c, nom); else { placer(c); }
    };
    c.ro = new ResizeObserver(mesure); c.ro.observe(boite);
    mesure();
    return true;
  }
  const sait = (sujet) => Object.prototype.hasOwnProperty.call(SUJETS, String(sujet || ''));
  G.vrmTuto = Object.freeze({ sait, monter, arreter, sujets: () => Object.keys(SUJETS) });
})();
