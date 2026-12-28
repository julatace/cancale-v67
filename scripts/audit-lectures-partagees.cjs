// ════════════════════════════════════════════════════════════════════════════
//  « Une lecture identique ne part qu'une fois » (src/lecturesPartagees.js) —
//  la VRAIE règle EXÉCUTÉE contre un faux `fetch` qui compte ses appels.
//
//  Ce que la règle doit tenir, et que ce contrôle juge sur ce qui SE PASSE
//  (nombre d'appels réels, corps rendus), jamais sur l'orthographe du code :
//   1. deux lectures identiques simultanées = UN appel, deux corps lisibles ;
//   2. une autre session, une autre page (`Range`) = un autre appel (deux
//      vendeurs ne partagent jamais une réponse) ;
//   3. un ÉCHEC (522) n'est pas gardé : la lecture suivante réessaie, et celle
//      qui attendait voit l'échec (« pas su » reste « pas su ») ;
//   4. un réseau coupé : pareil ;
//   5. une écriture vide tout — y compris une lecture partie AVANT l'écriture
//      et revenue APRÈS ;
//   6. `invalider()` (le signal de l'extension) vide tout ;
//   7. passé la fenêtre, on relit ;
//   8. une autre adresse que notre base, une lecture annulable : jamais
//      partagées ;
//   9. un POST vers nos routes `/api/` vaut une écriture ;
//  10. une lecture PENDUE ne se partage plus au-delà de `VOL_MAX_MS` (22 oct.) ;
//  11. une écriture de lignes NOMMÉES ne vide que ce qui peut les porter (31 oct.) ;
//  12. un passage de FOND déclaré accepte une réponse de moins de 15 s (31 oct.) ;
//  13. une route qui DÉCLARE ses lignes (`vrmEcritLignes`) ne vide que ce qui peut les porter (intégration g1) ;
//  14. deux lectures `no-store` parties au même moment n'en font qu'une ; jamais une réponse finie (4 déc.) ;
//  15. jamais deux lectures identiques EN VOL : retirée par une écriture, la suivante attend sa fin puis part (5 déc.) ;
//  16. un moteur monté en coulisses (27 déc.) ; 17. l'ouverture de l'app (28 déc.) ; 18. la veille retire ce qu'elle a vu écrit (28 déc.).
//  `--prouve` réaffaiblit la règle (cinq mutations) et exige du ROUGE.
//  Lancer : node scripts/audit-lectures-partagees.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const SRC = path.join(__dirname, '..', 'src', 'lecturesPartagees.js');
const BASE = 'https://exemple.supabase.co';

async function charger(texte) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lp-'));
  const f = path.join(dir, 'lp.mjs');
  fs.writeFileSync(f, texte);
  return import(pathToFileURL(f).href);
}

