// ════════════════════════════════════════════════════════════════════════
//  BANC « ACHATS : LE TRANSPORTEUR COMME LES VENTES » (30 déc., v18)
//
//  Julien, photos de l'onglet de travail : « je veux qu'il y ait le transporteur comme pour les ventes sur les achats »,
//  puis « c'est pas ouf […] tu peux faire 10 fois mieux ». La réponse est fabriquée par le VRAI background.js
//  (`carteAchats`, fausse base À LA FORME RÉELLE, tout inventé — le dépôt est public) puis montrée par le VRAI vrm-badge.js.
//  On mesure, sur l'onglet Achats (« Tous ») :
//   T1 chaque achat dont le transporteur est LU porte le MÊME balisage que la colonne Transporteur des Ventes
//      (`.tr-l6` : SON logo `.vu-transp` + le nom normalisé, puis `.suivi6` : le n°) — « MONDIAL » devient « Mondial Relay » ;
//   T2 un n° de suivi d'un transporteur connu s'ouvre chez le transporteur (lien), jamais un lien deviné pour un autre ;
//   T3 l'en-tête a une colonne « Transporteur » qui se trie ;
//   T4 « Mis à jour il y a… » en tête = la lecture du compte de l'ONGLET (capturedAt), pas la plus vieille de tous les comptes ;
//   T5 le suivi en étapes (Payé → Expédié → Au point relais → Retiré), l'étape lue seulement ; un annulé n'a pas d'étapes ;
//   T6 ce qui attend un geste (à retirer, à valider) d'abord ; T7 le point relais (nom, ville) reste ; T8 le vendeur LU ;
//   T9 aucun débord, aucune erreur de page.
//  Captures : $BANC_CAPTURES/ext-achats-transporteur. `BANC_EXT=<dossier>` juge une autre copie (preuve sur le code d'avant).
// ════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
let pw; try { require('./_porte-banc.cjs'); pw = require('playwright'); } catch (_) { pw = require(path.join(process.env.PW_RACINE || '/home/user/cancale-v67', 'node_modules', 'playwright')); }
const { faireFond } = require('../_fond-vm.cjs');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
const UI0 = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-achats-transporteur') : path.join(__dirname, 'captures', 'ext-achats-transporteur');
fs.mkdirSync(SORTIE, { recursive: true });
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const i0 = GP.indexOf('const MIN = 60000'), i1 = GP.indexOf('const lire = (pg)');
const fabrique = (UI) => new Function('BADGE', 'UI', 'LOGO', 'require', GP.slice(i0, i1) + '\nreturn { ouvrir, LISTES };')(BADGE, UI, LOGO, require);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const MIN = 60000, H = 3600000, J = 86400000;

