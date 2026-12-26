// ════════════════════════════════════════════════════════════════════════════
//  « PARRAINAGE » — UNE PAGE DU PANNEAU, OUVERTE À TOUTES LES OFFRES (26 déc. — Julien : « même ceux qui ont 9,99 peuvent faire du
//  parrainage »). Son lien (copier, partager), ses gains, ses filleuls, comment il touche ses 20 %, le retrait dès le seuil. Les
//  nombres sont CEUX DU SERVEUR (la route de l'app, lue par le fond) ; pas lu ⇒ « — ». Jamais l'identité d'un filleul : un rang, ou
//  le prénom QU'IL a choisi de montrer. Textes : vrm-ui.js, clés `pa9_*`, 5 langues.
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (globalThis.VRM_PARRAINAGE) return;
  const U = globalThis.VRM_UI; if (!U) return; const T = (k, x) => U.T(k, x), esc = U.esc;
  const CSS = `
  .pa9 { --fo-f: color-mix(in srgb, var(--n-encre) 12%, transparent); --fo-f2: color-mix(in srgb, var(--n-encre) 22%, transparent); --fo-2: color-mix(in srgb, var(--n-encre) 7%, transparent); display: flex; flex-direction: column; gap: 14px; padding: 18px 16px 28px; max-width: 980px; font: 400 14px/20px var(--n-police, system-ui); color: var(--n-encre); } .pa9 * { box-sizing: border-box; } .pa9 :is(p, h2, ul) { margin: 0; padding: 0; } .pa9 h2 { font: 600 15px/22px var(--n-police, system-ui); }
  .pa9-b { border: 1px solid var(--fo-f); border-radius: 8px; padding: 16px; display: flex; flex-direction: column; gap: 12px; } .pa9-b > p { color: var(--n-encre-2); }
  .pa9-l { display: flex; flex-wrap: wrap; gap: 8px; } .pa9-l output { flex: 1 1 260px; min-width: 0; min-height: 44px; padding: 11px 12px; border: 1px solid var(--fo-f2); border-radius: 6px; font: 500 14px/20px var(--n-police, system-ui); overflow-wrap: anywhere; }
  .pa9 .pa9-bt { min-height: 44px; padding: 0 16px; border: 1px solid var(--fo-f2); border-radius: 6px; background: transparent; color: var(--n-encre); font: 500 13.5px/20px var(--n-police, system-ui); cursor: pointer; } .pa9 .pa9-bt:hover { background: var(--fo-2); } .pa9 .pa9-bt:disabled { opacity: .5; cursor: default; } .pa9 .pa9-pl { background: var(--n-encre); border-color: var(--n-encre); color: var(--n-fond); font-weight: 600; } .pa9 .pa9-bt[aria-pressed="true"] { border-color: var(--vif); color: var(--vif); box-shadow: inset 0 0 0 1px var(--vif); }
  .pa9-n { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); border: 1px solid var(--fo-f); border-radius: 8px; overflow: hidden; } .pa9-n > div { padding: 14px 16px; box-shadow: 1px 0 0 var(--fo-f), 0 1px 0 var(--fo-f); display: flex; flex-direction: column; gap: 4px; } .pa9-n span { color: var(--n-encre-2); font: 400 13px/18px var(--n-police, system-ui); } .pa9-n b { font: 600 22px/28px var(--n-police, system-ui); font-variant-numeric: tabular-nums; }
  .pa9-f { list-style: none; } .pa9-f li { display: flex; align-items: center; gap: 12px; min-height: 52px; border-top: 1px solid var(--fo-f); } .pa9-f li:first-child { border-top: 0; } .pa9-f span { flex: 1; min-width: 0; display: flex; flex-direction: column; } .pa9-f small { color: var(--n-encre-2); font: 400 12.5px/17px var(--n-police, system-ui); } .pa9-f b { font-weight: 600; } .pa9-f > li > b { font-variant-numeric: tabular-nums; }`;
  const LOC = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' };
  const euros = (c) => (Number.isFinite(c) && c !== null ? (c / 100).toLocaleString(LOC[U.langue()] || 'fr-FR', { style: 'currency', currency: 'EUR' }) : '—');
  const nb = (n) => (Number.isFinite(n) && n !== null ? String(n) : '—');
  const jour = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(d + 'T12:00:00Z').toLocaleDateString(LOC[U.langue()] || 'fr-FR', { day: 'numeric', month: 'short' }) : '');
  const ETATS = ['inscrit', 'essai', 'paie', 'arrete', 'rembourse', 'refuse'];
  function creer({ demander, rendre }) {
    let p, copie = '', choix = '', dit = '', demande = false, at = 0;
    const dem = (m, cb) => demander(Object.assign({ from: 'vrm-badge' }, m), cb);
    function charger(force) { if (!force && (p !== undefined || at)) return; at = Date.now(); p = undefined; dem({ action: 'parrainageEtat' }, (r) => { p = r && r.ok ? r : r && r.code === 'pas-connecte' ? { connecte: false } : null; rendre(); }); }
    const texte = () => T('pa9_message', { r: p.regle && p.regle.remise != null ? p.regle.remise : '—' });
    function html() {
      charger(false); let c;
      if (p === undefined) c = `<p role="status">${esc(T('fo9_lecture'))}</p>`;
      else if (p === null) c = `<div class="pa9-b" data-pa9-etat="pas-su"><p role="status">${esc(T('pa9_pas_su'))}</p><div class="pa9-l"><button type="button" class="pa9-bt" data-pa9-relire>${esc(T('vc9_reessayer'))}</button></div></div>`;
      else if (p.connecte === false) c = `<div class="pa9-b"><p>${esc(T('vc9_connecte'))}</p></div>`;
      else if (!p.installe) c = `<div class="pa9-b" data-pa9-etat="ferme"><p>${esc(T('pa9_ferme'))}</p></div>`;
      else {
        const r = p.regle || {}, seuil = euros(r.seuilCentimes), pret = p.mode === 'virement' && p.retraitPret;
        const lien = `<section class="pa9-b" data-pa9-bloc="lien"><h2>${esc(r.pourcent != null && r.remise != null ? T('pa9_titre', { p: r.pourcent }) : T('of8_mon_lien'))}</h2>${r.remise != null ? `<p>${esc(T('pa9_regle', { r: r.remise }))}</p>` : ''}${p.ouvert ? '' : `<p role="status">${esc(T('pa9_ferme'))}</p>`}<div class="pa9-l"><output data-pa9-lien>${esc(p.lien ? p.lien.replace(/^https:\/\//, '') : '—')}</output>${p.lien ? `<button type="button" class="pa9-bt pa9-pl" data-pa9-copier>${esc(T(copie === 'lien' ? 'of8_copie' : 'of8_copier'))}</button><button type="button" class="pa9-bt" data-pa9-partager>${esc(T(copie === 'texte' ? 'pa9_texte_copie' : 'pa9_partager'))}</button>` : ''}</div></section>`;
        const n = [['pa9_total', euros(p.totalCentimes)], ['pa9_mois', euros(p.moisCentimes)], ['pa9_attente', euros(p.attenteCentimes)], ['pa9_inscrits', nb(p.inscrits)], ['pa9_payants', nb(p.payants)]];
        const gains = `<div class="pa9-n" data-pa9-bloc="gains">${n.map(([k, v]) => `<div data-pa9-n="${k}"><span>${esc(T(k))}</span><b>${esc(v)}</b></div>`).join('')}</div>`;
        const regl = p.mode ? `<section class="pa9-b" data-pa9-bloc="retrait"><h2>${esc(T('pa9_toucher'))}</h2><div class="pa9-l" role="group" aria-label="${esc(T('pa9_toucher'))}">${['credit', 'virement'].map((m) => `<button type="button" class="pa9-bt" data-pa9-mode="${m}" aria-pressed="${p.mode === m}"${choix || (m === 'credit' && p.abonne === false) ? ' disabled' : ''}>${esc(T('pa9_m_' + m))}</button>`).join('')}</div><p>${esc(p.mode === 'credit' ? T('pa9_credit') : T('pa9_virement', { s: seuil, v: euros(p.aVerserCentimes) }))}</p>${p.mode === 'virement' ? (demande ? `<p role="status" data-pa9-retrait="demande">${esc(T('pa9_demande'))}</p>` : `<div class="pa9-l"><button type="button" class="pa9-bt${pret ? ' pa9-pl' : ''}" data-pa9-retirer${pret ? '' : ' disabled'}>${esc(T('pa9_retirer', { s: seuil }))}</button></div>`) : ''}${dit ? `<p role="status">${esc(dit)}</p>` : ''}</section>` : '';
        const l = p.filleuls, fil = `<section class="pa9-b" data-pa9-bloc="filleuls" data-n="${l ? l.length : ''}"><h2>${esc(T('pa9_filleuls'))}</h2>${!l ? `<p>${esc(T('pa9_pas_su'))}</p>` : !l.length ? `<p>${esc(T('pa9_aucun'))}</p>` : `<ul class="pa9-f">${l.map((f) => `<li><span><b>${esc(f.nom || T('pa9_filleul', { n: nb(f.rang) }))}</b><small>${esc([ETATS.includes(f.etat) ? T('pa9_e_' + f.etat) : '—', jour(f.inscritLe) ? T('pa9_le', { d: jour(f.inscritLe) }) : ''].filter(Boolean).join(' · '))}</small></span><b>${esc(euros(f.gagneCentimes))}</b></li>`).join('')}</ul>`}</section>`;
        c = lien + gains + regl + fil;
      }
      return `<style data-vrm-parrainage-css>${CSS}</style><section class="pa9" data-pa9="${p ? 'lu' : p === null ? 'pas-su' : 'lecture'}">${c}</section>`;
    }
    const copier = (t, k) => { const fin = () => { copie = k; rendre(); setTimeout(() => { copie = ''; rendre(); }, 1800); }; try { navigator.clipboard.writeText(t).then(fin, () => {}); } catch (_) {} };
    function lier(R) {
      const E = R.querySelector('[data-pa9]'); if (!E || E.__lie) return; E.__lie = true; const on = (s, f) => { const b = E.querySelector(s); if (b) b.addEventListener('click', () => f(b)); };
      on('[data-pa9-relire]', () => { charger(true); rendre(); }); on('[data-pa9-copier]', () => copier(p.lien, 'lien'));
      on('[data-pa9-partager]', () => { const d = { text: texte(), url: p.lien }; if (navigator.share) navigator.share(d).catch(() => {}); else copier(d.text + ' ' + d.url, 'texte'); });
      on('[data-pa9-retirer]', () => { demande = true; rendre(); });   // la demande EST l'état « à verser », déjà dans la liste du serveur (règle de l'app) : rien d'autre n'est écrit
      E.querySelectorAll('[data-pa9-mode]').forEach((b) => b.addEventListener('click', () => { const m = b.getAttribute('data-pa9-mode'); if (choix || p.mode === m) return; choix = m; dit = ''; rendre(); dem({ action: 'parrainageChoix', mode: m }, (r) => { choix = ''; if (r && r.ok) { p.mode = r.mode; charger(true); } else dit = T(r && r.code === 'pas-abonne' ? 'pa9_sans_abo' : 'vc9_ko'); rendre(); }); }));
    }
    return { html, lier };
  }
  globalThis.VRM_PARRAINAGE = Object.freeze({ creer });
})();
