// ════════════════════════════════════════════════════════════════════════
//  BANC « ONGLET ACHATS DU PANNEAU » (21 déc., ext. 5.744 `ongletachats`)
//
//  Julien : « dans l'extension les favoris, les annonces, les ventes et les achats […] un onglet achat dédié, avec
//  déjà tous les achats des comptes ». La réponse est fabriquée par le VRAI background.js (`carteAchats`, sur la
//  fausse base de `_onglet-achats-donnees.cjs`, tout inventé) puis montrée par le VRAI vrm-badge.js (grand panneau,
//  1512 px sombre et clair, et 390 px au téléphone).
//  (1er janv. 2027) Aligné sur l'écran d'aujourd'hui — les règles n'ont pas changé, l'écran si : des onglets (En livraison, À retirer…
//  À relier) au lieu d'un groupe par compte, et le compte de L'ONGLET SEUL (Julien, 31 déc.). On mesure :
//   · AUCUN achat d'un autre compte, sur aucun onglet ni sur l'Accueil (ni 222, ni celui que seul Kops connaît) ;
//   · chaque achat du compte sur SON onglet, une seule fois, et le compte de chaque onglet = ses rangées ;
//   · le point relais montre SON code ; aucun identifiant de compte brut (« #111 ») ;
//   · « À relier » : la ligne Kops qui ressemble à UN achat ⇒ Relier / Non ; à DEUX ⇒ il choisit ; rien de relié avant SON toucher ;
//     SON toucher envoie CETTE paire, puis la question est partie ;
//   · compte jamais lu ⇒ jamais « aucun achat » ni « 0 » ; offre sans Kops ou pas lue ⇒ rien à relier, aucune ligne Kops ;
//   · le droit Kops se demande dans Paramètres (« Achats d'un autre outil »), jamais en bandeau ni sur l'Accueil.
//  Captures : $BANC_CAPTURES/ext-onglet-achats. `BANC_EXT=<dossier>` juge une autre copie (preuve sur le code d'avant).
// ════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
let pw; try { require('./_porte-banc.cjs'); pw = require('playwright'); } catch (_) { pw = require(path.join(process.env.PW_RACINE || '/home/user/cancale-v67', 'node_modules', 'playwright')); }
const { fondAchats } = require('./_onglet-achats-donnees.cjs');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const BADGE = require('./_badge-source.cjs').toutEnUn(EXT, ['vrm-ui.js']);
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-onglet-achats') : path.join(__dirname, 'captures', 'ext-onglet-achats');
fs.mkdirSync(SORTIE, { recursive: true });
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const i0 = GP.indexOf('const MIN = 60000'), i1 = GP.indexOf('const lire = (pg)');
const { ouvrir, LISTES } = new Function('BADGE', 'UI', 'LOGO', 'require', GP.slice(i0, i1) + '\nreturn { ouvrir, LISTES };')(BADGE, UI, LOGO, require);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); } };
// Le droit Kops manquant, l'outil déjà ouvert : ce qui posait le bandeau sur CHAQUE page avant la 5.744.
const TIERS = { ok: true, sait: true, permis: false, mode: 'ouverture', vuOutil: true };