async function verifier(mod) {
  let ko = 0; const echecs = [];
  const dit = (c, m, d) => { if (!c) { ko++; echecs.push(m); } if (!process.env.SILENCE) console.log((c ? '  ✅ ' : '  ❌ ') + m + (d != null ? ' — ' + d : '')); };
  const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).slice(0, 160)); } };
  let t = 1000; const maintenant = () => t;
  const faux = () => {
    const appels = [];
    let suite = () => new Response(JSON.stringify([{ id: 'x', n: appels.length }]), { status: 200, headers: { 'content-type': 'application/json' } });
    const f = (url, init) => { appels.push({ url, init }); const r = suite(url, init); return r instanceof Promise ? r : Promise.resolve(r); };
    return { f, appels, servir: (g) => { suite = g; } };
  };
  const H = (auth, extra = {}) => ({ headers: { apikey: 'k', Authorization: 'Bearer ' + auth, ...extra } });
  const U = BASE + '/rest/v1/app_data?id=eq.main&select=data';

  await essaie('1. simultanées', async () => {
    const F = faux(); const lp = mod.creerLecturesPartagees(F.f, BASE, { maintenant });
    const [a, b] = await Promise.all([lp.fetch(U, H('A')), lp.fetch(U, H('A'))]);
    const [ja, jb] = await Promise.all([a.json(), b.json()]);
    dit(F.appels.length === 1, '1. deux lectures identiques simultanées : un seul appel', F.appels.length);
    dit(ja[0].id === 'x' && jb[0].id === 'x', '1. et chacune lit son corps', JSON.stringify([ja, jb]));
  });
  await essaie('2. clés', async () => {
    const F = faux(); const lp = mod.creerLecturesPartagees(F.f, BASE, { maintenant });
    await Promise.all([lp.fetch(U, H('A')), lp.fetch(U, H('B'))]);
    dit(F.appels.length === 2, '2. deux sessions (deux vendeurs) : deux appels, jamais une réponse partagée', F.appels.length);
    await Promise.all([lp.fetch(U, H('A', { Range: '0-999' })), lp.fetch(U, H('A', { Range: '1000-1999' }))]);
    dit(F.appels.length === 4, '2. deux pages `Range` : deux appels', F.appels.length);
  });
  await essaie('3. échec', async () => {
    const F = faux(); const lp = mod.creerLecturesPartagees(F.f, BASE, { maintenant });
    F.servir(() => new Response('<html>522</html>', { status: 522, headers: { 'content-type': 'text/html' } }));
    const [a, b] = await Promise.all([lp.fetch(U, H('A')), lp.fetch(U, H('A'))]);
    dit(!a.ok && !b.ok, '3. une lecture qui attendait voit l’ÉCHEC (pas su), pas une réponse inventée', `${a.status}/${b.status}`);
    F.servir(() => new Response('[]', { status: 200 }));
    const c = await lp.fetch(U, H('A'));
    dit(c.ok && F.appels.length === 2, '3. l’échec n’est pas gardé : la lecture suivante réessaie', `appels ${F.appels.length}, statut ${c.status}`);
  });
  await essaie('4. réseau', async () => {
    const F = faux(); const lp = mod.creerLecturesPartagees(F.f, BASE, { maintenant });
    F.servir(() => Promise.reject(new TypeError('Failed to fetch')));
    let rejet = 0; await lp.fetch(U, H('A')).catch(() => { rejet++; });
    F.servir(() => new Response('[]', { status: 200 }));
    const c = await lp.fetch(U, H('A'));
    dit(rejet === 1 && c.ok && F.appels.length === 2, '4. réseau coupé : rejeté, puis relu (jamais figé)', `rejets ${rejet}, appels ${F.appels.length}`);
  });
  await essaie('5. écriture', async () => {
    const F = faux(); const lp = mod.creerLecturesPartagees(F.f, BASE, { maintenant });
    await lp.fetch(U, H('A'));
    await lp.fetch(BASE + '/rest/v1/app_data', { method: 'POST', body: '[]', headers: { Authorization: 'Bearer A' } });
    await lp.fetch(U, H('A'));
    dit(F.appels.filter((x) => !x.init || !x.init.method).length === 2, '5. une écriture vide tout : la lecture d’après relit', F.appels.length);
    // Une lecture partie AVANT une écriture, revenue APRÈS, n'est pas gardée.
    lp.invalider();
    let libere; F.servir(() => new Promise((r) => { libere = () => r(new Response('[1]', { status: 200 })); }));
    const enVol = lp.fetch(U, H('A'));
    const avant = F.appels.length;
    F.servir(() => new Response('[]', { status: 201 }));
    await lp.fetch(BASE + '/rest/v1/app_data', { method: 'PATCH', body: '{}', headers: { Authorization: 'Bearer A' } });
    libere(); await enVol;
    F.servir(() => new Response('[2]', { status: 200 }));
    const apres = await (await lp.fetch(U, H('A'))).json();
    dit(apres[0] === 2 && F.appels.length === avant + 2, '5. une lecture partie avant une écriture n’est pas resservie après', `rendu ${JSON.stringify(apres)}`);
  });
  await essaie('6. signal', async () => {
    const F = faux(); const lp = mod.creerLecturesPartagees(F.f, BASE, { maintenant });
    await lp.fetch(U, H('A')); lp.invalider(); await lp.fetch(U, H('A'));
    dit(F.appels.length === 2, '6. le signal de l’extension (`invalider`) fait relire', F.appels.length);
  });
  await essaie('7. fenêtre', async () => {
    const F = faux(); const lp = mod.creerLecturesPartagees(F.f, BASE, { maintenant });
    await lp.fetch(U, H('A')); t += 500; await lp.fetch(U, H('A'));
    dit(F.appels.length === 1, '7. dans la fenêtre : la même réponse (une lecture évitée)', F.appels.length);
    t += mod.FENETRE_MS + 10; await lp.fetch(U, H('A'));
    dit(F.appels.length === 2, '7. passé la fenêtre : on relit', F.appels.length);
  });
  await essaie('8. hors champ', async () => {
    const F = faux(); const lp = mod.creerLecturesPartagees(F.f, BASE, { maintenant });
    await Promise.all([lp.fetch('https://vrm.center/api/sante'), lp.fetch('https://vrm.center/api/sante')]);
    dit(F.appels.length === 2, '8. une autre adresse que notre base n’est jamais partagée', F.appels.length);
    const ac = { signal: {} };
    await Promise.all([lp.fetch(U, { ...H('A'), ...ac }), lp.fetch(U, { ...H('A'), ...ac })]);
    dit(F.appels.length === 4, '8. une lecture annulable (`signal`) passe telle quelle', F.appels.length);
  });
  // 9. Nos routes serveur (`/api/…`) écrivent en base côté serveur : un POST vers
  //    elles vaut une écriture (banc revendeurs, 16 octobre : « Lire davantage de
  //    commandes » restait affiché sous « Lecture terminée », la relecture de
  //    `ebay_orders` rendait la ligne d'avant). Une lecture GET d'une route, elle,
  //    ne vide rien.
  await essaie('9. route serveur', async () => {
    const F = faux(); const lp = mod.creerLecturesPartagees(F.f, BASE, { maintenant, origine: 'https://vrm.center' });
    await lp.fetch(U, H('A'));
    await lp.fetch('/api/ebay', { method: 'POST', body: '{}' });
    await lp.fetch(U, H('A'));
    dit(F.appels.filter((x) => x.url === U).length === 2, '9. un POST vers /api/ (relatif) vide tout : la lecture d’après relit', F.appels.length);
    await lp.fetch('https://vrm.center/api/ebay', { method: 'POST', body: '{}' });
    await lp.fetch(U, H('A'));
    dit(F.appels.filter((x) => x.url === U).length === 3, '9. un POST vers https://vrm.center/api/ vide tout aussi', F.appels.length);
    await lp.fetch('/api/sante');
    await lp.fetch(U, H('A'));
    dit(F.appels.filter((x) => x.url === U).length === 3, '9. une lecture GET d’une route ne vide rien', F.appels.length);
  });
  // 10. (22 oct., revue) Une lecture PERDUE (réseau qui change, iPhone qui se
  //     réveille) ne répond jamais. Partagée sans limite, elle captait toutes
  //     les lectures identiques jusqu'à une écriture : « ↻ Actualiser » de
  //     l'écran Leboncoin ne relançait plus rien. Elle se partage tant qu'elle
  //     est jeune (deux lectures simultanées = un appel), plus au-delà de
  //     `VOL_MAX_MS` : la suivante repart sur le réseau, et elle répond.
  await essaie('10. lecture pendue', async () => {
    const F = faux(); const lp = mod.creerLecturesPartagees(F.f, BASE, { maintenant });
    const VOL = mod.VOL_MAX_MS || 8000;
    F.servir(() => new Promise(() => {}));          // ne répond jamais
    lp.fetch(U, H('A'));
    t += 100;
    lp.fetch(U, H('A'));
    dit(F.appels.length === 1, '10. une lecture en cours, jeune : partagée (un seul appel)', F.appels.length);
    F.servir(() => new Response('[{"id":"frais"}]', { status: 200 }));
    t += VOL + 10;
    const r = await Promise.race([lp.fetch(U, H('A')), new Promise((ok) => setTimeout(() => ok(null), 300))]);
    const j = r ? await r.json() : null;
    dit(F.appels.length === 2 && !!j && j[0].id === 'frais', '10. une lecture pendue depuis plus longtemps ne capte plus la suivante : elle repart sur le réseau et répond', `appels ${F.appels.length}, rendu ${JSON.stringify(j)}`);
  });
  // 11. (31 oct., banc vitesse) Une écriture de LIGNES NOMMÉES ne vide que les
  //     lectures qui peuvent les porter. Mesuré : la publication de
  //     `widget_stats` au démarrage faisait relire `lbc_ventes`, `ebay_orders`…
  //     Mais toute lecture qui PEUT porter la ligne écrite (même id, motif
  //     `like` qui la couvre, liste `in.`, aucun filtre d'id) est relue — y
  //     compris une lecture partie avant l'écriture et revenue après ; et une
  //     écriture qu'on ne sait pas nommer (`main`, filtre `like`, autre table,
  //     corps illisible) vide tout, comme avant.
  await essaie('11. écriture nommée', async () => {
    const F = faux(); const lp = mod.creerLecturesPartagees(F.f, BASE, { maintenant });
    const R = (q) => BASE + '/rest/v1/app_data?' + q;
    const lect = ['id=eq.lbc_ventes&select=data', 'id=eq.widget_stats&select=data', 'id=like.widget_*&select=id', 'id=in.(a,widget_stats)&select=id', 'select=id&limit=1', 'id=like.harvest_%25_txn_%25&select=id'];
    const lire = () => Promise.all(lect.map((q) => lp.fetch(R(q), H('A'))));
    const n = (q) => F.appels.filter((x) => x.url === R(q)).length;
    await lire();
    await lp.fetch(R('on_conflict=id'), { method: 'POST', body: JSON.stringify([{ id: 'widget_stats', data: {} }]), headers: { Authorization: 'Bearer A' } });
    await lire();
    dit(n(lect[0]) === 1 && n(lect[5]) === 1, '11. une écriture de `widget_stats` ne fait pas relire `lbc_ventes` ni les transactions', `${n(lect[0])}/${n(lect[5])}`);
    dit([1, 2, 3, 4].every((i) => n(lect[i]) === 2), '11. … mais relire tout ce qui peut la porter (même id, `like`, `in.`, sans filtre)', [1, 2, 3, 4].map((i) => n(lect[i])).join('/'));
    // partie AVANT l'écriture, revenue APRÈS : pas resservie
    let libere; F.servir(() => new Promise((r) => { libere = () => r(new Response('[1]', { status: 200 })); }));
    t += mod.FENETRE_MS + 100;
    const enVol = lp.fetch(R(lect[1]), H('A'));
    F.servir(() => new Response('[]', { status: 201 }));
    await lp.fetch(R('id=eq.widget_stats'), { method: 'PATCH', body: '{}', headers: { Authorization: 'Bearer A' } });
    libere(); await enVol;
    F.servir(() => new Response('[2]', { status: 200 }));
    const apres = await (await lp.fetch(R(lect[1]), H('A'))).json();
    dit(apres[0] === 2, '11. une lecture de la ligne partie avant son écriture n’est pas resservie après', JSON.stringify(apres));
    // ce qu'on ne sait pas nommer vide tout
    for (const [q, init] of [['on_conflict=id', { method: 'POST', body: JSON.stringify({ id: 'main', data: {} }) }], ['id=like.widget_*', { method: 'DELETE' }], ['on_conflict=id', { method: 'POST', body: '[]' }]]) {
      const avant = n(lect[0]);
      await lp.fetch(R(lect[0]), H('A'));
      const lu = n(lect[0]);
      await lp.fetch(R(q), { ...init, headers: { Authorization: 'Bearer A' } });
      await lp.fetch(R(lect[0]), H('A'));
      dit(n(lect[0]) === lu + 1, `11. une écriture qu’on ne sait pas nommer vide tout (${init.method} ${q} ${init.body || ''})`, `${avant}→${lu}→${n(lect[0])}`);
    }
    const V = BASE + '/rest/v1/vinted_accounts?select=*';
    await lp.fetch(V, H('A'));
    await lp.fetch(BASE + '/rest/v1/vinted_accounts?id=eq.3', { method: 'DELETE', headers: { Authorization: 'Bearer A' } });
    await lp.fetch(V, H('A'));
    dit(F.appels.filter((x) => x.url === V).length === 2, '11. une écriture d’une autre table vide tout', F.appels.filter((x) => x.url === V).length);
  });
  // 12. (31 oct.) Un passage de FOND déclaré (`vrmFond`) accepte une réponse
  //     réussie de moins de `FENETRE_FOND_MS` ; une lecture ordinaire, non.
  //     Jamais d'avant une écriture de la ligne, ni d'avant un signal.
  await essaie('12. fond', async () => {
    const F = faux(); const lp = mod.creerLecturesPartagees(F.f, BASE, { maintenant });
    const FOND = mod.FENETRE_FOND_MS || 0;
    const fond = (a) => ({ ...H(a), vrmFond: true });
    await lp.fetch(U, H('A'));
    t += mod.FENETRE_MS + 500;
    await lp.fetch(U, fond('A'));
    dit(F.appels.length === 1 && FOND > mod.FENETRE_MS, '12. un passage de fond, 2,5 s après : la même réponse (une lecture évitée)', F.appels.length);
    await lp.fetch(U, H('A'));
    dit(F.appels.length === 2, '12. … une lecture ordinaire au même moment relit', F.appels.length);
    t += 500; await lp.fetch(U, fond('B'));
    dit(F.appels.length === 3, '12. une autre session ne reçoit jamais la réponse d’une autre, même en fond', F.appels.length);
    t += FOND + 10; await lp.fetch(U, fond('A'));
    dit(F.appels.length === 4, '12. passé la fenêtre de fond : on relit', F.appels.length);
    await lp.fetch(BASE + '/rest/v1/app_data?on_conflict=id', { method: 'POST', body: JSON.stringify({ id: 'main', data: {} }), headers: { Authorization: 'Bearer A' } });
    t += 100; await lp.fetch(U, fond('A'));
    dit(F.appels.length === 6, '12. une écriture de la ligne : le fond relit aussi', F.appels.length);
    lp.invalider(); t += 100; await lp.fetch(U, fond('A'));
    dit(F.appels.length === 7, '12. un signal de l’extension : le fond relit aussi', F.appels.length);
    F.servir(() => new Response('<html>522</html>', { status: 522 }));
    t += 100; lp.invalider(); await lp.fetch(U, H('A'));
    F.servir(() => new Response('[]', { status: 200 }));
    t += 100; const r = await lp.fetch(U, fond('A'));
    dit(r.ok && F.appels.length === 9, '12. un échec n’est jamais resservi au fond', `${F.appels.length} · ${r.status}`);
  });
  // 13. (intégration g1, budget Messages) `vrmEcritLignes` : « Lire mes messages eBay » n'écrit que
  //     `ebay_messages{suffixe}` — les commandes eBay lues juste avant restent partagées ; le résumé
  //     des messages (et un `like.` qui peut le porter) est relu ; un préfixe trop court ⇒ tout vidé.
  await essaie('13. route déclarée', async () => {
    const F = faux(); const lp = mod.creerLecturesPartagees(F.f, BASE, { maintenant, origine: 'https://vrm.center' });
    const O = BASE + '/rest/v1/app_data?id=eq.ebay_orders&select=orders:data->orders';
    const M = BASE + '/rest/v1/app_data?id=eq.ebay_messages_2&select=n:data->>nonLus';
    const L = BASE + '/rest/v1/app_data?id=like.ebay_*&select=id';
    await Promise.all([lp.fetch(O, H('A')), lp.fetch(M, H('A')), lp.fetch(L, H('A'))]);
    await lp.fetch('/api/ebay', { method: 'POST', body: '{"action":"messages"}', vrmEcritLignes: ['ebay_messages', 'ebay_tokens'] });
    await Promise.all([lp.fetch(O, H('A')), lp.fetch(M, H('A')), lp.fetch(L, H('A'))]);
    const n = (u) => F.appels.filter((x) => x.url === u).length;
    dit(n(O) === 1, '13. une route qui déclare ses lignes : les commandes eBay restent partagées', n(O));
    dit(n(M) === 2 && n(L) === 2, '13. … la ligne déclarée (et un `like.` qui peut la porter) est relue', `${n(M)} · ${n(L)}`);
    await lp.fetch('/api/ebay', { method: 'POST', body: '{}', vrmEcritLignes: ['eb'] });
    await lp.fetch(O, H('A'));
    dit(n(O) === 2, '13. un préfixe trop court (pas une déclaration) : tout est vidé', n(O));
    await lp.fetch(BASE + '/rest/v1/app_data?on_conflict=id', { method: 'POST', body: JSON.stringify({ id: 'ebay_orders', data: {} }), vrmEcritLignes: ['ebay_messages'] });
    await lp.fetch(O, H('A'));
    dit(n(O) === 3, '13. une écriture vers la BASE ne se déclare pas : sa ligne est relue', n(O));
  });
  // 14. (4 déc., audit-vitesse) `cache: 'no-store'` (« une réponse NEUVE ») : deux lectures identiques parties au MÊME
  //     moment n'en font qu'une ; mais jamais une réponse FINIE, ni une lecture partie il y a plus de 100 ms, ni une
  //     partie avant une écriture.
  await essaie('14. no-store', async () => {
    const NS = (a) => ({ ...H(a), cache: 'no-store' });
    const F = faux(); const lp = mod.creerLecturesPartagees(F.f, BASE, { maintenant });
    const [a, b] = await Promise.all([lp.fetch(U, NS('A')), lp.fetch(U, NS('A'))]);
    const [ja, jb] = await Promise.all([a.json(), b.json()]);
    dit(F.appels.length === 1 && ja[0].id === 'x' && jb[0].id === 'x', '14. deux lectures no-store simultanées : un seul appel, chacune son corps', F.appels.length);
    t += 10; await lp.fetch(U, NS('A'));
    dit(F.appels.length === 2, '14. une lecture no-store après une réponse FINIE : relue sur le réseau', F.appels.length);
    t += 10; await lp.fetch(U, H('A'));
    dit(F.appels.length === 2, '14. une lecture ordinaire juste après : reçoit la réponse neuve (fenêtre)', F.appels.length);
    const G = faux(); const lp2 = mod.creerLecturesPartagees(G.f, BASE, { maintenant });
    let lacher; G.servir(() => new Promise((ok) => { lacher = () => ok(new Response('[{"id":"y"}]', { status: 200 })); }));
    const p1 = lp2.fetch(U, NS('A'));
    t += (mod.JOINT_STRICT_MS || 100) + 5;
    G.servir(() => new Response('[{"id":"z"}]', { status: 200 }));
    const p2 = lp2.fetch(U, NS('A'));
    dit(G.appels.length === 2, '14. une lecture no-store EN COURS depuis plus de 100 ms n’est pas rejointe', G.appels.length);
    lacher(); await p1; await p2;
    const K = faux(); const lp3 = mod.creerLecturesPartagees(K.f, BASE, { maintenant });
    let lacher3; K.servir(() => new Promise((ok) => { lacher3 = () => ok(new Response('[{"id":"y"}]', { status: 200 })); }));
    const q1 = lp3.fetch(U, NS('A'));
    K.servir(() => new Response('[{"id":"z"}]', { status: 200 }));
    lp3.fetch(BASE + '/rest/v1/app_data?on_conflict=id', { method: 'POST', body: JSON.stringify({ id: 'main', data: {} }) });
    const q2 = lp3.fetch(U, NS('A'));
    const n3 = K.appels.filter((x) => x.url === U).length;
    dit(n3 === 2, '14. une écriture entre deux lectures no-store : la seconde repart sur le réseau', n3);
    lacher3(); await q1; await q2;
    const S = faux(); const lp4 = mod.creerLecturesPartagees(S.f, BASE, { maintenant });
    await Promise.all([lp4.fetch(U, { ...H('A'), cache: 'reload' }), lp4.fetch(U, { ...H('A'), cache: 'reload' })]);
    dit(S.appels.length === 2, '14. un autre mode de cache (`reload`) passe toujours tel quel', S.appels.length);
  });
  // 15. (5 déc., vitesse-ouverture ; banc charge-navigateur « coupe » : `ebay_programmees` ×2 en vol à l'ouverture de Ventes)
  //     Une lecture EN COURS retirée du partage par une écriture (ou un signal) : la lecture identique demandée après ne
  //     la rejoint pas (elle rendrait la ligne d'avant) et ne part pas non plus EN MÊME TEMPS — elle attend la fin de
  //     la première, puis part (réponse neuve). Bornée : une première qui traîne ne la retient pas au-delà de l'attente.
  await essaie('15. jamais deux en vol', async () => {
    const tick = () => new Promise((ok) => setTimeout(ok, 5));
    const F = faux(); const lp = mod.creerLecturesPartagees(F.f, BASE, { maintenant, attenteVol: 80 });
    const P = BASE + '/rest/v1/app_data?id=eq.ebay_programmees&select=items:data->items';
    let lacher; F.servir(() => new Promise((ok) => { lacher = () => ok(new Response('[{"id":"avant"}]', { status: 200 })); }));
    const p1 = lp.fetch(P, H('A'));
    F.servir(() => new Response('[]', { status: 201 }));
    await lp.fetch(BASE + '/rest/v1/app_data?on_conflict=id', { method: 'POST', body: JSON.stringify({ id: 'main', data: {} }), headers: { Authorization: 'Bearer A' } });
    F.servir(() => new Response('[{"id":"apres"}]', { status: 200 }));
    const p2 = lp.fetch(P, H('A'));
    await tick();
    const n = () => F.appels.filter((x) => x.url === P).length;
    dit(n() === 1, '15. la première est retirée par une écriture : la suivante ne part pas tant qu’elle est en vol', n());
    lacher();
    const [j1, j2] = await Promise.all([(await p1).json(), (await p2).json()]);
    dit(n() === 2 && j1[0].id === 'avant' && j2[0].id === 'apres', '15. … elle part à sa fin et rend la réponse NEUVE (jamais celle d’avant l’écriture)', `${n()} · ${j1[0].id}/${j2[0].id}`);
    const G = faux(); const lp2 = mod.creerLecturesPartagees(G.f, BASE, { maintenant, attenteVol: 80 });
    G.servir(() => new Promise(() => {}));            // ne répond jamais
    lp2.fetch(P, H('A'));
    lp2.invalider();
    G.servir(() => new Response('[{"id":"frais"}]', { status: 200 }));
    const r = await Promise.race([lp2.fetch(P, H('A')), new Promise((ok) => setTimeout(() => ok(null), 600))]);
    dit(!!r && G.appels.length === 2, '15. une première qui ne répond pas ne retient la suivante que le temps de l’attente', G.appels.length);
  });
  // 16. (27 déc., vitesse) UN MOTEUR MONTÉ EN COULISSES : pendant `fondPendant`, une lecture faite il y a 10 s sert ; hors de ce moment,
  //     après SON toucher (`finFond`), après une écriture, sur un échec : jamais.
  await essaie('moteur en coulisses', async () => {
    let t = 1e6; const P = BASE + '/rest/v1/app_data?id=eq.moteur&select=id'; const G = faux(); const lp3 = mod.creerLecturesPartagees(G.f, BASE, { maintenant: () => t });
    G.servir(() => new Response('[{"id":"v"}]', { status: 200 }));
    await lp3.fetch(P, H('A')); await new Promise((r) => setTimeout(r, 5));
    t += 10000; if (lp3.fondPendant) lp3.fondPendant(8000);
    await lp3.fetch(P, H('A'));
    dit(G.appels.length === 1, '16a. une lecture identique d’il y a 10 s sert au moteur monté en coulisses', G.appels.length);
    if (lp3.finFond) lp3.finFond();
    await lp3.fetch(P, H('A'));
    dit(G.appels.length === 2, '16b. SON toucher (« Actualiser ») y met fin : la lecture repart', G.appels.length);
    await new Promise((r) => setTimeout(r, 5)); t += 10000; if (lp3.fondPendant) lp3.fondPendant(8000); lp3.invalider();
    await lp3.fetch(P, H('A'));
    dit(G.appels.length === 3, '16c. après un signal ou une écriture : jamais la lecture d’avant', G.appels.length);
    await new Promise((r) => setTimeout(r, 5)); if (lp3.fondPendant) lp3.fondPendant(60000); t += 11000;
    await lp3.fetch(P, H('A'));
    dit(G.appels.length === 4, '16d. ce moment ne dure pas plus de 10 s', G.appels.length);
  });
  // 17. (28 déc., vitesse-reseau) L'OUVERTURE DE L'APP : pendant `ouverturePendant`, une lecture identique RÉUSSIE d'il y a 20 s sert (aucun
  //     module ne relit la même adresse) ; un ÉCHEC n'est jamais gardé ; SON premier toucher y met fin ; au-delà de 40 s, plus rien.
  await essaie('ouverture', async () => {
    let t = 2e6; const P = BASE + '/rest/v1/app_data?id=eq.ouv&select=id'; const G = faux(); const lp4 = mod.creerLecturesPartagees(G.f, BASE, { maintenant: () => t });
    const pause = () => new Promise((r) => setTimeout(r, 5));
    if (lp4.ouverturePendant) lp4.ouverturePendant(40000);
    G.servir(() => new Response('[{"id":"v"}]', { status: 200 }));
    await lp4.fetch(P, H('A')); await pause();
    t += 20000; await lp4.fetch(P, H('A'));
    dit(G.appels.length === 1, '17a. à l’ouverture, une lecture identique réussie d’il y a 20 s sert', G.appels.length);
    const Q = BASE + '/rest/v1/app_data?id=eq.ouv2&select=id';
    G.servir(() => new Response('oups', { status: 522 }));
    await lp4.fetch(Q, H('A')); await pause();
    G.servir(() => new Response('[{"id":"w"}]', { status: 200 }));
    t += 1000; const r2 = await lp4.fetch(Q, H('A'));
    dit(G.appels.length === 3 && r2.status === 200, '17b. un échec à l’ouverture n’est jamais gardé : la lecture suivante réessaie', G.appels.length);
    await pause(); t += 1000; lp4.invalider(); await lp4.fetch(P, H('A'));
    dit(G.appels.length === 4, '17c. après un signal ou une écriture : jamais la lecture d’avant', G.appels.length);
    await pause(); t += 5000; if (lp4.finFond) lp4.finFond(); await lp4.fetch(P, H('A'));
    dit(G.appels.length === 5, '17d. SON premier toucher y met fin', G.appels.length);
    let u = 3e6; const H2 = faux(); const lp5 = mod.creerLecturesPartagees(H2.f, BASE, { maintenant: () => u });
    if (lp5.ouverturePendant) lp5.ouverturePendant(600000);
    H2.servir(() => new Response('[{"id":"v"}]', { status: 200 }));
    u += 41000; await lp5.fetch(P, H('A')); await pause(); u += 5000; await lp5.fetch(P, H('A'));
    dit(H2.appels.length === 2, '17e. l’ouverture ne dure pas plus de 40 s', H2.appels.length);
  });
  // 18. (28 déc., vitesse-reseau) LA VEILLE A VU UNE LIGNE ÉCRITE (`neuf`) : toute lecture gardée qui peut la porter repart — une ligne d'un SITE
  //     (fenêtre de 15 s) comprise, pas seulement les e-mails du serveur — et ceux qui gardent plus longtemps sont prévenus ; une autre ligne reste.
  await essaie('veille precise', async () => {
    let t = 4e6; const G = faux(); const lp6 = mod.creerLecturesPartagees(G.f, BASE, { maintenant: () => t });
    const S = BASE + '/rest/v1/app_data?id=eq.ebay_listings&select=id', A = BASE + '/rest/v1/app_data?id=eq.autre_ligne&select=id';
    G.servir(() => new Response('[{"id":"v"}]', { status: 200 }));
    await lp6.fetch(S, H('A')); await lp6.fetch(A, H('A')); await new Promise((r) => setTimeout(r, 5));
    const vus = []; lp6.abonner('app_data?id=eq.ebay_listings&select=id', (info) => vus.push(info));
    t += 1000; lp6.neuf(['ebay_listings']);
    await lp6.fetch(S, H('A')); await lp6.fetch(A, H('A'));
    const nS = G.appels.filter((x) => x.url === S).length, nA = G.appels.filter((x) => x.url === A).length;
    dit(nS === 2, '18a. la veille voit `ebay_listings` écrite : sa lecture gardée repart', nS);
    dit(nA === 1, '18b. … une autre ligne reste partagée', nA);
    dit(vus.length === 1 && vus[0] && Array.isArray(vus[0].ids) && vus[0].ids[0] === 'ebay_listings', '18c. … et ceux qui gardent plus longtemps sont prévenus de CETTE ligne', JSON.stringify(vus));
  });
  return { ko, echecs };
}

