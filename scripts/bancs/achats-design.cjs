// ═════════════════════════════════════════════════════════════════════════════
//  BANC « ACHATS, LA CARTE DE RETRAIT » (21 déc., achats-design — Julien : « tu peux faire beaucoup mieux », l'anneau « comme dans
//  Kops »). Achats → À retirer, 390 tactile sombre, 1512 sombre, 390 clair, 1512 clair.
//  Base INVENTÉE (dépôt public) : CINQUANTE achats au MÊME titre (« Baskets banc identiques – Taille 42 »), chacun SA photo (une image
//  inventée en data:, une couleur et son n°). Trois colis au point :
//    · C1 (code 410001) : le n° de suivi de l'achat 9820017, lu sur SA commande, et l'e-mail du transporteur au même n° (limite J+3) ;
//    · C2 (code 410002) : celui de l'achat 9820033 (limite J+1, le plus pressé) ;
//    · C3 (code 410003) : un e-mail au MÊME titre, avec SON n°, qu'AUCUN achat ne porte, sans date limite.
//  Exigé (jugé sur les data-* et les boîtes rendues, jamais sur un libellé) :
//    P1 la carte de C1 montre la photo de l'achat 9820017 et elle seule ; celle de C2 la photo de 9820033 ;
//    P2 la carte de C3 (même titre, aucune identité) ne montre AUCUNE photo : la case calme ;
//    P3 aucune carte ne montre la photo d'un autre achat (50 titres identiques : seule l'identité choisit) ;
//    P4 la photo est GRANDE : ≥ 64 px (72 au téléphone, 64 à l'ordinateur) ;
//    A1 l'anneau est GRAND (32 à 40 px) sur chaque carte à la limite LUE, le temps restant (« 3 j », « 1 j ») écrit DEDANS (la boîte
//       du texte dans celle du DESSIN, le cercle — pas dans le span qui le porte) ;
//    A2 (22 déc.) il colle à « Jusqu'au … » sur la ligne du talon (même rangée, ≤ 28 px), le code en chasse fixe ≥ 20 px ;
//    A3 rien n'est coupé sur une carte (aucun texte rogné, ni « … ») ; « Date limite pas sue » s'écrit en entier ;
//    T1 la tête ne redit pas le nombre en grand (aucun chiffre ≥ 28 px) ; T2 au plus un bouton plein ; aucune erreur de page.
//    R1 rayon ≤ 12 des puces (statuts, Filtres, Chercher) ; R2 la choisie pas blanche la nuit, encre ordinaire, une diode de 6 px ;
//    R3 « Retiré » : zone touchée ≥ 44 px.
//    D1 « Achats » écrit une fois et un seul « ⋯ », dans la vitrine puis sous « Liste » (le tableau).
//  SHOTS=<dossier> : captures (regarde-les). BANC_DIST=<dist d'avant> : ROUGE (photo 56, anneau 16 dans la ligne grise, date coupée).
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const MS = Date.now(), H = 3600e3, J = 24 * H;
const iso = (t) => new Date(t).toISOString();
const jour = (d) => { const x = new Date(MS + d * J); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const UID = '111';
const TITRE = 'Baskets banc identiques – Taille 42';
const DEPOSE = "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais";
const FINAL = 'Commande finalisée';
// La photo inventée de l'achat n° i : un carré de couleur avec son n° (une image en data:, la forme que l'app sait rendre).
const photoDe = (i) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="hsl(${(i * 47) % 360} 45% 55%)"/><text x="60" y="70" font-size="34" text-anchor="middle" fill="#fff">${i}</text></svg>`);
const TX0 = 9820000;
const C = [
  { k: 'C1', i: 17, n: 'XB000000017FR', code: '410001', limite: 3, arr: 1, lieu: 'Tabac banc du Port, 1 Quai Exemple, 35999 BANCVILLE' },
  { k: 'C2', i: 33, n: 'XB000000033FR', code: '410002', limite: 1, arr: 4, lieu: 'Presse banc du Marché, 2 Place Exemple, 35999 BANCVILLE' },
  { k: 'C3', i: null, n: 'XB000000099FR', code: '410003', limite: null, arr: 1, lieu: 'Laverie banc du Moulin, 3 Rue Exemple, 35998 BANC-SUR-MER' },
];

function base() {
  const accounts = [{ id: 1, vinted_user_id: UID, login: 'compte_a', domain: 'www.vinted.fr', updated_at: iso(MS - H), created_at: iso(MS - 900 * H) }];
  const cap = iso(MS - H);
  const auPoint = new Set(C.filter((c) => c.i).map((c) => c.i));
  const achats = Array.from({ length: 50 }, (_, k) => { const i = k + 1; return { transaction_id: TX0 + i, conversation_id: 'c-banc-id-' + i, title: TITRE, price: { amount: String(20 + i) + '.0', currency_code: 'EUR' },
    status: auPoint.has(i) ? DEPOSE : FINAL, transaction_user_status: auPoint.has(i) ? 'needs_action' : 'completed', date: iso(MS - (5 + i) * J), photo: { url: photoDe(i) } }; });
  const rows = [
    { id: `harvest_${UID}_orders_purchased`, data: { capturedAt: cap, payload: { my_orders: achats } } },
    { id: `harvest_${UID}_orders_sold`, data: { capturedAt: cap, payload: { my_orders: [] } } },
  ];
  for (const c of C) {
    if (c.i) rows.push({ id: `harvest_${UID}_suivi_${TX0 + c.i}`, data: { v: 1, n: 1, tx: String(TX0 + c.i), uid: UID, suivi: c.n, transporteur: 'Chronopost', capturedAt: cap, source: 'journey',
      dernier: { t: 'Disponible pour retrait', at: iso(MS - c.arr * J), code: 'available_for_pickup' } } });
    rows.push({ id: `email_track_chronopost_${c.n}`, data: { type: 'suivi', carrier: 'chronopost', suivi: c.n, status: 'available', statusLabel: 'Arrivé au point de retrait', subject: `Votre colis ${c.n} est disponible`,
      receivedAt: iso(MS - c.arr * J), emailAt: iso(MS - c.arr * J), arriveLe: iso(MS - c.arr * J), code: c.code, code2: null, lieu: c.lieu, limite: c.limite == null ? null : jour(c.limite), consigne: false,
      artTitle: TITRE, account: 'compte_a', ...(c.i ? { transaction: String(TX0 + c.i) } : {}) } });
  }
  return { accounts, rows, main: [{ id: 'main', data: { vinted_dark: true, vinted_accounts_hidden: [], vinted_pickup_done: {}, vinted_ship_done: {} } }] };
}

const lire = (pg) => pg.evaluate(() => {
  const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const boite = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height, cy: (r.top + r.bottom) / 2 }; };
  const cartes = [...document.querySelectorAll('[data-av] [data-av-rangee]')].filter(vis).map((li) => {
    const imgs = [...li.querySelectorAll('img')].filter(vis).filter((i) => !i.closest('.av3-qr')).map((i) => ({ src: i.getAttribute('src') || '', ...boite(i) }));
    const vig = li.querySelector('.n-v3-vignette');
    const an = li.querySelector('[data-av-anneau]');
    const anT = an && an.querySelector('.n-delai-texte');
    const pl = li.querySelector('[data-av-code]');
    // Rogné : un texte dont la boîte coupe le contenu (débordement caché) ou qui finit par des points de suspension.
    const coupes = [...li.querySelectorAll('*')].filter(vis).filter((e) => { const s = getComputedStyle(e); const t = (e.textContent || '').trim(); if (!t || e.classList.contains('vrm-sr')) return false;
      const rogne = (s.overflowX !== 'visible' || s.textOverflow === 'ellipsis') && e.scrollWidth > e.clientWidth + 1 && (e.children.length === 0 || s.textOverflow === 'ellipsis');
      const lignes = s.webkitLineClamp && s.webkitLineClamp !== 'none' && e.scrollHeight > e.clientHeight + 2;
      return rogne || lignes || /…$/.test(t); }).map((e) => (e.textContent || '').trim().slice(0, 40));
    return { carte: boite(li), code: li.getAttribute('data-av-rangee-code') || '', photoAttr: li.getAttribute('data-av-photo') || '', imgs, vig: vig ? boite(vig) : null,
      anneau: an ? { taille: an.getAttribute('data-anneau-taille') || '', texte: anT ? anT.textContent.trim() : '', b: boite(an.querySelector('svg') || an), tb: anT ? boite(anT) : null, source: an.getAttribute('data-anneau-source') } : null,
      plaque: pl ? { ...boite(pl), police: getComputedStyle(pl).fontFamily, chiffres: getComputedStyle(pl).fontVariantNumeric, taille: parseFloat(getComputedStyle(pl).fontSize) } : null,
      dateTexte: (() => { const d = li.querySelector('[data-av-limite-texte]'); return d && d.getClientRects().length ? { ...boite(d), texte: d.textContent.trim() } : null; })(),
      texte: (li.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 240), coupes };
  });
  const te = document.querySelector('[data-achats-tete]');
  const grosTete = te ? [...te.querySelectorAll('*')].filter(vis).filter((e) => e.children.length === 0 && /\d/.test(e.textContent || '') && parseFloat(getComputedStyle(e).fontSize) >= 28).map((e) => e.textContent.trim()) : null;
  const pleins = [...document.querySelectorAll('#vrm-contenu .sb-btn-plein, #vrm-contenu [data-v2-principal]')].filter(vis).length;
  return { cartes, tete: te ? { n: te.getAttribute('data-achats-tete-n'), gros: grosTete, texte: (te.innerText || '').replace(/\s+/g, ' ').trim() } : null, pleins, deborde: document.documentElement.scrollWidth > innerWidth + 1 };
});

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const Jn = B.journal('achats-design');
  const P = Object.fromEntries(Array.from({ length: 50 }, (_, k) => [photoDe(k + 1), k + 1]));
  try {
    for (const vue of (process.env.VUES ? process.env.VUES.split(',') : ['tel-sombre', 'ordi-sombre', 'tel', 'ordi'])) {
      const { pg, ctx, J: Jp } = await B.ouvrir(nav, vue, base());
      try {
        await B.demarrer(pg, ICI, 'achats');
        const vu = await pg.waitForSelector('[data-av]', { timeout: 40000 }).then(() => true).catch(() => false);
        Jn.dit(vue, 'Achats est monté', vu); if (!vu) continue;
        await pg.waitForFunction(() => document.querySelectorAll('[data-av] [data-av-rangee]').length >= 3, null, { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(2200);   // le remplissage de l'anneau (900 ms) et les photos
        const m = await lire(pg);
        if (SHOTS) {
          await pg.screenshot({ path: path.join(SHOTS, `achats-design-${vue}.png`) });
          const el = await pg.$('[data-av-rangee-code="410003"]'); if (el) { await el.evaluate((e) => e.scrollIntoView({ block: 'center' })); await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(SHOTS, `achats-design-${vue}-bas.png`) }); }
        }
        const par = (code) => m.cartes.find((x) => x.code === code) || null;
        const c1 = par('410001'), c2 = par('410002'), c3 = par('410003');
        const numImg = (x) => (x ? x.imgs.map((i) => P[i.src] || (i.src ? '?' : '')).filter(Boolean) : []);
        Jn.dit(vue, 'P1 la carte de C1 montre la photo de SON achat (9820017), elle seule ; C2 celle de 9820033', !!c1 && !!c2 && P[c1.photoAttr] === 17 && P[c2.photoAttr] === 33 && JSON.stringify(numImg(c1)) === '[17]' && JSON.stringify(numImg(c2)) === '[33]',
          JSON.stringify({ c1: c1 && [P[c1.photoAttr], numImg(c1)], c2: c2 && [P[c2.photoAttr], numImg(c2)] }));
        Jn.dit(vue, 'P2 C3 (même titre, aucune identité) : aucune photo, la case calme', !!c3 && !c3.photoAttr && numImg(c3).length === 0, JSON.stringify(c3 && { attr: c3.photoAttr, imgs: numImg(c3) }));
        const autres = m.cartes.filter((x) => numImg(x).some((k) => k !== ({ 410001: 17, 410002: 33 })[x.code]));
        Jn.dit(vue, 'P3 aucune carte ne montre la photo d’un autre achat (50 titres identiques)', m.cartes.length >= 3 && !autres.length, JSON.stringify(autres.map((x) => [x.code, numImg(x)])));
        const ph = [c1, c2].map((x) => (x && x.imgs[0] ? Math.round(Math.min(x.imgs[0].w, x.imgs[0].h)) : 0));
        Jn.dit(vue, 'P4 la photo est grande (≥ 64 px)', ph.every((w) => w >= 64), JSON.stringify(ph));
        const an = [c1, c2].map((x) => x && x.anneau);
        Jn.dit(vue, 'A1 l’anneau est grand (32–40 px), le temps restant écrit dedans (« 3 j », « 1 j »)',
          an.every((a) => a && a.taille === 'grand' && a.b.w >= 32 && a.b.w <= 40 && a.b.h >= 32 && a.tb && a.tb.l >= a.b.l && a.tb.r <= a.b.r && a.tb.t >= a.b.t && a.tb.b <= a.b.b && /^\d+\s?[a-zA-Z.]+$/.test(a.texte))
            && /^[23]\s?j$/.test(an[0] && an[0].texte) && /^(1\s?j|\d{1,2}\s?h)$/.test(an[1] && an[1].texte)   /* (22 déc.) le temps restant jusqu'à la FIN du jour limite (heure de Paris) : le soir, « 3 j » se lit « 2 j » et « 1 j » « 24 h » */, JSON.stringify(an.map((a) => a && { t: a.taille, w: Math.round(a.b.w), texte: a.texte, dedans: !!a.tb && a.tb.l >= a.b.l && a.tb.r <= a.b.r })));
        // (22 déc., retraits-cartes — capture de Julien : « Disponible jusq… » coupé à côté de l'anneau qui disait déjà la même chose)
        // l'anneau et « Jusqu'au ven. 26 » sont UNE info sur la ligne du talon : l'anneau colle à SA date (même rangée, ≤ 28 px), le
        // code reste en plaque à chasse fixe à droite de la carte (il peut passer dessous à 390 px). Remplace « anneau à côté du code ».
        const cote = [c1, c2].map((x) => (x && x.anneau && x.plaque && x.dateTexte ? { ecart: Math.round(x.dateTexte.l - x.anneau.b.r), dy: Math.round(Math.abs(x.dateTexte.cy - x.anneau.b.cy)), date: x.dateTexte.texte, droite: x.anneau.b.l >= x.carte.l && x.plaque.l >= x.carte.l && x.plaque.r <= x.carte.r + 0.5 && (x.plaque.l >= x.dateTexte.r || x.plaque.t >= x.dateTexte.b - 1 || x.plaque.b <= x.dateTexte.t + 1),   /* (30 déc.) refonte du 26 déc. (Julien : « le code en plus petit sur la droite de la photo ») : le code peut aussi être AU-DESSUS de la date, dans la colonne de droite — jamais par-dessus */   /* le talon tient la largeur de la carte : l'anneau et sa date d'abord, le code APRÈS (à droite, ou dessous à 320 px) */ police: x.plaque.police, chiffres: x.plaque.chiffres, taille: x.plaque.taille } : null));
        Jn.dit(vue, 'A2 l’anneau colle à « Jusqu’au … » (même rangée, ≤ 28 px), le code dans la carte en chasse fixe ≥ 20 px',
          // (30 déc.) La refonte du 26–27 déc. (#2424, fusionnée par Julien) écrit la date LUE « Dernier jour sam. 2 » (`atel.jour.le`) et
          // le code dans la police de l'app aux chiffres de même largeur (`font-variant-numeric: tabular-nums`) : la même règle — la date
          // LUE à côté de l'anneau, le code à chasse fixe — sous ses mots et sa police. « Vers le … » (estimée) n'est jamais accepté ici.
          cote.every((c) => c && c.ecart >= 0 && c.ecart <= 28 && c.dy <= 8 && /^(Jusqu[’']au|Dernier jour) \S/.test(c.date) && !/—/.test(c.date) && c.droite && (/mono|menlo/i.test(c.police) || /tabular-nums/.test(c.chiffres || '')) && c.taille >= 20), JSON.stringify(cote));
        // (23 déc., achats-retraits-cartes) une date ESTIMÉE par la garde du transporteur s'écrit « Vers le … » (comme anneau-delai A1) :
        // jamais l'anneau d'une date lue, jamais « Jusqu’au <date> ».
        Jn.dit(vue, 'A3 rien n’est coupé sur une carte ; la date pas sue s’écrit « Jusqu’au — » ou « Vers le … » en entier, sans anneau compté', m.cartes.every((x) => !x.coupes.length) && !!c3 && (/Date limite pas sue/.test(c3.texte) || (!!c3.dateTexte && (/^Jusqu[’']au —$/.test(c3.dateTexte.texte) || /^Vers le \S/.test(c3.dateTexte.texte)) && !/Jusqu[’']au [^—]/.test(c3.texte) && !c3.anneau)) && !m.deborde,
          JSON.stringify(m.cartes.map((x) => [x.code, x.coupes])));
        Jn.dit(vue, 'T1 la tête ne redit pas le nombre en grand', !!m.tete && Array.isArray(m.tete.gros) && m.tete.gros.length === 0, JSON.stringify(m.tete));
        Jn.dit(vue, 'T2 au plus un bouton plein', m.pleins <= 1, String(m.pleins));
        // R (21 déc., coordinateur — Julien ce jour : « pas de capsule blanche ni ronde ») R1 (téléphone ET ordinateur) les puces de statut et
        // « Filtres »/« Chercher » : rayon ≤ 12 ; R2 la choisie : pas blanche la nuit, texte à l'encre ordinaire (pas noir sur clair),
        // UNE diode de 6 px ; R3 « Retiré » (à l'ordinateur, sur la carte) : la zone touchée fait 44 px de haut (dessin compact permis).
        const puces = await pg.evaluate(() => {
          const lum = (c) => { const t = String(c), m = t.match(/-?[\d.]+/g); if (!m) return null; const v = m.slice(0, 3).map(Number); if (/^okl(ab|ch)/.test(t)) return Math.pow(v[0] > 1 ? v[0] / 100 : v[0], 3); const k = /^color\(srgb/.test(t) ? 1 : 255; return (0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]) / k; };
          const ps = [...document.querySelectorAll('[data-av3-onglets] .stc-puce, [data-av3-frang] .stc-puce, .av3-compteurs .n-v3-compteur')].filter((e) => e.getClientRects().length);
          const ch = [...document.querySelectorAll('[data-av3-onglets] .stc-puce[aria-checked="true"], .av3-compteurs .n-v3-compteur[aria-checked="true"]')].find((e) => e.getClientRects().length) || null;
          const d = ch ? getComputedStyle(ch, '::before') : null; const st = ch ? getComputedStyle(ch) : null;
          const diodes = ch ? [...ch.querySelectorAll('*')].filter((x) => { const r = x.getBoundingClientRect(); return Math.round(r.width) === 6 && Math.round(r.height) === 6; }).length + (d && d.content !== 'none' && d.content !== 'normal' && parseFloat(d.width) === 6 && parseFloat(d.height) === 6 ? 1 : 0) : 0;
          return { n: ps.length, rayons: ps.map((e) => parseFloat(getComputedStyle(e).borderTopLeftRadius)), fond: st && st.backgroundColor, lumFond: st && lum(st.backgroundColor), lumTexte: st && lum(st.color), diodes };
        });
        {
          Jn.dit(vue, 'R1 puces de statut, « Filtres », « Chercher » : rayon ≤ 12 (aucune capsule ronde)', puces.n >= 3 && puces.rayons.every((r) => r <= 12), JSON.stringify(puces));
          const nuit = /sombre/.test(vue);
          Jn.dit(vue, 'R2 la puce choisie : pas blanche la nuit, texte à l’encre ordinaire, UNE diode de 6 px',
            puces.lumFond != null && (!nuit || puces.lumFond < 0.5) && (!nuit || puces.lumTexte > 0.6) && puces.diodes === 1, JSON.stringify(puces));
        }
        if (!/^tel/.test(vue)) {
          const zone = await pg.evaluate(() => [...document.querySelectorAll('[data-av] [data-av-retire]')].filter((b) => b.getClientRects().length).map((b) => {
            b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(), x = r.left + r.width / 2; let h = 0;
            for (let y = Math.floor(r.top) - 10; y <= Math.ceil(r.bottom) + 10; y++) { const e = document.elementFromPoint(x, y); if (e && (e === b || b.contains(e))) h++; }
            return { dessin: Math.round(r.height), zone: h };
          }));
          Jn.dit(vue, 'R3 « Retiré » : zone touchée ≥ 44 px de haut', zone.length > 0 && zone.every((z) => z.zone >= 44), JSON.stringify(zone));
        }
        // D1 (21 déc., coordinateur : « Achats » écrit deux fois, le titre puis une rangée de boutons) : un écran ne redit pas son
        // titre ni son geste. Dans la vitrine PUIS sous « Liste » (le tableau, `vrm_achats_vue[_tel]` = 'tableau') : UN titre
        // « Achats » visible, UN « ⋯ » visible (la barre v3 du téléphone le porte ; la ligne d'avant se tait).
        const doublons = () => pg.evaluate(() => {
          try { window.scrollTo(0, 0); document.querySelectorAll('.vrm-main, [data-page-native], .n-page').forEach((e) => { e.scrollTop = 0; }); } catch (_) {}
          const vis = (e) => { if (!e.getClientRects().length) return false; const st = getComputedStyle(e); if (st.visibility === 'hidden' || Number(st.opacity) === 0) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight; };
          const titres = [...document.querySelectorAll('h1, h2, button, [role="button"], a')].filter((e) => e.textContent.trim() === 'Achats' && vis(e) && !e.closest('nav, aside, [data-n-onglets], .n-barre-onglets, .vrm-sidebar, [role="tablist"]'));
          const plus = [...document.querySelectorAll('[data-ach-plus], [data-n-coque-plus]')].filter(vis);
          return { titres: titres.map((e) => e.tagName + '.' + String(e.className || '').slice(0, 30)), plus: plus.length };
        });
        const d1 = await doublons();
        await pg.evaluate(() => { try { localStorage.setItem('vrm_achats_vue_tel', 'tableau'); localStorage.setItem('vrm_achats_vue', 'tableau'); window.dispatchEvent(new Event('vrm:achats-vue')); } catch (_) {} });
        await pg.waitForTimeout(2500);
        const d2 = await doublons();
        Jn.dit(vue, 'D1 « Achats » écrit une fois, un seul « ⋯ » (vitrine puis « Liste »)', [d1, d2].every((d) => d.titres.length === 1 && d.plus === 1), JSON.stringify({ vitrine: d1, liste: d2 }));
        Jn.dit(vue, 'aucune erreur de page', !Jp.erreurs.filter((x) => !/^warning\b/i.test(String(x))).length, Jp.erreurs.slice(0, 3).join(' | '));
      } catch (e) { Jn.dit(vue, 'le banc a tourné', false, String(e && e.message || e).slice(0, 300)); }
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  process.exit(Jn.fin(SHOTS || null) ? 1 : 0);
})();
