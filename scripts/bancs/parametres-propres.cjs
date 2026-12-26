// ════════════════════════════════════════════════════════════════════════════
//  BANC « PARAMÈTRES PROPRES » (12 déc., lot parametres-propres — regard extérieur n° 2 sur Paramètres)
//  Le vrai build, un vendeur inventé (rien n'écrit). À 390 tactile sombre et à 1512 sombre :
//   Q  UN seul « Qui numérote ? » : Étiquetage n'a plus ses deux choix, il montre la valeur de Numéros (même règle) ;
//   I  UN seul format d'impression : plus de second sélecteur dans « Tampons » ; jamais choisi ⇒ aucune pastille enfoncée ;
//      un aperçu pas dessiné n'est pas un rectangle blanc sur le noir ;
//   A  l'aide en UNE entrée (« Obtenir de l'aide ») ; l'équipe et l'aidant en UNE entrée dans Mon compte ;
//   M  les réglages sans effet ou en double ne sont plus des rangées (visite, conseils, mesure du démarrage, Bientôt…) ;
//      « Raccourcis clavier » pas au téléphone, « Onglets de la barre » pas à l'ordinateur ;
//   B  à l'ordinateur, un réglage ouvert reste dans les deux volets (le sommaire à gauche) ;
//   T  un titre de page tient sur une ligne sans couper de mot (Connexions de l'extension, Journal) ;
//   S  la feuille « Écrire au support » : la croix dans la feuille, plus d'« Annuler » à côté d'elle, « Envoyer » pleine largeur ;
//   P  les formats d'impression passent à la ligne : « 4 par page A4 » visible sans glisser de côté ;
//   N  « Quoi de neuf » ne dit jamais « rien » quand la date d'inscription n'est pas sue ;
//   U  le Menu du téléphone : « Cacher les montants » / « Mode présentation » seulement allumés ; « Extension » porte le
//      même nom que la colonne de l'ordinateur.
//  Règles jugées sur les data-* et les boîtes (jamais un libellé). VUES=tel-sombre,ordi-sombre ; BANC_DIST=<dist d'avant>
//  pour le rouge ; SORTIE=<dossier> pour les captures.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const VUES = String(process.env.VUES || 'tel-sombre,ordi-sombre').split(',');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'parametres-propres'); fs.mkdirSync(SORTIE, { recursive: true });

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('parametres-propres');
  try {
    for (const vue of VUES) {
      const tel = vue.startsWith('tel');
      const { ctx, pg, J: JP } = await B.ouvrir(nav, vue, B.fabriquer({ annonces: 30 }));
      const cap = (nom) => pg.screenshot({ path: path.join(SORTIE, `${vue}-${nom}.png`) }).catch(() => {});
      // Le point à toucher est pris dans la page (premier élément VISIBLE, amené au milieu de l'écran par la page elle-même) :
      // le défilement de Playwright, sur une liste dont une copie cachée existe, ramenait parfois Paramètres à sa racine.
      const toucher = async (sel) => {
        const trouve = (s, defiler) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length > 0 && !x.closest('[hidden],[inert]')); if (!e) return null; if (defiler) e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
        if (!(await pg.evaluate(`(${trouve})(${JSON.stringify(sel)}, true)`).catch(() => null))) return false;
        await pg.waitForTimeout(300);
        const p = await pg.evaluate(`(${trouve})(${JSON.stringify(sel)}, false)`).catch(() => null);
        if (!p) return false;
        if (tel) await pg.touchscreen.tap(p.x, p.y); else await pg.mouse.click(p.x, p.y);
        await pg.waitForTimeout(900); return true;
      };
      // Un seul vrai chargement ; ensuite l'app change d'écran sans recharger (`vrm:aller`), ce qui remonte Paramètres à sa racine.
      let charge = false;
      const racine = async (tab = 'settings') => {
        if (!charge) { await B.demarrer(pg, ICI, tab); charge = true; } else { await B.aller(pg, 'journee', 700); await B.aller(pg, tab, 1200); }
        await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(300);
      };
      const etape = (t) => console.log(`   · ${vue} ${t}`);
      const categorie = async (cat) => { await racine(); return toucher(`[data-categories-reglages] [data-categorie-ouvrir="${cat}"]`); };
      const sous = (id) => toucher(`[data-sous-ouvrir="${id}"], button[data-reglage-id="${id}"]`);
      const visibles = (sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length > 0 && !e.closest('[hidden],[inert]')).length, sel);
      const ids = () => pg.evaluate(() => [...document.querySelectorAll('[data-sous-ouvrir], [data-reglage-id]')].filter((e) => e.getClientRects().length > 0 && !e.closest('[hidden],[inert]')).map((e) => e.getAttribute('data-sous-ouvrir') || e.getAttribute('data-reglage-id')));

      // ── Q · « Qui numérote ? » : un seul contrôle, la même valeur.
      etape('Q');
      await categorie('rangement'); await sous('numeros');
      if (!(await pg.locator('[data-qui-numerote]').first().waitFor({ timeout: 6000 }).then(() => true, () => false))) { await categorie('rangement'); await sous('numeros'); await pg.locator('[data-qui-numerote]').first().waitFor({ timeout: 6000 }).catch(() => {}); }
      const quiNumeros = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-qui-numerote]')].find((x) => x.getClientRects().length); return e ? e.getAttribute('data-qui-numerote') : null; });
      await categorie('rangement'); await sous('etiquetage');
      const q = await pg.evaluate(() => {
        const vis = (e) => e.getClientRects().length > 0;
        const choix = [...document.querySelectorAll('[data-etiquetage-choix^="qui:"]')].filter(vis).length;
        const lien = [...document.querySelectorAll('[data-etiquetage-qui-lien]')].find(vis);
        return { choix, lien: lien ? lien.getAttribute('data-etiquetage-qui-lien') : null };
      });
      await cap('etiquetage');
      J.dit(vue, 'Q un seul « Qui numérote ? » : Étiquetage montre la valeur de Numéros, sans second choix', q.choix === 0 && q.lien != null && q.lien === quiNumeros, JSON.stringify({ ...q, quiNumeros }));
      // (16 déc.) Étiquetage = des groupes posés sur la page (comme Aide) : aucune carte autour d'un groupe.
      const imbr = await pg.evaluate(() => {
        const e = [...document.querySelectorAll('.etq')].find((x) => x.getClientRects().length); if (!e) return { trouve: false };
        const cartes = [];
        for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
          const cs = getComputedStyle(a); const fond = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent';
          if (fond && parseFloat(cs.borderTopLeftRadius) > 0) cartes.push((a.className && String(a.className).slice(0, 40)) || a.tagName);
          if (a.matches('.vrm-set-carte')) cartes.push('vrm-set-carte');
        }
        const retrait = [...e.querySelectorAll('.n-groupe')].filter((g) => g.getClientRects().length).map((g) => parseFloat(getComputedStyle(g).marginLeft) + parseFloat(getComputedStyle(g).marginRight));
        return { trouve: true, cartes, retrait };
      });
      J.dit(vue, 'Q Étiquetage : aucun groupe dans une carte ni en retrait (posés sur la page, comme Aide)', imbr.trouve && imbr.cartes.length === 0 && imbr.retrait.length > 0 && imbr.retrait.every((r) => r === 0), JSON.stringify(imbr));
      // L'étiquette : rien de coché tant que rien n'est choisi ; choisie ⇒ SA coche, une seule.
      const coches = () => pg.evaluate(() => [...document.querySelectorAll('[data-etiquetage-choix^="support:"]')].filter((x) => x.getClientRects().length && x.querySelector('.n-rangee-coche')).map((x) => x.getAttribute('data-etiquetage-choix')));
      const supportAvant = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-etiquetage-support]')].find((x) => x.getClientRects().length); return e ? e.getAttribute('data-etiquetage-support') : null; });
      const c0 = await coches();
      J.dit(vue, 'Q étiquette pas choisie ⇒ aucune coche', supportAvant !== 'aucun' || c0.length === 0, JSON.stringify({ supportAvant, c0 }));
      await pg.locator('[data-etiquetage-choix="support:main"]').filter({ visible: true }).first().click().catch(() => {}); await pg.waitForTimeout(500);
      const c1 = await coches();
      J.dit(vue, 'Q « Écrite à la main » choisie ⇒ SA coche, une seule', c1.length === 1 && c1[0] === 'support:main', JSON.stringify(c1));

      // ── S · « Écrire au support » : la croix dans la feuille, plus d'« Annuler ».
      etape('S');
      await categorie('aide'); await sous('obtenir-aide');
      // le sous-écran peut arriver après le toucher (morceau chargé à la demande) : on l'attend, un second toucher sinon
      if (!(await pg.locator('button[data-reglage-id="support"]').filter({ visible: true }).first().waitFor({ timeout: 6000 }).then(() => true, () => false))) { await categorie('aide'); await sous('obtenir-aide'); await pg.waitForTimeout(2000); }
      const okS = await sous('support');
      await pg.locator('[data-feuille-support]').first().waitFor({ timeout: 8000 }).catch(() => {});
      await pg.waitForTimeout(800);
      const s = await pg.evaluate(() => {
        const f = [...document.querySelectorAll('[data-feuille-support]')].find((e) => e.getClientRects().length > 0);
        if (!f) return null;
        const croix = f.querySelector('[data-feuille-croix] .vrm-fs-croix-rond') || f.querySelector('[data-feuille-croix]');
        const fb = f.getBoundingClientRect(), cb = croix ? croix.getBoundingClientRect() : null;
        const autres = [...f.querySelectorAll('button')].filter((b) => b.getClientRects().length && !b.closest('[data-feuille-croix]') && !b.hasAttribute('data-feuille-croix') && !b.hasAttribute('data-support-envoyer') && b.type !== 'checkbox').length;
        const env = f.querySelector('button[data-support-envoyer]'); const champ = f.querySelector('textarea');
        const eb = env ? env.getBoundingClientRect() : null, tb = champ ? champ.getBoundingClientRect() : null;
        return { droite: cb ? Math.round(fb.right - cb.right) : null, haut: cb ? Math.round(cb.top - fb.top) : null, autres, envL: eb ? Math.round(eb.width) : null, champL: tb ? Math.round(tb.width) : null };
      });
      await cap('support');
      J.dit(vue, 'S la croix est DANS la feuille (≥ 12 px du bord droit et du haut arrondi)', okS && s && s.droite >= 12 && s.haut >= 12, JSON.stringify(s));
      J.dit(vue, 'S plus d’« Annuler » à côté de la croix et d’« Envoyer »', okS && s && s.autres === 0, JSON.stringify(s));
      J.dit(vue, 'S « Envoyer » prend toute la largeur (celle du champ, ± 4 px)', okS && s && s.envL != null && s.champL != null && s.envL >= s.champL - 4, JSON.stringify(s));
      await pg.keyboard.press('Escape').catch(() => {});

      // ── G · « Signaler un problème » (il avait planté deux fois sur une machine chargée) : la feuille s'ouvre, aucune erreur.
      const errAvant = JP.erreurs.length;
      await categorie('aide'); await sous('obtenir-aide'); const okG = await sous('signaler'); await pg.waitForTimeout(1500);
      const g = await pg.evaluate(() => [...document.querySelectorAll('[role="dialog"]')].filter((e) => e.getClientRects().length > 0).length);
      const errG = JP.erreurs.slice(errAvant).filter((e) => !/Service Worker/.test(e));
      await cap('signaler');
      J.dit(vue, 'G « Signaler un problème » ouvre sa feuille, sans erreur de page', okG && g > 0 && errG.length === 0, JSON.stringify({ okG, g, errG: errG.slice(0, 3) }));
      await pg.keyboard.press('Escape').catch(() => {});

      // ── I · Imprimante : un seul format, rien d'enfoncé tant que rien n'est choisi, aperçus sombres.
      etape('I');
      await categorie('ventes'); await sous('imprimante');
      await pg.waitForTimeout(2500);
      const im = await pg.evaluate(() => {
        const vis = (e) => e.getClientRects().length > 0;
        const second = [...document.querySelectorAll('button[data-tampons-support-choix], select[data-tampons-papier]')].filter(vis).length;
        const enfonces = [...document.querySelectorAll('[data-imprimante-choix]')].filter((e) => vis(e) && e.getAttribute('aria-checked') === 'true').length;
        const blancs = [...document.querySelectorAll('[data-tampons-vignette]')].filter((v) => vis(v) && v.getAttribute('data-etat') !== 'ok').map((v) => { const c = v.querySelector('canvas'); const p = v.querySelector('.vrm-tampons-vignette-page'); const bg = (x) => (x ? getComputedStyle(x).backgroundColor : ''); return [bg(c), bg(p)]; }).filter(([a, b]) => /rgb\(255, 255, 255\)/.test(a) || /rgb\(255, 255, 255\)/.test(b)).length;
        const nonDessines = [...document.querySelectorAll('[data-tampons-vignette]')].filter((v) => vis(v) && v.getAttribute('data-etat') !== 'ok').length;
        const seg = document.querySelector('[data-imprimante-reglage] [data-imprimante-choix]')?.parentElement;
        const sb = seg ? seg.getBoundingClientRect() : null;
        const dehors = seg ? [...seg.querySelectorAll('[data-imprimante-choix]')].filter((b) => { const r = b.getBoundingClientRect(); return r.right > Math.min(sb.right, innerWidth) + 1 || r.left < Math.max(sb.left, 0) - 1; }).length : null;
        const nChoix = seg ? seg.querySelectorAll('[data-imprimante-choix]').length : 0;
        return { dehors, nChoix, defile: seg ? seg.scrollWidth - seg.clientWidth : null, second, enfonces, blancs, nonDessines, choisi: (document.querySelector('[data-imprimante-choisi]') || {}).getAttribute?.('data-imprimante-choisi') ?? null };
      });
      await cap('imprimante');
      J.dit(vue, 'I un seul sélecteur de format (aucun dans « Tampons »)', im.second === 0, JSON.stringify(im));
      J.dit(vue, 'I jamais choisi ⇒ aucune pastille enfoncée (la feuille de Ventes demandera, même règle)', im.choisi === '0' && im.enfonces === 0, JSON.stringify(im));
      J.dit(vue, 'P chaque format se voit sans glisser de côté (aucun hors de la rangée ni de l’écran)', im.nChoix >= 3 && im.dehors === 0 && im.defile <= 1, JSON.stringify(im));
      J.dit(vue, `I aucun aperçu blanc sur le noir (${im.nonDessines} pas dessinés)`, im.blancs === 0, JSON.stringify(im));

      // ── A · l'aide en une entrée ; équipe et aidants en une entrée.
      etape('A');
      await categorie('aide');
      const aide = await ids();
      await cap('aide');
      const dispersees = ['depannage', 'centre-aide', 'support', 'signaler', 'mes-signalements', 'visite', 'conseils-revoir'].filter((i) => aide.includes(i));
      J.dit(vue, 'A Aide : « Obtenir de l’aide » UNE entrée, rien de dispersé (support, signaler, centre…)', aide.includes('obtenir-aide') && dispersees.length === 0, JSON.stringify({ dispersees, aide: aide.slice(0, 20) }));
      await sous('aide-revoir');
      const revoir = await ids();
      J.dit(vue, 'M Revoir : plus de « Revoir la visite » ni de « Revoir les conseils » en double', !revoir.includes('visite') && !revoir.includes('conseils-revoir'), JSON.stringify(revoir.slice(0, 14)));
      await categorie('compte');
      const compte = await ids();
      J.dit(vue, 'A Mon compte : « Équipe et aidants » UNE entrée (équipe, lien, aidant derrière)', compte.includes('equipe-aide') && !compte.includes('equipe') && !compte.includes('lien-aide'), JSON.stringify(compte.slice(0, 14)));
      await sous('connexion-securite');
      const bientot = await visibles('[data-connexion-indispo], [data-connexion-compte="bientot"]');
      J.dit(vue, 'M Connexion : plus de rangée « Bientôt » (Google, Discord, Apple)', bientot === 0, String(bientot));
      await categorie('ventes');
      const ventes = await ids();
      J.dit(vue, 'A Ventes : l’aidant n’y est plus (il est dans Mon compte)', !ventes.includes('aidant'), JSON.stringify(ventes.slice(0, 20)));
      await categorie('securite-donnees');
      const donnees = await ids();
      J.dit(vue, 'M Données : « Mesure du démarrage » n’est plus une rangée de la liste', !donnees.includes('mesure-demarrage'), JSON.stringify(donnees.slice(0, 20)));

      // ── M · Apparence : raccourcis clavier (pas au téléphone) ; « Onglets de la barre » partout (24 déc., coordinateur : « Modifier la
      //       barre » joignable depuis les Réglages à l'ordinateur) — à l'ordinateur, la feuille modifie SA barre de l'ordinateur.
      etape('M');
      await categorie('apparence');
      const app1 = await ids();
      await sous('raccourcis');
      const app2 = await ids();
      const app = [...app1, ...app2];
      if (tel) J.dit(vue, 'M téléphone : pas de « Raccourcis clavier »', !app.includes('raccourcis-clavier'), JSON.stringify(app.slice(0, 24)));
      else {
        await categorie('apparence');
        await toucher('button[data-reglage-id="onglets-barre"]').catch(() => {});
        const f = await pg.waitForSelector('[data-esp-modifier-feuille]', { timeout: 6000 }).then((h) => h.getAttribute('data-esp-modifier-feuille')).catch(() => null);
        J.dit(vue, 'M ordinateur : « Onglets de la barre » est là et ouvre « Modifier la barre » de l’ordinateur', app.includes('onglets-barre') && f === 'ordi', JSON.stringify({ f, app: app.slice(0, 24) }));
        await pg.keyboard.press('Escape').catch(() => {});
        await pg.waitForSelector('[data-esp-modifier-feuille]', { state: 'detached', timeout: 4000 }).catch(() => {});
      }

      // ── B · à l'ordinateur, un réglage ouvert reste dans les deux volets.
      etape('B');
      if (!tel) {
        await categorie('ventes'); await sous('imprimante');
        const b = await pg.evaluate(() => {
          const vis = (e) => !!e && e.getClientRects().length > 0;
          const p = document.querySelector('[data-pm-bureau-panneau]');
          const somm = p ? [...p.querySelectorAll('[data-categorie-ouvrir]')].filter(vis).length : 0;
          const so = p && p.querySelector('.vrm-pm-sommaire'), co = p && p.querySelector('.vrm-pm-contenu');
          const ecart = so && co ? Math.round(so.getBoundingClientRect().top - co.getBoundingClientRect().top) : null;
          return { panneau: p ? p.getAttribute('data-pm-bureau-panneau') : null, somm, ecart };
        });
        await cap('deux-volets');
        J.dit(vue, 'B un réglage ouvert garde le sommaire à gauche (deux volets)', b.panneau === 'imprimante' && b.somm >= 6, JSON.stringify(b));
        J.dit(vue, 'B le sommaire commence en haut, à la hauteur du réglage (pas sous la page, ≤ 120 px d’écart)', b.ecart != null && Math.abs(b.ecart) <= 120, JSON.stringify(b));
      }

      // ── T · un titre de page ne coupe jamais un mot.
      etape('T');
      if (tel) {
        const titres = [];
        for (const [cat, id] of [['extension', 'connexionsext'], ['securite-donnees', 'journal-vrm']]) {
          charge = false; await categorie(cat); const ok = await sous(id);
          const r = await pg.evaluate(() => {
            const h = [...document.querySelectorAll('h1')].find((e) => e.getClientRects().length > 0 && e.getBoundingClientRect().top < 400);
            if (!h) return null;
            const coupes = [];
            const w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
            for (let n = w.nextNode(); n; n = w.nextNode()) {
              const re = /\S+/g; let m;
              while ((m = re.exec(n.data))) { const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); const lignes = new Set([...rg.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))); if (lignes.size > 1) coupes.push(m[0]); }
            }
            const rg = document.createRange(); rg.selectNodeContents(h);
            const lignes = new Set([...rg.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size;
            return { coupes, lignes, deborde: h.scrollWidth > h.clientWidth + 1 };
          });
          titres.push({ id, ok, r });
          if (id === 'connexionsext') await cap('titre-connexions');
        }
        const mal = titres.filter((t) => !t.ok || !t.r || t.r.coupes.length || t.r.deborde || t.r.lignes > 1);
        J.dit(vue, 'T un titre de page tient sur une ligne sans couper de mot (connexions, journal ; « Import des e-mails » n’existe que pour le propriétaire)', mal.length === 0, JSON.stringify(titres));
      }

      // ── N · Quoi de neuf : la date d'inscription n'est pas sue dans ce jeu ⇒ jamais « rien de neuf ».
      etape('N');
      charge = false; await categorie('aide'); await sous('quoi-de-neuf'); await pg.waitForTimeout(1500);
      const n = await pg.evaluate(() => ({ vide: document.querySelectorAll('[data-quoi-de-neuf-vide]').length, lignes: document.querySelectorAll('[data-quoi-de-neuf-liste] [data-nouveaute]').length }));
      J.dit(vue, 'N « Quoi de neuf » ne dit pas « rien » quand l’inscription n’est pas sue', n.vide === 0 && n.lignes > 0, JSON.stringify(n));

      // ── U · le Menu du téléphone ; le nom de l'extension, le même partout.
      etape('U');
      if (tel) {
        await racine('menu'); await pg.waitForTimeout(800);
        const u = await pg.evaluate(() => ({ montants: document.querySelectorAll('[data-bouton-montants]').length, presentation: document.querySelectorAll('[data-bouton-presentation]').length,
          ext: ((document.querySelector('[data-n-plus-entree="extension"]') || {}).innerText || '').trim() }));
        await cap('menu');
        J.dit(vue, 'U Menu : « Cacher les montants » et « Mode présentation » éteints ne s’y montrent pas (Paramètres → Quand tu filmes)', u.montants === 0 && u.presentation === 0, JSON.stringify(u));
        fs.writeFileSync(path.join(SORTIE, 'nom-extension-tel.txt'), u.ext);
      } else {
        await racine('journee');
        // (16 déc.) main a rangé « Brancher VRM » dans le menu de la carte du compte (tête de la colonne) : on l'ouvre pour lire le nom.
        await pg.locator('[data-nav-compte-ouvre="menu"]').first().click().catch(() => {}); await pg.waitForTimeout(400);
        const nomOrdi = await pg.evaluate(() => {
          const e = [...document.querySelectorAll('[data-nav-entree="extension"]')].find((x) => x.getClientRects().length);
          if (e) return e.innerText.trim();
          const m = document.getElementById('vrm-menu-compte'); const l = m ? [...m.querySelectorAll('[role^="menuitem"]')] : [];
          const x = l.find((b) => b.getAttribute('data-menu-entree') === 'extension'); return x ? x.innerText.trim() : '';
        });
        await pg.keyboard.press('Escape').catch(() => {});
        let nomTel = ''; try { nomTel = fs.readFileSync(path.join(SORTIE, 'nom-extension-tel.txt'), 'utf8'); } catch (_) {}
        if (nomTel) J.dit(vue, 'U l’extension porte le même nom au Menu du téléphone et dans la colonne', nomTel.split('\n')[0] === nomOrdi.split('\n')[0], JSON.stringify({ nomTel, nomOrdi }));
      }
      await ctx.close();
    }
  } catch (e) { J.dit('banc', 'le banc a tourné jusqu’au bout', false, String(e && e.message || e).slice(0, 300)); }
  await nav.close(); srv.close();
  process.exit(J.fin(SORTIE));
})();