async function panneau(nav, { scheme, largeur, hauteur, mobile, rep, nom, repApres, geste }) {
  // (30 déc.) L'Accueil lit les achats dès le chargement (tuile « Colis à retirer ») : la réponse du fond est servie DÈS LE DÉBUT,
  //  sinon le panneau garde 60 s la réponse vide du faux fond et la page Achats ne montre rien.
  const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile, L: LISTES, reponses: { carteAchats: rep, tiers: TIERS } });
  await t.pg.evaluate(({ rep, tiers, repApres }) => {
    const avant = window.chrome.runtime.sendMessage;
    window.__lier = [];
    window.chrome.runtime.sendMessage = (msg, cb) => {
      if (msg && msg.action === 'achatsLier') { window.__lier.push(JSON.parse(JSON.stringify(msg))); setTimeout(() => cb && cb({ ok: true }), 0); return; }
      if (msg && msg.action === 'carteAchats') { window.__envoyes.push(JSON.parse(JSON.stringify(msg))); const v = window.__lier.length && repApres ? repApres : rep; setTimeout(() => cb && cb(JSON.parse(JSON.stringify(v))), 0); return; }
      if (msg && msg.action === 'tiers') { setTimeout(() => cb && cb(JSON.parse(JSON.stringify(tiers))), 0); return; }
      return avant(msg, cb);
    };
  }, { rep, tiers: TIERS, repApres: repApres || null });
  const R = (fn, arg) => t.pg.evaluate(fn, arg);
  const b = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  await t.pg.mouse.move(5, 5); await t.pg.mouse.move(b.x, b.y); await t.pg.mouse.click(b.x, b.y); await t.pg.waitForTimeout(500);
  const clic = async (sel) => { const fait = await R((s) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (e) e.click(); return !!e; }, sel); await t.pg.waitForTimeout(350); return fait; };
  // L'Accueil d'abord (le bandeau d'avant s'y posait). L'état de l'outil n'est relu qu'au-delà de 5 s (`lireTiers`) : on attend
  //  qu'il soit relu par NOTRE réponse (droit manquant, outil vu), puis on rend l'Accueil deux fois.
  await t.pg.waitForTimeout(5300);
  await clic('[data-onglet-b="accueil"]'); await t.pg.waitForTimeout(300); await clic('[data-onglet-b="accueil"]');
  const bandeau = await R(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-tt-bandeau]'));
  const accueil = await R(() => (document.getElementById('vrm-badge').shadowRoot.querySelector('.corps6') || { innerText: '' }).innerText);
  if (mobile) await clic('[data-vx-plus]');
  const tab = await clic('[data-onglet-b="achats"]');
  await t.pg.waitForTimeout(300);
  const lire1 = () => R(() => { const r = document.getElementById('vrm-badge').shadowRoot;
    const q = (s) => [...r.querySelectorAll(s)], at = (e, a) => (e ? e.getAttribute(a) : null), A = r.querySelector('[data-achats]'), corps = r.querySelector('.corps6');
    const ids = (s, a) => q('[data-achats] ' + s).filter((e) => e.getClientRects().length).map((e) => at(e, a));
    return { page: at(r.querySelector('.vx6'), 'data-page'), vue: at(A, 'data-ac9-vue'), offre: at(A, 'data-kops-offre'),
      onglets: Object.fromEntries(q('[data-ac9-onglet]').map((b) => [at(b, 'data-ac9-onglet'), (b.querySelector('b') || { textContent: '' }).textContent.trim()])),
      achats: ids('[data-achat]', 'data-achat'), retirer: ids('[data-achat-retirer]', 'data-achat-retirer'), codes: ids('[data-achat-code]', 'data-achat-code'), seuls: ids('[data-achat-kops-seul]', 'data-achat-kops-seul'),
      sugg: ids('[data-achat-suggestion]', 'data-achat-suggestion'), boutonsSugg: ids('[data-achat-suggestion] [data-achats-lier]', 'data-achats-lier'),
      possibles: ids('[data-achat-possibles]', 'data-achat-possibles'), choix: ids('[data-achat-possibles] [data-achats-lier]', 'data-tx'),
      pasSu: q('[data-achats-pas-su]').length, charge: q('[data-achats-charge]').length, vide: q('[data-achats-vide], [data-achats-rien]').filter((e) => e.getClientRects().length).length, droit: q('[data-achats] [data-tt-autoriser]').length,
      lier: window.__lier.length, debord: corps ? corps.scrollWidth - corps.clientWidth : null, texte: A ? A.innerText : '' };
  });
  const parVue = {};
  const premier = await lire1(); parVue[premier.vue] = premier;
  for (const k of Object.keys(premier.onglets)) { await clic(`[data-ac9-onglet="${k}"]`); parVue[k] = await lire1(); if (k === 'relier' || k === premier.vue) await t.pg.screenshot({ path: path.join(SORTIE, `${nom}-${k}.png`) }); }
  let avantGeste = null, apresGeste = null;
  if (geste) { avantGeste = await lire1(); await clic(geste); await t.pg.waitForTimeout(500); apresGeste = await lire1(); }
  const lier = await R(() => window.__lier);
  // Paramètres : le droit Kops s'y demande.
  await clic('[data-onglet-b="parametres"]');
