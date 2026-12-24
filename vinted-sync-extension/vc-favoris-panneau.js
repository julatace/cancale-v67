// ════════════════════════════════════════════════════════════════════════════
//  vc-favoris-panneau.js — LE PANNEAU « VESTIAIRE · J'AIME » (5.459, 28 nov.)
//
//  Julien (28 nov.) : « fais-le toi-même dans l'extension », « fais pareil que pour Vinted ». Le tableau des
//  personnes qui ont AIMÉ les articles du compte de l'onglet vestiairecollective.com, au même style que le
//  tableau Favoris de Vinted (mêmes classes de vrm-ui.js : table6, tr6, case5, fav6-bas, conf5…) : photo,
//  article, acheteur, date du j'aime, état ; cases ; « Envoyer à N » ⇒ récapitulatif ⇒ « Confirmer l'envoi » ;
//  progression, « Tout arrêter », la raison sur chaque rangée. Rien ne part sans SON clic puis SA confirmation.
//  Ce fichier ne fait AUCUNE requête : il parle au fond (`vcFav*`, background.js) qui juge tout (compte de
//  l'onglet, liste lue < 30 min, plafonds) ; vrm-badge.js l'appelle depuis l'onglet Favoris sur Vestiaire.
//  Il ne touche à rien de Vinted.
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (globalThis.VRM_VC_FAV) return;
  // 10 déc. : des boutons v4 (pilule, une ligne, 44 px), jamais un libellé plié dans un rond.
  const BTN10 = 'white-space:nowrap;border-radius:999px;min-height:44px;padding:0 16px;flex:0 0 auto;width:auto';
  const T = (k, v) => (globalThis.VRM_UI ? globalThis.VRM_UI.T(k, v) : k);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const COLS = ['prix', 'acheteur', 'date', 'etat'];
  const W = { prix: '120px', acheteur: '150px', date: '116px', etat: '230px' };
  const GROUPE = { nouveau: 'nouveaux', envoye: 'envoyes' };
  const ETATS = { nouveau: 'vf_e_nouveau', envoye: 'vf_e_envoye', deja: 'vf_e_deja', bloque: 'vf_e_bloque', incertain: 'vf_e_incertain', 'pas-en-vente': 'vf_e_pas_en_vente', exclu: 'vf_e_exclu', 'exclus-pas-su': 'vf_e_exclus_pas_su', 'prix-pas-lu': 'vf_e_prix_pas_lu', 'sans-offre': 'vf_e_sans_offre', arret: 'vf_e_arret', encours: 'vf_e_encours' };
  const AMBRE = new Set(['nouveau', 'incertain', 'encours']);
  const ERR = { vide: 'vf_err_vide', long: 'vf_err_long', variable: 'vf_err_variable', accolade: 'vf_err_accolade', offre: 'vf_err_offre' };
  let ctx = null, liste, sel = new Set(), filtre = 'tous', confirme = false, ouvert = false, brouillon = null, info = null, enVol = false, sonde = null, dernierFin = '';
  const branches = new WeakSet();
  const demander = (action, extra) => new Promise((res) => {
    try { chrome.runtime.sendMessage(Object.assign({ from: 'vrm-badge', action }, extra || {}), (r) => { try { void chrome.runtime.lastError; } catch (_) {} res(r || { ok: false, code: 'muet' }); }); } catch (_) { res({ ok: false, code: 'muet' }); }
  });
  const rendre = () => { try { if (ctx && typeof ctx.rendre === 'function') ctx.rendre(); } catch (_) {} };
  function charger() {
    if (liste && liste.charge) return;
    liste = Object.assign({}, liste && liste.data ? { data: liste.data } : {}, { charge: true });
    demander('vcFavListe').then((r) => {
      liste = r && r.ok ? { data: r } : { raison: (r && r.raison) || T('vf_pas_su') };
      if (r && r.ok) { const ok = new Set(r.rangees.filter((x) => x.cochable).map((x) => x.cle)); sel = new Set([...sel].filter((c) => ok.has(c))); if (!brouillon) brouillon = copieReglages(r.reglages); }
      suivre(); rendre();
    });
  }
  // 5.711 (19 déc., Julien : « ça ne propose même pas de message ») : rien d'écrit par lui ⇒ le message proposé dans SA langue.
  const copieReglages = (g) => { const def = !!(g && g.defaut === true) && T('vf_defaut') !== 'vf_defaut'; return { versions: def ? [T('vf_defaut')] : (g && Array.isArray(g.versions) ? g.versions : []).slice(), offrePct: g && g.offrePct != null ? String(g.offrePct) : '', rythme: g && g.rythme === 'prudent' ? 'prudent' : 'normal' }; };
  const memeReglages = (b, g) => { const c = copieReglages(g); return !!b && !!g && JSON.stringify(b.versions) === JSON.stringify((g.versions || []).slice()) && b.offrePct === c.offrePct && b.rythme === c.rythme; };
  // Le texte qui partira pour CETTE personne (la même règle que le fond, `remplirVcFav`).
  const remplir = (t, x) => String(t || '').split('{pseudo}').join(x.pseudo || '').split('{article}').join(x.titre || '').split('{prix}').join(x.prix != null ? String(x.prix).replace('.', ',') + ' €' : '').replace(/\s+([,!?.])/g, '$1').replace(/ {2,}/g, ' ').trim();
  // Pendant un envoi : l'état relu toutes les 2 s (rien d'autre) ; à la fin, la liste relue une fois.
  function suivre() {
    const e = liste && liste.data && liste.data.envoi;
    const actif = !!(e && !e.fin && (e.reste > 0 || e.enCours));
    if (!actif || sonde) return;
    sonde = setTimeout(async () => {
      sonde = null;
      const r = await demander('vcFavEtat');
      if (r && r.ok && liste && liste.data) {
        liste.data.envoi = r.envoi;
        if (r.envoi && r.envoi.fin && r.envoi.fin !== dernierFin) { dernierFin = r.envoi.fin; liste = { data: liste.data }; liste.charge = false; charger(); return; }
      }
      suivre(); rendre();
    }, 2000);
  }
  const euros = (v) => (v == null ? '—' : Number(v).toLocaleString('fr-FR', { minimumFractionDigits: Number(v) % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €');
  const date = (t) => { if (!t) return '—'; try { return new Date(Number(t)).toLocaleDateString([], { day: '2-digit', month: '2-digit' }) + ' · ' + new Date(Number(t)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch (_) { return '—'; } };
  const photo = (u) => (/^https:\/\/images\.vestiairecollective\.com\//.test(String(u || '')) ? `<img class="vig" src="${esc(u)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : '<span class="vig" aria-hidden="true"></span>');
  // 5.621 (12 déc., Julien : « tout le monde s'appelle “Un acheteur” ») : le pseudo lu sur SA page (cloche, conversation) ;
  //    pas encore lu ⇒ « Pseudo non lu », en gris (jamais un nom inventé). Rien de cela ne quitte ce navigateur.
  const quiVc = (x) => x.pseudo || T('vf_pseudo_non_lu');
  const quiHtml = (x) => (x.pseudo ? esc(x.pseudo) : `<span class="vf-gris" data-vf-sans-pseudo>${esc(T('vf_pseudo_non_lu'))}</span>`);
  // Une phrase visible (≤ 8 mots), le reste sous « Pourquoi ? » (règle « trop de texte », 23 nov.).
  const pourquoi = (texte, attr) => (texte ? `<details class="vf-pq" ${attr}><summary>${esc(T('f6_pourquoi'))}</summary><p>${esc(texte)}</p></details>` : '');
  const etiquette = (k) => `<span class="et6" data-statut="${esc(k)}"${AMBRE.has(k) ? ' data-ton="ambre"' : ''}>${esc(T(ETATS[k] || 'vf_e_arret'))}</span>`;
  function etatLigne(x, e) {
    if (e && e.enCours === x.cle && !e.fin) return { k: 'encours', raison: '' };
    const l = e && e.lignes && e.lignes[x.cle];
    if (l && l.etat && x.etat === 'nouveau' && ETATS[l.etat]) return { k: l.etat, raison: l.raison || '', court: l.court || '' };
    return { k: x.etat, raison: x.raison || (l && l.raison) || '' };
  }
  function reglagesHtml() {
    const b = brouillon || copieReglages(null);
    const err = info && info.erreur ? `<p class="note5 err6" role="alert" data-vf-erreur="${esc(info.erreur)}">${esc(T(ERR[info.erreur] || 'vf_err_variable'))}</p>` : '';
    const vers = b.versions.map((t, i) => `<div class="fp-v" data-vf-v="${i}"><div class="fp-vt"><b>${esc(T('vf_version_n', { n: i + 1 }))}</b><button type="button" class="rond6" data-vf-retirer="${i}" aria-label="${esc(T('vf_retirer', { n: i + 1 }))}" title="${esc(T('vf_retirer', { n: i + 1 }))}"${b.versions.length < 2 ? ' disabled' : ''}>×</button></div>`
      + `<textarea data-vf-texte="${i}" maxlength="1000" rows="3" aria-label="${esc(T('vf_version_n', { n: i + 1 }))}">${esc(t)}</textarea></div>`).join('');
    return `<section class="grp5 vf-reg" data-vf-reglages><h3>${esc(T('vf_reg_titre'))}</h3><p class="note5">${esc(T('vf_reg_note'))}</p>${vers}`
      + (b.versions.length < 8 ? `<button type="button" class="fp-ajout" data-vf-ajouter>+ ${esc(T('vf_ajouter'))}</button>` : '')
      + `<label class="champ6"><b>${esc(T('vf_offre'))}</b><span class="cd6-l"><input type="number" min="1" max="50" step="1" inputmode="numeric" data-vf-pct value="${esc(b.offrePct)}" aria-label="${esc(T('vf_offre'))}"> %</span><small>${esc(T('vf_offre_note'))}</small></label>`
      + `<div class="champ6"><b>${esc(T('vf_rythme'))}</b><div class="vu-seg seg6" role="group" aria-label="${esc(T('vf_rythme'))}"><button type="button" data-vf-rythme="normal" aria-pressed="${b.rythme !== 'prudent'}">${esc(T('vf_rythme_normal'))}</button><button type="button" data-vf-rythme="prudent" aria-pressed="${b.rythme === 'prudent'}">${esc(T('vf_rythme_prudent'))}</button></div></div>`
      + err + `<div class="outils"><button type="button" class="vu-btn vu-sec" data-vf-enregistrer${enVol ? ' disabled' : ''}>${esc(T('vf_enregistrer'))}</button><button type="button" class="vu-btn" data-vf-reg-fermer>${esc(T('ra_annuler'))}</button></div></section>`;
  }
  // 5.711 : LE MESSAGE PROPOSÉ, toujours à l'écran (comme les favoris Vinted) : le texte (éditable), l'offre facultative, et
  //    l'aperçu exact pour la personne choisie (ou la première). Modifié ⇒ enregistré au moment de « Confirmer l'envoi ».
  function messageHtml(d, lignes) {
    const b = brouillon || copieReglages(d.reglages);
    const x0 = (lignes.find((l) => sel.has(l.x.cle)) || lignes.find((l) => l.x.cochable) || lignes[0] || {}).x;
    const autres = b.versions.length > 1 ? `<small data-vf-msg-autres="${b.versions.length - 1}">${esc(b.versions.length - 1 === 1 ? T('vf_msg_autre_une') : T('vf_msg_autres', { n: b.versions.length - 1 }))}</small>` : '';
    const err = info && info.erreur ? `<p class="note5 err6" role="alert" data-vf-erreur="${esc(info.erreur)}">${esc(T(ERR[info.erreur] || 'vf_err_variable'))}</p>` : '';
    return `<section class="grp5 vf-msg" data-vf-msg-bloc><h3>${esc(T('vf_msg_titre'))}</h3>`
      + `<textarea data-vf-texte="0" data-vf-msg maxlength="1000" rows="3" aria-label="${esc(T('vf_msg_titre'))}">${esc(b.versions[0] || '')}</textarea>${autres}`
      + (x0 ? `<p class="note5" data-vf-apercu><b>${esc(T('vf_apercu', { qui: quiVc(x0) }))}</b> ${esc(remplir(b.versions[0], x0))}</p>` : '')
      + `<label class="champ6"><b>${esc(T('vf_offre'))}</b><span class="cd6-l"><input type="number" min="1" max="50" step="1" inputmode="numeric" data-vf-pct value="${esc(b.offrePct)}" aria-label="${esc(T('vf_offre'))}"> %</span><small>${esc(T('vf_offre_note'))}</small></label>${err}</section>`;
  }
  function envoiHtml(e) {
    if (!e) return '';
    const actif = !e.fin && (e.reste > 0 || e.enCours);
    const tete = T(actif ? 'vf_env_encours' : e.fin === 'fini' ? 'vf_env_fini' : 'vf_env_arrete', { f: e.faits, s: e.sautes, n: e.n });
    const prochain = actif && e.prochain && !e.enCours && Number(e.prochain) > Date.now() ? `<small data-vf-prochain>${esc(T('vf_env_prochain', { s: Math.ceil((Number(e.prochain) - Date.now()) / 1000) }))}</small>` : '';
    // 5.621 : arrêté ⇒ UNE phrase (« Envoi arrêté · 0 envoyé sur 3 »), la raison sous « Pourquoi ? », et le geste qu'elle demande
    //    en UN bouton qui le fait (« Recharger la page »).
    if (!actif && e.fin === 'arret') {
      const court = T(Number(e.faits) > 1 ? 'vf_env_arrete_courts' : 'vf_env_arrete_court', { f: Number(e.faits) || 0, n: e.n });
      return `<div class="conf5 fav6-envoi" role="status" data-vf-envoi="arret" data-vf-faits="${Number(e.faits) || 0}"><p><b data-vf-envoi-court>${esc(court)}</b></p>${pourquoi(e.raison, 'data-vf-envoi-raison')}`
        + (e.geste === 'recharger' ? `<div class="outils"><button type="button" class="vu-btn vu-sec" data-vf-recharger>${esc(T('vf_recharger'))}</button></div>` : '') + '</div>';
    }
    return `<div class="conf5 fav6-envoi" role="status" data-vf-envoi="${actif ? 'actif' : esc(e.fin || 'fini')}" data-vf-faits="${Number(e.faits) || 0}"><p><b>${esc(tete)}</b></p>${prochain}${pourquoi(e.raison, 'data-vf-envoi-raison')}`
      + (actif ? `<div class="outils"><button type="button" class="vu-btn vu-sec" data-vf-arreter>${esc(T('c_tout_arreter'))}</button></div>` : '') + '</div>';
  }
  function html(c) {
    ctx = c || ctx;
    if (ctx && ctx.racine && !branches.has(ctx.racine)) { branches.add(ctx.racine); brancher(ctx.racine); }
    if (liste === undefined) charger();
    if (!liste || (liste.charge && !liste.data)) return `<div class="val gris" role="status" data-vf="charge">${esc(T('vf_charge'))}</div>`;
    if (!liste.data) return `<div class="val gris" data-vf="pas-su">${esc(liste.raison)}</div><div class="outils"><button type="button" class="vu-btn vu-sec" data-vf-relire>${esc(T('vf_relire'))}</button></div>`;
    const d = liste.data, e = d.envoi;
    const actif = !!(e && !e.fin && (e.reste > 0 || e.enCours));
    // 10 déc. soir — l'iPhone (paquet Orion) : la liste LUE ; ni case, ni réglages, ni envoi (une série que iOS gèle) : depuis l'ordinateur.
    const tel = !!(globalThis.VRM_UI && globalThis.VRM_UI.telephone && globalThis.VRM_UI.telephone());
    const reg = d.reglages || {};
    const lignes = d.rangees.map((x) => ({ x, et: etatLigne(x, e) }));
    const n = { tous: lignes.length, nouveaux: 0, envoyes: 0, ignores: 0 };
    for (const l of lignes) n[GROUPE[l.et.k] || 'ignores']++;
    const vus = lignes.filter((l) => filtre === 'tous' || (GROUPE[l.et.k] || 'ignores') === filtre);
    const cochables = actif || tel ? [] : vus.filter((l) => l.x.cochable === true && l.et.k === 'nouveau');
    const tout = cochables.length > 0 && cochables.every((l) => sel.has(l.x.cle));
    const seg = (k, lib) => `<button type="button" data-vf-filtre="${k}" aria-pressed="${filtre === k}"><span>${esc(T(lib))}</span> <b data-n="${n[k]}">${n[k]}</b></button>`;
    const outils = `<div class="barre5 barre6 fav6-barre"><div class="vu-seg seg6" role="group" aria-label="${esc(T('vf_titre'))}">${seg('tous', 'f6_seg_tous')}${seg('nouveaux', 'f6_seg_nouveaux')}${seg('envoyes', 'f6_seg_envoyes')}${seg('ignores', 'vf_seg_ignores')}</div>`
      + `<button type="button" class="vu-btn vu-sec" style="${BTN10}" data-vf-relire${enVol || actif ? ' disabled' : ''}>${esc(T('vf_relire'))}</button>`
      + `<button type="button" class="vu-btn vu-sec" style="${BTN10}" data-vf-ouvrir-reglages aria-expanded="${ouvert}"${actif ? ' disabled' : ''}>${esc(T('f6_reglages'))}</button></div>`;
    // 10 déc. soir (Julien : « favoris Vestiaire : supprimer les trois paragraphes ») : aucune règle écrite avant la liste ;
    //    restent le manque qui demande un geste (exclus pas lus) et le résultat du dernier geste, une ligne chacun.
    // 5.711 : les j'aime sur des articles pas encore relus ne sont plus tus : dits, avec le geste qui les fait apparaître.
    const sansArt = Number(d.sansArticle) > 0 ? `<div class="note5 ambre6" data-vf-sans-article="${Number(d.sansArticle)}"><p>${esc(T('vf_sans_article', { n: Number(d.sansArticle) }))}</p><div class="outils"><button type="button" class="vu-btn vu-sec" style="${BTN10}" data-vf-annonces${enVol || actif ? ' disabled' : ''}>${esc(T('vf_relire_articles'))}</button></div></div>` : '';
    const notes = [sansArt, d.exclusPasSu ? `<p class="note5 ambre6" data-vf-exclus-pas-su>${esc(T('vf_exclus_pas_su'))}</p>` : '',
      info && info.texte ? `<p class="note5${info.ko ? ' err6' : ''}" role="status" data-vf-info="${info.ko ? 'ko' : 'ok'}">${esc(info.texte)}</p>` : ''].join('');
    const g = COLS.map((k) => W[k]).join(' ');
    const enTete = `<div class="tr6 th6r" style="--n6:${COLS.length};--g6:${g}">${cochables.length ? `<label class="case5"><input type="checkbox" data-vf-tout="${tout ? 'aucun' : 'tous'}"${tout ? ' checked' : ''} aria-label="${esc(T('f6_tout'))}" title="${esc(T('f6_tout'))}"></label>` : '<span></span>'}<span class="th6">${esc(T('c5_article'))}</span><span class="cels6">${COLS.map((k) => `<span class="th6" data-col="${k}">${esc(T(k === 'date' ? 'vf_c_date' : 'f6_c_' + k))}</span>`).join('')}</span><span></span></div>`;
    const ligne = ({ x, et }) => {
      const on = !actif && !tel && x.cochable === true && et.k === 'nouveau', coche = on && sel.has(x.cle), qui = quiVc(x);
      const cel = (k) => k === 'prix' ? `<b>${esc(euros(x.prix))}</b>` : k === 'acheteur' ? quiHtml(x) : k === 'date' ? esc(date(x.at)) : `${etiquette(et.k)}${et.court ? `<small class="rs6" data-vf-court="${esc(et.court)}">${esc(T('vf_court_' + et.court))}</small>` : ''}${pourquoi(et.raison, 'data-vf-raison')}`;
      return `<li data-vf-cle="${esc(x.cle)}" data-vf-etat="${esc(et.k)}"${coche ? ' data-coche' : ''}${on ? '' : ' data-vf-off'}><div class="tr6" style="--n6:${COLS.length};--g6:${g}">`
        + (on ? `<label class="case5"><input type="checkbox" data-vf-coche="${esc(x.cle)}"${coche ? ' checked' : ''} aria-label="${esc(T('fl_cocher', { qui }))}"></label>` : '<span class="case5" aria-hidden="true"></span>')
        + `<span class="art6">${photo(x.photo)}<span class="ti">${esc(x.titre || T('fl_article'))}</span></span>`
        + `<span class="cels6">${COLS.map((k) => `<span class="cel6" data-col="${k}"><i class="lc5">${esc(T(k === 'date' ? 'vf_c_date' : 'f6_c_' + k))}</i>${cel(k)}</span>`).join('')}</span><span></span></div></li>`;
    };
    const table = vus.length ? `<div class="table6 fav6-table" data-vf-table="${vus.length}">${enTete}<ul class="rangs" data-vf-liste="${vus.length}">${vus.slice(0, 400).map(ligne).join('')}</ul></div>`
      : `<div class="val gris vide6" data-vf-vide>${esc(T(d.total ? 'vf_vide_filtre' : Number(d.sansArticle) > 0 ? 'vf_vide_articles' : 'vf_vide'))}</div>`;
    const k = [...sel].length;
    // 5.598 (10 déc., Julien : « j'appuie sur Envoyer et ça fait rien ») : la question s'écrivait SOUS la liste (des dizaines de
    //    J'aime ⇒ hors de l'écran) pendant que la barre collée disparaissait. Elle prend la place de la barre, collée en bas,
    //    toujours à l'écran (banc favoris-envoyer-visible) ; rien ne part toujours avant « Confirmer l'envoi ».
    const bb = brouillon || copieReglages(reg);
    const x1 = (lignes.find((l) => sel.has(l.x.cle)) || {}).x;
    const apercuConf = x1 ? `<p class="note5" data-vf-conf-message><b>${esc(T('vf_apercu', { qui: quiVc(x1) }))}</b> ${esc(remplir(bb.versions[0], x1))}</p>` : '';
    const conf = confirme && k ? `<div class="fav6-bas vf6-conf-bas" data-vf-conf-bas style="flex-direction:column;align-items:stretch;padding:0"><div class="conf5" role="alertdialog" style="margin:0" data-vf-confirmer="${k}"><p><b>${esc(T(k === 1 ? 'vf_conf_q1' : 'vf_conf_q', { n: k }))}</b></p>${apercuConf}<p class="note5">${esc(T('vf_conf_detail', { v: (bb.versions || []).length, r: T(bb.rythme === 'prudent' ? 'vf_rythme_prudent' : 'vf_rythme_normal') }))}</p>${bb.offrePct !== '' ? `<p class="note5" data-vf-conf-offre>${esc(T('vf_offre_dite', { pct: bb.offrePct }))}</p>` : ''}<div class="outils"><button type="button" class="vu-btn vu-plein" data-vf-confirmer-oui${enVol ? ' disabled' : ''}>${esc(T('vf_confirmer'))}</button><button type="button" class="vu-btn" data-vf-confirmer-non>${esc(T('ra_annuler'))}</button></div></div></div>` : '';
    const bas = !actif && k > 0 && !confirme ? `<div class="fav6-bas" data-vf-bas><span class="fav6-bas-t"><b data-vf-coches="${k}" aria-live="polite">${esc(T(k === 1 ? 'vf_coche1' : 'vf_coches', { n: k }))}</b><small>${esc(T('vf_bas_note'))}</small></span><button type="button" class="vu-btn vu-sec" data-vf-tout="aucun">${esc(T('fl_rien'))}</button><button type="button" class="vu-btn vu-plein" data-vf-envoyer${enVol ? ' disabled' : ''}>${esc(T(k === 1 ? 'vf_envoyer1' : 'vf_envoyer', { n: k }))}</button></div>` : '';
    if (tel) return `<div class="fav6 vf6" data-vf="liste" data-vf-tel data-vf-compte="${esc(d.compte)}">${envoiHtml(e)}<div class="tel10-ordi" data-tel10-ordi><span>${esc(T('t10_ordi'))}</span></div><div class="barre5 barre6 fav6-barre"><div class="vu-seg seg6" role="group" aria-label="${esc(T('vf_titre'))}">${seg('tous', 'f6_seg_tous')}${seg('nouveaux', 'f6_seg_nouveaux')}${seg('envoyes', 'f6_seg_envoyes')}${seg('ignores', 'vf_seg_ignores')}</div></div>${notes}${table}</div>`;
    return `<div class="fav6 vf6" data-vf="liste" data-vf-compte="${esc(d.compte)}"${actif ? ' data-vf-actif' : ''}>${envoiHtml(e)}${outils}${ouvert ? reglagesHtml() : ''}${notes}${!actif && !ouvert && lignes.length ? messageHtml(d, lignes) : ''}${table}${conf}${bas}</div>`;
  }
  async function enregistrer() {
    const b = brouillon || copieReglages(null);
    enVol = true; info = null; rendre();
    const r = await demander('vcFavReglages', { reglages: { versions: b.versions, offrePct: b.offrePct === '' ? null : Number(b.offrePct), rythme: b.rythme } });
    enVol = false;
    if (r && r.ok) { info = { texte: T('vf_enregistre') }; ouvert = false; brouillon = copieReglages(r.reglages); if (liste && liste.data) liste.data.reglages = r.reglages; }
    else info = r && r.erreur ? { erreur: r.erreur, ko: true } : { texte: (r && r.raison) || T('vf_pas_su'), ko: true };
    rendre();
  }
  async function lancer() {
    const cles = [...sel];
    enVol = true; info = null; rendre();
    // 5.711 : le message tel qu'il l'a vu (proposé ou modifié) est enregistré AVANT l'envoi — c'est lui qui part.
    const g = liste && liste.data && liste.data.reglages;
    if (brouillon && !memeReglages(brouillon, g)) {
      const rg = await demander('vcFavReglages', { reglages: { versions: brouillon.versions, offrePct: brouillon.offrePct === '' ? null : Number(brouillon.offrePct), rythme: brouillon.rythme } });
      if (!(rg && rg.ok)) { enVol = false; confirme = false; info = rg && rg.erreur ? { erreur: rg.erreur, ko: true } : { texte: (rg && rg.raison) || T('vf_pas_su'), ko: true }; rendre(); return; }
      if (liste && liste.data) liste.data.reglages = rg.reglages;
    }
    const r = await demander('vcFavEnvoyer', { cles, confirme: true });
    enVol = false; confirme = false;
    if (r && r.ok) { sel = new Set(); info = null; dernierFin = ''; liste = { data: liste && liste.data }; charger(); return; }
    info = { texte: (r && r.raison) || T('vf_pas_su'), ko: true };
    rendre();
  }
  function brancher(racine) {
    racine.addEventListener('click', (ev) => {
      const t = ev.target && ev.target.closest ? ev.target.closest('[data-vf-filtre],[data-vf-annonces],[data-vf-relire],[data-vf-ouvrir-reglages],[data-vf-reg-fermer],[data-vf-enregistrer],[data-vf-ajouter],[data-vf-retirer],[data-vf-rythme],[data-vf-envoyer],[data-vf-confirmer-oui],[data-vf-confirmer-non],[data-vf-arreter],[data-vf-recharger],button[data-vf-tout]') : null;
      if (!t || !racine.contains(t)) return;
      if (t.hasAttribute('data-vf-filtre')) { filtre = t.getAttribute('data-vf-filtre'); rendre(); return; }
      if (t.hasAttribute('data-vf-annonces')) {
        enVol = true; info = null; rendre();
        demander('vcFavAnnonces').then((r) => { enVol = false; info = r && r.ok ? { texte: T('vf_articles_relus', { n: r.lus }) } : { texte: (r && r.raison) || T('vf_pas_su'), ko: true }; liste = { data: liste && liste.data }; charger(); });
        return;
      }
      if (t.hasAttribute('data-vf-relire')) {
        enVol = true; info = null; rendre();
        demander('vcFavLire').then((r) => { enVol = false; info = r && r.ok ? { texte: T('vf_relu', { n: r.lus }) } : { texte: (r && r.raison) || T('vf_pas_su'), ko: true }; liste = { data: liste && liste.data }; charger(); });
        return;
      }
      if (t.hasAttribute('data-vf-ouvrir-reglages')) { ouvert = !ouvert; info = null; if (ouvert && liste && liste.data) brouillon = copieReglages(liste.data.reglages); rendre(); return; }
      if (t.hasAttribute('data-vf-reg-fermer')) { ouvert = false; info = null; rendre(); return; }
      if (t.hasAttribute('data-vf-enregistrer')) { enregistrer(); return; }
      if (t.hasAttribute('data-vf-ajouter')) { if (brouillon && brouillon.versions.length < 8) brouillon.versions.push(''); rendre(); return; }
      if (t.hasAttribute('data-vf-retirer')) { const i = Number(t.getAttribute('data-vf-retirer')); if (brouillon && brouillon.versions.length > 1) brouillon.versions.splice(i, 1); rendre(); return; }
      if (t.hasAttribute('data-vf-rythme')) { if (brouillon) brouillon.rythme = t.getAttribute('data-vf-rythme') === 'prudent' ? 'prudent' : 'normal'; rendre(); return; }
      if (t.hasAttribute('data-vf-envoyer')) { if (sel.size) { confirme = true; rendre(); } return; }
      if (t.hasAttribute('data-vf-confirmer-non')) { confirme = false; rendre(); return; }
      if (t.hasAttribute('data-vf-confirmer-oui')) { if (!enVol) lancer(); return; }
      if (t.hasAttribute('data-vf-recharger')) { try { location.reload(); } catch (_) {} return; }
      if (t.hasAttribute('data-vf-arreter')) { demander('vcFavArreter').then(() => { liste = { data: liste && liste.data }; charger(); }); return; }
      if (t.getAttribute('data-vf-tout') === 'aucun') { sel = new Set(); confirme = false; rendre(); }
    });
    racine.addEventListener('change', (ev) => {
      const t = ev.target;
      if (!t || !t.matches || !racine.contains(t)) return;
      if (t.matches('textarea[data-vf-msg]') || (t.matches('input[data-vf-pct]') && !ouvert)) { rendre(); return; }
      if (t.matches('input[data-vf-coche]')) { const c = t.getAttribute('data-vf-coche'); if (t.checked) sel.add(c); else sel.delete(c); confirme = false; rendre(); return; }
      if (t.matches('input[data-vf-tout]')) {
        const d = liste && liste.data; if (!d) return;
        const e = d.envoi, vus = d.rangees.filter((x) => filtre === 'tous' || (GROUPE[etatLigne(x, e).k] || 'ignores') === filtre).filter((x) => x.cochable && etatLigne(x, e).k === 'nouveau');
        if (t.getAttribute('data-vf-tout') === 'tous') for (const x of vus.slice(0, 200)) sel.add(x.cle); else sel = new Set();
        confirme = false; rendre();
      }
    });
    racine.addEventListener('input', (ev) => {
      const t = ev.target;
      if (!t || !t.matches || !racine.contains(t) || !brouillon) return;
      if (t.matches('textarea[data-vf-texte]')) { brouillon.versions[Number(t.getAttribute('data-vf-texte'))] = String(t.value || '').slice(0, 1000); confirme = false; }
      else if (t.matches('input[data-vf-pct]')) brouillon.offrePct = String(t.value || '').replace(/[^\d]/g, '').slice(0, 2);
    });
  }
  globalThis.VRM_VC_FAV = Object.freeze({ html, version: '5.711.0' });
})();
