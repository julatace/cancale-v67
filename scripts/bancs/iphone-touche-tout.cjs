// ════════════════════════════════════════════════════════════════════════════
// BANC : TOUTE L'APP SOUS LE DOIGT (1er janv. 2027, v20-iphone)
//        npm run build && NAVIGATEUR=webkit node scripts/bancs/iphone-touche-tout.cjs
// ════════════════════════════════════════════════════════════════════════════
// Un robot touche chaque bouton visible de chaque écran (390 × 844 tactile, zones sûres d'iPhone 59/34 pour de vrai : les
// `env(safe-area-inset-*)` du build servi sont remplacés, réglage « comme Julien », données INVENTÉES). Chaque feuille
// ouverte est jugée puis fermée des TROIS façons (croix, glisser vers le bas, retour) :
//  F1 elle tient dans l'écran, sous l'encoche ;  F2 une sortie visible, touchable, ≥ 44 pt ;  F3 croix, F4 glisser, F5 retour la ferment ;
//  F11 tirée vers le bas depuis son contenu (liste en haut), elle se ferme aussi, comme sur iPhone ;
//  F6 rien ne déborde de côté ;  F7 aucun champ sous 16 px (Safari zoome) ;  F8 aucun texte coupé net ;
//  F9 défilée jusqu'en bas, son dernier bouton est entier, au-dessus de la zone sûre ;  F10 chaque contrôle et la feuille ont un nom (lecteur d'écran) ;
//  E1 l'écran ne déborde pas ;  E2 défilé jusqu'en bas, son dernier bouton n'est pas sous la barre ;  E3 champs ≥ 16 px ;
//  L1 la loupe : le champ, « Fermer » et les résultats sous l'encoche, rien devant ;  E4 aucun texte coupé net ;  E5 chaque contrôle a un nom ;  E6 aucune erreur de page ;  E7 cibles ≥ 44 pt ;  E8 en sombre, aucune carte restée blanche.
// Jugé sur des positions, jamais sur un libellé.
// Connus et voulus : la miniature d'un bordereau (.vrm-ab-papier) ; la pile d'un point relais (`.apt-bord`) laisse dépasser la carte du dessous ; une colonne du graphe des tailles est étroite. ECRANS=journee,ventes · LANGUE=de · TEXTE=tresGrand · BOUTONS=40 · SHOTS=dossier ·
// FICHIER=rapport.json · BANC_DIST=<autre build> · BASE=volume · ETAT=clair|vide|un|panne|coupe · VUES=0 (écrans seuls).
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
// Le build servi, avec les zones sûres d'un iPhone à encoche (aucun moteur de banc ne sait les simuler).
const DIST0 = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const COPIE = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-ios-'));
const ZONES = { top: '59px', bottom: '34px', left: '0px', right: '0px' };
const copier = (de, vers) => { fs.mkdirSync(vers, { recursive: true }); for (const f of fs.readdirSync(de, { withFileTypes: true })) { const a = path.join(de, f.name), b = path.join(vers, f.name);
  if (f.isDirectory()) copier(a, b); else if (/\.(css|js|html)$/.test(f.name)) { const t = fs.readFileSync(a, 'utf8'); if (t.includes('safe-area-inset-')) fs.writeFileSync(b, t.replace(/env\(\s*safe-area-inset-(top|bottom|left|right)[^)]*\)/g, (_, c) => ZONES[c])); else fs.symlinkSync(path.resolve(a), b); } else fs.symlinkSync(path.resolve(a), b); } };
