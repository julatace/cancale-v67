// ═══════════════════════════════════════════════════════════════════════════
// LA CARTE EN TÊTE DE MA JOURNÉE : « VINTED A MASQUÉ / A FAIT DISPARAÎTRE /
// LIMITE » (11 nov., extension 5.350)
// ═══════════════════════════════════════════════════════════════════════════
// La règle (ce qui est une alerte, le texte, quand elle s'arrête) :
// src/moderationVinted.js. Ici : UNE lecture projetée (`moderation_vinted_*`,
// `e` seulement), relue quand l'extension dit « moderation » ou au retour sur
// l'onglet. Chaque alerte dit QUOI (l'annonce par son N° — identité, jamais un
// titre), QUAND, la raison si Vinted la donne, et LE geste (un lien Vinted).
// « C'est vu » la range (`vrm_moderation_vu`, synchronisé) : elle reste dans
// Paramètres → « Ce que VRM a fait ».
// Pas su (lecture ratée) ⇒ rien : jamais d'alerte sur « pas su ». Une « disparue »
// dont la vente est PROUVÉE n'est pas une alerte (lue seulement s'il y en a une).
// (24 nov., réconciliation #1321 × #1346 — Julien : « c'est moche ») UNE carte : la base de la revue UX (#1321 : une
// ligne compacte par compte, photos empilées, la feuille aux grandes photos) + ce que le lot moderation-carte (#1346)
// faisait mieux : le compte et la fenêtre (« entre le … et le … ») dits UNE fois sur la ligne, l'explication UNE fois
// sous « Pourquoi ? », le N° en pastille sur SA photo (identifiant d'annonce, jamais un titre), 6 photos puis « Voir les
// N autres », le geste toujours visible (pied de la feuille), tous les textes par tr(), ni ambre ni orange ni trait de
// bord (gris clair, accent ardoise). Le rouge reste aux deux paires sous un N° (§7). Cibles 44 px.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { lireTout, load, save, onCloudReady, lirePreuvesVenteVinted, PhotoVinted, Icon } from './App.jsx';
import { Feuille, Bouton } from './natif/index.js';
import { Pourquoi } from './natif/Actions.jsx';
import { poserComptesFeuille } from './moderationFeuille.js';
import { ArretModerationCompte } from './Discretion.jsx';
import { ALERTE_MODERATION, SELECT_MODERATION, LIGNE_MODERATION_VU, alertesActives, evenementsDesLignes } from './moderationVinted.js';
import { tr, date as dateLoc, localeCourante, monnaie } from './i18n/index.js';
import { republieeCandidates, lienRepubliee, numeroAReecrire, CLE_LIENS, CLE_REFUS } from './republieeDisparue.js';
import { prefixeLike } from './motifLike.js';
import './styles-alerte-moderation.css';

