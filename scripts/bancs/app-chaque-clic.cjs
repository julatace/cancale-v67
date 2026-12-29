// ════════════════════════════════════════════════════════════════════════════
//  BANC « CHAQUE CLIC DE L'APP » (28 déc., lot v18-clics-app)
//
//  Julien, 28 déc. : « tu dois tester chaque bouton, chaque truc ». L'extension a eu son banc (`extension-chaque-clic.cjs`,
//  363 clics perdus trouvés) ; ici, l'APP : le vrai build (`BANC_DIST`), un vendeur INVENTÉ (`_base-volume.cjs`, jamais une
//  donnée réelle), toute la base et toute l'API servies par le banc (aucune requête ne sort : `_garde-reseau.cjs`), mode SOMBRE,
//  390 tactile (vrai doigt) et 1512 souris (vraie souris). Chaque écran (`?tab=` de chaque écran monté), chaque feuille qu'il
//  ouvre (un niveau), le Menu, la barre latérale et le disque « + ».
//
//  Pour chaque contrôle visible (les outils de page du robot `chaque-bouton.cjs` : recensement, cible, effet) :
//   · CIBLE    le point touché appartient au contrôle (`elementFromPoint`) — jamais couvert par une autre couche ;
//   · TAILLE   ≥ 44 px au doigt (390) ;
//   · GRISÉ    un contrôle désactivé dit pourquoi (title, aria-describedby, phrase voisine) ; il n'est pas touché ;
//   · A        un clic : il se passe QUELQUE CHOSE (navigation, feuille, état, focus, requête, message, sortie) ;
//   · B        PENDANT UN RAFRAÎCHISSEMENT : appuyer, faire relire les données (ce que font l'extension, le retour sur l'onglet,
//              la relecture du nuage : `vrm:ext`, `focus`, `visibilitychange`, `vrm:save` distant), attendre que l'écran se soit
//              redessiné, relâcher. Si le nœud appuyé a été REMPLACÉ ou déplacé pendant l'appui, le navigateur ne fait aucun clic :
//              le clic doit être rattrapé (`vrm:clic-rattrape`, src/clicsSurs.js) ou l'effet de A doit être là — sinon PERDU ;
//   · C        DOUBLE CLIC : une écriture, une sortie (fenêtre, impression, copie, téléchargement) ne part pas deux fois ; une
//              feuille ouverte par le premier clic n'est pas refermée par le second, et le second ne touche pas ce qui vient
//              d'apparaître sous le doigt (le « Oui » d'une confirmation) ;
//   · ERREUR   aucune erreur de page ni de console pendant ces gestes.
//  Un geste qui engage (supprimer, envoyer, payer, publier, se déconnecter…) : la confirmation qu'il ouvre est REFERMÉE (jamais
//  acceptée) ; s'il écrit vers l'extérieur sans aucune confirmation, c'est rapporté (`sans-confirmation`).
//
//  Usage : node scripts/bancs/app-chaque-clic.cjs
//   VUES=tel-sombre,ordi-sombre (défaut)  ECRANS=journee,annonces (défaut : tous)  SEUL=<regex libellé/clé>  PROFONDEUR=1
//   MAX_SEMBLABLES=2  DUREE_MAX=<s par vue>  SORTIE=<dossier : JSON + tableau .md + captures JPEG>  BANC_DIST=<dist d'avant>
//   MUTATION=double   la garde du double clic éteinte dans la page (`__vrmSansGardeDouble`) ⇒ C doit rougir ;
//   MUTATION=rattrape le rattrapage du clic perdu éteint (`__vrmSansRattrapage`) ⇒ B doit rougir.
//  Sortie ≠ 0 s'il reste un défaut. Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const { DANS_LA_PAGE, cleTexte, RACINES_TOUTES } = require('./chaque-bouton.cjs');

const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'app-chaque-clic');
fs.mkdirSync(SORTIE, { recursive: true });
const VUES = String(process.env.VUES || 'tel-sombre,ordi-sombre').split(',').map((x) => x.trim()).filter(Boolean);
// Les écrans montés (`tab===` de src/App.jsx) en plus des racines du robot ; un même écran atteint deux fois n'est joué qu'une.
const EN_PLUS = ['inventory', 'sales', 'ebay', 'leboncoin', 'connexions', 'messites', 'premierspas', 'administration', 'serveur', 'adistance', 'ia', 'etiquetage', 'comptabilite', 'cat_bord', 'cat_msg', 'ebay_annonces', 'vinted_annonces', 'plat_ebay'];
const RACINES0 = process.env.ECRANS ? String(process.env.ECRANS).split(',').map((x) => x.trim()).filter(Boolean) : [...new Set([...RACINES_TOUTES, ...EN_PLUS])];
// `DEPUIS=<racine>` : reprendre un parcours interrompu à cette racine (les racines d'avant ne sont pas rejouées).
const RACINES = process.env.DEPUIS && RACINES0.includes(process.env.DEPUIS) ? RACINES0.slice(RACINES0.indexOf(process.env.DEPUIS)) : RACINES0;
const SEUL = process.env.SEUL ? new RegExp(process.env.SEUL, 'i') : null;
const PROFONDEUR = Number(process.env.PROFONDEUR == null ? 1 : process.env.PROFONDEUR);
const MAX_SEMBLABLES = Number(process.env.MAX_SEMBLABLES || 2);
const MAX_PAR_ETAT = Number(process.env.MAX_PAR_ETAT || 1e9);   // une machine chargée : les N premiers contrôles neufs de chaque état (le reste est compté, pas joué)
const DUREE_MAX = Number(process.env.DUREE_MAX || 3 * 3600) * 1000;
const MUTATION = process.env.MUTATION || '';
if (MUTATION && !/^(double|rattrape)$/.test(MUTATION)) { console.error('MUTATION inconnue (double | rattrape)'); process.exit(2); }

