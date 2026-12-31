// ════════════════════════════════════════════════════════════════════════
//  BANC « TA SEMAINE AVEC VRM » ET « BRAVO POUR TA VENTE » (23 déc., ext. 5.791 `bilanplus` `bravovente`)
//
//  LE VRAI vrm-badge.js (harnais de grand-panneau.cjs), à 1512 et 390, clair et sombre, pour Gratuit, Extension (9,99 €) et
//  Tout VRM (19,99 €). TOUT est inventé (le dépôt est public).
//   · la carte du lundi (Accueil) : les nombres du fond, le temps gagné, le CA en clair — la SEULE somme de la carte ; sous
//     19,99 € le bénéfice est flouté SANS AUCUN CHIFFRE (des points) et « Pour en savoir plus… passe à … » ; au 19,99 € : ni
//     flou ni phrase ; au plus une proposition d'offre sur l'écran ; « OK » range (message `lundiLu`) et la carte part ;
//   · la bulle : une pilule noire en haut, centrée, qui s'étire (largeur mesurée avant / après), s'ouvre (proposition :
//     d'elle-même ; sinon au toucher), se referme seule ; AUCUN chiffre dans la bulle (ni prix de vente, ni bénéfice) hors du
//     prix de l'offre ; « Plus tard » envoie SA réponse ; la vue est signalée (`bravoVu`) ; `prefers-reduced-motion` : aucun
//     étirement (aucune transition de largeur) ;
//   · rien ne déborde, aucune erreur de page, cibles ≥ 40 px dans la bulle (44 pour le plein).
//  Captures : $BANC_CAPTURES/ext-bravo-bilan. `BANC_EXT=<dossier>` juge une autre copie (preuve sur le code d'avant).
//  `--prouve` : un 2e montant en clair (le bénéfice dévoilé), une somme dans la bulle, le flou au 19,99 €, la bulle qui ne
//  s'étire pas, l'étirement malgré `reduced-motion`, « OK » qui ne range rien ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), { spawnSync } = require('child_process');
let pw; try { require('./_porte-banc.cjs'); pw = require('playwright'); } catch (_) { pw = require(path.join(process.env.PW_RACINE || '/home/user/cancale-v67', 'node_modules', 'playwright')); }
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const RAPIDE = process.env.BANC_RAPIDE === '1';
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-bravo-bilan') : path.join(__dirname, 'captures', 'ext-bravo-bilan');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; if (!RAPIDE) console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); } };

const BADGE = require('./_badge-source.cjs')(EXT);
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const i0 = GP.indexOf('const MIN = 60000'), i1 = GP.indexOf('const lire = (pg)');
const { ouvrir, LISTES, ETAT } = new Function('BADGE', 'UI', 'LOGO', 'require', GP.slice(i0, i1) + '\nreturn { ouvrir, LISTES, ETAT };')(BADGE, UI, LOGO, require);
const ETAT0 = JSON.parse(JSON.stringify(ETAT));

const J = 864e5;
const LUN = (() => { const d = new Date(); const j = (d.getDay() + 6) % 7; return new Date(d.getFullYear(), d.getMonth(), d.getDate() - j - 7).getTime(); })();
const CA_C = 128450;   // 1 284,50 € — le seul montant en clair permis
const LUNDI = { de: LUN, a: LUN + 7 * J, republications: 23, messages: 41, offres: 6, ventes: 18, auMoins: false,
  temps: { min: 23 * 4 + 41 + 6, auMoins: false }, ca: { c: CA_C, n: 18, manque: 0, autres: 0, auMoins: false }, minutes: { republication: 4, message: 1, offre: 1 } };
const offre = (plan) => ({ etat: 'lu', plan, quotas: plan === 'gratuit' ? { republication: { plafond: 5, utilise: 2, reste: 3, periode: 'mois', repart: null }, favori: { plafond: 10, utilise: 3, reste: 7, periode: 'semaine', repart: null }, offre: { plafond: 2, utilise: 0, reste: 2, periode: 'jour', repart: null } } : null,
  prix: { extension: '9,99 € / mois', pro: '19,99 € / mois', illimite: null }, comptes: null, droits: { plateformes: plan === 'pro' ? null : ['vinted'], kops: plan === 'pro', filigrane: plan === 'pro', numerosVrm: plan === 'pro', achatsRelies: plan === 'pro' }, at: Date.now(), proprietaire: false });
