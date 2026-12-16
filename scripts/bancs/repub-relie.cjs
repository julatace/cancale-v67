// ═════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC — « N° 117 · RELIÉ PAR … » SUR LA PAGE D'UNE ANNONCE (16 déc., ext. 5.667, <pourquoi-regle> de src/reconnu/pourquoi.js)
//  Julien : « quand on va sur les annonces, le robot nous dit qu'il a relié l'annonce avec le numéro grâce à quoi, et après il
//  nous dit de recharger quand même ». Le VRAI vrm-capte.js sur une fausse page Vinted, relié au VRAI fond (background.js en vm,
//  `_pont-panneau.cjs`) ; base inventée (dépôt public) : 50 paires au MÊME titre, chacune sa fiche (identifiant d'annonce) et
//  SA raison écrite par l'app (`relie`).
//   R1 chaque identité dit SA phrase : filigrane, photo identique, annonce Vinted, reprise du numéro, toi, e-mail de vente,
//      référence VRM, N° écrit, nouveau numéro ; un N° d'avant (sans raison écrite) : le N° seul, jamais une raison inventée ;
//   R2 une annonce de son dressing SANS N° : « N° pas encore relié », et rien d'autre ;
//   R3 lecture complète fraîche (10 min) : AUCUN conseil ; l'e-mail confirmé par une lecture faite après : aucun conseil ;
//   R4 le lien qui ne vient QUE de l'e-mail, aucune lecture depuis : « Recharge la page pour confirmer » + « Recharger » (44 px) ;
//   R5 lecture complète de plus de 24 h : « Recharge la page pour confirmer », pour TOUTES les raisons ;
//   R6 une fois par annonce : la page rouverte ne le redit pas ; une annonce d'un autre vendeur : rien.
//  1512 (Chrome), 390 (iPhone, Orion) et 390 sombre. Captures : --sortie=<dossier> (défaut scripts/bancs/captures/repub-relie).
//  `BANC_EXT=<arbre>/vinted-sync-extension` : le code d'avant (rouge).
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const P = require('./_pont-panneau.cjs');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SORTIE = arg('sortie') || path.join(__dirname, 'captures', 'repub-relie');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 500) : ''}`); } };
const TITRE = 'Nike Air Max 90 blanche 42';
const ID = (i) => String(30000 + i), NUM = (i) => String(100 + i);
const AUTRE = '99999';   // l'annonce d'un autre vendeur

// Les raisons, une par paire (les autres paires, identiques, n'ont pas de raison : N° d'avant ce lot).
const CAS = [
  ['filigrane', 'N° {n} · relié par le filigrane de la photo'],
  ['photo', 'N° {n} · relié par la photo identique'],
  ['annonce', 'N° {n} · relié par l’annonce Vinted'],
  ['reprise', 'N° {n} · relié par la reprise du numéro'],
  ['toi', 'N° {n} · relié par toi'],
  ['email', 'N° {n} · relié par l’e-mail de vente'],
  ['reference', 'N° {n} · relié par la référence VRM'],
  ['ecrit', 'N° {n} · relié par le N° écrit dans l’annonce'],
  ['neuf', 'N° {n} · nouveau numéro'],
];
const I_AVANT = 20, I_SANS = 21, I_EMAIL_CONF = 22;
const RECHARGE = 'Recharge la page pour confirmer';
const norm = (s) => String(s || '').replace(/'/g, '’');

const ANNONCE = `<div style="display:flex;gap:24px;font:14px/1.4 -apple-system,Helvetica,Arial,sans-serif;color:#171717;flex-wrap:wrap">
  <div style="width:min(420px,100%);aspect-ratio:4/5;border-radius:6px;background:linear-gradient(135deg,#e9e6e0,#cfc9bf)"></div>
  <div style="flex:1;min-width:240px"><div style="font-size:22px;font-weight:600">${TITRE}</div><div style="margin-top:6px;color:#4d4d4d">42 · Très bon état · Nike</div>
    <div style="margin-top:12px;font-size:20px;font-weight:600">60,00 €</div>
    <button style="margin-top:16px;background:#007782;color:#fff;border:0;border-radius:4px;padding:10px 16px">Modifier l’annonce</button></div></div>`;
const LIRE = () => {
  const h = document.querySelector('vrm-robot'); const r = h && h.shadowRoot;
  if (!r) return null;
  const q = (s) => r.querySelector(s);
  return { parle: q('[data-coin]').hasAttribute('data-parle'), dit: (q('[data-dit]') || {}).textContent || '', relie: q('[data-coin]').getAttribute('data-relie'),
    actes: Array.from(r.querySelectorAll('[data-acts] button')).filter((b) => !b.closest('[hidden]')).map((b) => { const x = b.getBoundingClientRect(); return { t: b.textContent, h: Math.round(x.height), w: Math.round(x.width) }; }) };
};
async function ecouter(pg, ms, cliche) {   // cliche = { texte, nom } : la capture au moment où le robot DIT ce texte en entier
  const vus = []; const fin = Date.now() + ms; let actes = [];
  while (Date.now() < fin) {
    const e = await pg.evaluate(LIRE).catch(() => null); if (e && e.parle && e.dit && !vus.includes(e.dit)) vus.push(e.dit); if (e && e.actes.length) actes = e.actes;
    if (cliche && e && e.parle && norm(e.dit) === cliche.texte) { await pg.waitForTimeout(250); await photo(pg, cliche.nom); cliche = null; }
    await pg.waitForTimeout(70);
  }
  // Le robot tape lettre à lettre : on garde les phrases ENTIÈRES (une phrase qui en commence une autre est une frappe en cours).
  return { vus: vus.filter((x) => !vus.some((y) => y !== x && y.startsWith(x))), actes };
}
async function silence(pg, ms) {   // attendre que le robot ait fini de parler (la page d'avant ne déborde pas sur la suivante)
  const fin = Date.now() + ms;
  while (Date.now() < fin) { const e = await pg.evaluate(LIRE).catch(() => null); if (!e || !e.parle) return; await pg.waitForTimeout(100); }
}
const photo = async (pg, n) => { fs.mkdirSync(SORTIE, { recursive: true }); await pg.screenshot({ path: path.join(SORTIE, n + '.png') }); };

async function monde(luIlYa) {
  const T0 = Date.now();
  const lu = T0 - luIlYa;
  const fiches = {}, items = [];
  for (let i = 0; i < 30; i++) {
    items.push({ id: Number(ID(i)), title: TITRE, is_closed: false });
    if (i === I_SANS) continue;
    const c = CAS[i];
    const f = { numero: NUM(i), auto: true, accountId: P.UID, numberedAt: new Date(T0 - 3 * P.J).toISOString() };
    if (c) f.relie = { par: c[0], at: new Date(c[0] === 'email' ? T0 - 2 * P.MIN : T0 - 3 * P.J).toISOString() };   // l'e-mail : APRÈS la dernière lecture
    if (i === I_EMAIL_CONF) f.relie = { par: 'email', at: new Date(lu - P.H).toISOString() };                        // l'e-mail, puis une lecture complète
    fiches[ID(i)] = f;
  }
  fiches[AUTRE] = { numero: '900', auto: true, accountId: '222', relie: { par: 'filigrane', at: new Date(T0 - P.J).toISOString() } };
  return P.monde({ url: `https://www.vinted.fr/items/${ID(0)}`, store: { vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - P.J } }, vrmCapteAllume: { vinted: T0, leboncoin: T0, vestiaire: T0, ebay: T0 } },
    lignes: { main: { vrm_repub_main: {}, vrm_fiches_neuves: {}, vinted_annonce_numeros: fiches },
      [`harvest_${P.UID}_listings`]: { uid: P.UID, capturedAt: new Date(lu).toISOString(), payload: { items } },
      [`harvest_${P.UID}_supprimees`]: { ids: {} } } });
}