await t.pg.waitForTimeout(200); await clic('[data-par-sous-b="tiers"]');
  const reglage = await R(() => document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-tiers-panneau] [data-tt-basculer="allumer"]').length);
  await t.ctx.close();
  return { bandeau, tab, accueil, premier, v: parVue, reglage, lier, erreurs: t.erreurs, avantGeste, apresGeste };
}
const AUTRES = /5002001|5002002|Gel-Kayano|Puma Suede|Salomon|K7Q2Z9|XY99887766|Pickup Gare/;   // le compte 222, et le compte vu seulement par Kops (444)
const tousTextes = (p) => [p.accueil, ...Object.values(p.v).map((x) => x.texte + ' ' + x.achats.concat(x.retirer, x.seuls).join(' '))].join(' ');

(async () => {
  const fpro = await fondAchats({ src: path.join(EXT, 'background.js'), plan: 'pro' });
  const pro = fpro.rep;
  // Ce que le VRAI fond rend après SON « Relier » (clé Kops tx:5009998 → achat 5001004).
  await fpro.f.ctx.achatsLier({ kops: 'tx:5009998', tx: '5001004', decision: 'relier' });
  const proRelie = await fpro.lire();
  const ext = (await fondAchats({ src: path.join(EXT, 'background.js'), plan: 'extension' })).rep;
  const muet = (await fondAchats({ src: path.join(EXT, 'background.js'), plan: 'muet' })).rep;
  const jamais = (await fondAchats({ src: path.join(EXT, 'background.js'), plan: 'pro', connecte: '333' })).rep;
  if (!pro || !pro.ok) { dit(false, 'le fond rend `carteAchats`', pro); process.exit(1); }
  const nav = await pw.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const [scheme, largeur, hauteur, mobile] of [['dark', 1512, 1000, false], ['light', 1512, 1000, false], ['dark', 390, 844, true]]) {
      const nom = `pro-${scheme}-${largeur}`;
      console.log('— ' + nom);
      const p = await panneau(nav, { scheme, largeur, hauteur, mobile, rep: pro, nom });
      dit(p.tab, `${nom} : l’onglet Achats est dans la barre`);
      const v = p.v, r = v.relier || {};
      dit(p.premier.page === 'achats' && p.premier.vue === 'retirer', `${nom} : la page Achats s’ouvre sur « À retirer » (un colis attend)`, [p.premier.page, p.premier.vue]);
      dit(!AUTRES.test(tousTextes(p)), `${nom} : aucun achat d’un autre compte que celui de l’onglet, nulle part`, (AUTRES.exec(tousTextes(p)) || [])[0]);
      const vus = ['route', 'confirmer', 'termines', 'retours', 'annules'].flatMap((k) => (v[k] ? v[k].achats : ['absent:' + k])).concat(v.retirer.retirer);
      dit(vus.slice().sort().join() === '5001001,5001002,5001003', `${nom} : chaque achat au statut su, sur UN onglet, une fois`, vus);
      dit(['route', 'confirmer', 'retours'].every((k) => v[k] && Number(v[k].onglets[k]) === v[k].achats.length) && v.retirer.onglets.retirer === String(v.retirer.retirer.length), `${nom} : le nombre de l’onglet = ses rangées`, p.premier.onglets);
      dit(v.retirer.retirer.join() === '5001001' && v.retirer.codes.join() === '482913' && /Tabac du Port/.test(v.retirer.texte), `${nom} : le point relais montre SON code`, v.retirer);
      dit(!/#\s?\d{3,}/.test(tousTextes(p)), `${nom} : aucun identifiant de compte brut (« #111 »)`, (/.{0,30}#\s?\d{3,}/.exec(tousTextes(p)) || [])[0]);
      dit(r.sugg && r.sugg.join() === '5001004' && r.boutonsSugg.join() === 'relier,non' && p.lier.length === 0, `${nom} : « À relier » — la ligne Kops qui ressemble à UN achat : Relier / Non, rien de relié avant son toucher`, r);
      dit(r.possibles && r.possibles.join() === '2' && r.choix.slice().sort().join() === '5001001,5001003' && r.seuls.length === 2 && r.onglets.relier === '2', `${nom} : ressemble à DEUX achats ⇒ il choisit lequel, jamais une question oui/non`, r);
      dit(!p.bandeau && !/Kops/.test(p.accueil) && Object.values(v).every((x) => x.droit === 0), `${nom} : aucun bandeau « Autorise Kops » sur l’Accueil ni dans Achats`);
      dit(p.reglage === 1, `${nom} : le droit Kops se demande dans Paramètres`, p.reglage);
      dit(Object.values(v).every((x) => x.debord === 0), `${nom} : aucun débord horizontal`, Object.entries(v).map(([k, x]) => k + ':' + x.debord));
      dit(!p.erreurs.length, `${nom} : aucune erreur de page`, p.erreurs);
    }
    console.log('— SON toucher « Relier »');
    const rl = await panneau(nav, { scheme: 'dark', largeur: 1512, hauteur: 1000, mobile: false, rep: pro, repApres: proRelie, nom: 'relier-dark-1512', geste: '[data-achat-suggestion="5001004"] [data-achats-lier="relier"]' });
    dit(rl.avantGeste && rl.avantGeste.lier === 0, 'avant le toucher : rien d’envoyé', rl.avantGeste);
    dit(rl.lier.length === 1 && rl.lier[0].kops === 'tx:5009998' && rl.lier[0].tx === '5001004' && rl.lier[0].decision === 'relier', 'SON toucher envoie « relier » pour CETTE paire (clé Kops → n° de transaction)', rl.lier);
    dit(rl.apresGeste && rl.apresGeste.vue === 'relier' && !rl.apresGeste.sugg.length && rl.apresGeste.onglets.relier === '1' && rl.apresGeste.seuls.join() === 'tx:5009999', 'après : la question est partie, il en reste une', rl.apresGeste);
    console.log('— compte jamais lu, offre sans Kops, offre pas lue');
    const jl = await panneau(nav, { scheme: 'dark', largeur: 1512, hauteur: 1000, mobile: false, rep: jamais, nom: 'jamais-lu-dark-1512' });
    dit(jl.premier.page === 'achats' && jl.premier.vide === 0 && jl.premier.pasSu + jl.premier.charge > 0 && Object.values(jl.premier.onglets).every((x) => x === '—'), 'compte jamais lu : « — » et ce qui se passe, jamais « aucun achat » ni « 0 »', jl.premier);
    for (const [n2, rep2, etat] of [['offre sans Kops', ext, 'non'], ['offre pas lue', muet, 'pas-su']]) {
      const e = await panneau(nav, { scheme: 'dark', largeur: 1512, hauteur: 1000, mobile: false, rep: rep2, nom: etat + '-dark-1512' });
      dit(e.premier.offre === etat && !('relier' in e.premier.onglets) && Object.values(e.v).every((x) => !x.seuls.length && !x.sugg.length && !x.possibles.length) && !/5009998|5009999/.test(tousTextes(e)) && e.v.retirer.codes.join() === '482913', `${n2} : aucune ligne Kops, rien à relier ; SES achats Vinted restent`, e.premier);
    }
  } catch (err) { dit(false, 'le banc a tourné', err && err.stack); }
  await nav.close();
  console.log(`\n${ko ? '❌' : '✅'} onglet Achats (panneau) : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
