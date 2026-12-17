// ════════════════════════════════════════════════════════════════════════════
//  BANC « accompagnement-app » (17 déc.) — la couche d'accompagnement DANS l'app (récit : docs/passation/2026-12-17-accompagnement-app.md).
//  Base INVENTÉE (harnais `_ux-harnais.cjs` et `design-passe.cjs`, rien ne sort). Il MESURE (data-*, jamais un libellé) :
//   N  COMPTE NEUF, RIEN — « Premiers pas » porte « Tes premiers gestes » : prix d'achat et bordereau « attend », statut URSSAF
//      « à faire », AUCUN coché ; au téléphone, chaque onglet (Aujourd'hui, Annonces, Ventes, Achats, Argent) a son « ? » juste
//      après le grand titre, et le toucher ouvre la feuille d'aide de l'écran ; aucune astuce sur une liste vide.
//   P  EN PARTIE — statut choisi, un article sans prix, deux colis à poster : URSSAF coché, prix et bordereau « à faire ».
//   F  TOUT RÉGLÉ — les trois gestes faits : cochés ; « Premiers pas » et les astuces éteints (Paramètres → Aide) : sur Aujourd'hui
//      rien ne se montre (aucune carte), sur Annonces aucune astuce ; les deux interrupteurs sont là, à l'interrupteur partagé.
//   X  PAS SU — la base ne répond pas (503) : les trois gestes disent « pas su », jamais « à faire » ni « fait ».
//   A  L'ASTUCE — une liste d'annonces au doigt, compte neuf : l'astuce du glisser se montre UNE fois, avec la liste ; « OK » la
//      range ; rechargée, elle ne revient pas ; à l'ordinateur (souris) jamais.
//   T  LE TUTO « ÉCRAN D'ACCUEIL » (au téléphone) — iPhone Safari (iOS 18 : Partager en bas ; Safari 26 : « ⋯ puis Partager ») :
//      l'étape « Sur ton écran d'accueil » est à faire, son toucher ouvre la feuille (chargée à la demande) avec TROIS étapes
//      dessinées et la flèche vers le bas ; Chrome sur iPhone : « Ouvre vrm.center dans Safari » + « Copier le lien » ;
//      Android : « ⋮ puis Installer » ; ouverte depuis l'écran d'accueil (`navigator.standalone`) : l'étape est COCHÉE seule.
//      À l'ordinateur : pas d'étape.
//   I  À L'INSCRIPTION — iPhone Safari, compte d'une heure, parcours à son sommaire : le tuto s'ouvre UNE fois ; rechargé, plus ;
//      Chrome iPhone, Android, ordinateur : jamais.
//  Chaque fois : aucune erreur de page ; cibles touchées ≥ 44 px.
//  `BANC_DIST` (un autre build : avant/après), `LARGEURS=390,1512`, `THEMES=clair,sombre`, `PARTIES=N,P,F,X,A`, `SHOTS=<dossier>`.
//  `BANC_MUTATION=aide` cache le « ? » (N doit rougir) ; `astuce` cache l'astuce (A doit rougir) ; `tuto` cache le tuto (T rougit).
//  Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const H = require('./_ux-harnais.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (5400 + Math.floor(Math.random() * 400));
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const PARTIES = liste('PARTIES', 'N,P,F,X,A,T,I,C');
const MUTATION = process.env.BANC_MUTATION || '';
const CSS_MUTATION = { tuto: '[data-tuto-installer]{display:none!important}', aide: '[data-v3-aide]{display:none!important}', astuce: '[data-astuce]{display:none!important}' }[MUTATION] || '';
let ko = 0, ok = 0; const rouges = [];
const dit = (bon, quoi, det) => { if (bon) ok++; else { ko++; rouges.push(quoi); } console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const LIMITE = Number(process.env.BANC_LIMITE_PARTIE) || 400000;
const essaie = async (nom, f) => { try { await Promise.race([f(), new Promise((_, k) => setTimeout(() => k(new Error('partie trop longue')), LIMITE))]); } catch (e) { dit(false, nom + ' — le banc a pu jouer', String(e && e.message || e).slice(0, 300)); } };
const iso = H.iso;
const NEUF = () => new Date(Date.now() - 3600e3).toISOString();
const AIDES_OFF = (x = {}) => ({ v: 1, off: { visite: true, glossaire: true, conseil: true, ...x }, vues: {} });
const PLATEFORMES = { sites: ['vinted'], at: iso(0) };
const main = (extra = {}) => H.MAIN({ vrm_aides_accueil: AIDES_OFF(), vrm_plateformes_affichees: PLATEFORMES, vrm_parcours_nouveau: { etape: 'pret', fini: true, finiLe: iso(0), vues: [] }, ...extra });
const ABO = { ok: true, statut: 'trialing', finPeriode: new Date(Date.now() + 3 * 864e5).toISOString(), acces: true, configure: true };
const api = (u) => {
  if (/email-rattacher/.test(u) && /mode=preuves/.test(u)) return { body: { ok: true, cloisonnee: true, adresses: {} } };
  if (/\/api\/compte/.test(u) && /mode=abonnement/.test(u)) return { body: { ...ABO, proprietaire: false } };
  if (/mode=proprietaire/.test(u)) return { body: { ok: true, proprietaire: false } };
  return null;
};
const mut = async (pg) => { if (CSS_MUTATION) await pg.addInitScript((css) => { const f = () => { const s = document.createElement('style'); s.textContent = css; (document.head || document.documentElement).appendChild(s); }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', f); else f(); }, CSS_MUTATION); };
const gestes = (pg) => pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-pp-gestes] [data-pp-etape]')].map((r) => [r.getAttribute('data-pp-etape'), r.getAttribute('data-pp-etat')])));
const attendre = (pg, f, ms = 20000) => H.attendre(pg, f, ms);
const gestesLus = (pg) => attendre(pg, async () => { const g = await gestes(pg); return Object.keys(g).length === 3 && !Object.values(g).includes('lecture'); });

async function ouvrirH(nav, W, th, base, tab, extra = {}) {
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base, tab, creeLe: NEUF(), api, ...extra });
  await mut(o.pg);
  return o;
}

// ── N : compte neuf, rien ───────────────────────────────────────────────────
async function partieN(nav, W, th) {
  const v = `${W}-${th}`;
  { const o = await ouvrirH(nav, W, th, { lignes: [main()], comptes: [], panne: null }, 'premierspas');
    await gestesLus(o.pg);
    const g = await gestes(o.pg);
    dit(g.prix === 'attend' && g.bordereau === 'attend' && g.urssaf === 'afaire', `N1 ${v} rien : prix et bordereau « attend », URSSAF « à faire »`, g);
    dit(!Object.values(g).includes('fait'), `N2 ${v} rien reçu ⇒ aucun geste coché`, g);
    await capture(o.pg, `N-premiers-pas-${v}`);
    dit(!o.journal.erreurs.length, `N3 ${v} aucune erreur de page`, o.journal.erreurs);
    await o.pg.context().close(); }
  if (W >= 600) return;
  for (const [tab, cle] of [['journee', 'journee'], ['annonces', 'annonces'], ['ventes', 'ventes'], ['achats', 'achats'], ['compta', 'compta']]) {
    const o = await ouvrirH(nav, W, th, { lignes: [main()], comptes: [], panne: null }, tab);
    await attendre(o.pg, () => o.pg.evaluate(() => !!document.querySelector('[data-v3-tete] h1')), 20000);
    await o.pg.waitForTimeout(1500);
    const r = await o.pg.evaluate((cle) => {
      const b = document.querySelector(`[data-v3-aide] [data-aide-ouvrir="${cle}"]`);
      const vis = !!b && b.getBoundingClientRect().width > 0 && getComputedStyle(b).display !== 'none' && b.checkVisibility && b.checkVisibility({ checkVisibilityCSS: true });
      const r = b ? b.getBoundingClientRect() : null;
      const h1 = document.querySelector('[data-v3-tete] h1'), hr = h1 ? h1.getBoundingClientRect() : null;
      return { vis, w: r ? Math.round(r.width) : 0, h: r ? Math.round(r.height) : 0, apresTitre: !!(r && hr && r.left >= hr.right - 2 && Math.abs((r.top + r.bottom) / 2 - (hr.top + hr.bottom) / 2) < 14), astuce: !!document.querySelector('[data-astuce]') };
    }, cle);
    dit(r.vis && r.apresTitre, `N4 ${v} ${tab} : le « ? » juste après le grand titre`, r);
    dit(!r.vis || (r.w >= 44 && r.h >= 44), `N5 ${v} ${tab} : le « ? » se touche (≥ 44 px)`, r);
    dit(!r.astuce, `N6 ${v} ${tab} : aucune astuce sur un écran vide`, r);
    if (r.vis) {
      await o.pg.click(`[data-v3-aide] [data-aide-ouvrir="${cle}"]`);
      const ouvert = await attendre(o.pg, () => o.pg.evaluate((cle) => !!document.querySelector(`[data-aide-feuille="${cle}"]`), cle), 15000);
      dit(!!ouvert, `N7 ${v} ${tab} : le « ? » ouvre la feuille d'aide de l'écran`);
      await o.pg.waitForTimeout(600);
      await capture(o.pg, `N-aide-${tab}-${v}`);
    } else dit(false, `N7 ${v} ${tab} : le « ? » ouvre la feuille d'aide de l'écran`, 'pas de « ? »');
    dit(!o.journal.erreurs.length, `N8 ${v} ${tab} : aucune erreur de page`, o.journal.erreurs);
    await o.pg.context().close();
  }
}

// ── C : LA CARTE d'Aujourd'hui (revue de #2158) ─────────────────────────────────────────────────────────────────────
// Rien de coupé (« … ») à 390 ; les mêmes bords que le bandeau d'essai et le titre ; le bandeau sur UNE rangée ; la carte
// ENTIÈRE ouvre Premiers pas, qui dit le MÊME « N sur M » ; le bouton du robot sans flèche quand il reste dans VRM.
async function partieC(nav, W, th) {
  const v = `${W}-${th}`;
  if (W >= 600) return;
  const o = await ouvrirH(nav, W, th, { lignes: [main()], comptes: [], panne: null }, 'journee');
  await attendre(o.pg, () => o.pg.evaluate(() => !!document.querySelector('[data-pp-carte]')), 20000);
  await o.pg.waitForTimeout(800);
  const m = await o.pg.evaluate(() => {
    const c = document.querySelector('[data-pp-carte]'); if (!c) return null;
    const corps = c.querySelector('.n-groupe-carte') || c, rc = corps.getBoundingClientRect();
    const b = document.querySelector('[data-bandeau-abonnement]'), rb = b ? b.getBoundingClientRect() : null;
    const t = document.querySelector('[data-v3-tete] h1, .n-page-titre, h1'), rt = t ? t.getBoundingClientRect() : null;
    const coupes = [...c.querySelectorAll('.n-rangee-titre, .n-rangee-sous, .pp-carte-titre')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent);
    // La pilule « Gérer » sur UNE ligne (son texte ne passe pas à la ligne : « Gére / r »).
    const gp = document.querySelector('[data-bandeau-abo-gerer]'); let lignesG = null;
    if (gp) { const rg = document.createRange(); rg.selectNodeContents(gp); const tops = new Set([...rg.getClientRects()].filter((x) => x.width > 1).map((x) => Math.round(x.top))); lignesG = tops.size; }
    // « Gérer » à la taille STANDARD de `.sb-touche` : comparée à une touche témoin posée dans le même bandeau.
    let police = null;
    if (gp && b) { const t = document.createElement('button'); t.className = 'sb-lien'; t.textContent = 'x'; b.appendChild(t);
      const cs = getComputedStyle(gp), ct = getComputedStyle(t);
      police = { gerer: cs.fontSize + ' ' + cs.fontWeight, temoin: ct.fontSize + ' ' + ct.fontWeight, texte: (b.querySelector('[data-bandeau-abo-court]') || {}).textContent || '' }; t.remove(); }
    const robot = c.querySelector('.n-rangee-icone'), titre = c.querySelector('.pp-carte-titre');
    const ecartGauche = robot && titre ? Math.round(titre.getBoundingClientRect().left - robot.getBoundingClientRect().left) : null;
    return { carte: c.getAttribute('data-pp-carte'), coupes, lignesG, ecartGauche, police, points: /…/.test(c.innerText), guider: /Me guider/.test(c.innerText),
      c: [Math.round(rc.left), Math.round(rc.right)], b: rb ? [Math.round(rb.left), Math.round(rb.right), Math.round(rb.height)] : null, t: rt ? Math.round(rt.left) : null };
  });
  dit(!!m && !m.coupes.length && !m.points && !m.guider, `C1 ${v} la carte : titre et phrase entiers, aucun « … », pas de « Me guider »`, m);
  dit(!!m && !!m.b && Math.abs(m.c[0] - m.b[0]) <= 1 && Math.abs(m.c[1] - m.b[1]) <= 1, `C2 ${v} la carte et le bandeau d'essai : les mêmes bords`, m);
  dit(!!m && m.t != null && Math.abs(m.c[0] - m.t) <= 2, `C2b ${v} … et le même bord gauche que le titre de l'écran`, m);
  dit(!!m && !!m.b && m.b[2] <= 56, `C3 ${v} le bandeau d'essai tient sur UNE rangée`, m);
  dit(!!m && m.lignesG === 1, `C3b ${v} « Gérer » sur une ligne`, m);
  dit(!!m && !!m.police && m.police.gerer === m.police.temoin && / 600$/.test(m.police.gerer) && /^Essai jusqu’au \d+ \S+\.?$/.test(m.police.texte.trim()), `C3d ${v} « Gérer » à la taille standard de .sb-lien (600) ; « Essai jusqu’au 20 déc. »`, m && m.police);
  dit(!!m && m.ecartGauche != null && Math.abs(m.ecartGauche) <= 3, `C3c ${v} le titre de la carte aligné sur le robot`, m);
  await capture(o.pg, `C-carte-${v}`);
  // Un toucher HORS de la rangée (sur la barre de progression) : la carte entière ouvre Premiers pas.
  await o.pg.evaluate(() => { const p = document.querySelector('[data-pp-carte] .n-progres') || document.querySelector('[data-pp-carte] .pp-carte-titre'); if (p) p.click(); });
  await attendre(o.pg, () => o.pg.evaluate(() => { const c = document.querySelector('[data-pp-courante]'); return !!document.querySelector('[data-premiers-pas]') && !!c && !!c.getAttribute('data-pp-courante'); }), 15000);
  const pg2 = await o.pg.evaluate(() => { const p = document.querySelector('[data-premiers-pas]'); const g = document.querySelector('[data-pp-geste]'); return { n: p ? p.getAttribute('data-premiers-pas') : null, geste: g ? g.getAttribute('data-pp-geste') : null, fleche: g ? !!g.querySelector('svg') : null, forme: g ? g.classList.contains('sb-btn-plein') : null, repete: !!document.querySelector('[data-pp-liste] [data-pp-etape="extension"]') }; });
  await o.pg.waitForTimeout(600);
  await capture(o.pg, `C-ecran-${v}`);   // la page, dans le MÊME état que la carte capturée juste avant
  dit(!!pg2.n && pg2.n === (m && m.carte), `C4 ${v} toucher la carte ouvre Premiers pas, qui dit le MÊME « N sur M »`, { carte: m && m.carte, page: pg2.n });
  dit(pg2.geste === 'extension' && pg2.fleche === false && pg2.forme === true, `C5 ${v} « Installer » (reste dans VRM) : sans flèche, la forme .sb-btn-plein`, pg2);
  dit(pg2.repete === false, `C5b ${v} l'étape en cours (le robot) n'est pas répétée dans la liste`, pg2);
  // (revue 4 de #2158) Aucun contour : le bloc du robot et les trois groupes ont un fond calme, sans trait (bord, ombre en ligne,
  // contour, ::before/::after) — comme les cartes de Ma journée.
  const traits = await o.pg.evaluate(() => {
    const visible = (c) => c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c);
    const trait = (e, ps) => { const cs = getComputedStyle(e, ps || null); const r = [];
      for (const k of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs['border' + k + 'Width']) > 0 && cs['border' + k + 'Style'] !== 'none' && visible(cs['border' + k + 'Color'])) r.push('bord ' + k + ' ' + cs['border' + k + 'Width'] + ' ' + cs['border' + k + 'Color']);
      if (cs.boxShadow && cs.boxShadow !== 'none' && /rgba?\(/.test(cs.boxShadow) && !/rgba\([^)]*,\s*0\)/.test(cs.boxShadow)) r.push('ombre ' + cs.boxShadow);
      if (parseFloat(cs.outlineWidth) > 0 && cs.outlineStyle !== 'none' && visible(cs.outlineColor)) r.push('contour ' + cs.outlineWidth + ' ' + cs.outlineColor);
      return r; };
    const out = {};
    for (const sel of ['[data-pp-courante]', '[data-pp-liste]', '[data-pp-sites]', '[data-pp-gestes]']) {
      const g = document.querySelector(sel); if (!g) continue;
      const r = [];
      for (const e of [g, ...g.querySelectorAll('.n-groupe-carte, .n-groupe-corps, .pp-courante')]) { r.push(...trait(e), ...trait(e, '::before').map((x) => '::before ' + x), ...trait(e, '::after').map((x) => '::after ' + x)); }
      out[sel] = r;
    }
    return out;
  });
  const avecTrait = Object.entries(traits).filter(([, r]) => r.length);
  dit(Object.keys(traits).length >= 3 && !avecTrait.length, `C7 ${v} Premiers pas : le robot et les groupes sans contour (fond calme seulement)`, traits);
  // « Gérer » : une pilule calme, centrée, avec de l'air autour (pas collée aux bords du bandeau) ; le × reste une cible de 44 px.
  const ge = await o.pg.evaluate(() => {
    const b = document.querySelector('[data-bandeau-abonnement]'), g = b && b.querySelector('[data-bandeau-abo-gerer]'), x = b && b.querySelector('.vrm-bandeau-abo-fermer');
    if (!b || !g) return null; const rb = b.getBoundingClientRect(), rg = g.getBoundingClientRect(), rx = x ? x.getBoundingClientRect() : null;
    // Un lien (fond transparent) : l'air se mesure sur son TEXTE ; une pilule : sur sa boîte.
    const cg = getComputedStyle(g), lien = !(cg.backgroundColor && cg.backgroundColor !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(cg.backgroundColor)) && parseFloat(cg.borderTopWidth) === 0;
    if (lien) { const r = document.createRange(); r.selectNodeContents(g); const z = r.getBoundingClientRect(); return { lien, haut: Math.round(z.top - rb.top), bas: Math.round(rb.bottom - z.bottom), droite: rx ? Math.round(rx.left - rg.right) : null, centre: Math.round((z.top + z.bottom) / 2 - (rb.top + rb.bottom) / 2), x: rx ? [Math.round(rx.width), Math.round(rx.height)] : null, cible: Math.round(rg.height) }; }
    return { lien, haut: Math.round(rg.top - rb.top), bas: Math.round(rb.bottom - rg.bottom), droite: rx ? Math.round(rx.left - rg.right) : null, centre: Math.round((rg.top + rg.bottom) / 2 - (rb.top + rb.bottom) / 2),
      x: rx ? [Math.round(rx.width), Math.round(rx.height)] : null, rayon: getComputedStyle(g).borderTopLeftRadius, h: Math.round(rg.height) };
  });
  dit(!!ge && ge.haut >= 6 && ge.bas >= 6 && Math.abs(ge.centre) <= 1 && ge.droite != null && ge.droite >= 0 && (ge.lien ? ge.cible >= 44 : parseFloat(ge.rayon) >= ge.h / 2 - 1) && ge.x && ge.x[0] >= 44 && ge.x[1] >= 44,
    `C8 ${v} « Gérer » : un lien (ou une pilule) centré avec de l'air (≥ 6 px dessus et dessous), le × une cible de 44 px`, ge);
  dit(!o.journal.erreurs.length, `C6 ${v} aucune erreur de page`, o.journal.erreurs);
  await o.pg.context().close();
}