const SCENARIOS = { gratuit: { plan: 'gratuit', prop: 'extension' }, extension: { plan: 'extension', prop: 'pro' }, pro: { plan: 'pro', prop: null } };
// Un montant : un nombre suivi ou précédé de « € » (fr « 1 284,50 € », en « €1,284.50 »).
const MONTANT = /\d[\d\s\u202f\u00a0.,]*\s?€|€\s?\d[\d.,]*/g;

async function scene(nav, { plan, prop, scheme, largeur, hauteur, mobile, nom, reduit = false }) {
  Object.keys(ETAT).forEach((k) => delete ETAT[k]); Object.assign(ETAT, JSON.parse(JSON.stringify(ETAT0)));
  ETAT.offre = offre(plan);
  ETAT.site.lundi = JSON.parse(JSON.stringify(LUNDI));
  ETAT.bravo = { tx: '7001', titre: 'Nike Air Max 90 blanches 42', ts: Date.now() - 600000, n: 1, proposition: prop };
  const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile, L: LISTES, apparence: scheme === 'light' ? 'clair' : 'sombre', url: 'https://www.vinted.fr/catalog' });
  if (reduit) await t.pg.emulateMedia({ reducedMotion: 'reduce' });
  const R = (fn, arg) => t.pg.evaluate(fn, arg);
  const out = { erreurs: t.erreurs };
  // ── LA BULLE ── (posée au chargement : `rafraichir` → `ileBravo6`)
  const ile = () => R(() => { const h = document.getElementById('vrm-ile'); const r = h && h.shadowRoot; const i = r && r.querySelector('.ile'); if (!i) return null; const x = i.getBoundingClientRect(); const st = getComputedStyle(i);
    const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(e).opacity !== '0'; };
    const texte = [...r.querySelectorAll('.mot, .titre, .prop b, .prop p, .flou, .b')].filter(vis).map((e) => e.textContent.trim()).join(' | ');
    return { etat: i.getAttribute('data-etat'), l: Math.round(x.width), h: Math.round(x.height), haut: Math.round(x.top), centre: Math.round(x.left + x.width / 2 - innerWidth / 2), trans: st.transitionProperty,
      texte, flou: (r.querySelector('.flou') || { textContent: '' }).textContent, prix: [...r.querySelectorAll('[data-bravo-passer]')].map((e) => e.textContent),
      cibles: [...r.querySelectorAll('.b')].filter(vis).map((e) => Math.round(e.getBoundingClientRect().height)), dans: x.left >= 0 && x.right <= innerWidth }; });
  // La largeur de REPOS (avant l'étirement) : un double de la bulle, sans transition, mesuré puis retiré (la vraie bulle s'anime déjà).
  out.ile0 = await R(() => { const r = document.getElementById('vrm-ile') && document.getElementById('vrm-ile').shadowRoot; const i = r && r.querySelector('.ile'); if (!i) return null;
    const c = i.cloneNode(true); c.setAttribute('data-etat', 'repos'); c.style.transition = 'none'; c.style.visibility = 'hidden'; r.appendChild(c); const l = Math.round(c.getBoundingClientRect().width); c.remove();
    return { l, trans: getComputedStyle(i).transitionProperty }; });
  await t.pg.waitForTimeout(reduit ? 250 : 750);
  out.ilePilule = await ile();
  await t.pg.screenshot({ path: path.join(SORTIE, `${nom}-bulle-pilule.png`), clip: { x: 0, y: 0, width: largeur, height: Math.min(hauteur, 260) } });
  if (!prop) { await R(() => { const r = document.getElementById('vrm-ile').shadowRoot; r.querySelector('[data-bravo-tete]').click(); }).catch(() => {}); }
  await t.pg.waitForTimeout(prop ? 1400 : 800);
  out.ileOuverte = await ile();
  await t.pg.screenshot({ path: path.join(SORTIE, `${nom}-bulle-ouverte.png`), clip: { x: 0, y: 0, width: largeur, height: Math.min(hauteur, 380) } });
  if (prop && prop !== 'question') { await R(() => { const r = document.getElementById('vrm-ile').shadowRoot; const b = r.querySelector('[data-bravo-r="plusTard"]'); if (b) b.click(); }).catch(() => {}); await t.pg.waitForTimeout(600); }
  else if (!prop) await t.pg.waitForTimeout(6600);
  out.ileApres = await ile();
  out.envoyes = await R(() => window.__envoyes.filter((m) => /bravo|lundi/.test(m.action)).map((m) => [m.action, m.reponse || m.tx || m.de || '']));
  // ── LA CARTE DU LUNDI ──
  const b = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  await t.pg.mouse.move(5, 300); await t.pg.mouse.move(b.x, b.y); await t.pg.mouse.click(b.x, b.y); await t.pg.waitForTimeout(500);
  await R(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-onglet-b="accueil"]'); if (e) e.click(); });
  await t.pg.waitForTimeout(450);
  const carteLue = () => R((MONTANT_SRC) => {
    const r = document.getElementById('vrm-badge').shadowRoot; const c = r.querySelector('[data-lundi]');
    const corps = r.querySelector('.corps6') || r.querySelector('.carte');
    if (!c) return { la: false, debord: corps ? corps.scrollWidth - corps.clientWidth : null };
    const vis = (e) => { const x = e.getBoundingClientRect(); return x.width > 0 && x.height > 0; };
    const flous = [...c.querySelectorAll('.ls7-flou')].map((e) => ({ t: e.textContent, f: getComputedStyle(e).filter }));
    // Les montants LISIBLES de la carte : le texte de tout ce qui n'est pas flouté, moins le prix de l'offre (phrase vers 19,99 €).
    const clone = c.cloneNode(true); clone.querySelectorAll('.ls7-flou, [data-lundi-passer], details:not([open]) .pq7-c').forEach((e) => e.remove());
    const montants = (clone.textContent.match(new RegExp(MONTANT_SRC, 'g')) || []).map((s) => s.trim());
    const nombres = Object.fromEntries([...c.querySelectorAll('[data-lundi-n]')].map((e) => [e.getAttribute('data-lundi-n'), e.getAttribute('data-n')]));
    const x = c.getBoundingClientRect();
    return { la: true, montants, flous, chiffresFlous: flous.some((f) => /\d/.test(f.t)), ca: (c.querySelector('[data-lundi-ca]') || {}).textContent || '', caData: (c.querySelector('[data-lundi-ca]') || { getAttribute: () => null }).getAttribute('data-lundi-ca'),
      temps: (c.querySelector('[data-lundi-temps]') || {}).textContent || '', plus: [...c.querySelectorAll('[data-lundi-passer]')].filter(vis).map((e) => e.textContent.trim()), benef: !!c.querySelector('[data-lundi-benef]'),
      nombres, upsells: [...r.querySelectorAll('[data-upsell], [data-lundi-passer]')].filter(vis).length, debord: corps ? corps.scrollWidth - corps.clientWidth : null, dans: x.left >= 0 && x.right <= innerWidth + 1,
      coupes: [...c.querySelectorAll('b, span, small, h3, a')].filter(vis).filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === 'hidden').map((e) => e.textContent.trim()) };
  }, MONTANT.source);
  out.carte = await carteLue();
  await t.pg.evaluate(() => { const c = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-lundi]'); if (c) c.scrollIntoView({ block: 'center' }); });
  await t.pg.waitForTimeout(200);
  await t.pg.screenshot({ path: path.join(SORTIE, `${nom}-carte-lundi.png`) });
  await R(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-lundi-ok]'); if (e) e.click(); });
  await t.pg.waitForTimeout(350);
  out.apresOk = await R(() => ({ la: !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-lundi]'), envoye: window.__envoyes.filter((m) => m.action === 'lundiLu').map((m) => [m.uid, m.de]) }));
  await t.ctx.close();
  return out;
}

function juger(nom, sc, p, tag, reduit) {
  dit(!p.erreurs.length, `${tag} : aucune erreur de page`, p.erreurs);
  // La bulle.
  dit(p.ile0 && p.ilePilule && ['pilule', 'ouverte'].includes(p.ilePilule.etat) && p.ilePilule.l > p.ile0.l + 60 && p.ilePilule.haut >= 4 && p.ilePilule.haut <= 16 && Math.abs(p.ilePilule.centre) <= 2,
    `${tag} bulle : une pilule en haut, centrée, qui s’étire (${p.ile0 && p.ile0.l} → ${p.ilePilule && p.ilePilule.l} px)`, { a: p.ile0, b: p.ilePilule });
  if (reduit) dit(p.ile0 && !/width|height/.test(p.ile0.trans), `${tag} bulle : réduire les animations ⇒ aucun étirement (transition : ${p.ile0 && p.ile0.trans})`, p.ile0 && p.ile0.trans);
  const o = p.ileOuverte;
  dit(o && o.etat === 'ouverte' && o.h >= (sc.prop ? 120 : 80) && o.dans, `${tag} bulle : ${sc.prop ? 's’ouvre d’elle-même (proposition)' : 's’ouvre au toucher'}, dans l’écran (${o && o.l}×${o && o.h})`, o);
  const sansPrixOffre = o ? o.texte.replace(/·\s*[^|]*€[^|]*/g, '') : '';
  dit(o && !(sansPrixOffre.match(MONTANT) || []).length && !/\d/.test(o.flou), `${tag} bulle : aucun montant (ni vente, ni bénéfice) — seul le prix de l’offre`, o && o.texte);
  if (sc.prop === 'pro') dit(o && /bénéfice/i.test(o.texte) && o.flou && o.prix.length === 1, `${tag} bulle (9,99 €) : « Vois ton bénéfice » + bénéfice flouté sans chiffre + « Passer à Tout VRM »`, o);
  if (sc.prop === 'extension') dit(o && /republications/i.test(o.texte) && !o.flou && o.prix.length === 1, `${tag} bulle (Gratuit) : les automatismes + « Passer à Extension »`, o);
  if (!sc.prop) dit(o && o.prix.length === 0 && !/Passer|Plus tard/.test(o.texte), `${tag} bulle (19,99 €) : « Bravo » seul, aucune proposition`, o);
  if (sc.prop) dit(o && o.cibles.length >= 3 && o.cibles.every((h) => h >= 40), `${tag} bulle : boutons d’au moins 40 px`, o && o.cibles);
  dit(p.ileApres === null, `${tag} bulle : ${sc.prop ? '« Plus tard » la ferme' : 'se referme seule'}`, p.ileApres);
  dit(p.envoyes.some((m) => m[0] === 'bravoVu' && m[1] === '7001') && (!sc.prop || p.envoyes.some((m) => m[0] === 'bravoRepondre' && m[1] === 'plusTard')), `${tag} bulle : vue signalée${sc.prop ? ', « Plus tard » envoyé' : ''}`, p.envoyes);
  // La carte du lundi.
  const c = p.carte;
  dit(c && c.la && c.nombres.republications === '23' && c.nombres.messages === '41' && c.nombres.offres === '6' && c.nombres.ventes === '18', `${tag} carte : les nombres du fond (23 · 41 · 6 · 18)`, c && c.nombres);
  // (30 déc.) Décision de Julien du 26 déc. (« à 9,99 €, tu mets pas le bénéfice, tu mets pas le chiffre d'affaires non plus ») :
  //   sous 19,99 € la carte dit des NOMBRES seulement — aucun montant, ni CA ni bénéfice flouté (e528cd2702).
  if (sc.plan === 'pro') {
    dit(c && /2\s?h|2,5|~/.test(c.temps) && c.caData === String(CA_C), `${tag} carte : « ${c && c.temps} » ; CA « ${c && c.ca} »`, c);
    dit(c && c.montants.length === 1 && /1[\s\u202f\u00a0.,]?284/.test(c.montants[0]), `${tag} carte : UN seul montant en clair, le CA`, c && c.montants);
    dit(c && !c.benef && !c.plus.length && !c.flous.length, `${tag} carte (19,99 €) : ni bénéfice flouté ni phrase d’offre`, c);
  } else {
    dit(c && /2\s?h|2,5|~/.test(c.temps) && c.caData === null && !c.montants.length, `${tag} carte (${sc.plan}) : « ${c && c.temps} », des nombres seulement — aucun montant, pas de CA`, c);
    dit(c && !c.benef && !c.flous.length && !c.chiffresFlous, `${tag} carte (${sc.plan}) : aucun bénéfice, même flouté`, c);
  }
  dit(c && c.upsells <= 1, `${tag} carte : au plus une proposition d’offre sur l’écran`, c && c.upsells);
  dit(c && c.debord === 0 && c.dans && !c.coupes.length, `${tag} carte : rien ne déborde, rien de coupé`, c && { d: c.debord, coupes: c.coupes });
  dit(p.apresOk && !p.apresOk.la && p.apresOk.envoye.length === 1 && p.apresOk.envoye[0][1] === LUN, `${tag} carte : « OK » range la semaine (lundiLu) et la carte part`, p.apresOk);
}

(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const nav = await pw.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const VUES = RAPIDE ? [['dark', 1512, 1000, false]] : [['dark', 1512, 1000, false], ['light', 1512, 1000, false], ['light', 390, 844, true], ['dark', 390, 844, true]];
  try {
    for (const [nom, sc] of Object.entries(SCENARIOS)) for (const [scheme, largeur, hauteur, mobile] of VUES) {
      const tag = `${nom}-${scheme}-${largeur}`;
      juger(nom, sc, await scene(nav, { ...sc, scheme, largeur, hauteur, mobile, nom: tag }), tag, false);
    }
    const tag = 'extension-reduit-1512';
    juger('extension', SCENARIOS.extension, await scene(nav, { ...SCENARIOS.extension, scheme: 'dark', largeur: 1512, hauteur: 1000, mobile: false, nom: tag, reduit: true }), tag, true);
  } catch (err) { dit(false, 'le banc a tourné', err && err.stack); }
  await nav.close();
  if (process.argv.includes('--prouve')) prouver();
  console.log(`\n${ko ? '❌' : '✅'} ext-bravo-bilan : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();

function prouver() {
  console.log('— mutations (chacune doit rougir)');
  const MUT = [
    ['un 2e montant en clair (bénéfice dévoilé)', 'vrm-badge.js', '<b class="ls7-flou">•••,•• €</b>', '<b>${esc(euros6(Math.round((caC || 0) * 0.3)))}</b>'],
    ['un chiffre sous le flou', 'vrm-badge.js', '<b class="ls7-flou">•••,•• €</b>', '<b class="ls7-flou">${esc(euros6(Math.round((caC || 0) * 0.3)))}</b>'],
    ['une somme dans la bulle', 'vrm-badge.js', "'<span class=\"flou\" aria-hidden=\"true\" data-bravo-flou>+ ••,•• €</span>'", "'<span class=\"flou\" aria-hidden=\"true\" data-bravo-flou>+ 38,50 €</span>'"],
    ['flou et phrase au 19,99 €', 'vrm-badge.js', "const offreBasse6 = () => { const o = offreE(); return !(o && (o.etat === 'libre' || (o.etat === 'lu' && toutPlan(o.plan)) || o.proprietaire === true)); };", 'const offreBasse6 = () => true;'],
    ['la bulle ne s’étire pas', 'vrm-badge.js', '.ile[data-etat="pilule"] { width: min(300px, calc(100vw - 24px)); height: 44px;', '.ile[data-etat="pilule"] { width: 120px; height: 44px;'],
    ['étirement malgré reduced-motion', 'vrm-badge.js', '.ile, .ile[data-etat="sortie"] { transition: opacity 160ms ease-out !important; transform: translateX(-50%) !important; }', '.mot { }'],
    ['« OK » ne range rien', 'vrm-badge.js', "chrome.runtime.sendMessage({ from: 'vrm-badge', action: 'lundiLu',", "chrome.runtime.sendMessage({ from: 'vrm-badge', action: 'rien',"],
    ['la bulle ne se referme pas', 'vrm-badge.js', 'function fermer() { clearTimeout(minuteur);', 'function fermer() { return; clearTimeout(minuteur);'],
  ];
  for (const [nom, fichier, avant, apres] of MUT) {
    const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'ext-bravo-mut-'));
    for (const f of ['vrm-badge.js', 'vrm-badge-css.js', 'vrm-ui.js']) if (fs.existsSync(path.join(EXT, f))) fs.copyFileSync(path.join(EXT, f), path.join(dossier, f));
    const src = fs.readFileSync(path.join(dossier, fichier), 'utf8');
    if (!src.includes(avant)) { dit(false, `mutation « ${nom} » : le texte visé existe`, avant.slice(0, 80)); continue; }
    fs.writeFileSync(path.join(dossier, fichier), src.replace(avant, apres));
    const r = spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { BANC_EXT: dossier, BANC_RAPIDE: '1', BANC_CAPTURES: path.join(dossier, 'cap') }), encoding: 'utf8', timeout: 600000 });
    dit(r.status !== 0, `mutation « ${nom} » ⇒ rouge`, (r.stdout || '').split('\n').filter((l) => /❌|✅ ext/.test(l)).slice(-2).join(' | '));
    fs.rmSync(dossier, { recursive: true, force: true });
  }
}