async function ouvrirItem(t, id, cliche) {
  // Vinted change de page sans recharger (navigation de l'application) : le robot suit l'adresse.
  await silence(t.pg, 15000);
  await t.pg.evaluate((u) => history.pushState({}, '', u), `/items/${id}`);
  return ecouter(t.pg, 9000, cliche);
}

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const c of [{ nom: '1512', largeur: 1512, hauteur: 900 }, { nom: '390-orion', largeur: 390, hauteur: 844, mobile: true, orion: true }, { nom: '390-sombre', largeur: 390, hauteur: 844, mobile: true, scheme: 'dark' }]) {
      const complet = c.nom === '1512';
      // ── Lecture complète FRAÎCHE (10 min) ──
      console.log(`— ${c.nom} · lecture fraîche`);
      {
        const m = await monde(10 * P.MIN);
        const t = await P.ouvrir(nav, m, Object.assign({ robot: true, corps: ANNONCE, url: `https://www.vinted.fr/items/${ID(0)}` }, c));
        try {
          const liste = complet ? CAS.map((x, i) => i) : [0, 5];
          for (const i of liste) {
            const [par, phrase] = CAS[i];
            const attendu = norm(phrase.replace('{n}', NUM(i)));
            const cl = i === 0 ? { texte: attendu, nom: `r1-${c.nom}-filigrane` } : par === 'email' ? { texte: attendu, nom: `r4-${c.nom}-email-phrase` } : null;
            const r = i === 0 ? await ecouter(t.pg, 10000, cl) : await ouvrirItem(t, ID(i), cl);
            const vus = r.vus.map(norm);
            if (par === 'email') {
              dit(vus.includes(attendu) && vus.includes(RECHARGE) && r.actes.some((a) => a.t === 'Recharger' && a.h >= 36), `R4 ${c.nom} · e-mail seul, aucune lecture depuis : « ${attendu} » puis « ${RECHARGE} » + « Recharger »`, r);
              await photo(t.pg, `r4-${c.nom}-email-recharger`);
            } else {
              dit(vus.includes(attendu) && !vus.includes(RECHARGE), `R1/R3 ${c.nom} · ${par} : « ${attendu} », aucun conseil (lecture fraîche)`, r);
            }
          }
          if (complet) {
            const a = await ouvrirItem(t, ID(I_AVANT));
            dit(a.vus.map(norm).includes(`N° ${NUM(I_AVANT)}`) && !a.vus.some((x) => /relié par|Recharge/.test(x)), `R1 ${c.nom} · N° d'avant (aucune raison écrite) : le N° seul, aucune raison inventée`, a);
            const e = await ouvrirItem(t, ID(I_EMAIL_CONF));
            dit(e.vus.map(norm).includes(norm(`N° ${NUM(I_EMAIL_CONF)} · relié par l’e-mail de vente`)) && !e.vus.includes(RECHARGE), `R3 ${c.nom} · e-mail confirmé par une lecture complète faite après : aucun conseil`, e);
          }
          const s = await ouvrirItem(t, ID(I_SANS), { texte: 'N° pas encore relié', nom: `r2-${c.nom}-pas-relie` });
          dit(s.vus.length === 1 && s.vus[0] === 'N° pas encore relié' && !s.actes.length, `R2 ${c.nom} · dans son dressing, sans N° : « N° pas encore relié », rien d'autre`, s);
          // R6 · une fois par annonce ; l'annonce d'un autre vendeur : rien.
          const re = await ouvrirItem(t, ID(0));
          dit(!re.vus.some((x) => /N° |relié/.test(x)), `R6 ${c.nom} · rouverte, rien de redit (une fois par annonce)`, re);
          const au = await ouvrirItem(t, AUTRE);
          dit(!au.vus.some((x) => /N° |relié/.test(x)), `R6 ${c.nom} · l'annonce d'un autre vendeur : rien`, au);
          const d = await t.pg.evaluate(() => document.scrollingElement.scrollWidth - innerWidth); dit(d <= 0, `${c.nom} : aucun débordement`, d);
          dit(!m.f.j.vinted.some((x) => String(x.methode || x.method || 'GET').toUpperCase() !== 'GET'), `${c.nom} : aucune écriture vers Vinted`);
          dit(t.erreurs.length === 0, `${c.nom} : aucune erreur de page`, t.erreurs.join(' | '));
        } finally { await t.fermer(); }
      }
      // ── Lecture complète de 30 h : le conseil, pour toutes les raisons ──
      console.log(`— ${c.nom} · lecture de 30 h`);
      {
        const m = await monde(30 * P.H);
        const t = await P.ouvrir(nav, m, Object.assign({ robot: true, corps: ANNONCE, url: `https://www.vinted.fr/items/${ID(0)}` }, c));
        try {
          const liste = complet ? [0, 1, 2, 3, 4, 6, 7, 8] : [0];
          for (const i of liste) {
            const r = i === 0 ? await ecouter(t.pg, 10000) : await ouvrirItem(t, ID(i));
            const attendu = norm(CAS[i][1].replace('{n}', NUM(i)));
            dit(r.vus.map(norm).includes(attendu) && r.vus.includes(RECHARGE) && r.actes.some((a) => a.t === 'Recharger'), `R5 ${c.nom} · ${CAS[i][0]}, lecture de 30 h : « ${attendu} » puis « ${RECHARGE} »`, r);
            if (i === 0) await photo(t.pg, `r5-${c.nom}-lecture-vieille`);
          }
          dit(t.erreurs.length === 0, `${c.nom} (30 h) : aucune erreur de page`, t.erreurs.join(' | '));
        } finally { await t.fermer(); }
      }
    }
  } finally { await nav.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s) · captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
