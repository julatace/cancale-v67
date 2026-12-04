#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LE GESTE « MESSAGE » PAR LA PAGE, DEPUIS L'APP (4 déc., ext. 5.523.0)
//
//  Julien (4 déc.) : il demande à l'extension d'envoyer « bonjour » dans une conversation : « ça a juste rechargé dans une
//  autre page, mais ça n'a rien foutu, ça n'a même pas envoyé le message » ; « on voit l'envoi en cours, mais on sait même
//  pas si ça a vraiment envoyé ».
//  CAUSE : le champ du message de Vinted est un ÉDITEUR RICHE (mesuré le 26 nov., 5.453.1 : il ne garde que ce que le
//  NAVIGATEUR y tape). Les favoris tapent par `taperHumain` ; le message venu de l'app (À distance, Agent VRM, offres auto,
//  `gesteAppParInterface`) passait par `saisir` : texte posé par des événements fabriqués, remis à vide par l'éditeur,
//  « Envoyer » éteint, rien de parti — et la fin rendue « sans réponse » (« à vérifier »), jamais « pas parti ».
//
//  Le VRAI vrm-formulaire.js (et inject.js) dans Chromium, étape `message` appelée comme l'app l'appelle ({ conv, texte }) :
//   M1  ancienne messagerie `/inbox/{n°}`, champ simple ⇒ envoyé, VU dans le fil, une seule requête ;
//   M2  ancienne messagerie, champ RICHE ⇒ envoyé, VU, une seule requête ;
//   M3  `/inbox/{n°}` renvoyé par Vinted vers `/inbox/{uuid}` (nouvelle messagerie, l'ancien n° relu par la page), champ
//       riche ⇒ la MÊME conversation reconnue, envoyé, VU ;
//   M4  « Envoyer » qui n'envoie rien (Vinted ne répond pas) ⇒ « pas parti » CERTAIN (`message-non-parti`), jamais « en cours » ;
//   M5  le vrai fond (scripts/_fond-vm.cjs) : ce « pas parti » est `rienParti`, sa phrase dit le geste (réessayer / à la main).
//  Preuves (§6.1) : `--racine <arbre>` juge un autre arbre (origin/main : rouge) ; `--prouve` joue la mutation.
//  Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ICI = path.join(__dirname, '..');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
let RACINE = arg('--racine') ? path.resolve(arg('--racine')) : ICI;
const EXT = 'vinted-sync-extension';
const MUTATIONS = {
  // Le message de l'app retourne à `saisir` (texte posé par événements fabriqués).
  'message-sans-frappe': [`${EXT}/vrm-formulaire.js`, 'const h = true;   // 5.523', 'const h = H(d);   // 5.523'],
  // La phrase de « pas parti » redevient « élément introuvable ».
  'phrase-element': [`${EXT}/background.js`, "const PHRASE_ELEMENT = (m) => m === 'message-non-parti' ?", "const PHRASE_ELEMENT = (m) => false ?"],
};
const argMut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', timeout: 900000 });
    const rouge = r.status === 1 && /❌ M\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge (' + ((r.stdout || '').match(/❌ M\d+/g) || []).join(' ') + ')' : 'PAS rouge'}`);
    if (!rouge) { rate++; console.log(String(r.stdout || '').slice(-900)); }
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue : ' + argMut); process.exit(2); }
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'msgpage-mut-'));
  fs.cpSync(path.join(RACINE, EXT), path.join(dest, EXT), { recursive: true });
  const f = path.join(dest, M[0]); const s = fs.readFileSync(f, 'utf8');
  if (!s.includes(M[1])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  fs.writeFileSync(f, s.split(M[1]).join(M[2]));
  RACINE = dest;
  process.on('exit', () => { try { fs.rmSync(dest, { recursive: true, force: true }); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };

const UU = 'b2b2b2b2-0000-4000-8000-000000000303';
// La page : `riche` (éditeur qui ne garde que la frappe du navigateur, « Envoyer » éteint s'il est vide), `nouvelle` (Vinted
// renvoie `/inbox/{n°}` vers `/inbox/{uuid}` et relit la conversation), `muet` (« Envoyer » n'envoie rien).
const PAGE = (o) => `<!doctype html><html><head><meta charset="utf-8"><title>Vinted (banc)</title></head>
<body><header>Vinted</header><main id="m"></main><script>
(function () {
  const O = ${JSON.stringify(o)};
  const m = document.getElementById('m');
  const conv = (rep, cle) => {
    const champ = O.riche ? '<div contenteditable="true" role="textbox" aria-label="Écris un message" data-testid="conversation-message-input" style="min-height:44px;width:420px;border:1px solid #ccc"></div>' : '<textarea data-testid="conversation-message-input" placeholder="Écris un message"></textarea>';
    m.innerHTML = '<h1>Conversation</h1><div id="fil"><p>Bonjour, elle est dispo ?</p></div><form id="f">' + champ + '<button type="submit" aria-label="Envoyer">Envoyer</button></form>';
    const ed = m.querySelector('[contenteditable]'), ta = m.querySelector('textarea'), b = m.querySelector('#f button');
    let etat = '';
    if (ed) { b.disabled = true; ed.addEventListener('input', (e) => { if (e.isTrusted) etat = ed.textContent; queueMicrotask(() => { if (ed.textContent !== etat) ed.textContent = etat; b.disabled = !etat.trim(); }); }); }
    document.getElementById('f').onsubmit = async (e) => { e.preventDefault(); const t = ed ? etat : ta.value; if (!String(t).trim() || O.muet) return;
      const r = await fetch(rep, { method: 'POST', body: JSON.stringify(O.nouvelle ? { content: t } : { reply: { body: t } }) });
      if (r.ok) { const p = document.createElement('p'); p.textContent = t; document.getElementById('fil').appendChild(p); if (ed) { etat = ''; ed.textContent = ''; b.disabled = true; } else ta.value = ''; } };
    void cle;
  };
  let x;
  if ((x = /^\\/inbox\\/(\\d+)$/.exec(location.pathname))) {
    if (O.nouvelle) { history.replaceState({}, '', '/inbox/${UU}'); fetch('https://www.vinted.fr/messaging/main/conversations/${UU}').then(() => conv('https://www.vinted.fr/messaging/main/conversations/${UU}/replies')); }
    else { fetch('/api/v2/conversations/' + x[1]).then(() => conv('/api/v2/conversations/' + x[1] + '/replies')); }
  }
})();
</script></body></html>`;

(async () => {
  let chromium;
  try { require(path.join(__dirname, 'bancs', '_porte-banc.cjs')); ({ chromium } = require(path.join(ICI, 'node_modules', 'playwright'))); } catch (e) { dit(false, 'M0 Playwright introuvable', String(e)); finir(); return; }
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const INJ = fs.readFileSync(path.join(RACINE, EXT, 'inject.js'), 'utf8'), FORM = fs.readFileSync(path.join(RACINE, EXT, 'vrm-formulaire.js'), 'utf8');
  const TXT = 'Bonjour, oui elle est toujours dispo !';
  const jouer = async (o) => {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
    const pg = await ctx.newPage();
    const ecr = [];
    await pg.addInitScript({ content: INJ });
    await pg.route('**/*', (r) => {
      const rq = r.request(), u = new URL(rq.url()); const json = (s, b2) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(b2) });
      if (rq.method() !== 'GET') ecr.push(rq.method() + ' ' + u.pathname + ' ' + (rq.postData() || ''));
      if (/\/replies$/.test(u.pathname)) return json(200, o.nouvelle ? { id: 'm-1', conversation_id: UU } : { code: 0, conversation: { id: 302 } });
      if (u.pathname === '/messaging/main/conversations/' + UU) return json(200, { conversation: { id: UU, core_id_deprecated: 302, opposite_users: [{ id: 201 }], data: { items: [{ id: 101 }] }, messages: [] } });
      if (/^\/api\/v2\/conversations\/302$/.test(u.pathname)) return json(200, { code: 0, conversation: { id: 302, opposite_user: { id: 201 }, messages: [] } });
      return r.fulfill({ status: 200, contentType: 'text/html', body: PAGE(o) });
    });
    await pg.goto('https://www.vinted.fr/inbox/302');
    await pg.waitForTimeout(700);
    await pg.addScriptTag({ content: FORM });
    const r = (await pg.evaluate((d) => globalThis.__vrmFormulaire('message', d), { conv: '302', texte: TXT, cle: 'banc-' + Math.random().toString(36).slice(2) }).catch((e) => ({ erreur: String(e) }))) || {};
    const fil = await pg.$$eval('#fil p', (l) => l.map((p) => p.textContent)).catch(() => []);
    await ctx.close();
    return { r, ecr, fil };
  };
  const court = (x) => JSON.stringify(Object.assign({}, x.r, { rep: x.r && x.r.rep ? { status: x.r.rep.status } : undefined, ecr: x.ecr, fil: x.fil })).slice(0, 500);
  try {
    console.log('\nM1. Ancienne messagerie, champ simple');
    { const x = await jouer({}); dit(x.r.ok === true && x.r.vu === true && x.ecr.length === 1 && x.fil.includes(TXT), 'M1 envoyé, VU dans le fil, une seule requête', court(x)); }
    console.log('\nM2. Ancienne messagerie, champ RICHE (il ne garde que la frappe du navigateur)');
    { const x = await jouer({ riche: true }); dit(x.r.ok === true && x.r.vu === true && x.ecr.length === 1 && x.fil.includes(TXT), 'M2 envoyé, VU dans le fil, une seule requête (avant : « Envoyer » éteint, rien de parti, « sans réponse »)', court(x)); }
    console.log('\nM3. /inbox/{n°} renvoyé vers /inbox/{uuid} (nouvelle messagerie), champ riche');
    { const x = await jouer({ riche: true, nouvelle: true }); dit(x.r.ok === true && x.r.vu === true && x.ecr.length === 1 && x.ecr[0].includes('/messaging/main/conversations/' + UU + '/replies') && x.fil.includes(TXT), 'M3 la MÊME conversation reconnue (ancien n° relu), envoyé, VU', court(x)); }
    console.log('\nM4. « Envoyer » n’envoie rien');
    { const x = await jouer({ muet: true }); dit(x.r.ok === false && x.r.manque === 'message-non-parti' && !x.r.parti && x.ecr.length === 0, 'M4 « pas parti » CERTAIN (rien n’est parti, c’est dit), jamais « en cours » ni « à vérifier »', court(x)); }
  } finally { await b.close(); }
  console.log('\nM5. Le vrai fond : « pas parti » dit au bout, avec le geste à faire');
  try {
    const { faireFond } = require('./_fond-vm.cjs');
    const f = faireFond({ src: path.join(RACINE, EXT, 'background.js'), connecte: '111', comptes: [{ vinted_user_id: '111', domain: 'www.vinted.fr' }], lignes: {} });
    const r = f.ctx.resultatInterface({ ok: false, code: 'valeur', manque: 'message-non-parti', chemin: '/inbox/302' }, 'message');
    const phrase = String(f.ctx.raisonSansPage(r) || '');
    dit(r.rienParti === true && !r.incertain && /rien n'est parti/.test(phrase) && /Réessaie|à la main/.test(phrase) && !/introuvable/.test(phrase), 'M5 « Vinted n’a pas pris le message : rien n’est parti. Réessaie, ou envoie-le à la main » — jamais « élément introuvable »', JSON.stringify({ r, phrase }));
  } catch (e) { dit(false, 'M5 a levé', String(e && e.stack || e)); }
  finir();
})();
function finir() { console.log(ko ? `❌ message par la page : ${ko} rouge(s), ${ok} vert(s)` : `✅ message par la page : ${ok} vert(s)`); process.exit(ko ? 1 : 0); }
