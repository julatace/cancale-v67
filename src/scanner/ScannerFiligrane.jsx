// ══════════════════════════════════════════════════════════════════════════════
//  « SCANNER UNE PHOTO » — LA FEUILLE (20 déc. 2026, lot scanner-filigrane)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (20 déc.) : « un endroit où on peut scanner une photo et VRM te dit s'il y a un filigrane avec un numéro ».
// Une feuille : il choisit une ou plusieurs photos (iPhone : l'appareil ou la photothèque, `accept="image/*"`) ; chaque photo
// est lue HORS de l'interface (src/scanner/scanner.worker.js ; sans Worker, la même règle ici entre deux images) ; le verdict
// (src/scanner/regle.js) dit UN des trois états : trouvé (l'article, son N°, sa photo, ses sites, un toucher ouvre SA fiche ;
// ou « article introuvable » avec le code lu), aucun filigrane lu (pas une preuve d'absence), pas su (la raison).
// Quelle marque a parlé (à clé ou ancienne) n'est dit que sous « Pourquoi ? ». Rien n'est écrit, rien ne part du téléphone.
// (21 déc., scanner-introuvable) Avant de juger, la feuille RELIT le nuage (`M.relire`, 6 s au plus) : un dossier ou une
// republication à la main faits sur l'ordinateur sont connus du téléphone. Elle cherche l'identifiant dans TOUS ses dossiers
// (sans N°, retirés), ses republications à la main (`vrm_repub_main`), puis les annonces où l'extension l'a lu. Personne ⇒
// « Aucun de tes articles ne porte ce filigrane », l'heure de la dernière lecture, et sous « Pourquoi ? » les causes et le code.
// Seul geste écrit : « Remettre » un dossier retiré, sur SON toucher.
// (21 déc., Julien : « il y a pas d'animation, je ne sais pas s'il lit ») La lecture SE VOIT : la photo, une ligne qui la
// balaie, l'étape (« Lecture du filigrane… » puis « Recherche de l'article… »), « Photo 2 sur 3 » ; puis l'article arrive en
// glissant. Mouvement réduit ⇒ aucune animation, les mêmes textes.
// Ouverte par `vrm:scanner-filigrane` (src/scanner/ouvrir.js) ; montée à la demande par la coque (src/App.jsx).
import { filigraneIci } from '../abonnement/filigraneOffre.js';   // (21 déc.) le scanner du filigrane : Tout VRM seul
import LigneFiligraneOffre from '../abonnement/LigneFiligraneOffre.jsx';
import { InviteFiligrane } from '../reconnu/Decouverte.jsx';   // (27 déc.) rien de reconnu : comment l'être la prochaine fois
import React from 'react';
import { tr, dateRelative, date as dateLangue } from '../i18n/index.js';
import { Feuille } from '../natif/Feuille.jsx';
import { Groupe } from '../natif/Groupe.jsx';
import { Rangee, Vignette } from '../natif/Rangee.jsx';
import { Bouton } from '../natif/Bouton.jsx';
import { Pourquoi } from '../natif/Actions.jsx';
import { Glyphe } from '../natif/icones.jsx';
import { lirePhoto, verdictScan } from './regle.js';
import { etatArticle, indexVinted, SITES_ARTICLE } from '../atelier/articles.js';
import '../enAttente/en-attente.css';

const MAX_PHOTOS = 6;
const str = (x) => String(x == null ? '' : x).trim();
// ── LA LECTURE D'UNE PHOTO : le Worker d'abord, sinon ici (l'écran respire entre deux photos) ─────────────────────────────
let _travail = null; let _n = 0; const _attentes = new Map();
function travail() {
  if (_travail !== null) return _travail;
  try {
    if (typeof Worker !== 'function' || typeof OffscreenCanvas === 'undefined') { _travail = false; return _travail; }
    _travail = new Worker(new URL('./scanner.worker.js', import.meta.url), { type: 'module' });
    _travail.onmessage = (e) => { const r = e.data || {}; const f = _attentes.get(r.n); if (f) { _attentes.delete(r.n); f(r); } };
    _travail.onerror = () => { for (const f of _attentes.values()) f(null); _attentes.clear(); _travail = false; };
  } catch (_) { _travail = false; }
  return _travail;
}
const souffle = () => new Promise((r) => setTimeout(r, 0));
const auPlus = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise((r) => setTimeout(() => r(null), ms))]);
// « il y a 3 minutes » : l'unité qui tient (minutes, heures, jours).
const ilYa = (ms) => { const m = Math.max(0, Math.round((Date.now() - ms) / 60000)); return m < 60 ? dateRelative(-m, 'minute') : m < 48 * 60 ? dateRelative(-Math.round(m / 60), 'hour') : dateRelative(-Math.round(m / 1440), 'day'); };
async function lireIci(fichier, cle) {
  await souffle();
  try {
    const bm = await createImageBitmap(fichier);
    const w = bm.width, h = bm.height;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(bm, 0, 0); try { bm.close(); } catch (_) {}
    return lirePhoto(g.getImageData(0, 0, w, h).data, w, h, cle);
  } catch (_) { return { erreur: 'illisible' }; }
}
async function lireFichier(fichier, cle) {
  const w = travail();
  if (w) {
    const r = await new Promise((ok) => { const n = ++_n; _attentes.set(n, ok); try { w.postMessage({ n, blob: fichier, cle }); } catch (_) { _attentes.delete(n); ok(null); } });
    if (r && r.ok && r.lecture) return r.lecture;
  }
  return lireIci(fichier, cle);
}