// (21 nov., ext. 5.428, choix 57) « nike air max 1 taille 42 masquée par Vinted · Raison : … · Que faire » : le titre et la taille
// LUS sur l'annonce masquée (affichage ; l'alerte désigne l'identifiant), la raison si Vinted en donne une, le conseil qui
// suit cette raison ; sans raison : « Vinted ne dit pas pourquoi ». Masquée par LUI ou par VRM : jamais ici (la règle l'écarte).
export function texteMasquee(e, { numero = null, nom = '' } = {}) {
  if (!e || e.s !== 'masquee') return null;
  const titre = e.ti ? (e.ta ? tr('mod5428.articleTaille', { titre: e.ti, taille: e.ta }) : tr('mod5428.article', { titre: e.ti }))
    : numero ? 'N°' + numero : tr('mod5428.articleId', { id: e.a || '' });
  const raison = e.r ? tr('mod5428.raison', { raison: e.r }) : tr('mod5428.sansRaison');
  const conseil = tr('mod5428.queFaire', { conseil: tr('mod5428.c.' + (e.r ? (e.c || 'autre') : 'inconnu')) });
  return { titre: tr('mod5428.masquee', { article: (numero && e.ti ? 'N°' + numero + ' · ' : '') + titre }),
    quand: tr('mod5428.vue', { date: dateLoc(e.t, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }) + (nom ? ' · ' + nom : ''),
    // (7 déc., revue textes/boutons) Sans raison de Vinted : une phrase ENTIÈRE avant le conseil (« Si tu ne l’as pas masquée
    // toi-même : ouvre l’annonce… »), plus un bout de phrase suspendu après lui.
    detail: raison + ' · ' + (e.r ? conseil : tr('mod5428.siPasToi', { conseil: tr('mod5428.c.inconnu') })), geste: tr('mod5428.ouvrir'), lien: e.a ? `https://www.vinted.fr/items/${e.a}` : 'https://www.vinted.fr/inbox' };
}

// (7 déc., revue textes/boutons) Les AUTRES alertes (compte limité, fermé, annonce disparue) dans la langue affichée : la règle
// (`texteEvenement`, src/moderationVinted.js) garde ses mots pour la notification ; ici, les mêmes faits par tr(), l'heure de Paris par Intl.
const heureMod = (ms) => dateLoc(ms, { timeZone: 'Europe/Paris', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const jourMod = (ms) => dateLoc(ms, { timeZone: 'Europe/Paris', day: 'numeric', month: 'short' });
const heureSeuleMod = (ms) => dateLoc(ms, { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' });
export function texteEvenementTr(e, { numero = null, nom = '' } = {}) {
  if (!e) return null;
  const compte = nom ? ' · ' + nom : '';
  const article = numero ? 'N°' + numero : (e.a ? tr('mod5428.articleId', { id: e.a }) : '');
  const lien = e.a ? `https://www.vinted.fr/items/${e.a}` : 'https://www.vinted.fr/inbox';
  const vue = e.av ? (jourMod(e.av) === jourMod(e.t) ? tr('rt.mod.vueEntreHeures', { jour: jourMod(e.t), de: heureSeuleMod(e.av), a: heureSeuleMod(e.t) }) : tr('rt.mod.vueEntre', { de: heureMod(e.av), a: heureMod(e.t) })) : tr('rt.mod.vueLe', { date: heureMod(e.t) });
  const ditVinted = e.r ? tr('rt.mod.vintedDit', { raison: e.r }) + ' ' : '';
  if (e.s === 'masquee') return { titre: tr('rt.mod.masquee', { article }) + compte, quand: vue, detail: tr('rt.mod.masqueeDetail'), geste: tr('rt.mod.ouvrirAnnonce'), lien, ton: 'geste' };
  if (e.s === 'disparue') return { titre: (article ? tr('rt.mod.disparue', { article }) : tr('rt.mod.uneDisparue')) + compte, quand: vue, detail: tr('rt.mod.disparueDetail'), geste: tr('rt.mod.verifierMessages'), lien: 'https://www.vinted.fr/inbox', ton: 'geste' };
  if (e.s === 'banni') return { titre: tr('rt.mod.ferme') + compte, quand: tr('rt.mod.vuLe', { date: heureMod(e.t) }), detail: ditVinted + tr('rt.mod.pause'), geste: tr('rt.mod.verifierMessages'), lien: 'https://www.vinted.fr/inbox', ton: 'alerte' };
  if (e.s === 'restreint') return { titre: tr('rt.mod.limite') + compte, quand: tr('rt.mod.vuLe', { date: heureMod(e.t) }) + (e.j ? ' · ' + tr('rt.mod.jusqua', { date: heureMod(e.j) }) : ''), detail: ditVinted + tr('rt.mod.pause'), geste: tr('rt.mod.verifierMessages'), lien: 'https://www.vinted.fr/inbox', ton: 'alerte' };
  return null;
}

const jourCourt = (ms) => dateLoc(ms, { day: 'numeric', month: 'short' }).replace(/\.$/, '');
// La fenêtre d'un groupe, dite une fois : « entre le 21 nov et le 23 nov » (ou « le 23 nov »).
export function fenetreGroupe(evts) {
  const L = (evts || []).filter((e) => e && Number(e.t) > 0);
  if (!L.length) return '';
  const de = Math.min(...L.map((e) => Number(e.av) > 0 ? Number(e.av) : Number(e.t))), a = Math.max(...L.map((e) => Number(e.t)));
  const j1 = jourCourt(de), j2 = jourCourt(a);
  return j1 === j2 ? tr('modc.le', { jour: j2 }) : tr('modc.entre', { de: j1, a: j2 });
}
// (25 nov., « trop de texte ») La même fenêtre en court, sur la ligne d'Aujourd'hui : « 21–23 nov. » (Intl, dans la langue).
export function fenetreCourte(evts) {
  const L = (evts || []).filter((e) => e && Number(e.t) > 0);
  if (!L.length) return '';
  const de = Math.min(...L.map((e) => Number(e.av) > 0 ? Number(e.av) : Number(e.t))), a = Math.max(...L.map((e) => Number(e.t)));
  try { const f = new Intl.DateTimeFormat(localeCourante(), { day: 'numeric', month: 'short' }); return f.formatRange ? f.formatRange(new Date(de), new Date(a)) : fenetreGroupe(evts); } catch (_) { return fenetreGroupe(evts); }
}
// La photo d'une annonce : celle de SA fiche (`vinted_annonce_numeros[id].photo`), par identifiant — jamais par titre.
const photoDeFiche = (f) => (f && (typeof f.photo === 'string' ? f.photo : (f.photo && f.photo.url))) || '';
// « 5 annonces ont disparu de shop_cancale » : jamais un « · » en début de ligne.
const insecable = (t) => String(t || '').replace(/ · /g, '\u00a0·\u00a0');
const PHOTOS_VISIBLES = 6;

// 17 déc. (Julien : « Arrête la modération ça me soule ») : `ALERTE_MODERATION` faux ⇒ aucune carte, aucune lecture.
export default function AlerteModeration(props) {
  if (!ALERTE_MODERATION) return null;
  return <AlerteModerationCarte {...props}/>;
}
function AlerteModerationCarte({ comptes = [] }) {
  const [rows, setRows] = React.useState(undefined);
  const [vu, setVu] = React.useState(() => load(LIGNE_MODERATION_VU, {}) || {});
  const [vendues, setVendues] = React.useState(null);
  const [maintenant, setMaintenant] = React.useState(() => Date.now());
  const [feuille, setFeuille] = React.useState('');   // (23 nov.) le compte dont la feuille des annonces disparues est ouverte
  const [menuA, setMenuA] = React.useState('');       // l'annonce dont le petit menu est ouvert
  const [toutes, setToutes] = React.useState(false);  // « Voir les N autres » dans la feuille
  React.useEffect(() => {
    let mort = false;
    const lire = () => lireTout(`id=like.moderation_vinted_*&select=${SELECT_MODERATION}`, { strict: true })
      .then((r) => { if (!mort) { setRows(Array.isArray(r) ? r : null); setMaintenant(Date.now()); } }, () => { if (!mort) setRows(null); });
    lire();
    const surExt = (e) => { const d = e && e.detail; if (d && d.type === 'maj' && (d.quoi === 'moderation' || d.quoi === 'etatcompte')) lire(); };
    const auRetour = () => { if (document.visibilityState === 'visible') lire(); };
    const relireVu = () => setVu(load(LIGNE_MODERATION_VU, {}) || {});
    const off = onCloudReady(relireVu);
    const surSave = (e) => { if (e && e.detail && e.detail.k === LIGNE_MODERATION_VU) relireVu(); };
    window.addEventListener('vrm:ext', surExt);
    window.addEventListener('vrm:save', surSave);
    document.addEventListener('visibilitychange', auRetour);
    return () => { mort = true; off && off(); window.removeEventListener('vrm:ext', surExt); window.removeEventListener('vrm:save', surSave); document.removeEventListener('visibilitychange', auRetour); };
  }, []);
  // Les comptes qu'il a (jamais un compte retiré : « ne plus lui en parler »).
  const uids = React.useMemo(() => new Set((comptes || []).map((a) => String((a && a.vinted_user_id) || '')).filter(Boolean)), [comptes]);
  const brutes = React.useMemo(() => (Array.isArray(rows) ? alertesActives(rows, { vu, maintenant }) : null), [rows, vu, maintenant]);
  const aDisparue = !!(brutes && brutes.some((e) => e.s === 'disparue'));
  React.useEffect(() => {
    if (!aDisparue || vendues !== null) return undefined;
    let mort = false;
    lirePreuvesVenteVinted().then((p) => { if (!mort) setVendues(p && p.vendus instanceof Set ? p.vendus : false); }, () => { if (!mort) setVendues(false); });
    return () => { mort = true; };
  }, [aDisparue, vendues]);
  // (23 nov.) Les comptes dont les annonces disparues sont expliquées ici (la feuille) : le bandeau « Vinted a modéré ce compte »
  // de ces comptes se range dans la feuille (src/moderationFeuille.js). La MÊME règle que la liste ci-dessous.
  const comptesDisp = Array.isArray(rows) ? [...new Set(alertesActives(rows, { vu, maintenant, vendues: vendues || null })
    .filter((e) => e.s === 'disparue' && (!uids.size || uids.has(e.compte))).map((e) => e.compte))].sort().join(',') : '';
  React.useEffect(() => { poserComptesFeuille(comptesDisp ? comptesDisp.split(',') : []); return () => poserComptesFeuille([]); }, [comptesDisp]);
  // (7 déc., « Republiée ? ») À l'ouverture de la feuille d'UN compte : SON dressing (les annonces de CE compte), la table des
  // republications prouvées par l'extension (`recreeDe`) et le coffre des annonces disparues (ce que VRM sait d'elles) —
  // trois lectures projetées, jamais `select=data`. Pas su ⇒ aucune proposition (src/republieeDisparue.js).
  const [rep, setRep] = React.useState(null);           // { uid, dressing, recrees, coffres } · null pas lu / pas su
  const [relies, setRelies] = React.useState({});      // { cle de la disparue: ce que SON « Oui » a fait } — dit sur SA case, rangée à la fermeture
  const [repTout, setRepTout] = React.useState('');     // l'annonce disparue dont il a demandé toutes les candidates
  const [refus, setRefus] = React.useState(() => load(CLE_REFUS, {}) || {});
  React.useEffect(() => {
    if (!feuille || !/^\d{1,20}$/.test(feuille)) { setRep(null); return undefined; }
    let mort = false;
    const ids = (Array.isArray(rows) ? alertesActives(rows, { vu, maintenant }) : []).filter((e) => e.s === 'disparue' && e.compte === feuille && /^\d{4,15}$/.test(String(e.a || ''))).map((e) => `coffre_${feuille}_${e.a}`).slice(0, 200);
    Promise.all([
      lireTout(`id=eq.harvest_${feuille}_listings&select=items:data->payload->items`, { strict: true }),
      lireTout(`id=like.${prefixeLike(`coffre_${feuille}_`)}&meta->>recreeDe=not.is.null&select=id,r:meta->>recreeDe`, { strict: true }),
      ids.length ? lireTout(`id=in.(${ids.join(',')})&select=id,t:data->>title,b:data->>brand,s:data->>size,p:data->>price,c:data->>catalogId,n:data->>nPhotos,ph:data->photos`, { strict: true }) : Promise.resolve([]),
    ]).then(([d, r, c]) => {
      if (mort) return;
      if (!Array.isArray(d) || !Array.isArray(r) || !Array.isArray(c)) { setRep(null); return; }
      const recrees = {}; for (const x of r) { const m = /^coffre_\d+_(\d{4,15})$/.exec(String(x && x.id || '')); if (m && /^\d{4,15}$/.test(String(x.r || ''))) recrees[m[1]] = String(x.r); }
      const coffres = {}; for (const x of c) { const m = /^coffre_\d+_(\d{4,15})$/.exec(String(x && x.id || '')); if (m) coffres[m[1]] = x; }
      setRep({ uid: feuille, dressing: (d[0] && Array.isArray(d[0].items)) ? d[0].items : [], recrees, coffres });
    }, () => { if (!mort) setRep(null); });
    return () => { mort = true; };
  }, [feuille]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!Array.isArray(rows)) return null;                      // en cours ou pas su : rien
  // (19 nov., lot compte-bloque) « compte fermé » a sa carte à lui, avec la question (src/CompteBloque.jsx).
  const liste = alertesActives(rows, { vu, maintenant, vendues: vendues || null }).filter((e) => (!uids.size || uids.has(e.compte)) && e.s !== 'banni');
  // (22 nov., ext. 5.438, choix 3) Une annonce que Vinted ne masque PLUS (sa fin `f`, posée par la lecture complète du
  // dressing qui la voit visible) est DITE trois jours, une fois (« C'est vu » la range : clé `{cle}:f`) — jamais devinée.
  const revenues = (evenementsDesLignes(rows) || []).filter((e) => e.s === 'masquee' && Number(e.f) > 0 && maintenant - Number(e.f) < 3 * 864e5 && !(vu[e.cle + ':f'] != null) && (!uids.size || uids.has(e.compte)));
  // (23 nov., Julien : « montre-moi les PHOTOS des annonces supprimées au lieu de dire ça, et fais un pop-up ») Les annonces
  // DISPARUES d'un compte : UNE ligne compacte (photos empilées, « 5 annonces ont disparu de shop_cancale »), le détail dans une
  // feuille. La photo, le titre, le prix et le N° viennent de la fiche de CET identifiant d'annonce (`vinted_annonce_numeros`,
  // clé = l'id Vinted) — jamais d'une ressemblance ; sans fiche : une vignette neutre et « l'annonce {id} ».
  const disparues = liste.filter((e) => e.s === 'disparue');
  const autres = liste.filter((e) => e.s !== 'disparue');
  const groupes = [...disparues.reduce((m, e) => { const g = m.get(e.compte) || []; g.push(e); m.set(e.compte, g); return m; }, new Map()).entries()];
  if (!autres.length && !revenues.length && !groupes.length) return null;
  const fiches = load('vinted_annonce_numeros', {}) || {};
  const labels = load('vinted_account_labels', {}) || {};
  const nomDe = (uid) => labels[uid] || ((comptes || []).find((a) => String(a && a.vinted_user_id) === String(uid)) || {}).login || '';
  const marquerVu = (cles) => {
    const v = { ...(load(LIGNE_MODERATION_VU, {}) || {}) };
    const t = Date.now();
    for (const k of cles) v[k] = t;
    // Borné : 300 clés, les plus récentes.
    const garde = Object.fromEntries(Object.entries(v).sort((a, b) => b[1] - a[1]).slice(0, 300));
    save(LIGNE_MODERATION_VU, garde);
    setVu(garde);
  };
  const ficheDe = (a) => (a && fiches[a]) || null;
  // SON « Oui, c'est la même » : le lien entre dans `vrm_repub_main` (la chaîne de « Republier à la main » remet le N°,
  // src/repriseNumero.js) et la disparue est rangée. SON « Non » : cette candidate ne revient plus.
  const relier = (e, nid) => {
    const fa = ficheDe(e.a), fn = ficheDe(nid);
    const num = fa && fa.numero != null ? String(fa.numero) : '';
    const n = lienRepubliee(load(CLE_LIENS, {}) || {}, { ancienId: e.a, nouvelId: nid, uid: e.compte, num });
    if (!n) return;
    save(CLE_LIENS, n);
    // La case reste, avec la phrase (« Écris N°… sur le carton ») : rangée (« C'est vu ») quand il ferme la feuille.
    const re = numeroAReecrire({ numAncien: num, ficheNouvelle: fn });
    setRelies((x) => ({ ...x, [e.cle]: re ? tr('ru.rep.ecris', re) : num ? tr('ru.rep.relie', { num }) : tr('ru.rep.relieSans') }));
  };
  const refuser = (e, nid) => { const v = { ...(load(CLE_REFUS, {}) || {}), [`${e.a}>${nid}`]: new Date().toISOString() }; save(CLE_REFUS, v); setRefus(v); };
  const ancienneDe = (e) => {
    const c = rep && rep.coffres[e.a]; const f = ficheDe(e.a);
    const photos = (c && Array.isArray(c.ph) ? c.ph : []).concat(photoDeFiche(f) ? [photoDeFiche(f)] : []);
    return { titre: (c && c.t) || (f && f.title) || '', marque: (c && c.b) || (f && f.brand) || '', taille: (c && c.s) || (f && f.size) || '', prix: c && c.p != null ? Number(c.p) : prixDe(f),
      categorie: (c && c.c) || '', nPhotos: c && c.n != null ? Number(c.n) : null, photos };
  };
  const republiee = (e) => {
    if (relies[e.cle]) return <span className="vrm-mod-rep" data-republiee={e.a} data-republiee-relie=""><b className="vrm-mod-rep-q" role="status" data-republiee-dit="">{relies[e.cle]}</b></span>;
    if (!rep || rep.uid !== e.compte) return null;
    const r = republieeCandidates({ disparue: e, ancienne: ancienneDe(e), dressing: rep.dressing, recrees: rep.recrees, refus, numeros: fiches });
    if (!r.candidates.length) return null;
    const vues = repTout === e.cle ? r.candidates : r.candidates.slice(0, 3);
    return (
      <span className="vrm-mod-rep" data-republiee={e.a} data-republiee-n={String(r.candidates.length)} data-republiee-identite={r.identite || ''}>
        <b className="vrm-mod-rep-q">{tr('ru.rep.question')}</b>
        {vues.map((c) => { const x = c.annonce; return (
          <span key={c.id} className="vrm-mod-rep-c" data-republiee-candidate={c.id} data-republiee-sure={c.sure ? '1' : '0'}>
            <span className="vrm-mod-rep-ph">{x.photo ? <PhotoVinted src={x.photo} alt="" loading="lazy" decoding="async" repli={null}/> : <Icon name="image" size={16}/>}</span>
            <span className="vrm-mod-rep-t">{x.titre || tr('ru.mod.annonceId', { id: c.id })}{x.prix != null ? ' · ' + euros(x.prix) : ''}{c.sure ? <small>{tr(r.pourquoi === 'photo' ? 'ru.rep.photo' : 'ru.rep.cestElle')}</small> : null}</span>
            <span className="vrm-mod-rep-b">
              <button type="button" className="vrm-mod-rep-oui" data-republiee-oui={c.id} onClick={() => relier(e, c.id)}>{tr('ru.rep.oui')}</button>
              <button type="button" className="vrm-mod-rep-non" data-republiee-non={c.id} onClick={() => refuser(e, c.id)}>{tr('ru.rep.non')}</button>
            </span>
          </span>); })}
        {r.candidates.length > vues.length ? <button type="button" className="vrm-mod-plus" data-republiee-toutes={e.a} onClick={() => setRepTout(e.cle)}>{tr('ru.rep.voir', { n: r.candidates.length })}</button> : null}
      </span>
    );
  };
  const prixDe = (f) => { const p = f && f.price; const v = p && typeof p === 'object' ? p.amount : p; const n = Number(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; };
  const euros = (n) => (n == null ? '' : monnaie(n, 'EUR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: n % 1 ? 2 : 0 }));
  const ligneDisparues = ([u, evts]) => {
    const photos = evts.map((e) => photoDeFiche(ficheDe(e.a))).filter(Boolean).slice(0, 3);
    const nom = nomDe(u) || ('#' + u);
    return (
      <button key={'d:' + u} type="button" className="vrm-mod-disp" data-moderation-disparues={String(evts.length)} data-moderation-groupe="disparue" data-moderation-compte={u} data-moderation-n={evts.length}
        aria-haspopup="dialog" aria-label={tr('ru.mod.disparues', { n: evts.length, compte: nom }) + ' · ' + fenetreGroupe(evts)} onClick={() => { setFeuille(u); setToutes(false); setMenuA(''); }}>
        <span className="vrm-mod-pile" aria-hidden="true" data-moderation-pile={String(photos.length)}>
          {photos.length ? photos.map((ph, i) => <span key={ph + i} className="vrm-mod-pile-ph" style={{ zIndex: 3 - i }}><PhotoVinted src={ph} alt="" loading="lazy" decoding="async" repli={null}/></span>)
            : <span className="vrm-mod-pile-ph vrm-mod-pile-vide"><Icon name="image" size={18}/></span>}
          {/* (29 nov., aujourdhui-leger) Plus de pastille « 5 » sur la pile : le titre juste à côté dit déjà « 5 annonces disparues » (§7 : le même nombre ne s'écrit pas deux fois). */}
        </span>
        <span className="vrm-mod-disp-texte">
          <span className="vrm-mod-disp-titre" data-moderation-groupe-titre="">{insecable(tr('ru.mod.disparuesCourt', { n: evts.length }))}</span>
          {/* (25 nov., Julien : « trop de texte ») « 5 annonces disparues » puis « shop_cancale · 21–23 nov. » ; la phrase entière au lecteur d'écran. */}
          <span className="vrm-mod-disp-quand" data-moderation-fenetre="">{nom + ' · ' + fenetreCourte(evts)}</span>
        </span>
        <span className="vrm-mod-chev" aria-hidden="true"><Icon name="chevron" size={18}/></span>
      </button>
    );
  };
  const groupeOuvert = feuille ? (groupes.find(([u]) => u === feuille) || null) : null;
  const feuilleDisparues = groupeOuvert ? (() => {
    const [u, evts] = groupeOuvert;
    const vues = toutes ? evts : evts.slice(0, PHOTOS_VISIBLES);
    const reste = evts.length - vues.length;
    return (
      <Feuille ouverte onFermer={() => { const r = Object.keys(relies); if (r.length) marquerVu(r); setRelies({}); setFeuille(''); setMenuA(''); setRepTout(''); }} titre={tr('ru.mod.titreFeuille', { compte: nomDe(u) || ('#' + u) })}
        attrs={{ 'data-moderation-feuille': u, 'data-moderation-feuille-n': String(evts.length) }}
        pied={<div className="vrm-mod-gestes">
          {/* LE geste : ouvrir la messagerie Vinted (Vinted y dit pourquoi il a retiré une annonce). Toujours visible. */}
          <Bouton variante="plein" large icone={<Icon name="chat" size={18}/>} onClick={() => { try { window.open('https://www.vinted.fr/inbox', '_blank', 'noopener,noreferrer'); } catch (_) {} }} attrs={{ 'data-moderation-geste': 'disparue', 'data-href': 'https://www.vinted.fr/inbox' }}>{tr('ru.mod.messages')}</Bouton>
          <Bouton variante="teinte" large icone={<Icon name="check" size={18}/>} onClick={() => { marquerVu([...evts.map((e) => e.cle), ...Object.keys(relies)]); setRelies({}); setFeuille(''); }} attrs={{ 'data-moderation-tout-vu': 'feuille', 'data-moderation-groupe-vu': u }}>{tr('ru.mod.toutVu')}</Bouton>
        </div>}>
        {/* La fenêtre (≤ 8 mots, la même source que la ligne : `fenetreGroupe`) ; l'explication entière sous « Pourquoi ? », une fois. */}
        <p className="vrm-mod-phrase" data-moderation-phrase="">{fenetreGroupe(evts)}</p>
        <div className="vrm-mod-pourquoi"><Pourquoi attrs={{ 'data-moderation-pourquoi': 'disparue' }}>{tr('modc.pourquoiDisparue', { n: evts.length })}</Pourquoi></div>
        <ArretModerationCompte uid={u}/>
        <ul className="vrm-mod-grille" data-moderation-grille={String(evts.length)}>
          {vues.map((e) => { const f = ficheDe(e.a); const ph = photoDeFiche(f); const px = prixDe(f); const num = f && f.numero != null && f.numero !== '' ? String(f.numero) : null; const rp = republiee(e);
            return (
              <li key={e.cle} className={'vrm-mod-case' + (rp ? ' vrm-mod-case-rep' : '')} data-moderation-case={e.a} data-moderation-item={e.a || undefined} data-moderation-photo={ph ? '1' : '0'}>
                <span className="vrm-mod-case-ph">
                  {ph ? <PhotoVinted src={ph} alt="" loading="lazy" decoding="async" repli={null}/> : <span className="vrm-mod-case-vide" aria-hidden="true"><Icon name="image" size={28}/></span>}
                  {num ? <b className="vrm-mod-num" data-moderation-num={num}>{'N°' + num}</b> : null}
                </span>
                <span className="vrm-mod-case-titre">{(f && f.title) || tr('ru.mod.annonceId', { id: e.a })}</span>
                {px != null ? <span className="vrm-mod-case-pied">{euros(px)}</span> : null}
                <button type="button" className="vrm-mod-case-menu" aria-label={tr('ru.mod.menu')} aria-expanded={menuA === e.cle} data-moderation-menu={e.a} onClick={() => setMenuA(menuA === e.cle ? '' : e.cle)}><Icon name="more" size={20}/></button>
                {rp}
                {menuA === e.cle ? <span className="vrm-mod-case-choix" role="menu">
                  <button type="button" role="menuitem" data-moderation-moi={e.cle} onClick={() => { marquerVu([e.cle, e.cle + ':moi']); setMenuA(''); }}>{tr('ru.mod.moi')}</button>
                  <button type="button" role="menuitem" data-moderation-vu={e.cle} onClick={() => { marquerVu([e.cle]); setMenuA(''); }}>{tr('ru.mod.vu')}</button>
                </span> : null}
              </li>
            ); })}
        </ul>
        {reste > 0 ? <button type="button" className="vrm-mod-plus" data-moderation-plus={reste} onClick={() => setToutes(true)}>{tr('modc.voirAutres', { n: reste })}</button> : null}
      </Feuille>
    );
  })() : null;
  if (!autres.length && !revenues.length) return (
    <section className="vrm-moderation vrm-moderation-compacte" data-moderation={liste.length} aria-label={tr('ru.mod.aria')}>
      {groupes.map(ligneDisparues)}
      {feuilleDisparues}
    </section>
  );
  return (
    <section className="vrm-moderation" data-moderation={liste.length} aria-label={tr('modc.aria')}>
      {groupes.map(ligneDisparues)}
      {feuilleDisparues}
      <div className="vrm-moderation-tete">
        <h2 className="vrm-moderation-titre">{!autres.length ? tr('mod5438.titreVisible') : autres.length > 1 ? tr('modc.titre', { n: autres.length }) : tr('modc.titreUn')}</h2>
        {/* « Tout est vu » de la carte range TOUT ce qu'elle montre, disparues comprises (sinon la carte reste). */}
        {liste.length + revenues.length > 1 ? <button type="button" className="vrm-lien-action vrm-moderation-tout" data-moderation-tout-vu="" onClick={() => marquerVu(liste.map((e) => e.cle).concat(revenues.map((e) => e.cle + ':f')))}>{tr('modc.toutVu')}</button> : null}
      </div>
      {autres.map((e) => {
        const num = e.a && fiches[e.a] && fiches[e.a].numero ? fiches[e.a].numero : null;
        const t = e.s === 'masquee' ? texteMasquee(e, { numero: num, nom: nomDe(e.compte) }) : texteEvenementTr(e, { numero: num, nom: nomDe(e.compte) });
        if (!t) return null;
        return (
          <div key={e.cle} className="vrm-moderation-ligne" data-moderation-sorte={e.s} data-moderation-raison={e.s === 'masquee' ? (e.r ? (e.c || 'autre') : 'inconnue') : undefined} data-moderation-compte={e.compte} data-moderation-item={e.a || undefined}>
            <div className="vrm-moderation-corps">
              <div className="vrm-moderation-quoi">{t.titre}</div>
              <div className="vrm-moderation-quand">{t.quand}</div>
              <div className="vrm-moderation-detail">{t.detail}</div>
            </div>
            <div className="vrm-moderation-gestes">
              <a className="vrm-moderation-geste" href={t.lien} target="_blank" rel="noopener noreferrer" data-moderation-geste={e.s}>{e.s === 'masquee' ? tr('mod5438.verifier') : t.geste}</a>
              {e.s === 'masquee' && e.a ? <a className="vrm-moderation-vu" href={`https://www.vinted.fr/items/${e.a}/edit`} target="_blank" rel="noopener noreferrer" data-moderation-modifier={e.a}>{tr('mod5438.modifier')}</a> : null}
              {e.s === 'masquee' ? <a className="vrm-moderation-vu" href="https://www.vinted.fr/help" target="_blank" rel="noopener noreferrer" data-moderation-contacter="">{tr('mod5438.contacter')}</a> : null}
              <button type="button" className="vrm-moderation-vu" data-moderation-vu={e.cle} onClick={() => marquerVu([e.cle])}>{tr('mod5438.cestVu')}</button>
            </div>
          </div>
        );
      })}
      {revenues.map((e) => {
        const num = e.a && fiches[e.a] && fiches[e.a].numero ? fiches[e.a].numero : null;
        const art = e.ti ? (e.ta ? tr('mod5428.articleTaille', { titre: e.ti, taille: e.ta }) : tr('mod5428.article', { titre: e.ti })) : num ? 'N°' + num : tr('mod5428.articleId', { id: e.a || '' });
        return (
          <div key={e.cle + ':f'} className="vrm-moderation-ligne" data-moderation-sorte="visible" data-moderation-compte={e.compte} data-moderation-item={e.a || undefined}>
            <div className="vrm-moderation-corps">
              <div className="vrm-moderation-quoi">{tr('mod5438.visible', { article: art })}</div>
              <div className="vrm-moderation-quand">{dateLoc(e.f, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}{nomDe(e.compte) ? ' · ' + nomDe(e.compte) : ''}</div>
              <div className="vrm-moderation-detail">{tr('mod5438.visibleDetail')}</div>
            </div>
            <div className="vrm-moderation-gestes">
              <a className="vrm-moderation-geste" href={`https://www.vinted.fr/items/${e.a}`} target="_blank" rel="noopener noreferrer" data-moderation-geste="visible">{tr('mod5438.verifier')}</a>
              <button type="button" className="vrm-moderation-vu" data-moderation-vu={e.cle + ':f'} onClick={() => marquerVu([e.cle + ':f'])}>{tr('mod5438.cestVu')}</button>
            </div>
          </div>
        );
      })}
    </section>
  );
}
