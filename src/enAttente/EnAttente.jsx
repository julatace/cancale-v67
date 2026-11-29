// ── LE DOSSIER « EN ATTENTE DE PUBLICATION » (29 nov., lot en-attente) ──────────────────────────────────────────────
// En tête d'Annonces, UNE rangée « En attente · N » qui ouvre le dossier (une feuille, 390 d'abord : il est sur son
// téléphone). Dedans : « Nouvel article » (le seul plein) — il dépose TOUTES ses photos d'un coup, VRM réserve le N° (gros,
// à écrire sur le carton), garde l'ordre (réordonnable au doigt), pose la marque si « Marquer mes photos » est allumé ;
// puis, par article : « Enregistrer les photos » (feuille de partage du téléphone), « Copier la description avec le N° »,
// « Publier avec l'extension » (ordinateur), « J'ai posté » (+ « Coller le lien » de l'annonce : son identité).
// « À confirmer » : les annonces / ventes que la numérotation retient faute d'identité (src/enAttente/store.js) — chaque
// candidate avec sa photo, AUCUNE pré-choisie ; SON toucher relie (« C'est N°217 »), ou « Aucune » (règle normale).
// Les règles : src/enAttente.js (§5 : jamais le titre, jamais une ressemblance sans SON toucher). Tout texte par tr().
import React from 'react';
import { Feuille, Groupe, Rangee, Bouton, Plaque, Vignette, Interrupteur, Champ, ListeOrdonnee, Vide, Toast, useOrdinateur } from '../natif/index.js';
import { tr } from '../i18n/index.js';
import { dossierEnAttente, descriptionAvecReference, texteReference, itemIdDuLien, repondre, CLE_FICHES, CLE_REPONSES, CLE_MARQUER } from '../enAttente.js';
import { lireAConfirmer, ecouterAConfirmer } from './store.js';
import { BoutonExtension } from '../BoutonExtension.jsx';
import './en-attente.css';

const app = () => import('../App.jsx');
const lire = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (_) { return d; } };
// L'identifiant d'une annonce Leboncoin dans son lien (« leboncoin.fr/ad/baskets/2934567890 » ou « …/2934567890.htm »).
export function annonceLbcDuLien(texte) {
  const ids = new Set(); const re = /leboncoin\.fr\/(?:ad\/[a-z_]+|[a-z_]+)\/(\d{7,12})(?:\.htm)?(?![0-9])/gi; let m;
  while ((m = re.exec(String(texte || '')))) ids.add(m[1]);
  return ids.size === 1 ? [...ids][0] : null;
}

// Ce que l'app connaît : les fiches, les N° portés par une annonce / une vente / un lien Leboncoin, et comment.
function lireEtat(load) {
  const neuves = load(CLE_FICHES, {}) || {};
  const portes = new Set(), reconnues = {};
  const cle = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); return s; };
  for (const e of Object.values(load('vinted_annonce_numeros', {}) || {})) if (e && e.numero) { portes.add(cle(e.numero)); if (e.enAttente) reconnues[cle(e.numero)] = { ...e.enAttente, ou: 'annonce' }; }
  for (const e of Object.values(load('vinted_sale_overrides', {}) || {})) if (e && e.numero) { portes.add(cle(e.numero)); if (e.enAttente && !reconnues[cle(e.numero)]) reconnues[cle(e.numero)] = { ...e.enAttente, ou: 'vente' }; }
  for (const n of Object.values(load('vrm_lbc_liens', {}) || {})) if (n) portes.add(cle(n));
  for (const f of Object.values(neuves)) if (f && f.lienLbc && f.lienLbc.at && !reconnues[cle(f.numero)]) reconnues[cle(f.numero)] = { par: 'lien', at: f.lienLbc.at, ou: 'leboncoin' };
  return { neuves, portes, reconnues, cle };
}