// ── P : en partie ───────────────────────────────────────────────────────────
async function partieP(nav, W, th) {
  const v = `${W}-${th}`;
  const o = await ouvrirH(nav, W, th, { lignes: [main({ vinted_regime: 'micro', vinted_annonce_numeros: { a1: { numero: '1', title: 'Article essai' }, a2: { numero: '2', title: 'Article deux' } }, vinted_buyprice_by_num: {}, vrm_colis_aposter: { total: 2, at: Date.now() } })], comptes: [], panne: null }, 'premierspas');
  await gestesLus(o.pg);
  const g = await gestes(o.pg);
  // Le banc ne sert AUCUNE vente : Ventes (le propriétaire de `vrm_colis_aposter`, §11) republie 0 colis ⇒ « attend » (pas « fait »).
  dit(g.urssaf === 'fait' && g.prix === 'afaire' && g.bordereau === 'attend', `P1 ${v} statut choisi, articles sans prix, aucune vente : URSSAF coché, prix à faire, bordereau en attente`, g);
  await capture(o.pg, `P-premiers-pas-${v}`);
  dit(!o.journal.erreurs.length, `P2 ${v} aucune erreur de page`, o.journal.erreurs);
  await o.pg.context().close();
}

// ── F : tout réglé ──────────────────────────────────────────────────────────
async function partieF(nav, W, th) {
  const v = `${W}-${th}`;
  const fait = { vinted_regime: 'micro', vinted_annonce_numeros: { a1: { numero: '1', title: 'Article essai' } }, vinted_buyprice_by_num: { 1: '20' }, vinted_bords_printed: { t1: iso(0) } };
  { const o = await ouvrirH(nav, W, th, { lignes: [main(fait)], comptes: [], panne: null }, 'premierspas');
    await gestesLus(o.pg);
    const g = await gestes(o.pg);
    dit(g.prix === 'fait' && g.bordereau === 'fait' && g.urssaf === 'fait', `F1 ${v} prix posé, bordereau imprimé, statut choisi : les trois cochés`, g);
    await capture(o.pg, `F-premiers-pas-${v}`);
    await o.pg.context().close(); }
  // Éteints : la carte d'Aujourd'hui (même compte neuf, même « rien ») ne se montre pas.
  for (const coupe of [false, true]) {
    // UNE carte de guidage à la fois (« Bien démarrer » tant qu'il n'est pas fini, puis Premiers pas) : l'interrupteur
    // « Premiers pas » les coupe toutes les deux.
    // Le témoin garde UN geste à faire (aucun prix posé) : sinon tout est prouvé et la carte s'en va pour de bon (fini).
    const o = await ouvrirH(nav, W, th, { lignes: [main({ ...fait, ...(coupe ? {} : { vinted_buyprice_by_num: {} }), vrm_aides_accueil: AIDES_OFF(coupe ? { premiersPas: true, astuces: true } : {}) })], comptes: H.COMPTE, panne: null }, 'journee');
    // Aujourd'hui tient ses cartes tant que ses lectures ne concluent pas (au plus 10 s, src/natif/ecrans/Aujourdhui.jsx) : 13 s.
    await o.pg.waitForTimeout(13000);
    const n = await o.pg.evaluate(() => document.querySelectorAll('[data-pp-carte], [data-pp-carte-place], [data-ux-bien-demarrer]').length);
    if (coupe) { dit(n === 0, `F2 ${v} « Premiers pas » éteint (Paramètres → Aide) : rien sur Aujourd'hui`, n); await capture(o.pg, `F-aujourdhui-eteint-${v}`); }
    else dit(n >= 1, `F2b ${v} (témoin) allumé, compte neuf pas fini : la carte est là`, n);
    await o.pg.context().close();
  }
  // Les deux interrupteurs, l'interrupteur partagé (src/natif/Rangee.jsx → Interrupteur).
  { const o = await ouvrirH(nav, W, th, { lignes: [main(fait)], comptes: [], panne: null }, 'settings', { query: '&reglage=aides-accueil' });
    await attendre(o.pg, () => o.pg.evaluate(() => !!document.querySelector('[data-aide-bascule="premiersPas"]')), 20000);
    const r = await o.pg.evaluate(() => ['astuces', 'premiersPas'].map((a) => { const el = document.querySelector(`[data-aide-bascule="${a}"]`); return el ? { a, role: el.getAttribute('role'), classe: el.className, on: el.checked } : { a, absent: true }; }));
    dit(r.every((x) => !x.absent && x.role === 'switch' && /n-(interrupteur|switch)/.test(x.classe)), `F3 ${v} Paramètres → Aide : « Astuces des gestes » et « Premiers pas », à l'interrupteur partagé`, r);
    if (!r[1].absent) {
      await o.pg.waitForTimeout(2000);   // le nuage relu d'abord (un réglage lu au montage remplace l'écran une fois)
      await o.pg.evaluate(() => { const b = document.querySelector('[data-aide-bascule="premiersPas"]'); if (b) b.click(); });   // l'entrée est cachée sous le dessin de l'interrupteur
      await attendre(o.pg, () => o.pg.evaluate(() => { const r = document.querySelector('[data-aide-reglage="premiersPas"]'); return !!r && r.getAttribute('data-on') === '0'; }), 3000);
      const off = await o.pg.evaluate(() => { const r = document.querySelector('[data-aide-reglage="premiersPas"]'), b = document.querySelector('[data-aide-bascule="premiersPas"]'); return { on: r && r.getAttribute('data-on'), coche: b && b.checked }; });
      dit(off.on === '0' && off.coche === false, `F4 ${v} toucher l'interrupteur « Premiers pas » l'éteint`, off);
    }
    await o.pg.evaluate(() => { const el = document.querySelector('[data-reglages-aides-accueil]'); if (el) el.scrollIntoView({ block: 'center' }); });
    await capture(o.pg, `F-reglages-aide-${v}`);
    await o.pg.context().close(); }
}