// La clé d'un N° : `cleNum` de l'app (M.cleNum) ; sans elle, celle de src/scanner/regle.js et d'src/atelier/articles.js (leurs défauts).

export function ScannerFiligrane({ ouverte = true, onFermer, M, ouvrirFiche }) {
  const ref = React.useRef(null);
  // choix · lecture { i, n, etape: 'filigrane' | 'article', photo } · fini { verdict, photo, vuAt, annoncesLues }
  const [etat, setEtat] = React.useState({ phase: 'choix' });
  const [remise, setRemise] = React.useState('');
  const urlsRef = React.useRef([]);
  const vider = () => { for (const u of urlsRef.current) { try { URL.revokeObjectURL(u); } catch (_) {} } urlsRef.current = []; };
  React.useEffect(() => vider, []);
  const choisir = () => { const i = ref.current; if (i) { i.value = ''; i.click(); } };
  const lire = async (liste) => {
    const fichiers = Array.from(liste || []).filter((f) => f && (!f.type || /^image\//.test(f.type))).slice(0, MAX_PHOTOS);
    if (!fichiers.length) return;
    const cle = (() => { try { const lu = M.load('vrm_cle_marque', null); return lu && typeof lu === 'object' ? String(lu.cle || '') : ''; } catch (_) { return ''; } })();
    vider(); setRemise('');
    const urls = fichiers.map((f) => { try { return URL.createObjectURL(f); } catch (_) { return ''; } });
    urlsRef.current = urls.filter(Boolean);
    const n = fichiers.length;
    setEtat({ phase: 'lecture', i: 0, n, etape: 'filigrane', photo: urls[0] });
    // Le nuage se relit PENDANT la lecture des photos ; le verdict l'attend (6 s au plus).
    const relu = typeof M.relire === 'function' ? auPlus(M.relire(), 6000) : null;
    const lectures = [];
    for (let i = 0; i < n; i++) {
      setEtat({ phase: 'lecture', i, n, etape: 'filigrane', photo: urls[i] });
      lectures.push(await lireFichier(fichiers[i], cle));
    }
    setEtat({ phase: 'lecture', i: n - 1, n, etape: 'article', photo: urls[0] });
    if (relu) await relu;
    const lu = (k) => { try { const x = M.load(k, {}); return x && typeof x === 'object' ? x : {}; } catch (_) { return {}; } };
    const donnees = { lectures, cle, fiches: lu('vrm_fiches_neuves'), suivis: lu('vrm_repub_main'), numerosAnnonces: lu('vinted_annonce_numeros'), ...(M.cleNum ? { cleNum: M.cleNum } : {}) };
    let verdict = verdictScan(donnees);
    // Personne ne porte la marque à clé : les annonces où l'extension l'a lue (lecture seule, 6 s au plus ; ratée ⇒ rien).
    let annoncesLues = null;
    if (verdict.etat === 'introuvable' && verdict.par === 'cle' && typeof M.marquesAnnonces === 'function') {
      annoncesLues = await auPlus(M.marquesAnnonces(), 6000);
      if (annoncesLues && typeof annoncesLues === 'object') verdict = verdictScan({ ...donnees, annonces: annoncesLues });
    }
    const vuAt = typeof M.vuAt === 'function' ? Number(M.vuAt()) || 0 : null;
    setEtat({ phase: 'fini', verdict, photo: urls[0], cleAbsente: !cle, vuAt, annoncesLues: !!annoncesLues });
  };
  const v = etat.phase === 'fini' ? etat.verdict : null;
  const a = v && v.etat === 'trouve' ? v.article || null : null;
  const sites = React.useMemo(() => {
    if (!a || !a.fiche || !str(a.fiche.numero)) return [];
    try {
      const c = M.cleNum ? { cle: M.cleNum } : {};
      const index = indexVinted({ annonces: M.load('vinted_annonce_numeros', {}) || {}, ventes: M.load('vinted_sale_overrides', {}) || {}, ...c });
      const e = etatArticle(a.fiche, { index, physiques: null, sites: null, ...c });
      return SITES_ARTICLE.filter((s) => ['vendu', 'vente', 'en-ligne', 'publie', 'poste'].includes(e.sites[s]));
    } catch (_) { return []; }
  }, [a]); // eslint-disable-line react-hooks/exhaustive-deps
  // Le compte d'une republication à la main (sa destination, sinon son compte d'origine) : son NOM, jamais deviné.
  const compte = React.useMemo(() => {
    const sv = a && a.suivi; const uid = sv ? str(/^\d{1,15}$/.test(str(sv.dest)) ? sv.dest : sv.uid) : '';
    if (!uid || typeof M.nomCompte !== 'function') return '';
    try { return str(M.nomCompte(uid)); } catch (_) { return ''; }
  }, [a]); // eslint-disable-line react-hooks/exhaustive-deps

  const pied = etat.phase === 'lecture' || !filigraneIci().ok ? null : (
    <Bouton variante="plein" icone={<Glyphe nom="scan" taille={20}/>} onClick={choisir} attrs={{ 'data-fgs-choisir': '' }}>
      {etat.phase === 'fini' ? tr('fgs.autre') : tr('fgs.choisir')}</Bouton>);
  const pourquoi = v ? [
    v.etat === 'introuvable' ? (v.par === 'ancien' ? tr('fgs.p.codeN', { n: v.code }) : tr('fgs.p.code', { c: v.code })) : '',
    v.etat === 'introuvable' ? tr('fgs.p.causes') : '',
    v.etat === 'introuvable' ? tr(etat.annoncesLues ? 'fgs.p.cherche3' : 'fgs.p.cherche') : '',
    a && a.source === 'repub' ? tr('fgs.p.repub') : a && a.source === 'annonce' ? tr('fgs.p.annonce') : '',
    v.par === 'cle' ? tr('fgs.p.cle') : v.par === 'ancien' ? tr('fgs.p.ancien') : '',
    tr('fgs.p.lues', { n: v.n }),
    v.illisibles ? tr('fgs.p.illisibles', { n: v.illisibles }) : '',
    etat.cleAbsente ? tr('fgs.p.sansCle') : '',
    tr('fgs.p.regle'),
  ].filter(Boolean).join(' ') : '';
  const titreArticle = a ? (str(a.titre) || tr('fgs.sansTitre')) : '';
  // Le toucher de l'article : SA fiche (l'atelier) ; une republication à la main ou une annonce lue : l'annonce sur Vinted.
  const ouvrirArticle = () => {
    if (!a) return;
    if (a.fiche) { if (ouvrirFiche) ouvrirFiche(a.fiche); return; }
    const id = str(a.annonceId);
    if (/^\d{4,15}$/.test(id)) { try { window.open(`https://${/^[\w.-]+$/.test(str(a.domain)) ? str(a.domain) : 'www.vinted.fr'}/items/${id}`, '_blank', 'noopener'); } catch (_) {} }
  };
  const sousTitre = !a ? '' : [
    sites.length ? sites.map((x) => tr('fgs.site.' + x)).join(' · ') : a.source === 'repub' ? tr('fgs.repub') : a.source === 'annonce' ? tr('fgs.annonceVue') : tr('fgs.pasPublie'),
    compte,
  ].filter(Boolean).join(' · ');
  const remettre = () => {
    if (!a || !a.fiche || typeof M.modifierArticleEnAttente !== 'function') return undefined;
    try { M.modifierArticleEnAttente(a.fiche.id, { retireeAt: null }); setRemise(a.fiche.id); return undefined; } catch (_) { return Promise.reject(new Error(tr('fgs.remisRate'))); }
  };
  const vu = etat.phase === 'fini' ? etat.vuAt : null;
  const retireeVisible = !!(v && v.retiree && a && a.fiche);
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('fgs.titre')} pied={pied} attrs={{ 'data-fgs': '', 'data-fgs-phase': etat.phase, 'data-fgs-etat': v ? v.etat : undefined }}>
      <input ref={ref} type="file" accept="image/*" multiple hidden onChange={(e) => lire(e.target.files)} data-fgs-fichier="" aria-label={tr('fgs.choisir')}/>
      {!filigraneIci().ok ? <LigneFiligraneOffre raison={filigraneIci().raison}/> : null}
      {etat.phase === 'choix' && filigraneIci().ok ? (
        <div className="fgs-accueil">
          <span className="fgs-rond" aria-hidden="true"><Glyphe nom="scan" taille={28}/></span>
          <p className="fgs-phrase">{tr('fgs.intro')}</p>
        </div>) : null}
      {etat.phase === 'lecture' ? (
        <div className="fgs-accueil" role="status" aria-live="polite" data-fgs-lecture={`${etat.i + 1}/${etat.n}`} data-fgs-etape={etat.etape}>
          <span className="fgs-cadre" aria-hidden="true">
            {etat.photo ? <img src={etat.photo} alt="" draggable="false"/> : <Glyphe nom="scan" taille={28}/>}
            <span className="fgs-balai"/>
          </span>
          <p className="fgs-titre" key={etat.etape}>{etat.etape === 'article' ? tr('fgs.recherche') : tr('fgs.lecture')}</p>
          {etat.n > 1 ? <p className="fgs-phrase" data-fgs-compte="">{tr('fgs.photoSur', { i: etat.i + 1, n: etat.n })}</p> : null}
          <span className="fgs-barre" aria-hidden="true"><span style={{ width: `${Math.round(((etat.etape === 'article' ? etat.n : etat.i + 0.5) / (etat.n + 0.5)) * 100)}%` }}/></span>
        </div>) : null}
      {v ? (
        <div className="fgs-verdict" role="status" aria-live="polite">
          {v.etat === 'trouve' ? (
            <div className="fgs-trouve fgs-arrive" data-fgs-trouve={v.numero || ''} data-fgs-fiche={a && a.fiche ? a.fiche.id : undefined} data-fgs-source={a ? a.source : undefined}
              data-fgs-sans-numero={v.sansNumero ? '1' : undefined} data-fgs-retiree={retireeVisible && remise !== a.fiche.id ? '1' : undefined}>
            <p className="fgs-titre fgs-titre-grand">{v.numero ? tr('fgs.trouve', { n: v.numero }) : tr('fgs.trouveSansN')}</p>
            <Groupe>
              <Rangee titre={titreArticle} lignes={2} sousTitre={sousTitre}
                vignette={etat.photo ? <Vignette taille={56} image={<img src={etat.photo} alt="" draggable="false"/>}/> : <Vignette taille={56}/>}
                fin="chevron" onClick={ouvrirArticle} attrs={{ 'data-fgs-ouvrir': a ? (a.fiche ? a.fiche.id : str(a.annonceId)) : '', 'data-fgs-sites': sites.join(','), 'data-fgs-compte': compte || undefined }}/>
            </Groupe>
            {v.sansNumero ? (
              <div className="fgs-note" data-fgs-note="sans-numero">
                <p className="fgs-titre">{tr('fgs.sansNumero')}</p>
                <p className="fgs-phrase">{tr('fgs.sansNumero.geste')}</p>
              </div>) : null}
            {retireeVisible ? (
              <div className="fgs-note" data-fgs-note="retiree">
                <p className="fgs-phrase">{remise === a.fiche.id ? tr('fgs.remis') : tr('fgs.retiree', { d: dateLangue(a.retireeAt, { day: '2-digit', month: '2-digit' }) })}</p>
                {remise === a.fiche.id || typeof M.modifierArticleEnAttente !== 'function' ? null : (
                  <Bouton variante="teinte" icone={<Glyphe nom="undo" taille={18}/>} onClick={remettre} attrs={{ 'data-fgs-remettre': a.fiche.id }}>{tr('fgs.remettre')}</Bouton>)}
              </div>) : null}
            </div>) : null}
          {v.etat === 'introuvable' ? (
            <div className="fgs-accueil fgs-arrive" data-fgs-introuvable={v.code} data-fgs-vu={vu == null ? undefined : String(vu)}>
              <span className="fgs-rond" aria-hidden="true"><Glyphe nom="info" taille={26}/></span>
              <p className="fgs-titre">{tr('fgs.aucun')}</p>
              <p className="fgs-phrase">{vu ? tr('fgs.lu', { quand: ilYa(vu) }) : vu === 0 ? tr('fgs.luJamais') : tr('fgs.luPasSu')}</p>
            </div>) : null}
          {v.etat === 'rien' ? (
            <div className="fgs-accueil fgs-arrive" data-fgs-rien="">
              <span className="fgs-rond" aria-hidden="true"><Glyphe nom="image" taille={26}/></span>
              <p className="fgs-titre">{tr('fgs.rien')}</p>
              <p className="fgs-phrase">{tr('fgs.rien.pasPreuve')}</p>
            </div>) : null}
          {v.etat === 'passu' ? (
            <div className="fgs-accueil fgs-arrive" data-fgs-passu={v.raison}>
              <span className="fgs-rond" aria-hidden="true"><Glyphe nom="info" taille={26}/></span>
              <p className="fgs-titre">{tr('fgs.passu')}</p>
              <p className="fgs-phrase">{tr('fgs.raison.' + v.raison)}</p>
            </div>) : null}
          {v.etat === 'rien' || v.etat === 'introuvable' ? <InviteFiligrane M={M} moment="nonRelie"/> : null}
          <Pourquoi attrs={{ 'data-fgs-pourquoi': v.par || '' }}>{pourquoi}</Pourquoi>
        </div>) : null}
    </Feuille>
  );
}
export default ScannerFiligrane;
