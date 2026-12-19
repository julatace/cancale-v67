// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE NOMBRE ET SON € SE CACHENT ENSEMBLE » (17 déc. 2026)
// ════════════════════════════════════════════════════════════════════════════
// Capture de Julien, Aujourd'hui, œil des montants allumé : le héros « Vendu cette semaine » affichait « 1016 » sans « € »
// (le nombre EN CLAIR) et les deux cases disaient « ••• ». La cause : React écrit le héros en deux nœuds (« 544,00 » puis
// <small>€</small>) ; le masque cachait la suite et VIDAIT le nœud « € ». Au rendu suivant, React réécrivait le nombre
// (« 1 016 ») : le masque, qui sautait les nœuds vides, ne voyait plus le « € » voisin et laissait le nombre en clair.
// Ce banc pose cette forme dans une page et fait tourner les VRAIS masques (src/montantsCaches.js `installerMasque` et
// src/modeStream.js « montants seuls ») pendant que le héros change de valeur (3, 4 et 5 chiffres) :
//   M1 jamais un nombre du héros lisible tant que le masque est allumé, à CHAQUE changement ;
//   M2 le nombre et son « € » sont cachés ENSEMBLE (pas de « € » seul, pas de nombre seul) ;
//   M3 éteint : le nombre ET son « € » reviennent (« 1 016 € », « 12 345 € ») ;
//   M4 rallumé puis changé : toujours caché.
// Données inventées. Rouge sur origin/main (avant le 17 déc.) : M1 tombe dès « 1 016 ».
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS || '';
let ko = 0;
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 300) : ''}`); };

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  for (const moteur of ['montantsCaches', 'modeStream']) {
    const pg = await nav.newPage({ viewport: { width: 390, height: 500 } });
    await pg.route('http://banc.local/**', (r) => {
      const u = new URL(r.request().url());
      if (u.pathname === '/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body style="font:16px system-ui;background:#1c1c20;color:#fff;padding:16px"><div id="r"></div></body></html>' });
      const f = path.join(RACINE, u.pathname);
      if (!f.startsWith(path.join(RACINE, 'src'))) return r.fulfill({ status: 404, body: '' });
      return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(f, 'utf8') });
    });
    await pg.goto('http://banc.local/');
    const res = await pg.evaluate(async (moteur) => {
      const tick = () => new Promise((ok) => setTimeout(ok, 40));
      const r = document.getElementById('r');
      const sec = document.createElement('section');
      sec.innerHTML = '<p>Vendu cette semaine</p><div class="n-v4-gros" style="font-size:44px;font-weight:700"></div><div>19 ventes</div>'
        + '<div><button><span class="v">12,30 €</span> En attente</button> <button><span class="v">4,00 €</span> Disponible</button></div>';
      r.appendChild(sec);
      const gros = sec.querySelector('.n-v4-gros');
      let arreter;
      const allumer = async () => {
        if (moteur === 'montantsCaches') { const M = await import('/src/montantsCaches.js'); arreter = M.installerMasque(document.body); }
        else { const S = await import('/src/modeStream.js'); S.demarrerMontants(true); arreter = () => S.demarrerMontants(false); }
      };
      const lu = () => ({ gros: gros.textContent, cases: [...sec.querySelectorAll('.v')].map((v) => v.textContent) });
      const etapes = [];
      // Le squelette d'abord, puis la valeur écrite comme React l'écrit : un nœud de texte + <small>€</small>.
      const sk = document.createElement('span'); gros.appendChild(sk);
      await allumer(); await tick();
      gros.removeChild(sk);
      const tn = document.createTextNode('544'); gros.appendChild(tn);
      const sm = document.createElement('small'); sm.appendChild(document.createTextNode('€')); gros.appendChild(sm);
      await tick(); etapes.push({ q: 'allumé · 544', masque: true, ...lu() });
      for (const v of ['1\u202f016', '1\u202f017', '12\u202f345', '987']) { tn.nodeValue = v; await tick(); etapes.push({ q: 'allumé · ' + v, masque: true, ...lu() }); }
      sec.querySelector('.v').firstChild.nodeValue = '1\u202f234,50 €'; await tick(); etapes.push({ q: 'allumé · case changée', masque: true, ...lu() });
      arreter(); await tick(); etapes.push({ q: 'éteint', masque: false, ...lu() });
      tn.nodeValue = '12\u202f345'; await tick(); etapes.push({ q: 'éteint · 12 345', masque: false, ...lu() });
      await allumer(); await tick(); etapes.push({ q: 'rallumé', masque: true, ...lu() });
      tn.nodeValue = '1\u202f016'; await tick(); etapes.push({ q: 'rallumé · 1 016', masque: true, ...lu() });
      return etapes;
    }, moteur);
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `montants-${moteur}-fin.png`) }).catch(() => {}); }
    const chiffre = /\d/;
    for (const e of res) {
      const tout = e.gros + ' | ' + e.cases.join(' | ');
      if (e.masque) {
        dit(!chiffre.test(e.gros) && !chiffre.test(e.cases.join('')), `M1 [${moteur}] ${e.q} : aucun montant lisible`, tout);
        dit(!/€/.test(e.gros) && /•••/.test(e.gros), `M2 [${moteur}] ${e.q} : le nombre et son € cachés ensemble`, tout);
      } else {
        dit(/\d/.test(e.gros) && /€/.test(e.gros), `M3 [${moteur}] ${e.q} : le nombre ET son € reviennent`, tout);
      }
    }
    await pg.close();
  }
  await nav.close();
  console.log(ko ? `\n${ko} KO` : '\nTout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