async function fond() {
  const T0 = Date.now(), iso = (ms) => new Date(ms).toISOString();
  const cmd = (tx, titre, prix, status, ilya, extra = {}) => Object.assign({ transaction_id: tx, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, status, date: iso(T0 - ilya), item_id: tx + 9000000 }, tx === 5001004 ? { photo: { url: `https://images1.vinted.net/banc/a${tx}.jpg` } } : {}, extra);   // une seule photo : les autres montrent la tuile d'attente
  const sv = (tx, o) => Object.assign({ v: 1, tx: String(tx), n: 3, capturedAt: iso(T0 - 20 * MIN) }, o);
  const lignes = {
    // Le compte de l'onglet (111) : lu il y a 3 min (la photo : « Lu il y a 3 min »).
    harvest_111_orders_purchased: { capturedAt: iso(T0 - 3 * MIN), nItems: 6, payload: { my_orders: [
      cmd(5001001, 'Asher femme', 18.94, 'Colis envoyé', 2 * H),
      cmd(5001002, 'Adidas Spezial size38', 10.44, 'Commande payée', 5 * H),
      cmd(5001003, 'Adidas schoenen bruin', 13.66, 'Colis disponible au point relais', 9 * H),
      cmd(5001004, 'NB 9060 zu verkaufen', 15.74, 'Colis livré', 2 * J, { transaction_user_status: 'needs_action' }),
      cmd(5001005, 'Pinke Birkenstock Badeschlappen (40)', 15.74, 'Commande annulée', 3 * J, { transaction_user_status: 'failed' }),
      cmd(5001006, 'Lote zapatillas mujer', 16.37, 'Colis envoyé', 1 * J),
    ] } },
    harvest_111_suivi_5001001: sv(5001001, { transporteur: 'Mondial Relay', suivi: '56651715', relaisNom: 'Maison de la Presse', relaisVille: 'Cancale', livraison: 'point' }),
    harvest_111_suivi_5001002: sv(5001002, { transporteur: 'Mondial Relay', relaisNom: 'Maison de la Presse', relaisVille: 'Cancale', livraison: 'point' }),
    harvest_111_suivi_5001003: sv(5001003, { transporteur: 'MONDIAL', suivi: '56656654', relaisNom: 'Maison de la Presse', relaisVille: 'Cancale', livraison: 'point' }),
    harvest_111_suivi_5001004: sv(5001004, { transporteur: 'Chronopost', suivi: 'ZW020973031TS', relaisNom: 'Tabac Le Narval', relaisVille: 'Saint-Malo', livraison: 'point' }),
    // Aucun transporteur écrit, un n° de forme propre à Mondial Relay (8 chiffres) : la même règle que les Ventes.
    harvest_111_suivi_5001006: sv(5001006, { suivi: '56628935', relaisNom: 'Maison de la Presse', relaisVille: 'Cancale', livraison: 'point' }),
    // Le détail de transaction (le vendeur LU, côté acheteur).
    harvest_111_txn_5001001: { payload: { transaction: { user_side: 'buyer', seller: { login: 'marie_vend' } } } },
    harvest_111_txn_5001003: { payload: { transaction: { user_side: 'buyer', seller: { login: 'jeroen.nl' } } } },
    // Un autre compte d'achat (222) : lu il y a 95 jours — c'est LUI qui faisait dire « Mis à jour il y a 95 j » en tête.
    harvest_222_orders_purchased: { capturedAt: iso(T0 - 95 * J), nItems: 1, payload: { my_orders: [cmd(5002001, 'Asics Gel-Kayano 14 argent 44', 110, 'Commande finalisée', 96 * J, { transaction_user_status: 'completed' })] } },
    panel_colis_relais: { 5001003: { tx: '5001003', code: '482913', lieu: 'Maison de la Presse, 3 rue du Port, 35260 Cancale', at: iso(T0 - 30 * MIN), arriveLe: iso(T0 - 30 * MIN) } },
  };
  const f = faireFond({ lignes, store: {}, connecte: '111',
    comptes: [{ vinted_user_id: '111', login: 'shop_cancale' }, { vinted_user_id: '222', login: 'cancale_achats' }],
    permis: true, vrm: (req) => (req.mode !== 'permis' ? null : { status: 200, body: { ok: true, plan: 'extension', quota: null } }) });
  f.ctx.retourSurVinted = async (s, o) => ({ ok: true, fait: false, code: o && o.sonde ? 'trop-tot' : '' });
  f.ctx.loginVu = async () => '';
  return { rep: JSON.parse(JSON.stringify(await f.ctx.carteAchats({ from: 'vrm-badge', action: 'carteAchats' }, { tab: { id: 7, url: 'https://www.vinted.fr/catalog' }, frameId: 0 }))), T0 };
}

