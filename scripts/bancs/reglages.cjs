require('./_reglages-compat.cjs');   // (15 nov.) Paramètres en catégories : la catégorie d'une rangée touchée avant elle
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour ce banc
// ═══════════════════════════════════════════════════════════════════════════
// BANC : UN RÉGLAGE QU'ON N'A PAS PU LIRE NE SE FAIT PAS ÉCRASER
//        node scripts/bancs/reglages.cjs
// ═══════════════════════════════════════════════════════════════════════════
// Quatre panneaux de Réglages lisent leur ligne puis la RÉÉCRIVENT ENTIÈRE au
// premier réglage touché. Tous traitaient une lecture ratée comme « vide » :
//   · vrm_email_owners  → toutes ses adresses de réception effacées. C'est
//     l'adresse de RÉCEPTION qui décide à quel vendeur appartient un email
//     (§5) : les emails Vinted suivants partent en quarantaine.
//   · push_prefs        → mesuré 5 préférences ; un basculement en réécrit UNE.
//   · vrm_pro_facture   → l'entité du reçu comptable revient à « Ma boutique ».
//   · vrm_email_config  → l'écran affiche AUJOURD'HUI au lieu du 10 juillet.
//
// ⚠️⚠️ LE CAS QUI DÉTRUIT N'EST PAS LA PANNE TOTALE : quand tout est tombé,
//    l'écriture échoue aussi et rien n'est perdu. C'est **lecture KO, écriture
//    OK** — un hoquet pendant qu'il ouvre Réglages — et c'est ce que ce banc
//    sert : SEULES ces quatre lignes échouent, la base debout par ailleurs.
//    (Même famille que `push_subs` côté serveur et les onze fusions de
//    l'extension.)
//
// ⚠️ ET IL VÉRIFIE LES DEUX SENS. Ne rien écrire du tout est le moyen le plus
//    simple de ne rien écraser : en marche normale le banc CLIQUE pour de vrai
//    et exige que l'écriture parte, avec les autres clés intactes.
//
// ⚠️ Les valeurs servies ici sont SYNTHÉTIQUES (aucune donnée réelle ne monte
//    dans le dépôt, §6) : ce qui est mesuré est la RÈGLE, pas leur contenu.
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const { dressingsDuJour } = require('./_instantane.cjs'); // fx/ est une photo datée : la lecture du dressing la plus récente = « il y a 1 min » (règle « en ligne » ≤ 24 h)
const fs = require('fs'), http = require('http'), path = require('path');
// ⚠️⚠️ JAMAIS UN CHEMIN ABSOLU : la méthode de preuve (§6.1) lance le banc
// depuis /tmp/avN, et un chemin en dur y servirait le build COURANT — le banc
// mesurerait le correctif en croyant mesurer le code d'avant.
const DIST = path.join(__dirname, '..', '..', 'dist'), SC = __dirname;
// fx/ absent (toute session hors la sienne) : socle synthétique, mêmes contrôles.
const { FXok, main, accounts, LISTV } = require('./_fx-secours.cjs').fxSecours(SC);
const rows = [...FXok('sold'), ...FXok('purch'), ...dressingsDuJour(FXok('listings')), ...LISTV(), ...FXok('inbox'),
  ...FXok('track'), ...FXok('bord'), ...FXok('label'), ...FXok('billing')];

// Les quatre lignes de réglages, telles qu'elles existent chez lui (formes
// mesurées le 15 septembre ; contenus synthétiques).
const REGLAGES = {
  // (9 nov.) Depuis le 5 nov. les notifications se règlent par FAMILLE (`familles`,
  // api/_lib/notif-textes.js) ; les anciennes clés restent dans la ligne et ne doivent
  // pas être perdues par une réécriture.
  push_prefs: { achat: true, suivi: true, favori: true, facture: true, message: true,
    familles: { ventes: true, offres: true, messages: true, poster: true, arrives: true, doublevente: true, rappels: true }, regrouper: true },
  vrm_email_config: { startDate: '2026-07-10', updatedAt: '2026-07-15T21:18:21.389Z' },
  vrm_pro_facture: { actif: true, prefixe: 'VRM', tauxTva: 20, nom: 'MA RAISON SOCIALE',
    siret: '00000000000000', adresse: '1 rue du Banc', ville: 'Cancale', codePostal: '35990',
    tva: '', logo: '', autoSend: false, mentions: '' },
  vrm_email_owners: { adresses: {
    'a@exemple.test': { owner: 'u1', label: '', at: '2026-07-01T00:00:00.000Z' },
    'b@exemple.test': { owner: 'u1', label: '', at: '2026-07-02T00:00:00.000Z' },
  } },
};
const CIBLES = Object.keys(REGLAGES);