// Ce qu'une donnée relue fait dans l'app, sans geste du vendeur : l'extension signale, l'onglet revient, le nuage est relu.
const RAFRAICHIR = () => {
  const quoi = ['ventes', 'annonces', 'achats', 'messages', 'favoris', 'colis', 'ebay', 'leboncoin', 'vestiaire', 'compta', 'offres'];
  for (const q of quoi) { try { window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { type: 'maj', quoi: q, source: 'banc' } })); } catch (_) {} }
  try { window.dispatchEvent(new Event('focus')); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('online')); } catch (_) {}
  const cles = []; try { for (let i = 0; i < localStorage.length && cles.length < 80; i++) { const k = localStorage.key(i); if (/^(vinted_|vrm_|harvest_|lbc_|ebay_|vc_)/.test(k)) cles.push(k); } } catch (_) {}
  try { window.dispatchEvent(new CustomEvent('vrm:nuage-relu', { detail: { cles } })); } catch (_) {}
  for (const k of cles) { try { window.dispatchEvent(new CustomEvent('vrm:save', { detail: { k, distant: true } })); } catch (_) {} }
};

// Ce qui tourne dans la page en plus des outils du robot : l'appui (qui est sous le doigt), les rattrapages et doubles arrêtés.
const DANS_LA_PAGE_CLIC = (mut) => {
  if (mut === 'double') window.__vrmSansGardeDouble = true;
  if (mut === 'rattrape') window.__vrmSansRattrapage = true;
  const Q = 'button,a[href],[role=button],[role=tab],[role=switch],[role=menuitem],[role=menuitemradio],[role=option],[role=link],[role=checkbox],[role=radio],input,select,textarea,summary,[onclick]';
  const M = (window.__clic = { rattrapes: 0, doubles: 0, appui: null });
  window.addEventListener('vrm:clic-rattrape', () => { M.rattrapes++; });
  window.addEventListener('vrm:double-arrete', () => { M.doubles++; });
  window.addEventListener('vrm:appui-arrete', () => { M.doubles++; });   // le second APPUI arrêté compte aussi
  // Les instants des appuis (l'instant du GESTE, `timeStamp`) : l'écart vrai entre les deux touchers d'un double — deux `tap`
  // de Playwright partent à 700 ms l'un de l'autre sur une machine chargée, ce qui n'est plus un double toucher.
  M.appuis = []; window.addEventListener('pointerdown', (e) => { if (e.isTrusted) { M.appuis.push(e.timeStamp || performance.now()); if (M.appuis.length > 4) M.appuis.shift(); } }, true);
  // La DURÉE vraie d'un appui au doigt (instants du geste) : sur une machine chargée le relâché part plus tard que voulu, et un
  // toucher tenu au-delà de 550 ms est un APPUI LONG pour l'app (la barre du bas ouvre « Modifier la barre ») — pas un toucher.
  M.relaches = []; window.addEventListener('pointerup', (e) => { if (e.isTrusted) { M.relaches.push(e.timeStamp || performance.now()); if (M.relaches.length > 4) M.relaches.shift(); } }, true);
  M.duree = () => (M.appuis.length && M.relaches.length ? Math.round(M.relaches[M.relaches.length - 1] - M.appuis[M.appuis.length - 1]) : null);
  M.ecart = () => (M.appuis.length >= 2 ? Math.round(M.appuis[M.appuis.length - 1] - M.appuis[M.appuis.length - 2]) : null);
  M.poser = (x, y) => { const t = document.elementFromPoint(x, y); const el = (t && t.closest && t.closest(Q)) || t; M.appui = { el, x, y }; return !!el; };
  // Le stockage qui change l'écran (langue, apparence, session, montants cachés, barre) : comparé à sa photo du démarrage.
  const REGLE = /langue|dark|sombre|session|auth|token|acces|cacher|masqu|design|style|onglets/i;
  M.photo = (l) => { M.ls0 = {}; for (const k in l) if (REGLE.test(k)) M.ls0[k] = l[k]; };
  M.sale = () => { if (!M.ls0) return false; const vu = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (REGLE.test(k)) { vu[k] = 1; if (localStorage.getItem(k) !== M.ls0[k]) return true; } } } catch (_) { return true; } return Object.keys(M.ls0).some((k) => !vu[k]); };
  M.instant = () => {
    const C = window.__cb; if (!C) return null;
    const a = document.activeElement; const champ = a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable);
    const main = document.querySelector('#vrm-contenu');
    const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
    return { cle: C.cle(), champ: champ ? (a.tagName + ':' + (a.getAttribute('aria-label') || a.placeholder || a.name || a.id || '')) : '', cible: !!(a && a.hasAttribute && a.hasAttribute('data-cb-cible')), defile: Math.round((main ? main.scrollTop : 0) + window.scrollY), toasts: [...document.querySelectorAll('.n-toast,[role=status],[role=alert]')].filter(vis).map((e) => e.textContent.trim().slice(0, 60)).join(' ¦ '), mut: C.n, detail: C.detail.slice(), evts: C.evts.slice() };
  };
  M.tenu = () => { const a = M.appui; if (!a || !a.el) return { connecte: false, sous: false }; const t = document.elementFromPoint(a.x, a.y); return { connecte: a.el.isConnected, sous: !!t && (t === a.el || a.el.contains(t)) }; };
};

const LECTURE = /^(GET|HEAD)$/;
// Une LECTURE qui part en POST : la photo d'une annonce lue par le serveur (`api/compte.js` `photo` : lire, rien d'écrit).
const LECTURE_POST = /\/api\/compte\?mode=photo\b/;
// Les lignes qu'un écran PUBLIE pour les autres (CLAUDE.md §5 « un seul propriétaire » : chiffres, widget, comptes reliés) : réécrites
// quand les données changent, jamais l'effet d'un geste — ni une écriture « sans confirmation » ni un double.
const PUBLIE = /@(widget_stats|vrm_veille_chiffres|vrm_comptes_relies|vinted_nums_physiques|vinted_urssaf_mois|vrm_benefice_jours|vrm_colis_aposter|vrm_colis_retirer)\b/;
// Les gestes de `/api/ebay` qui ne font que LIRE (api/ebay.js : `vendudirect` relit la ligne de la vente vue en direct, rien écrit).
const LECTURE_API = /^(vendudirect)$/;
const ENGAGE = /supprim|effac|envo[iy]|accept|refus|pa[iy]e[rz]?\b|payer|publi|retir|vider|r[ée]initialis|d[ée]connect|r[ée]sili|annuler l.abonnement|fusionner|d[ée]finitiv/i;
const TOGGLE = (o, e) => /^(switch|checkbox|radio|menuitemradio)$/.test(o.role) || /^(checkbox|radio)$/.test(o.type) || (e && e.attrs && e.attrs['aria-checked'] != null);   // un double clic sur une case la coche puis la décoche : voulu
const REPETE = (o) => /^(INPUT|SELECT|TEXTAREA)$/.test(o.tag) || /vrm-cp-t|data-repete|stepper|pas-plus|pas-moins/i.test(o.fam + ' ' + o.sig) || /^[+−\-]$/.test(o.lib.trim());
// Les effets FORTS (ce que B doit retrouver tel quel) et faibles (une retouche de l'écran, que le rafraîchissement fait aussi).
const FORT = /^(navigation|feuille|fermeture|onglet|dialogue|fichier|telechargement|ouvrir|imprimer|copier|partager|lien|lien-local|attr|focus)$/;

