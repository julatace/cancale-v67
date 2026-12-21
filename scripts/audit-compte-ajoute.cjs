// ════════════════════════════════════════════════════════════════════════════
//  « UN COMPTE AJOUTÉ » — LE FOND DE L'EXTENSION (19 déc., ext. 5.724 `compteajoute`)
//
//  Julien : « une animation dans VRM quand un compte est ajouté, lorsqu'on est sur l'app et quand l'extension capte un
//  nouveau compte ». Le fond note le compte NEUF (`noterComptesAjoutes`) ; le panneau le montre une fois.
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`), tout est inventé :
//   C1  compte Vinted capté, ABSENT de VRM ⇒ UN évènement (site, id, pseudo, source extension) ; 10 captures de plus ⇒ un seul ;
//   C2  compte Vinted capté, DÉJÀ dans VRM (une autre machine l'avait relié) ⇒ rien ;
//   C3  « pas su » (lecture de vinted_accounts en panne) ⇒ rien (pas su ne vaut pas oui) ;
//   C4  la photo : la PLUS GRANDE connue (full_size_url, sinon la plus grande vignette), jamais une petite ;
//   C5  Kops / V-Tools : source « outil », via kops|vtools ; la même clé redite ⇒ rien ;
//   C6  le panneau : `comptesAjoutes` liste ce qui n'est pas vu ; `vus` le marque ; la liste suivante est vide ;
//   C7  un évènement de plus de 24 h n'est plus montré ;
//   C8  Leboncoin / Vestiaire : la photo vient de `vrmAvatarsSites` (lue au passage), aucune requête au site.
//  `--src chemin` : une autre copie (sur origin/main : rouge).
// ════════════════════════════════════════════════════════════════════════════
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? '✅' : '❌'} ${quoi}${det ? ' — ' + det : ''}`); };
const essaie = async (quoi, fn) => { try { await fn(); } catch (e) { ko++; console.log(`❌ ${quoi} — a levé : ${e && e.message}`); } };
const attendre = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const jwt = (acc, n) => `${b64({ alg: 'none' })}.${b64({ account_id: acc, n })}.sig`;
const BADGE = { from: 'vrm-badge' };

function monter({ store = {}, lignes = {}, dansVrm = [], lectureComptesKO = false } = {}) {
  const f = faireFond({ src: cheminSource(), store, lignes, vrm: () => ({ status: 200, body: { ok: true } }) });
  const { ctx } = f;
  const cookies = { access_token_web: jwt(5151, 1), refresh_token_web: 'r1', anon_id: 'a1' };
  ctx.getCookie = async (_d, nom) => cookies[nom] || null;
  ctx.blockedAccounts = async () => new Set();
  ctx.unblockedAccounts = async () => new Set();
  ctx.compteRefuse = async () => false;
  ctx.nomCompteCapte = async () => 'sneakers_lea';
  const fetch0 = ctx.fetch;
  f.ecritsComptes = 0;
  ctx.fetch = async (url, opts = {}) => {
    const u = String(url), m = String(opts.method || 'GET').toUpperCase();
    if (/\/rest\/v1\/vinted_accounts/.test(u) && m === 'POST') { f.ecritsComptes++; return { ok: true, status: 201, headers: { get: () => 'application/json' }, json: async () => [], text: async () => '' }; }
    if (/\/rest\/v1\/vinted_accounts\?/.test(u) && m === 'GET') {
      if (lectureComptesKO) return { ok: false, status: 522, headers: { get: () => 'text/html' }, json: async () => { throw new Error('html'); }, text: async () => '<html>522</html>' };
      const id = (/vinted_user_id=eq\.(\d+)/.exec(u) || [])[1];
      const rows = dansVrm.filter((x) => String(x) === id).map((x) => ({ vinted_user_id: String(x) }));
      return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => rows, text: async () => JSON.stringify(rows) };
    }
    return fetch0(url, opts);
  };
  const evts = () => ((f.store.vrmComptesAjoutes || {}).evts || []);
  return Object.assign(f, { cookies, evts });
}