// ── X : pas su ──────────────────────────────────────────────────────────────
async function partieX(nav, W, th) {
  const v = `${W}-${th}`;
  const o = await ouvrirH(nav, W, th, { lignes: [main({ vinted_regime: 'micro' })], comptes: [], panne: 'base' }, 'premierspas');
  await attendre(o.pg, async () => { const g = await gestes(o.pg); return Object.keys(g).length === 3 && Object.values(g).every((x) => x !== 'lecture'); }, 30000);
  const g = await gestes(o.pg);
  dit(Object.keys(g).length === 3 && Object.values(g).every((x) => x === 'passu'), `X1 ${v} base injoignable : les trois gestes « pas su » (ni « fait », ni « à faire »)`, g);
  await capture(o.pg, `X-premiers-pas-${v}`);
  await o.pg.context().close();
}

// ── A : l'astuce ────────────────────────────────────────────────────────────
async function partieA(nav, W, th) {
  const v = `${W}-${th}`;
  const P = require('./design-passe.cjs');
  P.SESSION.user.created_at = NEUF();
  const b = P.base();
  b.main[0].data.vrm_aides_accueil = AIDES_OFF();
  const o = await P.ouvrir(nav, { W, sombre: th === 'sombre', b, url: '/?tab=annonces' });
  await mut(o.pg);
  await o.pg.waitForSelector('[data-eg-ecran] [data-ad-v4], [data-eg-liste], .n-v4a-liste', { timeout: 30000 }).catch(() => {});
  await o.pg.waitForTimeout(5000);
  const lire = () => o.pg.evaluate(() => { const a = document.querySelector('[data-astuce="annonces"]'); const ok = a && a.querySelector('[data-astuce-ok]'); const r = ok ? ok.getBoundingClientRect() : null;
    return { vis: !!a && a.getBoundingClientRect().height > 0 && (!a.checkVisibility || a.checkVisibility({ checkVisibilityCSS: true })), okH: r ? Math.round(r.height) : 0, okW: r ? Math.round(r.width) : 0, liste: !!document.querySelector('[data-eg-ecran]') }; });
  const r = await lire();
  if (W < 600) {
    dit(r.vis, `A1 ${v} compte neuf, au doigt : l'astuce du glisser est là, avec la liste`, r);
    dit(!r.vis || (r.okH >= 44 && r.okW >= 44), `A2 ${v} « OK » se touche (≥ 44 px)`, r);
    await capture(o.pg, `A-annonces-astuce-${v}`);
    if (r.vis) { await o.pg.click('[data-astuce-ok]'); await o.pg.waitForTimeout(400); }
    dit(!(await lire()).vis, `A3 ${v} « OK » la range`);
    await o.pg.waitForTimeout(3000);   // l'écriture synchronisée (save) est différée : on la laisse partir
    await o.pg.reload({ waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(8000);
    dit(!(await lire()).vis, `A4 ${v} rechargée : elle ne revient pas (vue, une fois pour de bon)`);
  } else dit(!r.vis, `A5 ${v} à la souris : jamais d'astuce de glisser`, r);
  dit(!o.erreurs.length, `A6 ${v} aucune erreur de page`, o.erreurs);
  await o.ctx.close();
  // Éteintes (Paramètres → Aide) : jamais.
  if (W < 600) {
    const b2 = P.base(); b2.main[0].data.vrm_aides_accueil = AIDES_OFF({ astuces: true });
    const o2 = await P.ouvrir(nav, { W, sombre: th === 'sombre', b: b2, url: '/?tab=annonces' });
    await o2.pg.waitForTimeout(9000);
    const n = await o2.pg.evaluate(() => document.querySelectorAll('[data-astuce]').length);
    dit(n === 0, `A7 ${v} astuces éteintes : aucune`, n);
    await o2.ctx.close();
  }
}

// ── T : le tuto « écran d'accueil » ─────────────────────────────────────────
const UA = {
  ios18: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
  ios26: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
  crios: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
};
// ── I : le tuto OFFERT UNE FOIS À L'INSCRIPTION (17 déc., Julien : « quand la personne crée son compte… ») ──────────
// Un compte créé il y a une heure, le parcours d'un nouveau qui s'ouvre sur son sommaire : sur un iPhone dans Safari, la
// feuille « VRM sur l'écran d'accueil » s'ouvre UNE fois ; rechargée, plus jamais ; Chrome sur iPhone, Android, ordinateur :
// jamais (l'étape de Premiers pas suffit) ; déjà sur l'écran d'accueil : jamais.
async function partieI(nav, W, th) {
  const v = `${W}-${th}`;
  const baseI = () => ({ lignes: [H.MAIN({ vrm_aides_accueil: AIDES_OFF(), vrm_plateformes_affichees: PLATEFORMES })], comptes: [], panne: null });
  const ouvert = (pg) => pg.evaluate(() => { const f = document.querySelector('[data-tuto-installer]'); return !!f && f.getBoundingClientRect().height > 0 && (!f.checkVisibility || f.checkVisibility({ checkVisibilityCSS: true })); });
  if (W >= 600) {
    const o = await ouvrirH(nav, W, th, baseI(), 'journee');
    await o.pg.waitForTimeout(9000);
    dit(!(await ouvert(o.pg)), `I0 ${v} ordinateur, compte neuf : rien ne s'ouvre`);
    await o.pg.context().close();
    return;
  }
  { const o = await ouvrirH(nav, W, th, baseI(), 'journee', { ua: UA.ios18 });
    await attendre(o.pg, () => ouvert(o.pg), 20000);
    const r = await o.pg.evaluate(() => { const f = document.querySelector('[data-tuto-installer]'); return f ? { cas: f.getAttribute('data-tuto-installer'), etapes: f.querySelectorAll('[data-ti-etape]').length, parcours: !!document.querySelector('[data-pn-carte], .dm-corps, [data-dm-etape], [data-dm-sommaire]') } : null; });
    dit(!!r && r.cas === 'iphone-safari' && r.etapes === 3, `I1 ${v} iPhone Safari, compte créé il y a une heure : le tuto s'ouvre seul, une fois, trois étapes`, r);
    await o.pg.waitForTimeout(700);
    await capture(o.pg, `I-inscription-tuto-${v}`);
    await o.pg.evaluate(() => { const b = document.querySelector('[data-tuto-installer] [aria-label]'); const x = [...document.querySelectorAll('[data-tuto-installer] button')].find((y) => /fermer|close/i.test(y.getAttribute('aria-label') || '')); (x || b) && (x || b).click(); });
    await o.pg.waitForTimeout(800);
    // « Vu » est rangé AVANT d'ouvrir, par l'écriture synchronisée différée : on attend qu'elle soit partie au nuage.
    await attendre(o.pg, async () => o.journal.ecritures.some((x) => /app_data/.test(x)), 10000);
    await o.pg.waitForTimeout(800);
    await o.pg.reload({ waitUntil: 'domcontentloaded' });
    await o.pg.waitForTimeout(9000);
    dit(!(await ouvert(o.pg)), `I2 ${v} rechargée : il ne revient pas (offert une fois, rangé dans le compte)`);
    dit(!o.journal.erreurs.length, `I3 ${v} aucune erreur de page`, o.journal.erreurs);
    await o.pg.context().close(); }
  for (const nom of ['crios', 'android']) {
    const o = await ouvrirH(nav, W, th, baseI(), 'journee', { ua: UA[nom] });
    await o.pg.waitForTimeout(9000);
    dit(!(await ouvert(o.pg)), `I4 ${v} ${nom} : rien ne s'ouvre seul (l'étape de Premiers pas suffit)`);
    await o.pg.context().close();
  }
}

async function partieT(nav, W, th) {
  const v = `${W}-${th}`;
  // Le tuto a déjà été OFFERT à l'inscription (partie I) : ici, l'étape de Premiers pas seule, rien ne s'ouvre de soi-même.
  const base = () => ({ lignes: [main({ vrm_aides_accueil: { ...AIDES_OFF(), astucesVues: { tuto_installer: iso(0) } } })], comptes: [], panne: null });
  if (W >= 600) {
    const o = await ouvrirH(nav, W, th, base(), 'premierspas');
    await gestesLus(o.pg);
    const n = await o.pg.evaluate(() => document.querySelectorAll('[data-pp-etape="installer"]').length);
    dit(n === 0, `T0 ${v} ordinateur : pas d'étape « écran d'accueil »`, n);
    await o.pg.context().close();
    return;
  }
  const cas = [['ios18', 'iphone-safari', 3, 'partager'], ['ios26', 'iphone-safari', 3, 'points'], ['crios', 'iphone-autre', 1, 'safari'], ['android', 'android', 2, 'menu']];
  for (const [nom, attendu, nEtapes, premiere] of cas) {
    const o = await ouvrirH(nav, W, th, base(), 'premierspas', { ua: UA[nom] });
    await gestesLus(o.pg);
    const etat = await o.pg.evaluate(() => { const r = document.querySelector('[data-pp-gestes] [data-pp-etape="installer"]'); return r ? r.getAttribute('data-pp-etat') : null; });
    dit(etat === 'afaire', `T1 ${v} ${nom} : « Sur ton écran d'accueil » à faire, en tête des premiers gestes`, etat);
    const avant = await o.pg.evaluate(() => !!document.querySelector('[data-tuto-installer]'));
    dit(!avant, `T2 ${v} ${nom} : rien ne s'ouvre seul`);
    await o.pg.evaluate(() => { const r = document.querySelector('[data-pp-etape="installer"]'); if (r) r.scrollIntoView({ block: 'center' }); });
    await o.pg.click('[data-pp-etape="installer"]').catch(() => {});
    await attendre(o.pg, () => o.pg.evaluate(() => { const f = document.querySelector('[data-tuto-installer]'); return !!f && f.getBoundingClientRect().height > 0 && (!f.checkVisibility || f.checkVisibility({ checkVisibilityCSS: true })); }), 15000);
    await o.pg.waitForTimeout(900);
    const r = await o.pg.evaluate(() => {
      const f = document.querySelector('[data-tuto-installer]');
      const vis = !!f && f.getBoundingClientRect().height > 0 && (!f.checkVisibility || f.checkVisibility({ checkVisibilityCSS: true }));
      const et = [...document.querySelectorAll('[data-ti-etape]')].map((e) => e.getAttribute('data-ti-etape'));
      const dessins = document.querySelectorAll('[data-ti-etape] svg.ti-dessin').length;
      const touches = [...document.querySelectorAll('[data-tuto-installer] button')].filter((b) => b.getBoundingClientRect().width > 0).map((b) => { const q = b.getBoundingClientRect(); return [Math.round(q.width), Math.round(q.height)]; });
      return { cas: f && f.getAttribute('data-tuto-installer'), vis, et, dessins, fleche: !!document.querySelector('[data-ti-fleche]'), copier: !!document.querySelector('[data-ti-copier]'), touches };
    });
    dit(r.vis && r.cas === attendu, `T3 ${v} ${nom} : la feuille s'ouvre au toucher (${attendu})`, r);
    dit(r.et.length === nEtapes && r.et[0] === premiere && r.dessins === nEtapes, `T4 ${v} ${nom} : ${nEtapes} étape(s) dessinée(s), la première « ${premiere} »`, r);
    if (attendu === 'iphone-safari') dit(r.fleche && r.et.join() === premiere + ',accueil,ajouter', `T5 ${v} ${nom} : Partager → « Sur l'écran d'accueil » → « Ajouter », la flèche vers la barre de Safari`, r);
    if (attendu === 'iphone-autre') dit(r.copier, `T6 ${v} ${nom} : « Copier le lien » (ouvrir dans Safari)`, r);
    dit(r.touches.every(([w, h]) => w >= 44 && h >= 44), `T7 ${v} ${nom} : chaque bouton de la feuille ≥ 44 px`, r.touches);
    await capture(o.pg, `T-tuto-${nom}-${v}`);
    dit(!o.journal.erreurs.length, `T8 ${v} ${nom} : aucune erreur de page`, o.journal.erreurs);
    await o.pg.context().close();
  }
  // Ouverte depuis l'écran d'accueil : cochée seule.
  { const o = await ouvrirH(nav, W, th, base(), 'premierspas', { ua: UA.ios18 });
    await o.pg.addInitScript(() => { try { Object.defineProperty(Navigator.prototype, 'standalone', { get: () => true, configurable: true }); } catch (_) {} });
    await o.pg.reload({ waitUntil: 'domcontentloaded' });
    await o.pg.waitForSelector('.vrm-main', { timeout: 25000 }).catch(() => {});
    await gestesLus(o.pg);
    const etat = await o.pg.evaluate(() => { const r = document.querySelector('[data-pp-etape="installer"]'); return r ? r.getAttribute('data-pp-etat') : null; });
    dit(etat === 'fait', `T9 ${v} ouverte depuis l'écran d'accueil (standalone) : l'étape est cochée seule`, etat);
    await o.pg.evaluate(() => { const r = document.querySelector('[data-pp-gestes]'); if (r) r.scrollIntoView({ block: 'center' }); });
    await capture(o.pg, `T-installee-${v}`);
    await o.pg.context().close(); }
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  pas de build : ' + DIST); process.exit(1); }
  const srv = H.serveur(DIST); await new Promise((r) => srv.listen(PORT, r));
  let srvP = null;
  if (PARTIES.includes('A')) { const P = require('./design-passe.cjs'); srvP = P.srv; await new Promise((r) => srvP.listen(P.PORT, r)); }
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const W of LARGEURS) for (const th of THEMES) {
    if (PARTIES.includes('N')) await essaie(`N ${W}-${th}`, () => partieN(nav, W, th));
    if (PARTIES.includes('P')) await essaie(`P ${W}-${th}`, () => partieP(nav, W, th));
    if (PARTIES.includes('F')) await essaie(`F ${W}-${th}`, () => partieF(nav, W, th));
    if (PARTIES.includes('X')) await essaie(`X ${W}-${th}`, () => partieX(nav, W, th));
    if (PARTIES.includes('A')) await essaie(`A ${W}-${th}`, () => partieA(nav, W, th));
    if (PARTIES.includes('T')) await essaie(`T ${W}-${th}`, () => partieT(nav, W, th));
    if (PARTIES.includes('I')) await essaie(`I ${W}-${th}`, () => partieI(nav, W, th));
    if (PARTIES.includes('C')) await essaie(`C ${W}-${th}`, () => partieC(nav, W, th));
  }
  await nav.close(); srv.close(); if (srvP) srvP.close();
  console.log(`\n${ok} OK, ${ko} KO${ko ? '\n  ' + rouges.join('\n  ') : ''}`);
  process.exit(ko ? 1 : 0);
})();
