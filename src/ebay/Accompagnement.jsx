// ════════════════════════════════════════════════════════════════════════════
// L'ACCOMPAGNEMENT eBAY (9 déc., lot ebay-accompagnement) — l'écran. Les règles : src/ebay/accompagnement.js.
//   · <BullesAide aides onFini/>  : les bulles de la première fois (1 à 3), un projecteur sur ce qu'elles montrent ; un toucher
//     passe à la suivante, la dernière ferme — l'écran ne les remontre jamais (SES réglages synchronisés, `onFini`) ;
//   · <AssistantPremierArticle/>  : six étapes, une astuce en bulle à chaque étape, la publication par la route existante
//     (`pubverify` puis `publish` + `confirme: true`) seulement après SON toucher sur la confirmation ;
//   · <ApercuAcheteur modele/>    : la page d'annonce comme l'acheteur la verra, NEUTRE (aucun logo ni dessin d'eBay), construite
//     depuis l'`item` qui part (`apercuDe`).
// Mouvement : 200–320 ms, courbe cubic-bezier(.32,.72,0,1) ; `prefers-reduced-motion` ⇒ fondus seuls (src/ebay/espace-ebay.css).
// Tout texte par tr() (clés `eba.*`). Aucun nombre inventé : un frais qu'eBay n'a pas annoncé se dit « pas annoncés ».
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { createPortal } from 'react-dom';
import { tr, monnaie, nombre } from '../i18n/index.js';
import { Feuille, Bouton, BoutonIcone, Glyphe, BoutonBlanc, ListeGroupee, LigneListe, Pilule, RangeePilules } from '../natif/index.js';
import { mouvementReduit } from '../natif/outils.js';
import { photoEnJpegBase64, estPhotoAjoutee } from '../photosEbayAjout.js';
import { traduireErreur, clesErreur } from './parametres.js';
import { MARCHES } from '../../api/_lib/ebay-marches-table.js';
import { ceQueTuRecevras } from './publierIa/recevras.js';   // (24 déc., ebay-finitions2, point 27) ce qu'il recevra, la règle existante
import { modeleFraisEbay } from './prixMemeNet.js';
import { planNumeroPremier, symboleDevise } from './justesse.js';   // (24 déc., ebay-p0) l'annonce naît avec SON N° (SKU `VRM-{n°}`)
import { ETAPES, TITRE_MAX, PHOTOS_MAX, DEFAUTS_MAX, ETATS_STANDARD, manqueEtape, premiereAFaire, itemAssistant, apercuDe, choixColis, uuidEnvoi, issuePublication, prixLu, miniLu } from './accompagnement.js';
import './espace-ebay.css';

