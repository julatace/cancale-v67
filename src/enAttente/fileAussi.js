// ════════════════════════════════════════════════════════════════════════════
//  « PUBLIER PARTOUT » DEPUIS « EN ATTENTE » : UNE FILE PAR SITE (28 nov. 2026 ; branché sur « En attente » le 30 nov.,
//  ext. 5.472.0 — `aussifile`)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « Publier partout depuis le dossier À publier » ; « imagine que les onglets Vinted et Vestiaire ne sont pas
// allumés en même temps ».
// (30 nov.) Le dossier « À publier » du 28 nov. est REMPLACÉ par « En attente » (src/enAttente/, 29 nov.) : l'article est une
// fiche `vrm_fiches_neuves` (`origine: 'en-attente'`, N° réservé à sa création) — c'est elle que la file publie.
// Un article en attente (numéroté) part AUSSI sur Leboncoin et Vestiaire, avec le même achat, le même prix mini
// et le même N°, par le chemin de « Publier aussi sur… » (5.424 : feuille avant / après, rien ne part s'il reste un champ
// « à choisir », formulaire rempli par la page du site, RELU avant « Publier »).
//   · SON toucher « Mettre en file » écrit UNE tâche par site dans la ligne dédiée `vrm_aussi_file` (jamais `main`) ;
//   · l'extension la lance SEULE quand un onglet de CE site, connecté (sur le compte voulu s'il l'a choisi), est ouvert —
//     ce Chrome, l'ordinateur allumé, ou la prochaine fois qu'il ouvre le site. AUCUNE limite de temps : un site jamais
//     ouvert attend (« En attente : ouvre Vestiaire pour publier ») ;
//   · JAMAIS DEUX : une tâche par site et par N° ; « faite » seulement quand le site a rendu l'identifiant de l'annonce
//     (`ad_id` / `productId`), reliée par cette identité ; un clic sans réponse claire ⇒ « pas su », jamais relancée ;
//   · les sites ne s'attendent jamais entre eux (une tâche par site) ;
//   · VENDUE entre-temps (preuve : la vente Vinted d'une annonce de CE N°, ou la liste « à retirer partout » de l'app qui
//     nomme ce N°) ⇒ les tâches en attente sont ANNULÉES et c'est dit ;
//   · les plafonds et gardes de l'extension s'appliquent (ceux de `publierUnAussi` : sécurité du compte, pause, 50/h…) ;
//     un refus passager (onglet, compte, plafond, pause, session…) laisse la tâche en attente, avec sa raison.
// Le bloc <file-aussi-regle> est recopié TEL QUEL dans vinted-sync-extension/background.js (audit-file-aussi vérifie
// l'égalité) — jamais modifié là-bas à la main.
// <file-aussi-regle>
const FA_ID = 'vrm_aussi_file';
const FA_SITES_AUSSI = ['leboncoin', 'vestiaire'];
// (9 déc., atelier-publier, ext. 5.589.0 `vintedfile` — Julien : « publier sur les 3 sites d'un seul bouton depuis l'atelier, mais
// ça doit bien être fait ») VINTED entre dans la même file : la tâche part par le DÉPÔT de l'extension (`depotTick` : formulaire
// rempli par l'interface, relu, N° lié, puis « Publier » seulement si rien ne manque), au nom du compte de l'onglet, quand ce
// compte est ouvert sur vinted.fr — jamais deux (la même clé site + N°, plus les verrous du dépôt).
const FA_SITES = ['leboncoin', 'vestiaire', 'vinted'];
const FA_MAX = 200;
const FA_ETATS = ['attente', 'a-choisir', 'en-cours', 'brouillon', 'fait', 'pas-su', 'arrete', 'annule'];
// Les refus PASSAGERS : la tâche reste en attente (elle repartira à la prochaine ouverture du site).
const FA_PASSAGERS = /^(onglet|autre-compte|plafond|en-cours|lbc-pause|stockage|lecture|session|canal|tout-arrete|lbc-absent|vc-absent|deux-comptes|secu-[\w-]+|file|pause|onglet-vinted|vinted-absent|vinted-autre|vinted-pause|plafond-bordereaux|depot|atelier|filigrane-lecture)$/;
const faCle = (site, numero, cleNumF) => String(site) + ':' + cleNumF(numero);
// La ligne, toujours complète (forme fausse ⇒ ignorée).
function faLigne(v) {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const src = o.jobs && typeof o.jobs === 'object' && !Array.isArray(o.jobs) ? o.jobs : {};
  const jobs = {};
  // (27 déc., publications) Au-delà de FA_MAX, ce sont les PLUS ANCIENNES tâches finies qui sortent (annulées, arrêtées, puis faites) :
  // avant, les dernières ajoutées étaient coupées — la file pleine de vieilles publications, une nouvelle n'était jamais vue. Une
  // tâche qui n'est pas finie ne sort JAMAIS d'ici, quel que soit leur nombre (la place se juge à la demande : `faPlace`).
  let l = Object.entries(src).filter(([, j]) => j && typeof j === 'object' && FA_SITES.includes(j.site) && FA_ETATS.includes(j.etat));
  if (l.length > FA_MAX) {
    const poids = (j) => (j.etat === 'annule' ? 0 : j.etat === 'arrete' ? 1 : j.etat === 'fait' ? 2 : 3);
    const sortent = new Set(l.slice().filter(([, j]) => poids(j) < 3).sort((a, b) => poids(a[1]) - poids(b[1]) || (Number(a[1].maj || a[1].at) || 0) - (Number(b[1].maj || b[1].at) || 0)).slice(0, l.length - FA_MAX).map(([k]) => k));
    l = l.filter(([k]) => !sortent.has(k));
  }
  for (const [k, j] of l) jobs[k] = j;
  return { v: 1, jobs };
}
// (27 déc., publications) DEUX COMPTES SONT-ILS LE MÊME ? Par leur IDENTIFIANT seulement (jamais un pseudo) ; vide ⇒ non.
const faCompte = (v) => String(v == null ? '' : v).trim().replace(/^lbc-account:/i, '');
const faMemeCompte = (a, b) => !!faCompte(a) && faCompte(a) === faCompte(b);
// Une tâche peut-elle partir au nom de CE compte (celui de l'onglet) ? Vinted : il faut un compte visé, et que ce soit EXACTEMENT
// celui-là — une tâche Vinted sans compte ne part jamais (il choisit). Leboncoin, Vestiaire : sans compte visé, le compte ouvert.
const faPourCompte = (job, compte) => (faCompte(job && job.compte) ? faMemeCompte(job.compte, compte) : !!job && job.site !== 'vinted' && !!faCompte(compte));
// La PLACE : ce qui attend ou part, jamais ce qui est fini (une file d'anciennes publications n'est pas « pleine »).
const faPlace = (ligne) => Math.max(0, FA_MAX - Object.values(faLigne(ligne).jobs).filter((j) => ['attente', 'a-choisir', 'en-cours'].includes(j.etat)).length);
// SA demande (l'app) : { site, brouillon, numero, compte?, reponses?, pct? } ⇒ { ok, cle, job } | { ok: false, code }.
// Une tâche ACTIVE (attente, en cours, faite, pas su) pour ce site et ce N° ⇒ refus (jamais deux) ; « à choisir » (rien n'est
// parti : un champ manquait) se remplace par SES réponses.
function faDemande(d, actuelle, maintenant, cleNumF) {
  const x = d && typeof d === 'object' ? d : {};
  if (!FA_SITES.includes(x.site)) return { ok: false, code: 'site' };
  if (!/^[a-z][a-z0-9]{4,40}$/i.test(String(x.brouillon || ''))) return { ok: false, code: 'brouillon' };
  const n = cleNumF(x.numero);
  if (!/^[A-Z]{0,3}\d{1,7}$/.test(n)) return { ok: false, code: 'numero' };
  const L = faLigne(actuelle);
  const cle = faCle(x.site, n, cleNumF);
  const p = L.jobs[cle];
  if (p && !['arrete', 'annule', 'a-choisir'].includes(p.etat)) return { ok: false, code: 'deja', etat: p.etat };
  if (!(p && p.etat === 'a-choisir') && !(faPlace(L) > 0)) return { ok: false, code: 'file-pleine' };   // refusée et DITE, jamais perdue
  const rep = x.reponses && typeof x.reponses === 'object' && !Array.isArray(x.reponses) ? x.reponses : {};
  const pct = Number(x.pct);
  const job = { site: x.site, brouillon: String(x.brouillon), numero: n, compte: typeof x.compte === 'string' ? x.compte.slice(0, 64) : '', reponses: Object.fromEntries(Object.entries(rep).slice(0, 30).map(([k, v]) => [String(k).slice(0, 60), String(v == null ? '' : v).slice(0, 200)])),
    pct: [0, 5, 10, 15, 20].includes(pct) ? pct : 0, etat: 'attente', at: Number(maintenant) || 0, maj: Number(maintenant) || 0 };
  // (15 déc., publier-prepare-robot, ext. 5.666.0 `publierpret`) Enregistrée « pour plus tard » (l'extension était éteinte) :
  // elle ATTEND son « Publier » au robot (`confirme`, src/publier/pretRobot.js) — l'extension ne la prend jamais seule.
  if (x.attendre === true) job.attendre = true;
  // (15 déc.) « Brouillon d'abord » (SON réglage, Vinted seul) : la fiche part en BROUILLON ; « Mettre en ligne » est SON toucher.
  if (x.mode === 'brouillon' && x.site === 'vinted') job.mode = 'brouillon';
  // (22 déc., publication-programmee, ext. `publierprog`) PROGRAMMÉE par lui (src/serie/programme.js) : `prog` { a : jamais avant
  // cette heure · e : l'écart voulu avant elle · j : la fin de SA plage (0 = aucune) · id : sa programmation }. SON « Programmer »
  // vaut son accord : elle n'attend pas le robot, elle attend SON heure (`faProchaine`). Elle porte quand même `attendre` : une
  // extension d'AVANT `publierprog` ne la prend donc jamais seule (elle l'aurait publiée tout de suite, pas à son heure) ; le robot
  // de VRM ne la demande pas (`prAttend` l'écarte). Forme fausse ⇒ refus.
  if (x.prog != null) {
    const pg = x.prog && typeof x.prog === 'object' ? x.prog : {};
    const a = Number(pg.a), e = Number(pg.e), fin = Number(pg.j) || 0;
    if (!(a > 0) || !(e >= 0 && e <= 6 * 3600000) || !(fin === 0 || fin >= a) || !job.compte) return { ok: false, code: 'prog' };
    job.prog = { a: Math.round(a), e: Math.round(e), j: Math.round(fin), id: String(pg.id || '').slice(0, 40) };
    job.attendre = true;
  }
  return { ok: true, cle, job };
}
// (22 déc., publication-programmee) Une tâche PROGRAMMÉE est-elle due ? Jamais avant SON heure ; jamais après SA plage (VRM lui
// demande s'il faut continuer) ; et jamais moins de SON écart après le départ de la dernière tâche programmée de ce site
// (extension éteinte à l'heure dite ⇒ à son retour, la file repart au même rythme, pas tout d'un coup). Sans `prog` : due.
function faProgDue(job, jobs, maintenant) {
  const p = job && job.prog;
  if (!p) return true;
  const t = Number(maintenant) || Date.now();
  if (t < Number(p.a)) return false;
  if (Number(p.j) > 0 && t > Number(p.j)) return false;
  let dernier = 0;
  for (const x of Object.values(jobs || {})) if (x && x.prog && x.site === job.site && ['en-cours', 'fait', 'brouillon', 'pas-su', 'arrete'].includes(x.etat)) dernier = Math.max(dernier, Number(x.maj) || 0);
  return t - dernier >= (Number(p.e) || 0);
}
// Les tâches DUES d'un site, dans l'ordre où elles partent (la première : `faProchaine`, `null` : rien à faire). Le fond prend la
// première dont le tour est venu : une série en pause n'arrête pas celles d'après.
// (27 déc., publications) `compte` : celui de l'onglet ⇒ seules SES tâches ; avant, la plus ancienne du site, même pour un autre
// compte, bloquait toutes celles du compte ouvert. EN PAUSE (`pause`, son toucher) : jamais prise. `rang` : SON ordre.
function faDues(ligne, site, maintenant, compte) {
  const L = faLigne(ligne);
  // (15 déc.) Une tâche qui attend SON accord au robot (`attendre` sans `confirme`) n'est jamais prise.
  // (22 déc.) Une tâche programmée seulement à SON heure (`faProgDue`), rangée par cette heure.
  const quand = (j) => (j.prog ? Number(j.prog.a) : Number.isFinite(j.rang) ? j.rang : Number(j.at));
  const l = Object.entries(L.jobs).filter(([, j]) => j.site === site && j.etat === 'attente' && j.pause !== true && (compte === undefined || faPourCompte(j, compte)) && (j.prog ? faProgDue(j, L.jobs, maintenant) : !(j.attendre === true && !(Number(j.confirme) > 0)))).sort((a, b) => quand(a[1]) - quand(b[1]));
  return l.map(([cle, job]) => ({ cle, job }));
}
function faProchaine(ligne, site, maintenant, compte) { return faDues(ligne, site, maintenant, compte)[0] || null; }
// VENDUE AILLEURS ? (preuves seulement) `vendusVinted` : Set des annonces Vinted vendues (prouvées) ; `fiches` :
// vinted_annonce_numeros ; `rp` : la liste « à retirer partout » de l'app (vrm_retirer_partout). Rend la raison, ou ''.
function faVendue(job, { vendusVinted = null, fiches = null, rp = null } = {}, cleNumF) {
  const n = cleNumF(job && job.numero);
  if (!n) return '';
  if (vendusVinted && typeof vendusVinted.has === 'function' && fiches && typeof fiches === 'object') {
    for (const [id, f] of Object.entries(fiches)) if (f && cleNumF(f.numero) === n && vendusVinted.has(String(id))) return 'vinted';
  }
  if (rp && Array.isArray(rp.items)) for (const e of rp.items) if (e && cleNumF(e.num) === n && String(e.venduSur || '').trim()) return String(e.venduSur).slice(0, 20);
  return '';
}
// L'issue d'un dépôt (`publierUnAussi`) ⇒ l'état de la tâche. `r` : { etat, id, lien, code, raison }.
function faApres(job, r, maintenant) {
  const j = Object.assign({}, job, { maj: Number(maintenant) || 0 });
  const e = r && typeof r === 'object' ? r : {};
  // (23 déc., ext-publication) Publiée ET relue : un ÉCART entre ce qui devait partir et ce que Vinted montre reste écrit sur la tâche
  // (`ecarts`, nommés) avec SA phrase — l'app le dit (jamais « publiée ✓ » quand Vinted montre autre chose) ; pas relue ⇒ la phrase.
  if (e.etat === 'publiee' && /^[\w-]{1,40}$/.test(String(e.id || ''))) {
    const f = Object.assign(j, { etat: 'fait', id: String(e.id), lien: String(e.lien || '').slice(0, 300), raison: String(e.raison || '').slice(0, 240) });
    delete f.ecarts;
    if (Array.isArray(e.ecarts) && e.ecarts.length) f.ecarts = e.ecarts.slice(0, 12).map((x) => String(x).slice(0, 60));
    // Leboncoin, Vestiaire : la relecture EN LIGNE (`relecture` : attente · ok · partiel · ecart), ce qui devait partir (relu plus
    // tard par l'extension tant qu'elle n'a pas vu l'annonce), et ce que le site ne montre pas (`nonRelus`, nommés).
    delete f.relecture; delete f.nonRelus; delete f.attenduEnLigne; delete f.publieLe;
    if (['attente', 'ok', 'partiel', 'ecart'].includes(e.relecture)) {
      f.relecture = e.relecture; f.publieLe = Number(e.publieLe) || 0;
      if (Array.isArray(e.nonRelus) && e.nonRelus.length) f.nonRelus = e.nonRelus.slice(0, 12).map((x) => String(x).slice(0, 60));
      if (e.relecture === 'attente' && e.attenduEnLigne && typeof e.attenduEnLigne === 'object') {
        const a = {}; for (const [k, v] of Object.entries(e.attenduEnLigne).slice(0, 16)) if (/^[a-z]{2,14}$/.test(k) && (typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v)))) a[k] = typeof v === 'string' ? v.slice(0, 5000) : v;
        f.attenduEnLigne = a;
      }
    }
    return f;
  }
  if (e.etat === 'pas-su') return Object.assign(j, { etat: 'pas-su', raison: String(e.raison || '').slice(0, 240) });
  // (15 déc.) Rangée en BROUILLON sur Vinted (son « Brouillon d'abord ») : jamais « faite » — elle attend SON « Mettre en ligne ».
  if (e.etat === 'brouillon' && /^\d{4,15}$/.test(String(e.id || ''))) return Object.assign(j, { etat: 'brouillon', id: String(e.id), lien: String(e.lien || '').slice(0, 300), raison: '' });
  // Un champ à choisir (rien n'est parti) : SES réponses remplaceront la tâche (faDemande accepte « à choisir »).
  if (e.etat === 'a-choisir') return Object.assign(j, { etat: 'a-choisir', code: 'a-choisir', questions: (Array.isArray(e.questions) ? e.questions : []).slice(0, 10), raison: String(e.raison || '').slice(0, 240) });
  if (e.code === 'deja') return Object.assign(j, { etat: 'pas-su', raison: String(e.raison || '').slice(0, 240) });
  if (FA_PASSAGERS.test(String(e.code || ''))) return Object.assign(j, { etat: 'attente', raison: String(e.raison || '').slice(0, 240), essais: (Number(job.essais) || 0) + 1 });
  return Object.assign(j, { etat: 'arrete', code: String(e.code || '').slice(0, 40), raison: String(e.raison || '').slice(0, 240) });
}
// Les choix d'une question de Vinted ([[id, libellé]]), au plus `max` : ceux qui partagent le plus de mots avec ce que la fiche
// dit d'abord (une PROPOSITION d'ordre : c'est SON toucher qui choisit), puis l'ordre de Vinted. Forme fausse ⇒ écartée.
function faOptions(options, texte, max) {
  const mots = (v) => String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter((m) => m.length > 1);
  const voulu = new Set(mots(texte));
  const l = (Array.isArray(options) ? options : []).filter((o) => Array.isArray(o) && /^\d{1,12}$/.test(String(o[0])) && String(o[1] == null ? '' : o[1]).trim())
    .map((o, i) => ({ o: [String(o[0]), String(o[1]).slice(0, 120)], i, n: voulu.size ? mots(o[1]).filter((m) => voulu.has(m)).length : 0 }));
  l.sort((a, b) => b.n - a.n || a.i - b.i);
  return l.slice(0, Math.max(0, Number(max) || 0)).map((x) => x.o);
}
// L'issue du DÉPÔT d'une fiche (la ligne du lot `vrmDepotLot.fiches[id]`, écrite par `depotTick`) ⇒ l'issue pour `faApres`.
// « Publiée » seulement avec l'identifiant rendu par Vinted APRÈS « Publier » ; une coupure pendant ⇒ « pas su », jamais relancée.
function faDepotIssue(fi, mode) {
  const x = fi && typeof fi === 'object' ? fi : null;
  if (!x) return { etat: 'pas-su', raison: 'l’issue du dépôt n’a pas pu être relue — regarde ton dressing Vinted' };
  const raison = String(x.raison || '').slice(0, 240);
  if (x.etape === 'fait' && x.enLigne === true && /^\d{4,15}$/.test(String(x.itemId || ''))) {
    const pub = { etat: 'publiee', id: String(x.itemId), lien: 'https://www.vinted.fr/items/' + String(x.itemId) };
    // (23 déc., ext-publication) La relecture de l'annonce en ligne (`relecture`, `ecartsEnLigne` posés par le dépôt) : un écart est
    // nommé ; « brouillon » (Vinted vérifie) ou « pas su » est dit. Une fiche d'avant (sans `relecture`) garde l'issue d'avant.
    if (Array.isArray(x.ecartsEnLigne) && x.ecartsEnLigne.length) return Object.assign(pub, { ecarts: x.ecartsEnLigne.slice(0, 12), raison: faRaison('ecart', x.ecartsEnLigne.slice(0, 12)) });
    if (x.relecture === 'brouillon') return Object.assign(pub, { raison: faRaison('brouillon') });
    if (x.relecture === 'pas-su') return Object.assign(pub, { raison: faRaison('pas-su') });
    return pub;
  }
  // (23 déc., 5.786) Publiée mais EN VÉRIFICATION chez Vinted : publiée, « Vinted vérifie » dit — jamais « en ligne ».
  if (x.etape === 'fait' && x.verification === true && /^\d{4,15}$/.test(String(x.itemId || ''))) return { etat: 'publiee', verification: true, id: String(x.itemId), lien: 'https://www.vinted.fr/items/' + String(x.itemId), raison: faRaison('brouillon') };
  // (15 déc.) Brouillon demandé (`mode`), rangé et relu par son identifiant : « en brouillon » — jamais « en ligne » (pas vu).
  if (mode === 'brouillon' && x.etape === 'fait' && x.enLigne !== true && /^\d{4,15}$/.test(String(x.draftId || ''))) return { etat: 'brouillon', id: String(x.draftId), lien: 'https://www.vinted.fr/items/' + String(x.draftId) + '/edit' };
  if (x.etape === 'incertain' || x.etape === 'cours' || x.etape === 'fait') return { etat: 'pas-su', raison };
  if (x.etape === 'attente') return { code: 'depot', raison: 'un autre dépôt tournait : la publication repartira' };
  const q = x.question && typeof x.question === 'object' && x.question.champ ? x.question : null;
  if (q) return { etat: 'a-choisir', raison, questions: [{ site: 'vinted', champ: String(q.champ).slice(0, 30), texte: String(q.texte || '').slice(0, 60), options: faOptions(q.options, q.texte, 300) }] };
  if (x.etape === 'arret' && Array.isArray(x.manque) && x.manque.length) return { etat: 'a-choisir', raison, questions: x.manque.slice(0, 10).map((k) => ({ site: 'vinted', champ: String(k).slice(0, 30) })) };
  return { code: x.etape === 'brouillon-arret' ? 'brouillon-arret' : String(x.code || 'arret').slice(0, 40), raison };
}
// L'article tel que « Publier aussi » l'attend, depuis le BROUILLON (son identité : `brouillon`, son N°) et ses photos.
function faEntree(fiche, photos) {
  const f = fiche && typeof fiche === 'object' ? fiche : {};
  const p = Number(String(f.prix == null ? '' : f.prix).replace(',', '.'));
  const m = Number(String(f.min == null ? '' : f.min).replace(',', '.'));
  const a = Number(String(f.buyPrice == null ? '' : f.buyPrice).replace(',', '.'));
  return { brouillon: String(f.id || ''), id: '', numero: String(f.numero || ''), titre: String(f.titre || ''), description: String(f.description || ''), marque: String(f.marque || ''), taille: String(f.taille || ''),
    etat: String(f.etat || ''), couleur: String((Array.isArray(f.couleurs) && f.couleurs[0]) || f.couleur || ''), catalogId: '', prix: Number.isFinite(p) && p > 0 ? p : null,
    prixMini: Number.isFinite(m) && m > 0 ? m : null, achat: Number.isFinite(a) && a > 0 ? a : null,
    photos: (Array.isArray(photos) ? photos : []).map((x) => (typeof x === 'string' ? x : x && x.img)).filter((u) => typeof u === 'string' && /^(https:\/\/|data:image\/(jpeg|png|webp);base64,)/.test(u)).slice(0, 20) };
}
// </file-aussi-regle>
// (23 déc., train ext 16) La raison d'une publication relue (écart, brouillon, pas su) : son TEXTE vit dans l'extension (qui
// la fabrique et la range sur la tâche, `faRaison` de background.js) ; ici, le code et les champs nommés (aucune phrase
// française dans ce module : audit-traduction-restes).
function faRaison(code, champs) { return 'relecture-' + code + (Array.isArray(champs) && champs.length ? ':' + champs.join(', ') : ''); }
// (14 déc., lot publier-article — HORS du bloc recopié : l'extension n'annule rien) SON « Annuler » d'une publication pas encore
// partie : chaque tâche nommée passe « annule » (code 'lui' : c'est lui, pas une vente ailleurs) SEULEMENT si rien n'est parti —
// en attente, ou un champ à choisir. Prise par l'extension (en cours), faite, pas su ⇒ refus 'trop-tard', rien n'est écrit.
function faAnnuler(ligne, cles, maintenant) {
  const L = faLigne(ligne);
  for (const k of Array.isArray(cles) ? cles : []) {
    const j = L.jobs[k];
    if (!j) continue;
    if (j.etat !== 'attente' && j.etat !== 'a-choisir') return { ok: false, code: 'trop-tard', etat: j.etat };
    L.jobs[k] = Object.assign({}, j, { etat: 'annule', code: 'lui', raison: '', maj: Number(maintenant) || 0 });
  }
  return { ok: true, jobs: L.jobs };
}
export { faPlace, faDues, faCompte, faMemeCompte, faPourCompte, faAnnuler, faProgDue, FA_ID, FA_MAX, FA_SITES, FA_SITES_AUSSI, faOptions, faDepotIssue, FA_ETATS, FA_PASSAGERS, faCle, faLigne, faDemande, faProchaine, faVendue, faApres, faEntree };
