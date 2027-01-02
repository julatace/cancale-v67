// ════════
//  LES PAGES « COMPTE » DU PANNEAU (26 déc. — Julien : « fais beaucoup plus d'onglets… mon compte, etc. Parce qu'il y a
//  des personnes qui auront que l'extension »). Mon compte, Abonnement (Statistiques · Comptabilité · Stock : vrm-gestion.js).
//  Aucun calcul ici : ce que le panneau a déjà lu ; pas lu ⇒ « — ».
//  Textes : vrm-ui.js, clés `pg9_*`, 5 langues.
// ════════
(() => {
  if (globalThis.VRM_PAGES) return;
  const U = globalThis.VRM_UI; if (!U) return; const T = (k, x) => U.T(k, x), esc = U.esc;
  const LOC = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' }, loc = () => LOC[U.langue()] || 'fr-FR';
  const CSS = `
  .pg9 { --f: color-mix(in srgb, var(--n-encre) 12%, transparent); --f2: color-mix(in srgb, var(--n-encre) 22%, transparent); display: flex; flex-direction: column; gap: 14px; padding: 18px 16px 28px; font: 400 14px/20px var(--n-police, system-ui); color: var(--n-encre); }
  .pg9 * { box-sizing: border-box; } .pg9 :is(p, h2, ul) { margin: 0; padding: 0; } .pg9 ul { list-style: none; } .pg9 h2 { font: 600 15px/22px var(--n-police, system-ui); }
  .pg9-c { border: 1px solid var(--f); border-radius: 8px; padding: 16px; display: flex; flex-direction: column; gap: 12px; min-width: 0; } .pg9-c > p { color: var(--n-encre-2); }
  .pg9-n { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); border: 1px solid var(--f); border-radius: 8px; overflow: hidden; } .pg9-n > div { padding: 14px 16px; display: flex; flex-direction: column; gap: 4px; box-shadow: 1px 0 0 var(--f), 0 1px 0 var(--f); } .pg9-n span, .pg9-n small { color: var(--n-encre-2); font: 400 13px/18px var(--n-police, system-ui); } .pg9-n b { font: 600 24px/30px var(--n-police, system-ui); font-variant-numeric: tabular-nums; }
  .pg9-g { display: flex; align-items: flex-end; gap: 4px; height: 150px; border-bottom: 1px solid var(--f2); } .pg9-g > span { flex: 1; min-width: 0; height: 100%; display: flex; align-items: flex-end; } .pg9-g i { display: block; width: 100%; min-height: 2px; border-radius: 3px 3px 0 0; background: color-mix(in srgb, var(--vif) 55%, transparent); } .pg9-g span:last-child i { background: var(--vif); }
  .pg9-m { display: flex; align-items: stretch; gap: 10px; height: 230px; } .pg9-m button { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 10px 4px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: var(--n-encre); font: inherit; cursor: pointer; } .pg9-m button:hover { background: color-mix(in srgb, var(--n-encre) 5%, transparent); } .pg9-m button[aria-pressed="true"] { border-color: var(--vif); } .pg9-m b { font: 600 13px/18px var(--n-police, system-ui); font-variant-numeric: tabular-nums; } .pg9-m span { flex: 1; width: min(64px, 80%); display: flex; align-items: flex-end; } .pg9-m i { display: block; width: 100%; border-radius: 3px 3px 0 0; background: color-mix(in srgb, var(--vif) 55%, transparent); } .pg9-m [aria-pressed="true"] i { background: var(--vif); } .pg9-m small { color: var(--n-encre-2); font: 400 12.5px/17px var(--n-police, system-ui); }
  .pg9-gd { display: flex; justify-content: space-between; color: var(--n-encre-2); font: 400 12.5px/17px var(--n-police, system-ui); }
  .pg9-l li { display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 6px 0; border-top: 1px solid var(--f); } .pg9-l li:first-child { border-top: 0; } .pg9-l li > span:not([aria-hidden]) { flex: 1; min-width: 0; display: flex; flex-direction: column; overflow-wrap: anywhere; } .pg9-l b { font-weight: 600; } .pg9-l small { color: var(--n-encre-2); font: 400 12.5px/17px var(--n-police, system-ui); } .pg9-l li > b { font-variant-numeric: tabular-nums; white-space: nowrap; }
  .pg9-o { display: flex; flex-wrap: wrap; gap: 8px; } .pg9 .pg9-b { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0 16px; border: 1px solid var(--f2); border-radius: 6px; background: transparent; color: var(--n-encre); font: 500 13.5px/20px var(--n-police, system-ui); text-decoration: none; cursor: pointer; } .pg9 .pg9-b:hover { background: color-mix(in srgb, var(--n-encre) 7%, transparent); } .pg9 .pg9-b[data-plein] { background: var(--n-encre); border-color: var(--n-encre); color: var(--n-fond); font-weight: 600; }
  .pg9-j { display: block; height: 6px; border-radius: 3px; background: var(--f); overflow: hidden; } .pg9-j i { display: block; height: 100%; background: var(--vif); }
  .pg9-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(440px, 1fr)); gap: 14px; align-items: stretch; }
  @media (max-width: 760px) { .pg9-2 { grid-template-columns: minmax(0, 1fr); } .pg9-n { grid-template-columns: 1fr 1fr; } .pg9 .pg9-b { flex: 1 1 100%; } }`;
  const nb = (n) => (n == null || !Number.isFinite(Number(n)) ? '—' : Number(n).toLocaleString(loc()));
  const eur = (n) => (n == null || !Number.isFinite(Number(n)) ? '—' : Number(n).toLocaleString(loc(), { style: 'currency', currency: 'EUR' }));
  // (28 déc., langues) le prix tel que le serveur l'écrit (« 19,99 € par mois ») dit dans la langue du panneau (« €19.99 / month ») ; illisible ⇒ tel quel.
  const prixLangue = (p) => { const t = String(p || ''); if (!t || /^fr/.test(loc())) return t; const m = /(\d[\d\s\u00a0\u202f.]*(?:,\d{1,2})?)\s?€/.exec(t); const n = m ? Number(m[1].replace(/[\s\u00a0\u202f.]/g, '').replace(',', '.')) : NaN; return n > 0 ? eur(n) + ' ' + T(/\ban\b/.test(t) ? 'of8_par_an' : 'of8_par_mois') : t; };
  const page = (k, corps) => `<style data-vrm-pages-css>${CSS}</style><section class="pg9" data-pg9="${k}">${corps}</section>`;
  const carte = (titre, corps, attrs = '') => `<section class="pg9-c" ${attrs}><h2>${esc(titre)}</h2>${corps}</section>`;
  const nombres = (l) => `<div class="pg9-n">${l.map(([k, v, s]) => `<div data-pg9-n="${k}"><span>${esc(T(k))}</span><b>${esc(v)}</b>${s ? `<small>${esc(s)}</small>` : ''}</div>`).join('')}</div>`;
  const app = (q, k) => `<div class="pg9-o"><a class="pg9-b" href="https://vrm.center/?tab=${q}" target="_blank" rel="noopener" data-pg9-app="${esc(q)}">${esc(T(k))}</a></div>`;
  const attente = () => `<p role="status">${esc(T('fo9_lecture'))}</p>`, pasLu = () => `<p role="status" data-pg9-pas-lu>— ${esc(T('pg9_pas_lu'))}</p>`;
  const mois = (ym) => { const d = new Date(ym + '-15T12:00:00Z'); const t = Number.isFinite(d.getTime()) ? d.toLocaleDateString(loc(), { month: 'long', year: 'numeric' }) : ym; return t.charAt(0).toUpperCase() + t.slice(1); };

  // MON COMPTE : l'adresse, les comptes Vinted reliés, le mot de passe (sur vrm.center), les textes légaux, se déconnecter.
  // (28 déc., finitions) Plus de « Langue » : elle ouvrait les Paramètres de VRM où le choix de la langue est caché (français seul au
  //    lancement, `choixLangueOuvert`) — un lien mort. Le panneau suit la langue du navigateur.
  // 31 déc. (refonte « carré », maquette approuvée) : l'adresse en en-tête d'état ; à gauche les comptes Vinted ; à droite « Compte VRM » et
  //    « Extension et e-mails » en rangées entières touchables (icône, mot, ›) ; les textes légaux en carrés. Mêmes attributs, mêmes gestes.
  const IC31 = { cle: '<circle cx="8" cy="15" r="3.5"/><path d="M10.5 12.5 19 4m-3 3 2.5 2.5"/>', qui: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 19.5c1.2-3.2 3.8-4.8 7-4.8s5.8 1.6 7 4.8"/>', sortir: '<path d="M10 5H5.5v14H10M14 8l4 4-4 4M18 12H9"/>',
    puce: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9.5 3.5v3M14.5 3.5v3M9.5 17.5v3M14.5 17.5v3M3.5 9.5h3M3.5 14.5h3M17.5 9.5h3M17.5 14.5h3"/>', mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>', offre: '<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="M3.5 10h17"/>' };
  const ic31 = (k) => `<i class="mc31-i" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${IC31[k]}</svg></i>`;
  // une rangée entière : <a> ou <button> selon le geste ; « fin » = ce qui se lit à droite (sinon le chevron)
  const r31 = (tag, attrs, ic, t, s, fin) => `<li><${tag} class="mc31-r" ${attrs}>${ic31(ic)}<span><b>${esc(t)}</b>${s ? `<small>${esc(s)}</small>` : ''}</span>${fin != null ? fin : '<em aria-hidden="true">›</em>'}</${tag}></li>`;
  function moncompte({ vrm, comptes, plafond, ici, vignette, sortir, enVol, version, offre, mails }) {
    const v = vrm || {}, L = Array.isArray(comptes) ? comptes.filter((c) => c && c.site === 'vinted') : null;
    const n = L ? (plafond ? T('pg9_n_sur', { n: L.length, m: plafond }) : nb(L.length)) : '—';
    const tete = `<header class="ux-tete mc31-t"><div><strong${v.connecte ? ' data-pg9-email' : ''}>${esc(v.connecte ? v.email || '—' : T('pg9_compte_vrm'))}</strong><span class="ux-s">${esc(v.connecte ? T('pg9_connecte') : T('vc9_connecte'))}</span></div>${v.connecte ? '' : `<button type="button" class="pg9-b" data-plein data-montrer-connexion>${esc(T('pg9_se_connecter'))}</button>`}</header>`;
    const cps = `<section class="mc31-s" data-pg9-comptes="${L ? L.length : ''}"><h2 class="mc31-h">${esc(T('pg9_comptes'))} <span>${esc(n)}</span></h2><div class="mc31-c">${comptes === undefined || comptes === null ? attente() : !L ? pasLu() : !L.length ? `<p>${esc(T('cp8_aucun'))}</p>` : `<ul class="pg9-l">${L.map((c) => `${String(c.id) === String(ici) ? `<li>${vignette ? vignette(c) : ''}<span><b>${esc(c.nom || c.id)}</b><small>${esc(T('cpt7_ici'))}</small></span></li>` : `<li><button type="button" class="mc31-cp" data-compte-voir="${esc('vinted|' + c.id)}" data-ici="non">${vignette ? vignette(c) : ''}<span><b>${esc(c.nom || c.id)}</b></span><em aria-hidden="true">›</em></button></li>`}`).join('')}</ul>`}<a class="mc31-plus" href="/member/signup/select_type" target="_top" title="${esc(T('mz_ajouter_dit'))}" data-pg9-ajouter>+ ${esc(T('mz_ajouter'))}</a></div></section>`;
    const O = offre || {}, reste = Number.isInteger(O.plafond) && Number.isInteger(O.utilises) ? Math.max(0, O.plafond - O.utilises) : null;
    const compte = v.connecte ? `<section class="mc31-s"><h2 class="mc31-h">${esc(T('pg9_compte_vrm'))}</h2><ul class="mc31-c">${r31('a', 'href="https://vrm.center/?tab=settings&vue=compte" target="_blank" rel="noopener" data-pg9-app="settings"', 'cle', T('pg9_mdp'))}${r31('button', 'type="button" data-changer-vrm', 'qui', T('pg9_changer'))}${r31('button', 'type="button" data-pg9-r="offre" data-onglet-b="abonnement"', 'offre', T('pg9_abonnement'), [O.nom, O.dit].filter(Boolean).join(' · ') || '—')}${Number.isInteger(O.plafond) ? `<li data-pg9-r="places" class="mc31-r"><span><b>${esc(T('pg9_places'))}</b></span><b>${reste === null ? '—' : esc(T('pg9_n_sur', { n: nb(reste), m: nb(O.plafond) }))}</b></li>` : ''}${sortir ? '' : r31('button', 'type="button" data-pg9-sortir', 'sortir', T('pg9_sortir'))}</ul>${sortir ? `<div class="mc31-q" role="alertdialog" aria-label="${esc(T('pg9_sortir_q'))}" data-pg9-sortir-q><p>${esc(T('pg9_sortir_q'))}</p><div class="pg9-o"><button type="button" class="pg9-b" data-pg9-rester>${esc(T('pg9_rester'))}</button><button type="button" class="pg9-b" data-plein data-pg9-sortir-oui${enVol ? ' disabled' : ''}>${esc(T('pg9_sortir'))}</button></div></div>` : ''}</section>` : '';
    const m = mails, dernier = m && m.dernier && (typeof m.dernier === 'object' ? m.dernier.at || m.dernier.recuLe || m.dernier.quand : m.dernier), dD = dernier ? new Date(dernier) : null;
    const ext = `<section class="mc31-s"><h2 class="mc31-h">${esc(T('pg9_ext'))}</h2><ul class="mc31-c"><li data-pg9-r="version" class="mc31-r">${ic31('puce')}<span><b>${esc(T('pg9_version'))}</b></span><b>${esc(version || '—')}</b></li>${r31('a', 'href="https://vrm.center/?tab=emails" target="_blank" rel="noopener" data-pg9-r="emails" data-mails-app="compte"', 'mail', T('pg9_emails'), !m ? '—' : dD && Number.isFinite(dD.getTime()) ? T('pg9_mail_dernier', { d: dD.toLocaleDateString(loc(), { day: 'numeric', month: 'long' }) }) : 'dernier' in m ? T('pg9_mail_aucun') : m.adresse || '—')}</ul></section>`;
    const lien = (h, k) => `<a class="pg9-b" href="https://vrm.center/${h}" target="_blank" rel="noopener">${esc(T(k))}</a>`;
    return page('moncompte', tete + `<div class="mc31-g"><div>${cps}</div><div>${compte}${ext}</div></div><section class="mc31-s"><h2 class="mc31-h">${esc(T('pg9_infos'))}</h2><div class="pg9-o">${lien('legal/cgv.html', 'pg9_cgv')}${lien('legal/confidentialite.html', 'pg9_confid')}${lien('legal/mentions-legales.html', 'pg9_mentions')}</div></section>`);
  }
  // ABONNEMENT : l'offre LUE au serveur, ce qui reste, puis la gestion (échéance, résilier, factures, carte : le dessin de la feuille).
  function abonnement({ plan, prixDe, nom, prix, ia, comptes, gestion, passu, proprio }) {
    const jauge = (k, x, max) => `<li data-pg9-quota="${k}"><span><b>${esc(T(k))}</b>${x != null && max > 0 ? `<i class="pg9-j" aria-hidden="true"><i style="width:${Math.min(100, Math.round(x / max * 100))}%"></i></i>` : ''}</span><b>${x != null && max > 0 ? esc(T('pg9_n_sur', { n: nb(x), m: nb(max) })) : '—'}</b></li>`;
    // (28 déc., finitions) L'IA dite comme sur la page « L'IA » : CE QUI RESTE, « 22 sur 25 restantes », réponses ET annonces (même lecture,
    //    `IC.reste`) ; pas lu ⇒ « — » ; sans compteur (illimitée) ⇒ rien. Les comptes : les places RESTANTES, comme « Mon compte ».
    const resteIa = (x) => `<li data-pg9-quota="ia-${esc(x.quoi)}" data-pg9-reste="${x.reste}" data-pg9-total="${x.t}"><span><b>${esc(T('iac_v_q_' + x.quoi))}</b><i class="pg9-j" aria-hidden="true"><i style="width:${Math.min(100, Math.round(x.reste / x.t * 100))}%"></i></i></span><b>${esc(T(x.reste <= 1 ? 'iac_v_q_resteSur1' : 'iac_v_q_resteSur', { n: nb(x.reste), t: nb(x.t) }))}</b></li>`;
    const lignesIa = ia === null ? '' : Array.isArray(ia) ? ia.map(resteIa).join('') : ['reponses', 'annonces'].map((k) => `<li data-pg9-quota="ia-${k}"><span><b>${esc(T('iac_v_q_' + k))}</b></span><b>—</b></li>`).join('');
    const q = [lignesIa, comptes ? jauge('pg9_places', Number.isInteger(comptes.utilises) && Number.isInteger(comptes.plafond) ? Math.max(0, comptes.plafond - comptes.utilises) : null, comptes.plafond) : ''].filter(Boolean).join('');
    // 31 déc. (refonte « carré ») : l'offre et SON prix en en-tête d'état (le prix LU au serveur, jamais écrit ici) ; « Changer d'offre » à droite ;
    //    les trois offres en carrés (le prix lu, sinon « — » ; la sienne dit « Ton offre », son prix n'est pas redit) ; dessous, ce qui reste et SON abonnement.
    const sien = (id) => plan === id || (id === 'pro' && plan === 'solo');
    const tuile = (id) => `<button type="button" class="ab31-o" data-offres-ouvrir="${id}"${sien(id) ? ' data-ab31-sienne' : ''}><b>${esc(T('of_' + id))}</b><span>${sien(id) ? `<em>${esc(T('of8_ton_offre'))}</em>` : esc(prixDe ? prixLangue(prixDe(id)) || '—' : '—')}</span><small>${esc(T('of8_pour_' + id))}</small></button>`;
    const sous = passu ? T('pg9_pas_lu') : proprio ? T('of8_proprio') : '';
    return page('abonnement', `<header class="ux-tete mc31-t" data-pg9-offre="${esc(nom || '')}"><div><strong>${esc([nom || '—', passu || proprio ? '' : prixLangue(prix)].filter(Boolean).join(' · '))}</strong>${sous ? `<span class="ux-s">${esc(sous)}</span>` : ''}</div><button type="button" class="pg9-b" data-offres-ouvrir="">${esc(T('pg9_changer_offre'))}</button></header>`
      + `<section class="mc31-s"><h2 class="mc31-h">${esc(T('ab31_offres'))}</h2><div class="ab31-g">${['extension', 'pro', 'illimite'].map(tuile).join('')}</div></section>`
      + `<div class="mc31-g">${q ? `<section class="mc31-s"><h2 class="mc31-h">${esc(T('pg9_utilise'))}</h2><div class="mc31-c ab31-c"><ul class="pg9-l">${q}</ul></div></section>` : ''}${gestion && gestion.abo ? `<section class="mc31-s"><h2 class="mc31-h">${esc(T('ab8_titre'))}</h2><div class="mc31-c ab31-c">${gestion.abo}</div></section>` : ''}</div>${(gestion && gestion.suite) || ''}`);
  }

  // 31 déc. (refonte « carré », maquette approuvée) : le dessin des écrans refaits — ici, dans un fichier du panneau, pas dans
  //    chaque page Vinted (scripts/audit-panneau-demande.cjs A4). vrm-badge.js le pose une fois dans l'ombre du panneau.
  const css31 = `
  /* 31 déc. (audit #6) À 390, UNE ligne de tête : titre · compte · [la place d'UNE pastille compacte (l'activité en direct, autre chantier :
     elle se pose entre le compte et la croix)] · croix poussée à droite. La pastille du jour et « Relier » passent sur la ligne « Mis à jour »
     (après .esp6, qui casse la ligne), devant « ? » et la loupe ; « Mis à jour… » se coupe en points de suspension. Cibles de 44 px gardées. Hors de @layer (le reste de css31 y est) : ces règles doivent l'emporter sur la tête du panneau. */
  @media (max-width: 760px) {
    .carte[data-grand] .vx6 .tete6.tete6 > :is(.vj6-t, .rl31-e) { order: 6; margin: 0; }
    .carte[data-grand] .vx6 .tete6.tete6 > :is(.pg12, .ch12-m) { order: 7; }
    .carte[data-grand] .vx6 .tete6.tete6 > .maj6 { flex: 1 1 0; min-width: 0; justify-content: flex-start; }
    .carte[data-grand] .vx6 .tete6.tete6 > .maj6 > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    /* (1er janv. 2027) à côté de « Relier », « Mis à jou… » ne disait rien : l'âge seul, en entier (« il y a 20 min » ; le lecteur d'écran garde la phrase). */
    .carte[data-grand] .vx6 .tete6.tete6 > .maj6 { padding: 0 2px 0 10px; } .carte[data-grand] .vx6 .tete6.tete6 > .maj6 > svg { flex: none; }
    .carte[data-grand] .vx6 .tete6.tete6 > .rl31-e { padding: 0 11px; }
    .carte[data-grand] .vx6 .tete6.tete6:has(> .rl31-e) > .maj6[data-court] > span { position: absolute; width: 1px; height: 1px; clip-path: inset(50%); }
    .carte[data-grand] .vx6 .tete6.tete6:has(> .rl31-e) > .maj6[data-court]::after { content: attr(data-court) / ""; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .carte[data-grand] .vx6 .tete6.tete6 > .maj6:not([data-court]) > span { white-space: normal; line-height: 15px; text-align: left; }
    /* (v25) « Nicht / gelesen » (360 px) : le second mot se coupait de 3 px ; l'icône se rapproche, rien d'autre ne bouge. */
    .carte[data-grand] .vx6 .tete6.tete6 > .maj6:not([data-court]) { padding: 0 0 0 6px; gap: 4px; }
    .carte[data-grand] .vx6 .tete6.tete6 .pl-b { padding: 0 6px; gap: 6px; } .carte[data-grand] .vx6 .tete6.tete6:has(> .pl) > h1 { max-width: calc(100% - 206px) !important; }
    .carte[data-grand] .vx6 .tete6.tete6 > .fermer { margin-left: auto; }
    /* La pastille d'activité (vrm-pilule.js) reste sur la ligne du titre, ramenée à son anneau et sa photo (le texte : son aria-label et sa
       fenêtre) ; le titre se coupe en « … » plutôt que de pousser la croix sur une autre ligne. */
    .carte[data-grand] .vx6 .tete6.tete6 > h1 { flex: 0 1 auto; min-width: 0; max-width: calc(100% - 184px) !important; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .carte[data-grand] .vx6 .tete6.tete6 > .pl { flex: none; } .carte[data-grand] .vx6 .tete6.tete6 > .pl :is(.pl-t, .pl-eta-c) { display: none; }
  }
  /* (1er janv. 2027) ENTRE 761 ET 1359 px, la tête ne se recouvre plus : la pastille d'activité sans sa durée, « il y a 20 min » au lieu de
     « Mis à jour il y a 20 min » (la phrase entière reste lue à voix haute) ; sous 1181 px, « Relier » et la relecture passent dessous, comme au
     téléphone. La fenêtre de la pastille s'aligne sur la droite de la tête : elle tient toujours dans le panneau. */
  @media (min-width: 761px) and (max-width: 1359px) {
    .carte[data-grand] .vx6 .tete6.tete6 > .pl { position: static; flex: none; } .carte[data-grand] .vx6 .tete6.tete6 .pl-eta-c { display: none; }
    .carte[data-grand] .vx6 .tete6.tete6 .pl-pop { left: auto; right: 12px; top: 60px; max-width: calc(100% - 24px); }
    .carte[data-grand] .vx6 .tete6.tete6 > :is(.rond6, .rl31-e, .maj6) { flex: none; } .carte[data-grand] .vx6 .tete6.tete6 > .maj6 > span { min-width: 0; }
    .carte[data-grand] .vx6 .tete6.tete6 > .maj6[data-court] > span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    .carte[data-grand] .vx6 .tete6.tete6 > .maj6[data-court]::before { content: attr(data-court) / ""; white-space: nowrap; }
    .carte[data-grand] .vx6 .tete6.tete6 > .maj6:not([data-court]) > span { max-width: 150px; white-space: normal; line-height: 16px; text-align: right; }
  }
  @media (min-width: 761px) and (max-width: 1180px) {
    .carte[data-grand] .vx6 .tete6.tete6 { flex-wrap: wrap; height: auto; row-gap: 0; }
    .carte[data-grand] .vx6 .tete6.tete6 > h1 { flex: none; } .carte[data-grand] .vx6 .tete6.tete6 > .pc9 { flex: 0 1 auto; min-width: 0; margin-right: 0; }
    .carte[data-grand] .vx6 .tete6.tete6 > .fermer { margin-left: auto; } .carte[data-grand] .vx6 .tete6.tete6 > .esp6 { order: 5; flex: 1 1 100%; height: 0; }
    .carte[data-grand] .vx6 .tete6.tete6 > :is(.vj6-t, .rl31-e, .maj6) { order: 6; } .carte[data-grand] .vx6 .tete6.tete6 > .maj6 { margin-left: auto; }
  }
  @media (min-width: 761px) and (max-width: 860px) { .carte[data-grand] .vx6 .tete6.tete6 > .pc9 > b { display: none; } }
  @media (min-width: 761px) and (max-width: 940px) { .carte[data-grand] .vx6 .tete6.tete6 > .pl .pl-t { display: none; } }
  @media (max-width: 400px) { .carte[data-grand] .vx6 .tete6.tete6:has(> .pl) { & > h1 { font-size: 16px !important; max-width: calc(100% - 184px) !important; } & > .pc9 > svg { display: none; } } .vx6[data-page="automatisations"] .tete6.tete6.tete6.tete6:has(> .pl) > h1 { font-size: 15px !important; letter-spacing: -.02em; } }
  /* 31 déc. (audit #6) la carte de l'Accueil ne sort plus du cadre : son texte se coupe (« Bonjour, elle est toujours dispo… »). */
  .mz-fc { min-width: 0; } .mz-fc > span > small { display: block; overflow: hidden; text-overflow: ellipsis; }
  /* 31 déc. (audit #5) la dernière action d'une carte (journal) et la suite qui attend ; (audit #1) le vendu du jour pas su tient en UNE ligne. */
  .ux-der b { font-size: 17px; letter-spacing: -.01em; } .ux-suite[data-tu17-attend] .tu17-o { animation: none; opacity: .5; }
  .vh9[data-vh9-ps] p { flex-wrap: wrap; gap: 0 12px; } .vh9[data-vh9-ps] b { font-size: 22px; line-height: 44px; } .vh9[data-vh9-ps] .vu-lien { padding: 0; }
  /* ACHATS ET VENTES (rangées ra12, cartes cc11 / rt11) : déplacé de vrm-badge.js le 31 déc. — ces écrans n'existent que panneau ouvert. */
  .ca11 { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 400px), 1fr)); gap: 14px; margin-top: 4px; }
  /* (30 déc., Julien : « un design pour tout ») LA rangée d'un achat, la même que l'app (src/natif/ecrans/RangeeAchat.jsx) : photo 48 en pleine couleur, titre · taille, logo + point + N°, état + date. */
  .ra12-l { display: flex; flex-direction: column; margin-top: 4px; border-radius: 12px; overflow: hidden; background: color-mix(in srgb, var(--n-encre) 4%, transparent); }
  .ra12 { position: relative; display: flex; align-items: center; gap: 12px; min-height: 68px; padding: 10px 12px; color: var(--n-encre); text-decoration: none; }
  .ra12 + .ra12::before { content: ''; position: absolute; top: 0; left: 72px; right: 0; height: 1px; background: color-mix(in srgb, var(--n-encre) 10%, transparent); }
  a.ra12:hover { background: color-mix(in srgb, var(--n-encre) 5%, transparent); }
  .ra12-ph { flex: none; width: 48px; height: 48px; border-radius: 8px; overflow: hidden; } .ra12-ph .vig, .ra12-ph img { width: 48px !important; height: 48px !important; border-radius: 8px !important; object-fit: cover; filter: none !important; opacity: 1 !important; }
  .ra12-c { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .ra12-1 { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .ra12-1 b { font: 600 15px/20px var(--n-police, system-ui); } .ra12-1 span { font-size: 14px; color: var(--n-gris, #8E8E95); }
  .ra12-2 { display: flex; align-items: center; gap: 5px; min-width: 0; font-size: 12.5px; line-height: 16px; color: var(--n-gris, #8E8E95); white-space: nowrap; } .ra12-2 > span:not(.ra12-lg) { min-width: 0; overflow: hidden; text-overflow: ellipsis; } .ra12-lg { flex: none; display: inline-flex; }
  .ra12-d { flex: none; display: flex; flex-direction: column; align-items: flex-end; gap: 5px; max-width: 46%; }
  .ra12-e { padding: 2px 8px; border-radius: 6px; font: 600 12px/16px var(--n-police, system-ui); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; background: color-mix(in srgb, var(--n-encre) 8%, transparent); color: var(--n-encre); }
  .ra12-e[data-ton="teal"] { background: rgb(45 190 190 / .16); color: #0D6A6B; } .ra12-e[data-ton="vert"] { background: rgb(63 212 154 / .18); color: #17744A; } .ra12-e[data-ton="geste"] { font-weight: 700; }
  :host([data-theme="sombre"]) .ra12-e[data-ton="teal"] { color: #6ED6D6; } :host([data-theme="sombre"]) .ra12-e[data-ton="vert"] { color: #7BE8BE; }
  @media (prefers-color-scheme: dark) { :host([data-theme="auto"]) .ra12-e[data-ton="teal"] { color: #6ED6D6; } :host([data-theme="auto"]) .ra12-e[data-ton="vert"] { color: #7BE8BE; } }
  .ra12-dt { font-size: 12.5px; line-height: 16px; color: var(--n-gris, #8E8E95); white-space: nowrap; } .ra12-g { flex: none; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; } .ra12-g .vu-btn { min-height: 44px; }
  .cc11 { display: grid; grid-template-rows: auto auto 1fr auto; border: 1px solid color-mix(in srgb, var(--vrm-vif, #5EC8CF) 30%, transparent); border-radius: 14px; overflow: hidden; background: color-mix(in srgb, var(--n-encre) 3%, transparent); }
  .cc11 > header { display: flex; align-items: center; gap: 12px; padding: 12px 14px; min-height: 62px; box-sizing: border-box; } .cc11 > header > .vu-transp { border-radius: 8px; overflow: hidden; flex: none; } .cc11 > header > span:not(.vu-transp) { min-width: 0; display: grid; flex: 1; } .cc11 > header b { font: 600 14.5px/19px var(--n-police, system-ui); color: var(--n-encre); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .cc11 > header small { font: 400 12.5px/17px var(--n-police, system-ui); color: var(--n-encre-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .rt11 { grid-template-rows: auto 1fr auto; } .rt11 > header > span.rt11-ph:not(.vu-transp) { flex: none; width: 64px; box-sizing: border-box; height: 64px; border-radius: 8px; overflow: hidden; display: grid; place-items: center; background: color-mix(in srgb, var(--n-encre) 6%, transparent); } .rt11-ph > img, .rt11-ph > .vig { width: 64px !important; height: 64px !important; border-radius: 0 !important; object-fit: cover; } .rt11 > header b { white-space: normal !important; display: -webkit-box !important; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
  .rt11-c { display: grid; grid-template-columns: 1fr auto; gap: 10px 16px; padding: 12px 14px; border-block: 1px solid color-mix(in srgb, var(--n-encre) 9%, transparent); align-content: start; } .rt11-c > span { display: grid; gap: 1px; min-width: 0; } .rt11-c > .rt11-s { grid-column: 1 / -1; } .rt11-c small, .rt11-l { font: 400 12.5px/17px var(--n-police, system-ui); color: var(--n-encre-2); } .rt11-c b { font: 600 14px/20px var(--n-police, system-ui); color: var(--n-encre); display: flex; align-items: center; gap: 8px; font-variant-numeric: tabular-nums; }
  .rt11 > footer > .vu-btn:first-child { margin-left: 0; } .rt11-c { grid-template-columns: minmax(0, 1fr) auto; } .rt11-c > span { align-content: start; }
  .rc11-m { margin: 10px 0 -2px; font: 600 14px/20px var(--n-police, system-ui); color: var(--n-encre); } .rc11-m b { margin-left: 4px; font-weight: 500; color: var(--n-encre-2); }  .rt11-c b > .vu-transp { border-radius: 6px; overflow: hidden; flex: none; } .rt11-c b > span:not(.vu-transp) { min-width: 0; overflow-wrap: anywhere; } .rt11 > header .plaque { vertical-align: 1px; }
  .ca11-v { margin: 14px 16px 16px; } .ven6-sous { display: flex; gap: 8px; margin: 0 16px 12px; } .puce11 { min-height: 44px; padding: 0 14px; border: 1px solid color-mix(in srgb, var(--n-encre) 14%, transparent); border-radius: 8px; background: transparent; color: var(--n-encre-2); font: 500 13px/18px var(--n-police, system-ui); cursor: pointer; } .puce11 b { margin-left: 4px; font-weight: 600; } .puce11[aria-pressed="true"] { border-color: var(--vrm-vif, #5EC8CF); color: var(--vrm-vif, #5EC8CF); }
  .cc11-pin { flex: none; display: grid; place-items: center; width: 36px; height: 36px; border-radius: 8px; color: var(--n-encre-2); background: color-mix(in srgb, var(--n-encre) 6%, transparent); }
  .cc11-n { flex: none; font: 600 12px/22px var(--n-police, system-ui); font-style: normal; padding: 0 8px; border-radius: 6px; color: var(--vrm-vif, #5EC8CF); background: color-mix(in srgb, var(--vrm-vif, #5EC8CF) 14%, transparent); }
  .cc11-m { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; padding: 2px 16px 0; } .cc11-ph { flex: none; width: 44px; height: 44px; border-radius: 10px; display: grid; place-items: center; overflow: hidden; background: color-mix(in srgb, var(--n-encre) 6%, transparent); } .cc11-ph > img, .cc11-ph > .vig { width: 44px !important; height: 44px !important; border-radius: 0 !important; object-fit: cover; } .cc11-ph > .vu-transp { border-radius: 10px; overflow: hidden; } .cc11-m .an11 svg { display: none; } .cc11-m .an11 > span { justify-items: end; }
  .cc11-c { display: grid; justify-items: start; gap: 2px; min-width: 0; } .cc11-c > small { font: 400 12.5px/17px var(--n-police, system-ui); color: var(--n-encre-2); } .cc11-c .ac9-code { font: 700 30px/36px var(--n-police, system-ui) !important; letter-spacing: .06em; color: var(--n-encre); font-variant-numeric: tabular-nums; user-select: all; overflow-wrap: anywhere; } .cc11-c > i { font: 500 13px/18px var(--n-police, system-ui); font-style: normal; color: var(--n-encre-2); }
  .cc11-qr { display: inline-flex; align-items: center; gap: 8px; margin-top: 4px; text-decoration: none; } .cc11-qr img { width: 56px; height: 56px; box-sizing: border-box; padding: 6px; border-radius: 8px; background: #fff; object-fit: contain; image-rendering: pixelated; } .cc11-qr span { font: 600 13px/40px var(--n-police, system-ui); color: var(--vrm-vif, #5EC8CF); } .cc11-qr[data-ko] img { display: none; }
  @media (max-width: 560px) { .ra12[data-ra12-mode="confirmer"] { flex-wrap: wrap; } .ra12[data-ra12-mode="confirmer"] .ra12-g { flex: 1 1 100%; } .ra12[data-ra12-mode="confirmer"] .ra12-g:empty { display: none; } .ra12[data-ra12-mode="confirmer"] .ra12-g .vu-btn { width: 100%; } }
  .cf11 { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 16px; margin: 0 12px 12px; padding: 12px 0 0; border-top: 1px solid var(--n-filet, var(--n-bord, rgba(128,128,128,.25))); } .cf11 p { margin: 0; flex: 1 1 220px; min-width: 0; font: 400 14px/20px var(--n-police, system-ui); color: var(--n-encre); overflow-wrap: anywhere; } .cf11-b { display: flex; flex-wrap: wrap; flex-direction: row-reverse; gap: 8px; } .cf11-b .vu-btn { min-height: 44px; width: auto; flex: 0 0 auto; }
  .cc11-autre { margin-left: auto; font: 500 13px/18px var(--n-police, system-ui); color: var(--n-encre); overflow-wrap: anywhere; text-align: right; }
  .cc11-l { display: grid; grid-template-columns: minmax(0, 1fr); flex: 1; } .cc11-u { display: flex; flex-direction: column; min-width: 0; } .cc11-u > .cc11-t { flex: 1; } .cc11-u + .cc11-u { border-top: 1px solid color-mix(in srgb, var(--n-encre) 9%, transparent); }
  .cc11-a { display: grid; gap: 4px; margin: 0 14px; padding: 10px 0 6px; border-top: 1px solid color-mix(in srgb, var(--n-encre) 9%, transparent); } .cc11-a > small { font: 400 12.5px/17px var(--n-police, system-ui); color: var(--n-encre-2); } .cc11-a > a { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 10px; align-items: center; min-height: 48px; color: var(--n-encre); text-decoration: none; }
  .cc11-a img, .cc11-a .vig { width: 44px !important; height: 44px !important; border-radius: 6px !important; object-fit: cover; } .cc11-a span:last-child { display: grid; min-width: 0; } .cc11-a b { font: 600 13.5px/18px var(--n-police, system-ui); overflow-wrap: anywhere; } .cc11-a i { font: 400 12.5px/17px var(--n-police, system-ui); font-style: normal; color: var(--n-encre-2); }
  .cc11-t { display: flex; align-items: center; gap: 12px; padding: 12px 16px; min-width: 0; } .cc11-t > span:last-child { display: grid; gap: 1px; min-width: 0; } .cc11-t b { font: 600 14px/19px var(--n-police, system-ui); color: var(--n-encre); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .cc11-t small, .cc11-s { font: 400 12.5px/17px var(--n-police, system-ui); color: var(--n-encre-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .cc11-s { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .cc11 > footer, .cc11-u > footer { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 62px; padding: 6px 14px 12px; box-sizing: border-box; } .cc11 > footer .vu-btn, .cc11-u > footer .vu-btn { width: auto !important; margin-left: auto; } .cc11-u > footer { min-height: 0; padding: 0 16px 14px; } .cc11-u > .cc11-t { flex: 0; }
  .an11 { display: inline-flex; align-items: center; gap: 10px; color: var(--vrm-vif, #5EC8CF); } .an11 text { font: 700 13px var(--n-police, system-ui); fill: var(--n-encre); } .an11 > span { display: grid; } .an11 small { font: 400 12px/15px var(--n-police, system-ui); color: var(--n-encre-2); } .an11 b { font: 600 13px/18px var(--n-police, system-ui); color: var(--n-encre); } .an11[data-presse] { color: var(--n-encre); }
  /* 31 déc. ANNONCES (maquette « carré ») : en-tête d'état, « À regarder » en cartes, rangées serrées (le tableau revient avec SES colonnes). :is(#z9, …) : le poids d'un id, sans id. */
  /* L'IA — « Ce que l'IA a fait » (.ij) : déplacé de vrm-badge.js le 31 déc. (panneau seulement). */
  /* 5.808 (iajournal) « Ce que l'IA a fait » — les mêmes cadres que l'app (src/ia/journalIa.css) */
  .ij { --ij-f: color-mix(in srgb, var(--n-encre) 14%, transparent); --ij-t: #5BC6CC; display: grid; gap: 12px; margin: 14px 16px 18px; font-family: var(--n-police, system-ui); color: var(--n-encre); }
  .ij-n { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; } .ij-n > div { display: grid; gap: 2px; padding: 12px 14px; border: 1px solid var(--ij-f); border-radius: 10px; } .ij-n small { font-size: 13px; line-height: 18px; color: var(--n-encre-2); } .ij-n b { font-size: 24px; line-height: 30px; font-weight: 700; font-variant-numeric: tabular-nums; }
  .ij-f { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; } .ij-f button { flex: none; display: inline-flex; align-items: center; gap: 6px; height: 44px; padding: 0 12px; border: 1px solid var(--ij-f); border-radius: 10px; background: transparent; color: var(--n-encre-2); font: 500 14px/20px var(--n-police, system-ui); cursor: pointer; } .ij-f i { font-style: normal; color: var(--ij-t); font-variant-numeric: tabular-nums; } .ij-f button[aria-pressed="true"] { border-color: var(--ij-t); color: var(--n-encre); background: color-mix(in srgb, var(--ij-t) 14%, transparent); }
  .ij-l { list-style: none; margin: 0; padding: 0; border: 1px solid var(--ij-f); border-radius: 10px; overflow: hidden; } .ij-a + .ij-a { border-top: 1px solid var(--ij-f); }
  .ij-t { display: grid; grid-template-columns: 58px minmax(0, 1fr) auto; gap: 0 12px; align-items: start; width: 100%; min-height: 56px; padding: 11px 14px; border: 0; background: transparent; color: inherit; text-align: left; font: 400 14px/20px var(--n-police, system-ui); cursor: pointer; } .ij-t > time { font-size: 13px; line-height: 21px; color: var(--n-encre-2); font-variant-numeric: tabular-nums; }
  .ij-h { display: grid; min-width: 0; } .ij-h b { font-weight: 600; font-size: 14.5px; line-height: 21px; overflow-wrap: anywhere; }
  .ij-q { font-size: 13px; line-height: 18px; color: var(--n-encre-2); overflow-wrap: anywhere; }
  .ij-m { margin-top: 4px; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
  .ij-e { padding: 2px 8px; border: 1px solid var(--ij-f); border-radius: 6px; font-size: 12.5px; line-height: 18px; color: var(--n-encre-2); white-space: nowrap; } .ij-e[data-e="envoye"], .ij-e[data-e="fiche"] { border-color: color-mix(in srgb, var(--ij-t) 50%, transparent); color: var(--ij-t); font-weight: 600; } .ij-e[data-e="envoye"]::before { content: '✓ '; } .ij-j { display: grid; gap: 8px; } .ij-j > h4 { margin: 8px 0 0; font: 600 14px/20px var(--n-police, system-ui); color: var(--n-encre); } .ij-j > h4::first-letter { text-transform: uppercase; }
  .ij-d { display: grid; gap: 12px; padding: 0 14px 14px; } .ij-d section { padding: 10px 12px; border: 1px solid var(--ij-f); border-radius: 8px; } .ij-d h4 { margin: 0 0 4px; font: 600 13px/18px var(--n-police, system-ui); color: var(--ij-t); } .ij-d p { margin: 0; font-size: 14px; line-height: 20px; white-space: pre-line; overflow-wrap: anywhere; } .ij-d dl { margin: 0; display: grid; gap: 6px; } .ij-d dl > div { display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: 10px; } .ij-d dt { font-size: 13px; line-height: 20px; color: var(--n-encre-2); } .ij-d dd { margin: 0; font-size: 14px; line-height: 20px; white-space: pre-line; overflow-wrap: anywhere; } .ij-d > small { font-size: 12px; color: var(--n-encre-2); }
  .ij-v { margin: 0; padding: 24px 14px; border: 1px solid var(--ij-f); border-radius: 10px; text-align: center; font-size: 14px; color: var(--n-encre-2); } .ij-p { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 13px; line-height: 18px; color: var(--n-encre-2); }
  .ij-b { flex: none; height: 44px; padding: 0 14px; border: 1px solid var(--ij-f); border-radius: 8px; background: transparent; color: var(--n-encre); font: 600 14px/20px var(--n-police, system-ui); cursor: pointer; } .ij button:focus-visible { outline: 2px solid var(--ij-t); outline-offset: -2px; }
  :host([data-theme="clair"]) .ij { --ij-t: #0B7A80; } @media (prefers-color-scheme: light) { :host([data-theme="auto"]) .ij { --ij-t: #0B7A80; } }
  .ij > h3 { margin: 0 !important; font: 600 15px/22px var(--n-police, system-ui) !important; color: var(--n-encre) !important; }
  .ij-t > .ij-o { grid-column: 2 / -1; margin-top: 4px; font-size: 12.5px; line-height: 17px; color: var(--n-encre-2); } .ij-o[data-ij-destin="favoris"] { color: var(--ij-t, #5BC6CC); }
  .ij-vs { display: grid; gap: 4px; margin-top: 4px; } .ij-vs > .ij-m { margin-top: 0; padding-left: 10px; border-left: 2px solid var(--ij-f); -webkit-line-clamp: 2; }
  .ij-l > .ij-a { position: relative; animation: msg8-entre 220ms cubic-bezier(.23, 1, .32, 1) both; } .ij-j > h4 { margin: 4px 0 6px; font: 600 12.5px/18px var(--n-police, system-ui); letter-spacing: .02em; color: var(--n-encre-2); text-transform: capitalize; }
  .ij-a[data-ij-etat="envoye"] .ij-t > time { color: var(--ij-t, #5BC6CC); }
  /* L'IA (31 déc., refonte « carré ») : l'en-tête d'état, les trois lignes en carte (icône, « Régler › », interrupteur), titres hors des cartes. */
  .ir9.ir9-3 { margin: 26px 16px 8px; border: 0; border-radius: 0; }
  .ir9-3 > h3, .ij > h3 { margin: 0 2px 10px !important; padding: 0 !important; font: 650 13px/18px var(--n-police, system-ui) !important; color: var(--n-encre-2) !important; }
  .ij > h3 > span { margin-left: 6px; font-weight: 400; color: var(--n-encre-3, var(--n-encre-2)); }
  .ir9-3 > .ir9-h { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0 2px 10px; } .ir9-h > h3 { flex: 1; min-width: 0; margin: 0 !important; padding: 0 !important; font: 650 13px/18px var(--n-police, system-ui) !important; color: var(--n-encre-2) !important; } .ir9.ir9-3 .ir9-h.ir9-h > .vu-btn:is(#z9, *) { flex: none !important; width: auto !important; min-height: 44px; margin: 0; } .ir9.ir9-3 .ir9-pro { flex: none; width: auto; }
  .ir9-3 > ul { border: 1px solid var(--ir-f); border-radius: 14px; background: var(--n-carte); overflow: hidden; }
  .ir9-3 li:not(.ir9-lq) { gap: 14px; min-height: 64px; padding: 8px 16px; }
  .ir9-ic { flex: none; display: grid; place-items: center; width: 36px; height: 36px; border-radius: 10px; background: color-mix(in srgb, var(--n-encre) 6%, transparent); color: var(--n-encre-2); transition: background-color 200ms ease-out, color 200ms ease-out; }
  .ir9-3 li[data-on="true"] .ir9-ic { background: color-mix(in srgb, var(--ir-t) 16%, transparent); color: var(--ir-t); }
  .ir9-3 [data-ir9-page].vu-btn { min-height: 44px; padding: 0 6px 0 12px !important; border: 0 !important; background: none !important; box-shadow: none !important; color: var(--n-encre) !important; font-weight: 600; }
  .ir9-3 [data-ir9-page].vu-btn::after { content: "›"; margin-left: 6px; font-size: 18px; color: var(--n-encre-2); }
  .ia29h { margin: 4px 0 10px !important; } .ia29h strong { font-size: 24px !important; line-height: 30px !important; }
  .iav-n { border-radius: 14px !important; background: var(--n-carte); } .iav-n b { font-size: 26px; line-height: 32px; letter-spacing: -.02em; }
  .ij { margin-top: 26px !important; } .ij-f[hidden] { display: none; }
  .ij-v[data-ij-vide] { display: grid; justify-items: center; gap: 8px; padding: 32px 16px; border-radius: 14px; background: var(--n-carte); } .ij-v[data-ij-vide] svg { width: 22px; height: 22px; color: var(--n-encre-2); } .ij-v b { font-weight: 600; color: var(--n-encre); }
  @media (max-width: 760px) { .ir9-3 li:not(.ir9-lq) { flex-wrap: wrap; row-gap: 0; padding: 12px 16px 4px; } .ir9-3 li:not(.ir9-lq) > span { flex: 1 1 0 !important; } .ir9-ic { display: none !important; } .ir9-3 .ir9-et { display: table; margin: 4px 0 2px; } .ir9-3 [data-ir9-page].vu-btn { order: 5; flex: 1 1 100% !important; justify-content: flex-start; padding-left: 0 !important; } .ia29h strong { font-size: 21px !important; } }
  /* MON COMPTE (31 déc.) : l'adresse en en-tête ; deux colonnes de rangées entières (icône, mot, ›) ; titres hors des cartes. */
  .pg9[data-pg9="moncompte"] { gap: 0; padding-top: 18px; } .mc31-t { margin: 4px 0 24px !important; } .mc31-t strong { overflow-wrap: anywhere; }
  .mc31-g { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 24px; align-items: start; } .mc31-s { margin: 0 0 26px; min-width: 0; }
  .pg9 .mc31-h { display: flex; align-items: baseline; gap: 6px; margin: 0 2px 10px; font: 650 13px/18px var(--n-police, system-ui); color: var(--n-encre-2); } .mc31-h > span { font-weight: 400; font-variant-numeric: tabular-nums; }
  .mc31-c { list-style: none; margin: 0; padding: 0; border: 1px solid var(--f); border-radius: 14px; background: var(--n-carte); overflow: hidden; }
  .mc31-c > .pg9-l li { min-height: 60px; padding: 8px 16px; } .mc31-c > .pg9-l li:has(> .mc31-cp) { padding: 0; } .mc31-cp { flex: 1; display: flex; align-items: center; gap: 12px; min-height: 60px; padding: 8px 16px; border: 0; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; } .mc31-cp:hover { background: color-mix(in srgb, var(--n-encre) 5%, transparent); } .mc31-cp > span:not([aria-hidden]) { flex: 1; min-width: 0; } .mc31-cp > em { font-style: normal; color: var(--n-encre-2); } .mc31-c > p { padding: 16px; }
  .mc31-c > li + li, .mc31-plus { border-top: 1px solid var(--f); }
  .mc31-r { appearance: none; display: flex; align-items: center; gap: 14px; width: 100%; min-height: 56px; margin: 0; padding: 8px 16px; border: 0; background: transparent; color: var(--n-encre); font: inherit; text-align: left; text-decoration: none; cursor: pointer; transition: background-color 150ms ease-out; }
  :is(a, button).mc31-r:hover, .mc31-plus:hover { background: color-mix(in srgb, var(--n-encre) 4%, transparent); } :is(a, button).mc31-r:active { background: color-mix(in srgb, var(--n-encre) 7%, transparent); }
  li.mc31-r { cursor: default; } .mc31-r > span { flex: 1; min-width: 0; display: flex; flex-direction: column; } .mc31-r b { font-weight: 600; } .mc31-r small { font: 400 12.5px/17px var(--n-police, system-ui); color: var(--n-encre-2); }
  .mc31-r > b { font-variant-numeric: tabular-nums; white-space: nowrap; } .mc31-r > em { font: 400 20px/1 var(--n-police, system-ui); font-style: normal; color: var(--n-encre-2); }
  .mc31-i { flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 9px; background: color-mix(in srgb, var(--n-encre) 6%, transparent); color: var(--n-encre-2); }
  .mc31-plus { display: flex; align-items: center; justify-content: center; min-height: 48px; color: var(--n-encre); font: 600 13.5px/20px var(--n-police, system-ui); text-decoration: none; }
  .mc31-q { margin-top: 10px; padding: 14px 16px; border: 1px solid var(--f2); border-radius: 14px; } .mc31-q .pg9-o { margin-top: 10px; }
  @media (max-width: 900px) { .mc31-g { grid-template-columns: minmax(0, 1fr); } }
  /* ABONNEMENT (31 déc.) : l'offre en en-tête, les trois offres en carrés touchables (la sienne au contour teal), ce qui reste et SON abonnement en cartes. */
  .pg9[data-pg9="abonnement"] { gap: 0; padding-top: 18px; }
  .ab31-g { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  .ab31-o { appearance: none; display: flex; flex-direction: column; align-items: flex-start; gap: 4px; min-height: 112px; margin: 0; padding: 16px 18px; border: 1px solid var(--f); border-radius: 14px; background: var(--n-carte); color: var(--n-encre); font: inherit; text-align: left; cursor: pointer; transition: transform 120ms ease-out, border-color 160ms ease-out; }
  .ab31-o:hover { border-color: var(--f2); } .ab31-o:active { filter: brightness(.93); } .ab31-o:focus-visible { outline: 2px solid var(--vif, #5BC6CC); outline-offset: 2px; }
  .ab31-o > b { font: 700 17px/22px var(--n-police, system-ui); } .ab31-o > span { font: 600 14px/20px var(--n-police, system-ui); font-variant-numeric: tabular-nums; } .ab31-o > small { margin-top: auto; font: 400 12.5px/17px var(--n-police, system-ui); color: var(--n-encre-2); }
  .ab31-o[data-ab31-sienne] { border-color: color-mix(in srgb, var(--vif, #5BC6CC) 55%, transparent); background: color-mix(in srgb, var(--vif, #5BC6CC) 7%, var(--n-carte)); } .ab31-o em { font-style: normal; color: var(--vif, #5BC6CC); }
  .ab31-c { padding: 14px 16px; } .ab31-c > .pg9-l li { padding: 8px 0; } .ab31-c :is(.ab9, .of8-pl8) { box-shadow: none !important; border: 0 !important; padding: 0 !important; margin: 0 !important; background: none !important; } .ab31-c .ab9 { display: block; } .ab31-c .of8-pl8 { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; } .ab31-c .of8-pl8 > p { flex: 1 1 100%; margin: 0 0 4px; }
  .pg9[data-pg9="abonnement"] > .ab9 { margin-top: 0; }
  @media (max-width: 760px) { .ab31-g { grid-template-columns: minmax(0, 1fr); } .ab31-o { min-height: 0; } }
  /* PARAMÈTRES (31 déc.) : l'en-tête d'état au-dessus de la pause et des vacances. */
  .pm17 > .pm31-t { margin: 10px 0 22px !important; }
  /* AIDE (31 déc.) : en-tête d'état, recherche, trois sujets en carrés, les questions en carte, le support en rangée. */
  .aide6[data-aide6] { display: block; } .aide31-t { margin: 6px 0 20px !important; }
  .aide6 .aide6-ch { max-width: 640px; margin: 0 0 24px; } .aide6 .aide6-ch > span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .aide6 .aide6-ch input { min-height: 48px; padding: 0 16px; border-radius: 12px; }
  .aide31-g { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin: 0 0 26px; }
  .aide31-s { appearance: none; display: flex; align-items: center; gap: 12px; min-height: 64px; margin: 0; padding: 12px 16px; border: 1px solid var(--n-trait); border-radius: 14px; background: var(--n-carte); color: var(--n-encre); font: inherit; text-align: left; cursor: pointer; transition: transform 120ms ease-out, border-color 160ms ease-out; }
  .aide31-s:hover { border-color: color-mix(in srgb, var(--n-encre) 24%, transparent); } .aide31-s:active { filter: brightness(.93); } .aide31-s > b { flex: 1; font: 600 14.5px/20px var(--n-police, system-ui); } .aide31-s > em { font: 400 20px/1 var(--n-police, system-ui); font-style: normal; color: var(--n-encre-2); }
  .aide31-i { flex: none; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 10px; background: color-mix(in srgb, var(--n-encre) 6%, transparent); color: var(--n-encre-2); font-style: normal; }
  .aide6 > .aide31-h { margin: 0 2px 10px; font: 650 13px/18px var(--n-police, system-ui); color: var(--n-encre-2); }
  .aide6 .aide6-l { padding: 0 16px; border: 1px solid var(--n-trait); border-radius: 14px; background: var(--n-carte); }
  .aide6 .aide6-q summary { min-height: 54px; } .aide6 .aide6-q summary::after { content: "›"; margin-left: auto; padding-left: 12px; font-weight: 400; font-size: 18px; color: var(--n-encre-2); transition: transform 160ms ease-out; } .aide6 .aide6-q[open] summary::after { transform: rotate(90deg); }
  .aide6 > a.rg5 { display: flex; align-items: center; gap: 12px; min-height: 64px; margin-top: 24px; padding: 10px 16px; border: 1px solid color-mix(in srgb, var(--vif, #5BC6CC) 40%, transparent); border-radius: 14px; background: var(--n-carte); text-decoration: none; }
  .aide6 > a.rg5 > span { flex: 1; display: flex; flex-direction: column; font-weight: 600; color: var(--n-encre); } .aide6 > a.rg5 small { font: 400 12.5px/17px var(--n-police, system-ui); color: var(--n-encre-2); }
  @media (max-width: 760px) { .aide31-g { gap: 8px; } .aide31-s { flex-direction: column; justify-content: center; gap: 6px; min-height: 84px; padding: 10px 6px; text-align: center; } .aide31-s > b { flex: none; } .aide31-s > em { display: none; } }
  @layer vrm-ordi { :is(#z9, .vx6) .at9 { margin: 6px 0 18px !important; padding: 0 16px !important; & > .cre9 { width: auto !important; flex: none; } & .ux-s { display: none; } }
  :is(#z9, .vx6) .rg9 { margin: 18px 0 20px !important; padding: 0 16px !important; & > h4 { margin: 0 2px 10px; font: 600 13px/18px var(--n-police); color: var(--n-encre); } }
  .rg9-g { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 12px;
    & > :is(.rg9-c, .q6b):is(#z9, *) { display: flex !important; align-items: center; gap: 14px; min-height: 76px; margin: 0 !important; padding: 12px 14px !important; border: 1px solid color-mix(in srgb, var(--vrm-vif, #5EC8CF) 38%, var(--ro-f, transparent)) !important; border-radius: 14px !important; background: var(--n-carte) !important; box-shadow: none !important; box-sizing: border-box; }
    & > .q6b { flex-direction: column !important; align-items: stretch !important; justify-content: center; &[open] { grid-column: 1 / -1; } & > summary:is(#z9, *) { display: flex; align-items: center; gap: 10px; min-height: 48px; font: 600 14px/19px var(--n-police) !important; color: var(--n-encre); cursor: pointer; } & > summary > b { order: -1; color: var(--vrm-vif, #5EC8CF); font-weight: 700; } }
    & p { flex: 1; min-width: 0; margin: 0; font: 600 14px/19px var(--n-police); color: var(--n-encre); } p { flex: 1; min-width: 0; margin: 0; font: 600 14px/19px var(--n-police); color: var(--n-encre); } & em { font-style: normal; } & .vu-btn:is(#z9, *) { width: auto !important; flex: none; min-height: 44px; } }
  .rg9-p { flex: none; display: inline-flex; padding-left: 18px; & > .vig:is(#z9, *) { width: 44px !important; height: 44px !important; margin-left: -18px; border-radius: 10px !important; border: 2px solid var(--n-carte); box-sizing: content-box; background: var(--n-gris-fond, #2A2A2F); } }
  .ti9s { align-self: start; display: flex; align-items: center; gap: 8px; min-width: 0; min-height: 17px; padding-left: 64px; font: 400 12.5px/17px var(--n-police); color: var(--n-encre-2); white-space: nowrap; & > span { overflow: hidden; text-overflow: ellipsis; } }
  .table6:is(#z9, [data-compact9]) { position: relative; border-radius: 14px !important;
    & > .th6r { position: absolute !important; opacity: 0; pointer-events: none; }
    & .tr6 { display: grid !important; grid-template-columns: 32px minmax(0, 1fr) auto 40px !important; grid-template-rows: 1fr 1fr; column-gap: 14px !important; align-items: center; min-height: 72px !important; padding: 8px 12px 8px 14px !important; }
    & .tr6 > .case5 { grid-area: 1 / 1 / 3 / 2 !important; } & .tr6 > .art6 { grid-area: 1 / 2 / 3 / 3 !important; } & .tr6 > .cels6 { grid-area: 1 / 3 / 3 / 4 !important; display: flex !important; align-items: center; gap: 18px; margin: 0 !important; padding: 0 !important; border: 0 !important; } & .tr6 > .plus6 { grid-area: 1 / 4 / 3 / 5 !important; }
    & .tr6 > .case9 { grid-area: 2 / 2 / 3 / 3 !important; align-self: start !important; justify-self: start !important; display: flex !important; width: auto !important; min-width: 0 !important; margin: -5px 0 -6px 66px !important; padding: 0 !important; z-index: 2; }
    & .tr6 > .case9 > :is(.num5, .plaque) { position: relative; min-height: 0 !important; height: 34px !important; min-width: 56px !important; padding: 0 7px !important; font: 600 12px/20px var(--n-police) !important; border: 0 !important; background: none !important; box-shadow: none !important; box-sizing: border-box; display: inline-flex !important; align-items: center; justify-content: center; gap: 3px;
      &::before { content: ""; position: absolute; inset: 6px 0; border: 1px solid color-mix(in srgb, var(--n-encre) 22%, transparent); border-radius: 6px; pointer-events: none; } }
    & .cel6:not([data-col="prix"], [data-col="favoris"], [data-col="statut"]), & .cel6 .lc5 { display: none !important; }
    & .art6 { min-width: 0; min-height: 0 !important; display: grid !important; grid-template-columns: 52px minmax(0, 1fr); grid-template-rows: auto auto; column-gap: 14px !important; row-gap: 4px; align-items: center; align-content: center; padding: 0 !important; }
    & .art6 > .vig { grid-row: 1 / 3; width: 52px !important; height: 52px !important; border-radius: 10px !important; }
    & .art6 > .ti { align-self: end; display: block !important; -webkit-line-clamp: unset !important; overflow: hidden !important; text-overflow: ellipsis; white-space: nowrap !important; font: 600 14px/19px var(--n-police) !important; padding: 0 !important; }
    & .cel6 { width: auto !important; min-width: 0 !important; margin: 0 !important; padding: 0 !important; border: 0 !important; justify-content: flex-end !important; text-align: right; }
    & .cel6[data-col="favoris"] { width: 48px !important; color: var(--n-encre-2); } & .cel6[data-col="prix"] { width: 72px !important; & b { font: 700 14px/19px var(--n-police); } }
    & .cel6[data-col="statut"] { width: 124px !important; & .et6[data-statut="en_vente"] { visibility: hidden; } & .et6:not([data-statut="en_vente"]) { padding: 3px 10px; border-radius: 8px; background: color-mix(in srgb, var(--n-encre) 8%, transparent); font: 600 12px/16px var(--n-police); } } }
  :is(#z9, .vx6)[data-page="annonces"] .barre6 { & > .act9 { order: 9; } & > .n6-d { order: 8; margin-left: auto; display: inline-flex; align-items: center; gap: 8px; } }
  @media (max-width: 760px) {
    .table6:is(#z9, [data-compact9]) { border: 1px solid var(--ro-f, var(--n-trait)) !important; background: var(--n-carte) !important; overflow: hidden; padding: 0 !important;
      & > .th6r { display: none !important; } & .rangs > li { margin: 0 !important; border: 0 !important; border-bottom: 1px solid var(--ro-f, var(--n-trait)) !important; border-radius: 0 !important; background: transparent !important; box-shadow: none !important; padding: 0 !important; &:last-child { border-bottom: 0 !important; } }
      & .tr6 { grid-template-columns: 30px minmax(0, 1fr) auto !important; column-gap: 10px !important; padding: 8px 12px 8px 8px !important; } & .tr6 > .plus6, & .cel6[data-col="favoris"], & .cel6[data-col="statut"]:has(.et6[data-statut="en_vente"]) { display: none !important; }
      & .tr6 > .cels6 { flex-direction: column; align-items: flex-end; gap: 4px; width: max-content !important; } & .cel6 { display: block !important; width: auto !important; text-align: right; &::before { content: none !important; } } & .tr6 > .cels6 > .cel6[data-col="prix"] { width: auto !important; align-self: flex-end; text-align: right !important; } & .tr6 > .cels6 { justify-items: end; justify-self: end; } & .tr6 > .case9 { margin-left: 60px !important; }
      & .art6 { grid-template-columns: 48px minmax(0, 1fr); column-gap: 12px !important; } & .art6 > .vig { width: 48px !important; height: 48px !important; } & .cel6[data-col="statut"] .et6 { padding: 2px 8px 2px 16px; font-size: 12px; } & .ti9s { padding-left: 64px; } }
    :is(#z9, .vx6)[data-page="annonces"] .barre6 { display: flex !important; flex-wrap: wrap; gap: 8px !important; & > .cherche5 { flex: 1 1 100%; } & > :is(.act9, .statut6) { order: 2; flex: none !important; width: auto !important; } & > .n6-d { display: none !important; } & > .act9 > summary { width: auto !important; gap: 6px; } } }
  /* ACHATS : l'en-tête d'état au-dessus des onglets ; « À retirer » = UNE carte par point, le code en grand, la date limite à droite, chaque article dessous. */
  :is(#z9, .ac9-p) > .aa11-e { margin: 4px 0 16px !important; padding: 0 !important; & > p { margin: 2px 0 0 !important; } }
  /* MESSAGES : l'en-tête d'état ; l'IA en UNE rangée (son état, « Répondre aux messages », « Tout ce qu'elle fait », l'interrupteur), sa règle en une ligne dessous ;
     la recherche puis les filtres en pastilles ; la liste et la conversation en deux cartes. */
  :is(#z9, .vx6) .mt31 { margin: 12px 0 8px !important; padding: 0 16px !important; }
  :is(#z9, .vx6)[data-page="messages"] .ir9:not(:has(> .ia29)) { display: grid !important; grid-template-columns: minmax(0, 1fr) auto; align-items: center; margin: 8px 16px !important; border-radius: 14px !important;
    & > .ir9-l { grid-column: 1; min-height: 56px !important; }
    & > .sr18[data-sr18="pret"] { grid-column: 2; grid-row: 1; min-height: 0 !important; padding: 0 14px 0 0 !important; border: 0 !important; & > small { display: none; } }
    & > :not(.ir9-l, .sr18[data-sr18="pret"]) { grid-column: 1 / -1; } & .iac-m { display: none; } & > .iac { padding: 0 14px 10px 36px !important; border: 0 !important; min-height: 0 !important; } & > .ir9-l { min-height: 48px !important; } }
  /* 31 déc. : au téléphone, « Répondre aux messages » passe sous l'état de l'IA (la rangée ne se serre plus jusqu'à couper le titre). */
  @media (max-width: 760px) { :is(#z9, .vx6)[data-page="messages"] .ir9:not(:has(> .ia29)) { grid-template-columns: minmax(0, 1fr);
    & > .sr18[data-sr18="pret"] { grid-column: 1; grid-row: 2; padding: 0 14px 12px !important; & > button { width: 100%; } } & > .ir9-l > span:has(> small) { flex: 1 1 60% !important; } } }
  /* Un écran bas (le Mac 1512 × 900 de Julien) : l'en-tête tient en une ligne, les dernières réponses de l'IA se serrent — la liste garde ses rangées (ext-messages-fil F8). */
  @media (min-width: 761px) and (max-height: 960px) { :is(#z9, .vx6)[data-page="messages"] { & .mt31 { margin: 6px 0 2px !important; & .ux-s { display: none; } & strong { font-size: 20px !important; line-height: 26px !important; } } & .ir9 > .ia29 { padding-block: 2px !important; & li { min-height: 30px !important; } } } }
  :is(#z9, .vx6) .deux5.msg8 { grid-template-columns: minmax(300px, 436px) minmax(0, 1fr) !important; }
  :is(#z9, .vx6) .msg8 .gauche5 > .tc6-seg.tc6-seg { display: flex !important; flex-wrap: wrap !important; gap: 6px !important; height: auto !important; padding: 0 12px 12px !important; border: 0 !important;
    & > button { min-height: 36px !important; height: 36px !important; padding: 0 10px !important; border: 1px solid var(--ro-f, var(--n-trait)) !important; border-radius: 8px !important; font: 500 13px/18px var(--n-police) !important; color: var(--n-encre) !important; background: none !important; box-shadow: none !important;
      &::after { display: none !important; } & b { margin-left: 4px; font-weight: 500; color: var(--n-encre-2); }
      &[aria-pressed="true"] { border-color: color-mix(in srgb, var(--vrm-vif, #5EC8CF) 60%, transparent) !important; color: var(--n-encre) !important; font-weight: 600 !important; background: color-mix(in srgb, var(--vrm-vif, #5EC8CF) 10%, transparent) !important; & b { color: inherit; } } } }
  :is(#z9, .vx6) .msg8 .gauche5 > .outils5 { padding: 12px 12px 10px !important; border: 0 !important; }
  /* FAVORIS : la carte de l'automatique en une rangée légère (pointillés), la phrase longue sous « Pourquoi ? » ; « Ils ont ajouté… » redit l'en-tête : retiré. */
  :is(#z9, .vx6) .fv29 > .fa11 { margin: 0 16px 14px !important; border: 1px dashed color-mix(in srgb, var(--n-encre) 22%, transparent) !important; border-radius: 14px !important; background: none !important;
    &[data-on] { border-style: solid !important; border-color: color-mix(in srgb, var(--vrm-vif, #5EC8CF) 50%, transparent) !important; }
    display: flex !important; flex-wrap: wrap; align-items: center; gap: 8px 10px; padding: 10px 16px !important;
    & > * { flex: 1 1 100%; min-width: 0; margin: 0 !important; }
    & > header { display: contents !important; & small { display: none !important; } & b { font: 600 14px/19px var(--n-police) !important; white-space: nowrap; } & .fv29-hi { width: 28px !important; height: 28px !important; border-radius: 8px !important; } & > .fv29-ht { flex: none !important; order: 1; } & > .ag6-int { order: 3; flex: none; margin-left: auto !important; } }
    & > .fv29-res { order: 2; flex: 1 1 0 !important; padding: 0 !important; border: 0 !important; }
    &::after { content: ""; order: 4; flex: 1 1 100%; height: 0; }
    & > .fa11-b { order: 5; flex: none !important; padding: 0 !important; border: 0 !important; }
    & > .fv29-pli:not([open]) { order: 5; & > summary::after { content: none; } flex: none !important; border: 0 !important; background: none !important; & > summary { min-height: 40px !important; padding: 0 12px !important; border: 1px solid var(--ro-f, var(--n-trait)) !important; border-radius: 8px !important; & .fv29-pi { display: none !important; } & small { display: none !important; } & b { font: 500 13px/18px var(--n-police) !important; } } }
    & > :is(.fv29-pli[open], .ag6-conf, .ia9-ex, .fa11-lt, .fa11-l, .fa11-v) { order: 6; } & .fv29-res { display: flex !important; flex-wrap: wrap; gap: 6px !important; } }
  :is(#z9, .vx6) .fv29 .fv29-gh, :is(#z9, .vx6) [data-fav6-n][hidden] { display: none !important; }
  @media (max-width: 760px) { :is(#z9, .vx6) .fv29 > .fa11 > .fv29-res { order: 4 !important; flex: 1 1 100% !important; } }
  /* REPUBLIER (l'atelier) : à l'ordinateur, la file à gauche (« dans cet ordre »), les réglages à droite ; l'aperçu photo tenu court. */
  @media (min-width: 1100px) { .geste6.rq9[data-rq8] .rq9-carte:is(#z9, *) { max-width: 1180px !important; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important; grid-template-rows: auto auto auto auto 1fr auto; gap: 16px 24px !important; align-items: start;
    & > :is(.rq9-tete, .rq9-etat, .rq9-pied) { grid-column: 1 / -1; }
    & > .rqv { grid-column: 2; grid-row: 3 / span 3; }
    & > .rq9-liste { grid-column: 1; grid-row: 3; margin: 0; border: 1px solid var(--ro-f, var(--n-trait)); border-radius: 14px; padding: 0 12px; }
    & > .rq9-note { grid-column: 1; grid-row: 4; } & > .rq9-d { grid-column: 1; grid-row: 5; }
    & .rqv-img { max-height: 240px !important; } & .rqv-f { height: 240px !important; min-height: 0 !important; } } }
  /* MODIFIER LES ARTICLES (Annonces → Changer le prix) : son propre écran — « N articles choisis », « Pour tous », « Avant, après » en rangées (photo, N°, plancher, ancien › nouveau). */
  :is(#z9, .vx6) .panneau:has(> .geste6.mo31) > :not(.geste6), :is(#z9, .vx6):has(.geste6.mo31) .ann6-bas { display: none !important; }
  :is(#z9, .vx6) .geste6.mo31 { margin: 6px 16px 24px !important; padding: 0 !important; background: none !important; border: 0 !important; box-shadow: none !important;
    & > .mo31-e { margin: 0 0 22px !important; & .ux-s { display: block; } } & .mo31-b { display: flex; flex-wrap: wrap; gap: 8px; & .vu-btn { width: auto !important; min-height: 44px; margin: 0 !important; } }
    & > .mo31-h { margin: 0 2px 10px; font: 600 13px/18px var(--n-police); color: var(--n-encre); }
    & > .mo31-t { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin: 0 0 24px; padding: 14px 16px; border: 1px solid var(--ro-f, var(--n-trait)); border-radius: 14px; background: var(--n-carte); }
    & .mo31-t > .vu-seg { display: inline-flex; gap: 2px; padding: 3px; border: 1px solid var(--ro-f, var(--n-trait)); border-radius: 10px; background: none; & > button { min-height: 40px; padding: 0 16px; border: 0 !important; border-radius: 7px; background: none !important; color: var(--n-encre) !important; box-shadow: none !important; font: 600 13.5px/18px var(--n-police); font-variant-numeric: tabular-nums; cursor: pointer; transition: background-color .15s ease, transform .12s ease-out; &:hover { background: color-mix(in srgb, var(--n-encre) 8%, transparent) !important; } &:active { filter: brightness(.93); } } }
    & > .mo31-l, & .mf6-aa, & > .aa6 { border: 1px solid var(--ro-f, var(--n-trait)); border-radius: 14px; background: var(--n-carte); overflow: hidden; }
    & .mo31-l > .rg6 { display: grid !important; grid-template-columns: 52px minmax(0, 1fr) auto 120px; align-items: center; gap: 4px 14px; min-height: 68px; margin: 0 !important; padding: 8px 14px !important; border: 0 !important; border-top: 1px solid var(--ro-f, var(--n-trait)) !important; border-radius: 0 !important; background: none !important; &:first-child { border-top: 0 !important; } }
    & .mo31-l .vig { width: 52px !important; height: 52px !important; border-radius: 10px !important; }
    & .mo31-l .rg6 > span { display: grid; gap: 4px; min-width: 0; & > b { font: 600 14px/19px var(--n-police); color: var(--n-encre); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } & > small { display: flex; align-items: center; gap: 8px; min-width: 0; font: 400 12.5px/17px var(--n-police); color: var(--n-encre-2); } }
    & .mo31-l s { display: inline-flex; align-items: center; gap: 10px; color: var(--n-encre-2); &::after { content: "›"; display: inline-block; text-decoration: none; font-size: 17px; color: var(--n-encre-2); } }
    & .mo31-l s { font: 500 13.5px/18px var(--n-police); font-variant-numeric: tabular-nums; white-space: nowrap; }
    & .mo31-l .prix6 { width: 120px !important; min-height: 44px; margin: 0 !important; text-align: right; font: 700 14px/20px var(--n-police) !important; font-variant-numeric: tabular-nums; color: color-mix(in srgb, var(--vrm-vif, #5EC8CF) 72%, var(--n-encre)) !important; }
    & .mo31-l .pp6 { grid-column: 2 / -1; margin: 0 !important; } & .mo31-l .rg6 + .rg6 > .pp6[data-pp="pas-su"] { display: none !important; } }
  @media (max-width: 760px) { :is(#z9, .vx6) .geste6.mo31 { & .mo31-b .vu-btn { flex: 1 1 0; } & .mo31-t > .vu-seg { display: flex; width: 100%; & > button { flex: 1 1 0; padding: 0 6px; } }
    & .mo31-l > .rg6 { grid-template-columns: 44px minmax(0, 1fr) 96px; grid-template-rows: auto auto; padding: 8px 12px !important; & > .vig { grid-row: 1 / 3; width: 44px !important; height: 44px !important; } & > s { grid-area: 2 / 2; justify-self: start; font-size: 12.5px; } & > .prix6 { grid-area: 1 / 3 / 3 / 4; width: 96px !important; } & > .pp6 { grid-column: 1 / -1; } } } }
  /* STATISTIQUES : UNE barre de période — ‹ 2026 › en titre, 7 j · 30 j · Mois · Année · Depuis le début en un segment, « Choisir les dates » au bout. */
  .ge9 .ge-pt31:is(#z9, *) { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 12px; margin: 2px 0 4px;
    & > .ge-fl { margin-right: auto; gap: 4px; & b { min-width: 0 !important; padding: 0 8px; font: 700 22px/28px var(--n-police, system-ui) !important; letter-spacing: -.015em; color: var(--n-encre); } & .ge-bt { width: 36px; min-width: 36px; height: 36px; min-height: 36px; padding: 0; border-radius: 10px; } }
    & > .ge-sg { gap: 2px; padding: 3px; border-radius: 12px; border: 1px solid var(--f2); & button { min-height: 36px; padding: 0 14px; border: 0 !important; border-radius: 9px; font-weight: 600; transition: background-color .15s ease; } & button[aria-pressed="true"] { background: color-mix(in srgb, var(--n-encre) 12%, transparent); color: var(--n-encre); } }
    & > .ge-sg31:first-child { margin-left: auto; }
    & > .ge-dtb { min-height: 44px; padding: 0 14px; border-radius: 12px; &[aria-expanded="true"] { background: color-mix(in srgb, var(--n-encre) 8%, transparent); } }
    & > .ge-dt31 { flex: 1 1 100%; display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 10px 12px; padding: 12px 14px; border: 1px solid var(--f); border-radius: 14px; } }
  @media (max-width: 760px) { .ge9 .ge-pt31:is(#z9, *) { & > .ge-sg { order: 3; flex: 1 1 100%; & button { flex: 1 1 auto; padding: 0 6px; min-height: 40px; white-space: nowrap; font-size: 12.5px; } } & > .ge-dtb { margin-left: auto; } & > .ge-dt31 { order: 4; justify-content: flex-start; } } }
  /* STOCK : l'en-tête d'état (en vente · avec un N°), puis UNE rangée de carrés — valeur à l'achat, prix affichés, et les quatre filtres. */
  .ge9 .ge-tt31:is(#z9, *) { margin: 2px 0 6px; & strong { display: block !important; } & strong b, & .ux-s b { font-weight: inherit; color: inherit; } & .ux-s b { color: var(--n-encre); font-weight: 600; } }
  .ge9 .ge-sq31:is(#z9, *) { grid-template-columns: repeat(6, minmax(0, 1fr)) !important;
    & > .ge-tus { display: contents !important; }
    & > div:not(.ge-tus), & .ge-tu { min-height: 104px; padding: 14px 16px !important; box-shadow: 1px 0 0 var(--f), 0 1px 0 var(--f) !important; }
    & .ge-tu { display: flex !important; flex-direction: column; align-items: flex-start !important; justify-content: flex-start; gap: 4px !important; border: 0 !important; border-radius: 0 !important; text-align: left; transition: background-color .15s ease;
      & span { flex: none !important; font: 400 12.5px/17px var(--n-police, system-ui) !important; color: var(--n-encre-2); } & b { font: 700 22px/28px var(--n-police, system-ui) !important; }
      &[aria-pressed="true"] { background: color-mix(in srgb, var(--vif, #5EC8CF) 12%, transparent) !important; box-shadow: inset 0 0 0 1.5px var(--vif, #5EC8CF) !important; } }
    & small { display: block; margin-top: 4px; font: 400 12px/16px var(--n-police, system-ui); color: var(--n-encre-2); } }
  .ge9 .ge-gx1:is(#z9, *) { grid-template-columns: minmax(0, 1fr) !important; }
  @media (max-width: 760px) { .ge9 .ge-sq31:is(#z9, *) { grid-template-columns: 1fr 1fr !important; & > div:not(.ge-tus), & .ge-tu { min-height: 88px; } } }
  :is(#z9, .vx6) .ir9-3 [data-ir9-page].vu-btn { min-height: 44px !important; padding: 0 6px 0 12px !important; border: 0 !important; background: none !important; box-shadow: none !important; }
    :is(#z9, .vx6) [data-par-sous] .grp5.aide6 { padding: 0 !important; border: 0 !important; border-radius: 0 !important; background: none !important; }
    :is(#z9, .vx6) [data-par-sous] .grp5.aide6 > .rg5 { width: auto !important; margin: 24px 0 0 !important; padding: 10px 16px !important; min-height: 64px !important; border: 1px solid color-mix(in srgb, var(--vif, #5BC6CC) 40%, transparent) !important; border-radius: 14px !important; }
  /* (31 déc., relierpanneau) LE tableau « Relier » (vrm-relier.js) : deux colonnes, comme l'app ; noir #0B0B0D la nuit, accent sarcelle, 44 px. */
  .rl31-o { position: absolute; inset: 0; z-index: 72; }
  .rl31-voile { position: absolute; inset: 0; background: rgb(0 0 0 / .5); }
  .rl31 { --rl-a: #7CC9CE; --rl-f: #0B0B0D; --rl-s: #17171A; position: absolute; top: 24px; left: 50%; transform: translateX(-50%); display: flex; flex-direction: column; box-sizing: border-box; width: min(960px, calc(100% - 32px)); max-height: calc(100% - 48px); border: 1px solid color-mix(in srgb, var(--n-encre) 14%, transparent); border-radius: 14px; background: var(--rl-f); color: var(--n-encre); box-shadow: 0 16px 48px rgb(0 0 0 / .28); overflow: hidden; }
  :host([data-theme="clair"]) .rl31 { --rl-a: #0D6A6B; --rl-f: #FFFFFF; --rl-s: #F1F3F6; }
  @media (prefers-color-scheme: light) { :host([data-theme="auto"]) .rl31 { --rl-a: #0D6A6B; --rl-f: #FFFFFF; --rl-s: #F1F3F6; } }
  .rl31-h { display: flex; align-items: center; gap: 12px; padding: 10px 8px 10px 16px; border-bottom: 1px solid color-mix(in srgb, var(--n-encre) 10%, transparent); }
  .rl31-h > span { flex: 1; min-width: 0; display: grid; } .rl31-h h2 { margin: 0; font: 650 17px/22px var(--n-police, system-ui); } .rl31-h small { font: 400 12.5px/17px var(--n-police, system-ui); color: var(--n-encre-2); }
  .rl31-x { width: 44px; height: 44px; flex: none; font-size: 20px; }
  .rl31-c { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .rl31-col { min-height: 0; overflow: auto; overscroll-behavior: contain; padding: 12px 12px 16px; } .rl31-col + .rl31-col { border-left: 1px solid color-mix(in srgb, var(--n-encre) 10%, transparent); }
  .rl31-col .ux-titre { margin: 8px 4px 6px !important; } .rl31-col .ux-titre:first-child { margin-top: 0 !important; }
  .rl31-u { list-style: none; margin: 0 0 8px; padding: 0; display: grid; gap: 2px; border-radius: 10px; background: var(--rl-s); overflow: hidden; }
  .rl31-u > li { display: flex; align-items: center; gap: 4px; padding-right: 6px; }
  .rl31-r { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; min-height: 56px; padding: 8px 10px; border: 0; border-radius: 10px; background: transparent; color: inherit; text-align: left; cursor: pointer; font: inherit; }
  .rl31-r:hover { background: color-mix(in srgb, var(--n-encre) 5%, transparent); }
  .rl31-r[aria-pressed="true"] { background: color-mix(in srgb, var(--rl-a) 16%, transparent); box-shadow: inset 3px 0 0 var(--rl-a); }
  .rl31-r:focus-visible, .rl31 .vu-btn:focus-visible, .rl31-autres:focus-visible { outline: 2px solid var(--rl-a); outline-offset: 2px; }
  .rl31-r > img, .rl31-r > span[aria-hidden] { flex: none; width: 40px; height: 40px; border-radius: 8px; object-fit: cover; background: color-mix(in srgb, var(--n-encre) 8%, transparent); }
  .rl31-r > span:not([aria-hidden]) { min-width: 0; display: grid; gap: 2px; } .rl31-r b { font: 600 14px/19px var(--n-police, system-ui); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .rl31-r small { font: 400 12.5px/17px var(--n-police, system-ui); color: var(--n-encre-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  li[data-rl31-relie] .rl31-r small { color: var(--rl-a); font-weight: 600; }
  .rl31 .vu-btn { min-height: 44px; } .rl31-d { flex: none; }
  .rl31-v { margin: 6px 4px 12px; font: 400 13px/18px var(--n-police, system-ui); color: var(--n-encre-2); } .rl31 > .rl31-v { padding: 24px 16px; }
  .rl31-f { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-top: 1px solid color-mix(in srgb, var(--n-encre) 10%, transparent); }
  .rl31-q { flex: 1 1 auto; min-width: 0; margin: 0; font: 500 14px/19px var(--n-police, system-ui); }
  .rl31-f > .vu-btn { flex: none !important; width: auto !important; min-width: 88px; }
  .rl31-autres { display: flex; align-items: center; min-height: 44px; padding: 0 16px 6px; font: 400 12.5px/17px var(--n-police, system-ui); color: var(--n-encre-2) !important; text-decoration: none; } .rl31-autres:hover { color: var(--rl-a) !important; }
  .rl31-ligne { display: flex; align-items: center; gap: 10px; padding: 8px 16px 12px; font: 600 13px/18px var(--n-police, system-ui); color: #7CC9CE; } :host([data-theme="clair"]) .rl31-ligne { color: #0D6A6B; } @media (prefers-color-scheme: light) { :host([data-theme="auto"]) .rl31-ligne { color: #0D6A6B; } }
  .rl31-e { margin-right: 6px; }
  @media (max-width: 760px) { .rl31 { top: 8px; width: calc(100% - 16px); max-height: calc(100% - 16px); } .rl31-c { grid-template-columns: minmax(0, 1fr); overflow: auto; } .rl31-col { overflow: visible; } .rl31-col + .rl31-col { border-left: 0; border-top: 1px solid color-mix(in srgb, var(--n-encre) 10%, transparent); } }
  /* VENTES « À EXPÉDIER » (31 déc., l'ancien écran Bordereaux) : les deux puces et l'état des bordereaux sur UNE ligne. */
  :is(#z9, .vx6) .bv31 { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; margin: 0 16px 12px; & > .ven6-sous { margin: 0 !important; }
    & > .bt31 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 8px; margin: 0; font: 400 13px/18px var(--n-police); color: var(--n-encre-2); & > b { font-weight: 600; color: var(--n-encre); } & > span::before { content: "·"; margin-right: 8px; } } }
  /* REPUBLIER, L'ORDRE (31 déc.) : le rang de chaque article, la poignée ⋮⋮ (glisser ; toucher ou clavier : son petit menu) ; transform seul. */
  .rq9-art { position: relative; } .rq9-art > .rq9-n { flex: none; min-width: 20px; text-align: center; font: 600 13px/18px var(--n-police, system-ui); color: var(--n-encre-2); font-variant-numeric: tabular-nums; }
  .rq9-ordre { position: relative; flex: none; }
  .rq9-poignee { appearance: none; width: 44px; height: 44px; display: grid; place-items: center; padding: 0; border: 0; border-radius: 10px; background: transparent; color: var(--n-encre-2); cursor: grab; touch-action: none; transition: background-color 150ms ease, color 150ms ease, transform 120ms ease-out;
    &:hover, &[aria-expanded="true"] { background: color-mix(in srgb, var(--n-encre) 8%, transparent); color: var(--n-encre); } &:focus-visible { outline: 2px solid var(--n-encre); outline-offset: 2px; } &:active { cursor: grabbing; filter: brightness(.93); } }
  .rq9-liste[data-rq9-tire] { user-select: none; -webkit-user-select: none; & > .rq9-art:not([data-rq9-tenu]) { transition: transform 200ms cubic-bezier(0.23, 1, 0.32, 1); } }
  .rq9-art[data-rq9-tenu] { z-index: 2; background: var(--n-carte, #17171A); border-radius: 12px; box-shadow: 0 10px 28px rgb(0 0 0 / .22); border-top-color: transparent; & .rq9-poignee { cursor: grabbing; color: var(--n-encre); } }
  .rq9-menu { position: absolute; right: 0; top: calc(100% + 4px); z-index: 6; min-width: 208px; display: grid; gap: 2px; padding: 4px; background: var(--n-carte, #17171A); border: 1px solid var(--n-trait); border-radius: 12px; box-shadow: 0 14px 36px rgb(0 0 0 / .24); transform-origin: top right; animation: rq9-menu 150ms cubic-bezier(0.23, 1, 0.32, 1);
    &[data-haut] { top: auto; bottom: calc(100% + 4px); transform-origin: bottom right; }
    & > button { appearance: none; width: 100%; min-height: 44px; display: flex; align-items: center; padding: 0 12px; border: 0; border-radius: 8px; background: transparent; color: var(--n-encre); font: 500 14px/20px var(--n-police, system-ui); text-align: left; cursor: pointer;
      &:hover:not(:disabled), &:focus-visible { background: color-mix(in srgb, var(--n-encre) 8%, transparent); outline: none; } &:disabled { color: var(--n-encre-3, var(--n-encre-2)); cursor: default; opacity: .55; } } }
  @keyframes rq9-menu { from { opacity: 0; transform: translateY(-4px) scale(.97); } }
  @media (prefers-reduced-motion: reduce) { .rq9-liste[data-rq9-tire] > .rq9-art { transition: none !important; } .rq9-menu { animation: rq9-menu-f 120ms ease; } .rq9-poignee { transition: none; } }
  @keyframes rq9-menu-f { from { opacity: 0; } }
  /* (1er janv. 2027) la rangée du bas de Statistiques : « Tous tes comptes dans VRM » (vrm-gestion.js, tousVrm). */
  .ge9 .ge-vrm:is(#z9, *) { display: flex !important; flex-direction: row !important; align-items: center !important; justify-content: space-between !important; gap: 12px; min-height: 52px; padding: 0 16px; color: var(--n-encre); text-decoration: none; } .ge9 .ge-vrm b { font: 600 14px/20px var(--po); } .ge9 .ge-vrm svg { flex: none; width: 16px; height: 16px; } .ge9 .ge-vrm:hover { border-color: var(--f2); }
  :is(#z9, .vx6) .n6:not([data-n6-filtre]) > [data-ann-n] { position: absolute !important; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  /* (1er janv. 2027) Statistiques et Comptabilité : la portée, sous le titre — ces chiffres sont ceux de TOUS ses comptes. */
  .ge9 .ge-tc:is(#z9, *) { margin: 0 0 2px; font: 600 14px/20px var(--n-police, system-ui); color: var(--n-encre); }
  /* (1er janv. 2027) TOUTES LES LARGEURS : ce qu'un réglage fait se lit en entier (deux lignes s'il le faut) ; l'âge et les vues d'une annonce aussi. */
  :is(#z9, .vx6) .ux-ligne[data-tu17] > p { white-space: normal !important; text-overflow: clip !important; padding-block: 6px; }
  @media (max-width: 1180px) { .ti9s:is(#z9, *) { white-space: normal; & > span { overflow: visible; } } }
  @media (min-width: 761px) and (max-width: 1180px) { .mz-f li:not([data-mz-faire="messages"]) small { white-space: normal !important; } }
  @media (min-width: 761px) and (max-width: 860px) { .mz-af .mz-f { grid-template-columns: minmax(0, 1fr) !important; } .mz > :is(.mz-8, .mz-4, .mz-3) { grid-column: 1 / -1 !important; } }
  /* un titre d'annonce serré par son état prend deux lignes ; les onglets d'Achats passent à la ligne au lieu de sortir du panneau. */
  /* Au téléphone étroit, une annonce se lit en lignes : le titre (deux au plus) et le prix ; le N°, l'âge et les vues ; l'état s'il y en a un. L'état à côté
     du titre ne lui laissait que dix lettres par ligne, et le N° passait par-dessus. */
  @media (max-width: 400px) { .table6:is(#z9, [data-compact9]) { & .tr6.tr6 { grid-template-rows: auto auto auto !important; }
    & .tr6 > .art6.art6 { align-self: stretch !important; align-content: space-between !important; & > .ti.ti { align-self: start; display: -webkit-box !important; -webkit-box-orient: vertical; -webkit-line-clamp: 2 !important; white-space: normal !important; max-height: 38px; } & > .ti9s { align-self: end; } }
    & .tr6 > .case9.case9 { align-self: end !important; margin-bottom: -8px !important; }
    & .tr6 > .cels6.cels6 { display: contents !important; & > .cel6[data-col="prix"] { grid-area: 1 / 3 / 2 / 4 !important; align-self: start !important; } & > .cel6[data-col="statut"] { grid-area: 3 / 2 / 4 / 4 !important; justify-self: start !important; margin: 6px 0 2px 60px !important; text-align: left; } } } }
  @media (min-width: 761px) and (max-width: 1180px) { :is(#z9, .vx6)[data-page="achats"] .ac9-seg.ac9-seg { flex-wrap: wrap !important; } .fav6-table .cel6[data-col="etat"] .et6:is(#z9, *) { white-space: normal !important; } }
  /* FAVORIS : la colonne Prix est à la taille de l'offre la plus longue (« −10 % Angebot 1.124,96 € »). */
  @media (min-width: 761px) { :is(#z9, .vx6)[data-page="favoris"] .fav6-table :is(.th6r, .rangs > li > .tr6) { --g6: 176px 168px 104px !important; } }
  /* Tableaux sous 1360 px. VENTES : trois colonnes sur deux lignes (prix · date, transporteur · statut, bordereau). Sous 1024 px, pour
     Ventes et Favoris, et sous 861 px pour Annonces : ces colonnes passent SOUS l'article, qui garde toute la largeur. */
  @media (min-width: 761px) and (max-width: 1359px) {
    :is(#z9, .vx6)[data-page="ventes"] .table6[data-ventes] :is(.th6r, .rangs > li > .tr6) { --g6: 84px 176px 124px !important; grid-template-columns: 44px minmax(0, 1fr) max-content 44px !important; }
    :is(#z9, .vx6)[data-page="ventes"] .table6[data-ventes] .cels6 { grid-template-columns: var(--g6) !important; grid-auto-flow: column !important; grid-template-rows: auto auto !important; gap: 4px 12px !important;
      & > * { width: auto !important; min-width: 0 !important; justify-content: flex-start !important; text-align: left !important; } & > :nth-child(5) { grid-row: 1 / 3; grid-column: 3; align-self: center; } }
    :is(#z9, .vx6)[data-page="ventes"] .table6[data-ventes] .th6r .cels6 { row-gap: 0 !important; & > * { min-height: 28px !important; } }
  }
  @media (min-width: 761px) and (max-width: 1023px) {
    :is(#z9, .vx6)[data-page="ventes"] .table6[data-ventes] :is(.th6r, .rangs > li > .tr6), :is(#z9, .vx6)[data-page="favoris"] .fav6-table :is(.th6r, .rangs > li > .tr6) { grid-template-columns: 44px minmax(0, 1fr) 44px !important; row-gap: 6px !important; padding-block: 8px !important;
      & > :nth-child(1) { grid-area: 1 / 1 !important; } & > :nth-child(2) { grid-area: 1 / 2 !important; } & > .cels6 { grid-area: 2 / 2 / 3 / 4 !important; justify-content: start !important; } & > :nth-child(4) { grid-area: 1 / 3 !important; } }
    :is(#z9, .vx6)[data-page="favoris"] .fav6-table { & :is(.th6r, .rangs > li > .tr6) { --g6: max-content 1fr max-content !important; } & .cels6 { gap: 0 16px !important; width: 100%; & > * { justify-content: flex-start !important; text-align: left !important; } }
      & .th6r { --g6: max-content max-content max-content !important; } }
  }
  @media (min-width: 761px) and (max-width: 860px) {
    .table6:is(#z9, [data-compact9]) { & .tr6 { grid-template-rows: auto auto auto !important; row-gap: 2px !important; } & .tr6 > .cels6 { grid-area: 3 / 2 / 4 / 4 !important; justify-content: flex-start !important; padding-left: 66px !important; } & .cel6:is([data-col="prix"], [data-col="favoris"]) { width: auto !important; } }
  } }
`;
  globalThis.VRM_PAGES = Object.freeze({ moncompte, abonnement, css31 });
})();
