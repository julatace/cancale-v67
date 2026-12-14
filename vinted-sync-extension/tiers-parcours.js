// ══════════════════════════════════════════════════════════════════════════════
//  tiers-parcours.js — 5.577 (7 déc., `kopsparcours`) — « TOUT LIRE » SUR L'OUTIL DE SES COMPTES D'ACHAT (monde isolé)
//
//  Julien (7 déc.) : l'extension « pourra cliquer partout et prendre toutes les infos du compte » ; le parcours est
//  lancé par SON bouton (« Tout lire » : panneau VRM, ou la pastille VRM posée ici), avec Pause et Arrêter.
//  Enregistré par le fond seulement quand « Achats d'un autre outil » est allumé (droit facultatif accordé).
//
//  Ce qu'il fait, et rien d'autre :
//    · hors de l'onglet DÉDIÉ (ouvert par le fond) : la pastille (« Tout lire », ou l'état du parcours avec Pause /
//      Reprendre / Arrêter) ; 5.577 (« ca doit etre automatique ») : il demande au fond la lecture de la VISITE (le fond
//      décide : une fois par visite, onglet de fond qui se referme) ; une page de connexion ⇒ rien, le fond le dit une fois ;
//    · dans l'onglet dédié, étape par étape (le fond dit laquelle) : Comptes, Achats, Messages ; chaque ONGLET de la
//      page, tout défilé, chaque page suivante ; aux Achats, chaque COMMANDE ouverte (détail, suivi du colis, détails du
//      produit) puis refermée ; aux Messages, aucune conversation ouverte (l'ouvrir la marquerait lue) ;
//    · un clic toutes les 1 à 4 s au hasard, une page à la fois ; Pause et Arrêter à tout moment (écran plein de VRM) ;
//    · la reprise : le fond note l'étape, l'onglet et la rangée ; une commande déjà rangée complète et finie n'est pas
//      rouverte (son n° de transaction ou de suivi écrit dans la rangée).
//  Ce qui est LU passe par tiers-forme.js (réponses de la page + page affichée), identité exigée : ce script ne range
//  rien lui-même et ne lit aucune valeur.
//  CLICS : liste BLANCHE de navigation — onglet, rangée, ouvrir, page suivante, fermer. Un texte d'action (acheter,
//  ajouter, supprimer, actualiser, exporter, envoyer, accepter, refuser, gérer, groupe, paramètres, enregistrer…) est
//  REFUSÉ ; un élément sans nom lisible (icône seule : poubelle, ↻) n'est JAMAIS cliqué ; un lien hors de l'outil non plus.
//  Preuve : scripts/audit-kops-capte.cjs (fausse page de l'outil).
//  5.578 (`vtoolscapte`) : un outil dont les pages n'ont jamais été vues (VTools, v-tools.com) commence par l'étape
//  « découvrir » : AUCUN clic — les liens de SON menu (nav, aside, header, [role=navigation|menu]), de la même origine,
//  dont le NOM ou le chemin dit achats / commandes / suivi / colis (⇒ « achats ») ou comptes (⇒ « comptes ») et aucun mot
//  d'action, sont envoyés au fond, qui les revérifie et en fait les étapes suivantes. Preuve : scripts/audit-vtools-capte.cjs.
// ══════════════════════════════════════════════════════════════════════════════
(() => {
  'use strict';
  if (window.__vrmTiersParcours) return; window.__vrmTiersParcours = true;
  const U = globalThis.VRM_UI;
  const T = (k, v) => (U ? U.T(k, v) : k);
  const vivant = () => { try { return !!(chrome && chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  const demander = (quoi, extra) => new Promise((res) => {
    if (!vivant()) { res(null); return; }
    try { chrome.runtime.sendMessage(Object.assign({ from: 'vrm-tiers-parcours', action: 'tiersParcours', quoi }, extra || {}), (r) => { try { void chrome.runtime.lastError; } catch (_) {} res(r || null); }); } catch (_) { res(null); }
  });
  const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
  const auHasard = () => 1000 + Math.floor(Math.random() * 3000);   // 1 à 4 s
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

  // ── LA LISTE BLANCHE DES CLICS ───────────────────────────────────────────────
  // Jamais : tout ce qui achète, ajoute, supprime, actualise, exporte, envoie, accepte, refuse, gère, règle, enregistre.
  const INTERDIT = /achet|\bbuy|purchase now|auto|ajout|\badd\b|nouveau|new |supprim|delete|remove|retir|corbeille|trash|poubelle|actualis|refresh|reload|sync|export|telecharg|download|envoy|send|repond|reply|accept|refus|decline|reject|offre|offer|ger(er)? |manage|groupe|group|param|setting|reglage|enregistr|save|valid|confirm|pay|paie|logout|deconnex|sign out|signal|report|bloqu|block|archiv|marquer|mark |copier|copy|modifier|edit|renomm|rename|mettre en|desactiv|connect/;
  // Un ONGLET (role=tab) ne fait que montrer une liste : « À valider », « Quarantaine » sont des onglets ; restent refusés les
  // mots qui ne nomment jamais un onglet de liste.
  const INTERDIT_ONGLET = /acheter|\bbuy|ajout|\badd\b|supprim|delete|corbeille|trash|export|envoy|send|param|setting|reglage|enregistr|save|logout|deconnex/;
  const NOM_ONGLET_DETAIL = /^(suivi du colis|suivi|details du produit|details|produit|tracking|parcel tracking|product details|overview|apercu|resume)$/;
  const SUIVANT = /^(suivant|page suivante|next|next page|›|»|>|charger plus|load more|voir plus|afficher plus|show more)$/;
  const FERMER = /^(fermer|close|×|✕|x|retour|back)$/;
  const nomDe = (el) => norm((el.getAttribute && (el.getAttribute('aria-label') || el.getAttribute('title'))) || el.textContent || '').slice(0, 80);
  const dansOutil = (el) => {
    const a = el.closest && el.closest('a[href]');
    if (!a) return true;
    try { const u = new URL(a.getAttribute('href'), location.href); return u.origin === location.origin; } catch (_) { return false; }
  };
  // `sorte` : 'onglet' · 'suivant' · 'ouvrir' · 'detail' · 'fermer'. Rend vrai seulement si CET élément peut être cliqué.
  function permis(el, sorte) {
    if (!el || !el.getAttribute || el.closest('[data-vrm-parcours]')) return false;
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
    const nom = nomDe(el);
    if (!nom || nom.length < 1) return false;                         // une icône sans nom : jamais
    // Une rangée s'ouvre par une cellule sans contrôle ou son lien interne : son texte est un titre d'article (« New Balance »),
    // jamais un verbe — il n'est pas jugé sur les mots d'action ; un onglet a sa propre liste ; tout le reste, la liste entière.
    if (sorte === 'onglet' ? INTERDIT_ONGLET.test(nom) : sorte !== 'ouvrir' && INTERDIT.test(nom) && !(sorte === 'fermer' && FERMER.test(nom))) return false;
    if (!dansOutil(el)) return false;                                  // jamais un lien qui sort de l'outil
    if (el.querySelector && el.querySelector('input,textarea,select,[contenteditable="true"]')) return false;
    if (sorte === 'onglet') return el.getAttribute('role') === 'tab' || !!el.closest('[role="tablist"]');
    if (sorte === 'suivant') return SUIVANT.test(nom) || /suivant|next/.test(norm(el.getAttribute('aria-label') || '')) && !INTERDIT.test(nom);
    if (sorte === 'detail') return NOM_ONGLET_DETAIL.test(nom) && (el.getAttribute('role') === 'tab' || /^(button|a)$/i.test(el.tagName));
    if (sorte === 'fermer') return FERMER.test(nom);
    if (sorte === 'ouvrir') return true;
    return false;
  }
  const cliques = [];
  function cliquer(el, sorte) {
    if (!permis(el, sorte)) return false;
    cliques.push({ sorte, nom: nomDe(el) });
    try { el.click(); return true; } catch (_) { return false; }
  }

  // ── L'ÉCRAN PLEIN DE VRM (pendant le parcours) et la PASTILLE (ailleurs) ─────
  let voile = null;
  function poserVoile(texte, etat) {
    try {
      if (!voile) {
        voile = document.createElement('div');
        voile.setAttribute('data-vrm-parcours', 'voile');
        voile.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:rgba(28,28,32,.55);display:flex;align-items:flex-end;justify-content:center;pointer-events:auto;font:15px/1.4 system-ui,sans-serif';
        voile.innerHTML = '<div style="margin:0 16px 24px;max-width:520px;width:100%;background:#17171A;color:#F5F5F7;border-radius:22px;padding:18px;display:flex;flex-wrap:wrap;gap:10px;align-items:center"><b data-vrm-parcours="texte" style="flex:1 1 100%"></b><small data-vrm-parcours="note" style="flex:1 1 100%;opacity:.8"></small><button type="button" data-vrm-parcours="pause" style="min-height:54px;padding:0 20px;border-radius:27px;border:0;background:#F5F5F7;color:#000;font-weight:600"></button><button type="button" data-vrm-parcours="arreter" style="min-height:54px;padding:0 20px;border-radius:27px;border:0;background:#202024;color:#F5F5F7;font-weight:600"></button></div>';
        (document.body || document.documentElement).appendChild(voile);
        voile.querySelector('[data-vrm-parcours="pause"]').addEventListener('click', async () => { const p = voile.getAttribute('data-etat') === 'pause'; await demander(p ? 'reprendre' : 'pause'); if (p) location.reload(); else poserVoile(T('tt_pc_pause'), 'pause'); });
        voile.querySelector('[data-vrm-parcours="arreter"]').addEventListener('click', async () => { await demander('arreter'); retirerVoile(); });
      }
      voile.setAttribute('data-etat', etat || 'marche');
      voile.querySelector('[data-vrm-parcours="texte"]').textContent = texte;
      voile.querySelector('[data-vrm-parcours="note"]').textContent = T('tt_pc_note');
      voile.querySelector('[data-vrm-parcours="pause"]').textContent = T(etat === 'pause' ? 'tt_reprendre' : 'tt_pause');
      voile.querySelector('[data-vrm-parcours="arreter"]').textContent = T('tt_arreter');
    } catch (_) {}
  }
  function retirerVoile() { try { if (voile) voile.remove(); } catch (_) {} voile = null; }
  // La PASTILLE (son onglet, hors de l'onglet dédié) : « Tout lire » au repos ; pendant un parcours (souvent dans un onglet
  // de fond qu'il ne voit pas), l'état et ses gestes Pause / Reprendre / Arrêter — relus toutes les 5 s.
  let pastille = null, pastilleEtat = '';
  function poserPastille(pc) {
    try {
      const etat = pc && (pc.etat === 'marche' || pc.etat === 'pause') ? pc.etat : 'repos';
      if (!pastille) {
        pastille = document.createElement('div');
        pastille.setAttribute('data-vrm-parcours', 'pastille');
        pastille.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483645;display:flex;gap:8px;align-items:center;padding:6px;border-radius:27px;background:#17171A;color:#F5F5F7;font:600 14px system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.3)';
        (document.body || document.documentElement).appendChild(pastille);
      }
      const cle = etat + ':' + ((pc && pc.lus) || 0);
      if (cle === pastilleEtat) return;
      pastilleEtat = cle;
      pastille.setAttribute('data-etat', etat);
      pastille.textContent = '';
      const bouton = (texte, quoi, extra) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = texte; b.setAttribute('data-vrm-pastille', quoi);
        b.style.cssText = 'min-height:44px;padding:0 14px;border-radius:20px;border:0;background:rgba(255,255,255,.14);color:#fff;font:inherit;cursor:pointer';
        b.addEventListener('click', () => { b.disabled = true; demander(quoi, extra).then(() => { b.disabled = false; pastilleEtat = ''; majPastille(); }); });
        pastille.appendChild(b);
      };
      if (etat === 'repos') { bouton('VRM · ' + T('tt_lire_tout'), 'lancer'); return; }
      const t = document.createElement('span');
      t.style.cssText = 'padding:0 8px';
      t.textContent = 'VRM · ' + T(etat === 'pause' ? 'tt_pc_pause' : 'tt_pc_fond', { l: (pc && pc.lus) || 0 });
      pastille.appendChild(t);
      if (etat === 'marche') bouton(T('tt_pause'), 'pause'); else bouton(T('tt_reprendre'), 'reprendre', { fond: true });
      bouton(T('tt_arreter'), 'arreter');
    } catch (_) {}
  }
  async function majPastille() {
    const r = await demander('etat');
    // 7 déc. : l'AUTRE extension VRM lit l'outil (grande ou petite) ⇒ celle-ci se tait : aucune pastille (la sienne suffit).
    if (r && r.tais) { try { if (pastille) pastille.remove(); } catch (_) {} pastille = null; pastilleEtat = ''; return; }
    poserPastille(r && r.parcours ? r.parcours : null);
  }

  // ── 5.577 (7 déc.) : LA PAGE DE CONNEXION de l'outil — rien n'est cliqué ; le fond le dit UNE fois.
  function pageConnexion() {
    try {
      if (/\/(?:login|log-in|signin|sign-in|connexion|se-connecter|auth)(?:\/|$)/i.test(location.pathname)) return true;
      const mdp = Array.from(document.querySelectorAll('input[type="password"]')).some((i) => i.offsetParent !== null || i.getClientRects().length);
      return mdp && !rangees().length;
    } catch (_) { return false; }
  }

  // ── LE PARCOURS D'UNE PAGE ───────────────────────────────────────────────────
  let arret = false;
  // Pause / Arrêter : relus avant CHAQUE clic (le fond fait foi).
  let dernier = null;   // la dernière réponse du fond (les commandes finies y sont relues à chaque clic)
  async function continuer() {
    if (pageConnexion()) { arret = true; retirerVoile(); await demander('deconnecte'); return false; }
    for (;;) {
      const r = await demander('page');
      if (r) dernier = r;
      if (!r || !r.etat || r.etat === 'arrete' || r.etat === 'fini') { arret = true; retirerVoile(); return false; }
      if (r.go) return true;
      poserVoile(T('tt_pc_pause'), 'pause');
      await attendre(3000);
    }
  }
  const onglets = () => Array.from(document.querySelectorAll('[role="tab"], [role="tablist"] a, [role="tablist"] button')).filter((el) => permis(el, 'onglet'));
  // Les rangées d'une liste : lignes du tableau (hors en-tête), sinon éléments [role=row] ou [data-row].
  const rangees = () => Array.from(document.querySelectorAll('tbody tr, [role="row"]:not([aria-rowindex="1"]), [data-row]')).filter((el) => !el.closest('thead') && !el.closest('[data-vrm-parcours]'));
  async function toutDefiler() {
    let h = -1;
    for (let i = 0; i < 40 && !arret; i++) {
      const el = document.scrollingElement || document.documentElement;
      const conteneurs = Array.from(document.querySelectorAll('main, [role="main"], [data-scroll], .overflow-auto, .overflow-y-auto')).slice(0, 5);
      for (const c of conteneurs) { try { c.scrollTop = c.scrollHeight; } catch (_) {} }
      try { window.scrollTo(0, el.scrollHeight); } catch (_) {}
      await attendre(auHasard());
      const n = el.scrollHeight + conteneurs.reduce((s, c) => s + (c.scrollHeight || 0), 0) + rangees().length;
      if (n === h) break; h = n;
    }
  }
  async function pagesSuivantes(surChaque) {
    for (let p = 0; p < 50 && !arret; p++) {
      if (surChaque) await surChaque(p);
      const s = Array.from(document.querySelectorAll('button, a[href], [role="button"]')).find((el) => permis(el, 'suivant'));
      if (!s || !(await continuer())) return;
      cliquer(s, 'suivant');
      await attendre(auHasard());
      await toutDefiler();
    }
  }
  // Un lien de rangée qui mène à une ACTION (acheter, achat auto, réglages, ajouter, exporter, supprimer) n'est jamais suivi.
  const RE_CHEMIN_ACTION = /buy|acheter|checkout|auto|setting|param|reglage|\/add|ajout|\/new|nouveau|export|delete|suppr|remove/i;
  // Une rangée : elle s'ouvre par SON lien interne à l'outil, sinon par un clic sur une cellule sans contrôle.
  function cibleOuvrir(r) {
    const a = Array.from(r.querySelectorAll('a[href]')).find((x) => { try { const u = new URL(x.getAttribute('href'), location.href); return u.origin === location.origin && /purchas|order|commande|achat/i.test(u.pathname) && !RE_CHEMIN_ACTION.test(u.pathname + u.search) && permis(x, 'ouvrir'); } catch (_) { return false; } });
    if (a) return a;
    const td = Array.from(r.querySelectorAll('td, [role="cell"]')).find((c) => !c.querySelector('a,button,input,select,textarea,[role="button"]') && norm(c.textContent).length > 0);
    return td && permis(td, 'ouvrir') ? td : null;
  }
  // `pageI` : la page de la liste (0 = la première) ; la reprise saute les pages déjà faites (sans rien ouvrir) puis repart
  // de la rangée notée sur la page notée.
  async function ouvrirCommandes(ongletI, pageI, reprise, finies0) {
    if (reprise && pageI < reprise.page) return;
    const depuis = reprise && pageI === reprise.page ? reprise.ligne : 0;
    const n = Math.min(rangees().length, 500);
    // 5.578 : combien de commandes cette page MONTRE (le « sur N » du suivi), une fois par page.
    if (!(reprise && pageI === reprise.page && depuis > 0)) await demander('avance', { onglet: ongletI, page: pageI, ligne: depuis, vus: n });
    for (let i = depuis; i < n && !arret; i++) {
      const r = rangees()[i]; if (!r) break;
      const texte = String(r.textContent || '');
      const finies = (dernier && Array.isArray(dernier.finies) ? dernier.finies : null) || finies0 || [];
      const finie = finies.some((t) => t && texte.includes(t));
      if (!finie) {
        const c = cibleOuvrir(r);
        if (c && (await continuer())) {
          const avant = location.href;
          cliquer(c, 'ouvrir');
          await attendre(auHasard());
          // Le détail : « Suivi du colis », « Détails du produit » (liste blanche de noms).
          for (const d of Array.from(document.querySelectorAll('[role="tab"], button, a[href]')).filter((el) => permis(el, 'detail')).slice(0, 4)) {
            if (!(await continuer())) return;
            cliquer(d, 'detail');
            await attendre(auHasard());
          }
          // Fermer : le bouton « Fermer », sinon Échap, sinon revenir (une page ouverte à la place de la liste).
          const f = Array.from(document.querySelectorAll('[role="dialog"] button, [aria-modal="true"] button, button[aria-label]')).find((el) => permis(el, 'fermer'));
          if (f) cliquer(f, 'fermer');
          else { try { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); } catch (_) {} }
          await attendre(auHasard());
          if (location.href !== avant) { try { history.back(); } catch (_) {} await attendre(auHasard()); await toutDefiler(); }
          await demander('avance', { onglet: ongletI, page: pageI, ligne: i + 1, lu: true });
          continue;
        }
      }
      await demander('avance', { onglet: ongletI, page: pageI, ligne: i + 1 });
    }
  }
  // ── 5.578 : DÉCOUVRIR les pages d'un outil jamais vu (aucun clic, des liens LUS) ─────────────────────────────────
  const MOT_ACHATS = /achat|commande|purchas|order|suivi|colis|livraison|tracking|parcel|shipment/;
  const MOT_COMPTES = /^(mes )?comptes?( vinted)?$|^(my )?(vinted )?accounts?$|comptes vinted|vinted accounts|multi.?comptes?|multi.?accounts?/;
  const RE_CHEMIN_DECOUVERTE = /buy|achet|checkout|auto|setting|param|reglage|\/add|ajout|\/new|nouveau|export|delete|suppr|remove|logout|deconn|billing|abonnement|subscription|payment|paiement|admin|cop\b|sniper|bot/i;
  function decouvrir() {
    const out = []; const vus = new Set();
    const liens = Array.from(document.querySelectorAll('nav a[href], aside a[href], header a[href], [role="navigation"] a[href], [role="menu"] a[href], [role="menubar"] a[href]')).slice(0, 200);
    for (const a of liens) {
      if (a.closest('[data-vrm-parcours]')) continue;
      let u; try { u = new URL(a.getAttribute('href'), location.href); } catch (_) { continue; }
      if (u.origin !== location.origin) continue;
      const chemin = u.pathname.replace(/\/+$/, '');
      if (!chemin || chemin === '/' || RE_CHEMIN_DECOUVERTE.test(chemin) || vus.has(chemin)) continue;
      const nom = nomDe(a);
      if (!nom || INTERDIT.test(nom)) continue;
      const p = norm(chemin.replace(/[\/_-]+/g, ' '));
      const sorte = MOT_COMPTES.test(nom) || /(^| )(comptes?|accounts?)( |$)/.test(p) ? 'comptes' : MOT_ACHATS.test(nom) || MOT_ACHATS.test(p) ? 'achats' : '';
      if (!sorte) continue;
      vus.add(chemin); out.push({ chemin, sorte });
    }
    return out.slice(0, 12);
  }

  async function parcourir(r) {
    const total = r.nEtapes || 3;
    poserVoile(T('tt_pc_marche', { e: (r.etape || 0) + 1, n: total, l: r.lus || 0 }), 'marche');
    if (r.id === 'decouvrir') {
      await attendre(auHasard());
      if (!(await continuer())) return;
      await demander('chemins', { chemins: decouvrir() });
      const f = await demander('etapeFinie');
      if (f && f.suite) location.assign(f.suite);
      else if (f && f.etat === 'fini') { poserVoile(T('tt_pc_fini'), 'fini'); setTimeout(retirerVoile, 4000); }
      return;
    }
    // La bonne page : on y VA (adresse de l'outil), jamais par un clic dans un menu.
    if (location.pathname.replace(/\/+$/, '') !== r.chemin) { location.assign(location.origin + r.chemin); return; }
    await attendre(auHasard());
    const ong = onglets();
    const nOng = Math.max(1, ong.length);
    for (let i = r.onglet || 0; i < nOng && !arret; i++) {
      if (!(await continuer())) return;
      const o = onglets()[i];
      if (o && o.getAttribute('aria-selected') !== 'true') { cliquer(o, 'onglet'); await attendre(auHasard()); }
      await toutDefiler();
      const reprise = i === (r.onglet || 0) && ((r.ligne || 0) > 0 || (r.page || 0) > 0) ? { page: r.page || 0, ligne: r.ligne || 0 } : null;
      if (r.commandes) await pagesSuivantes((p) => ouvrirCommandes(i, p, reprise, r.finies || []));
      else await pagesSuivantes(null);
      if (arret) return;                                                 // arrêté : le point de reprise reste où il est
      await demander('avance', { onglet: i + 1, page: 0, ligne: 0 });
      poserVoile(T('tt_pc_marche', { e: (r.etape || 0) + 1, n: total, l: r.lus || 0 }), 'marche');
    }
    if (arret) return;
    const f = await demander('etapeFinie');
    if (f && f.suite) location.assign(f.suite);
    else if (f && f.etat === 'fini') { poserVoile(T('tt_pc_fini'), 'fini'); setTimeout(retirerVoile, 4000); }
  }
  async function demarrer() {
    if (pageConnexion()) { arret = true; await demander('deconnecte'); return; }   // déconnecté : aucun clic, dit une fois
    const r = await demander('page');
    if (!r) return;
    if (r.dedie) {
      if (r.go) { await parcourir(r); return; }
      if (r.etat === 'pause') poserVoile(T('tt_pc_pause'), 'pause');
      return;
    }
    // SON onglet : la pastille (état du parcours, Pause / Arrêter), et « Tout lire » part seul une fois par visite.
    await demander('visite');
    await majPastille();
    setInterval(() => { if (!document.hidden) majPastille(); }, 5000);
  }
  // Pour le banc : ce qui a été cliqué (sortes et noms), jamais une valeur.
  window.__vrmParcoursCliques = cliques;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { demarrer(); }, { once: true });
  else demarrer();
})();