copier(DIST0, COPIE); process.env.BANC_DIST = COPIE;
process.on('exit', () => { try { fs.rmSync(COPIE, { recursive: true, force: true }); } catch (_) {} });
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs'), J = require('./_comme-julien.cjs');
const { DEFAUTS, BOUTONS } = require('./outils/_defauts-ecran.cjs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer, NAVIGATEUR } = require('./_navigateur.cjs');
const E = process.env, SHOTS = E.SHOTS || ''; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const TOUS = 'journee,ventes,annonces,achats,messages,favoris,garage,argent,dashboard,argent_declarer,invoices,settings,menu,plat_vinted,plat_ebay,vintedaccounts,extension,emails,litiges,semaine,automatisations,parrainage,communaute,connexions,republier,cloud,masques,ia,adistance,etiquetage,premierspas,messites,trancher,organisation';
const ECRANS = (E.ECRANS || TOUS).split(','), MAXB = Number(E.BOUTONS || 40), LANGUE = E.LANGUE || 'fr', TEXTE = E.TEXTE || '';
const SANS_VUES = E.VUES === '0';
let ok = 0; const rouges = []; const mesures = {};
const dit = (bon, regle, ou, det) => { if (bon) { ok++; return; } const l = { regle, ou, det: det === undefined ? '' : (typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 700) }; if (rouges.some((r) => r.regle === regle && r.ou === ou && r.det === l.det)) return; rouges.push(l); console.log(`❌ ${regle} ${ou}${l.det ? ' — ' + l.det : ''}`); };

// ── DANS la page ──
const OUTILS = () => {
  const VOILES = '[role="dialog"], .n-poussee, .vrm-chat-overlay, .vrm-fp';
  const vu = (e) => { if (!e || !e.getClientRects().length) return false; for (let d = e.parentElement && e.parentElement.closest('details:not([open])'); d; d = d.parentElement && d.parentElement.closest('details:not([open])')) if (!(e.closest('summary') && e.closest('summary').parentElement === d)) return false; const s = getComputedStyle(e); if (s.visibility === 'hidden' || Number(s.opacity) < 0.05) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
  // La couche du dessus : celle qu'on touche au milieu de l'écran.
  const couches = () => [...document.querySelectorAll(VOILES)].filter((e) => vu(e) && e.getBoundingClientRect().height > 90 && e.getAttribute('aria-modal') !== 'false' && !e.closest('[data-copie-ecran],[inert]') && ![...e.querySelectorAll(VOILES)].some(vu));
  const T = (window.__t = { vu, couches });
  T.dessus = () => { const c = couches(); return c[c.length - 1] || null; };
  T.nom = (e) => { const id = e.getAttribute('aria-labelledby'); const t = id ? id.split(/\s+/).map((i) => (document.getElementById(i) || {}).textContent || '').join(' ') : e.getAttribute('aria-label') || ''; return t.replace(/\s+/g, ' ').trim(); };
  T.cle = (e) => { const d = Object.keys(e.dataset).filter((k) => !/^(nEtat|nDetente|feuille|feuilleGeste)$/.test(k)).slice(0, 2).join(','); return `${T.nom(e).replace(/\d+/g, '#').slice(0, 34)}|${String(e.className).split(/\s+/).slice(0, 2).join('.')}${d ? '|' + d : ''}`; };
  // La sortie : une croix, « Fermer », « Annuler », « Retour », ou le geste nommé par le composant.
  const SORTIE = '[data-feuille-croix], .n-feuille-croix, .n-feuille-terminer, .vrm-fs-croix, .n-barre-retour, .vrm-chat-back, [data-vn-v4-retour]';
  T.sortie = (f) => { const c = [...f.querySelectorAll(SORTIE)].filter(vu)[0]; if (c) return c; const g = [...f.querySelectorAll('button,a[href]')].filter(vu).find((b) => { const r = b.getBoundingClientRect(); return r.left < 40 && r.top < 130 && r.top > 40 && (b.querySelector('svg') || (b.textContent || '').trim().length < 14); }); if (g) return g; return [...f.querySelectorAll('button,[role="button"]')].filter(vu).find((b) => /^(×|✕|fermer|close|cerrar|chiudi|schlie|annuler|cancel|abbrech|annulla|retour|back|zur[uü]ck|volver|indietro|plus tard|ok|terminé|compris)/i.test((b.getAttribute('aria-label') || b.textContent || '').trim())) || null; };
  // La cible réelle (un ::after peut l'agrandir) : la largeur où le doigt trouve encore ce bouton, prise au centre.
  T.cible = (b) => { const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; const a = (px, py) => { const h = document.elementFromPoint(px, py); return !!h && (h === b || b.contains(h) || (h.tagName === 'LABEL' && h.contains(b))); }; if (!a(x, y)) return { ok: false, par: (() => { const h = document.elementFromPoint(x, y); return h ? h.tagName + '.' + String(h.className.baseVal ?? h.className).slice(0, 40) : 'rien'; })() }; let w = 0, h = 0; for (let d = 0; d <= 40; d++) { if (a(x - d, y)) w++; else break; } for (let d = 1; d <= 40; d++) { if (a(x + d, y)) w++; else break; } for (let d = 0; d <= 40; d++) { if (a(x, y - d)) h++; else break; } for (let d = 1; d <= 40; d++) { if (a(x, y + d)) h++; else break; } return { ok: true, w, h }; };
  T.sansNom = (z) => [...z.querySelectorAll('button,a[href],[role="button"],[role="switch"],[role="tab"],input:not([type="hidden"]),select,textarea')].filter(vu).filter((e) => { if (e.closest('[aria-hidden="true"]')) return false; if (T.nom(e)) return false; /* (content-visibility) hors de l'écran, `innerText` est vide : son texte du document fait foi */ { const r = e.getBoundingClientRect(); if ((r.top > innerHeight - 90 || r.bottom < 0 || (e.checkVisibility && !e.checkVisibility({ contentVisibilityAuto: true }))) && (e.textContent || '').trim()) return false; } if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)) return !(e.labels && e.labels.length && [...e.labels].some((l) => l.textContent.trim() || l.getAttribute('aria-label'))) && !e.title && !e.placeholder; const t = (e.innerText || '').trim() || e.title || [...e.querySelectorAll('img[alt],[aria-label],svg title')].map((x) => x.getAttribute('alt') || x.getAttribute('aria-label') || x.textContent).join(''); return !t.trim(); }).map((e) => e.outerHTML.slice(0, 120)).slice(0, 4);
  T.champs = (z) => [...z.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="file"]):not([type="hidden"]):not([type="color"]),textarea,select')].filter(vu).filter((e) => { const k = (() => { let q = 1; for (let p = e; p; p = p.parentElement) q *= Number(getComputedStyle(p).zoom) || 1; return q; })(); return parseFloat(getComputedStyle(e).fontSize) * Math.max(1, k) < 15.9; }).map((e) => `${e.className || e.name || e.type} ${getComputedStyle(e).fontSize}`.slice(0, 80)).slice(0, 4);
  T.deborde = (z) => { const o = []; for (const e of z.querySelectorAll('button,p,span,h1,h2,h3,div,input,section,li')) { if (!vu(e)) continue; const r = e.getBoundingClientRect(); if (r.right <= innerWidth + 1.5 && r.left >= -1.5) continue; let roule = false; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/auto|scroll|hidden|clip/.test(s.overflowX)) { roule = true; break; } } if (!roule) o.push(`${e.tagName}.${String(e.className).slice(0, 40)} ${Math.round(r.left)}…${Math.round(r.right)}`); if (o.length > 3) break; } return o; };
  T.defileur = (z) => [z, ...z.querySelectorAll('*')].filter((e) => { const s = getComputedStyle(e); return /auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 8 && e.clientHeight > 120 && vu(e); }).sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0] || null;
  // En mode sombre, une carte restée BLANCHE (un QR, une image ou un champ de code le sont exprès).
  T.blancs = (z) => { if (document.documentElement.dataset.theme !== 'dark') return []; const o = []; for (const e of z.querySelectorAll('div,section,button:not([aria-pressed="true"]):not([aria-checked="true"]),li,article,a,label')) { const r = e.getBoundingClientRect(); if (r.width < 110 || r.height < 36 || r.bottom < 60 || r.top > innerHeight - 90 || !vu(e)) continue; const m = (getComputedStyle(e).backgroundColor.match(/[\d.]+/g) || []).map(Number); if (m.length < 3 || (m.length > 3 && m[3] < 0.6) || (m[0] + m[1] + m[2]) / 3 < 225) continue; if (e.querySelector('img,canvas,svg[data-qr],svg[width="100%"]') || e.closest('[data-feuille-lumineuse],[class*="qr"],[class*="code"],[class*="affiche"]')) continue; o.push(`${e.tagName}.${String(e.className).slice(0, 40)}`); } return o.slice(0, 4); };
  // Défilé jusqu'en bas : le dernier bouton est-il entier et touchable, au-dessus de `bas` ?
  T.dernier = (z, bas) => { const L = [...z.querySelectorAll('button,a[href],input,textarea,select,[role="button"]')].filter(vu).filter((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return !e.closest('[aria-hidden="true"]') && r.top < innerHeight + 200 && !e.disabled && s.pointerEvents !== 'none' && r.left < innerWidth && r.right > 0; }); if (!L.length) return null; L.sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom);
    // Un geste caché SOUS sa propre rangée (« Baisser », révélé en glissant) n'est pas recouvert : on juge le suivant.
    const sous = (e) => { const r = e.getBoundingClientRect(), y = r.top + r.height / 2; if (r.bottom > bas || y > innerHeight) return false; const h = document.elementFromPoint(r.left + r.width / 2, y); if (!h || e === h || e.contains(h) || h.contains(e)) return false; for (let p = e.parentElement, k = 0; p && p !== z && k < 4; p = p.parentElement, k++) if (p.contains(h)) return true; return false; };
    const d = L.find((e) => !sous(e)) || L[0], r = d.getBoundingClientRect(), c = T.cible(d); return { bas: Math.round(r.bottom), ok: c.ok && r.bottom <= bas + 1, par: c.par, e: `${d.tagName}.${String(d.className).slice(0, 40)}`, t: (d.innerText || T.nom(d)).trim().slice(0, 30) }; };
};
const eteinte = async (pg, cle) => { for (let i = 0; i < 16; i++) { await pg.waitForTimeout(60); const c = await pg.evaluate(() => { const d = window.__t.dessus(); return d ? window.__t.cle(d) : ''; }); if (c !== cle) return true; } return false; };
const shot = async (pg, nom) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, nom.replace(/[^\w-]+/g, '_').slice(0, 90) + '.png') }).catch(() => {}); };
const calme = async (pg, ms = 4000) => { await pg.waitForFunction(() => { const m = document.querySelector('.vrm-main'); return m && ![...m.querySelectorAll('.vrm-sq-barre,.n-os:not(.vrm-fraicheur-os),[data-attente="cours"],.fe-app')].some((e) => e.getClientRects().length); }, null, { timeout: ms, polling: 150 }).catch(() => {}); await pg.waitForTimeout(350); };
const fermerTout = async (pg) => { for (let k = 0; k < 5; k++) { const r = await pg.evaluate(() => { const d = window.__t.dessus(); if (!d) return false; const s = window.__t.sortie(d); if (s) s.click(); else history.back(); return true; }).catch(() => false); if (!r) return true; await pg.waitForTimeout(380); } return !(await pg.evaluate(() => !!window.__t.dessus()).catch(() => false)); };
const aller = async (pg, tab) => { await fermerTout(pg); await pg.evaluate((u) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: u })), '?tab=' + tab); await pg.waitForTimeout(250); await calme(pg); };
// Le glisser : au doigt, depuis la tête de la feuille (événements pointeur, comme les composants les lisent).
const glisser = async (pg) => { const p = await pg.evaluate(() => { const d = window.__t.dessus(); if (!d) return null; const t = d.querySelector('[data-feuille-poignee], .n-feuille-poignee, [class*="poignee"]'); const r = (t && window.__t.vu(t) ? t : d).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + Math.min(10, r.height / 2), poignee: !!t }; }); if (!p) return null; await pg.mouse.move(p.x, p.y); await pg.mouse.down(); for (let i = 1; i <= 8; i++) { await pg.mouse.move(p.x, p.y + i * 45); await pg.waitForTimeout(12); } await pg.mouse.up(); return p; };