// `deps` : ce que l'app fournit (load, save, emettreClesRelues, cleNum, STUDIO_BASE, creerArticleEnAttente,
// modifierArticleEnAttente) — par défaut le module App, chargé une fois ; le banc passe les siens (base inventée).
export default function DossierEnAttente({ deps = null }) {
  const [M, setM] = React.useState(deps);
  const [, maj] = React.useReducer((x) => x + 1, 0);
  const [ouvert, setOuvert] = React.useState(false);
  const [aConf, setAConf] = React.useState(lireAConfirmer());
  React.useEffect(() => { if (deps) return undefined; let vivant = true; app().then((m) => { if (vivant) setM(m); }); return () => { vivant = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    const off = ecouterAConfirmer((e) => setAConf(e));
    const f = (e) => { const k = e && e.detail && e.detail.k; if (!k || k === CLE_FICHES || k === CLE_REPONSES || k === 'vinted_annonce_numeros' || k === 'vinted_sale_overrides' || k === 'vrm_lbc_liens') maj(); };
    window.addEventListener('vrm:save', f); window.addEventListener('vrm:en-attente', maj);
    // Un lien PARTAGÉ vers VRM (Android : Partager → VRM, `share_target`) : ?enattente=lien&lien=<id>
    let lienPartage = null;
    try { const u = new URL(window.location.href); if (u.searchParams.get('enattente') === 'lien') { lienPartage = u.searchParams.get('lien') || ''; setOuvert(true); } } catch (_) {}
    if (lienPartage) window.__vrmLienPartage = lienPartage;
    return () => { off(); window.removeEventListener('vrm:save', f); window.removeEventListener('vrm:en-attente', maj); };
  }, []);
  if (!M) return null;
  const etat = lireEtat(M.load);
  const enAttenteConf = [...(aConf.annonces || []), ...(aConf.ventes || [])];
  const ficheConf = new Set(enAttenteConf.flatMap((x) => (x.candidats || []).map((c) => String(c.fiche.id))));
  const d = dossierEnAttente(etat.neuves, { portes: etat.portes, aConfirmer: ficheConf, reconnues: etat.reconnues, cle: etat.cle });
  const total = d['a-confirmer'].length + d['a-poster'].length + d['pas-vue'].length;
  const sous = enAttenteConf.length ? tr('ea.rangee.aConfirmer', { n: enAttenteConf.length })
    : d['pas-vue'].length ? tr('ea.rangee.pasVues', { n: d['pas-vue'].length }) : total ? tr('ea.rangee.aPoster', { n: d['a-poster'].length }) : tr('ea.rangee.vide');
  return (
    <>
      <Groupe attrs={{ 'data-ea-dossier': String(total), 'data-ea-confirmer': String(enAttenteConf.length) }}>
        <Rangee titre={tr('ea.titre')} sousTitre={sous} ton={enAttenteConf.length ? 'ambre' : 'neutre'} valeur={total ? String(total) : null} fin="chevron"
          onClick={() => setOuvert(true)} attrs={{ 'data-ea-ouvrir': '' }}/>
      </Groupe>
      <Dossier M={M} ouvert={ouvert} onFermer={() => setOuvert(false)} d={d} conf={enAttenteConf} etat={etat} maj={maj}/>
    </>
  );
}

const PAR = { lien: 'ea.par.lien', reference: 'ea.par.reference', marque: 'ea.par.marque', toucher: 'ea.par.toucher' };

function Dossier({ M, ouvert, onFermer, d, conf, etat, maj }) {
  const [creer, setCreer] = React.useState(false);
  const [fiche, setFiche] = React.useState(null);
  const [vignettes, setVignettes] = React.useState({});
  const [dit, setDit] = React.useState(null);
  const toutes = [...d['a-confirmer'], ...d['a-poster'], ...d['pas-vue'], ...d.reconnue];
  const cleVig = toutes.map((f) => f.numero).join(',');
  React.useEffect(() => {
    if (!ouvert || !toutes.length) return undefined;
    let vivant = true;
    lireVignettes(M, toutes.map((f) => f.numero)).then((v) => { if (vivant && v) setVignettes((o) => ({ ...o, ...v })); });
    return () => { vivant = false; };
  }, [ouvert, cleVig]); // eslint-disable-line react-hooks/exhaustive-deps
  const repondreA = (cible, choix, ficheId) => {
    M.save(CLE_REPONSES, repondre(M.load(CLE_REPONSES, {}) || {}, cible, choix, ficheId));
    M.emettreClesRelues([CLE_REPONSES]);
    try { window.dispatchEvent(new CustomEvent('vrm:en-attente')); } catch (_) {}
    setDit({ id: Date.now(), message: choix === 'oui' ? tr('ea.conf.relie') : tr('ea.conf.aucune') });
    maj();
  };
  const vig = (f) => vignettes[etat.cle(f.numero)] || '';
  const rangeeFiche = (f, sousTitre, ton = 'neutre') => (
    <Rangee key={f.id} titre={f.titre || tr('ea.sansTitre')} sousTitre={sousTitre} ton={ton} plaque={<Plaque numero={f.numero}/>}
      vignette={<Vignette src={vig(f)} taille={44}/>} fin="chevron" onClick={() => setFiche(f)} attrs={{ 'data-ea-fiche': f.numero, 'data-ea-etat': f._etat || '' }}/>
  );
  return (
    <>
      <Feuille ouverte={ouvert} onFermer={onFermer} titre={tr('ea.titre')} detente="pleine" attrs={{ 'data-ea-feuille': '' }}
        pied={<Bouton variante="plein" large onClick={() => setCreer(true)} attrs={{ 'data-ea-nouveau': '' }}>{tr('ea.nouveau')}</Bouton>}>
        {conf.length ? <Groupe titre={tr('ea.g.aConfirmer')} pied={tr('ea.conf.pied')} attrs={{ 'data-ea-g': 'a-confirmer' }}>
          {conf.map((x) => (
            <div key={x.cible} className="ea-conf" data-ea-cible={x.cible}>
              <Rangee titre={x.titre || tr('ea.sansTitre')} sousTitre={tr(x.sorte === 'vente' ? 'ea.conf.vente' : 'ea.conf.annonce')} ton="ambre"
                vignette={<Vignette src={x.photo || ''} taille={56}/>}/>
              {(x.candidats || []).map((c) => (
                <Rangee key={c.fiche.id} titre={c.fiche.titre || tr('ea.sansTitre')} sousTitre={[tr('ea.conf.cest'), c.distance != null && c.distance <= 13 ? tr('ea.conf.photoProche') : ''].filter(Boolean).join(' · ')}
                  plaque={<Plaque numero={c.fiche.numero}/>} vignette={<Vignette src={vig(c.fiche)} taille={44}/>} fin="chevron"
                  onClick={() => repondreA(x.cible, 'oui', c.fiche.id)} attrs={{ 'data-ea-oui': c.fiche.numero }}/>
              ))}
              <Rangee titre={tr('ea.conf.aucuneBouton')} onClick={() => repondreA(x.cible, 'non')} attrs={{ 'data-ea-non': x.cible }}/>
            </div>
          ))}
        </Groupe> : null}
        {d['a-poster'].length ? <Groupe titre={tr('ea.g.aPoster')} attrs={{ 'data-ea-g': 'a-poster' }}>{d['a-poster'].map((f) => rangeeFiche({ ...f, _etat: 'a-poster' }, tr('ea.etat.aPoster')))}</Groupe> : null}
        {d['a-confirmer'].length ? <Groupe titre={tr('ea.g.proposees')} attrs={{ 'data-ea-g': 'proposees' }}>{d['a-confirmer'].map((f) => rangeeFiche({ ...f, _etat: 'a-confirmer' }, tr('ea.etat.aConfirmer'), 'ambre'))}</Groupe> : null}
        {d['pas-vue'].length ? <Groupe titre={tr('ea.g.pasVues')} pied={tr('ea.g.pasVuesPied')} attrs={{ 'data-ea-g': 'pas-vue' }}>{d['pas-vue'].map((f) => rangeeFiche({ ...f, _etat: 'pas-vue' }, f.lien && f.lien.itemId ? tr('ea.etat.lienColle') : tr('ea.etat.pasVue')))}</Groupe> : null}
        {d.reconnue.length ? <Groupe titre={tr('ea.g.reconnues')} attrs={{ 'data-ea-g': 'reconnue' }}>{d.reconnue.map((f) => rangeeFiche({ ...f, _etat: 'reconnue' }, f._reconnue && PAR[f._reconnue.par] ? tr(PAR[f._reconnue.par], { n: f.numero }) : tr('ea.etat.reconnue', { n: f.numero })))}</Groupe> : null}
        {!conf.length && !toutes.length ? <Vide phrase={tr('ea.vide')} detail={tr('ea.videDetail')}/> : null}
      </Feuille>
      <Creer M={M} ouverte={creer} onFermer={() => setCreer(false)} onCree={(f) => { setCreer(false); maj(); setFiche(f); }}/>
      <Article M={M} f={fiche ? (etat.neuves[fiche.id] || fiche) : null} vignette={fiche ? vig(fiche) : ''} etat={etat} onFermer={() => setFiche(null)} maj={maj}/>
      {dit ? <Toast key={dit.id} message={dit.message} onFin={() => setDit(null)}/> : null}
    </>
  );
}

// La 1re photo de chaque N° (projection : une image par ligne studio, jamais la ligne entière de toutes).
async function lireVignettes(M, numeros) {
  try {
    const ids = [...new Set(numeros.map((n) => 'studio_photos_' + M.cleNum(n)))].slice(0, 60);
    if (!ids.length) return {};
    const r = await fetch(`${M.STUDIO_BASE.url}/rest/v1/app_data?id=in.(${ids.map(encodeURIComponent).join(',')})&select=id,p:data->photos->0->>img`, { headers: M.STUDIO_BASE.auth() });
    if (!r.ok) return null;
    const rows = await r.json();
    const out = {};
    for (const x of Array.isArray(rows) ? rows : []) if (x && typeof x.p === 'string') out[String(x.id).replace(/^studio_photos_/, '')] = x.p;
    return out;
  } catch (_) { return null; }
}

// ── NOUVEL ARTICLE ────────────────────────────────────────────────────────────────────────────────────────────────
function Creer({ M, ouverte, onFermer, onCree }) {
  const [photos, setPhotos] = React.useState([]);   // [{ cle, img, empreinte }]
  const [v, setV] = React.useState({ titre: '', marque: '', prixAchat: '', description: '' });
  const [lecture, setLecture] = React.useState(false);
  const [raison, setRaison] = React.useState('');
  const marquer = !!((M.load(CLE_MARQUER, null) || {}).actif);
  const refFichier = React.useRef(null);
  React.useEffect(() => { if (!ouverte) { setPhotos([]); setV({ titre: '', marque: '', prixAchat: '', description: '' }); setRaison(''); } }, [ouverte]);
  const poser = (k) => (x) => setV((o) => ({ ...o, [k]: typeof x === 'string' ? x : (x && x.target ? x.target.value : '') }));
  const choisir = async (e) => {
    const fichiers = [...((e.target && e.target.files) || [])].filter((f) => /^image\//.test(f.type || '')).slice(0, 12 - photos.length);
    e.target.value = '';
    if (!fichiers.length) return;
    setLecture(true);
    const { preparerPhoto } = await import('./photos.js');
    const prets = [];
    for (const f of fichiers) { const p = await preparerPhoto(f); if (p) prets.push({ cle: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), img: p.img, empreinte: p.empreinte }); }
    setPhotos((o) => [...o, ...prets].slice(0, 12)); setLecture(false);
  };
  const reserver = async () => {
    setRaison('');
    const imgs = photos.map((p) => p.img);
    const r = await M.creerArticleEnAttente({ ...v, photos: imgs, empreintes: photos.map((p) => p.empreinte).filter(Boolean),
      photosDe: marquer ? async (f) => (await import('./photos.js')).marquerPhotos(imgs, { numero: f.numero }) : null });
    if (!r || !r.ok) { const t = tr('ea.refus.' + ((r && r.raison) || 'numeros')); setRaison(t); return t; }
    onCree(r.fiche);
    return r.photosOk ? tr('ea.cree', { n: r.numero }) : tr('ea.creeSansPhotos', { n: r.numero });
  };
  const basculerMarque = (actif) => { M.save(CLE_MARQUER, { actif: !!actif, at: new Date().toISOString() }); M.emettreClesRelues([CLE_MARQUER]); setV((o) => ({ ...o })); };
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('ea.nouveau')} detente="pleine" attrs={{ 'data-ea-creer': '' }}
      pied={<Bouton variante="plein" large onClick={reserver} attrs={{ 'data-ea-reserver': '' }}>{tr('ea.reserver')}</Bouton>}>
      <Groupe titre={tr('ea.photos')} pied={photos.length ? tr('ea.photosPied') : ''} attrs={{ 'data-ea-photos': String(photos.length) }}>
        {photos.length ? <ListeOrdonnee mode="montrees" elements={photos.map((p, i) => ({ cle: p.cle, nom: tr('ea.photoN', { n: i + 1 }), apercu: <img src={p.img} alt="" className="ea-apercu"/> }))}
          onBasculer={(cle) => setPhotos((o) => o.filter((p) => p.cle !== cle))}
          onDeplacer={(de, vers) => setPhotos((o) => { const l = o.slice(); const [x] = l.splice(de, 1); l.splice(vers, 0, x); return l; })}
          libelles={{ retirer: (n) => tr('ea.photoRetirer', { n }), deplacer: (n) => tr('ea.photoDeplacer', { n }) }}/> : null}
        <Rangee titre={lecture ? tr('ea.photosLecture') : photos.length ? tr('ea.photosAjouter') : tr('ea.photosChoisir')} fin="chevron" onClick={() => refFichier.current && refFichier.current.click()} attrs={{ 'data-ea-choisir': '' }}/>
        <input ref={refFichier} type="file" accept="image/*" multiple hidden onChange={choisir} data-ea-fichiers=""/>
      </Groupe>
      <Groupe titre={tr('ea.article')}>
        <Champ libelle={tr('ea.champ.titre')} valeur={v.titre} onChange={poser('titre')} attrs={{ 'data-ea-champ': 'titre' }}/>
        <Champ libelle={tr('ea.champ.marque')} valeur={v.marque} onChange={poser('marque')} attrs={{ 'data-ea-champ': 'marque' }}/>
        <Champ libelle={tr('ea.champ.prixAchat')} valeur={v.prixAchat} onChange={poser('prixAchat')} inputMode="decimal" suffixe="€" attrs={{ 'data-ea-champ': 'prixAchat' }}/>
      </Groupe>
      <Groupe pied={tr('ea.marquerPied')}>
        <Rangee titre={tr('ea.marquer')} interrupteur={{ actif: marquer, onChange: basculerMarque }} attrs={{ 'data-ea-marquer': marquer ? 'oui' : 'non' }}/>
      </Groupe>
      {raison ? <p className="ea-raison" role="status" data-ton="ambre">{raison}</p> : null}
    </Feuille>
  );
}