// ── LES BULLES D'AIDE ───────────────────────────────────────────────────────────────────────────────────────────────────
const MARGE = 10;
function rectDe(sel) {
  // (10 déc.) Plusieurs cibles séparées par « | » : la PREMIÈRE visible (le « + » de la tête au téléphone, le « ⋯ » du titre à l'ordinateur).
  if (sel && sel.includes('|')) { for (const s of sel.split('|')) { const r = rectDe(s.trim()); if (r) return r; } return null; }
  try { const el = sel ? document.querySelector(sel) : null; if (!el) return null; const r = el.getBoundingClientRect(); return r.width || r.height ? { el, x: r.left, y: r.top, l: r.width, h: r.height } : null; } catch (_) { return null; }
}
export function BullesAide({ aides = [], onFini }) {
  const [i, setI] = React.useState(0);
  const [r, setR] = React.useState(null);
  const [vw, setVw] = React.useState(() => (typeof window !== 'undefined' ? window.innerWidth : 390));
  const bouton = React.useRef(null);
  const a = aides[i] || null;
  // La cible : amenée dans l'écran une fois, puis suivie (défilement, rotation) à chaque image tant que la bulle est là.
  React.useEffect(() => {
    if (!a) return undefined;
    const c = rectDe(a.cible);
    if (c && (c.y < 72 || c.y + Math.min(c.h, 200) > window.innerHeight - 120)) { try { c.el.scrollIntoView({ block: 'center', behavior: mouvementReduit() ? 'auto' : 'smooth' }); } catch (_) {} }
    let id = 0, vivant = true;
    const suivre = () => { if (!vivant) return; const n = rectDe(a.cible); setR((p) => (!n && !p) || (n && p && Math.abs(n.x - p.x) < .5 && Math.abs(n.y - p.y) < .5 && Math.abs(n.l - p.l) < .5 && Math.abs(n.h - p.h) < .5) ? p : n); setVw(window.innerWidth); id = requestAnimationFrame(suivre); };
    suivre();
    return () => { vivant = false; cancelAnimationFrame(id); };
  }, [a && a.cible]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { try { if (bouton.current) bouton.current.focus({ preventScroll: true }); } catch (_) {} }, [i]);
  const suivant = React.useCallback(() => { if (i + 1 < aides.length) setI(i + 1); else if (onFini) onFini(); }, [i, aides.length, onFini]);
  React.useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') { e.preventDefault(); if (onFini) onFini(); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [onFini]);
  if (!a || typeof document === 'undefined') return null;
  const vh = window.innerHeight;
  const largeur = Math.min(320, vw - 32);
  // Sous la cible s'il y a la place, sinon au-dessus ; sans cible : au haut de l'écran, sans flèche.
  let haut, dessous = true, fleche = null;
  if (r) {
    dessous = r.y + r.h + MARGE + 150 < vh || r.y < 170;
    haut = dessous ? Math.min(r.y + r.h + MARGE + 8, vh - 170) : Math.max(12, r.y - MARGE - 8);
    fleche = Math.min(largeur - 26, Math.max(18, r.x + Math.min(r.l, 120) / 2 - Math.max(16, Math.min(vw - largeur - 16, r.x + r.l / 2 - largeur / 2))));
  } else haut = 96;
  const gauche = r ? Math.max(16, Math.min(vw - largeur - 16, r.x + r.l / 2 - largeur / 2)) : (vw - largeur) / 2;
  return createPortal(
    <div className="eba-voile" data-eba-bulles={String(aides.length)} data-eba-bulle-i={String(i)} onClick={suivant} role="presentation">
      {r ? <span className="eba-projecteur" aria-hidden="true" style={{ top: r.y - 6, left: r.x - 6, width: r.l + 12, height: r.h + 12 }}/> : <span className="eba-projecteur is-vide" aria-hidden="true"/>}
      <div key={a.cle} className={'eba-bulle' + (dessous ? ' is-dessous' : ' is-dessus')} role="dialog" aria-modal="true" aria-live="polite" aria-label={tr('eba.aide.titre')}
        style={{ left: gauche, width: largeur, ...(dessous ? { top: haut } : { bottom: vh - haut }) }} data-eba-bulle={a.cle}>
        {fleche != null ? <span className="eba-bulle-fleche" aria-hidden="true" style={{ left: fleche }}/> : null}
        <p className="eba-bulle-texte">{tr(a.cle)}</p>
        <div className="eba-bulle-pied">
          {aides.length > 1 ? <span className="eba-points" aria-label={tr('eba.aide.n', { i: i + 1, n: aides.length })}>{aides.map((x, k) => <i key={x.cle} className={k === i ? 'on' : undefined}/>)}</span> : <span/>}
          <button ref={bouton} type="button" className="sb-lien eba-bulle-ok" data-eba-bulle-ok="" onClick={(e) => { e.stopPropagation(); suivant(); }}>{tr(i + 1 < aides.length ? 'eba.aide.suivant' : 'eba.aide.compris')}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ── L'APERÇU « COMME L'ACHETEUR » ───────────────────────────────────────────────────────────────────────────────────────
// Un rendu neutre : la galerie (glisser, points), le titre, le prix, l'état, la livraison, les retours, les caractéristiques,
// la description. Rien n'y est un bouton : c'est une image de ce que l'acheteur verra.
export function ApercuAcheteur({ modele, attrs = null }) {
  const [vue, setVue] = React.useState(0);
  const galerie = React.useRef(null);
  if (!modele) return null;
  const m = modele;
  const etat = m.etat.texte || (m.etat.cle ? tr(m.etat.cle) : '—');
  const retours = m.retours.cle === 'aucun' ? tr('eba.ap.retours.aucun') : m.retours.cle === 'politique' ? tr('eba.ap.retours.politique')
    : tr(m.retours.payePar === 'Seller' ? 'eba.ap.retours.vendeur' : 'eba.ap.retours.acheteur', { n: m.retours.jours });
  const defile = () => { const g = galerie.current; if (g && g.clientWidth) setVue(Math.round(g.scrollLeft / g.clientWidth)); };
  return (
    <article className="eba-apercu" aria-label={tr('eba.ap.titre')} data-eba-apercu="" data-titre={m.titre} data-prix={m.prix == null ? '' : String(m.prix)} data-etat={m.etat.id || ''} data-photos={String(m.photos.length)} {...(attrs || {})}>
      <div className="eba-ap-galerie" ref={galerie} onScroll={defile} data-eba-ap-galerie="">
        {m.photos.length ? m.photos.map((u, k) => <img key={u} src={u} alt="" loading={k ? 'lazy' : 'eager'} decoding="async" width="390" height="390"/>) : <span className="eba-ap-sansphoto" aria-hidden="true"><Glyphe nom="image" taille={34}/></span>}
      </div>
      {m.photos.length > 1 ? <div className="eba-points eba-ap-points" aria-hidden="true">{m.photos.map((u, k) => <i key={u} className={k === vue ? 'on' : undefined}/>)}</div> : null}
      <div className="eba-ap-corps">
        <h3 className="eba-ap-titre" data-eba-ap-titre="">{m.titre}</h3>
        <p className="eba-ap-etat">{etat}</p>
        <p className="eba-ap-prix" data-eba-ap-prix="">{m.prix == null ? '—' : monnaie(m.prix, m.devise || 'EUR')}</p>
        <p className="eba-ap-fixe">{tr(m.offres ? 'eba.ap.fixeOffres' : 'eba.ap.fixe')}</p>
        <dl className="eba-ap-faits">
          <div><dt>{tr('eba.ap.livraison')}</dt><dd data-eba-ap-livraison={m.livraison.geree ? 'geree' : 'autre'}>{tr('eba.ap.livraison.geree')}<span>{tr('eba.ap.envoi', { n: m.livraison.delai })}</span></dd></div>
          <div><dt>{tr('eba.ap.retours')}</dt><dd data-eba-ap-retours={m.retours.cle}>{retours}</dd></div>
          {m.categorie ? <div><dt>{tr('eba.ap.categorie')}</dt><dd>{m.categorie}</dd></div> : null}
        </dl>
        {m.caracteristiques.length ? <>
          <h4 className="eba-ap-sous">{tr('eba.ap.caracteristiques')}</h4>
          <dl className="eba-ap-carac" data-eba-ap-carac={String(m.caracteristiques.length)}>{m.caracteristiques.map((c) => <div key={c.nom}><dt>{c.nom}</dt><dd>{c.valeur}</dd></div>)}</dl>
        </> : null}
        <h4 className="eba-ap-sous">{tr('eba.ap.description')}</h4>
        <p className="eba-ap-desc">{m.description}</p>
      </div>
    </article>
  );
}

// ── L'ASSISTANT « PREMIER ARTICLE » ─────────────────────────────────────────────────────────────────────────────────────
const ICONES = new Map([['photos', 'camera'], ['titre', 'pencil'], ['etat', 'tag'], ['prix', 'euro'], ['livraison', 'truck'], ['apercu', 'eye']]);
function Progres({ etape }) {
  const k = ETAPES.indexOf(etape);
  return (
    <div className="eba-progres" data-eba-progres={etape} role="progressbar" aria-valuemin={1} aria-valuemax={ETAPES.length} aria-valuenow={k + 1} aria-valuetext={tr('eba.etape.n', { i: k + 1, n: ETAPES.length }) + ' · ' + tr('eba.etape.' + etape)}>
      <div className="eba-progres-barres" aria-hidden="true">{ETAPES.map((e, j) => <i key={e} className={j < k ? 'fait' : j === k ? 'on' : undefined}/>)}</div>
      <p className="eba-progres-texte"><span>{tr('eba.etape.n', { i: k + 1, n: ETAPES.length })}</span><b>{tr('eba.etape.' + etape)}</b></p>
    </div>
  );
}
function Astuce({ etape }) {
  // (24 déc., ebay-finitions2, point 50) « Un prix rond se lit plus vite » n'avait aucune source : retiré, pas remplacé.
  if (etape === 'prix') return null;
  return (
    <aside key={etape} className="eba-astuce" data-eba-astuce={etape}>
      <span className="eba-astuce-ic" aria-hidden="true"><Glyphe nom="ampoule" taille={18}/></span>
      <p>{tr('eba.astuce.' + etape)}</p>
    </aside>
  );
}
const Coche = () => <span className="eba-coche" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg></span>;
// Un choix dans une liste : la rangée ENTIÈRE se touche (role radio), la coche dit le choix.
function Choix({ choisi, onChoisir, titre, sous = '', attrs = null }) {
  return <LigneListe titre={titre} sous={sous || null} onClick={onChoisir} className={choisi ? 'eba-choisi' : ''} fin={choisi ? <Coche/> : null}
    attrsCorps={{ role: 'radio', 'aria-checked': choisi ? 'true' : 'false', ...(attrs || {}) }}/>;
}

// `appel(corps)` ⇒ { code, j } (la fonction `appelEbay` de l'app : elle ne lève jamais). `comptes` : [{ ref, nom }] ; `defauts` :
// SES réglages de publication eBay (Paramètres › eBay) ; `onFini(itemId)` après une publication prouvée.
// (24 déc., ebay-finitions2, point 27) « Tu recevras » sur la confirmation : la règle `ceQueTuRecevras` (frais lus sur SES ventes,
// sinon la grille officielle datée du site, par statut et catégorie) ; rien de lu ⇒ « — » et la raison. Le port, payé par
// l'acheteur (§2.8), n'est ni ajouté ni retiré. La devise est celle du site de l'annonce (`marche` rendu par `pubverify`).
function Recevras({ item, marche = '', typeCompte = '' }) {
  const m = Object.values(MARCHES).find((x) => x.marketplace === marche) || null;
  const r = m ? ceQueTuRecevras({ prix: item && item.price, modele: modeleFraisEbay({ commandes: null, marketplace: m.marketplace, statut: typeCompte, categorieId: item && item.categoryId }) }) : { etat: 'pasLu' };
  const ok = r.etat === 'ok';
  return <LigneListe titre={tr('ebf2.eba.recevras')} valeur={ok ? monnaie(r.netC / 100, m.devise) : '—'} sous={ok ? tr('ebf2.eba.recevras.sous') : tr('ebf2.eba.recevras.passu')} attrs={{ 'data-eba-recevras': ok ? String(r.netC) : 'pas-su' }}/>;
}
// (24 déc., ebay-p0) `creerArticle(champs)` : l'article créé dans SON stock, N° réservé (`creerArticleEnAttente`) ; `numerosServis()` :
// les N° déjà servis (Set de `cleNum`, null = pas lus) ; `versionNumerotation()` : la version que le serveur exige avec un SKU ;
// `deviseDe(ref)` : la devise du site du compte (« GBP » sur eBay.co.uk) ; `cleNum` : l'identité d'un N° (« 007 » = « 7 »).
export function AssistantPremierArticle({ appel, comptes = [], compte = 'principal', defauts = null, typeCompte = '', corpsCompte = () => ({}), onAnnonces = null,
  creerArticle = null, numerosServis = null, versionNumerotation = null, deviseDe = null, cleNum = undefined, poserPrixMini = null }) {
  const [b, setB] = React.useState(() => ({ photos: [], titre: '', categorie: null, etat: '', requis: [], aspects: {}, description: '', prix: '', colis: choixColis(defauts).defaut, numero: '', mini: '' }));
  const [etape, setEtape] = React.useState('photos');
  const [sens, setSens] = React.useState(1);
  const [envois, setEnvois] = React.useState([]);          // photos en cours d'envoi chez eBay { id, apercu, etat, raison }
  const [cats, setCats] = React.useState(undefined);       // undefined pas demandé · 'lecture' · null pas su · [...]
  const [info, setInfo] = React.useState(null);            // ce qu'eBay dit de la catégorie choisie : { etats, attributs } (null pas su)
  const [refChoisi, setRefChoisi] = React.useState(compte && compte !== '*' ? compte : ((comptes[0] && comptes[0].ref) || 'principal'));
  const [conf, setConf] = React.useState(null);            // la feuille de confirmation : { item, frais } · 'verif' · { erreur }
  const [issue, setIssue] = React.useState(null);          // { etat: 'publiee'|'refusee'|'incertaine', url, phrase }
  const uuid = React.useRef(uuidEnvoi());
  const numeroPris = React.useRef('');   // (24 déc., ebay-p0) le N° obtenu (relié ou créé) : un second essai ne crée pas un second article
  const fichePrise = React.useRef('');   // (24 déc., ebay-finitions3, point 28) l'id de l'article CRÉÉ (sa fiche « en attente » reçoit aussi le prix mini)
  const miniPose = React.useRef(null);   // null pas tenté · 'pose' · 'rate' · 'sans' (aucun prix mini tapé)
  const file = React.useRef(Promise.resolve());
  const tete = React.useRef(null);
  const maj = (o) => setB((x) => ({ ...x, ...o }));
  const k = ETAPES.indexOf(etape);
  const devise = (typeof deviseDe === 'function' && deviseDe(refChoisi)) || 'EUR';   // (24 déc., ebay-p0) jamais « € » sur un compte en livres
  // (24 déc., ebay-finitions3, point 28) Le prix mini est en EUROS (la ligne `vrm_prix_mini`) : un compte en livres ou en dollars n'en propose pas.
  const avecMini = devise === 'EUR' && typeof poserPrixMini === 'function';
  const bMini = avecMini ? b : { ...b, mini: '' };
  const manque = manqueEtape(bMini, etape);
  const aller = (e) => { setSens(ETAPES.indexOf(e) >= k ? 1 : -1); setEtape(e); try { if (tete.current) tete.current.scrollIntoView({ block: 'start', behavior: mouvementReduit() ? 'auto' : 'smooth' }); } catch (_) {} };
  const corps = (x) => ({ ...x, ...corpsCompte(refChoisi) });

  // ── Les photos : envoyées chez eBay une à une (l'URL d'eBay part avec l'annonce, jamais une photo d'ailleurs).
  const ajouter = (fichiers) => {
    const place = PHOTOS_MAX - b.photos.length - envois.filter((e) => e.etat !== 'echec').length;
    for (const f of Array.from(fichiers || []).slice(0, Math.max(0, place))) {
      const id = 'p' + Math.random().toString(36).slice(2, 9);
      let apercu = ''; try { apercu = URL.createObjectURL(f); } catch (_) {}
      setEnvois((l) => [...l, { id, apercu, etat: 'envoi' }]);
      file.current = file.current.then(async () => {
        let url = '', raison = '';
        try {
          const image = await photoEnJpegBase64(f);
          const { code, j } = await appel(corps({ action: 'photo', image }));
          if (j && j.ok && estPhotoAjoutee(j.url)) url = j.url; else raison = tr(code === 0 ? 'eba.photo.reseau' : 'eba.photo.refus');
        } catch (_) { raison = tr('eba.photo.lecture'); }
        if (url) { setB((x) => (x.photos.includes(url) ? x : { ...x, photos: [...x.photos, url] })); setEnvois((l) => l.filter((e) => e.id !== id)); try { URL.revokeObjectURL(apercu); } catch (_) {} }
        else setEnvois((l) => l.map((e) => (e.id === id ? { ...e, etat: 'echec', raison } : e)));
      }).catch(() => {});
    }
  };
  const vitrine = (u) => setB((x) => ({ ...x, photos: [u, ...x.photos.filter((p) => p !== u)] }));
  const retirer = (u) => setB((x) => ({ ...x, photos: x.photos.filter((p) => p !== u) }));

  // ── La catégorie : celles qu'eBay PROPOSE pour ce titre ; SON toucher choisit (aucune devinée, §5).
  const titreCat = React.useRef('');
  const chercherCats = React.useCallback(async (titre) => {
    const t = String(titre || '').trim();
    if (t.length < 4 || t === titreCat.current) return;
    titreCat.current = t; setCats('lecture');
    const { j } = await appel(corps({ action: 'pubinfo', title: t }));
    if (titreCat.current !== t) return;
    setCats(j && j.ok && Array.isArray(j.categories) ? j.categories.filter((c) => c && /^\d{1,9}$/.test(String(c.categoryId || ''))).slice(0, 5) : null);
  }, [appel, refChoisi]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (etape !== 'titre') return undefined; const t = setTimeout(() => chercherCats(b.titre), 800); return () => clearTimeout(t); }, [b.titre, etape, chercherCats]);
  const choisirCat = async (c) => {
    maj({ categorie: { id: String(c.categoryId), nom: String(c.categoryName || '') }, etat: '', requis: [], aspects: {} });
    setInfo(undefined);
    const { j } = await appel(corps({ action: 'pubinfo', title: String(b.titre).trim(), categoryId: String(c.categoryId) }));
    if (!(j && j.ok)) { setInfo(null); return; }
    const attributs = (Array.isArray(j.attributs) ? j.attributs : []).filter((a) => a && a.requis && a.nom).slice(0, 8);
    const etats = Array.isArray(j.conditions) && j.conditions.length ? j.conditions.filter((e) => e && /^\d{4}$/.test(String(e.id))) : null;
    setInfo({ etats, attributs });
    maj({ requis: attributs.map((a) => a.nom) });
  };

  // ── La publication : eBay vérifie à blanc (frais annoncés), puis SA confirmation, puis seulement `publish`.
  const item = itemAssistant(bMini, defauts, typeCompte);
  const verifier = async () => {
    if (!item) return;
    setConf('verif');
    const { code, j } = await appel(corps({ action: 'pubverify', item }));
    if (!(j && j.ok)) { const t = traduireErreur(j || {}); setConf({ erreur: tr(clesErreur(t).phrase, { nom: t.nom ? ' « ' + t.nom + ' »' : '' }), brut: (j && j.error) || (code === 0 ? tr('eba.photo.reseau') : '') }); return; }
    const fr = j.frais && typeof j.frais.total === 'number' ? j.frais.total : (typeof j.fees === 'number' ? j.fees : null);
    setConf({ item, frais: fr, marche: typeof j.marche === 'string' ? j.marche : '' });
  };
  // LE SEUL appel `publish` de l'assistant : sur le toucher « Oui, publier » de la confirmation (jamais au montage, jamais seul).
  // (24 déc., ebay-p0) L'IDENTITÉ D'ABORD : l'annonce part avec SON N° (le serveur en fait le SKU `VRM-{n°}`, §5) — un article
  // de son stock (le N° qu'il tape), sinon l'article est CRÉÉ dans son stock (N° réservé, jamais réattribué). Sans N° sûr,
  // RIEN ne part (avant : l'annonce naissait sans identité, ignorée des automatismes, jamais retirée si vendue ailleurs).
  const numeroDeLAnnonce = async (it) => {
    if (numeroPris.current) return { numero: numeroPris.current };
    const servis = typeof numerosServis === 'function' ? await numerosServis() : null;
    const plan = planNumeroPremier(b.numero, servis instanceof Set ? servis : null, cleNum);
    if (plan.mode === 'refus') return { raison: plan.raison };
    if (plan.mode === 'relier') { numeroPris.current = plan.numero; return { numero: plan.numero }; }
    if (typeof creerArticle !== 'function') return { raison: 'creer' };
    const r = await creerArticle({ titre: it.title, description: b.description || '', prix: it.price, numeroSaisi: plan.mode === 'creer' ? plan.numero : '' });
    if (!r || !r.ok || !r.numero) return { raison: r && r.raison === 'moi' ? 'moi' : 'creer' };
    numeroPris.current = String(r.numero);
    if (r.id) fichePrise.current = String(r.id);
    return { numero: numeroPris.current };
  };
  // LE SEUL appel `publish` de l'assistant : sur le toucher « Oui, publier » de la confirmation (jamais au montage, jamais seul).
  const publierConfirme = async () => {
    const it0 = conf && conf.item; if (!it0) return;
    const n = await numeroDeLAnnonce(it0);
    if (!n.numero) { setConf(null); setIssue({ etat: 'refusee', url: '', phrase: tr('ebp0.num.' + n.raison), brut: '' }); return; }
    const it = { ...it0, numero: n.numero };
    // (24 déc., ebay-finitions3, point 28) SON PRIX MINI, posé À CÔTÉ DU N° (la ligne `vrm_prix_mini`, lue par les automatismes
    // et l'extension ; et la fiche de l'article créé) AVANT la publication : une annonce ne vit jamais sans le plancher qu'il a
    // tapé. Raté ⇒ l'annonce part quand même (sans plancher, aucun geste automatique sur son prix) et l'écran le dit.
    if (miniPose.current == null || miniPose.current === 'rate') {
      const m = miniLu(bMini);
      if (m.etat !== 'ok') miniPose.current = 'sans';
      else { let ok = false; try { ok = (await poserPrixMini({ num: n.numero, min: m.min, prix: prixLu(it0.price), ficheId: fichePrise.current || '' })) === true; } catch (_) { ok = false; } miniPose.current = ok ? 'pose' : 'rate'; }
    }
    const v = typeof versionNumerotation === 'function' ? versionNumerotation() : null;
    const { code, j } = await appel(corps({ action: 'publish', item: it, confirme: true, uuid: uuid.current, ...(v != null ? { numerotation: v } : {}) }));
    const etat = issuePublication(code, j);
    setConf(null);
    setIssue({ etat, url: (j && j.url) || '', phrase: etat === 'refusee' ? (() => { const t = traduireErreur(j || {}); return tr(clesErreur(t).phrase, { nom: t.nom ? ' « ' + t.nom + ' »' : '' }); })() : '', brut: (j && j.error) || '' });
  };

  const nomCompte = (comptes.find((c) => c.ref === refChoisi) || {}).nom || '';
  if (issue && issue.etat === 'publiee') {
    return (
      <div className="eba-assistant" data-eba-assistant="publiee">
        <div className="eba-reussi" data-eba-reussi="">
          <span className="eba-reussi-rond" aria-hidden="true"><svg width="56" height="56" viewBox="0 0 56 56"><circle cx="28" cy="28" r="26" fill="none" stroke="currentColor" strokeWidth="2.5"/><path d="M17 29l7.5 7.5L40 21" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
          <h2>{tr('eba.reussi.titre')}</h2>
          <p>{tr('eba.reussi.sous')}</p>
          {miniPose.current === 'pose' || miniPose.current === 'rate' ? <p className="eba-note" data-eba-mini-issue={miniPose.current}>{miniPose.current === 'pose' ? tr('ebf3.mini.pose', { n: numeroPris.current, p: monnaie(miniLu(bMini).min || 0, 'EUR') }) : tr('ebf3.mini.rate')}</p> : null}
        </div>
        <ApercuAcheteur modele={{ ...apercuDe(item, { etats: info && info.etats, categorie: b.categorie && b.categorie.nom }), devise }}/>
        <div className="eba-pied">
          {issue.url ? <a className="sb-lien eba-lien" href={issue.url} target="_blank" rel="noopener noreferrer" data-eba-voir="">{tr('eba.reussi.voir')}</a> : null}
          {onAnnonces ? <Bouton variante="texte" onClick={onAnnonces} attrs={{ 'data-eba-annonces': '' }}>{tr('eba.reussi.annonces')}</Bouton> : null}
        </div>
      </div>
    );
  }
  const bouton = etape === 'apercu'
    ? <BoutonBlanc icone={<Glyphe nom="check" taille={19}/>} onClick={item && conf !== 'verif' ? verifier : null} attrs={{ 'data-eba-publier': '' }}>{tr(conf === 'verif' ? 'eba.verif' : 'eba.publier')}</BoutonBlanc>
    : <BoutonBlanc onClick={manque.length ? null : () => aller(ETAPES[k + 1])} attrs={{ 'data-eba-continuer': etape }}>{tr('eba.continuer')}</BoutonBlanc>;
  return (
    <div className="eba-assistant" data-eba-assistant={etape} ref={tete}>
      <Progres etape={etape}/>
      <div key={etape} className={'eba-etape' + (sens < 0 ? ' is-retour' : '')} data-eba-etape={etape}>
        <h2 className="eba-etape-titre"><span className="eba-etape-ic" aria-hidden="true"><Glyphe nom={ICONES.get(etape)} taille={20}/></span>{tr('eba.titre.' + etape)}</h2>
        <Astuce etape={etape}/>

        {etape === 'photos' ? <>
          <div className="eba-photos" data-eba-photos={String(b.photos.length)}>
            {b.photos.map((u, j) => (
              <figure key={u} className={'eba-photo' + (j === 0 ? ' is-vitrine' : '')} data-eba-photo={String(j)}>
                <button type="button" className="eba-photo-corps" onClick={() => vitrine(u)} aria-label={j === 0 ? tr('eba.photo.vitrine') : tr('eba.photo.enVitrine')}><img src={u} alt="" loading="lazy" decoding="async" width="120" height="120"/></button>
                {j === 0 ? <figcaption>{tr('eba.photo.vitrine')}</figcaption> : null}
                <BoutonIcone libelle={tr('eba.photo.retirer')} icone={<Glyphe nom="close" taille={14}/>} onClick={() => retirer(u)} className="eba-photo-x"/>
              </figure>
            ))}
            {envois.map((e) => (
              <figure key={e.id} className={'eba-photo is-envoi' + (e.etat === 'echec' ? ' is-echec' : '')} data-eba-envoi={e.etat}>
                {e.apercu ? <img src={e.apercu} alt="" width="120" height="120"/> : null}
                <figcaption>{e.etat === 'echec' ? e.raison : tr('eba.photo.envoi')}</figcaption>
                {e.etat === 'echec' ? <BoutonIcone libelle={tr('eba.photo.retirer')} icone={<Glyphe nom="close" taille={14}/>} onClick={() => setEnvois((l) => l.filter((x) => x.id !== e.id))} className="eba-photo-x"/> : null}
              </figure>
            ))}
            {b.photos.length + envois.length < PHOTOS_MAX ? (
              <label className="eba-photo eba-photo-ajout" data-eba-ajout="">
                <input type="file" accept="image/*" multiple onChange={(e) => { ajouter(e.target.files); e.target.value = ''; }} aria-label={tr('eba.photo.ajouter')}/>
                <Glyphe nom="plus" taille={24}/><span>{tr('eba.photo.ajouter')}</span>
              </label>
            ) : null}
          </div>
          <p className="eba-note">{tr('eba.photo.note', { n: PHOTOS_MAX })}</p>
        </> : null}

        {etape === 'titre' ? <>
          <label className="eba-champ" data-eba-champ="titre">
            <span className="eba-champ-lib">{tr('eba.champ.titre')}<em>{nombre(String(b.titre).length)} / {TITRE_MAX}</em></span>
            <input type="text" value={b.titre} maxLength={TITRE_MAX} enterKeyHint="next" autoComplete="off" placeholder={tr('eba.champ.titre.exemple')}
              onChange={(e) => { const t = e.target.value; maj({ titre: t, ...(b.categorie ? { categorie: null, etat: '', requis: [], aspects: {} } : {}) }); setInfo(undefined); }}/>
          </label>
          {cats === 'lecture' ? <p className="eba-note" data-eba-cats="lecture">{tr('eba.cat.lecture')}</p>
            : cats === null ? <p className="eba-note" data-eba-cats="pas-su">{tr('eba.cat.passu')}</p>
            : Array.isArray(cats) ? (cats.length ? <ListeGroupee titre={tr('eba.cat.titre')} plate attrs={{ 'data-eba-cats': String(cats.length), role: 'radiogroup', 'aria-label': tr('eba.cat.titre') }}>
                {cats.map((c) => <Choix key={c.categoryId} choisi={!!b.categorie && b.categorie.id === String(c.categoryId)} onChoisir={() => choisirCat(c)} titre={c.categoryName || c.categoryId} attrs={{ 'data-eba-cat': String(c.categoryId) }}/>)}
              </ListeGroupee> : <p className="eba-note" data-eba-cats="0">{tr('eba.cat.aucune')}</p>)
            : null}
        </> : null}

        {etape === 'etat' ? <>
          <ListeGroupee titre={tr('eba.champ.etat')} plate attrs={{ 'data-eba-etats': '', role: 'radiogroup', 'aria-label': tr('eba.champ.etat') }}>
            {((info && info.etats) || ETATS_STANDARD.map((id) => ({ id, label: tr('eba.etat.' + id) }))).map((e) => <Choix key={e.id} choisi={b.etat === String(e.id)} onChoisir={() => maj({ etat: String(e.id) })} titre={e.label} attrs={{ 'data-eba-etat': String(e.id) }}/>)}
          </ListeGroupee>
          {info === null ? <p className="eba-note" data-eba-info="pas-su">{tr('eba.info.passu')}</p> : null}
          {b.etat && b.etat !== '1000' ? <label className="eba-champ" data-eba-champ="defauts"><span className="eba-champ-lib">{tr('ebf2.eba.defauts')}</span><textarea rows={2} maxLength={DEFAUTS_MAX} value={b.defauts || ''} onChange={(e) => maj({ defauts: e.target.value })} placeholder={tr('ebf2.eba.defauts.exemple')}/></label> : null}
          {info && info.attributs.length ? <div className="eba-details" data-eba-details={String(info.attributs.length)}>
            <p className="eba-sous-titre">{tr('eba.champ.details')}</p>
            {info.attributs.map((a) => (
              <label key={a.nom} className="eba-champ" data-eba-detail={a.nom}>
                <span className="eba-champ-lib">{a.nom}</span>
                {a.mode === 'SELECTION_ONLY' && Array.isArray(a.valeurs) && a.valeurs.length
                  ? <select value={(b.aspects || {})[a.nom] || ''} onChange={(e) => maj({ aspects: { ...b.aspects, [a.nom]: e.target.value } })}><option value="">{tr('eba.champ.choisir')}</option>{a.valeurs.slice(0, 200).map((v) => <option key={v} value={v}>{v}</option>)}</select>
                  : <input type="text" value={(b.aspects || {})[a.nom] || ''} autoComplete="off" onChange={(e) => maj({ aspects: { ...b.aspects, [a.nom]: e.target.value } })}/>}
              </label>
            ))}
          </div> : null}
          <label className="eba-champ" data-eba-champ="description">
            <span className="eba-champ-lib">{tr('eba.champ.description')}</span>
            <textarea rows={4} value={b.description} onChange={(e) => maj({ description: e.target.value })} placeholder={tr('eba.champ.description.exemple')}/>
          </label>
        </> : null}

        {etape === 'prix' ? <>
          <label className="eba-champ eba-champ-prix" data-eba-champ="prix">
            <span className="eba-champ-lib">{tr('eba.champ.prix')}</span>
            <span className="eba-prix-saisie"><input type="text" inputMode="decimal" value={b.prix} autoComplete="off" placeholder="0" onChange={(e) => maj({ prix: e.target.value })} aria-invalid={b.prix && prixLu(b.prix) == null ? 'true' : undefined}/><em data-eba-devise={devise}>{symboleDevise(devise)}</em></span>
          </label>
          {b.prix && prixLu(b.prix) == null ? <p className="eba-note" data-eba-prix-illisible="">{tr('ebp0.prix.illisible')}</p> : null}
          {/* (24 déc., ebay-finitions3, point 28) SON prix mini, facultatif : posé à côté du N° de l'article à la publication. */}
          {avecMini ? <>
            <label className="eba-champ eba-champ-prix" data-eba-champ="mini">
              <span className="eba-champ-lib">{tr('ebf3.mini.champ')}</span>
              <span className="eba-prix-saisie"><input type="text" inputMode="decimal" value={b.mini} autoComplete="off" placeholder={tr('ebf3.mini.vide')} onChange={(e) => maj({ mini: e.target.value })} aria-invalid={miniLu(b).etat === 'illisible' || miniLu(b).etat === 'au-dessus' ? 'true' : undefined} data-eba-mini={miniLu(b).etat}/><em>{symboleDevise('EUR')}</em></span>
            </label>
            <p className="eba-note" data-eba-mini-note="">{tr('ebf3.mini.note')}</p>
          </> : null}
        </> : null}

        {etape === 'livraison' ? <>
          <ListeGroupee plate attrs={{ 'data-eba-livraison': 'geree' }}>
            <LigneListe icone={<Glyphe nom="truck" taille={18}/>} titre={tr('eba.liv.geree')} sous={tr('eba.liv.geree.sous')}/>
          </ListeGroupee>
          <ListeGroupee titre={tr('eba.liv.colis')} plate attrs={{ 'data-eba-colis': b.colis, role: 'radiogroup', 'aria-label': tr('eba.liv.colis') }}>
            {choixColis(defauts).options.map((o) => <Choix key={o.cle} choisi={b.colis === o.cle} onChoisir={() => maj({ colis: o.cle })} titre={tr('eba.colis.' + o.cle)}
              sous={tr('eba.colis.mesure', { kg: nombre(o.colis.poids / 1000, { maximumFractionDigits: 1 }), l: o.colis.longueur, w: o.colis.largeur, h: o.colis.hauteur })} attrs={{ 'data-eba-colis-choix': o.cle }}/>)}
          </ListeGroupee>
        </> : null}

        {etape === 'apercu' ? <>
          {comptes.length > 1 ? <RangeePilules defile libelle={tr('eba.compte')} attrs={{ 'data-eba-comptes': String(comptes.length) }}>
            {comptes.map((c) => <Pilule key={c.ref} actif={refChoisi === c.ref} onClick={() => setRefChoisi(c.ref)} attrs={{ 'data-eba-compte': c.ref }}>{c.nom || c.ref}</Pilule>)}
          </RangeePilules> : null}
          {/* (24 déc., ebay-p0) SON N° : celui d'un article de son stock (l'annonce s'y rattache), sinon vide — VRM crée l'article. */}
          <label className="eba-champ" data-eba-champ="numero">
            <span className="eba-champ-lib">{tr('ebp0.num.champ')}</span>
            <input type="text" value={b.numero} maxLength={12} inputMode="text" autoComplete="off" placeholder={tr('ebp0.num.exemple')} disabled={!!numeroPris.current}
              onChange={(e) => maj({ numero: e.target.value })} data-eba-numero={numeroPris.current || ''}/>
          </label>
          <p className="eba-note" data-eba-numero-note="">{numeroPris.current ? tr('ebp0.num.pris', { n: numeroPris.current }) : tr('ebp0.num.note')}</p>
          {item ? <ApercuAcheteur modele={{ ...apercuDe(item, { etats: info && info.etats, categorie: b.categorie && b.categorie.nom }), devise }}/>
            : <p className="eba-note" data-eba-incomplet="">{tr('eba.incomplet')}</p>}
          {issue && issue.etat !== 'publiee' ? <p className="eba-note is-fort" role="status" data-eba-issue={issue.etat}>{issue.etat === 'incertaine' ? tr('eba.issue.incertaine') : issue.phrase}{issue.brut ? <span className="eba-brut">{issue.brut}</span> : null}</p> : null}
        </> : null}
      </div>

      <div className="eba-pied">
        {bouton}
        {k > 0 ? <Bouton variante="texte" onClick={() => aller(ETAPES[k - 1])} attrs={{ 'data-eba-precedent': '' }}>{tr('eba.precedent')}</Bouton> : null}
        {manque.length && etape !== 'apercu' ? <p className="eba-note eba-manque" data-eba-manque={manque.join(' ')}>{tr(manque[0])}</p> : null}
        {etape === 'apercu' && premiereAFaire(bMini) !== 'apercu' ? <Bouton variante="texte" onClick={() => aller(premiereAFaire(bMini))} attrs={{ 'data-eba-completer': premiereAFaire(bMini) }}>{tr('eba.completer')}</Bouton> : null}
      </div>

      <Feuille ouverte={!!conf && conf !== 'verif'} onFermer={() => setConf(null)} titre={tr(conf && conf.erreur ? 'eba.conf.refus' : 'eba.conf.titre')}
        pied={conf && conf.item ? <Bouton variante="plein" onClick={publierConfirme} attrs={{ 'data-eba-oui': '' }}>{tr('eba.conf.oui')}</Bouton> : null} attrs={{ 'data-eba-conf': conf && conf.erreur ? 'refus' : 'ok' }}>
        {conf && conf.erreur ? <p className="eba-conf-texte" data-eba-conf-erreur="">{conf.erreur}{conf.brut ? <span className="eba-brut">{conf.brut}</span> : null}</p> : conf && conf.item ? (
          <ListeGroupee plate attrs={{ 'data-eba-conf-lignes': '' }}>
            <LigneListe titre={conf.item.title} sous={nomCompte ? tr('eba.conf.compte', { nom: nomCompte }) : null} valeur={monnaie(Number(conf.item.price), devise)}/>
            <LigneListe titre={tr('eba.conf.frais')} valeur={conf.frais == null ? '—' : monnaie(conf.frais, devise)} sous={conf.frais == null ? tr('eba.conf.frais.passu') : null} attrs={{ 'data-eba-frais': conf.frais == null ? 'pas-su' : String(conf.frais) }}/>
            <LigneListe titre={tr('eba.liv.geree')} sous={tr('eba.liv.geree.sous')}/>
            {miniLu(bMini).etat === 'ok' ? <LigneListe titre={tr('ebf3.mini.champ')} valeur={monnaie(miniLu(bMini).min, 'EUR')} sous={tr('ebf3.mini.conf')} attrs={{ 'data-eba-conf-mini': String(Math.round(miniLu(bMini).min * 100)) }}/> : null}
            <Recevras item={conf.item} marche={conf.marche} typeCompte={typeCompte}/>
          </ListeGroupee>
        ) : null}
      </Feuille>
    </div>
  );
}
