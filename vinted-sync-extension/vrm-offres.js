// ════════════════════════════════════════════════════════════════════════════
//  « OFFRES » — LA PAGE DU PANNEAU OÙ SE RÈGLE LE PRIX PLANCHER (26 déc. — Julien : « comment on applique la règle prix plancher, offre
//  acceptée… je veux que ça soit mis dans l'extension »). La règle se lit comme une phrase et se règle sur place ; ce que VRM fera de
//  chaque offre et quand ; le plancher de chaque article ; ce qui a été fait. Rien n'est décidé ici : le fond (`offresPage`) juge avec la
//  règle du moteur (<regle-offres>), le SERVEUR dit ce que l'offre permet. À 9,99 € : accepter au plancher avec SON message ; en dessous,
//  laisser ou refuser — ni paliers ni IA. À 19,99 € et plus : « négocier par paliers » OU « accepter ou refuser », l'IA écrit.
//  Les réglages : `reglageAuto` (la même clé que l'app) et `offresPage · regler` ; les planchers : `prixMiniCarte` ; les gestes sur une
//  offre : ceux du panneau (`gestes`, toutes les gardes). UN point de montage : VRM_OFFRES.creer(…) ⇒ { html, lier }. Textes : `of9_*`.
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (globalThis.VRM_OFFRES) return;
  const U = globalThis.VRM_UI; if (!U) return; const T = (k, x) => U.T(k, x), esc = U.esc;
  const CSS = `
  .of9{--o-a:#5EC8CF;--o-f:color-mix(in srgb,var(--n-encre) 12%,transparent);--o-f2:color-mix(in srgb,var(--n-encre) 8%,transparent);display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:12px;padding:16px;font:400 13.5px/19px var(--n-police,system-ui);color:var(--n-encre);font-variant-numeric:tabular-nums}
  .vx6[data-theme-vu="clair"] .of9,:host([data-theme="clair"]) .of9{--o-a:#0B7A82}
  @media (prefers-color-scheme:light){:host([data-theme="auto"]) .of9{--o-a:#0B7A82}}
  .of9 *{box-sizing:border-box}.of9 :is(p,h2,ul,small){margin:0;padding:0}.of9>*{grid-column:1/-1;min-width:0}.of9>.of9-8{grid-column:span 8}.of9>.of9-4{grid-column:span 4}
  .of18-t{display:flex;align-items:center;justify-content:space-between;gap:12px}
  .of9-c{border:1px solid var(--o-f);border-radius:10px;overflow:hidden;display:flex;flex-direction:column;align-self:stretch}
  .of9-c>header{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;padding:6px 16px;border-bottom:1px solid var(--o-f2)}.of9-c h2{font:600 14px/20px var(--n-police,system-ui);color:var(--n-encre)}
  .of9-g{color:var(--n-encre-2)}.of9 small{font:400 12.5px/17px var(--n-police,system-ui);color:var(--n-encre-2)}
  .of9-l{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;min-height:60px;padding:8px 16px;border-top:1px solid var(--o-f2)}.of9-c>.of9-l:first-of-type{border-top:0}.of9-l>span:first-child{flex:1 1 180px;min-width:0}.of9-l b{font:500 13.5px/19px var(--n-police,system-ui)}.of9-l>span:first-child small{display:block}
  .of9 .of9-b{appearance:none;display:inline-flex;align-items:center;justify-content:center;min-height:36px;padding:0 14px;border:1px solid var(--o-f);border-radius:8px;background:transparent;color:var(--n-encre);font:500 13px/18px var(--n-police,system-ui);cursor:pointer}.of9 .of9-b:hover{background:var(--o-f2)}.of9 .of9-b:disabled{opacity:.5;cursor:default}
  .of9 .of9-p{background:var(--n-encre);border-color:var(--n-encre);color:var(--n-fond)}.of9 .of9-p:hover{background:var(--n-encre)}
  .of9 :is(button,input,textarea):focus-visible{outline:2px solid var(--o-a);outline-offset:1px}.of9 button:active{box-shadow:inset 0 0 0 1.5px var(--o-a)}
  .of9-s{display:inline-flex;border:1px solid var(--o-f);border-radius:8px;overflow:hidden}.of9 .of9-s button{appearance:none;border:0;background:transparent;min-height:36px;padding:0 14px;color:var(--n-encre-2);font:500 13px/18px var(--n-police,system-ui);cursor:pointer}.of9-s button+button{border-left:1px solid var(--o-f)!important}.of9 .of9-s button[aria-pressed="true"]{color:var(--o-a);background:color-mix(in srgb,var(--o-a) 12%,transparent)}.of9 .of9-s button:disabled{opacity:.5;cursor:default}
  .of9-n{display:inline-flex;align-items:center;border:1px solid var(--o-f);border-radius:8px;overflow:hidden}.of9-n button{appearance:none;width:36px;min-height:36px;border:0;background:transparent;color:var(--n-encre);font:500 17px/20px var(--n-police,system-ui);cursor:pointer}.of9-n button:hover{background:var(--o-f2)}
  .of9 .of9-n input{appearance:textfield;-moz-appearance:textfield;width:46px;min-height:36px;margin:0;padding:0;border:0;background:transparent;color:var(--n-encre);text-align:center;font:600 15px/20px var(--n-police,system-ui)}.of9-n input::-webkit-inner-spin-button{appearance:none}.of9-n i{font-style:normal;color:var(--n-encre-2);padding-right:4px}
  .of9-sw{appearance:none;position:relative;flex:none;width:46px;height:28px;border:1px solid var(--o-f);border-radius:8px;background:transparent;cursor:pointer}.of9-sw::before{content:"";position:absolute;inset:-9px}.of9-sw::after{content:"";position:absolute;top:4px;left:4px;width:18px;height:18px;border-radius:5px;background:var(--n-encre-2);transition:transform .2s}.of9-sw[aria-checked="true"]{border-color:var(--o-a);background:color-mix(in srgb,var(--o-a) 22%,transparent)}.of9-sw[aria-checked="true"]::after{transform:translateX(18px);background:var(--o-a)}
  .of9-z{padding:14px 16px 16px;border-top:1px solid var(--o-f2);display:flex;flex-direction:column;gap:8px}.of9-z>div{display:flex;height:12px;border-radius:4px;overflow:hidden;gap:2px}.of9-z>div>i{min-width:0}.of9-z>div>i[data-z="bas"]{background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--n-encre) 26%,transparent) 0 1.5px,transparent 1.5px 5px);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--n-encre) 34%,transparent)}.of9-z>div>i[data-z="entre"]{background:color-mix(in srgb,var(--n-encre) 38%,transparent)}.of9-z>div>i[data-z="haut"]{background:var(--o-a)}
  .of9-z ul{list-style:none;display:flex;flex-wrap:wrap;gap:4px 18px}.of9-z li{display:flex;align-items:center;gap:7px;color:var(--n-encre-2);font-size:12.5px}.of9-z li i{width:9px;height:9px;border-radius:3px}.of9-z li[data-z="bas"] i{background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--n-encre) 26%,transparent) 0 1px,transparent 1px 3px);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--n-encre) 34%,transparent)}.of9-z li[data-z="entre"] i{background:color-mix(in srgb,var(--n-encre) 38%,transparent)}.of9-z li[data-z="haut"] i{background:var(--o-a)}.of9-ex{font:500 14px/20px var(--n-police,system-ui)}
  .of9-q{padding:14px 16px;border-top:1px solid var(--o-f2);display:flex;flex-direction:column;gap:12px;background:var(--o-f2)}.of9-d{display:flex;flex-wrap:wrap;gap:8px}
  .of9-m{padding:12px 16px;border-top:1px solid var(--o-f2);display:flex;flex-direction:column;gap:6px}.of9-m label{font:500 13.5px/19px var(--n-police,system-ui)}.of9 textarea{width:100%;min-height:64px;padding:9px 11px;border:1px solid var(--o-f);border-radius:8px;background:transparent;color:var(--n-encre);font:400 13.5px/19px var(--n-police,system-ui);resize:vertical}
  .of9-t{list-style:none}.of9-t>li{display:grid;grid-template-columns:44px minmax(0,1fr) 84px minmax(150px,210px);align-items:center;gap:8px 14px;min-height:64px;padding:9px 16px;border-top:1px solid var(--o-f2)}.of9-t>li:first-child{border-top:0}.of9-t img,.of9-t .of9-v{width:44px;height:44px;border-radius:7px;object-fit:cover;background:var(--o-f2)}.of9-t span{min-width:0}.of9-t b{display:block;font:500 13.5px/19px var(--n-police,system-ui);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.of9-t small{display:block;overflow:hidden;text-overflow:ellipsis}
  .of9-f b{white-space:normal}.of9-f[data-q="accept"] b{color:var(--o-a)}.of9-x{grid-column:2/-1;display:flex;flex-wrap:wrap;align-items:center;gap:8px}.of9-x :is(.vu-btn){min-height:36px!important;border-radius:8px!important}.of9-x .contre6{display:inline-flex;gap:8px;align-items:center}.of9-x .contre6[hidden]{display:none!important}.of9.of9.of9.of9.of9.of9 .of9-x .vu-btn.vu-plein{width:auto!important;background:transparent!important;color:var(--n-encre)!important;border:1px solid var(--n-encre)!important;box-shadow:none!important}.of9-x .contre6-c{height:36px!important;min-height:36px!important;border-radius:8px!important}.of9-x .contre6-c input{height:34px!important;min-height:34px!important}
  .of9-ia{grid-column:2/-1;padding:10px 12px;border:1px solid var(--o-f);border-radius:8px;display:flex;flex-direction:column;gap:4px;white-space:pre-line}
  .of9-pl>li{grid-template-columns:44px minmax(0,1fr) 118px}.of9-e{display:inline-flex;align-items:center;border:1px solid var(--o-f);border-radius:8px;padding-right:9px}.of9 .of9-e input{width:100%;min-width:0;min-height:36px;margin:0;padding:0 4px 0 10px;border:0;background:transparent;color:var(--n-encre);text-align:right;font:500 14px/20px var(--n-police,system-ui)}.of9-e i{font-style:normal;color:var(--n-encre-2)}
  .of9-j>li{grid-template-columns:108px minmax(0,1fr)}.of9-j time{color:var(--n-encre-2);font-size:12.5px}.of9-j>li{min-height:52px}
  .of9 .of9-vide{padding:20px 16px;color:var(--n-encre-2)}.of9 .of9-dit{padding:10px 16px;border:1px solid var(--o-f);border-radius:8px}.of9 .of9-dit[data-ok="oui"]{border-color:var(--o-a)}.of9-pro{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 16px;border-top:1px solid var(--o-f2)}.of9-pro>span{flex:1 1 220px}.of9-pro svg{vertical-align:-2px;margin-left:4px;color:var(--n-encre-2)}.of9-pro b{color:var(--n-encre);font:600 13.5px/19px var(--n-police,system-ui)}.of9-pro small{display:block}
  @media (max-width:1180px){.of9>.of9-8,.of9>.of9-4{grid-column:1/-1}}
  @media (max-width:760px){.of9{padding:12px;gap:10px}.of9-x{display:grid;grid-template-columns:1fr 1fr}.of9-x>*{width:100%!important;margin:0!important}.of9-x>:is(.contre6,.conf5,.vu-plein){grid-column:1/-1;width:100%!important}.of9-t:not(.of9-pl):not(.of9-j)>li>span:nth-of-type(2){grid-column:2/-1}.of9-t:not(.of9-pl):not(.of9-j)>li>span:nth-of-type(2) :is(b,small){display:inline}.of9 :is(.of9-b,.of9-s button,.of9-n button,.of9-n input,.of9-e input,.of9-x .vu-btn){min-height:44px!important}.of9-n button{width:44px}.of9 :is(input,textarea){font-size:16px!important}.of9-s{display:flex;width:100%}.of9-s button{flex:1;padding:0 6px!important}.of9-t:not(.of9-pl):not(.of9-j)>li{grid-template-columns:44px minmax(0,1fr)}.of9-t:not(.of9-pl):not(.of9-j) .of9-f{grid-column:2/-1}.of9-x .contre6-c{height:44px!important}.of9-x .contre6-c input{height:42px!important}.of9-j>li{grid-template-columns:1fr;gap:0}}
  @media (prefers-reduced-motion:reduce){.of9-sw::after{transition:none}}`;
  const LOC = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' }, loc = () => LOC[U.langue()] || 'fr-FR';
  const eur = (n) => (Number(n) > 0 ? Number(n).toLocaleString(loc(), { style: 'currency', currency: 'EUR', minimumFractionDigits: Number(n) % 1 ? 2 : 0 }) : '—');
  const heure = (t) => { const d = new Date(t), h = d.toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? h : d.toLocaleDateString(loc(), { weekday: 'short' }) + ' ' + h; };
  const quand = (t) => new Date(t).toLocaleDateString(loc(), { day: 'numeric', month: 'short' }) + ' ' + new Date(t).toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit' });
  const img = (u) => (/^https:\/\//.test(String(u || '')) ? `<img src="${esc(u)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : '<i class="of9-v" aria-hidden="true"></i>');
  // Les mêmes arrondis que <regle-offres> (roSeuils), pour l'exemple calculé en direct — l'audit compare les deux.
  const plancherDe = (prix, pct) => (pct ? Math.ceil(Math.round(prix * 100) * pct / 10000) : null), basDe = (prix, bas) => (bas ? Math.floor(Math.round(prix * 100) * bas / 10000) : null);
  const RAISONS = ['hors_plateforme', 'colere', 'litige', 'lot', 'hors_annonce', 'tu_as_ecrit', 'auteur_pas_su', 'deux_refus', 'tours'];
  // Pourquoi VRM laisse cette offre (background.js `empechementOffre`, `offreAuVendeur`) : une phrase par raison, jamais « Laissée par toi » à sa place.
  const CAUSES = ['deja', 'garde', 'ailleurs', 'annonce', 'note', 'sans_avis', 'eviter', 'exclu', 'exclu_passu', 'garde_prix', 'deja_plus_bas', 'prix_passu', 'illisible', 'refus', 'incertain', 'main_rendue', 'fil_pas_lu'];
  const cleRaison = (r) => (RAISONS.includes(r) ? 'of9_m_' + r : CAUSES.includes(r) ? 'of9_c_' + r : '');
  function creer({ demander, rendre, gestes, etat, voirOffre }) {
    let d, at = 0, enVol = false, dit = null, conf = null, choixMode = null, choixIa = null, R = null, tous = false, apercus = {}, plTape = {}, msgTape = {}, minut = 0, combien = 12, etatVu;
    const dem = (m, cb) => demander(Object.assign({ from: 'vrm-badge' }, m), cb);
    function charger(force) { if (!force && Date.now() - at < 60000) return; at = Date.now(); dem({ action: 'offresPage', quoi: 'lire' }, (r) => { d = r && r.ok ? r : d || null; if (!enVol && !minut) R = null; rendre(); }); }
    const regle = () => R || (d && d.regle) || {};
    const nego = () => !!d && d.porte.nego === 'oui', iaPorte = () => !!d && d.porte.ia === 'oui';
    // L'IA telle que le serveur et ce navigateur la disent : fermée ⇒ rien d'elle n'est montré, SES messages partent (un réglage déjà allumé reste réglable).
    const iaOk = () => iaPorte() && (d.ia.actif || !['absente', 'horsoffre', 'offrepassu'].includes(d.iaEtat));
    const allume = () => !!d && (d.actif || (d.paliers && nego()));
    const mode = () => (!nego() ? 'simple' : choixMode || (d.paliers ? 'paliers' : 'simple'));
    const iaV = () => (!iaOk() ? 'non' : choixIa || (d.ia.actif ? (d.ia.essai ? 'essai' : 'oui') : allume() ? 'non' : 'essai'));
    const seg = (nom, v, l, off) => `<span class="of9-s" role="group" aria-label="${esc(T(nom))}">${l.map(([k, t]) => `<button type="button" data-of9-${nom.replace('of9_', '')}="${k}" aria-pressed="${v === k}"${off ? ' disabled' : ''}>${esc(T(t))}</button>`).join('')}</span>`;
    const nb = (k, v, min, max, aide) => `<span class="of9-n" data-of9-nb="${k}"><button type="button" data-of9-pas="-5" aria-label="${esc(T('of9_moins'))}">−</button><input type="number" inputmode="numeric" min="${min}" max="${max}" value="${v == null ? '' : v}" placeholder="—" aria-label="${esc(aide)}"><i>%</i><button type="button" data-of9-pas="5" aria-label="${esc(T('of9_plus'))}">+</button></span>`;
    const erreur = (r) => T(r && r.code === 'horsoffre' ? 'of9_avec_pro_seul' : r && r.code === 'ordre' ? 'of9_ko_ordre' : r && r.code === 'bornes' ? 'of9_ko_bornes' : r && r.code === 'au-dessus' ? 'of9_ko_dessus' : r && r.code === 'montant' ? 'of9_ko_montant' : 'ra_ko');
    // ── la règle, comme une phrase
    function carteRegle() {
      const r = regle(), m = mode(), on = allume(), px = exemple();
      const lignes = [`<div class="of9-l"><span><b>${esc(T('of9_accepte'))}</b><small>${esc(T(r.pct ? 'of9_accepte_note' : 'of9_accepte_sans'))}</small></span>${nb('pct', r.pct, 30, 100, T('of9_accepte'))}</div>`];
      if (nego()) lignes.unshift(`<div class="of9-l"><span><b>${esc(T('of9_mode'))}</b><small>${esc(T(m === 'paliers' ? 'of9_mode_paliers_note' : 'of9_mode_simple_note'))}</small></span>${seg('of9_mode', m, [['paliers', 'of9_mode_paliers'], ['simple', 'of9_mode_simple']], enVol)}</div>`);
      lignes.push(`<div class="of9-l"><span><b>${esc(T(m === 'paliers' ? 'of9_sous_paliers' : 'of9_sous'))}</b><small>${esc(T(r.sous === 'refuser' ? 'of9_sous_refuser_note' : 'of9_sous_laisser_note'))}</small></span>${seg('of9_sous', r.sous, [['laisser', 'of9_laisser'], ['refuser', 'g6_refuser']], enVol)}</div>`);
      if (m === 'paliers' || r.sous === 'refuser') lignes.push(`<div class="of9-l"><span><b>${esc(T(m === 'paliers' ? 'of9_bas_paliers' : 'of9_bas'))}</b><small>${esc(T(r.bas ? 'of9_bas_note' : m === 'paliers' ? 'of9_bas_sans_paliers' : 'of9_bas_sans'))}</small></span>${nb('bas', r.bas, 10, 99, T(m === 'paliers' ? 'of9_bas_paliers' : 'of9_bas'))}</div>`);
      const q = conf ? `<div class="of9-q" role="alertdialog" data-of9-confirme><p>${esc(T(conf.ia === 'essai' ? 'of9_conf_essai' : 'of9_conf'))}</p><div class="of9-d"><button type="button" class="of9-b of9-p" data-of9-oui${enVol ? ' disabled' : ''}>${esc(T('ra_oui'))}</button><button type="button" class="of9-b" data-of9-non>${esc(T('ra_annuler'))}</button></div></div>` : '';
      const paliersArretes = d.paliers && !nego() ? pro('of9_paliers_stop', 'of9_paliers_stop_note') : '';
      if (!paliersArretes && d.porte.nego === 'non') lignes.push(pro('of9_mode_paliers', 'of9_pro_verrou', true));
      const lue = d.regle.at && d.regle.par === 'app' ? `<small data-of9-app>${esc(T('of9_dans_app', { d: quand(d.regle.at) }))}</small>` : '';
      return `<section class="of9-c of9-8" data-of9-bloc="regle" data-mode="${m}"><header><span><h2>${esc(T('of9_titre'))}</h2>${lue}</span><span class="of9-d" style="align-items:center"><small>${esc(T(on ? (iaV() === 'essai' && d.ia.actif ? 'of9_ia_essai' : 'of9_on') : 'of9_off'))}</small><button type="button" class="of9-sw" role="switch" aria-checked="${on}" aria-label="${esc(T('of9_titre'))}" data-of9-allumer${enVol ? ' disabled' : ''}></button></span></header>${bandeIA()}${q}${paliersArretes}${lignes.join('')}${px}${lignesIA()}</section>`;
    }
    // 5.818 (`iaclair`) : ce que l'IA fait ici, avec les mots partagés. Fermée par l'offre, ou réglée sur « Non » ⇒ rien d'elle n'est annoncé.
    const IC = U.iaClair; let moteurs, moteursAt = 0;
    function bandeIA() {
      if (!IC || !iaOk()) return ''; if (Date.now() - moteursAt > 60000) { moteursAt = Date.now(); dem({ action: 'iaVue' }, (r) => { moteurs = r && r.ok ? r : moteurs || null; rendre(); }); }
      const v = iaV(); return IC.bande({ lieu: 'offres', mode: IC.mode('offres', { actif: allume() && v !== 'non', essai: v === 'essai' }), moteur: moteurs ? IC.moteur({ lieu: 'offres', chrome: moteurs.chrome, etat: moteurs.etat }) : { k: 'passu' } });
    }
    // L'exemple : un de SES articles (celui dont le prix est le plus proche de 50 €), calculé en direct ; aucun lu ⇒ rien.
    function exemple() {
      const r = regle(), m = mode(), l = (d.articles || []).filter((x) => Number(x.prix) >= 5 && x.plDe !== 'mini'), x = l.slice().sort((a, b) => Math.abs(a.prix - 50) - Math.abs(b.prix - 50))[0];
      if (!r.pct) return `<div class="of9-z"><p class="of9-g" data-of9-exemple="sans">${esc(T('of9_ex_sans'))}</p></div>`;
      const bas = r.bas && r.bas < r.pct ? r.bas : null, coupe = r.sous === 'refuser' ? (bas || (m === 'paliers' ? 0 : r.pct)) : m === 'paliers' ? bas || 0 : 0;
      const z = [[r.sous === 'refuser' ? 'bas' : 'entre', coupe, r.sous === 'refuser' ? 'of9_z_refuse' : 'of9_z_laisse'], ['entre', r.pct - coupe, m === 'paliers' ? 'of9_z_negocie' : 'of9_z_laisse'], ['haut', 100 - r.pct, 'of9_z_accepte']].filter((y) => y[1] > 0 || y[0] === 'haut');
      let ph = '';
      if (x) { const F = plancherDe(x.prix, r.pct), Bs = bas ? basDe(x.prix, bas) : coupe === r.pct ? F : null, v = { p: eur(x.prix), a: eur(F), b: Bs ? eur(Bs) : '' };
        ph = [T('of9_ex_accepte', v), m === 'paliers' ? T(Bs && Bs < F ? 'of9_ex_negocie_entre' : 'of9_ex_negocie', v) : '', Bs && r.sous === 'refuser' ? T('of9_ex_refuse', v) : m !== 'paliers' ? T('of9_ex_laisse', v) : ''].filter(Boolean).join(' · '); }
      return `<div class="of9-z"><div role="img" aria-label="${esc(z.map((y) => T(y[2])).join(', '))}">${z.map((y) => `<i data-z="${y[0]}" style="flex:${Math.max(3, y[1])}"></i>`).join('')}</div><ul>${z.map((y) => `<li data-z="${y[0]}"><i aria-hidden="true"></i>${esc(T(y[2]))}</li>`).join('')}</ul>${ph ? `<p class="of9-ex" data-of9-exemple>${esc(ph)}</p><small>${esc(x.titre)}</small>` : ''}</div>`;
    }
    const CAD = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="5.5" y="10.5" width="13" height="9.5" rx="1.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>';
    const pro = (t, n, verrou) => `<div class="of9-pro" data-of9-pro="${verrou ? 'verrou' : 'arrete'}"><span><b>${esc(T(t))}${verrou ? ' ' + CAD : ''}</b><small>${esc(T(n))}</small></span><button type="button" class="of9-b" data-of9-voir>${esc(T('of9_voir_offre'))}</button></div>`;
    // L'IA (19,99 € et plus) : elle écrit les mots, jamais le prix ; combien de contre-offres ; ce qui reste ce mois.
    function lignesIA() {
      let ia = '';
      if (iaOk()) { const v = iaV(), q = d.quota;
        const st = d.epuise ? 'of9_ia_epuise' : d.iaEtat !== 'disponible' ? 'of9_ia_absente' : v === 'non' ? 'of9_ia_non_note' : v === 'essai' ? 'of9_ia_essai_note' : 'of9_ia_oui_note';
        ia = `<div class="of9-l"><span><b>${esc(T('of9_ia'))}</b><small data-of9-ia-etat="${esc(d.iaEtat)}">${esc(T(st))}</small></span>${seg('of9_ia', v, [['non', 'of9_ia_non'], ['essai', 'of9_ia_essai'], ['oui', 'of9_ia_oui']], enVol)}</div>`
          + (v !== 'non' && mode() === 'paliers' ? `<div class="of9-l"><span><b>${esc(T('of9_tours'))}</b><small>${esc(T('of9_tours_note'))}</small></span><span class="of9-s" role="group" aria-label="${esc(T('of9_tours'))}">${[2, 3, 4, 5, 6].map((n) => `<button type="button" data-of9-tours="${n}" aria-pressed="${d.ia.tours === n}"${enVol ? ' disabled' : ''}>${n}</button>`).join('')}</span></div>` : '')
          + (q && q.total > 0 ? `<div class="of9-l"><span><b>${esc(T('of9_quota'))}</b></span><b data-of9-quota>${esc(T('of9_quota_v', { n: Math.max(0, q.total - q.utilise), m: q.total }))}</b></div>` : ''); }
      return ia;
    }
    // ── les messages : SES textes (à 9,99 €, les seuls) ; dès 19,99 €, l'IA écrit et SES textes servent de secours
    function carteMessages() {
      const r = regle(), zone = (k, v, note) => `<div class="of9-m"><label for="of9-${k}">${esc(T('of9_msg_' + k))}</label><textarea id="of9-${k}" data-of9-msg="${k}" maxlength="1000" rows="3">${esc(msgTape[k] != null ? msgTape[k] : v)}</textarea>${note ? `<small>${esc(T(note))}</small>` : ''}</div>`;
      return `<section class="of9-c of9-4" data-of9-bloc="messages" data-ia="${iaOk() ? iaV() : 'horsoffre'}"><header><h2>${esc(T('of9_messages'))}</h2></header>${zone('accepte', d.messages.accepte, iaV() !== 'non' ? 'of9_msg_secours' : 'of9_msg_vars')}`
        + `<div class="of9-l"><span><b>${esc(T('of9_nonengagee'))}</b></span><button type="button" class="of9-sw" role="switch" aria-checked="${d.messages.nonEngagee}" aria-label="${esc(T('of9_nonengagee'))}" data-of9-ne></button></div>`
        + (r.sous === 'refuser' ? zone('refus', d.messages.refus, 'of9_msg_refus_note') : '') + `<div class="of9-l"><span><b>${esc(T('ex_titre'))}</b></span><button type="button" class="of9-b" data-par-sous-b="exclus">${esc(T('ex_voir'))}</button></div></section>`;
    }
    // ── ce que VRM fera de chaque offre reçue
    function ligneFera(o) {
      const essai = allume() && iaOk() && d.ia.actif && d.ia.essai;   // l'essai n'envoie rien : « serait », jamais « sera »
      if (essai && ['accept', 'contre', 'reject'].includes(o.quoi) && !o.incertaine) return ['', T('of9_fe_' + o.quoi, { p: o.prixC ? eur(o.prixC / 100) : '' }), plancherDit(o)];
      if (o.incertaine) return ['', T('of9_f_incertaine'), ''];
      if (o.quoi === 'accept') return ['accept', o.at ? T('of9_f_accepte_a', { h: heure(o.at) }) : T('of9_f_accepte'), plancherDit(o)];
      if (o.quoi === 'contre') return ['contre', o.at ? T('of9_f_contre_a', { p: eur(o.prixC / 100), h: heure(o.at) }) : T('of9_f_contre', { p: eur(o.prixC / 100) }), plancherDit(o)];
      if (o.quoi === 'reject') return ['reject', o.at ? T('of9_f_refuse_a', { h: heure(o.at) }) : T('of9_f_refuse'), plancherDit(o)];
      return ['', T('of9_f_laisse'), T(cleRaison(o.raison) ? cleRaison(o.raison) : o.raison === 'sans_plancher' ? 'of9_r_sans' : o.raison === 'eteint' ? 'of9_r_eteint' : o.raison === 'traitee' ? 'of9_r_traitee' : 'of9_r_sous')];
    }
    const plancherDit = (o) => (o.plC ? T(o.plDe === 'mini' ? 'of9_pl_mini' : 'of9_pl_regle', { p: eur(o.plC / 100) }) : '');
    function carteOffres() {
      const e = etat && etat(), l = d.offres || [];
      const rang = (o) => { const k = o.tx + ':' + o.oid, [q, f, s] = ligneFera(o), a = apercus[k], g = gestes ? gestes(k) : '', auto = o.quoi !== 'laisser' && allume();
        const txt = !a ? '' : a === 'lecture' ? `<div class="of9-ia" role="status"><small>${esc(T('of9_ia_ecrit'))}</small></div>` : `<div class="of9-ia" data-of9-apercu="${esc(a.source || '')}">${a.ok && a.texte ? `<small>${esc(T('of9_ia_apercu'))}</small><div class="of18-t"><span>${esc(a.texte)}</span>${IC && a.source === 'ia' ? IC.refaire(`data-of18-refaire="${esc(k)}"`, a.vol) : ''}</div>${a.dit ? `<small role="status">${esc(a.dit)}</small>` : ''}${a.source === 'secours' ? `<small>${esc(T('of9_ia_secours'))}</small>` : ''}` : `<small>${esc(T(a.ok && a.geste === 'laisser' ? 'of9_ia_rien' : a.ok ? 'of9_ia_msg_pose' : 'of9_ia_absente'))}</small>`}</div>`;
        return `<li data-offre="${esc(k)}" data-of9-quoi="${esc(o.quoi)}">${img(o.photo)}<span><b>${esc(o.titre || '—')}</b><small>${esc(o.pseudo || '')}</small></span><span><b>${esc(eur(o.prix))}</b><small>${o.affiche ? esc(T('of9_sur', { p: eur(o.affiche) })) : ''}</small></span><span class="of9-f" data-q="${q}"><b>${esc(f)}</b><small>${esc(s)}</small></span>${txt}<div class="of9-x">${g}${auto ? `<button type="button" class="vu-btn" data-of9-laisser="${esc(k)}">${esc(T('of9_laisser'))}</button>` : ''}${iaOk() && iaV() !== 'non' && o.quoi !== 'laisser' ? `<button type="button" class="vu-btn" data-of9-apercu-de="${esc(k)}"${a === 'lecture' ? ' disabled' : ''}>${esc(T('of9_ia_voir'))}</button>` : ''}</div></li>`; };
      return `<section class="of9-c of9-8" data-of9-bloc="offres" data-n="${l.length}"><header><h2>${esc(T('of9_recues'))}</h2><small>${l.length ? l.length : ''}</small></header>${e ? `<div class="of9-l" role="status" data-of9-geste="${e.ok ? 'ok' : 'ko'}"><span>${esc(e.texte)}</span></div>` : ''}${l.length ? `<ul class="of9-t">${l.map(rang).join('')}</ul>` : `<p class="of9-vide">${esc(T('of9_aucune'))}</p>`}</section>`;
    }
    // ── le plancher de chaque article
    function cartePlanchers() {
      const l = d.articles; if (!l) return `<section class="of9-c of9-4" data-of9-bloc="planchers"><header><h2>${esc(T('of9_planchers'))}</h2></header><p class="of9-vide">${esc(T('of9_pas_lu'))}</p></section>`;
      const v = (tous || !d.sans ? l : l.filter((x) => !x.plC)), vus = v.slice(0, combien);
      const rang = (x) => `<li data-of9-article="${esc(x.id)}" data-de="${x.plDe || 'aucun'}">${img(x.photo)}<span><b>${esc(x.titre)}</b><small>${esc(eur(x.prix) + ' · ' + T(x.plDe === 'mini' ? 'of9_de_mini' : x.plDe === 'regle' ? 'of9_de_regle' : 'of9_de_aucun'))}</small></span><span class="of9-e"><input type="text" inputmode="decimal" data-of9-plancher="${esc(x.id)}" value="${esc(plTape[x.id] != null ? plTape[x.id] : x.plDe === 'mini' ? String(x.plC / 100).replace('.', ',') : '')}" placeholder="${x.plDe === 'regle' ? esc(String(x.plC / 100).replace('.', ',')) : '—'}" aria-label="${esc(T('of9_plancher') + ' · ' + x.titre)}"><i>€</i></span></li>`;
      return `<section class="of9-c of9-4" data-of9-bloc="planchers" data-sans="${d.sans}"><header><h2>${esc(T('of9_planchers'))}</h2>${d.sans ? `<span class="of9-s" role="group" aria-label="${esc(T('of9_planchers'))}"><button type="button" data-of9-tous="non" aria-pressed="${!tous}">${esc(T('of9_sans_court', { n: d.sans }))}</button><button type="button" data-of9-tous="oui" aria-pressed="${tous}">${esc(T('of9_tous'))}</button></span>` : ''}</header>`
        + (d.sans ? `<div class="of9-l"><span data-of9-sans><small>${esc(T(d.sans === 1 ? 'of9_sans_1' : 'of9_sans', { n: d.sans }))}</small></span></div>` : '') + (vus.length ? `<ul class="of9-t of9-pl">${vus.map(rang).join('')}</ul>` : `<p class="of9-vide">${esc(T('of9_aucun_article'))}</p>`) + (v.length > combien ? `<div class="of9-l"><button type="button" class="of9-b" data-of9-plus>${esc(T('of9_voir_plus', { n: v.length - combien }))}</button></div>` : '') + '</section>';
    }
    // ── ce qui a été fait
    function carteJournal() {
      const l = d.journal || [];
      const ph = (e) => { const v = { p: eur(e.prix), v: e.vers ? eur(e.vers) : '—' }; return T(e.quoi === 'main' ? 'of9_j_main' : (e.essai ? 'of9_je_' : 'of9_j_') + (['accept', 'reject', 'contre'].includes(e.quoi) ? e.quoi : 'laisser'), v); };
      return `<section class="of9-c" data-of9-bloc="journal" data-n="${l.length}"><header><h2>${esc(T('of9_journal'))}</h2></header>${l.length ? `<ul class="of9-t of9-j">${l.map((e) => `<li><time>${esc(quand(e.at))}</time><span><b>${esc(ph(e))}</b><small>${esc([e.titre, cleRaison(e.raison) ? T(cleRaison(e.raison)) : ''].filter(Boolean).join(' · '))}</small>${e.texte ? `<small>« ${esc(e.texte)} »</small>` : ''}</span></li>`).join('')}</ul>` : `<p class="of9-vide">${esc(T('of9_journal_vide'))}</p>`}</section>`;
    }
    function html() {
      { const e = etat ? etat() : null; if (e !== etatVu) { etatVu = e; if (e && e.ok) at = 0; } }   // une offre vient d'être tranchée ici : la page relit
      charger(false);
      const c = d === undefined ? `<p class="of9-dit" role="status">${esc(T('fo9_lecture'))}</p>`
        : d === null ? `<div class="of9-c" data-of9-etat="pas-su"><div class="of9-l"><span>${esc(T('of9_pas_lu'))}</span><button type="button" class="of9-b" data-of9-relire>${esc(T('vc9_reessayer'))}</button></div></div>`
          : (dit ? `<p class="of9-dit" role="status" data-ok="${dit.ok ? 'oui' : 'non'}">${esc(dit.texte)}</p>` : '') + (d.porte.nego === 'pas-su' ? `<p class="of9-dit" role="status">${esc(T('of9_offre_pas_su'))}</p>` : '') + carteRegle() + carteMessages() + carteOffres() + cartePlanchers() + carteJournal();
      return `<style data-vrm-offres-css>${CSS}</style><div class="of9" data-of9="${d ? 'lu' : d === null ? 'pas-su' : 'lecture'}" data-nego="${d ? d.porte.nego : ''}" data-allume="${allume()}">${c}</div>`;
    }
    // ── écrire (l'un après l'autre ; ce qui revient est relu)
    const fini = (r, ok) => { enVol = false; dit = { ok: !!(r && r.ok), texte: r && r.ok ? ok || T('of9_enregistre') : erreur(r) }; at = 0; rendre(); setTimeout(() => { if (dit && dit.ok) { dit = null; rendre(); } }, 4000); };
    function regler(v, confirme) {
      if (enVol) return; enVol = true; dit = null; rendre();
      dem(Object.assign({ action: 'offresPage', quoi: 'regler', confirme: confirme === true }, v), (r) => {
        if (r && r.code === 'confirmation') { enVol = false; conf = v; rendre(); return; }
        conf = null; if (r && r.ok) { d.actif = v.actif; d.paliers = v.actif && v.mode === 'paliers'; if (iaOk()) d.ia = Object.assign({}, d.ia, { actif: v.ia !== 'non', essai: v.ia !== 'oui', ...(v.tours ? { tours: v.tours } : {}) }); choixMode = v.actif ? null : v.mode; choixIa = v.actif ? null : v.ia; } fini(r); });
    }
    const voulu = (x) => Object.assign({ actif: allume(), mode: mode(), ia: iaV() }, x);
    function changer(x) { if (x.mode) choixMode = x.mode; if (x.ia) choixIa = x.ia; if (allume() || x.tours) { const v = voulu(x); choixMode = null; choixIa = null; regler(v, false); } else rendre(); }
    function poserRegle(x) {
      R = Object.assign({}, regle(), x); rendre(); clearTimeout(minut);
      minut = setTimeout(() => { minut = 0; const lue = d.regle.at, envoi = {}; for (const k of ['pct', 'bas', 'sous']) if (R[k] !== d.regle[k]) envoi[k] = R[k]; if (!Object.keys(envoi).length) return; enVol = true; rendre();
        dem({ action: 'reglageAuto', cle: 'vrm_regle_prix', valeur: envoi }, (r) => { if (r && r.ok) d.regle = Object.assign({}, d.regle, { pct: r.valeur.pct, bas: r.valeur.bas, sous: r.valeur.sous, at: r.valeur.at, par: r.valeur.par }); R = null; fini(r, r && r.ok && r.avantAt && r.avantAt !== lue ? T('of9_change_ailleurs') : ''); }); }, 700);
    }
    const ecrire = (cle, valeur) => { enVol = true; dem({ action: 'reglageAuto', cle, valeur }, (r) => fini(r)); };
    function lier(R0) {
      const E = R0.querySelector('[data-of9]'); if (!E || E.__lie) return; E.__lie = true; const on = (s, f, ev) => E.querySelectorAll(s).forEach((b) => b.addEventListener(ev || 'click', () => f(b)));
      on('[data-of9-relire]', () => { d = undefined; charger(true); rendre(); });
      on('[data-of9-voir]', () => voirOffre && voirOffre());
      on('[data-of9-allumer]', () => { if (allume()) { const v = voulu({ actif: false }); conf = null; regler(v, false); } else { conf = voulu({ actif: true }); rendre(); } });
      on('[data-of9-oui]', () => { if (conf) regler(conf, true); }); on('[data-of9-non]', () => { conf = null; choixMode = null; choixIa = null; rendre(); });
      on('[data-of9-mode]', (b) => changer({ mode: b.getAttribute('data-of9-mode') })); on('[data-of9-ia]', (b) => changer({ ia: b.getAttribute('data-of9-ia') })); on('[data-of9-tours]', (b) => changer({ tours: Number(b.getAttribute('data-of9-tours')) }));
      on('[data-of9-sous]', (b) => poserRegle({ sous: b.getAttribute('data-of9-sous') }));
      E.querySelectorAll('[data-of9-nb]').forEach((n) => { const k = n.getAttribute('data-of9-nb'), c = n.querySelector('input'), min = Number(c.min), max = Number(c.max);
        const borne = (v) => { const r = regle(); let x = Math.max(min, Math.min(max, Math.round(v))); if (k === 'bas' && r.pct && x >= r.pct) x = r.pct - 1; return x; };
        n.querySelectorAll('[data-of9-pas]').forEach((b) => b.addEventListener('click', () => { const v = Number(c.value); poserRegle({ [k]: borne(c.value === '' ? (k === 'pct' ? 80 : 60) : v + Number(b.getAttribute('data-of9-pas'))) }); }));
        c.addEventListener('change', () => { const t = String(c.value).trim(); poserRegle({ [k]: t === '' ? null : borne(Number(t)) }); }); });
      E.querySelectorAll('[data-of9-msg]').forEach((c) => { const k = c.getAttribute('data-of9-msg'); c.addEventListener('input', () => { msgTape[k] = c.value; }); c.addEventListener('change', () => { const t = c.value; delete msgTape[k]; d.messages[k] = t; if (k === 'refus') ecrire('vinted_offre_refus_msg', t); else ecrire('vinted_offre_accepte_msg', { texte: t, siNonEngagee: d.messages.nonEngagee }); }); });
      on('[data-of9-ne]', () => { d.messages.nonEngagee = !d.messages.nonEngagee; ecrire('vinted_offre_accepte_msg', { texte: d.messages.accepte, siNonEngagee: d.messages.nonEngagee }); rendre(); });
      on('[data-of9-tous]', (b) => { tous = b.getAttribute('data-of9-tous') === 'oui'; combien = 12; rendre(); }); on('[data-of9-plus]', () => { combien += 24; rendre(); });
      E.querySelectorAll('[data-of9-plancher]').forEach((c) => { const id = c.getAttribute('data-of9-plancher'); c.addEventListener('input', () => { plTape[id] = c.value; }); c.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') c.blur(); });
        c.addEventListener('change', () => { const x = d.articles.find((y) => y.id === id), t = c.value.trim(); enVol = true; dem({ action: 'prixMiniCarte', quoi: 'poser', articles: [{ item: id, min: t || null, prix: x && x.prix }], confirme: true }, (r) => { if (r && r.ok) delete plTape[id]; fini(r); }); }); });
      on('[data-of9-laisser]', (b) => { const [tx, oid] = b.getAttribute('data-of9-laisser').split(':'); enVol = true; dem({ action: 'offresPage', quoi: 'laisser', tx, oid }, (r) => fini(r, T('of9_laissee'))); });
      on('[data-of18-refaire]', (b) => { const k = b.getAttribute('data-of18-refaire'), [tx, oid] = k.split(':'), a = apercus[k]; if (!a || a.vol || !a.texte) return; a.vol = true; a.dit = ''; rendre();
        dem({ action: 'offresPage', quoi: 'apercu', tx, oid, eviter: a.texte }, (r) => { if (r && r.ok && r.texte && r.source === 'ia' && r.texte !== a.texte) apercus[k] = Object.assign({}, r, { dit: IC.T('refaire.fait') }); else { a.vol = false; a.dit = IC.T('refaire.ko'); } rendre(); }); });
      on('[data-of9-apercu-de]', (b) => { const k = b.getAttribute('data-of9-apercu-de'), [tx, oid] = k.split(':'); apercus[k] = 'lecture'; rendre(); dem({ action: 'offresPage', quoi: 'apercu', tx, oid }, (r) => { apercus[k] = r || { ok: false }; rendre(); }); });
    }
    return { html, lier };
  }
  globalThis.VRM_OFFRES = Object.freeze({ creer, plancherDe, basDe });
})();