function genreDe(avant, apres, ext, attrs0, attrs1, o) {
  if (!apres) return ['navigation', 'page rechargée'];
  if (ext.dialogues.length) return ['dialogue', ext.dialogues[0]];
  const kA = cleTexte(avant.cle), kB = cleTexte(apres.cle);
  if (apres.cle.ecran !== avant.cle.ecran) return ['navigation', '→ ' + apres.cle.ecran];
  if (apres.cle.n > avant.cle.n || (apres.cle.couches.join('›') !== avant.cle.couches.join('›') && apres.cle.n >= avant.cle.n && apres.cle.n > 0)) return ['feuille', '« ' + apres.cle.couches[apres.cle.couches.length - 1] + ' »'];
  if (apres.cle.n < avant.cle.n) return ['fermeture', 'feuille fermée'];
  if (kA !== kB) return ['onglet', kB.slice(0, 80)];
  const ev = apres.evts.find((v) => /^(ouvrir|imprimer|copier|partager|lien|lien-local|telechargement)$/.test(v.type));
  if (ev) return [ev.type, ev.d];
  if (ext.fichiers) return ['fichier', 'choix d’un fichier'];
  if (ext.telech) return ['telechargement', 'téléchargement'];
  const ch = attrs0 && attrs1 ? Object.keys(attrs1).filter((a) => String(attrs1[a]) !== String(attrs0[a]) && !(a === 'value' && !/^(checkbox|radio|range)$/.test(o.type))) : [];
  if (ch.length) return ['attr', ch.join(',')];
  if (apres.champ && (apres.champ !== avant.champ || apres.cible) && !/^(checkbox|radio)$/.test(o.type) && o.role !== 'switch') return ['focus', apres.champ];
  if (apres.toasts !== avant.toasts && apres.toasts) return ['toast', apres.toasts.slice(0, 60)];
  if (apres.mut) return ['ecran', apres.detail.join(' ; ')];
  if (ext.ecritures || ext.requetes) return ['requete', ext.ecritures + ' écriture(s), ' + ext.requetes + ' requête(s)'];
  if (apres.defile !== avant.defile) return ['defile', ''];
  if (['aria-checked', 'aria-selected', 'aria-pressed', 'aria-current'].some((a) => /^(true|page)$/.test(String(attrs0 && attrs0[a])))) return ['choisi', 'déjà choisi'];
  return ['', ''];
}
const sorties = (apres) => (apres ? apres.evts.filter((v) => /^(ouvrir|imprimer|copier|partager|lien|lien-local|telechargement)$/.test(v.type)).length : 0);