// ── L'ARTICLE ─────────────────────────────────────────────────────────────────────────────────────────────────────
function Article({ M, f, vignette, etat, onFermer, maj }) {
  const ordinateur = useOrdinateur();
  const [lienOuvert, setLienOuvert] = React.useState(false);
  const [lien, setLien] = React.useState('');
  const [dit, setDit] = React.useState('');
  React.useEffect(() => { setLienOuvert(false); setLien(''); setDit('');
    if (f && window.__vrmLienPartage) { setLien(window.__vrmLienPartage); setLienOuvert(true); window.__vrmLienPartage = null; } }, [f && f.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!f) return <Feuille ouverte={false} onFermer={onFermer} titre=""/>;
  const reconnue = etat.portes.has(etat.cle(f.numero));
  const r = etat.reconnues[etat.cle(f.numero)];
  const modifier = (champs) => { M.modifierArticleEnAttente(f.id, champs); maj(); };
  const texte = descriptionAvecReference([f.titre, f.description].filter(Boolean).join('\n\n'), f.numero);
  const copier = async () => { try { await navigator.clipboard.writeText(texte); return tr('ea.copie'); } catch (_) { setDit(texte); return tr('ea.copiePasPossible'); } };
  const photosStudio = async () => { const { lireStudio } = await import('../studioPhoto.js'); const s = await lireStudio(M.STUDIO_BASE, M.cleNum(f.numero)); return s && Array.isArray(s.photos) ? s.photos.map((p) => p.img).filter(Boolean) : null; };
  const enregistrer = async () => { const imgs = await photosStudio(); if (imgs == null) return tr('ea.photosPasLues'); if (!imgs.length) return tr('ea.aucunePhoto');
    const { sortirPhotos } = await import('./photos.js'); const s = await sortirPhotos(imgs, 'N' + f.numero); return s === 'partage' || s === 'telecharge' ? tr('ea.photosSorties', { n: imgs.length }) : s === 'annule' ? '' : tr('ea.photosPasSorties'); };
  const poste = () => { modifier({ posteAt: new Date().toISOString() }); setLienOuvert(true); };
  const appliquerLien = (texteLien) => {
    const id = itemIdDuLien(texteLien), lbc = id ? null : annonceLbcDuLien(texteLien);
    if (id) { modifier({ lien: { itemId: id, at: new Date().toISOString() }, posteAt: f.posteAt || new Date().toISOString() }); setLienOuvert(false); return tr('ea.lienVinted'); }
    if (lbc) {
      // Leboncoin : le lien posé à la main est l'identité de l'annonce (`vrm_lbc_liens`, la carte de la liaison).
      const liens = M.load('vrm_lbc_liens', {}) || {};
      if (liens[lbc] && etat.cle(liens[lbc]) !== etat.cle(f.numero)) return tr('ea.lienDejaPris', { n: liens[lbc] });
      M.save('vrm_lbc_liens', { ...liens, [lbc]: String(f.numero) }); M.emettreClesRelues(['vrm_lbc_liens']);
      modifier({ lienLbc: { adId: lbc, at: new Date().toISOString() }, posteAt: f.posteAt || new Date().toISOString() }); setLienOuvert(false); return tr('ea.lienLbc');
    }
    return tr('ea.lienIllisible');
  };
  const collerLien = async () => { try { const t = await navigator.clipboard.readText(); if (t && t.trim()) { setLien(t); return appliquerLien(t); } } catch (_) {} return tr('ea.collerAMain'); };
  const retirer = () => { modifier({ retireeAt: new Date().toISOString() }); onFermer(); };
  return (
    <Feuille ouverte onFermer={onFermer} titre={f.titre || tr('ea.sansTitre')} detente="pleine" attrs={{ 'data-ea-article': f.numero }}
      pied={reconnue ? null : f.posteAt
        ? <Bouton variante="plein" large onClick={() => setLienOuvert(true)} attrs={{ 'data-ea-lien-ouvrir': '' }}>{tr('ea.collerLien')}</Bouton>
        : <Bouton variante="plein" large onClick={poste} attrs={{ 'data-ea-poste': '' }}>{tr('ea.jaiPoste')}</Bouton>}>
      <div className="ea-numero" data-ea-numero={f.numero}>
        <Plaque numero={f.numero} grand/>
        <p>{reconnue ? (r && PAR[r.par] ? tr(PAR[r.par], { n: f.numero }) : tr('ea.etat.reconnue', { n: f.numero })) : tr('ea.ecrisCarton')}</p>
      </div>
      {vignette ? <img src={vignette} alt="" className="ea-photo"/> : null}
      <Groupe titre={tr('ea.etapes')}>
        <Rangee titre={tr('ea.etape.photos')} sousTitre={f.marquees ? tr('ea.etape.photosMarquees') : tr('ea.etape.photosSous')} fin="chevron" onClick={enregistrer} attrs={{ 'data-ea-enregistrer': '' }}/>
        <Rangee titre={tr('ea.etape.copier')} sousTitre={texteReference(f.numero)} fin="chevron" onClick={copier} attrs={{ 'data-ea-copier': '' }}/>
        {ordinateur ? <Rangee titre={tr('ea.etape.extension')} sousTitre={tr('ea.etape.extensionSous')} pied={<BoutonExtension action="creerVinted" ids={[String(f.numero)]} attrs={{ 'data-ea-extension': f.numero }}/>}/> : null}
      </Groupe>
      {dit ? <pre className="ea-texte" data-ea-texte="">{dit}</pre> : null}
      {lienOuvert && !reconnue ? <Groupe titre={tr('ea.lienTitre')} pied={tr('ea.lienPied')} attrs={{ 'data-ea-lien': '' }}>
        <Rangee titre={tr('ea.collerPressePapiers')} fin="chevron" onClick={collerLien} attrs={{ 'data-ea-coller': '' }}/>
        <Champ libelle={tr('ea.lienChamp')} valeur={lien} onChange={(x) => setLien(typeof x === 'string' ? x : (x && x.target ? x.target.value : ''))} attrs={{ 'data-ea-lien-champ': '' }}/>
        <Rangee titre={tr('ea.lienValider')} onClick={() => setDit(appliquerLien(lien))} attrs={{ 'data-ea-lien-valider': '' }}/>
        <Rangee titre={tr('ea.sansLien')} sousTitre={tr('ea.sansLienSous')} onClick={() => setLienOuvert(false)} attrs={{ 'data-ea-sans-lien': '' }}/>
      </Groupe> : null}
      <Groupe>
        {f.posteAt && !reconnue ? <Rangee titre={tr('ea.pasEncorePoste')} onClick={() => modifier({ posteAt: undefined, lien: undefined })} attrs={{ 'data-ea-depos': '' }}/> : null}
        <Bouton variante="destructif" ton="ambre" confirmation={tr('ea.retirerConfirmer', { n: f.numero })} onClick={retirer} attrs={{ 'data-ea-retirer': f.numero }}>{tr('ea.retirer')}</Bouton>
      </Groupe>
      <p className="ea-note">{tr('ea.retirerNote')}</p>
    </Feuille>
  );
}