(async () => {
  const texte = fs.readFileSync(SRC, 'utf8');
  console.log('── src/lecturesPartagees.js');
  const r = await verifier(await charger(texte));
  let ko = r.ko;
  if (process.argv.includes('--prouve')) {
    const MUT = {
      // (28 déc.) le motif suit le code d'aujourd'hui (la génération du serveur, 27 déc.) : la même règle, « un échec n'est jamais gardé ».
      'echec-garde': [/if \(!r \|\| !r\.ok \|\| \(servi \? monGs !== genServeur : monGen !== gen\)\) \{ cache\.delete\(cle\); return; \}/, 'if ((servi ? monGs !== genServeur : monGen !== gen)) { cache.delete(cle); return; }'],
      'sans-session': [/const cle = url \+ '\\n' \+ ENTETES_CLE\.map\(\(n\) => lireEntete\(h, n\)\)\.join\('\\n'\);/, "const cle = url;"],
      'route-ignoree': [/const versRoute = [^;]+;/, 'const versRoute = false;'],
      'vol-sans-fin': [/date - v\.debut >= volMax|maintenant\(\) - e\.debut < volMax/g, m => m.startsWith('date') ? 'false' : 'true'],
      'ligne-jamais-touchee': [/return ids\.includes\(v\.slice\(3\)\);/, 'return false;'],
      'tout-precis': [/if \(!ids\.length \|\| ids\.some\(\(x\) => !x \|\| \(!avecMain && PAS_PRECIS\.has\(x\)\)\)\) return null;/, ''],
      'like-ignore': [/return ids\.some\(\(x\) => re\.test\(x\)\);/, 'return false;'],
      'fond-partout': [/\(init && init\.vrmFond === true\) \|\| ligneDeSite\(url\.slice\(prefixe\.length\)\) \? fenetreFond : fenetre;/, 'fenetreFond;'],
      'moteur-toujours': [/const accepte = date < fondJusqua \? garde/, 'const accepte = true ? garde'],
      'moteur-sans-fin': [/const finFond = \(\) => \{ fondJusqua = 0; \};/, 'const finFond = () => {};'],
      'moteur-absent': [/date < fondJusqua \? garde/, 'false ? garde'],
      'moteur-sans-borne': [/Math\.min\(10000, Number\(ms\) \|\| 0\)/, 'Number(ms) || 0'],
      'fond-sans-fenetre': [/maintenant\(\) - e\.fin < accepte/, 'true'],
      'declaree-ignoree': [/const pref = versRoute \? prefixesDeclares\(init\) : null;/, 'const pref = null;'],
      'prefixe-partout': [/const commence = \(x\) => P\.some\(\(p\) => String\(x\)\.startsWith\(p\)\);/, 'const commence = () => false;'],
      'no-store-fini': [/strict \? e\.fin == null && maintenant\(\) - e\.debut <= JOINT_STRICT_MS : /, ''],
      'no-store-sans-borne': [/maintenant\(\) - e\.debut <= JOINT_STRICT_MS/, 'true'],
      'deux-en-vol': [/const avant = strict \? null : retirees\.get\(cle\);/, 'const avant = null;'],
      'attente-sans-borne': [/new Promise\(\(ok\) => setTimeout\(ok, attenteVol\)\)/, 'new Promise(() => {})'],
      'ouverture-sans-borne': [/Math\.min\(OUVERTURE_MAX_MS, Number\(ms\) \|\| 0\)/, 'Number(ms) || 0'],
      'ouverture-absente': [/const ouverturePendant = \(ms\) => \{[^\n]*\};/, 'const ouverturePendant = () => {};'],
      'veille-serveur-seul': [/const l = \(Array\.isArray\(ids\) \? ids : \[\]\)\.map\(String\)\.filter\(Boolean\);/, 'const l = (Array.isArray(ids) ? ids : []).map(String).filter((x) => RE_LIGNE_SERVEUR.test(x));'],
      'veille-muette': [/ prevenir\(\(c\) => lecturePeutPorter\(c, l\), \{ ids: l \}\); \};/, ' };'],
      'ecriture-ignoree': [/      vider\(\);\n      const p = fetchOrig\(input, init\);\n      Promise\.resolve\(p\)\.then\(vider, vider\);\n      return p;/, '      return fetchOrig(input, init);'],
    };
    for (const [nom, [re, rep]] of Object.entries(MUT)) {
      if (!re.test(texte)) { console.log(`  ❌ mutation ${nom} : motif introuvable`); ko++; continue; }
      process.env.SILENCE = '1';
      const m = await verifier(await charger(texte.replace(re, rep)));
      delete process.env.SILENCE;
      const rouge = m.ko > 0;
      console.log(`  ${rouge ? '✅' : '❌'} mutation « ${nom} » : ${m.ko} rouge(s)${rouge ? ' — ' + m.echecs.slice(0, 2).join(' | ') : ' — LE CONTRÔLE NE MORD PAS'}`);
      if (!rouge) ko++;
    }
  }
  console.log(ko ? `\n❌ ${ko} échec(s)` : '\n✅ tout est vert');
  process.exit(ko ? 1 : 0);
})();
