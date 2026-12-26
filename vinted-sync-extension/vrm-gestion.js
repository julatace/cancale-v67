// ════════════════════════════════════════════════════════════════════════════
//  « GESTION » DANS LE PANNEAU : COMPTABILITÉ · STATISTIQUES · STOCK (26 déc., Pro et Elite)
//  Julien : « Compta c'est que ça » ; « il y a des personnes qui auront que l'extension ».
//  AUCUN CALCUL ICI (§5) : les nombres viennent de vrm-gestion-regles.js — les règles de l'app, recopiées par script — appliquées aux
//  lignes que l'app publie, lues projetées par le fond (action `gestionLire`, refusée hors Pro : jamais un chiffre sans l'offre).
//  Pas lu ⇒ « — » et la raison derrière « ? ». Un minimum se dit « au moins ». Textes : vrm-gestion-mots.js, clés `ge_*`, 5 langues.
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (globalThis.VRM_GESTION) return;
  const U = globalThis.VRM_UI, G = globalThis.__vrmGestionRegles || (typeof __vrmGestionRegles !== 'undefined' ? __vrmGestionRegles : null); if (!U || !G) return;   // eslint-disable-line no-undef
  const T = (k, x) => U.T(k, x), esc = U.esc, LOC = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' }, loc = () => LOC[U.langue()] || 'fr-FR';
  const fini = (n) => n != null && Number.isFinite(Number(n));
  const nb = (n) => (fini(n) ? Number(n).toLocaleString(loc()) : '—');
  const eur = (n) => (fini(n) ? Number(n).toLocaleString(loc(), { style: 'currency', currency: 'EUR' }) : '—');
  const eur0 = (n) => (fini(n) ? Number(n).toLocaleString(loc(), { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }) : '—');
  const pct = (n) => (fini(n) ? Number(n).toLocaleString(loc(), { maximumFractionDigits: 1 }) + ' %' : '—');
  const maj = (t) => t.charAt(0).toUpperCase() + t.slice(1), duMois = (ym, f) => new Date(ym + '-15T12:00:00Z').toLocaleDateString(loc(), f);
  const mois = (ym) => maj(duMois(ym, { month: 'long', year: 'numeric' })), court = (ym) => duMois(ym, { month: 'short' }).replace('.', '');
  const jour = (d) => new Date(d).toLocaleDateString(loc(), { day: 'numeric', month: 'long' });
  const periode = (yms) => (yms.length === 1 ? mois(yms[0]) : maj(duMois(yms[0], { month: 'long' })) + ' – ' + duMois(yms[yms.length - 1], { month: 'long', year: 'numeric' }));
  const moins = (t, p) => (p && t !== '—' ? T('ge_au_moins', { v: t }) : t);
  const CSS = `
  .ge9 { --f: color-mix(in srgb, var(--n-encre) 12%, transparent); --f2: color-mix(in srgb, var(--n-encre) 22%, transparent); --g: color-mix(in srgb, var(--n-encre) 26%, transparent); --po: var(--n-police, system-ui); display: flex; flex-direction: column; gap: 14px; padding: 18px 16px 28px; font: 400 14px/20px var(--po); color: var(--n-encre); container-type: inline-size; position: relative; }
  .ge9 * { box-sizing: border-box; } .ge9 :is(p, h2, h3, ul, ol, dl, dd, table) { margin: 0; padding: 0; } .ge9 :is(ul, ol) { list-style: none; } .ge9 small, .ge9 .gris { color: var(--n-encre-2); font: 400 13px/18px var(--po); }
  .ge9 .b { border: 1px solid var(--f); border-radius: 8px; padding: 16px; display: flex; flex-direction: column; gap: 14px; min-width: 0; } .ge9 .b > header { display: flex; align-items: center; gap: 10px; min-height: 32px; } .ge9 header h2 { font: 600 15px/22px var(--po); flex: 1; min-width: 0; }
  .ge9 .d2 { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; } @container (min-width: 760px) { .ge9 .d2 { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } .ge9 .d2.l { grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); } }
  .ge9 .gr { font: 600 34px/40px var(--po); letter-spacing: -.02em; font-variant-numeric: tabular-nums; } .ge9 .gr em, .ge9 em { font-style: normal; } .ge9 .gr i { font: 500 15px/20px var(--po); letter-spacing: 0; color: var(--n-encre-2); margin-right: 8px; }
  .ge9 .bt { min-height: 40px; padding: 0 14px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; border: 1px solid var(--f2); border-radius: 6px; background: transparent; color: var(--n-encre); font: 500 13.5px/20px var(--po); text-decoration: none; cursor: pointer; white-space: nowrap; } .ge9 .bt:hover { background: color-mix(in srgb, var(--n-encre) 7%, transparent); } .ge9 .bt[data-plein] { background: var(--n-encre); border-color: var(--n-encre); color: var(--n-fond); font-weight: 600; } .ge9 .bt:disabled { opacity: .45; cursor: default; } .ge9 .bt.p { min-height: 32px; padding: 0 10px; font-size: 13px; } .ge9 :is(button, a, summary):focus-visible { outline: 2px solid var(--vif); outline-offset: 2px; }
  .ge9 .rg { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; } .ge9 .bas { margin-top: auto; }
  .ge9 .sg { display: inline-flex; border: 1px solid var(--f2); border-radius: 6px; overflow: hidden; } .ge9 .sg button { min-height: 32px; padding: 0 12px; border: 0; border-left: 1px solid var(--f2); background: transparent; color: var(--n-encre-2); font: 500 13px/18px var(--po); cursor: pointer; font-variant-numeric: tabular-nums; } .ge9 .sg button:first-child { border-left: 0; } .ge9 .sg [aria-pressed="true"] { background: color-mix(in srgb, var(--vif) 18%, transparent); color: var(--n-encre); }
  .ge9 .k { display: grid; grid-template-columns: repeat(auto-fit, minmax(118px, 1fr)); border: 1px solid var(--f); border-radius: 6px; overflow: hidden; } .ge9 .k > div { padding: 10px 12px; box-shadow: 1px 0 0 var(--f), 0 1px 0 var(--f); min-width: 0; } .ge9 .k span { display: block; color: var(--n-encre-2); font: 400 12.5px/17px var(--po); } .ge9 .k b { font: 600 17px/24px var(--po); font-variant-numeric: tabular-nums; }
  .ge9 .q { position: relative; } .ge9 .q summary { list-style: none; width: 24px; height: 24px; border: 1px solid var(--f2); border-radius: 50%; display: grid; place-items: center; color: var(--n-encre-2); font: 600 12px/1 var(--po); cursor: pointer; } .ge9 .q summary::-webkit-details-marker { display: none; } .ge9 .q p { position: absolute; right: 0; top: 30px; z-index: 6; width: min(300px, 76vw); padding: 12px; border: 1px solid var(--f2); border-radius: 6px; background: var(--n-fond); color: var(--n-encre); font: 400 13px/19px var(--po); }
  .ge9 .li > li { display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 6px 0; border-top: 1px solid var(--f); } .ge9 .li > li:first-child { border-top: 0; } .ge9 .li > li > span:first-child { flex: 1; min-width: 0; display: flex; flex-direction: column; } .ge9 .li b { font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; } .ge9 .li span b { white-space: normal; }
  .ge9 .fait { display: inline-flex; align-items: center; gap: 6px; color: var(--vif); font: 500 13px/18px var(--po); white-space: nowrap; } .ge9 svg.ic { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; flex: none; }
  .ge9 .an { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 2px; } .ge9 .an button { min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 8px 2px; border: 1px solid transparent; border-radius: 6px; background: transparent; color: var(--n-encre); font: inherit; cursor: pointer; } .ge9 .an button:hover:not(:disabled) { background: color-mix(in srgb, var(--n-encre) 5%, transparent); } .ge9 .an [aria-pressed="true"] { border-color: var(--vif); } .ge9 .an button:disabled { cursor: default; }
  .ge9 .an .v { font: 600 12.5px/16px var(--po); font-variant-numeric: tabular-nums; white-space: nowrap; min-height: 16px; } .ge9 .an .c { width: 100%; height: 170px; display: flex; align-items: flex-end; justify-content: center; gap: 2px; border-bottom: 1px solid var(--f2); } .ge9 .an .c i { display: block; border-radius: 4px 4px 0 0; width: min(26px, 42%); background: color-mix(in srgb, var(--vif) 62%, transparent); } .ge9 .an .c .a { background: var(--g); } .ge9 .an [aria-pressed="true"] .c i:not(.a) { background: var(--vif); }
  .ge9 .an .m { color: var(--n-encre-2); font: 400 12.5px/16px var(--po); } .ge9 .an .e { height: 14px; color: var(--vif); } .ge9 .an [data-min] .c i:not(.a) { background: repeating-linear-gradient(135deg, color-mix(in srgb, var(--vif) 62%, transparent) 0 4px, color-mix(in srgb, var(--vif) 34%, transparent) 4px 7px); } .ge9 .an [data-min][aria-pressed="true"] .c i:not(.a) { background: repeating-linear-gradient(135deg, var(--vif) 0 4px, color-mix(in srgb, var(--vif) 55%, transparent) 4px 7px); }
  @container (max-width: 760px) { .ge9 .an .v { display: none; } .ge9 .an .c { height: 130px; } .ge9 .an { gap: 0; } .ge9 .an .m { font-size: 11px; } .ge9 .an button { padding: 8px 0; } .ge9 .gr { font-size: 30px; } }
  .ge9 .lg { display: flex; flex-wrap: wrap; gap: 6px 16px; color: var(--n-encre-2); font: 400 12.5px/18px var(--po); } .ge9 .lg span { display: inline-flex; align-items: center; gap: 6px; } .ge9 .lg i { width: 10px; height: 10px; border-radius: 2px; background: color-mix(in srgb, var(--vif) 62%, transparent); } .ge9 .lg .a { background: var(--g); } .ge9 .lg .h { background: repeating-linear-gradient(135deg, var(--vif) 0 3px, transparent 3px 5px); }
  .ge9 .ca li { display: grid; grid-template-columns: minmax(96px, 168px) minmax(0, 1fr) minmax(86px, auto); gap: 12px; align-items: center; min-height: 40px; } .ge9 .ca li > span:first-child { display: flex; flex-direction: column; } .ge9 .ca .t { position: relative; height: 18px; } .ge9 .ca .t i { position: absolute; top: 0; bottom: 0; border-radius: 3px; background: var(--g); } .ge9 .ca .t::before { content: ''; position: absolute; left: var(--z, 0); top: -11px; bottom: -11px; width: 1px; background: var(--f2); } .ge9 .ca [data-r="recu"] i { background: color-mix(in srgb, var(--vif) 62%, transparent); } .ge9 .ca [data-r="reste"] i { background: var(--vif); } .ge9 .ca [data-r="reste"][data-perte] i { background: transparent; border: 1.5px solid var(--n-encre); } .ge9 .ca [data-r="sans"] i { background: repeating-linear-gradient(135deg, var(--g) 0 4px, transparent 4px 7px); } .ge9 .ca b { text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; } .ge9 .ca [data-r="reste"] { border-top: 1px solid var(--f2); margin-top: 4px; padding-top: 8px; min-height: 52px; } .ge9 .ca [data-r="reste"] b { font-size: 18px; }
  .ge9 .j { display: flex; flex-direction: column; gap: 6px; } .ge9 .j > div:first-child { display: flex; align-items: baseline; gap: 8px; } .ge9 .j > div:first-child span { flex: 1; min-width: 0; } .ge9 .j b { font-weight: 600; font-variant-numeric: tabular-nums; } .ge9 .j u { display: block; height: 8px; border-radius: 4px; background: var(--f); overflow: hidden; text-decoration: none; } .ge9 .j u i { display: block; height: 100%; border-radius: 4px; background: color-mix(in srgb, var(--vif) 75%, transparent); } .ge9 .j[data-pres] u i { background: var(--n-encre); }
  .ge9 .tb { width: 100%; border-collapse: collapse; } .ge9 .tb :is(th, td) { padding: 9px 10px; text-align: left; border-top: 1px solid var(--f); font: 400 13.5px/18px var(--po); font-variant-numeric: tabular-nums; } .ge9 .tb thead th { border-top: 0; color: var(--n-encre-2); font-size: 12.5px; } .ge9 .tb .n { text-align: right; white-space: nowrap; } .ge9 .tb .ti { overflow-wrap: anywhere; } @container (max-width: 760px) { .ge9 .tb .o { display: none; } .ge9 .tb :is(th, td) { padding: 9px 4px; } }
  .ge9 .tip { position: fixed; z-index: 9; pointer-events: none; padding: 8px 10px; border: 1px solid var(--f2); border-radius: 6px; background: var(--n-fond); color: var(--n-encre); font: 500 13px/18px var(--po); white-space: pre-line; font-variant-numeric: tabular-nums; } .ge9 .tip[hidden] { display: none; }`;
  const IC = { ok: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 10 17.500 19.500 7"/></svg>', tel: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.500 11 12 15.500 16.500 11M5 19.500h14"/></svg>', ext: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5M19 5l-8 8M10 6H6a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-4"/></svg>', reg: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>' };
  const aide = (k, x) => `<details class="q"><summary aria-label="${esc(T('ge_pourquoi'))}">?</summary><p>${esc(T(k, x))}</p></details>`;
  const bloc = (titre, corps, { droite = '', attrs = '' } = {}) => `<section class="b" ${attrs}><header><h2>${esc(titre)}</h2>${droite}</header>${corps}</section>`;
  const bt = (k, attrs = '', ic = '', x) => `<button type="button" class="bt" ${attrs}>${ic}${esc(T(k, x))}</button>`;
  const lien = (q, k, p = true) => `<a class="bt${p ? ' p' : ''}" href="https://vrm.center/?tab=${q}" target="_blank" rel="noopener" data-ge-app="${esc(q)}">${esc(T(k))}${IC.ext}</a>`;
  const kv = (l) => `<div class="k">${l.map(([k, v, a]) => `<div${a ? ` data-ge-v="${a}"` : ''}><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>`;

  // ── L'ÉTAT DU PANNEAU ────────────────────────────────────────────────────
  const S = { d: undefined, at: 0, enVol: false, an: 0, ym: '', m: {}, choix: '', dit: '', geste: '' };
  let O = { rendre() {}, demander(_m, cb) { cb(null); } };
  function lire(force) {
    if (S.enVol || (!force && S.d !== undefined && Date.now() - S.at < 60000)) return;
    S.enVol = true; S.at = Date.now();
    O.demander({ action: 'gestionLire', quoi: 'compta' }, (r) => { S.enVol = false; S.d = r && r.ok ? r : null; S.m = r && r.ok ? S.m : {}; O.rendre(); });
  }
  const pubDe = () => { const p = S.d && S.d.pub; return p ? { ...p, m: S.m } : null; };
  // Le détail d'un mois, lu à la demande (sa part de la ligne seulement) ; null = pas lu.
  function lireMois(yms, suite) {
    const manque = yms.filter((ym) => S.m[G.cleMois(ym)] === undefined); if (!manque.length) { if (suite) suite(); return true; }
    if (!(S.d && S.d.pub)) { for (const ym of manque) S.m[G.cleMois(ym)] = null; if (suite) suite(); return true; }
    O.demander({ action: 'gestionLire', quoi: 'mois', mois: manque }, (r) => { for (const ym of manque) S.m[G.cleMois(ym)] = r && r.ok && r.m ? (r.m[G.cleMois(ym)] || { d: [], r: [] }) : null; O.rendre(); if (suite) suite(); });
    return false;
  }

  // ── COMPTABILITÉ ─────────────────────────────────────────────────────────
  const REG = ['micro', 'particulier', 'societe', 'marge'];
  function reglage(c) {
    const quoi = c.regime == null || S.choix === 'regime' ? 'regime' : 'rythme';
    if (quoi === 'regime') return `<div class="rg" role="group" aria-label="${esc(T('ge_statut_q'))}" data-ge-choix="regime">${REG.map((r) => `<button type="button" class="bt" data-ge-regime="${r}" aria-pressed="${c.regime === r}"${c.regime === r ? ' data-plein' : ''}>${esc(T('ge_reg_' + r))}</button>`).join('')}</div>`;
    return `<div class="rg" role="group" aria-label="${esc(T('ge_rythme_q'))}" data-ge-choix="rythme">${['mensuel', 'trimestriel'].map((r) => `<button type="button" class="bt" data-ge-rythme="${r}" aria-pressed="${c.rythme === r}"${c.rythme === r ? ' data-plein' : ''}>${esc(T('ge_ry_' + r))}</button>`).join('')}</div>`;
  }
  const REFUS = { 'pas-lu': 'ge_r_lu', incomplet: 'ge_r_incomplet', vieux: 'ge_r_vieux', detail: 'ge_r_vieux', precompte: 'ge_r_precompte', 'pas-fini': 'ge_r_fini' };
  const dit = () => (S.dit ? `<p class="gris" role="status" data-ge-dit="${esc(S.dit)}">${esc(T(REFUS[S.dit] || 'ge_r_ecrit'))}</p>` : '');
  function aDeclarer(c) {
    const p = c.prevision, regler = c.regime != null ? `<button type="button" class="bt p" data-ge-regler aria-expanded="${!!S.choix}">${IC.reg}${esc(T('ge_reg_' + c.regime))}${c.micro && c.rythme ? ' · ' + esc(T('ge_ry_' + c.rythme)) : ''}</button>` : '';
    const tete = (t) => ({ droite: regler, attrs: `data-ge-bloc="declarer" data-ge-etat="${esc(p.etat)}"`, titre: t });
    const B = (t, corps) => { const x = tete(t); return bloc(x.titre, corps, x); };
    if (S.choix) return B(T(S.choix === 'regime' ? 'ge_statut_q' : 'ge_rythme_q'), reglage(c) + (S.choix === 'regime' && c.micro ? `<div class="rg"><button type="button" class="bt p" data-ge-vers-rythme>${esc(T('ge_rythme_q'))}</button></div>` : '') + dit());
    if (p.etat === 'statut') return B(T('ge_statut_q'), reglage(c) + dit());
    if (p.etat === 'rythme') return B(T('ge_rythme_q'), reglage(c) + dit());
    if (p.etat === 'horsMicro') { const m = c.mois.find((x) => x.courant) || c.mois[11]; return B(T('ge_recu_mois', { m: mois(m.ym) }), `<div class="gr" data-ge-ca>${esc(eur(m.ca))}</div><small>${esc(T('ge_hors_' + c.regime))}</small>`); }
    if (!p.mois) return B(T('ge_a_declarer'), `<div class="gr">—</div>`);
    const j = p.daysLeft, delai = j <= 0 ? T('ge_auj') : j === 1 ? T('ge_demain') : T('ge_jours', { n: nb(j) });
    const corps = `<div><small>${esc(T('ge_a_declarer'))}</small><div class="gr" data-ge-ca="${p.ca == null ? '' : p.ca}">${p.ca == null ? '—' : (p.partiel ? `<i>${esc(T('ge_au_moins', { v: '' }).trim())}</i>` : '') + esc(eur(p.ca))}</div></div>`
      + kv([[T('ge_cotis'), p.apayer == null ? '—' : '≈ ' + eur(p.apayer), 'cotis'], [T('ge_taux'), pct(p.taux != null ? p.taux : c.taux)], [T('ge_avant_le'), jour(p.dueDate) + ' · ' + delai, 'limite']])
      + `<div class="rg bas">${bt('ge_declare', `data-plein data-ge-declarer="${esc(p.mois.filter((m) => !p.declares.includes(m)).join(','))}"${p.enCours || p.ca == null || S.geste ? ' disabled' : ''}`, IC.ok)}${p.enCours ? `<small>${esc(T('ge_des_le', { d: jour(new Date(p.periodEnd).getTime() + 864e5) }))}</small>` : ''}</div>` + dit();
    return B(periode(p.mois), corps);
  }
  function declarations(c) {
    const p = c.prevision, L = c.suivi && c.lu ? c.suivi.lignes.filter((l) => l.etat !== 'en_cours' && !(p.mois && l.yms[0] === p.mois[0] && l.etat === 'a_declarer')) : [];
    if (!L.length) return '';
    const A = c.suivi.annee, tot = A && A.n ? `<small>${esc(T('ge_declare_an', { a: A.annee, v: eur(A.ca) }))}</small>` : '';
    return bloc(T('ge_declarations'), `<ul class="li">${L.slice(0, 5).map((l) => `<li data-ge-periode="${esc(l.yms[0])}" data-ge-etat="${l.etat}"><span><b>${esc(periode(l.yms))}</b><small>${esc(l.etat === 'declaree' ? eur(l.caDecl) : moins(eur(l.caCalc), l.partiel))}</small></span>${l.etat === 'declaree' ? `<span class="fait">${IC.ok}${esc(T('ge_fait'))}</span><button type="button" class="bt p" data-ge-annuler="${esc(l.yms.join(','))}"${S.geste ? ' disabled' : ''}>${esc(T('ge_annuler'))}</button>` : l.caCalc == null ? '<b>—</b>' : `<button type="button" class="bt p" data-ge-declarer="${esc(l.aNoter.join(','))}"${S.geste ? ' disabled' : ''}>${esc(T('ge_declare'))}</button>`}</li>`).join('')}</ul>`, { droite: tot, attrs: 'data-ge-bloc="declarations"' });
  }
  function annee(c) {
    const max = Math.max(1, ...c.mois.map((m) => m.ca || 0), ...(c.avant || []).map((m) => m.ca || 0)), h = (v) => (v > 0 ? Math.max(1.5, v / max * 100) : 0);
    const cols = c.mois.map((m, i) => { const a = c.avant && c.avant[i], bulle = [mois(m.ym) + ' : ' + moins(eur(m.ca), m.partiel && m.ca != null), a ? mois(a.ym) + ' : ' + eur(a.ca) : '', m.declare ? T('ge_fait') : ''].filter(Boolean).join('\n');
      return `<button type="button" data-ge-mois="${m.ym}" data-ge-ca="${m.ca == null ? '' : m.ca}" aria-pressed="${S.ym === m.ym}"${m.partiel && m.ca != null ? ' data-min' : ''}${m.futur ? ' disabled' : ''} data-tip="${esc(bulle)}" aria-label="${esc(bulle.replace(/\n/g, ', '))}"><span class="v">${m.futur ? '' : esc(eur0(m.ca))}</span><span class="c">${a && a.ca != null ? `<i class="a" style="height:${h(a.ca)}%"></i>` : ''}<i style="height:${h(m.ca)}%"></i></span><span class="m">${esc(court(m.ym))}</span><span class="e">${m.declare ? IC.ok : ''}</span></button>`; }).join('');
    const t = c.total, droite = `${c.annees.length > 1 ? `<div class="sg" role="group" aria-label="${esc(T('ge_annee'))}">${c.annees.slice(0, 3).map((y) => `<button type="button" data-ge-an="${y}" aria-pressed="${y === c.annee}">${y}</button>`).join('')}</div>` : ''}`;
    const leg = `<div class="lg"><span><i></i>${c.annee}</span>${c.avant ? `<span><i class="a"></i>${c.annee - 1}${c.totalAvant ? ' · ' + esc(moins(eur0(c.totalAvant.ca), c.totalAvant.partiel)) : ''}</span>` : ''}${c.mois.some((m) => m.partiel && m.ca != null) ? `<span><i class="h"></i>${esc(T('ge_leg_min'))}</span>` : ''}${c.mois.some((m) => m.declare) ? `<span class="fait">${IC.ok}${esc(T('ge_fait'))}</span>` : ''}</div>`;
    return bloc(T('ge_recu_an', { a: c.annee }), `<div class="gr" data-ge-total="${t ? t.ca : ''}">${t ? (t.partiel ? `<i>${esc(T('ge_au_moins', { v: '' }).trim())}</i>` : '') + esc(eur(t.ca)) : '—'}</div><div class="an" role="group" aria-label="${esc(T('ge_recu_an', { a: c.annee }))}">${cols}</div>${leg}${S.ym && S.ym.startsWith(String(c.annee)) ? moisHtml(S.ym) : ''}`, { droite: droite + aide('ge_a_versement'), attrs: 'data-ge-bloc="annee"' });
  }
  let tousVentes = false;
  function moisHtml(ym) {
    const pret = lireMois([ym]), m = G.modeleMois({ main: S.d.main, pub: pubDe(), ext: S.d.ext, ym }), k = m.cascade, L = m.ventes, vus = L ? (tousVentes ? L : L.slice(0, 8)) : [];
    const lignes = !pret ? `<p class="gris" role="status">${esc(T('ge_lecture'))}</p>` : !L ? `<p class="gris">— ${esc(T('ge_detail_non'))}</p>` : !L.length ? `<p class="gris">${esc(T('ge_aucune'))}</p>`
      : `<table class="tb" data-ge-ventes="${L.length}"><thead><tr><th>${esc(T('ge_t_date'))}</th><th class="o">${esc(T('ge_t_num'))}</th><th>${esc(T('ge_t_article'))}</th><th class="n">${esc(T('ge_t_recu'))}</th><th class="n o">${esc(T('ge_t_achat'))}</th><th class="n">${esc(T('ge_t_reste'))}</th></tr></thead><tbody>${vus.map((v) => `<tr><td>${esc(String(v.dateCompte || '—').slice(0, 5))}</td><td class="o">${esc(v.num || '—')}</td><td class="ti">${esc(v.titre || v.reference || '—')}</td><td class="n">${esc(eur(v.montant))}</td><td class="n o">${esc(eur(v.achat))}</td><td class="n">${esc(eur(v.benefice))}</td></tr>`).join('')}</tbody></table>${L.length > 8 ? `<div class="rg"><button type="button" class="bt p" data-ge-tous>${esc(tousVentes ? T('ge_moins') : T('ge_voir_n', { n: nb(L.length) }))}</button></div>` : ''}`;
    return `<section class="b" data-ge-detail="${ym}"><header><h2>${esc(mois(ym))}</h2><button type="button" class="bt p" data-ge-csv="${ym}">${IC.tel}CSV</button></header>${kv([[T('ge_k_recu'), eur(m.ca), 'mois-ca'], [T('ge_k_ventes'), nb(m.n), 'mois-n'], [T('ge_k_achats'), k ? eur(k.achats) : '—'], [T('ge_k_frais'), k ? eur(k.frais) : '—'], [T('ge_cotis'), m.cotis == null ? '—' : '≈ ' + eur(m.cotis), 'mois-cotis'], [T('ge_k_reste'), k ? eur(k.reste) : '—', 'mois-reste']])}${lignes}</section>`;
  }
  function cascade(c) {
    const k = c.cascade, titre = T('ge_ce_qui_reste', { a: c.annee });
    if (!k) return bloc(titre, `<div class="gr">—</div><small>${esc(T(c.lu ? 'ge_c_non' : 'ge_pas_calcule'))}</small>`, { attrs: 'data-ge-bloc="cascade"' });
    const L = [['recu', T('ge_c_recu'), k.recu, nb(k.n) + ' ' + T('ge_ventes'), 0]]; if (k.sansPrix) L.push(['sans', T('ge_c_sans'), -k.sansPrix.ca, nb(k.sansPrix.n) + ' ' + T('ge_ventes')]);
    L.push(['achats', T('ge_c_achats'), k.achats == null ? null : -k.achats], ['frais', T('ge_c_frais'), k.frais == null ? null : -k.frais], ['charges', T('ge_c_charges'), -k.charges]); if (!k.sansCotis) L.push(['cotis', T('ge_c_cotis'), k.cotisations == null ? null : -k.cotisations, '≈ ' + pct(c.taux)]);
    let cum = 0; const seg = L.map(([r, , v]) => { const a = cum; if (v != null) cum += v; return [r, a, cum]; }), bas = Math.min(0, cum, ...seg.map((x) => x[2])), haut = Math.max(1, k.recu), P = (v) => (v - bas) / (haut - bas) * 100, z = P(0);
    const barre = (a, b) => `<span class="t" style="--z:${z.toFixed(2)}%" aria-hidden="true"><i style="left:${P(Math.min(a, b)).toFixed(2)}%;width:${Math.max(.4, Math.abs(P(a) - P(b))).toFixed(2)}%"></i></span>`;
    const ligne = ([r, t, v, s], i) => `<li data-r="${r}" data-ge-cts="${v == null ? '' : Math.round(v * 100)}"><span>${esc(t)}${s ? `<small>${esc(s)}</small>` : ''}</span>${barre(seg[i][1], seg[i][2])}<b>${v == null ? '—' : esc(eur(v))}</b></li>`;
    const couv = k.sansPrix ? `<a class="bt p" href="https://vrm.center/?tab=ventes" target="_blank" rel="noopener" data-ge-app="ventes">${esc(T('ge_prix_connus', { n: nb(k.connus), m: nb(k.n) }))}${IC.ext}</a>` : '';
    return bloc(titre, `<ul class="ca">${L.map(ligne).join('')}<li data-r="reste" data-ge-cts="${k.reste == null ? '' : Math.round(k.reste * 100)}"${k.reste < 0 ? ' data-perte' : ''}><span>${esc(T('ge_c_reste'))}${k.sansCotis && c.regime == null ? `<small>${esc(T('ge_hors_cotis'))}</small>` : ''}</span>${k.reste == null ? '<span></span>' : barre(0, k.reste)}<b>${esc(eur(k.reste))}</b></li></ul>`, { droite: couv + aide('ge_a_cascade'), attrs: 'data-ge-bloc="cascade"' });
  }
  const jauge = (t, v, max, p, k, s) => `<div class="j" data-ge-seuil="${k}"${p >= 80 ? ' data-pres' : ''} data-ge-pct="${fini(p) ? p : ''}"><div><span>${esc(t)}</span><b>${esc(pct(p))}</b></div><u aria-hidden="true"><i style="width:${Math.min(100, Math.max(p > 0 ? .8 : 0, p || 0))}%"></i></u><small>${esc(v)} / ${esc(max)}${s ? ' · ' + esc(s) : ''}</small></div>`;
  function seuils(c) {
    const s = c.seuils, D = c.dac7 ? c.dac7.L.filter((x) => x.etat === 'lu' && (x.n > 0 || x.plateforme === 'Vinted')) : [], L = [];
    if (s) { const v = moins(eur0(s.ca), s.partiel); L.push(jauge(T('ge_s_micro'), v, eur0(s.plafond.seuil), s.plafond.pct, 'micro', s.plafond.prorata ? T('ge_s_prorata') : ''), jauge(T('ge_s_tva'), v, eur0(s.tva.seuil), s.tva.pct, 'tva', s.tva.prorata ? T('ge_s_prorata') : '')); }
    for (const x of D) { const pn = x.n / c.dac7.ventes * 100, pc = x.centimes / c.dac7.centimes * 100, p = Math.round(Math.max(pn, pc) * 10) / 10; L.push(jauge('DAC7 · ' + x.plateforme, T('ge_n_ventes', { n: nb(x.n) }) + ' · ' + eur0(x.centimes / 100), T('ge_n_ventes', { n: nb(c.dac7.ventes) }) + ' · ' + eur0(c.dac7.centimes / 100), p, 'dac7', x.verdict === 'atteint' ? T('ge_s_transmis') : '')); }
    return bloc(T('ge_seuils', { a: new Date().getFullYear() }), L.length ? L.join('') : `<div class="gr">—</div><small>${esc(T('ge_pas_calcule'))}</small>`, { droite: aide('ge_a_seuils'), attrs: 'data-ge-bloc="seuils"' });
  }
  function sansDate(c) {
    const a = c.aDater; if (!a) return '';
    const l = a.ligne, p = l && l.total ? Math.round(l.faites / l.total * 1000) / 10 : null;
    return bloc(T('ge_sans_date'), `<div class="gr" data-ge-a-dater="${a.n}">${esc(nb(a.n))}</div>${p != null ? jauge(T('ge_datees'), nb(l.faites), nb(l.total), p, 'datees').replace(' data-pres', '') : ''}<small>${esc(l && l.heures ? T('ge_sans_date_geste', { h: nb(l.heures) }) : T('ge_sans_date_geste0'))}</small>`, { droite: aide('ge_a_sans_date'), attrs: 'data-ge-bloc="a-dater"' });
  }
  function documents(c) {
    const courant = c.mois.filter((m) => !m.futur && m.ca > 0).map((m) => m.ym), dern = S.ym && courant.includes(S.ym) ? S.ym : courant[courant.length - 1];
    const r = (t, s, b) => `<li><span><b>${esc(t)}</b>${s ? `<small>${esc(s)}</small>` : ''}</span>${b}</li>`, csv = (p) => `<button type="button" class="bt p" data-ge-csv="${p}"${S.geste === 'csv' + p ? ' disabled' : ''}>${IC.tel}CSV</button>`;
    return bloc(T('ge_documents'), `<ul class="li">${dern ? r(mois(dern), T('ge_d_ventes'), csv(dern)) : ''}${courant.length ? r(T('ge_annee') + ' ' + c.annee, T('ge_d_ventes'), csv(String(c.annee))) : ''}${r(T('ge_d_recap'), T('ge_d_recap_s'), lien('compta&cible=export', 'ge_ouvrir'))}${r(T('ge_d_factures'), '', lien('compta&vue=factures', 'ge_ouvrir'))}</ul>${S.dit === 'csv-non' ? `<p class="gris" role="status">— ${esc(T('ge_detail_non'))}</p>` : ''}`, { attrs: 'data-ge-bloc="documents"' });
  }
  function calculer() { return `<section class="b" data-ge-bloc="calculer"><header><h2>${esc(T('ge_calc_titre'))}</h2></header><p class="gris">${esc(T('ge_calc_dit'))}</p><div class="rg">${bt(S.geste === 'calcul' ? 'ge_calc_encours' : 'ge_calc', `data-plein data-ge-calculer${S.geste === 'calcul' ? ' disabled' : ''}`)}</div></section>`; }
  function comptabilite() {
    lire(false);
    if (S.d === undefined) return `<p class="gris" role="status">${esc(T('ge_lecture'))}</p>`;
    if (S.d === null) return bloc(T('pg9_comptabilite'), `<div class="gr" data-ge-pas-lu>—</div><div class="rg"><button type="button" class="bt" data-ge-relire>${esc(T('ge_relire'))}</button></div>`);
    const c = G.modeleCompta({ main: S.d.main, pub: pubDe(), ext: S.d.ext, annee: S.an || null });
    const D = declarations(c), A = sansDate(c);
    return (c.lu ? '' : calculer()) + (D ? `<div class="d2">${aDeclarer(c)}${D}</div>` : aDeclarer(c)) + annee(c) + `<div class="d2 l">${cascade(c)}${seuils(c)}</div>` + (A ? `<div class="d2">${A}${documents(c)}</div>` : documents(c));
  }

  // ── LES GESTES ───────────────────────────────────────────────────────────
  function fichier(nom, texte) { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([texte], { type: 'text/csv;charset=utf-8' })); a.href = u; a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
  function geste(m, cle, suite) {
    if (S.geste) return; S.geste = cle; S.dit = ''; O.rendre();
    O.demander(m, (r) => { S.geste = ''; if (r && r.ok) { if (r.ext) S.d = { ...S.d, ext: r.ext }; if (suite) suite(r); } else S.dit = (r && r.code) || 'ecrit'; O.rendre(); });
  }
  const mdeN = (p) => (/^\d{4}$/.test(p) ? Array.from({ length: 12 }, (_, i) => `${p}-${String(i + 1).padStart(2, '0')}`) : [p]);
  function brancher(R) {
    const s = (q, f) => R.querySelectorAll(q).forEach((b) => b.addEventListener('click', (ev) => f(b, ev))), a = (b, k) => b.getAttribute('data-ge-' + k);
    s('[data-ge-relire]', () => { S.d = undefined; lire(true); O.rendre(); });
    s('[data-ge-an]', (b) => { S.an = Number(a(b, 'an')); S.ym = ''; O.rendre(); });
    s('[data-ge-mois]', (b) => { S.ym = S.ym === a(b, 'mois') ? '' : a(b, 'mois'); tousVentes = false; O.rendre(); });
    s('[data-ge-tous]', () => { tousVentes = !tousVentes; O.rendre(); });
    s('[data-ge-regler]', () => { S.choix = S.choix ? '' : 'regime'; O.rendre(); }); s('[data-ge-vers-rythme]', () => { S.choix = 'rythme'; O.rendre(); });
    s('[data-ge-regime]', (b) => geste({ action: 'gestionPoser', reglage: { cle: 'vinted_regime', v: a(b, 'regime') } }, 'reglage', () => { S.choix = ''; }));
    s('[data-ge-rythme]', (b) => geste({ action: 'gestionPoser', reglage: { cle: 'vinted_urssaf_freq', v: a(b, 'rythme') } }, 'reglage', () => { S.choix = ''; }));
    s('[data-ge-declarer]', (b) => { const yms = a(b, 'declarer').split(',').filter(Boolean); lireMois(yms, () => { const n = G.noterDeclares({ main: S.d.main, pub: pubDe(), ext: S.d.ext, mois: yms }); if (!n.ok) { S.dit = n.code; O.rendre(); return; } geste({ action: 'gestionPoser', declare: n.declare }, 'declare'); }); });
    s('[data-ge-annuler]', (b) => geste({ action: 'gestionPoser', annuler: a(b, 'annuler').split(',').filter(Boolean) }, 'annuler'));
    s('[data-ge-csv]', (b) => { const p = a(b, 'csv'); S.dit = ''; lireMois(mdeN(p), () => { const x = G.exporter({ main: S.d.main, pub: pubDe(), ext: S.d.ext, periode: p }); if (x) fichier(x.nom, x.csv); else { S.dit = 'csv-non'; O.rendre(); } }); });
    s('[data-ge-calculer]', () => geste({ action: 'gestionCalculer' }, 'calcul', () => { S.d = undefined; S.at = 0; lire(true); }));
    const tip = R.querySelector('.ge9 .tip'); if (tip) R.querySelectorAll('.ge9 [data-tip]').forEach((x) => { x.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'touch') return; tip.textContent = x.getAttribute('data-tip'); tip.hidden = false; const w = tip.offsetWidth, W = innerWidth; tip.style.left = Math.max(8, Math.min(W - w - 8, ev.clientX + 14)) + 'px'; tip.style.top = Math.max(8, ev.clientY - tip.offsetHeight - 12) + 'px'; }); x.addEventListener('pointerleave', () => { tip.hidden = true; }); });
  }
  const PAGES = { comptabilite };
  function page(k, o) { if (o) O = o; return PAGES[k] ? `<style data-vrm-gestion-css>${CSS}</style><section class="ge9" data-pg9="${k}" data-ge9="${k}">${PAGES[k]()}<div class="tip" hidden></div></section>` : ''; }
  globalThis.VRM_GESTION = Object.freeze({ page, brancher, a: (k) => !!PAGES[k], oublier: () => { S.d = undefined; S.at = 0; S.m = {}; } });
})();