(async () => {
  await essaie('C1', async () => {
    const f = monter();
    if (typeof f.ctx.noterComptesAjoutes !== 'function') { dit(false, 'C1 · le fond sait noter un compte ajouté (`noterComptesAjoutes`)', 'absente'); return; }
    await f.ctx.captureDomain('www.vinted.fr'); await attendre(120);
    let e = f.evts();
    dit(e.length === 1 && e[0].site === 'vinted' && e[0].id === '5151' && e[0].nom === 'sneakers_lea' && e[0].source === 'extension', 'C1 · compte Vinted absent de VRM, capté : UN évènement (vinted, 5151, sneakers_lea, extension)', JSON.stringify(e));
    for (let i = 0; i < 10; i++) { f.cookies.access_token_web = jwt(5151, i + 2); await f.ctx.captureDomain('www.vinted.fr'); }
    await attendre(120);
    e = f.evts();
    dit(e.length === 1, 'C1 · 10 captures de plus du même compte : toujours un seul évènement', e.length + ' évènement(s)');
    // Même si la mémoire « déjà écrit » de ce Chrome est perdue : la clé déjà dite ne revient jamais.
    delete f.store.vrmCompteEcrit; delete f.store.vrmComptesConnusIci;
    await f.ctx.noterComptesAjoutes([{ site: 'vinted', id: '5151', nom: 'sneakers_lea', source: 'extension' }]); await attendre();
    dit(f.evts().length === 1, 'C1 · la même clé redite (mémoire de capture perdue) : rien de plus', f.evts().length + ' évènement(s)');
  });

  await essaie('C2', async () => {
    const f = monter({ dansVrm: [5151] });
    await f.ctx.captureDomain('www.vinted.fr'); await attendre(120);
    dit(f.ecritsComptes >= 1 && f.evts().length === 0, 'C2 · compte déjà dans VRM (relié ailleurs) : écrit, mais AUCUNE animation', `${f.ecritsComptes} écriture(s), ${f.evts().length} évènement(s)`);
  });

  await essaie('C3', async () => {
    const f = monter({ lectureComptesKO: true });
    await f.ctx.captureDomain('www.vinted.fr'); await attendre(120);
    dit(f.evts().length === 0, 'C3 · « pas su » (lecture en panne) : rien n’est annoncé', f.evts().length + ' évènement(s)');
  });

  await essaie('C4', async () => {
    const photo = { url: 'https://images1.vinted.net/banc/p50.jpg', thumbnails: [{ type: 'thumb50', url: 'https://images1.vinted.net/banc/p50.jpg' }, { type: 'thumb310', url: 'https://images1.vinted.net/banc/p310.jpg' }, { type: 'thumb100', url: 'https://images1.vinted.net/banc/p100.jpg' }] };
    const f = monter({ lignes: { harvest_5151_profile: { payload: { user: { id: 5151, login: 'sneakers_lea', photo } } } } });
    await f.ctx.captureDomain('www.vinted.fr'); await attendre(120);
    const e = f.evts()[0] || {};
    dit(e.photo === 'https://images1.vinted.net/banc/p310.jpg', 'C4 · sans full_size_url : la PLUS GRANDE vignette (310), jamais la 50', e.photo);
    const g = monter({ lignes: { harvest_5151_profile: { payload: { user: { photo: Object.assign({ full_size_url: 'https://images1.vinted.net/banc/full.jpg' }, photo) } } } } });
    await g.ctx.captureDomain('www.vinted.fr'); await attendre(120);
    dit((g.evts()[0] || {}).photo === 'https://images1.vinted.net/banc/full.jpg', 'C4 · full_size_url connue : elle passe en premier', (g.evts()[0] || {}).photo);
  });

  await essaie('C5', async () => {
    const f = monter();
    await f.ctx.noterComptesAjoutes([{ site: 'vinted', id: '7001', nom: 'kicks_paris', source: 'outil', via: 'vtools' }, { site: 'vinted', id: '7002', nom: 'drop_marseille', source: 'outil', via: 'kops' }]); await attendre();
    const e = f.evts();
    dit(e.length === 2 && e[0].source === 'outil' && e[0].via === 'vtools' && e[1].via === 'kops', 'C5 · Kops / V-Tools : deux comptes, source « outil », via vtools et kops', JSON.stringify(e.map((x) => [x.id, x.source, x.via])));
    await f.ctx.noterComptesAjoutes([{ site: 'vinted', id: '7001', nom: 'kicks_paris', source: 'outil', via: 'vtools' }]); await attendre();
    dit(f.evts().length === 2, 'C5 · le même compte relu par l’outil : rien de plus', f.evts().length + ' évènement(s)');
  });

  await essaie('C6', async () => {
    const f = monter();
    await f.ctx.noterComptesAjoutes([{ site: 'vinted', id: '7001', nom: 'kicks_paris', source: 'outil', via: 'vtools' }]); await attendre();
    const r1 = await f.envoyer(Object.assign({ action: 'comptesAjoutes' }, BADGE), {});
    dit(r1 && r1.ok && Array.isArray(r1.evts) && r1.evts.length === 1 && r1.evts[0].cle === 'vinted:id:7001', 'C6 · le panneau demande : un compte à montrer', JSON.stringify(r1));
    const r2 = await f.envoyer(Object.assign({ action: 'comptesAjoutes', vus: ['vinted:id:7001'] }, BADGE), {});
    const r3 = await f.envoyer(Object.assign({ action: 'comptesAjoutes' }, BADGE), {});
    dit(r2 && r2.ok && r3 && r3.ok && r3.evts.length === 0, 'C6 · montré puis « vu » : plus rien à montrer', JSON.stringify(r3));
  });

  await essaie('C7', async () => {
    const vieux = { cle: 'vinted:id:9', site: 'vinted', id: '9', nom: 'ancien', source: 'extension', at: Date.now() - 25 * 3600e3 };
    const f = monter({ store: { vrmComptesAjoutes: { v: 1, evts: [vieux] } } });
    const r = await f.envoyer(Object.assign({ action: 'comptesAjoutes' }, BADGE), {});
    dit(r && r.ok && r.evts.length === 0, 'C7 · un évènement de plus de 24 h n’est plus montré', JSON.stringify(r));
  });

  await essaie('C8', async () => {
    const f = monter({ store: { vrmAvatarsSites: { 'leboncoin:abc-12': { url: 'https://img.leboncoin.fr/api/v1/tenants/banc/avatar.jpg', at: Date.now() } } } });
    const avant = (f.j.ailleurs || []).length;
    await f.ctx.noterComptesAjoutes([{ site: 'leboncoin', id: 'abc-12', nom: 'Atelier Lyon', source: 'extension' }, { site: 'vestiaire', id: '88', nom: 'vc_shop', source: 'extension' }]); await attendre();
    const e = f.evts();
    dit(e.length === 2 && e[0].photo === 'https://img.leboncoin.fr/api/v1/tenants/banc/avatar.jpg' && e[1].photo === '', 'C8 · Leboncoin : la photo lue au passage ; Vestiaire sans photo : vide (l’initiale)', JSON.stringify(e.map((x) => [x.site, x.photo])));
    dit((f.j.ailleurs || []).length === avant, 'C8 · aucune requête au site pour la photo', String((f.j.ailleurs || []).length - avant));
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-compte-ajoute : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