async function parcourir(nav, relancer, ICI, vue, R) {
  const tactile = /^tel/.test(vue);
  const base = B.fabriquer({ volumeReel: true, annonces: 300 });
  let ctx, pg, J, mort = false, cdp = null;
  const ext = { requetes: 0, ecritures: 0, ecrits: [], dialogues: [], fichiers: 0, telech: 0 };
  const naitre = async () => {
    if (ctx) await Promise.race([ctx.close().catch(() => {}), new Promise((ok) => setTimeout(ok, 20000))]);   // un navigateur figé ne fige pas le banc
    try { ({ ctx, pg, J } = await B.ouvrir(nav(), vue, base)); } catch (_) { await relancer(); ({ ctx, pg, J } = await B.ouvrir(nav(), vue, base)); }
    mort = false; cdp = null;
    pg.on('crash', () => { mort = true; });
    pg.on('request', (r) => { const u = r.url(); if (!/\/rest\/v1\/|\/api\/|\/functions\/v1\//.test(u)) return; ext.requetes++; let actL = ''; try { const j0 = /\/api\/ebay\b/.test(u) ? JSON.parse(r.postData() || 'null') : null; actL = (j0 && typeof j0.action === 'string') ? j0.action : ''; } catch (_) {}
      if (!LECTURE.test(r.method()) && !LECTURE_POST.test(u) && !LECTURE_API.test(actL)) { ext.ecritures++; // Une route de l'API à plusieurs gestes (`/api/ebay` : status, authurl, relire…) : le geste fait partie de l'écriture — une
      // lecture d'état qui arrive après la navigation n'est pas « la même écriture deux fois » qu'un authurl.
      let act = ''; try { const j = /\/api\//.test(u) ? JSON.parse(r.postData() || 'null') : null; if (j && typeof j.action === 'string') act = '#' + j.action.slice(0, 20); } catch (_) {}
      // Une écriture de la base dit SA ligne (`app_data?on_conflict=id` est l'adresse de TOUTES les sauvegardes) : une sauvegarde
      // de fond (`vrm_veille_chiffres`…) apprise pendant les silences ne se confond plus avec celle d'un geste.
      try { if (/\/rest\/v1\//.test(u)) { const j = JSON.parse(r.postData() || 'null'); const ids = (Array.isArray(j) ? j : [j]).map((x) => x && x.id).filter((x) => typeof x === 'string'); if (ids.length) act = '@' + ids.slice(0, 3).join(',').replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/gi, 'uuid').slice(0, 60); } } catch (_) {}
      ext.ecrits.push(r.method() + ' ' + decodeURIComponent(u).replace(/^.*\/(rest\/v1|api|functions\/v1)\//, '').slice(0, 70) + act); } });
    pg.on('dialog', (d) => ext.dialogues.push(d.type() + ' « ' + d.message().slice(0, 80) + ' »'));
    pg.on('filechooser', () => ext.fichiers++);
    pg.on('download', (d) => { ext.telech++; d.cancel().catch(() => {}); });
    await pg.addInitScript(DANS_LA_PAGE);
    await pg.addInitScript(DANS_LA_PAGE_CLIC, MUTATION);
    await pg.addInitScript(() => { window.__cbPetitDetail = true; });   // « petit » dit ce qui prend le doigt au bord des 44 px
    if (tactile) cdp = await ctx.newCDPSession(pg).catch(() => null);
  };
  await naitre();
  let ls0 = null, nCap = 0;
  const erreursVraies = () => J.erreurs.filter((e) => !/^warning /.test(e) && !/Service Worker|ResizeObserver loop|Permissions policy|getUserMedia|NotAllowedError|play\(\) request|AbortError/.test(e));
  // Une page figée (machine saturée) ne fige pas le banc : chaque lecture de la page rend la main au bout de 25 s (null = pas su).
  let abandon = false;   // un contrôle abandonné (délai) : ses gestes encore en route s'arrêtent à leur prochaine lecture
  const P = (f, ...a) => abandon ? Promise.reject(new Error('abandon')) : Promise.race([pg.evaluate(f, ...a).catch(() => null), new Promise((ok) => setTimeout(() => ok(null), 25000))]);
  // L'instantané du robot, SANS le stockage local (des mégaoctets sur un gros compte, relus toutes les 120 ms : la moitié du temps du banc).
  const instantComplet = () => P(() => window.__cb && window.__cb.instant());
  const instant = () => P(() => window.__clic && window.__clic.instant());
  const cle = async () => (await P(() => window.__cb && window.__cb.cle())) || { ecran: '?', titre: '', sous: '', couches: [], n: 0 };
  const toucher = async (x, y) => { if (tactile) await pg.touchscreen.tap(x, y).catch(() => {}); else await pg.mouse.click(x, y).catch(() => {}); };
  const capture = async (n) => { const f = `${vue}-${String(++nCap).padStart(3, '0')}-${n.replace(/[^a-z0-9]+/gi, '-').slice(0, 40)}.jpg`; await pg.screenshot({ path: path.join(SORTIE, f), type: 'jpeg', quality: 60 }).catch(() => {}); return f; };
  const remise = () => { ext.requetes = 0; ext.ecritures = 0; ext.ecrits = []; ext.dialogues = []; ext.fichiers = 0; ext.telech = 0; };

  const recharger = async (racine) => {
    if (mort || pg.isClosed()) { R.renaissances = (R.renaissances || 0) + 1; await naitre(); }
    if (ls0) await P((l) => { try { localStorage.clear(); for (const k in l) localStorage.setItem(k, l[k]); } catch (_) {} }, ls0);
    await B.demarrer(pg, ICI, racine);
    await pg.keyboard.press('Escape').catch(() => {});
    if (!ls0) { for (let i = 0; i < 60; i++) { if (!(await P(() => !!document.querySelector('[data-toast-numeros] .n-toast')))) break; await pg.waitForTimeout(250); } }
    await P(() => window.__cb && window.__cb.silence(1200, 6000));
    if (!ls0) { const i = await instantComplet(); ls0 = i ? i.ls : null; await P((l) => window.__clic.photo(l), ls0); }
  };
  const fermerTout = async () => {
    for (let i = 0; i < 5; i++) {
      const c = await cle(); if (!c.n) return true;
      const f = await P(() => window.__cb.fermeture());
      if (f) await toucher(f.x, f.y); else await pg.keyboard.press('Escape').catch(() => {});
      await pg.waitForTimeout(400);
      const c2 = await cle(); if (c2.n >= c.n) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(300); const c3 = await cle(); if (c3.n >= c.n) { await P(() => history.back()); await pg.waitForTimeout(400); } }
    }
    return !(await cle()).n;
  };
  const jouer = async (sig) => {
    if (!(await P((s) => window.__cb.trouver(s), sig))) return false;
    const e = await P((t) => window.__cb.examiner(t), tactile); if (!e || e.horsEcran) return false;
    await toucher(e.x, e.y); await pg.waitForTimeout(900); return true;
  };
  const etablir = async (S, dur) => {
    if (dur) await recharger(S.racine); else { await fermerTout(); await B.aller(pg, S.racine, 700); }
    for (const sig of S.chemin) if (!(await jouer(sig))) return null;
    return cleTexte(await cle());
  };
  // Revenir dans l'état S avec l'élément `sig` trouvable (le moins cher d'abord).
  const revenir = async (S, k, sig) => {
    let ici = cleTexte(await cle());
    if (ici === k && (await P((s) => window.__cb.trouver(s), sig))) return true;
    ici = await etablir(S, false).catch(() => null);
    if (ici === k && (await P((s) => window.__cb.trouver(s), sig))) return true;
    ici = await etablir(S, true).catch(() => null);
    return ici === k && !!(await P((s) => window.__cb.trouver(s), sig));
  };
  // La recherche (loupe « Tout sur le N° ») ouverte par un essai n'est pas une couche de la clé : refermée avant l'essai suivant,
  // sinon ses résultats restent posés sur l'écran et prennent le doigt des contrôles d'après (lu « petit », « couvert »).
  const fermerRecherche = async () => {
    for (let i = 0; i < 3; i++) {
      const ouverte = await P(() => !!document.querySelector('[data-recherche-ouverte="1"], [data-n-recherche-ouverte]'));   // ordinateur · téléphone
      if (!ouverte) return;
      const f = await P(() => { const z = document.querySelector('[data-n-recherche-ouverte]') || document.querySelector('[data-recherche-ouverte="1"]'); const b = z && [...z.querySelectorAll('button')].reverse().find((x) => /^(Fermer|Annuler)$/i.test((x.textContent || x.getAttribute('aria-label') || '').trim())); if (!b) return null; const r = b.getBoundingClientRect(); return r.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; });
      if (f) await toucher(f.x, f.y); else await pg.keyboard.press('Escape').catch(() => {});
      await pg.waitForTimeout(400);
    }
  };
  const propre = async (S, k) => {
    await fermerRecherche();
    const sale = await P(() => window.__clic.sale());
    if (sale) await etablir(S, true).catch(() => null);
    else if (cleTexte(await cle()) !== k) await etablir(S, false).catch(() => null);
  };
  // Attendre l'effet d'un geste (jusqu'à `max` ms), puis que l'écran se pose.
  const attendreEffet = async (avant, max = 1500) => {
    let apres = null;
    for (let t = 0; t < max; t += 120) { await pg.waitForTimeout(120); apres = await instant(); if (!apres || apres.mut || apres.evts.length || cleTexte(apres.cle) !== cleTexte(avant.cle) || ext.dialogues.length || ext.fichiers) break; }
    await P(() => window.__cb.silence(300, 1600));
    return (await instant()) || apres;
  };
  // Une confirmation ouverte par un geste qui engage : refermée (Annuler / Échap), jamais acceptée.
  const refermerConfirmation = async () => { await fermerTout(); };

  const etats = RACINES.map((r) => ({ racine: r, chemin: [], prof: 0, nom: r }));
  const vusEtat = new Set(), vusElt = new Set(), BRUIT = new Set();
  const FIN = Date.now() + DUREE_MAX;
  while (etats.length && Date.now() < FIN) {
    const S = etats.shift();
    try {
      // Chaque mise en place a 3 min au plus : un navigateur figé (machine saturée, rendu planté) est remplacé, le parcours continue.
      const borne = (pr, ms) => Promise.race([pr, new Promise((ok) => setTimeout(() => ok('fige'), ms))]);
      if (mort || pg.isClosed()) { R.renaissances = (R.renaissances || 0) + 1; await borne(naitre().catch(() => {}), 180000); }
      let k = await borne(etablir(S, true).catch(() => null), 180000);
      if (k === 'fige') { R.relances = (R.relances || 0) + 1; console.log(`⚠️ [${vue}] ${S.nom} : navigateur figé, un neuf prend la suite`); ctx = null; await relancer(); mort = true; k = await borne(etablir(S, true).catch(() => null), 180000); if (k === 'fige') k = null; }
      if (k == null && (mort || pg.isClosed())) k = await etablir(S, true).catch(() => null);
      if (k == null) { R.etats.push({ vue, nom: S.nom, rejoue: false }); continue; }
      if (vusEtat.has(k)) continue; vusEtat.add(k);
      let liste = [], emp = '';
      // L'écran vrai d'abord affiché (sa copie ou son squelette se recensent sinon : la coque seule), au plus 40 s sur une machine chargée.
      for (let i = 0; i < 80; i++) { const pret = await P(() => !document.querySelector('.vrm-attente-cache, .vrm-attente[data-attente="attente"], .vrm-attente[data-attente="instantane"], [data-copie-ecran]')); if (pret) break; await pg.waitForTimeout(500).catch(() => {}); }
      for (let i = 0; i < 8; i++) { liste = (await P(() => window.__cb.recenser())) || []; const em = liste.map((x) => x.sig).join('\n'); if (em === emp && liste.length) break; emp = em; await pg.waitForTimeout(700).catch(() => {}); }
      k = cleTexte(await cle());
      const c0 = await cle();
      const portee = (o) => (o.zone === 'coque' ? 'coque' : o.zone === 'couche' ? c0.ecran + ' › ' + c0.couches.join(' › ') : c0.ecran) + ' || ' + o.sig;
      const vuFam = new Map(), aFaire = [];
      for (const o of liste) {
        o.cle = portee(o);
        if (vusElt.has(o.cle)) continue;
        if (SEUL && !SEUL.test(o.lib) && !SEUL.test(o.cle)) continue;
        const nf = vuFam.get(o.fam) || 0; vuFam.set(o.fam, nf + 1);
        if (o.nFam > 6 && nf >= MAX_SEMBLABLES) { R.semblables++; vusElt.add(o.cle); continue; }
        vusElt.add(o.cle); if (aFaire.length >= MAX_PAR_ETAT) { R.nonJoues++; continue; } aFaire.push(o);
      }
      const ligneEcran = R.ecrans[vue + ' · ' + (S.prof ? S.nom : c0.ecran || S.racine)] ||= { essayes: 0, morts: 0, couverts: 0, erreurs: 0, doubles: 0, perdus: 0, petits: 0, grises: 0 };
      R.etats.push({ vue, nom: S.nom, cle: k, rejoue: true, elements: liste.length, neufs: aFaire.length });
      console.log(`\n── ${new Date().toISOString().slice(11, 19)} [${vue}] ${S.nom} : ${k} — ${liste.length} contrôles, ${aFaire.length} à essayer (reste ${etats.length} états)`);

      for (const o of aFaire) {
        if (Date.now() > FIN) { R.horsDelai++; continue; }
        if (/^(INPUT|TEXTAREA)$/.test(o.tag) && !/^(checkbox|radio|button|submit|file)$/.test(o.type)) continue;   // les champs de saisie ont leur banc
        const L = { vue, etat: k, cle: o.cle, element: `${o.tag.toLowerCase()}${o.role ? '[' + o.role + ']' : ''} « ${o.lib} »`, A: '', B: '', C: '', defauts: [] };
        const defaut = async (type, detail) => { const d = { vue, type, detail: String(detail || '').slice(0, 300), element: L.element, etat: k, cle: o.cle }; d.capture = await capture(type); L.defauts.push(d); R.defauts.push(d); console.log(`  ❌ ${L.element} — ${type}${detail ? ' : ' + String(detail).slice(0, 200) : ''}`); };
        // Un contrôle a 150 s au plus : une page figée (machine saturée) est refermée, une neuve prend la suite, le banc continue.
        const jouer1 = async () => {
          if (!(await revenir(S, k, o.sig))) { L.A = 'pas retrouvé'; R.pasRetrouves++; R.lignes.push(L); return; }
          let e = await P((t) => window.__cb.examiner(t), tactile);
          if (!e) { L.A = 'pas retrouvé'; R.pasRetrouves++; R.lignes.push(L); return; }
          ligneEcran.essayes++; R.essayes++;
          if (e.horsEcran) { L.A = 'hors écran'; R.lignes.push(L); return; }
          // Un contrôle du CLAVIER seul (1 × 1 px tant qu'il n'a pas le focus : « Retiré » d'une carte qu'on glisse au doigt) n'est
          // pas une cible du doigt ni de la souris : dit, pas touché.
          if (e.l <= 2 && e.h <= 2) { L.A = 'clavier seul (montré au focus)'; R.clavierSeul = (R.clavierSeul || 0) + 1; R.lignes.push(L); return; }
          if (tactile && e.petit) { ligneEcran.petits++; await defaut('petit', `cible de ${e.petit} au doigt (44 px attendus)`); }
          if (e.grise) { L.A = 'grisé' + (e.raison ? ' — ' + e.raison.slice(0, 50) : ''); ligneEcran.grises++; if (!e.raison) { ligneEcran.morts++; await defaut('grise-sans-raison', 'désactivé, rien ne dit pourquoi'); } R.lignes.push(L); return; }
          if (e.recouvert) {
            await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(300);
            if (await revenir(S, k, o.sig)) e = (await P((t) => window.__cb.examiner(t), tactile)) || e;
            if (e.recouvert) { ligneEcran.couverts++; await defaut('couvert', `le point touché appartient à ${e.par}`); L.A = 'couvert'; R.lignes.push(L); return; }
          }
          const engage = ENGAGE.test(o.lib);

          // Un essai : `mode` = 'clic' (A), 'appui' (B : appuyer, rafraîchir, relâcher), 'double' (C). Rend ce qu'il a vu.
          const essai = async (mode) => {
            if (!(await revenir(S, k, o.sig))) return null;
            remise();
            await P(() => window.__cb.silence(300, 1500));
            if (mode === 'reclic') await P((t) => window.__cb.blanc(450, t), true);   // le second essai d'un « mort » : le bruit de fond d'abord absorbé
            for (const x of ext.ecrits) BRUIT.add(x);   // ce qui s'écrit sans geste (synchronisation, photos) n'est pas l'effet d'un clic
            if (!(await P((s) => window.__cb.trouver(s), o.sig))) return null;
            const ee = (await P((t) => window.__cb.examiner(t), tactile)) || e;
            const nE = erreursVraies().length; remise();
            const av = await instant(); await P(() => window.__cb.armer());
            const r0 = (await P(() => window.__clic.rattrapes)) || 0, d0 = (await P(() => window.__clic.doubles)) || 0;
            let tenu = { connecte: true, sous: true }, agitAppui = false;
            if (mode === 'appui') {
              await P(([x, y]) => window.__clic.poser(x, y), [ee.x, ee.y]);
              if (tactile && cdp) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: ee.x, y: ee.y, radiusX: 4, radiusY: 4, force: 1, id: 1 }] }).catch(() => {});
              else { await pg.mouse.move(ee.x, ee.y); await pg.mouse.down(); }
              const auPress = await instant();
              agitAppui = !!(auPress && av && (cleTexte(auPress.cle) !== cleTexte(av.cle) || auPress.evts.length));
              await P(RAFRAICHIR);
              // L'écran se redessine (au plus 1,2 s ; au doigt 380 ms : au-delà, un toucher tenu devient un appui long).
              await P((ms) => window.__cb.silence(200, ms), tactile ? 380 : 1200);
              tenu = (await P(() => window.__clic.tenu())) || tenu;
              if (tactile && cdp) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }).catch(() => {});
              else await pg.mouse.up();
            } else if (mode === 'double') {
              if (tactile && cdp) {
                // Deux touchers à 90 ms : envoyés d'un trait (sans attendre l'aller-retour de chaque `tap`), l'écart vrai relevé dans la page.
                const pt = [{ x: ee.x, y: ee.y, radiusX: 4, radiusY: 4, force: 1, id: 1 }];
                const t = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p }).catch(() => {});
                const un = Promise.all([t('touchStart', pt), t('touchEnd', [])]);
                await new Promise((ok) => setTimeout(ok, 90));
                await Promise.all([un, t('touchStart', pt), t('touchEnd', [])]);
              } else if (tactile) { await pg.touchscreen.tap(ee.x, ee.y).catch(() => {}); await pg.waitForTimeout(90); await pg.touchscreen.tap(ee.x, ee.y).catch(() => {}); }
              else await pg.mouse.dblclick(ee.x, ee.y).catch(() => {});
            } else await toucher(ee.x, ee.y);
            const ap = await attendreEffet(av);
            // Chaque essai regarde l'écran au même moment (une feuille chargée à la demande arrive après l'effet) : le double se
            // compare au simple à attente égale — sinon une feuille arrivée tard se lisait « touché ce qui venait d'apparaître ».
            await pg.waitForTimeout(500);
            const ap2 = (await instant()) || ap;
            const at = await P(() => window.__cb.attrs());
            const ex = { ...ext, dialogues: ext.dialogues.slice(), ecrits: ext.ecrits.slice() };
            const [g, d] = genreDe(av, ap2, ex, ee.attrs, at, o);
            const r = { g, d, av, ap: ap2, ex, c: ap2 ? ap2.cle : null, fin: ap2 ? cleTexte(ap2.cle) : '', sorties: sorties(ap2), err: erreursVraies().slice(nE), tenu, agitAppui, rattrape: ((await P(() => window.__clic.rattrapes)) || 0) > r0, ecart: mode === 'double' && tactile ? await P(() => window.__clic.ecart()) : null, duree: mode === 'appui' && tactile ? await P(() => window.__clic.duree()) : null, arretes: ((await P(() => window.__clic.doubles)) || 0) - d0, ee };
            if (engage && ap2 && av && ap2.cle.n > av.cle.n) await refermerConfirmation();   // une confirmation : refermée, jamais acceptée
            await propre(S, k);
            return r;
          };
          const erreurs = async (r, quand) => { if (r && r.err.length) { ligneEcran.erreurs++; await defaut('erreur', quand + r.err.slice(0, 2).join(' ¦ ')); } };

          // ── B d'abord : le clic PENDANT un rafraîchissement ──
          const rB = await essai('appui');
          if (!rB) { L.A = 'pas retrouvé'; R.pasRetrouves++; R.lignes.push(L); return; }
          // Au doigt, un appui tenu plus de 500 ms (machine chargée) est un appui LONG, pas un toucher : B n'est pas jugé, dit.
          const appuiLong = !!(tactile && rB.duree != null && rB.duree > 500);
          if (appuiLong) R.appuisLongs = (R.appuisLongs || 0) + 1;
          const remplace = !rB.tenu.connecte || !rB.tenu.sous;
          await erreurs(rB, 'pendant le rafraîchissement : ');
          // ── A : un clic simple, quand B ne le dit pas déjà (bouton remplacé, effet faible : le rafraîchissement en fait autant) ──
          let rA = rB;
          if (remplace || rB.agitAppui || !FORT.test(rB.g)) {
            rA = await essai('clic');
            if (rA && !rA.g) rA = (await essai('reclic')) || rA;   // un second essai : un clic tombé pendant un chargement n'est pas un bouton mort
            if (!rA) rA = rB;
            else await erreurs(rA, '');
          }
          const gA = rA.g;
          L.A = gA ? gA + (rA.d ? ' : ' + String(rA.d).slice(0, 60) : '') : 'AUCUN EFFET';
          L.ecrA = rA.ex.ecrits.slice(0, 6);
          L.B = (appuiLong ? `appui de ${rB.duree} ms (long, pas jugé) · ` : '') + (remplace ? (rB.tenu.connecte ? 'déplacé pendant l’appui' : 'remplacé pendant l’appui') + (rB.rattrape ? ', rattrapé' : '') + ' · ' : '') + (rB.g || 'rien') + (rB.d ? ' : ' + String(rB.d).slice(0, 50) : '');
          if (!gA) { ligneEcran.morts++; await defaut('mort', 'touché deux fois : rien ne change (ni écran, ni feuille, ni état, ni requête, ni message)'); }
          // Une écriture DU geste (pas une écriture de fond apprise pendant les silences : synchronisation, photos)
          const sienne = rA.ex.ecrits.filter((x) => !BRUIT.has(x) && !PUBLIE.test(x));
          if (engage && sienne.length && !(rA.ap && rA.av && rA.ap.cle.n > rA.av.cle.n) && !rA.ex.dialogues.length) await defaut('sans-confirmation', `« ${o.lib} » a écrit (${sienne.slice(0, 3).join(', ')}) sans confirmation visible`);
          if (remplace && !appuiLong && !rB.agitAppui && !rB.rattrape && gA && gA !== 'choisi' && (FORT.test(gA) ? rB.g !== gA : true)) { ligneEcran.perdus++; await defaut('perdu', `l’écran s’est redessiné pendant l’appui (${rB.tenu.connecte ? 'bouton déplacé' : 'bouton remplacé'}) : attendu « ${L.A} », obtenu « ${rB.g || 'rien'} »`); }
          if (!gA || gA === 'choisi') { R.lignes.push(L); return; }

          // ── C : le double clic ──
          if (!REPETE(o)) {
            const rC = await essai('double');
            // Au doigt, un « double » dont les deux touchers sont à plus de 350 ms (DOUBLE_DOIGT_MS) n'en est pas un : dit, pas jugé.
            if (rC && tactile && rC.ecart != null && rC.ecart > 350) { L.C = `double pas joué (touchers à ${rC.ecart} ms)`; R.doublesPasJoues = (R.doublesPasJoues || 0) + 1; }
            else if (rC) {
              const compte = (l) => { const m = {}; for (const x of l) m[x] = (m[x] || 0) + 1; return m; };
              const mA = compte(rA.ex.ecrits), mC = compte(rC.ex.ecrits);
              const deux = Object.keys(mC).filter((x) => mA[x] && mC[x] >= 2 * mA[x] && !BRUIT.has(x) && !PUBLIE.test(x));   // une écriture DOUBLÉE, hors écritures de fond
              L.C = `${rC.fin === rA.fin ? 'comme A' : '≠ A : ' + rC.fin.slice(0, 70)} · ${rC.ex.ecritures} écriture(s), ${rC.sorties} sortie(s), ${rC.arretes} clic(s) arrêté(s)${rC.ecart != null ? ', touchers à ' + rC.ecart + ' ms' : ''}${rC.ee && rC.ee.grise ? ', grisé au moment du double' : ''}`;
              L.ecrC = rC.ex.ecrits.slice(0, 8);
              const pb = [];
              if (deux.length) pb.push(`écriture partie deux fois : ${deux.slice(0, 2).join(', ')} (${deux.map((x) => mA[x] + '→' + mC[x]).join(', ')})`);
              if (rC.sorties > rA.sorties && rA.sorties > 0) pb.push(`${rC.sorties} sorties au lieu de ${rA.sorties}`);
              if (rC.ex.dialogues.length > rA.ex.dialogues.length && rA.ex.dialogues.length > 0) pb.push('confirmation native ouverte deux fois');
              // Une navigation se juge à l'écran et aux couches (le titre arrive plus tard que la mesure) ; le reste à la clé entière.
              const pareil = (a, b) => !!a && !!b && (gA === 'navigation' ? a.ecran === b.ecran && a.couches.join('›') === b.couches.join('›') : cleTexte(a) === cleTexte(b));
              // L'effet d'un clic simple peut dépendre de l'état laissé par les essais d'avant (le scanner ne passe par Ventes que
              // tant que ses sources ne sont pas lues) : un écart se rejuge contre un clic simple REJOUÉ maintenant, dans le même état.
              let rS = null;
              if (!TOGGLE(o, rC.ee) && /^(navigation|feuille|fermeture|onglet)$/.test(gA) && !pareil(rC.c, rA.c)) rS = await essai('clic');
              if (rS && pareil(rC.c, rS.c)) L.C += ` · comme un clic simple rejoué (${rS.fin.slice(0, 50)})`;
              else if (!TOGGLE(o, rC.ee) && /^(navigation|feuille|fermeture|onglet)$/.test(gA) && !pareil(rC.c, rA.c)) pb.push(rC.av && rC.fin === cleTexte(rC.av.cle) ? `le second clic a défait le premier (« ${L.A} »)` : `le second clic a touché ce qui venait d’apparaître : « ${rC.fin.slice(0, 70)} » au lieu de « ${rA.fin.slice(0, 70)} »`);
              if (pb.length) { ligneEcran.doubles++; await defaut('double', pb.join(' ; ')); }
              await erreurs(rC, 'au double clic : ');
            }
          }
          // Une feuille ouverte par ce contrôle devient un état exploré à son tour (un niveau).
          if (gA === 'feuille' && S.prof < PROFONDEUR && !engage) etats.push({ racine: S.racine, chemin: [...S.chemin, o.sig], prof: S.prof + 1, nom: `${S.nom} › ${o.lib.slice(0, 30)}` });
          R.lignes.push(L);
          console.log(`  · ${L.element.slice(0, 60)} → A ${String(L.A).slice(0, 40)} · B ${String(L.B).slice(0, 40)} · C ${String(L.C).slice(0, 30)}`);
        };
        try {
          let delai = null;
          const p1 = jouer1(); p1.catch(() => {});
          const r = await Promise.race([p1.then(() => 'ok'), new Promise((ok) => { delai = setTimeout(() => ok('delai'), 150000); })]);
          clearTimeout(delai);
          if (r === 'delai') {
            L.A = L.A || 'délai dépassé'; L.robot = 'plus de 150 s : page refermée, une neuve prend la suite'; R.lignes.push(L); R.cales++; console.log(`  ⚠️ ${L.element} — délai dépassé, page neuve`);
            abandon = true; await ctx.close().catch(() => {});
            await Promise.race([p1.catch(() => {}), new Promise((ok) => setTimeout(ok, 30000))]);
            abandon = false; mort = true;
            // Le navigateur lui-même peut être figé (la page neuve ne naît jamais) : au bout de 2 min, un navigateur neuf.
            const repris = await Promise.race([etablir(S, true).then(() => true, () => true), new Promise((ok) => setTimeout(() => ok(false), 120000))]);
            if (!repris) { R.relances = (R.relances || 0) + 1; console.log('  ⚠️ navigateur figé : un neuf prend la suite'); ctx = null; await relancer(); mort = true; await etablir(S, true).catch(() => {}); }
          }
        } catch (err) {
          L.A = L.A || 'le banc a calé'; L.robot = String(err && err.message).slice(0, 200); R.lignes.push(L); R.cales++;
          console.log(`  ⚠️ ${L.element} — calé : ${L.robot}`);
          await etablir(S, true).catch(() => {});
        }
      }
      try { fs.writeFileSync(path.join(SORTIE, `app-chaque-clic-en-cours-${vue}.json`), JSON.stringify(R)); } catch (_) {}
    } catch (err) {
      // Le moteur est tombé (mémoire de la machine partagée) : l'état est noté, une page neuve prend la suite.
      R.cales++; R.etats.push({ vue, nom: S.nom, rejoue: false, robot: String(err && err.message).slice(0, 160) }); console.log(`⚠️ [${vue}] ${S.nom} : ${String(err && err.message).slice(0, 120)} — page neuve`); mort = true;
    }
  }
  R.resteEtats += etats.length;
  await ctx.close().catch(() => {});
}