// Le doigt sur le CONTENU d'une feuille posée en bas, liste en haut : il la tire vers le bas (vrais événements tactiles).
const TIRER = async () => { const d = window.__t.dessus(); if (!d) return 'non'; const r = d.getBoundingClientRect(); if (r.top < 8 || r.bottom < innerHeight - 24 || r.width < innerWidth * 0.9) return 'non';
  let c = null, y = 0; for (y = r.top + 90; y < innerHeight - 60; y += 12) { const h = document.elementFromPoint(195, y); if (!h || !d.contains(h) || h.closest('canvas,.maplibregl-map,input,textarea,select,iframe,video,[draggable="true"]')) continue; let bon = true; for (let p = h; p; p = p.parentElement) { if (!/^(auto|manipulation|pan-y|pan-down)$/.test(getComputedStyle(p).touchAction || 'auto')) bon = false; if (p.scrollTop > 0) p.scrollTop = 0; if (p === d) break; } if (bon) { c = h; break; } }
  if (!c) return 'non'; if (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) document.activeElement.blur();
  const ev = (n, yy) => { const t = { identifier: 1, target: c, clientX: 195, clientY: yy, pageX: 195, pageY: yy }; const e = new Event(n, { bubbles: true, cancelable: true }); Object.defineProperty(e, 'touches', { value: n === 'touchend' ? [] : [t] }); Object.defineProperty(e, 'changedTouches', { value: [t] }); c.dispatchEvent(e); };
  ev('touchstart', y); for (let i = 1; i <= 12; i++) { ev('touchmove', y + i * 30); await new Promise((k) => setTimeout(k, 14)); } ev('touchend', y + 360); return '(' + c.tagName + '.' + String(c.className.baseVal ?? c.className).slice(0, 40) + ')'; };