function projette(row, select) {
  if (!select || select === '*') return row;
  const out = {};
  for (const part of select.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const alias = m[1] || m[2].split('->').pop().replace(/^>/, ''); const src = m[2];
    if (src === 'id' || src === 'updated_at') { out[alias] = row[src]; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (/^data(->|->>)/.test(src)) {
      let v = row.data;
      for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = (v == null ? null : v[seg]);
      out[alias] = (v == null) ? null : v; continue;
    }
    out[alias] = row[src];
  }
  return out;
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  r.end(fs.readFileSync(p));
});
srv.listen(4482);

// ⚠️ LA VRAIE FORME D'UNE LECTURE RATÉE : 522 + HTML, pas un JSON d'erreur.
const HTML522 = '<!DOCTYPE html><html><head><title>522: Connection timed out</title></head><body>Connection timed out</body></html>';

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };

// Ce qu'un panneau ne doit JAMAIS affirmer quand il n'a rien pu lire. Ce sont
// des AFFIRMATIONS sur la donnée, pas des formulations : la règle est « on ne
// présente pas comme un fait ce qu'on n'a pas mesuré » (§6.5).
const MENSONGES = [
  [/Aucune adresse déclarée/i, '« Aucune adresse déclarée » — une affirmation sur l\'attribution de ses emails'],
  [/✓ enregistré/, '« ✓ enregistré » sur un réglage jamais lu'],
];

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });

  // `reglagesKO` : SEULES les quatre lignes de réglages échouent. Tout le reste
  // répond — y compris les ÉCRITURES, qui sont comptées.
  const rendre = async (reglagesKO, gestes, tab = 'settings') => {
    const ctx = await b.newContext({ viewport: { width: 1512, height: 950 } });
    const pg = await ctx.newPage();
    const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    const ecrits = [];                       // les upserts réellement partis
    await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); } catch (_) {} });
    await pg.route('**/rest/v1/**', (route) => {
      const u = metaVersData(route.request().url());
      const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
      if (route.request().method() === 'POST') {
        // ⚠️ L'ÉCRITURE PASSE (c'est le cas qui détruit). On la compte.
        try { (JSON.parse(route.request().postData() || '[]') || []).forEach((r) => ecrits.push(r)); } catch (_) {}
        return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
      }
      if (route.request().method() === 'PATCH') {
        // (13 nov.) Les réglages s'écrivent maintenant en comparer-et-échanger (`ecrireDifference`, PATCH conditionnel
        // sur data->>rev) : une écriture elle aussi, comptée comme le POST (l'id est dans l'URL).
        try { const id = (/id=eq\.([^&]+)/.exec(u) || [])[1]; const corps = JSON.parse(route.request().postData() || 'null'); if (id && corps) { const ligne = { id: decodeURIComponent(id), ...corps }; ecrits.push(ligne); return j([ligne]); } } catch (_) {}
        return j([]);
      }
      if (route.request().method() !== 'GET') return j([]);
      const cible = CIBLES.find((k) => u.includes('id=eq.' + k));
      if (cible) {
        if (reglagesKO) return route.fulfill({ status: 522, contentType: 'text/html', headers: { 'access-control-allow-origin': '*' }, body: HTML522 });
        return j([{ data: REGLAGES[cible] }]);
      }
      if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
      const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1]; const S = sel ? decodeURIComponent(sel) : null;
      if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(accounts);
      if (/id=eq\.main/.test(u)) return j(main.map((r) => projette(r, S)));
      const eq = /id=eq\.([^&]*)/.exec(u);
      if (eq) { const k = decodeURIComponent(eq[1]); return j(rows.filter((r) => r.id === k).map((r) => projette(r, S))); }
      const m = /id=like\.([^&]*)/.exec(u);
      if (m) { const pat = decodeURIComponent(m[1]).replace(/[*%]/g, '.*'); const re = new RegExp('^' + pat + '$');
        return j(rows.filter((r) => re.test(r.id)).map((r) => projette(r, S))); }
      return j([]);
    });
    // (9 nov.) « Import des e-mails Vinted » n'est monté que pour le PROPRIÉTAIRE de
    // l'installation (`/api/compte?mode=abonnement` → `proprietaire`) : c'est lui, ce banc.
    await pg.route('**/api/**', (r2) => /mode=abonnement/.test(r2.request().url())
      ? r2.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: true, configure: false, obligatoire: false, statut: null }) })
      : r2.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true,"devices":1}' }));
    await pg.goto('http://localhost:4482/?tab=' + tab, { waitUntil: 'domcontentloaded' });
    await pg.waitForTimeout(5000);
    // Déplie le panneau des notifications (c'est un <details>).
    try { await pg.evaluate(() => { document.querySelectorAll('details').forEach((d) => { d.open = true; }); }); } catch (_) {}
    await pg.waitForTimeout(600);
    if (gestes) await gestes(pg);
    await pg.waitForTimeout(1200);
    await pg.screenshot({ path: SC + '/z-reglages-' + tab + '-' + (reglagesKO ? 'ko' : 'ok') + '.png', fullPage: true });
    // ⚠️ UNE VALEUR DANS UN CHAMP NE SE VOIT PAS DANS `innerText`. La date
    //    d'import est un `<input type="date">`, la raison sociale un `<input>` :
    //    un contrôle posé sur le seul texte de la page les déclare absentes et
    //    crie au loup sur une app intacte. Même leçon que les `href` de
    //    `panne.cjs` — on lit ce qui est RENDU, pas ce qui est écrit en toutes
    //    lettres.
    const champs = await pg.evaluate(() => Array.from(document.querySelectorAll('input,textarea,select'))
      // (9 déc.) « Du » du mode vacances PROPOSE aujourd'hui (le jour du départ) : ce n'est pas une date d'import.
      .filter((e) => !e.hasAttribute('data-vacp-du'))
      .map((e) => String(e.value == null ? '' : e.value)).filter(Boolean));
    // (2 nov.) Les panneaux sont des sous-écrans CACHÉS mais montés (1er nov.) :
    // leur texte (`innerText` d'un élément caché = son texte brut) se lit aussi.
    const caches = await pg.evaluate(() => Array.from(document.querySelectorAll('[data-sous-ecran][hidden]')).map((e) => e.innerText || '').join('\n'));
    const txt = (await pg.evaluate(() => document.body.innerText || '')) + '\n' + caches + '\n' + champs.join('\n');
    // (17 oct.) Le nom de l'entreprise est dans l'EN-TÊTE de toutes les pages
    // (`data-nom-entreprise`, exprès) : le corps de l'écran se lit sans lui.
    const corps = (await pg.evaluate(() => { const c = document.body.cloneNode(true); c.querySelectorAll('[data-nom-entreprise]').forEach((e) => e.remove()); document.body.appendChild(c); c.style.position = 'absolute'; const t = c.innerText || ''; c.remove(); return t; })) + '\n' + champs.join('\n');
    const etats = await pg.evaluate(() => ({
      adresses: Array.from(document.querySelectorAll('[data-adresses]')).map((e) => e.getAttribute('data-adresses')),
      fiche: Array.from(document.querySelectorAll('[data-fp-fiche]')).map((e) => e.getAttribute('data-fp-fiche')),
    }));
    await ctx.close();
    return { txt, corps, errs, ecrits, etats };
  };

  // Le geste qui détruit : basculer UNE notification. Sur le code d'avant, il
  // réécrivait `push_prefs` avec une seule clé.
  let gesteVu = null;   // l'interrupteur touché, tel qu'il était : sans lui, « rien n'est réécrit » ne prouverait rien
  const ouvrirImport = async (pg) => {
    // La feuille « Tes notifications » est encore ouverte : on la ferme (Échap), on ne cherche pas derrière elle.
    for (let k = 0; k < 3 && await pg.locator('[data-nc-type]:visible').count(); k++) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(500); }
    const retour = pg.locator(':is([data-sous-retour], [data-categorie-retour]):visible').first();
    for (let k = 0; k < 4 && await retour.count(); k++) { await retour.click({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(400); }
    // Par la recherche, comme lui : « import » mène au réglage, où qu'il soit rangé.
    await pg.locator('[aria-label="Rechercher dans les paramètres"]:visible').first().fill('import').catch(() => {});
    await pg.locator(':is([data-v2-pm-resultat="import"], [data-sous-ouvrir="import"]):visible').first().click({ timeout: 6000 }).catch((e) => console.log('    (« import » introuvable par la recherche : ' + String(e.message).split('\n')[0] + ')'));
    await pg.waitForTimeout(700);
    const rangee = pg.locator('[data-sous-ouvrir="import"]:visible').first();
    if (!(await retour.count()) && await rangee.count()) await rangee.click({ timeout: 4000 }).catch(() => {});
    await pg.waitForTimeout(1200);
    // Retour à la première page : c'est elle qui nomme les réglages pas lus ; le panneau ouvert reste monté.
    for (let k = 0; k < 4 && await retour.count(); k++) { await retour.click({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(400); }
  };
  const basculer = async (pg) => {
    gesteVu = null;
    // (2 nov.) Depuis le 1er nov., chaque panneau des Paramètres est un SOUS-ÉCRAN
    // (monté mais caché) : on l'ouvre par sa rangée, comme Julien, avant le clic.
    // (9 nov.) Depuis le 5 nov., une ligne par FAMILLE (« Colis à poster » remplace « Suivi du colis »).
    // (13 déc.) Paramètres → « Notifications », puis la rangée du téléphone si le panneau n'est pas déjà dans la page.
    await pg.locator('[data-categorie-ouvrir="notifications"]:visible').first().click({ timeout: 8000 }).catch(() => {});
    await pg.waitForTimeout(700);
    const choix = pg.locator('[data-notif-choix-ouvrir]:visible');
    if (!(await choix.count())) { await pg.locator('[data-sous-ouvrir="push"]:visible').first().click({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(700); }
    // (21 déc., « fold the old panel ») Les familles se basculent dans « Tes notifications » : la rangée du panneau (son repli
    // déplié par son en-tête s'il est fermé), puis l'interrupteur de « Colis à poster ».
    if (!(await choix.count())) { await pg.locator('details:has([data-notif-choix-ouvrir]) > summary:visible').first().click({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(500); }
    await choix.first().click({ timeout: 4000 }).catch(() => {});
    const inter = pg.locator('[data-nc-type="poster"]:visible').getByRole('switch').first();
    await inter.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
    gesteVu = (await inter.count()) ? { nom: await inter.getAttribute('aria-label'), coche: await inter.getAttribute('aria-checked') } : null;
    try { await inter.click({ timeout: 4000, force: true }); } catch (_) {}
    await pg.waitForTimeout(600);
    // (1er janv. 2027) Un panneau ne se monte que quand on l'ouvre (src/parametres/monterPanneau.js) : on ouvre aussi celui de la date
    // d'import, comme lui ; une fois ouvert il reste monté, son texte et son champ se lisent plus bas.
    await ouvrirImport(pg);
  };

  // ══════════════════════════════════════════════════════════════════════════
  console.log('── LECTURE RATÉE, ÉCRITURE POSSIBLE (le cas qui détruit)');
  {
    // (9 nov.) Le bloc « N réglages n'ont pas pu être lus » vit sur la LISTE des Paramètres ;
    // le sous-écran ouvert pour basculer porte la pastille. On lit la liste AVANT d'ouvrir.
    let liste = '';
    const r = await rendre(true, async (pg) => { liste = await pg.evaluate(() => document.body.innerText || ''); await basculer(pg); });
    // (1er janv. 2027) DEUX lectures de la même page (avant, après le geste) : « une seule fois » se compte dans CHACUNE — mises
    // bout à bout, un bloc resté affiché comptait pour deux.
    const lectures = [liste, r.txt];
    const nMax = (re) => Math.max(...lectures.map((t) => (t.match(re) || []).length));
    r.txt = liste + '\n' + r.txt;
    for (const [re, quoi] of MENSONGES) {
      dit(!re.test(r.txt), `Réglages n'affirme pas ${quoi}`);
    }
    // ⚠️ LE CONTRÔLE QUI COMPTE PORTE SUR L'ÉCRITURE PARTIE, pas sur un texte :
    //    une reformulation ne peut pas le rendre vert (§6.5).
    const fautifs = r.ecrits.filter((x) => CIBLES.includes(x && x.id));
    dit(!!gesteVu && /Colis à poster/.test(gesteVu.nom || ''), 'le geste a bien touché l\'interrupteur « Colis à poster »', JSON.stringify(gesteVu));
    dit(!!gesteVu && gesteVu.coche !== 'true', 'un réglage pas lu ne se montre pas « allumé »', JSON.stringify(gesteVu));
    dit(fautifs.length === 0, 'aucune ligne de réglages n\'est réécrite depuis une lecture ratée',
      fautifs.length ? fautifs.map((x) => `${x.id} ← ${JSON.stringify(x.data).slice(0, 70)}`).join(' | ') : '');
    // Et il le DIT : se taire renverrait au défaut d'origine (« je l'ai réglé
    // et ça n'a pas tenu »).
    // ⚠️ MAIS UNE SEULE FOIS (§7). Premier rendu : les QUATRE panneaux portaient
    //    le même paragraphe de 190 caractères — quatre alertes pour une cause,
    //    sur un écran qu'il faut déjà faire défiler. C'est le défaut de Ma
    //    journée (« la panne dite trois fois ») et des six « saisis tes prix
    //    d'achat ». Le banc COMPTE : le bloc ×1, et la pastille une par panneau
    //    touché — c'est elle qui distingue, pas le libellé.
    const bloc = nMax(/n'ont pas pu être lus|n'a pas pu être lu/g);
    dit(bloc === 1, 'l\'écran DIT qu\'il n\'a pas pu lire — et UNE seule fois',
      `le bloc apparaît ${bloc} fois`);
    dit(/rien ne sera\s+écrit par-dessus/i.test(r.txt), 'et il dit que rien ne sera écrasé',
      'c\'est exactement ce qu\'il craint : « je l\'ai réglé et ça n\'a pas tenu »');
    // Il NOMME les panneaux : sur un écran qui défile, « un réglage » ne dit pas
    // lequel regarder.
    // (« la facturation Pro » vit dans l'onglet Factures depuis le 30 sept. :
    //  elle n'est plus montée sur Réglages, donc plus nommée ici — voir plus bas.)
    // (9 nov.) « Mes adresses de réception » vit sur l'écran E-mails (« Relier ma boîte ») depuis le
    // 6 nov. — jugée plus bas, sur cet écran ; et « e-mails » s'écrit avec un trait d'union (7 nov.).
    for (const nom of ['les notifications', "la date d'import des e-mails"]) {
      dit(r.txt.includes(nom), `et il nomme « ${nom} »`);
    }
    // Et le panneau lui-même porte la marque — se taire dessus laisserait croire
    // que le formulaire vide est son vrai réglage.
    const past = nMax(/réglage pas lu/g);
    dit(past >= 1 && past <= CIBLES.length, 'chaque panneau touché porte sa pastille, sans répéter l\'explication',
      `${past} pastille(s) pour ${CIBLES.length} panneau(x)`);
    // Le mensonge le plus discret : afficher la date du jour à la place de la sienne.
    const auj = new Date().toISOString().slice(0, 10);
    const [a, mo, d2] = auj.split('-');
    dit(!new RegExp(`${d2}/${mo}/${a}|${auj}`).test(r.txt), 'et il n\'invente pas la date d\'import du jour',
      `la vraie est le 10/07/2026 — afficher ${d2}/${mo}/${a} lui ferait croire qu'il a perdu deux mois d'emails`);
    dit(r.errs.length === 0, 'aucune erreur d\'app', r.errs.slice(0, 2).join(' | '));
  }

  // ══════════════════════════════════════════════════════════════════════════
  console.log('\n── ET EN MARCHE NORMALE, TOUT S\'AFFICHE ET S\'ENREGISTRE (l\'autre sens)');
  // Sans cette moitié, « ne rien écrire jamais » passerait le banc.
  {
    const r = await rendre(false, basculer);
    dit(/10\/07\/2026|2026-07-10/.test(r.txt), 'la date d\'import lue est bien la sienne',
      'sinon l\'écran affiche autre chose que ce qui est enregistré');
    dit(!/n'ai pas pu lire ce réglage/i.test(r.txt), 'et aucune fausse alerte quand la base répond');
    const w = r.ecrits.filter((x) => x && x.id === 'push_prefs');
    dit(w.length > 0, 'basculer une notification écrit pour de vrai',
      w.length ? '' : 'un panneau qui n\'écrit jamais passerait la première moitié de ce banc');
    if (w.length) {
      const d3 = w[w.length - 1].data || {};
      const f0 = REGLAGES.push_prefs.familles, f3 = d3.familles || {};
      const perdues = [...Object.keys(REGLAGES.push_prefs).filter((k) => !(k in d3)),
        ...Object.keys(f0).filter((k) => !(k in f3)).map((k) => 'familles.' + k)];
      dit(perdues.length === 0, 'et les autres préférences sont TOUTES conservées',
        perdues.length ? `perdues : ${perdues.join(', ')}` : `${Object.keys(d3).length} clés écrites`);
      const changees = Object.keys(f0).filter((k) => f3[k] !== f0[k]);
      dit(f3.poster === false && changees.join() === 'poster', 'et c\'est bien celle qu\'il a cliquée qui change (« Colis à poster »), elle seule',
        `familles changées : ${JSON.stringify(changees)} · poster = ${JSON.stringify(f3.poster)}`);
    }
    dit(r.errs.length === 0, 'aucune erreur d\'app', r.errs.slice(0, 2).join(' | '));
  }

  // ══════════════════════════════════════════════════════════════════════════
  // (9 nov.) LES ADRESSES DE RÉCEPTION — sur l'écran E-mails, « Relier ma boîte » (depuis
  // le 6 nov. ; « Paramètres → E-mails » y mène). Même règle : lecture ratée ⇒ rien n'est
  // réécrit et le panneau le dit ; marche normale ⇒ ses deux adresses.
  // (19 nov., refait le 29 déc.) Le chemin d'aujourd'hui : « Relier ma boîte » (la rangée des outils, ou le geste de la boîte
  // vide), puis le repli « Réglages » de cet écran, puis la rubrique « Adresses ».
  const versRelier = async (pg) => {
    try { await pg.locator(':is(button[data-boite-relier], [data-mail-v4-relier], [data-boite-etat-geste="relier"]):visible').first().click({ timeout: 8000 }); } catch (_) {}
    await pg.locator('.n-mail-relier:visible').first().waitFor({ timeout: 8000 }).catch(() => {});
    const repli = pg.locator('[data-boite-reglages]').first();
    try { if (!(await repli.evaluate((d) => d.open))) await repli.locator('summary').first().click({ timeout: 4000 }); } catch (_) {}
    try { await pg.locator('[data-email-onglet="adresses"]:visible').first().click({ timeout: 8000 }); } catch (_) {}
    await pg.waitForTimeout(1500);
  };
  console.log('\n── ADRESSES DE RÉCEPTION (écran E-mails), lecture ratée');
  {
    const r = await rendre(true, versRelier, 'emails');
    const w = r.ecrits.filter((x) => x && x.id === 'vrm_email_owners');
    dit(w.length === 0, 'les adresses de réception ne sont pas réécrites depuis une lecture ratée', w.map((x) => JSON.stringify(x.data).slice(0, 70)).join(' | '));
    dit(!/Aucune adresse déclarée/i.test(r.txt), 'l\'écran n\'affirme pas « Aucune adresse déclarée »');
    dit(r.etats.adresses.includes('pas-su'), 'et le panneau dit qu\'il n\'a pas pu lire la liste', JSON.stringify(r.etats.adresses));
    dit(r.errs.length === 0, 'aucune erreur d\'app', r.errs.slice(0, 2).join(' | '));
  }
  console.log('\n── ADRESSES DE RÉCEPTION (écran E-mails), marche normale');
  {
    const r = await rendre(false, versRelier, 'emails');
    dit(/a@exemple\.test/.test(r.txt) && /b@exemple\.test/.test(r.txt), 'ses deux adresses de réception sont là');
    dit(!r.etats.adresses.includes('pas-su'), 'et aucune fausse alerte quand la base répond', JSON.stringify(r.etats.adresses));
    dit(r.errs.length === 0, 'aucune erreur d\'app', r.errs.slice(0, 2).join(' | '));
  }

  // ══════════════════════════════════════════════════════════════════════════
  // FACTURATION PRO — déménagée dans l'onglet Factures (30 sept.). Même règle :
  // lecture ratée ⇒ rien n'est réécrit, et le panneau le dit ; en marche
  // normale, l'entité s'affiche.
  // Ouvre le panneau SANS rien saisir : pour LIRE ce qui s'affiche (l'entité).
  const ouvrirProPanneau = async (pg) => {
    const bt = pg.locator('button', { hasText: 'Ma facture' });   // (6 nov.) « Facturation Pro » s'appelle « Ma facture »
    if (await bt.count()) { try { await bt.first().click({ timeout: 2500 }); } catch (_) {} }
    await pg.waitForTimeout(1500);
  };
  // ⚠️ Ouvre PUIS saisit — réservé au test d'écriture (lecture ratée ⇒ rien
  //    n'est réécrit). Ne PAS l'utiliser pour le test d'affichage : le premier
  //    champ à placeholder est « Nom commercial », donc remplir ÉCRASE
  //    « MA RAISON SOCIALE » avant qu'on le vérifie — le banc criait alors au
  //    loup sur un affichage qui, lui, est juste (vérifié au rendu).
  const ouvrirPro = async (pg) => {
    await ouvrirProPanneau(pg);
    const champ = pg.locator('input[placeholder]').first();
    try { await champ.fill('X', { timeout: 1500 }); } catch (_) {}
  };
  console.log('\n── FACTURATION PRO (onglet Factures), lecture ratée');
  {
    const r = await rendre(true, ouvrirPro, 'invoices');
    const w = r.ecrits.filter((x) => x && x.id === 'vrm_pro_facture');
    dit(w.length === 0, 'la facturation Pro n\'est pas réécrite depuis une lecture ratée',
      w.map((x) => JSON.stringify(x.data).slice(0, 70)).join(' | '));
    // (9 nov.) « Ma facture » (src/FacturePro.jsx) dit sa lecture ratée par sa fiche
    // `data-fp-fiche="passu"` (« n'a pas pu être lue… rien ne sera écrit par-dessus »).
    dit(/réglage pas lu/.test(r.txt) || r.etats.fiche.includes('passu'), 'et le panneau dit qu\'il n\'a pas pu lire', JSON.stringify(r.etats.fiche));
    dit(r.errs.length === 0, 'aucune erreur d\'app', r.errs.slice(0, 2).join(' | '));
  }
  console.log('\n── FACTURATION PRO (onglet Factures), marche normale');
  {
    const r = await rendre(false, ouvrirProPanneau, 'invoices');   // on OUVRE sans saisir, pour LIRE l'entité
    dit(/MA RAISON SOCIALE/.test(r.txt), 'l\'entité de facturation est affichée dans l\'onglet Factures');
    dit(r.errs.length === 0, 'aucune erreur d\'app', r.errs.slice(0, 2).join(' | '));
  }
  {
    const r = await rendre(false, null);
    dit(!/MA RAISON SOCIALE/.test(r.corps), 'et elle n\'est plus dans Réglages (hors en-tête)');
  }

  await b.close(); srv.close();
  console.log(ko ? `\n${ko} controle(s) non conforme(s).` : '\nUn reglage qu\'on n\'a pas pu lire n\'est plus ecrase.');
  process.exit(ko ? 1 : 0);
})();