async function main() {
  const { srv, ICI } = await B.serveur();
  let navig = await B.navigateur();
  const nav = () => navig;
  const relancer = async () => { await Promise.race([navig.close().catch(() => {}), new Promise((ok) => setTimeout(ok, 20000))]); navig = await B.navigateur(); };
  const R = { vues: VUES, racines: RACINES, mutation: MUTATION, etats: [], lignes: [], defauts: [], ecrans: {}, essayes: 0, semblables: 0, pasRetrouves: 0, cales: 0, resteEtats: 0, horsDelai: 0, nonJoues: 0 };
  try { for (const vue of VUES) { try { await parcourir(nav, relancer, ICI, vue, R); } catch (e) { console.log(`⚠️ [${vue}] parcours interrompu : ${e && e.stack}`); R.cales++; } } }
  finally { await navig.close().catch(() => {}); srv.close(); }
  const suff = VUES.join('+') + (process.env.ECRANS ? '-' + RACINES.join('+').slice(0, 40) : '') + (MUTATION ? '-mutation-' + MUTATION : '');
  fs.writeFileSync(path.join(SORTIE, `app-chaque-clic-${suff}.json`), JSON.stringify(R, null, 1));
  const tab = ['| écran | essayés | morts | couverts | erreurs | doubles | perdus | petits (390) | grisés |', '|---|---|---|---|---|---|---|---|---|',
    ...Object.entries(R.ecrans).map(([n, c]) => `| ${n} | ${c.essayes} | ${c.morts} | ${c.couverts} | ${c.erreurs} | ${c.doubles} | ${c.perdus} | ${c.petits} | ${c.grises} |`)];
  const md = [`# Chaque clic de l'app — ${VUES.join(' + ')}${MUTATION ? ' (mutation ' + MUTATION + ')' : ''}`, '', `${R.essayes} contrôles essayés · ${R.etats.filter((e) => e.rejoue).length} états · ${R.semblables} rangées semblables non rejouées · ${R.pasRetrouves} pas retrouvés · ${R.cales} calés · ${R.resteEtats} états restés en file · ${R.horsDelai} hors délai · ${R.nonJoues} au-delà de MAX_PAR_ETAT · ${R.appuisLongs || 0} appuis devenus longs (B pas jugé) · ${R.doublesPasJoues || 0} doubles pas joués`, '', ...tab, '', '## Défauts', '', '| vue | état | contrôle | défaut | détail | capture |', '|---|---|---|---|---|---|',
    ...R.defauts.map((d) => `| ${d.vue} | ${d.etat.replace(/\|/g, '/')} | ${d.element.replace(/\|/g, '/')} | ${d.type} | ${d.detail.replace(/\|/g, '/')} | ${d.capture || ''} |`), '', '## Tout ce qui a été cliqué', '', '| vue | état | contrôle | A | B (pendant un rafraîchissement) | C (double clic) |', '|---|---|---|---|---|---|',
    ...R.lignes.map((l) => `| ${l.vue} | ${l.etat.replace(/\|/g, '/').slice(0, 60)} | ${l.element.replace(/\|/g, '/')} | ${String(l.A).replace(/\|/g, '/')} | ${String(l.B).replace(/\|/g, '/')} | ${String(l.C).replace(/\|/g, '/')}${l.defauts.length ? ' ❌' : ''} |`)].join('\n');
  fs.writeFileSync(path.join(SORTIE, `app-chaque-clic-${suff}.md`), md);
  const parType = {}; for (const d of R.defauts) parType[d.type] = (parType[d.type] || 0) + 1;
  console.log(`\n${tab.join('\n')}\n\napp-chaque-clic : ${R.essayes} contrôles essayés, ${R.defauts.length} défauts ${JSON.stringify(parType)} — rapport : ${path.join(SORTIE, `app-chaque-clic-${suff}.md`)}`);
  process.exitCode = R.defauts.length ? 1 : 0;
}
main().catch((e) => { console.error('app-chaque-clic : ' + (e && e.stack || e)); process.exitCode = 2; });
