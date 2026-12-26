// ════════════════════════════════════════════════════════════════════════════
//  LES PAGES « GESTION » ET « COMPTE » DU PANNEAU (26 déc. — Julien : « fais beaucoup plus d'onglets… mon compte, etc. Parce qu'il y a
//  des personnes qui auront que l'extension »). Statistiques · Comptabilité · Stock · Acheteurs, Mon compte, Abonnement.
//  Aucun calcul ici : les nombres sont ceux que l'app a PUBLIÉS (bénéfice par jour, chiffre d'affaires déclaré par mois) ou ce que le
//  panneau a déjà lu ; pas lu ⇒ « — ». Sans l'offre, ces quatre onglets ouvrent l'écran des offres (vrm-badge.js) : jamais cette page.
//  Textes : vrm-ui.js, clés `pg9_*`, 5 langues.
// ════════════════════════════════════════════════════════════════════════════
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
  const page = (k, corps) => `<style data-vrm-pages-css>${CSS}</style><section class="pg9" data-pg9="${k}">${corps}</section>`;
  const carte = (titre, corps, attrs = '') => `<section class="pg9-c" ${attrs}><h2>${esc(titre)}</h2>${corps}</section>`;
  const nombres = (l) => `<div class="pg9-n">${l.map(([k, v, s]) => `<div data-pg9-n="${k}"><span>${esc(T(k))}</span><b>${esc(v)}</b>${s ? `<small>${esc(s)}</small>` : ''}</div>`).join('')}</div>`;
  const app = (q, k) => `<div class="pg9-o"><a class="pg9-b" href="https://vrm.center/?tab=${q}" target="_blank" rel="noopener" data-pg9-app="${esc(q)}">${esc(T(k))}</a></div>`;
  const attente = () => `<p role="status">${esc(T('fo9_lecture'))}</p>`, pasLu = () => `<p role="status" data-pg9-pas-lu>— ${esc(T('pg9_pas_lu'))}</p>`;
  const mois = (ym) => { const d = new Date(ym + '-15T12:00:00Z'); const t = Number.isFinite(d.getTime()) ? d.toLocaleDateString(loc(), { month: 'long', year: 'numeric' }) : ym; return t.charAt(0).toUpperCase() + t.slice(1); };

  // STATISTIQUES : les 30 derniers jours, d'après les cumuls publiés par l'écran Ventes de VRM (`b`), comparés aux 30 d'avant.
  function statistiques({ b }) {
    if (b === undefined) return page('statistiques', attente());
    if (!b) return page('statistiques', carte(T('pg9_30j'), pasLu()) + app('stats', 'pg9_ouvrir_stats'));
    const ev = (x, y) => { if (!(y > 0) || !Number.isFinite(x)) return ''; const p = Math.round((x - y) / y * 100); return T('pg9_avant', { p: (p > 0 ? '+' : p < 0 ? '−' : '') + Math.abs(p) }); };
    const a = b.avant || {}, max = Math.max(1, ...(b.jours || []).map((j) => j.ca || 0)), J = b.jours || [];
    return page('statistiques', nombres([['pg9_ventes', nb(b.n), ev(b.n, a.n)], ['pg9_ca', eur(b.ca), ev(b.ca, a.ca)], ['pg9_benefice', b.nCout ? eur(b.net) : '—', T('mz_benefice_sur', { n: nb(b.nCout), m: nb(b.n) })]])
      + (J.length ? carte(T('pg9_ca_jour'), `<div class="pg9-g" role="img" aria-label="${esc(T('pg9_ca_jour'))}">${J.map((j) => `<span title="${esc(j.j)} : ${esc(eur(j.ca))}">${j.ca > 0 ? `<i style="height:${Math.max(2, Math.round(j.ca / max * 100))}%"></i>` : ''}</span>`).join('')}</div><div class="pg9-gd"><span>${esc(J[0].j)}</span><span>${esc(J[J.length - 1].j)}</span></div>`) : '')
      + app('stats', 'pg9_ouvrir_stats'));
  }
  // COMPTABILITÉ : la ligne publiée par VRM (`c` : { mois: [{ ym, ca, partiel }] }) ; un minimum se dit « au moins ». Aucune cotisation ici : VRM ne la publie pas.
  function comptabilite({ c, moisVu }) {
    if (c === undefined) return page('comptabilite', attente());
const L = c && Array.isArray(c.mois) ? c.mois : null; if (!L || !L.length) return page('comptabilite', carte(T('pg9_declarer'), pasLu()) + app('compta', 'pg9_ouvrir_compta'));
    const vu = L.find((m) => m.ym === moisVu) || L[0], max = Math.max(1, ...L.map((m) => m.ca || 0)), v = (m) => (m.ca == null ? '—' : m.partiel ? T('pg9_au_moins', { v: eur(m.ca) }) : eur(m.ca));
    const court = (ym) => new Date(ym + '-15T12:00:00Z').toLocaleDateString(loc(), { month: 'short' }).replace('.', '');
    return page('comptabilite', nombres([['pg9_declarer', v(vu), mois(vu.ym)]].concat(c.aDater ? [['pg9_a_dater', nb(c.aDater), T('pg9_a_dater_sous')]] : []))
      + carte(T('pg9_mois'), `<div class="pg9-m" role="group" aria-label="${esc(T('pg9_mois'))}">${L.slice().reverse().map((m) => `<button type="button" data-pg9-mois="${esc(m.ym)}" aria-pressed="${m.ym === vu.ym}" aria-label="${esc(mois(m.ym))} : ${esc(v(m))}"><b>${m.ca == null ? '—' : esc(Number(m.ca).toLocaleString(loc(), { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }))}</b><span><i style="height:${m.ca > 0 ? Math.max(2, Math.round(m.ca / max * 100)) : 0}%"></i></span><small>${esc(court(m.ym))}</small></button>`).join('')}</div><p>${esc(T('pg9_versement'))}</p>`) + app('compta', 'pg9_ouvrir_compta'));
  }
  // STOCK : ce que le panneau a lu du dressing (`s`), les numéros de VRM ; la liste elle-même est l'onglet Annonces.
  function stock({ s }) {
    if (!s) return page('stock', carte(T('pg9_stock'), pasLu()) + app('garage', 'pg9_ouvrir_stock'));
    const t = Math.max(1, ...s.ages), lib = ['< ' + T('mz_g_7j'), '< ' + T('mz_g_30j'), '< ' + T('mz_g_60j'), T('mz_g_plus')];
    return page('stock', nombres([['pg9_en_vente', nb(s.n)], ['pg9_numerotes', nb(s.num)], ['pg9_sans_num', nb(s.n - s.num)], ['pg9_achete', s.nCout ? eur(s.cout) : '—', T('pg9_prix_connus', { n: nb(s.nCout), m: nb(s.n) })]])
      + carte(T('mz_g_age'), `<ul class="pg9-l">${s.ages.map((n, i) => `<li><span><b>${esc(lib[i])}</b><i class="pg9-j" aria-hidden="true"><i style="width:${Math.round(n / t * 100)}%"></i></i></span><b>${nb(n)}</b></li>`).join('')}</ul>`)
      + `<div class="pg9-o"><button type="button" class="pg9-b" data-onglet-b="annonces">${esc(T('pg9_voir_articles'))}</button><a class="pg9-b" href="https://vrm.center/?tab=garage" target="_blank" rel="noopener" data-pg9-app="garage">${esc(T('pg9_ouvrir_stock'))}</a></div>`);
  }
  // ACHETEURS : les personnes de la messagerie déjà lue, une seule fois chacune (par identifiant).
  function acheteurs({ l, avatar }) {
    return page('acheteurs', carte(T('mz_acheteurs'), !l ? pasLu() : !l.length ? `<p>${esc(T('pg9_aucun_acheteur'))}</p>` : `<ul class="pg9-l">${l.map((x) => `<li>${avatar ? avatar(x) : ''}<span><b>${esc(x.qui || '—')}</b>${x.note ? `<small>${esc(x.note)}</small>` : ''}</span></li>`).join('')}</ul>`)
      + `<div class="pg9-o"><button type="button" class="pg9-b" data-onglet-b="messages">${esc(T('pg9_ouvrir_messages'))}</button></div>`);
  }
  // MON COMPTE : l'adresse, les comptes Vinted reliés, la langue et le mot de passe (sur vrm.center), les textes légaux, se déconnecter.
  function moncompte({ jamais, vrm, comptes, plafond, ici, vignette, sortir, enVol, version, offre, mails }) {
    const v = vrm || {}, L = Array.isArray(comptes) ? comptes.filter((c) => c && c.site === 'vinted') : null;
    const compte = carte(T('pg9_compte_vrm'), v.connecte ? `<ul class="pg9-l"><li><span><b data-pg9-email>${esc(v.email || '—')}</b><small>${esc(T('pg9_connecte'))}</small></span></li></ul>
      <div class="pg9-o"><a class="pg9-b" href="https://vrm.center/?tab=settings&vue=compte" target="_blank" rel="noopener" data-pg9-app="settings">${esc(T('pg9_mdp'))}</a><button type="button" class="pg9-b" data-changer-vrm>${esc(T('pg9_changer'))}</button>${sortir ? '' : `<button type="button" class="pg9-b" data-pg9-sortir>${esc(T('pg9_sortir'))}</button>`}</div>${sortir ? `<div role="alertdialog" aria-label="${esc(T('pg9_sortir_q'))}" data-pg9-sortir-q><p>${esc(T('pg9_sortir_q'))}</p><div class="pg9-o" style="margin-top:10px"><button type="button" class="pg9-b" data-pg9-rester>${esc(T('pg9_rester'))}</button><button type="button" class="pg9-b" data-plein data-pg9-sortir-oui${enVol ? ' disabled' : ''}>${esc(T('pg9_sortir'))}</button></div></div>` : ''}`
      : `<p>${esc(T('vc9_connecte'))}</p><div class="pg9-o"><button type="button" class="pg9-b" data-plein data-montrer-connexion>${esc(T('pg9_se_connecter'))}</button></div>`);
    const n = L ? (plafond ? T('pg9_n_sur', { n: L.length, m: plafond }) : nb(L.length)) : '—';
    const cps = `<section class="pg9-c" data-pg9-comptes="${L ? L.length : ''}"><h2>${esc(T('pg9_comptes'))} · ${esc(n)}</h2>${comptes === undefined || comptes === null ? attente() : !L ? pasLu() : !L.length ? `<p>${esc(T('cp8_aucun'))}</p>` : `<ul class="pg9-l">${L.map((c) => `<li>${vignette ? vignette(c) : ''}<span><b>${esc(c.nom || c.id)}</b>${String(c.id) === String(ici) ? `<small>${esc(T('cpt7_ici'))}</small>` : jamais && jamais.has(String(c.id)) ? `<small data-pg9-jamais>${esc(T('pg9_achats_jamais'))}</small>` : ''}</span></li>`).join('')}</ul>`}<div class="pg9-o"><a class="pg9-b" href="/member/signup/select_type" target="_top" title="${esc(T('mz_ajouter_dit'))}" data-pg9-ajouter>${esc(T('mz_ajouter'))}</a></div></section>`;
    const O = offre || {}, reste = Number.isInteger(O.plafond) && Number.isInteger(O.utilises) ? Math.max(0, O.plafond - O.utilises) : null, r2 = (k, t, s, d) => `<li data-pg9-r="${k}"><span><b>${esc(t)}</b>${s ? `<small>${esc(s)}</small>` : ''}</span>${d || ''}</li>`;
    const off = carte(T('pg9_offre'), `<ul class="pg9-l">${r2('offre', O.nom || '—', O.dit, `<button type="button" class="pg9-b" data-onglet-b="abonnement">${esc(T('pg9_abonnement'))}</button>`)}${Number.isInteger(O.plafond) ? r2('places', T('pg9_places'), '', `<b>${reste === null ? '—' : esc(T('pg9_n_sur', { n: nb(reste), m: nb(O.plafond) }))}</b>`) : ''}</ul>`);
    const m = mails, dernier = m && m.dernier && (typeof m.dernier === 'object' ? m.dernier.at || m.dernier.recuLe || m.dernier.quand : m.dernier), dD = dernier ? new Date(dernier) : null;
    const ext = carte(T('pg9_ext'), `<ul class="pg9-l">${r2('emails', T('pg9_emails'), !m ? '—' : dD && Number.isFinite(dD.getTime()) ? T('pg9_mail_dernier', { d: dD.toLocaleDateString(loc(), { day: 'numeric', month: 'long' }) }) : 'dernier' in m ? T('pg9_mail_aucun') : m.adresse || '—', `<button type="button" class="pg9-b" data-onglet-b="emails">${esc(T('mz_voir'))}</button>`)}${r2('version', T('pg9_version'), '', `<b>${esc(version || '—')}</b>`)}</ul>`);
    const lien = (h, k) => `<a class="pg9-b" href="https://vrm.center/${h}" target="_blank" rel="noopener">${esc(T(k))}</a>`;
    return page('moncompte', `<div class="pg9-2">${compte}${cps}${off}${ext}</div>` + carte(T('pg9_infos'), `<div class="pg9-o">${lien('?tab=settings', 'pg9_langue')}${lien('legal/cgv.html', 'pg9_cgv')}${lien('legal/confidentialite.html', 'pg9_confid')}${lien('legal/mentions-legales.html', 'pg9_mentions')}</div>`));
  }
  // ABONNEMENT : l'offre LUE au serveur, ce qui reste, puis la gestion (échéance, résilier, factures, carte : le dessin de la feuille).
  function abonnement({ nom, prix, ia, comptes, gestion, passu, proprio }) {
    const jauge = (k, x, max) => `<li data-pg9-quota="${k}"><span><b>${esc(T(k))}</b>${x != null && max > 0 ? `<i class="pg9-j" aria-hidden="true"><i style="width:${Math.min(100, Math.round(x / max * 100))}%"></i></i>` : ''}</span><b>${x != null && max > 0 ? esc(T('pg9_n_sur', { n: nb(x), m: nb(max) })) : '—'}</b></li>`;
    const q = [ia !== null ? jauge('pg9_q_ia', ia ? ia.total - ia.reste : null, ia ? ia.total : 0) : '', comptes ? jauge('pg9_q_comptes', comptes.utilises, comptes.plafond) : ''].filter(Boolean).join('');
    return page('abonnement', `<div class="pg9-2"><section class="pg9-c" data-pg9-offre="${esc(nom || '')}"><h2>${esc(T('pg9_offre'))}</h2><ul class="pg9-l"><li><span><b>${esc(nom || '—')}</b><small>${esc(passu ? T('pg9_pas_lu') : proprio ? T('of8_proprio') : prix || '')}</small></span><button type="button" class="pg9-b" data-plein data-offres-ouvrir="">${esc(T('pg9_changer_offre'))}</button></li></ul>${gestion && gestion.abo ? gestion.abo : ''}</section>${q ? carte(T('pg9_utilise'), `<ul class="pg9-l">${q}</ul>`) : ''}</div>${(gestion && gestion.suite) || ''}`);
  }
  globalThis.VRM_PAGES = Object.freeze({ statistiques, comptabilite, stock, acheteurs, moncompte, abonnement });
})();
