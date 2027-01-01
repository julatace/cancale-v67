// ════════════════════════════════════════════════════════════════════════════
//  audit-installation-extension — PREMIÈRE INSTALLATION ET DÉSINSTALLATION (24 déc., Chrome Web Store)
//
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`) :
//   I1 · un écouteur `onInstalled` appelle `bienvenueInstalle` ;
//   I2 · première installation, pas connecté ⇒ AUCUN onglet (29 déc., décision de Julien : VRM n'ouvre jamais Vinted seul) ;
//   I3 · un second `onInstalled` « install » (Chrome le rejoue) ⇒ aucun deuxième onglet ;
//   I4 · une mise à jour (`update`) ou une mise à jour de Chrome ⇒ aucun onglet ;
//   I5 · déjà connecté ⇒ aucun onglet (le drapeau est posé) ;
//   I6 · stockage illisible ⇒ aucun onglet (jamais deux fois) ;
//   D1 · au démarrage du service worker, `setUninstallURL` vers vrm.center/extension-desinstallee.html, avec la version seule ;
//   D2 · la page existe dans public/, dit « tes données restent dans VRM », un lien « Réinstaller », le champ FACULTATIF
//        « Pourquoi tu pars ? », AUCUN envoi réseau (ni fetch, ni XHR, ni sendBeacon, ni formulaire) : un mailto seulement ;
//   D3 · aucune nouvelle fonction `api/` (12 au plus) ;
//   C1 · l'accord pour la session Vinted (carte du logo ET fenêtre) dit CE qui part (« jetons de connexion »), OÙ
//        (« ton espace VRM ») et « Rien ne part sans ton accord », avec le lien de confidentialité.
//  `--src chemin` : sur une autre copie de background.js (preuve sur le code d'avant, §6.1).
//  `--mutation` : réaffaiblit la règle (le drapeau n'est plus lu) ⇒ l'audit DOIT être rouge.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const RACINE = path.join(__dirname, '..');
const EXT = path.join(RACINE, 'vinted-sync-extension');
const MUTATION = process.argv.includes('--mutation');
let src = cheminSource();
if (MUTATION) {
  const t = fs.readFileSync(src, 'utf8');
  const m = t.replace("if (deja) return { ok: false, code: 'deja' };", '');
  if (m === t) { console.error('mutation introuvable'); process.exit(2); }
  src = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'inst-')), 'background.js');
  fs.writeFileSync(src, m);
}

let ko = 0;
const dit = (ok, quoi, detail) => { console.log((ok ? '  ✅ ' : '  ❌ ') + quoi + (ok || detail === undefined ? '' : '  — ' + detail)); if (!ok) ko++; };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

function monter({ session = null, stockageKO = false } = {}) {
  const f = faireFond({ src, onglets: [] });
  const { ctx, j } = f;
  ctx.loadSession = async () => session;
  if (stockageKO) {
    const sl = ctx.chrome.storage.local;
    const get0 = sl.get.bind(sl);
    sl.get = (k, cb) => { const cles = Array.isArray(k) ? k : [k]; if (cles.includes('vrmBienvenueOuverte')) return Promise.reject(new Error('stockage')); return get0(k, cb); };
  }
  return f;
}
async function installer(f, details) {
  const ecoutes = (f.j.surInstalle || []).filter((fn) => /bienvenueInstalle/.test(String(fn)));
  for (const fn of ecoutes) fn(details);
  await attendre(40);
  return ecoutes.length;
}
const panneaux = (f) => (f.j.ongletsCrees || []).filter((t) => /^https:\/\/www\.vinted\.fr\/\?vrm=panneau$/.test(t.url));

(async () => {
  console.log('Première installation');
  {
    const f = monter();
    const n = await installer(f, { reason: 'install' });
    dit(n === 1, 'I1 · un écouteur onInstalled appelle bienvenueInstalle', String(n));
    dit(panneaux(f).length === 0 && (f.j.ongletsCrees || []).length === 0, 'I2 · première installation, pas connecté : AUCUN onglet ouvert (29 déc., Julien : « il faut pas que VRM ouvre une page Vinted ») ', JSON.stringify(f.j.ongletsCrees));
    await installer(f, { reason: 'install' });
    dit((f.j.ongletsCrees || []).length === 0, 'I3 · un second onInstalled « install » : toujours aucun onglet', JSON.stringify(f.j.ongletsCrees));
  }
  {
    const f = monter();
    await installer(f, { reason: 'update', previousVersion: '5.790.0' });
    await installer(f, { reason: 'chrome_update' });
    dit(!(f.j.ongletsCrees || []).length, 'I4 · mise à jour (extension ou Chrome) : aucun onglet', JSON.stringify(f.j.ongletsCrees));
  }
  {
    const f = monter({ session: { access_token: 'a', refresh_token: 'r-invente', user_id: 'u-invente' } });
    await installer(f, { reason: 'install' });
    dit(!(f.j.ongletsCrees || []).length && !!f.store.vrmBienvenueOuverte, 'I5 · déjà connecté : aucun onglet, drapeau posé', JSON.stringify(f.j.ongletsCrees));
  }
  {
    const f = monter({ stockageKO: true });
    await installer(f, { reason: 'install' });
    dit(!(f.j.ongletsCrees || []).length, 'I6 · stockage illisible : aucun onglet', JSON.stringify(f.j.ongletsCrees));
  }

  console.log('Aucun onglet d’un site créé ni rechargé (connexion, icône, relecture)');
  {
    // 29 déc. (Julien : « quand je mets l'extension, ça ouvre directement une nouvelle page Vinted… enlève ça ») : après la
    //    connexion (aucun onglet du site, ou un onglet qui ne répond pas), à l'icône hors des sites, à la relecture Leboncoin de
    //    6 h : aucun onglet Vinted / Leboncoin / Vestiaire n'est créé, aucun n'est rechargé.
    const MARCHE = /^https:\/\/([\w-]+\.)*(vinted\.[a-z.]+|leboncoin\.fr|vestiairecollective\.com)(\/|$)/i;
    const essai = async (nom, onglets, fn) => {
      const f = faireFond({ src, onglets });
      try { f.ctx.chrome.tabs.sendMessage = (id, m, cb) => { if (typeof cb === 'function') cb(undefined); }; } catch (_) {}
      try { await fn(f.ctx); } catch (_) {}
      await new Promise((r) => setTimeout(r, 30));
      const crees = (f.j.ongletsCrees || []).map((t) => t.url).filter((u) => MARCHE.test(u));
      const navs = (f.j.navigations || []).map((x) => String((x && (x.url || x)) || '')).filter((u) => MARCHE.test(u));
      dit(!crees.length && !navs.length, `N · ${nom} : aucun onglet du site créé ni rechargé`, JSON.stringify({ crees, navs }));
    };
    await essai('connexion, aucun onglet du site', [], (c) => c.ouvrirPanneauAccueil(null));
    await essai('connexion, un onglet vinted.fr au repos qui ne répond pas', [{ id: 5, url: 'https://www.vinted.fr/catalog', status: 'complete', active: false, windowId: 1 }], (c) => c.ouvrirPanneauAccueil(null));
    await essai('icône hors des sites, pas connecté', [{ id: 6, url: 'https://exemple.fr/', status: 'complete', active: true, windowId: 1 }], (c) => c.ouvrirPanneauConnexion({ id: 6, url: 'https://exemple.fr/', status: 'complete', active: true, windowId: 1 }));
    await essai('icône sur vinted.fr qui ne répond pas', [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete', active: true, windowId: 1 }], (c) => c.ouvrirPanneauConnexion({ id: 7, url: 'https://www.vinted.fr/', status: 'complete', active: true, windowId: 1 }));
  }
  console.log('Désinstallation');
  {
    // 29 déc. (Julien : « laisse tomber ça ») : un dossier chargé à la main ⇒ RIEN ne s'ouvre quand il la retire ;
    //    une extension du Chrome Web Store ⇒ la page, qui ne mène qu'à SA fiche du Store (jamais un zip).
    for (const t of ['development', 'sideload', 'other', '']) {
      const f = faireFond({ src, manifeste: { version: '5.800.0' }, installType: t || undefined });
      await new Promise((r) => setTimeout(r, 20));
      const l = f.j.desinstallation || [];
      dit(l.length >= 1 && l[l.length - 1] === '' && !l.some((u) => u), `D0 · installée « ${t || 'pas su'} » : adresse de désinstallation vide, rien ne s'ouvre`, JSON.stringify(l));
    }
    const f = faireFond({ src, manifeste: { version: '5.800.0' }, installType: 'normal' });
    await new Promise((r) => setTimeout(r, 20));
    const u = (f.j.desinstallation || []).slice(-1)[0] || '';
    dit(u === 'https://vrm.center/extension-desinstallee.html?store=abcdefghijklmnopabcdefghijklmnop&v=5.800.0' && !/zip/i.test(u), 'D1 · Chrome Web Store : la page, l’identifiant de l’extension (sa fiche) et la version seuls', JSON.stringify(f.j.desinstallation));
  }
  const html = fs.readFileSync(path.join(RACINE, 'public', 'extension-desinstallee.html'), 'utf8');
  const js = fs.readFileSync(path.join(RACINE, 'public', 'extension-desinstallee.js'), 'utf8');
  const sansCommentaires = (t) => t.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const page = sansCommentaires(html) + '\n' + sansCommentaires(js);
  dit(/data-t="donnees"/.test(html) && /restent dans VRM/.test(html) && /id="reinstaller"[^>]*hidden/.test(html) && !/zip|\/aide\/extension/i.test(sansCommentaires(html) + sansCommentaires(js)) && /chromewebstore\.google\.com\/detail\/' \+ store/.test(js), 'D2a · « tes données restent dans VRM » ; « Réinstaller » seulement vers SA fiche du Chrome Web Store, jamais un zip');
  dit(/<textarea id="pourquoi"/.test(html) && /facultatif/.test(html) && !/required/.test(html), 'D2b · « Pourquoi tu pars ? » facultatif');
  dit(!/\bfetch\s*\(|XMLHttpRequest|sendBeacon|<form\b|\.submit\s*\(|navigator\.sendBeacon|new\s+Image\s*\(/.test(page), 'D2c · aucun envoi réseau depuis la page');
  dit(/'mailto:'\s*\+\s*email/.test(js) && /VRM_EDITEUR/.test(js) && /\/legal\/editeur\.js/.test(html), 'D2d · un mailto vers l’adresse de contact de /legal/editeur.js');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) dit(new RegExp('\\b' + l + ':\\s*\\{\\s*titre:').test(js), 'D2e · textes en ' + l);
  // Le vrai script, dans un faux document : le mailto porte SON texte et la version ; vide ⇒ rien.
  {
    const el = {}; const mk = (id, attrs = {}) => (el[id] = { id, attrs: Object.assign({}, attrs), hidden: false, value: '', textContent: '', ecoutes: {}, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] == null ? null : this.attrs[k]; }, addEventListener(t, fn) { this.ecoutes[t] = fn; } });
    mk('pourquoi'); mk('envoyer', { href: '#', 'aria-disabled': 'true' }); const body = mk('body');
    const ctx = { window: { VRM_EDITEUR: { email: 'contact@exemple.invalid' } }, navigator: { languages: ['fr-FR'] }, location: { search: '?v=5.800.0' }, URLSearchParams,
      document: { documentElement: {}, body, querySelectorAll: () => [], querySelector: () => null, getElementById: (id) => el[id] } };
    ctx.window.VRM_EDITEUR.email = 'contact@exemple.fr';
    vm.createContext(ctx); vm.runInContext(js, ctx);
    const b = el.envoyer;
    const vide = b.getAttribute('aria-disabled') === 'true' && b.getAttribute('href') === '#';
    el.pourquoi.value = 'Trop de notifications'; el.pourquoi.ecoutes.input();
    const h = b.getAttribute('href') || '';
    dit(vide && h.startsWith('mailto:contact@exemple.fr?subject=') && decodeURIComponent(h.split('&body=')[1] || '').includes('Trop de notifications') && decodeURIComponent(h).includes('5.800.0') && b.getAttribute('aria-disabled') === 'false', 'D2f · vide ⇒ bouton éteint ; écrit ⇒ mailto avec SON texte et la version', h);
  }
  const fonctions = fs.readdirSync(path.join(RACINE, 'api')).filter((x) => x.endsWith('.js'));
  dit(fonctions.length <= 12, 'D3 · 12 fonctions api/ au plus', String(fonctions.length));

  console.log('Accord pour la session Vinted');
  const badge = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
  const popup = fs.readFileSync(path.join(EXT, 'popup.js'), 'utf8');
  // 5.818 : les mots sont dans vrm-ui.js (cinq langues) — on lit ce que CHAQUE surface montre vraiment : ses clés, traduites.
  const mots = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
  const texteDe = (src, langue) => [...new Set([...src.matchAll(/'(jt_\w+)'/g)].map((m) => m[1]))].map((k) => (new RegExp('^\\s*' + k + ':.*?\\b' + langue + ': (["\'])(.*?)\\1[,} ]', 'm').exec(mots) || [])[2] || '').join(' · ');
  // (1er janv., 1c05986e3c) La phrase ne promet que ce qui est vrai : c'est la SESSION qui attend l'accord (« Rien ne part » couvrait
  // aussi ce que l'extension lit déjà). Le contrôle exige la phrase exacte.
  const clair = (src) => { const t = texteDe(src, 'fr'); return /jetons de connexion Vinted/.test(t) && /ton espace VRM/.test(t) && /Ta session ne part pas sans ton accord/.test(t) && /href(?:="| = ')https:\/\/vrm\.center\/legal\/extension\.html/.test(src) && ['en', 'es', 'it', 'de'].every((l) => /Vinted/.test(texteDe(src, l)) && /VRM/.test(texteDe(src, l))); };
  dit(clair(badge), 'C1a · carte du logo : quoi, où, « ta session ne part pas sans ton accord », lien confidentialité');
  dit(clair(popup), 'C1b · fenêtre de l’extension : pareil');

  console.log(ko ? `\n❌ ${ko} contrôle(s) en échec` : '\n✅ tout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