async function panneau(nav, rep, { scheme, largeur, hauteur, mobile, nom, onglet, sous = 'tous' }) {
  // La réponse du fond est servie dès le premier appel (l'Accueil charge les achats à l'ouverture, 26 déc.).
  const UI = `(() => { const R = ${JSON.stringify(rep)}; const av = window.chrome.runtime.sendMessage; window.chrome.runtime.sendMessage = (m, cb) => { if (m && m.action === 'carteAchats') { setTimeout(() => cb && cb(JSON.parse(JSON.stringify(R))), 0); return; } return av(m, cb); }; })();\n` + UI0;
  const { ouvrir, LISTES } = fabrique(UI);
  const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile, L: LISTES, apparence: scheme === 'light' ? 'clair' : 'sombre' });
  const R = (fn, arg) => t.pg.evaluate(fn, arg);
  const b = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  await t.pg.mouse.move(5, 5); await t.pg.mouse.move(b.x, b.y); await t.pg.mouse.click(b.x, b.y); await t.pg.waitForTimeout(500);
  const clic = async (sel) => { const fait = await R((s) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (e) e.click(); return !!e; }, sel); await t.pg.waitForTimeout(350); return fait; };
  if (mobile) await clic('[data-vx-plus]');
  await clic(`[data-onglet-b="${onglet}"]`);
  if (onglet === 'achats') await clic(`[data-ac9-onglet="${sous}"]`);
  await t.pg.waitForTimeout(400);
  const lu = await R((process_env_diag) => { const r = document.getElementById('vrm-badge').shadowRoot;
    const q = (s, e) => [...(e || r).querySelectorAll(s)];
    // La forme du balisage : la suite des classes de chaque élément (jamais un libellé).
    const forme = (e) => (e ? [...e.querySelectorAll('*')].map((x) => x.tagName.toLowerCase() + '.' + [...x.classList].filter((c) => /^(tr-l6|vu-transp|suivi6)$/.test(c)).sort().join('.')).filter((s) => /\.(tr-l6|vu-transp|suivi6)/.test(s)).join(' ') : '');
    const corps = r.querySelector('.corps6');
    const maj = r.querySelector('[data-vx-maj]');
    return {
      maj: maj ? { lu: Number(maj.getAttribute('data-lu')) || 0, txt: maj.textContent.trim() } : null,
      ventes: q('[data-col="transporteur"]').filter((c) => c.querySelector('.vu-transp')).map((c) => ({ forme: forme(c), nom: (c.querySelector('.tr-l6 > span:not(.vu-transp)') || {}).textContent || '' })),
      achats: q('[data-achats-compte] [data-achat]').map((li) => { const c = li.querySelector('[data-achat-transp]');
        return { tx: li.getAttribute('data-achat'), etat: li.getAttribute('data-achat-etat'), cas: li.getAttribute('data-achat-case'), compte: li.closest('[data-achats-compte]').getAttribute('data-achats-compte'),
          cle: c ? c.getAttribute('data-achat-transp') : null, forme: forme(c), nom: c ? ((c.querySelector('.tr-l6 > span:not(.vu-transp)') || {}).textContent || '') : '',
          suivi: c ? (c.querySelector('.suivi6') || {}).textContent || '' : '', lien: c ? (c.querySelector('a[data-achat-suivi-lien]') || { href: '' }).href : '',
          point: (li.querySelector('[data-achat-point]') || { textContent: '' }).textContent.trim(),
          etapes: q('[data-achat-etape]', li).map((e) => e.getAttribute('data-achat-etape') + ':' + (e.getAttribute('data-fait') || '')),
          pleins: q('[data-achat-etape][data-fait]', li).length,
          couleurs: q('[data-achat-etape]', li).map((e) => getComputedStyle(e).backgroundColor),
          cours: (() => { const e = li.querySelector('[data-achat-etape][data-cours]'); return e ? getComputedStyle(e).backgroundColor : null; })(),
          vig: (() => { const v = li.querySelector('.aa9-vig'); return v ? { photo: v.getAttribute('data-achat-photo'), icone: !!v.querySelector('svg'), img: !!v.querySelector('img') } : null; })(),
          vendeur: (li.querySelector('[data-achat-vendeur]') || { textContent: '' }).textContent.trim() }; }),
      tri: q('[data-ac9-tri]').map((e) => e.getAttribute('data-ac9-tri')),
      relire: q('[data-achats-relire]').map((e) => e.getAttribute('data-achats-relire')),
      onglets: q('[data-ac9-onglet]').map((e) => { const x = e.getBoundingClientRect(), p = e.parentElement.getBoundingClientRect(); return { k: e.getAttribute('data-ac9-onglet'), coupe: e.scrollWidth > e.clientWidth + 1, dehors: x.right > p.right + 1 && getComputedStyle(e.parentElement).overflowX === 'visible' }; }),
      debord: corps ? corps.scrollWidth - corps.clientWidth : null,
      rien: (r.querySelector('[data-achats-rien]') || { getAttribute: () => null }).getAttribute('data-achats-rien'),
      diag: process_env_diag ? (() => { const row = r.querySelector('.aa9-x:not(.aa9-h)'); const rules = []; for (const sh of [...r.styleSheets, ...(r.adoptedStyleSheets || [])]) { try { for (const ru of sh.cssRules) if (/aa9-x/.test(ru.cssText)) rules.push(ru.cssText.slice(0, 120)); } catch (_) {} } return { gtc: row ? getComputedStyle(row).gridTemplateColumns : null, rules: rules.slice(0, 5), n: rules.length }; })() : null,
    };
  }, !!process.env.BANC_DIAG);
  if (lu.diag) console.log(JSON.stringify(lu.diag));
  await t.pg.screenshot({ path: path.join(SORTIE, `${nom}.png`) });
  await t.ctx.close();
  return { lu, erreurs: t.erreurs };
}

