// ══════════════════════════════════════════════════════════════════════════════
//  « SCANNER UNE PHOTO » — LA FEUILLE (20 déc. 2026, lot scanner-filigrane)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (20 déc.) : « un endroit où on peut scanner une photo et VRM te dit s'il y a un filigrane avec un numéro ».
// Une feuille : il choisit une ou plusieurs photos (iPhone : l'appareil ou la photothèque, `accept="image/*"`) ; chaque photo
// est lue HORS de l'interface (src/scanner/scanner.worker.js ; sans Worker, la même règle ici entre deux images) ; le verdict
// (src/scanner/regle.js) dit UN des trois états : trouvé (l'article, son N°, sa photo, ses sites, un toucher ouvre SA fiche ;
// ou « article introuvable » avec le code lu), aucun filigrane lu (pas une preuve d'absence), pas su (la raison).
// Quelle marque a parlé (à clé ou ancienne) n'est dit que sous « Pourquoi ? ». Rien n'est écrit, rien ne part du téléphone.
// Ouverte par `vrm:scanner-filigrane` (src/scanner/ouvrir.js) ; montée à la demande par la coque (src/App.jsx).
import { filigraneIci } from '../abonnement/filigraneOffre.js';   // (21 déc.) le scanner du filigrane : Tout VRM seul
import LigneFiligraneOffre from '../abonnement/LigneFiligraneOffre.jsx';
import React from 'react';
import { tr } from '../i18n/index.js';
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
  const [etat, setEtat] = React.useState({ phase: 'choix' });   // choix · lecture { i, n } · fini { verdict, photo }
  const urlRef = React.useRef('');
  React.useEffect(() => () => { if (urlRef.current) { try { URL.revokeObjectURL(urlRef.current); } catch (_) {} } }, []);
  const choisir = () => { const i = ref.current; if (i) { i.value = ''; i.click(); } };
  const lire = async (liste) => {
    const fichiers = Array.from(liste || []).filter((f) => f && (!f.type || /^image\//.test(f.type))).slice(0, MAX_PHOTOS);
    if (!fichiers.length) return;
    const cle = (() => { try { const lu = M.load('vrm_cle_marque', null); return lu && typeof lu === 'object' ? String(lu.cle || '') : ''; } catch (_) { return ''; } })();
    if (urlRef.current) { try { URL.revokeObjectURL(urlRef.current); } catch (_) {} }
    urlRef.current = ''; try { urlRef.current = URL.createObjectURL(fichiers[0]); } catch (_) {}
    setEtat({ phase: 'lecture', i: 0, n: fichiers.length });
    const lectures = [];
    for (let i = 0; i < fichiers.length; i++) {
      setEtat({ phase: 'lecture', i, n: fichiers.length });
      lectures.push(await lireFichier(fichiers[i], cle));
    }
    const fiches = (() => { try { return M.load('vrm_fiches_neuves', {}) || {}; } catch (_) { return {}; } })();
    const verdict = verdictScan({ lectures, cle, fiches, ...(M.cleNum ? { cleNum: M.cleNum } : {}) });
    setEtat({ phase: 'fini', verdict, photo: urlRef.current, cleAbsente: !cle });
  };
  const v = etat.phase === 'fini' ? etat.verdict : null;
  const sites = React.useMemo(() => {
    if (!v || v.etat !== 'trouve' || !v.fiche) return [];
    try {
      const c = M.cleNum ? { cle: M.cleNum } : {};
      const index = indexVinted({ annonces: M.load('vinted_annonce_numeros', {}) || {}, ventes: M.load('vinted_sale_overrides', {}) || {}, ...c });
      const e = etatArticle(v.fiche, { index, physiques: null, sites: null, ...c });
      return SITES_ARTICLE.filter((s) => ['vendu', 'vente', 'en-ligne', 'publie', 'poste'].includes(e.sites[s]));
    } catch (_) { return []; }
  }, [v]); // eslint-disable-line react-hooks/exhaustive-deps

  const pied = etat.phase === 'lecture' || !filigraneIci().ok ? null : (
    <Bouton variante="plein" icone={<Glyphe nom="scan" taille={20}/>} onClick={choisir} attrs={{ 'data-fgs-choisir': '' }}>
      {etat.phase === 'fini' ? tr('fgs.autre') : tr('fgs.choisir')}</Bouton>);
  const pourquoi = v ? [
    v.par === 'cle' ? tr('fgs.p.cle') : v.par === 'ancien' ? tr('fgs.p.ancien') : '',
    tr('fgs.p.lues', { n: v.n }),
    v.illisibles ? tr('fgs.p.illisibles', { n: v.illisibles }) : '',
    etat.cleAbsente ? tr('fgs.p.sansCle') : '',
    tr('fgs.p.regle'),
  ].filter(Boolean).join(' ') : '';
  const titreArticle = v && v.fiche ? (String(v.fiche.titre || '').trim() || tr('fgs.sansTitre')) : '';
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
        <div className="fgs-accueil" role="status" aria-live="polite" data-fgs-lecture={`${etat.i + 1}/${etat.n}`}>
          <span className="fgs-rond fgs-rond-lit" aria-hidden="true"><Glyphe nom="scan" taille={28}/></span>
          <p className="fgs-phrase">{etat.n > 1 ? tr('fgs.lecture.n', { i: etat.i + 1, n: etat.n }) : tr('fgs.lecture')}</p>
          <span className="fgs-barre" aria-hidden="true"><span style={{ width: `${Math.round(((etat.i + 0.5) / etat.n) * 100)}%` }}/></span>
        </div>) : null}
      {v ? (
        <div className="fgs-verdict" role="status" aria-live="polite">
          {v.etat === 'trouve' ? (
            <div className="fgs-trouve" data-fgs-trouve={v.numero} data-fgs-fiche={v.fiche.id}>
            <p className="fgs-titre fgs-titre-grand">{tr('fgs.trouve', { n: v.numero })}</p>
            <Groupe>
              <Rangee titre={titreArticle} lignes={2}
                sousTitre={sites.length ? sites.map((s) => tr('fgs.site.' + s)).join(' · ') : tr('fgs.pasPublie')}
                vignette={etat.photo ? <Vignette taille={56} image={<img src={etat.photo} alt="" draggable="false"/>}/> : <Vignette taille={56}/>}
                fin="chevron" onClick={() => ouvrirFiche && ouvrirFiche(v.fiche)} attrs={{ 'data-fgs-ouvrir': v.fiche.id, 'data-fgs-sites': sites.join(',') }}/>
            </Groupe>
            </div>) : null}
          {v.etat === 'introuvable' ? (
            <div className="fgs-accueil" data-fgs-introuvable={v.code}>
              <span className="fgs-rond" aria-hidden="true"><Glyphe nom="info" taille={26}/></span>
              <p className="fgs-titre">{tr('fgs.introuvable')}</p>
              <p className="fgs-phrase">{v.par === 'ancien' ? tr('fgs.codeN', { n: v.code }) : tr('fgs.code', { c: v.code })}</p>
            </div>) : null}
          {v.etat === 'rien' ? (
            <div className="fgs-accueil" data-fgs-rien="">
              <span className="fgs-rond" aria-hidden="true"><Glyphe nom="image" taille={26}/></span>
              <p className="fgs-titre">{tr('fgs.rien')}</p>
              <p className="fgs-phrase">{tr('fgs.rien.pasPreuve')}</p>
            </div>) : null}
          {v.etat === 'passu' ? (
            <div className="fgs-accueil" data-fgs-passu={v.raison}>
              <span className="fgs-rond" aria-hidden="true"><Glyphe nom="info" taille={26}/></span>
              <p className="fgs-titre">{tr('fgs.passu')}</p>
              <p className="fgs-phrase">{tr('fgs.raison.' + v.raison)}</p>
            </div>) : null}
          <Pourquoi attrs={{ 'data-fgs-pourquoi': v.par || '' }}>{pourquoi}</Pourquoi>
        </div>) : null}
    </Feuille>
  );
}
export default ScannerFiligrane;