const TIRER_A = async ({ x, y }) => { const c = document.elementFromPoint(x, y); if (!c) return; const ev = (n, yy) => { const t = { identifier: 1, target: c, clientX: x, clientY: yy, pageX: x, pageY: yy }, e = new Event(n, { bubbles: true, cancelable: true }); Object.defineProperty(e, 'touches', { value: n === 'touchend' ? [] : [t] }); Object.defineProperty(e, 'changedTouches', { value: [t] }); c.dispatchEvent(e); };
  ev('touchstart', y); for (let i = 1; i <= 12; i++) { ev('touchmove', y + i * 30); await new Promise((k) => setTimeout(k, 14)); } ev('touchend', y + 360); };
async function jugerFeuille(pg, ou, rouvrir, plein) {
  await pg.waitForTimeout(420); await calme(pg, 2500);
  const cle = await pg.evaluate(() => { const d = window.__t.dessus(); return d ? window.__t.cle(d) : ''; }); if (!cle) return;
  const ici = `${ou} › ${cle}`;
  await shot(pg, `${ou}-${cle}`);
  const m = await pg.evaluate(() => { const T = window.__t, d = T.dessus(), r = d.getBoundingClientRect(), s = T.sortie(d); return { haut: Math.round(r.top), bas: Math.round(r.bottom), g: Math.round(r.left), dr: Math.round(r.right), nom: T.nom(d) || (d.matches('[role="dialog"]') ? '' : 'page'), sortie: s ? { ...T.cible(s), t: (s.getAttribute('aria-label') || s.textContent || '').trim().slice(0, 20), y: Math.round(s.getBoundingClientRect().top) } : null, champs: T.champs(d), deborde: T.deborde(d), sansNom: T.sansNom(d) }; });
  dit(m.haut >= -1 && m.bas <= 845 && m.g >= -1 && m.dr <= 391, 'F1', ici, m.haut + '…' + m.bas);
  if (m.sortie) dit(m.sortie.ok && m.sortie.w >= 43 && m.sortie.h >= 43 && m.sortie.y >= 40, 'F2', ici, m.sortie); else dit(false, 'F2', ici, 'aucune sortie visible');
  dit(!m.deborde.length, 'F6', ici, m.deborde); dit(!m.champs.length, 'F7', ici, m.champs); dit(!!m.nom && !m.sansNom.length, 'F10', ici, { nom: m.nom, sansNom: m.sansNom });
  const def = (await pg.evaluate(DEFAUTS, { trou: 9999 })).filter((x) => /texte-coupe|pastille-coupee|textes-superposes/.test(x.quoi)); dit(!def.length, 'F8', ici, def.slice(0, 3));
  const fin = await pg.evaluate(async () => { const T = window.__t, d = T.dessus(), z = T.defileur(d); if (z) for (let i = 0, a = -1; i < 6 && a !== z.scrollHeight; i++) { a = z.scrollHeight; z.scrollTop = a; await new Promise((k) => setTimeout(k, 250)); } return T.dernier(d, innerHeight - 20); });
  if (fin) dit(fin.ok, 'F9', ici, fin);
  if (!plein) { await fermerTout(pg); return; }
  // Les trois sorties. Une page POUSSÉE se quitte par ‹ et le retour, pas en glissant vers le bas.
  const page = /n-poussee|vrm-chat|vrm-fp/.test(cle);
  const t = await pg.evaluate(() => { const s = window.__t.sortie(window.__t.dessus()); if (!s) return null; const r = s.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  if (t) { await pg.touchscreen.tap(t.x, t.y); const f = await eteinte(pg, cle); dit(f, 'F3', ici, 'la croix ne ferme pas'); if (!f) await fermerTout(pg); } else await fermerTout(pg);
  for (const [regle, geste] of page ? [['F5', 'retour']] : [['F4', 'glisser'], ['F5', 'retour'], ['F11', 'tirer']]) {
    await pg.waitForTimeout(250); if (!(await rouvrir())) continue; await pg.waitForTimeout(600);
    const c = await pg.evaluate(() => { const d = window.__t.dessus(); return d ? window.__t.cle(d) : ''; }); if (c !== cle) { await fermerTout(pg); continue; }
    if (geste === 'tirer') { const p = await pg.evaluate(TIRER); if (p !== 'non') dit(await eteinte(pg, cle), regle, ici, 'tirée depuis son contenu, elle ne se ferme pas ' + p); await fermerTout(pg); continue; }
    if (geste === 'glisser') { const p = await glisser(pg); let f = await eteinte(pg, cle); if (p && !f) { /* un doigt envoie aussi des événements tactiles, que la souris du banc n'a pas */ await pg.evaluate(TIRER_A, p); f = await eteinte(pg, cle); } if (p && p.poignee) dit(f, regle, ici, 'le glisser ne ferme pas'); /* sans poignée : F11 la tire par son contenu */ } else { await pg.evaluate(() => history.back()); dit(await eteinte(pg, cle), regle, ici, 'le retour ne ferme pas'); }
    await fermerTout(pg);
  }
}

async function ecran(pg, tab, vues, erreurs) {
  const n0 = erreurs.length; await aller(pg, tab);
  await shot(pg, `e-${tab}`);
  const haut = await pg.evaluate(() => { const T = window.__t, z = document.querySelector('.vrm-main'); return { deborde: T.deborde(z), page: document.documentElement.scrollWidth, champs: T.champs(document.body), sansNom: T.sansNom(document.body) }; });
  dit(!haut.deborde.length && haut.page <= 391, 'E1', tab, haut.deborde); dit(!haut.champs.length, 'E3', tab, haut.champs); dit(!haut.sansNom.length, 'E5', tab, haut.sansNom);
  // Une adresse qui ouvre une FEUILLE (« Alertes », « Cloud ») : c'est elle qu'on juge, l'écran dessous l'est à sa propre adresse.
  const posee = await pg.evaluate(() => { const d = window.__t.dessus(); return d && d.matches('[role="dialog"]') ? window.__t.cle(d) : ''; });
  if (posee) { mesures[tab] = { boutons: 1 }; if (!SANS_VUES && !vues.has(posee)) { vues.add(posee); await jugerFeuille(pg, tab, async () => { await aller(pg, tab); return pg.waitForFunction(() => !!window.__t.dessus(), null, { timeout: 3000 }).then(() => true, () => false); }, true); } await fermerTout(pg); return; }
  // Les boutons, relevés à chaque hauteur d'écran (6 au plus), sans doublon de forme : 3 rangées pareilles = une.
  const liste = [], formes = new Map(); let bas = null;
  for (let k = 0; k < 6; k++) {
    const def = (await pg.evaluate(DEFAUTS, { trou: 9999 })).filter((x) => /texte-coupe|pastille-coupee|textes-superposes/.test(x.quoi) && !/apt-bord|vrm-ab-papier/.test(x.par || '')); dit(!def.length, 'E4', tab, def.slice(0, 3));
    { const bl = await pg.evaluate(() => window.__t.blancs(document.querySelector('.vrm-main'))); dit(!bl.length, 'E8', tab, bl); } const B = await pg.evaluate(BOUTONS, { haut: 60, bas: 740 }); const y = await pg.evaluate(() => { const z = window.__t.defileur(document.querySelector('.vrm-main')); return z ? z.scrollTop : 0; });
    const petits = await pg.evaluate((ids) => ids.map((i) => { const e = document.querySelector(`[data-banc-b="${i}"]`); if (!e) return null; const q = e.getBoundingClientRect(); if (q.top < 110 || q.bottom > 690) return null; /* au bord, l'en-tête ou la barre la couvre en partie */ const c = window.__t.cible(e); if (/ro-col/.test(e.className)) return null; return c.ok && (c.w < 40 || c.h < 40) ? `${(e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 24)} ${c.w}×${c.h} .${String(e.className).slice(0, 40)}` : null; }).filter(Boolean), B.map((b) => b.id)); dit(!petits.length, 'E7', tab, petits.slice(0, 4));
    for (const b of B) { if (b.eteint || b.recouvert) continue; const f = b.cl + '|' + (b.lien || ''), c = formes.get(f) || 0; const cle = f + '|' + b.t; if (c >= 4 || formes.has(cle)) continue; formes.set(f, c + 1); formes.set(cle, 1); liste.push({ ...b, scroll: y }); }
    const fini = await pg.evaluate(() => { const z = window.__t.defileur(document.querySelector('.vrm-main')); if (!z) return true; const a = z.scrollTop; z.scrollTop += 560; return Math.abs(z.scrollTop - a) < 4; }); await pg.waitForTimeout(260); if (fini) break;
  }
  bas = await pg.evaluate(async () => { const T = window.__t, m = document.querySelector('.vrm-main'), z = T.defileur(m); if (z) { let a = -1, i = 0; for (; i < 8 && a !== z.scrollHeight; i++) { a = z.scrollHeight; z.scrollTop = a; await new Promise((k) => setTimeout(k, 350)); } if (a !== z.scrollHeight) return null; /* une liste qui se charge sans fin n'a pas de dernier bouton */ } const b = [...document.querySelectorAll('.n-barre-onglets, .vrm-bottom-nav, nav')].filter(T.vu).map((e) => e.getBoundingClientRect()).filter((r) => r.top > 600 && r.width > 200).sort((a, c) => a.top - c.top)[0]; const lim = b ? b.top : innerHeight - 20; const d = T.dernier(z || m, lim); return d ? { ...d, lim: Math.round(lim) } : null; });
  // Le contrôle vise la BARRE DU BAS : un dernier bouton remonté sous l'en-tête (écran presque sans bouton) n'est pas caché par elle.
  if (bas) dit(bas.ok || bas.bas < 200, 'E2', tab, bas); await shot(pg, `e-${tab}-bas`);
  // E9 : en bas d'une longue liste, l'écran est REMPLI (texte agrandi : la liste fenêtrée montait les mauvaises rangées, une seule visible sur 262).
  const vide = await pg.evaluate(() => { const g = [...document.querySelectorAll('[data-inv-grille]')].find((e) => { const r = e.getBoundingClientRect(); return r.top < 0 && r.bottom > 300; }); if (!g) return null;
    const r = g.getBoundingClientRect(), haut = 110, bas = Math.min(innerHeight - 90, r.bottom); const c = [...g.children].map((x) => x.getBoundingClientRect()).filter((x) => x.bottom > haut && x.top < bas);
    const plein = c.reduce((n, x) => n + Math.min(x.bottom, bas) - Math.max(x.top, haut), 0); return { ok: plein > (bas - haut) * 0.6, plein: Math.round(plein), place: Math.round(bas - haut), cases: c.length }; });
  if (vide) dit(vide.ok, 'E9', tab, vide);
  mesures[tab] = { boutons: liste.length };
  if (!SANS_VUES) for (const b of liste.slice(0, MAXB)) {
    const toucher = async () => { await aller(pg, tab); const p = await pg.evaluate(({ cl, t, scroll }) => { const z = window.__t.defileur(document.querySelector('.vrm-main')); if (z) z.scrollTop = scroll; const e = [...document.querySelectorAll('button,a[href],[role="button"],[role="tab"],[role="radio"],[role="switch"],summary')].filter(window.__t.vu).find((x) => String(x.getAttribute('class') || '').slice(0, 60) === cl && ((x.innerText || '').trim() || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 40) === t); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, b); if (!p || p.y < 0 || p.y > 844) return false; await pg.touchscreen.tap(p.x, p.y); for (let i = 0; i < 14; i++) { await pg.waitForTimeout(70); if (await pg.evaluate(() => !!window.__t.dessus())) return true; } return false; };
    let o = false; try { o = await toucher(); } catch (e) { continue; } if (!o) continue;
    await pg.waitForTimeout(300); const cle = await pg.evaluate(() => { const d = window.__t.dessus(); return d ? window.__t.cle(d) : ''; }); if (!cle || vues.has(cle)) { await fermerTout(pg); continue; }
    vues.add(cle); try { await jugerFeuille(pg, `${tab} « ${b.t.slice(0, 26)} »`, toucher, true); } catch (e) { console.log('   (épreuve interrompue : ' + String(e.message).slice(0, 120) + ')'); await fermerTout(pg); }
  }
  const neuves = erreurs.slice(n0).filter((x) => !/^ResizeObserver loop/.test(String(x)));   // avis de WebKit, pas une erreur de l'app (même règle que parcours-iphone)
  dit(!neuves.length, 'E6', tab, neuves.slice(0, 2));
}

// La loupe, sur un écran : le champ et « Fermer » se voient et se touchent sous l'encoche, avant et après la frappe, et « Fermer » ferme.
async function loupe(pg, tab) {
  await aller(pg, tab); await pg.evaluate(() => window.dispatchEvent(new Event('vrm:recherche-ouvrir')));
  const la = await pg.waitForSelector('[data-recherche-panneau]', { timeout: 6000 }).then(() => true, () => false); if (!la) return dit(false, 'L1', tab, 'la loupe ne s’ouvre pas');
  const voir = () => pg.evaluate(() => { const T = window.__t, i = document.querySelector('.vrm-hdr-recherche input'), f = document.querySelector('.vrm-hdr-recherche-fermer'), p = document.querySelector('[data-recherche-panneau]'); if (!i || !f || !p) return { ok: false, manque: true };
    const a = i.getBoundingClientRect(), c = T.cible(i), g = T.cible(f), h = p.getBoundingClientRect(); return { ok: c.ok && g.ok && g.h >= 43 && a.top >= 57 && h.top >= a.bottom - 1 && h.top < a.bottom + 40, champ: Math.round(a.top), panneau: Math.round(h.top), parChamp: c.par, parFermer: g.par, cFermer: g, cChamp: c, bas: Math.round(a.bottom) }; });
  await pg.waitForTimeout(500); const v = await voir(); dit(v.ok, 'L1', tab, v); await shot(pg, `l-${tab}`); if (v.manque) return;
  await pg.fill('.vrm-hdr-recherche input', 'Salomon').catch(() => {}); await pg.waitForTimeout(900); const w = await voir(); dit(w.ok, 'L1', tab + ' (une recherche)', w); await shot(pg, `l-${tab}-mot`);
  await pg.evaluate(() => { const f = document.querySelector('.vrm-hdr-recherche-fermer'); if (f) f.click(); }); await pg.waitForTimeout(400);
  dit(!(await pg.$('[data-recherche-panneau]')), 'L1', tab, '« Fermer » ne ferme pas la loupe');
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await lancer(PW, { executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const ls = { vrm_banc_vends: '1' }; if (TEXTE) ls.vrm_taille_texte = TEXTE;
  // ETAT : clair · vide (rien lu, aucun compte) · un (une seule ligne partout) · panne (la base répond 503) · coupe (la base lâche après l'ouverture).
  const ETAT = E.ETAT || ''; const b = E.BASE === 'volume' ? P.base() : ETAT ? J.base() : null;
  if (ETAT === 'vide') { b.rows = []; b.accounts = []; for (const k of Object.keys(b.main[0].data)) if (!/^vrm_/.test(k)) delete b.main[0].data[k]; }
  if (ETAT === 'un') { const un = (x) => (Array.isArray(x) ? (x.length > 1 && typeof x[0] === 'object' ? [un(x[0])] : x) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, un(v)])) : x); for (const r of b.rows) if (/^harvest_/.test(r.id)) r.data = un(r.data); }
  if (ETAT === 'panne') b.refuser = /rest\/v1/;
  const o = await J.ouvrir(P, nav, { W: 390, ls, b }); const pg = o.pg;
  await pg.addInitScript(OUTILS); await pg.addInitScript((l) => { try { localStorage.setItem('vrm_langue', l); } catch (_) {} window.open = () => null; }, LANGUE);
  if (ETAT === 'clair') await pg.addInitScript(() => { try { localStorage.setItem('vinted_dark', 'false'); } catch (_) {} });
  await pg.goto(`http://localhost:${P.PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' }); await P.pret(pg); await calme(pg); if (ETAT === 'coupe') b.refuser = /rest\/v1/;
  const vues = new Set();
  for (const t of ECRANS) { const t0 = Date.now(); try { await ecran(pg, t, vues, o.erreurs); if (/^(journee|ventes|annonces|garage|argent|messages|settings)$/.test(t)) await loupe(pg, t); } catch (e) { dit(false, 'X', t, String(e.message).slice(0, 200)); } console.log(`— ${t} : ${mesures[t] ? mesures[t].boutons : '?'} boutons, ${vues.size} feuilles vues, ${Math.round((Date.now() - t0) / 1000)} s`); }
  await nav.close(); P.srv.close();
  if (E.FICHIER) fs.writeFileSync(E.FICHIER, JSON.stringify({ rouges, vues: [...vues], ok }, null, 1));
  console.log(`\n${rouges.length ? '✗' : '✅'} banc iphone-touche-tout (${NAVIGATEUR}, ${LANGUE}${TEXTE ? ', ' + TEXTE : ''}) : ${ok} vert(s), ${rouges.length} rouge(s), ${vues.size} feuilles`);
  process.exit(rouges.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