(async () => {
  const { rep, T0 } = await fond();
  if (!rep || !rep.ok) { dit(false, 'le fond rend `carteAchats`', rep); process.exit(1); }
  const ici = rep.groupes.find((g) => g.ici);
  const couleursPar = {};
  const nav = await pw.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    const v = await panneau(nav, rep, { scheme: 'dark', largeur: 1440, hauteur: 900, mobile: false, nom: 'ventes-dark-1440', onglet: 'ventes' });
    const refV = v.lu.ventes[0];
    dit(!!refV && /tr-l6/.test(refV.forme) && /vu-transp/.test(refV.forme), 'référence : la colonne Transporteur des Ventes (logo + nom)', v.lu.ventes);
    for (const [scheme, largeur, hauteur, mobile] of [['dark', 1440, 900, false], ['light', 1440, 900, false], ['dark', 390, 844, true]]) {
      const nom = `achats-${scheme}-${largeur}`; if (process.env.BANC_SEUL && nom !== process.env.BANC_SEUL) continue; console.log('— ' + nom);
      const p = await panneau(nav, rep, { scheme, largeur, hauteur, mobile, nom, onglet: 'achats' });
      const A = Object.fromEntries(p.lu.achats.filter((a) => a.compte === '111').map((a) => [a.tx, a]));
      const formeV = refV ? refV.forme.replace(/small\.suivi6/, '').trim() : '?';
      dit(A['5001001'] && A['5001001'].cle === 'mondialrelay' && A['5001001'].forme.startsWith(formeV) && /small\.suivi6/.test(A['5001001'].forme) && A['5001001'].nom === 'Mondial Relay' && A['5001001'].suivi === '56651715', `${nom} T1 : Mondial Relay lu ⇒ le balisage des Ventes (logo, nom, n°)`, { A: A['5001001'], formeV });
      dit(A['5001003'] && A['5001003'].cle === 'mondialrelay' && A['5001003'].nom === 'Mondial Relay', `${nom} T1 : « MONDIAL » s’écrit « Mondial Relay », avec SON logo`, A['5001003']);
      dit(A['5001004'] && A['5001004'].cle === 'chronopost' && A['5001004'].nom === 'Chronopost' && A['5001004'].suivi === 'ZW020973031TS', `${nom} T1 : Chronopost, son logo et son n°`, A['5001004']);
      dit(A['5001006'] && A['5001006'].cle === 'mondialrelay', `${nom} T1 : aucun transporteur écrit, un n° propre à Mondial Relay ⇒ Mondial Relay (la règle des Ventes)`, A['5001006']);
      dit(A['5001001'] && /mondialrelay\.fr\/suivi-de-colis\/\?numeroExpedition=56651715/.test(A['5001001'].lien) && A['5001004'] && /chronopost\.fr\/.+ZW020973031TS/.test(A['5001004'].lien) && A['5001002'] && !A['5001002'].lien, `${nom} T2 : le n° s’ouvre chez SON transporteur ; sans n°, aucun lien`, [A['5001001'] && A['5001001'].lien, A['5001004'] && A['5001004'].lien]);
      if (!mobile) dit(p.lu.tri.includes('transporteur') && p.lu.tri.includes('prix'), `${nom} T3 : la colonne Transporteur se trie`, p.lu.tri);
      dit(p.lu.maj && Math.abs(p.lu.maj.lu - ici.lecture.at) < 2000 && !/95/.test(p.lu.maj.txt), `${nom} T4 : « Mis à jour » = la lecture du compte de l’onglet (il y a 3 min), pas celle d’un autre compte (95 j)`, p.lu.maj);
      dit(A['5001001'] && A['5001001'].etapes.join(',') === 'paye:oui,expedie:oui,relais:,retire:' && A['5001003'] && A['5001003'].etapes.join(',') === 'paye:oui,expedie:oui,relais:oui,retire:' && A['5001005'] && !A['5001005'].etapes.length, `${nom} T5 : le suivi en étapes, l’étape LUE seulement ; un annulé n’en a pas`, [A['5001001'] && A['5001001'].etapes, A['5001003'] && A['5001003'].etapes, A['5001005'] && A['5001005'].etapes]);
      // T10 (revue du 30 déc.) le suivi est CUMULÉ : chaque étape atteinte remplie, l'étape en cours dans l'accent, la même en clair et en sombre.
      const PAR_ETAT = { paye: 1, expedie: 2, relais: 3, livre: 4, recu: 4, annule: 0 };
      const tous = Object.fromEntries(p.lu.achats.map((a) => [a.tx, a]));
      const ATT = Object.fromEntries(p.lu.achats.map((a) => [a.tx, PAR_ETAT[a.etat]]));
      const vus = [...new Set(p.lu.achats.map((a) => a.etat))];
      dit(['expedie', 'relais', 'livre', 'recu', 'annule'].every((e) => vus.includes(e)) && p.lu.achats.every((a) => a.pleins === PAR_ETAT[a.etat]), `${nom} T10 : segments remplis par statut (expédié 2 · au point 3 · livré/reçu 4 · annulé 0)`, p.lu.achats.map((a) => [a.tx, a.etat, a.pleins]));
      dit(PAR_ETAT.paye === 1 && /RANG_AC9 = \{ paye: 1, expedie: 2, relais: 3, livre: 4, recu: 4 \}/.test(BADGE), `${nom} T10 : payé = 1 segment (la règle du rang)`);
      const accent = 'rgb(94, 200, 207)';
      const vide0 = tous['5001001'] && tous['5001001'].couleurs[3], avant0 = tous['5001003'] && tous['5001003'].couleurs[0];
      dit(Object.keys(ATT).filter((tx) => ATT[tx]).every((tx) => tous[tx].cours === accent) && avant0 && avant0 !== accent && avant0 !== vide0, `${nom} T10 : l’étape en cours dans l’accent (le même partout), les précédentes remplies d’une teinte calme, distincte du vide`, { cours: Object.keys(ATT).map((tx) => tous[tx] && tous[tx].cours), avant0, vide0 });
      couleursPar[scheme] = couleursPar[scheme] || tous['5001003'] && tous['5001003'].couleurs.slice(0, 3).join('|');
      // T11 la vignette : une tuile et l'icône d'image, sans photo comme avec.
      dit(tous['5001001'] && tous['5001001'].vig && tous['5001001'].vig.photo === 'non' && tous['5001001'].vig.icone && tous['5001004'].vig && tous['5001004'].vig.img, `${nom} T11 : sans photo, la tuile et l’icône d’image ; avec, la photo par-dessus`, [tous['5001001'] && tous['5001001'].vig, tous['5001004'] && tous['5001004'].vig]);
      // T12 un autre compte lu il y a plus d'un jour dit quoi faire ; le compte de l'onglet, non.
      dit(p.lu.relire.join(',') === '222', `${nom} T12 : « Ouvre ce compte sur Vinted pour le relire » sur le compte lu il y a 95 j, pas sur celui de l’onglet`, p.lu.relire);
      const ordre = p.lu.achats.filter((a) => a.compte === '111').map((a) => a.tx);
      dit(ordre[0] === '5001003' && ordre[1] === '5001004', `${nom} T6 : à retirer puis à valider d’abord`, ordre);
      dit(A['5001001'] && /Maison de la Presse/i.test(A['5001001'].point) && /Cancale/.test(A['5001001'].point), `${nom} T7 : le point relais (nom, ville) reste`, A['5001001'] && A['5001001'].point);
      dit(A['5001001'] && A['5001001'].vendeur === 'marie_vend' && A['5001002'] && A['5001002'].vendeur === '', `${nom} T8 : le vendeur LU, rien quand il n’est pas lu`, [A['5001001'] && A['5001001'].vendeur, A['5001002'] && A['5001002'].vendeur]);
      dit(p.lu.debord === 0 && !p.lu.onglets.some((o) => o.coupe || o.dehors), `${nom} T9 : aucun débord, onglets entiers`, { debord: p.lu.debord, onglets: p.lu.onglets.filter((o) => o.coupe || o.dehors) });
      dit(!p.erreurs.length, `${nom} T9 : aucune erreur de page`, p.erreurs);
    }
    dit(couleursPar.dark && couleursPar.dark === couleursPar.light, 'T10 : le suivi a les mêmes couleurs en clair et en sombre', couleursPar);
    // L'état vide, honnête : un compte lu, aucun achat à retirer.
    const vide = JSON.parse(JSON.stringify(rep)); for (const g of vide.groupes) g.achats = g.achats.filter((a) => a.case !== 'retirer'); if (vide.retraits) vide.retraits.liste = [];
    for (const [scheme, largeur, mobile] of [['dark', 1440, false], ['light', 1440, false]]) {
      const pv = await panneau(nav, vide, { scheme, largeur, hauteur: 900, mobile, nom: `achats-vide-${scheme}-${largeur}`, onglet: 'achats', sous: 'retirer' });
      dit(pv.lu.rien === 'ac9_rien_retirer', `vide-${scheme} : « À retirer » vide dit « rien » (une lecture a répondu), dessiné`, pv.lu.rien);
    }
    void T0;
  } catch (err) { dit(false, 'le banc a tourné', err && err.stack); }
  await nav.close();
  console.log(`\n${ko ? '❌' : '✅'} achats : le transporteur comme les ventes : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
