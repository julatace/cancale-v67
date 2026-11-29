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
import { dossierEnAttente, descriptionAvecReference, texteReference, itemIdDuLien, repondre, CLE_FICHES, CLE_REPONSES, CLE_MARQUER,
  produitVcDuLien, lienVcEnAttente, propositionsAutresSites, etatsSitesFiche, SITES_EA, fichesOuvertes } from '../enAttente.js';
import { originesReprise, annoncesAReprendre, fichesDeReprise, annoncesEnDouble } from './reprise.js';
import { useComptesBloques } from '../compteBloqueEtat.js';   // (29 nov., en-attente-3) les comptes bloqués PROUVÉS (src/compteBloque.js)
import { LogoSite } from '../natif/LogoSite.jsx';   // (29 nov., en-attente-2) le logo de chaque site sur la fiche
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
  const portes = new Set(), reconnues = {}, portesVinted = new Set();
  // (29 nov., en-attente-3) L'annonce d'ORIGINE d'une reprise (restée sur le compte bloqué) ne « reconnaît » pas sa fiche.
  const origines = originesReprise(fichesOuvertes(neuves), (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); return s; });
  const cle = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); return s; };
  for (const [id, e] of Object.entries(load('vinted_annonce_numeros', {}) || {})) if (e && e.numero && origines[id] !== cle(e.numero)) { portes.add(cle(e.numero)); portesVinted.add(cle(e.numero)); if (e.enAttente) reconnues[cle(e.numero)] = { ...e.enAttente, ou: 'annonce' }; }
  for (const e of Object.values(load('vinted_sale_overrides', {}) || {})) if (e && e.numero) { portes.add(cle(e.numero)); portesVinted.add(cle(e.numero)); if (e.enAttente && !reconnues[cle(e.numero)]) reconnues[cle(e.numero)] = { ...e.enAttente, ou: 'vente' }; }
  for (const n of Object.values(load('vrm_lbc_liens', {}) || {})) if (n) portes.add(cle(n));
  for (const f of Object.values(neuves)) if (f && f.lienLbc && f.lienLbc.at && !reconnues[cle(f.numero)]) reconnues[cle(f.numero)] = { par: 'lien', at: f.lienLbc.at, ou: 'leboncoin' };
  // (29 nov., en-attente-2) Vestiaire : le lien du produit collé (`vrm_vc_liens`, la carte de src/lienVestiaire.js).
  for (const e of Object.values(load('vrm_vc_liens', {}) || {})) if (e && e.numero) portes.add(cle(e.numero));
  for (const f of Object.values(neuves)) if (f && f.lienVc && f.lienVc.at && !reconnues[cle(f.numero)]) reconnues[cle(f.numero)] = { par: 'lien', at: f.lienVc.at, ou: 'vestiaire' };
  return { neuves, portes, portesVinted, reconnues, cle };
}

// `deps` : ce que l'app fournit (load, save, emettreClesRelues, cleNum, STUDIO_BASE, creerArticleEnAttente,
// modifierArticleEnAttente) — par défaut le module App, chargé une fois ; le banc passe les siens (base inventée).
export default function DossierEnAttente({ deps = null }) {
  const [M, setM] = React.useState(deps);
  const [, maj] = React.useReducer((x) => x + 1, 0);
  const [ouvert, setOuvert] = React.useState(false);
  const [aConf, setAConf] = React.useState(lireAConfirmer());
  const cbTete = (deps && deps.useComptesBloques ? deps.useComptesBloques : useComptesBloques)();   // (en-attente-3) un compte bloqué se dit sur la rangée
  React.useEffect(() => { if (deps) return undefined; let vivant = true; app().then((m) => { if (vivant) setM(m); }); return () => { vivant = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    const off = ecouterAConfirmer((e) => setAConf(e));
    const f = (e) => { const k = e && e.detail && e.detail.k; if (!k || k === CLE_FICHES || k === CLE_REPONSES || k === 'vinted_annonce_numeros' || k === 'vinted_sale_overrides' || k === 'vrm_lbc_liens' || k === 'vrm_vc_liens') maj(); };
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
  const nBloques = cbTete && cbTete.bloques instanceof Set ? cbTete.bloques.size : 0;
  const sous = enAttenteConf.length ? tr('ea.rangee.aConfirmer', { n: enAttenteConf.length }) : nBloques ? tr('ea.rangee.bloque', { n: nBloques })
    : d['pas-vue'].length ? tr('ea.rangee.pasVues', { n: d['pas-vue'].length }) : total ? tr('ea.rangee.aPoster', { n: d['a-poster'].length }) : tr('ea.rangee.vide');
  return (
    <>
      <Groupe attrs={{ 'data-ea-dossier': String(total), 'data-ea-confirmer': String(enAttenteConf.length) }}>
        <Rangee titre={tr('ea.titre')} sousTitre={sous} ton={enAttenteConf.length || nBloques ? 'ambre' : 'neutre'} valeur={total ? String(total) : null} fin="chevron"
          onClick={() => setOuvert(true)} attrs={{ 'data-ea-ouvrir': '' }}/>
      </Groupe>
      <Dossier M={M} ouvert={ouvert} onFermer={() => setOuvert(false)} d={d} conf={enAttenteConf} etat={etat} maj={maj}/>
    </>
  );
}

const PAR = { lien: 'ea.par.lien', reference: 'ea.par.reference', marque: 'ea.par.marque', toucher: 'ea.par.toucher' };

function Dossier({ M, ouvert, onFermer, d, conf, etat, maj }) {
  const [creer, setCreer] = React.useState(false);
  // (29 nov., en-attente-3) Les comptes Vinted BLOQUÉS prouvés (« Reprendre ses annonces ») et ceux relus « actifs » qui ont
  // des reprises (« Annonces en double »). Pas su ⇒ rien.
  const cb = (M.useComptesBloques || useComptesBloques)();
  const [reprise, setReprise] = React.useState('');
  const [noms, setNoms] = React.useState({});
  React.useEffect(() => { if (!ouvert) return undefined; let vivant = true;
    import('./sites.js').then((m) => m.lireComptesVintedEA(M)).then((l) => { if (vivant && Array.isArray(l)) setNoms(Object.fromEntries(l.map((c) => [String(c.uid), c.nom]))); }, () => {});
    return () => { vivant = false; }; }, [ouvert]); // eslint-disable-line react-hooks/exhaustive-deps
  const labels = M.load('vinted_account_labels', {}) || {};
  const nomDe = (uid) => labels[uid] || noms[uid] || tr('ea.bloque.compteN', { uid });
  const bloques = [...(cb && cb.bloques instanceof Set ? cb.bloques : [])].sort();
  const repris = new Set(Object.values(etat.neuves).filter((f) => f && f.reprise && f.reprise.uid).map((f) => String(f.reprise.uid)));
  const actifs = Object.entries((cb && cb.etats) || {}).filter(([uid, e]) => e && e.etat === 'actif' && repris.has(String(uid))).map(([uid]) => uid).sort();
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
  const vig = (f) => vignettes[etat.cle(f.numero)] || (Array.isArray(f.photosOrigine) && f.photosOrigine[0]) || '';
  const rangeeFiche = (f, sousTitre, ton = 'neutre') => (
    <Rangee key={f.id} titre={f.titre || tr('ea.sansTitre')} sousTitre={sousTitre} ton={ton} plaque={<Plaque numero={f.numero}/>}
      vignette={<Vignette src={vig(f)} taille={44}/>} fin="chevron" onClick={() => setFiche(f)} attrs={{ 'data-ea-fiche': f.numero, 'data-ea-etat': f._etat || '' }}/>
  );
  return (
    <>
      <Feuille ouverte={ouvert} onFermer={onFermer} titre={tr('ea.titre')} detente="pleine" attrs={{ 'data-ea-feuille': '' }}
        pied={<Bouton variante="plein" large onClick={() => setCreer(true)} attrs={{ 'data-ea-nouveau': '' }}>{tr('ea.nouveau')}</Bouton>}>
        {bloques.length ? <Groupe titre={tr('ea.bloque.titre')} pied={tr('ea.bloque.pied')} attrs={{ 'data-ea-bloques': String(bloques.length) }}>
          {bloques.map((uid) => <Rangee key={uid} titre={tr('ea.bloque.reprendre', { nom: nomDe(uid) })} sousTitre={tr('ea.bloque.sous')} ton="ambre" fin="chevron"
            onClick={() => setReprise(uid)} attrs={{ 'data-ea-reprendre': uid }}/>)}
        </Groupe> : null}
        {ouvert && actifs.length ? <EnDouble M={M} uids={actifs} etats={cb.etats} nomDe={nomDe}/> : null}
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
        {!conf.length && !toutes.length && !bloques.length ? <Vide phrase={tr('ea.vide')} detail={tr('ea.videDetail')}/> : null}
      </Feuille>
      <Creer M={M} ouverte={creer} onFermer={() => setCreer(false)} onCree={(f) => { setCreer(false); maj(); setFiche(f); }}/>
      <Reprendre M={M} uid={reprise} nom={reprise ? nomDe(reprise) : ''} onFermer={() => setReprise('')} onFait={(n) => { setReprise(''); maj(); setDit({ id: Date.now(), message: tr('ea.reprise.fait', { n }) }); }}/>
      <Article M={M} f={fiche ? (etat.neuves[fiche.id] || fiche) : null} vignette={fiche ? vig(fiche) : ''} etat={etat} onFermer={() => setFiche(null)} maj={maj}
        aConfirmerVinted={!!(fiche && conf.some((x) => (x.candidats || []).some((c) => String(c.fiche.id) === String(fiche.id))))}/>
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

// ── « REPRENDRE SES ANNONCES » D'UN COMPTE BLOQUÉ (29 nov., en-attente-3, src/enAttente/reprise.js) ──────────────────
// Chaque annonce encore présente ⇒ un article « En attente » : N° INCHANGÉ, photos d'origine (adresses, telles quelles,
// aucune marque), titre, description, prix. Il choisit où republier. Rien n'est écrit avant SON toucher (le plein).
function Reprendre({ M, uid, nom, onFermer, onFait }) {
  const [lu, setLu] = React.useState(undefined);
  const [ou, setOu] = React.useState({ site: '', compte: '' });
  React.useEffect(() => { if (!uid) return undefined; let vivant = true; setLu(undefined); setOu({ site: '', compte: '' });
    import('./sites.js').then((m) => m.lireAnnoncesCompteEA(M, uid)).then((x) => { if (vivant) setLu(x || { presentes: null }); }, () => { if (vivant) setLu({ presentes: null }); });
    return () => { vivant = false; }; }, [uid]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!uid) return <Feuille ouverte={false} onFermer={onFermer} titre=""/>;
  const lignes = lu && Array.isArray(lu.presentes) ? annoncesAReprendre({ annonces: lu.presentes, numeros: M.load('vinted_annonce_numeros', {}) || {}, pages: lu.pages, ouvertes: fichesOuvertes(M.load(CLE_FICHES, {}) || {}) }) : [];
  const prets = lignes.filter((l) => !l.raison);
  const reprendre = () => {
    const r = M.reprendreAnnoncesEnAttente(fichesDeReprise(prets, { uid, ou }));
    if (!r || !r.ok) return tr('ea.reprise.refus.' + ((r && r.raison) || 'numeros'));
    onFait(r.n); return '';
  };
  const sous = (l) => l.raison ? tr('ea.reprise.raison.' + l.raison) : [l.prix ? eur(l.prix) : '', (l.photos.length === 1 ? tr('ea.reprise.nPhoto1') : tr('ea.reprise.nPhotos', { n: l.photos.length }))].filter(Boolean).join(' · ');
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('ea.reprise.titre', { nom })} detente="pleine" attrs={{ 'data-ea-reprise': uid }}
      pied={<Bouton variante="plein" large indisponible={!prets.length} raison={lu === undefined ? tr('ea.site.lecture') : tr('ea.reprise.rien')} onClick={reprendre} attrs={{ 'data-ea-reprise-ok': String(prets.length) }}>{tr('ea.reprise.bouton', { n: prets.length })}</Bouton>}>
      <p className="ea-note" data-ea-reprise-explique="">{tr('ea.reprise.explique')}</p>
      <ChoixOu M={M} ou={ou} onChange={setOu} sauf={uid}/>
      {lu === undefined ? <Groupe><Rangee titre={tr('ea.site.lecture')}/></Groupe>
        : !Array.isArray(lu.presentes) ? <Vide phrase={tr('ea.reprise.pasLu')} detail={tr('ea.reprise.pasLuDetail')}/>
        : !lignes.length ? <Vide phrase={tr('ea.reprise.aucune')}/>
        : <Groupe titre={tr('ea.reprise.annonces', { n: lignes.length })} pied={tr('ea.reprise.photosPied')} attrs={{ 'data-ea-reprise-lignes': String(lignes.length) }}>
          {lignes.map((l) => <Rangee key={l.itemId} titre={l.titre || tr('ea.sansTitre')} sousTitre={sous(l)} plaque={l.numero ? <Plaque numero={l.numero}/> : null}
            vignette={<Vignette src={l.photos[0] || ''} taille={44}/>} attrs={{ 'data-ea-reprise-ligne': l.itemId, 'data-ea-reprise-raison': l.raison || 'ok' }}/>)}
        </Groupe>}
    </Feuille>
  );
}

// ── « ANNONCES EN DOUBLE » : COMPTE DÉBLOQUÉ ENSUITE (29 nov., en-attente-3) ───────────────────────────────────────────
// Les annonces du compte relu « actif » dont la paire (même N° par identité) est en ligne ailleurs. « Supprimer » : SON
// toucher, confirmé, ouvre le panneau de l'extension sur CETTE annonce (§3 : jamais de suppression automatique).
const NOM_SITE_COURT = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire' };
function EnDouble({ M, uids, etats, nomDe }) {
  const [lus, setLus] = React.useState({});
  const [msg, setMsg] = React.useState(null);
  React.useEffect(() => { let vivant = true;
    import('./sites.js').then((m) => Promise.all(uids.map((uid) => m.lireAnnoncesCompteEA(M, uid, { pages: false }).then((x) => [uid, x && x.presentes], () => [uid, null]))))
      .then((l) => { if (vivant) setLus(Object.fromEntries(l)); }, () => {});
    return () => { vivant = false; }; }, [uids.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  const vcLiens = M.vcCarte ? M.vcCarte('vrm_vc_liens') : (M.load('vrm_vc_liens', {}) || {});
  const liste = uids.flatMap((uid) => annoncesEnDouble({ uid, etat: etats && etats[uid], presentes: lus[uid], fiches: M.load(CLE_FICHES, {}) || {}, numeros: M.load('vinted_annonce_numeros', {}) || {},
    lbcLiens: M.load('vrm_lbc_liens', {}) || {}, vcLiens }).map((x) => ({ ...x, uid })));
  if (!liste.length) return null;
  const supprimer = async (x) => {
    const ouvrir = M.ouvrirPanneau || (await import('../ouvrirPanneau.js')).ouvrirPanneau;
    const ok = ouvrir({ site: 'vinted', page: 'annonces', ids: [x.itemId], action: 'supprimer', compte: x.uid });
    setMsg({ id: Date.now(), message: ok ? tr('ea.double.ouvert') : tr('ea.double.pasOuvert', { nom: nomDe(x.uid) }) });
  };
  const ailleurs = (x) => [...new Set(x.ou.map((o) => NOM_SITE_COURT[o.split(':')[0]]))].join(', ');
  return (
    <>
      <Groupe titre={tr('ea.double.titre')} pied={tr('ea.double.pied')} attrs={{ 'data-ea-doubles': String(liste.length) }}>
        {liste.map((x) => <div key={x.uid + x.itemId} className="ea-conf" data-ea-double={x.itemId}>
          <Rangee titre={x.titre || tr('ea.sansTitre')} plaque={<Plaque numero={x.numero}/>} sousTitre={tr('ea.double.sous', { nom: nomDe(x.uid), ou: ailleurs(x) })} ton="ambre"/>
          <Bouton variante="destructif" ton="ambre" confirmation={tr('ea.double.confirmer', { n: x.numero })} onClick={() => supprimer(x)} attrs={{ 'data-ea-double-supprimer': x.itemId }}>{tr('ea.double.supprimer')}</Bouton>
        </div>)}
      </Groupe>
      {msg ? <Toast key={msg.id} message={msg.message} onFin={() => setMsg(null)}/> : null}
    </>
  );
}

// ── « OÙ LE PUBLIER » (29 nov., en-attente-2) ─────────────────────────────────────────────────────────────────────
// Un menu replié : « Pas encore choisi », chacun de ses comptes Vinted, Leboncoin, Vestiaire, eBay. `sauf` : un compte à ne
// pas proposer (le compte BLOQUÉ d'une reprise). Rien n'est écrit ici : le choix part avec la fiche.
export function ChoixOu({ M, ou, onChange, actif = true, sauf = '' }) {
  const [ouvert, setOuvert] = React.useState(false);
  const [comptes, setComptes] = React.useState(undefined);
  React.useEffect(() => { if (!actif || comptes !== undefined) return undefined; let vivant = true;
    import('./sites.js').then((m) => m.lireComptesVintedEA(M)).then((l) => { if (vivant) setComptes(l || null); }, () => { if (vivant) setComptes(null); });
    return () => { vivant = false; }; }, [actif]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (!actif) setOuvert(false); }, [actif]);
  const lesComptes = (Array.isArray(comptes) ? comptes : []).filter((c) => String(c.uid) !== String(sauf));
  const options = [{ cle: '', site: '', compte: '', titre: tr('ea.ou.pasChoisi') },
    ...lesComptes.map((c) => ({ cle: 'v:' + c.uid, site: 'vinted', compte: c.uid, titre: tr('ea.ou.vinted', { nom: c.nom }) })),
    ...(lesComptes.length ? [] : [{ cle: 'vinted', site: 'vinted', compte: '', titre: 'Vinted' }]),
    { cle: 'leboncoin', site: 'leboncoin', compte: '', titre: 'Leboncoin' }, { cle: 'vestiaire', site: 'vestiaire', compte: '', titre: 'Vestiaire Collective' }, { cle: 'ebay', site: 'ebay', compte: '', titre: 'eBay' }];
  const cleOu = ou.compte ? 'v:' + ou.compte : ou.site;
  const lib = (options.find((o) => o.cle === cleOu) || options[0]).titre;
  return (
    <Groupe titre={tr('ea.ou.titre')} pied={tr('ea.ou.pied')} attrs={{ 'data-ea-ou': cleOu || 'aucun' }}>
      <Rangee titre={lib} icone={ou.site ? <LogoSite site={ou.site} taille={20}/> : null} fin={ouvert ? null : 'chevron'} onClick={() => setOuvert((x) => !x)} attrs={{ 'data-ea-ou-ouvrir': '' }}/>
      {ouvert ? options.filter((o) => o.cle !== cleOu).map((o) => (
        <Rangee key={o.cle || 'aucun'} titre={o.titre} icone={o.site ? <LogoSite site={o.site} taille={20}/> : null}
          onClick={() => { onChange({ site: o.site, compte: o.compte }); setOuvert(false); }} attrs={{ 'data-ea-ou-choix': o.cle || 'aucun' }}/>
      )) : null}
    </Groupe>
  );
}

// ── NOUVEL ARTICLE ────────────────────────────────────────────────────────────────────────────────────────────────
function Creer({ M, ouverte, onFermer, onCree }) {
  const [photos, setPhotos] = React.useState([]);   // [{ cle, img, empreinte }]
  const [v, setV] = React.useState({ titre: '', marque: '', prixAchat: '', prix: '', description: '' });
  // (29 nov., en-attente-2) « Où le publier ? » : un compte Vinted, ou Leboncoin / Vestiaire / eBay — rien = pas encore choisi.
  // La proposition « C'est celle-ci ? » ne regarde alors que CE compte / CE site (src/enAttente.js `candidatsEnAttente`).
  const [ou, setOu] = React.useState({ site: '', compte: '' });

  const [lecture, setLecture] = React.useState(false);
  const [raison, setRaison] = React.useState('');
  const marquer = !!((M.load(CLE_MARQUER, null) || {}).actif);
  const refFichier = React.useRef(null);
  React.useEffect(() => { if (!ouverte) { setPhotos([]); setV({ titre: '', marque: '', prixAchat: '', prix: '', description: '' }); setRaison(''); setOu({ site: '', compte: '' }); } }, [ouverte]);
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
    const r = await M.creerArticleEnAttente({ ...v, site: ou.site, compte: ou.compte, photos: imgs, empreintes: photos.map((p) => p.empreinte).filter(Boolean),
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
        <Champ libelle={tr('ea.champ.prix')} valeur={v.prix} onChange={poser('prix')} inputMode="decimal" suffixe="€" attrs={{ 'data-ea-champ': 'prix' }}/>
      </Groupe>
      <ChoixOu M={M} ou={ou} onChange={setOu} actif={ouverte}/>
      <Groupe pied={tr('ea.marquerPied')}>
        <Rangee titre={tr('ea.marquer')} interrupteur={{ actif: marquer, onChange: basculerMarque }} attrs={{ 'data-ea-marquer': marquer ? 'oui' : 'non' }}/>
      </Groupe>
      {raison ? <p className="ea-raison" role="status" data-ton="ambre">{raison}</p> : null}
    </Feuille>
  );
}

// ── L'ARTICLE ─────────────────────────────────────────────────────────────────────────────────────────────────────
const NOM_SITE = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay' };
const ETAT_SITE = { 'a-publier': 'ea.site.aPublier', poste: 'ea.site.poste', 'en-ligne': 'ea.site.enLigne', 'a-confirmer': 'ea.site.aConfirmer' };
const eur = (n) => `${(Math.round(Number(n) * 100) / 100).toFixed(Number.isInteger(Number(n)) ? 0 : 2).replace('.', ',')} €`;
function Article({ M, f, vignette, etat, onFermer, maj, aConfirmerVinted = false }) {
  const ordinateur = useOrdinateur();
  const [lienOuvert, setLienOuvert] = React.useState(false);
  const [lien, setLien] = React.useState('');
  const [dit, setDit] = React.useState('');           // le texte à copier à la main (copie impossible ici)
  const [msg, setMsg] = React.useState(null);          // ce qu'un geste a fait, dit 3 s (Toast)
  const dire = (t) => { if (t) setMsg({ id: Date.now() + Math.random(), message: t }); };
  const [sites, setSites] = React.useState(undefined);     // undefined en cours · lecture (chaque site : null = pas su)
  const [ebayConf, setEbayConf] = React.useState(false);
  const [ebayEnvoi, setEbayEnvoi] = React.useState(false);
  const [prix, setPrix] = React.useState('');
  const [tic, setTic] = React.useState(0);
  React.useEffect(() => { setLienOuvert(false); setLien(''); setDit(''); setEbayConf(false); setPrix(f && f.prix != null ? String(f.prix).replace('.', ',') : '');
    if (f && window.__vrmLienPartage) { setLien(window.__vrmLienPartage); setLienOuvert(true); window.__vrmLienPartage = null; } }, [f && f.id]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (!f) return undefined; let vivant = true; setSites(undefined);
    import('./sites.js').then((m) => m.lireSitesArticle(M)).then((x) => { if (vivant) setSites(x || null); }, () => { if (vivant) setSites(null); });
    return () => { vivant = false; }; }, [f && f.id, tic]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!f) return <Feuille ouverte={false} onFermer={onFermer} titre=""/>;
  const k = etat.cle(f.numero);
  const reconnue = etat.portes.has(k);
  const r = etat.reconnues[k];
  const modifier = (champs) => { M.modifierArticleEnAttente(f.id, champs); maj(); };
  const texte = descriptionAvecReference([f.titre, f.description].filter(Boolean).join('\n\n'), f.numero);
  const copier = async () => { try { await navigator.clipboard.writeText(texte); return tr('ea.copie'); } catch (_) { setDit(texte); return tr('ea.copiePasPossible'); } };
  const photosStudio = async () => { if (Array.isArray(f.photosOrigine) && f.photosOrigine.length) return f.photosOrigine.slice();   // une reprise : les photos d'origine, telles quelles
    const { lireStudio } = await import('../studioPhoto.js'); const s = await lireStudio(M.STUDIO_BASE, M.cleNum(f.numero)); return s && Array.isArray(s.photos) ? s.photos.map((p) => p.img).filter(Boolean) : null; };
  const enregistrer = async () => { const imgs = await photosStudio(); if (imgs == null) return tr('ea.photosPasLues'); if (!imgs.length) return tr('ea.aucunePhoto');
    const { sortirPhotos } = await import('./photos.js'); const s = await sortirPhotos(imgs, 'N' + f.numero); return s === 'partage' || s === 'telecharge' ? tr('ea.photosSorties', { n: imgs.length }) : s === 'annule' ? '' : tr('ea.photosPasSorties'); };
  const poste = () => { modifier({ posteAt: new Date().toISOString() }); setLienOuvert(true); };
  // Le lien Leboncoin : l'identité de l'annonce (`vrm_lbc_liens`, la carte de la liaison).
  const relierLbc = (adId) => {
    const liens = M.load('vrm_lbc_liens', {}) || {};
    if (liens[adId] && etat.cle(liens[adId]) !== k) return tr('ea.lienDejaPris', { n: liens[adId] });
    M.save('vrm_lbc_liens', { ...liens, [adId]: String(f.numero) }); M.emettreClesRelues(['vrm_lbc_liens']);
    modifier({ lienLbc: { adId, at: new Date().toISOString() }, posteAt: f.posteAt || new Date().toISOString() }); setLienOuvert(false); return tr('ea.lienLbc');
  };
  // (29 nov., en-attente-2) Le lien Vestiaire : `vrm_vc_liens[productId]` (src/lienVestiaire.js) — l'identité lue par
  // `numeroVcIdentite` ; un N° que VRM avait donné à ce produit reste servi (`de`, à barrer sur le carton).
  const relierVc = (productId) => {
    const liens = M.vcCarte ? M.vcCarte('vrm_vc_liens') : (M.load('vrm_vc_liens', {}) || {});
    const x = lienVcEnAttente({ liens, numerosVc: M.vcCarte ? M.vcCarte('vrm_vc_numeros') : (M.load('vrm_vc_numeros', {}) || {}), productId, numero: f.numero, ficheId: f.id, cle: etat.cle });
    if (x.refus) return x.refus === 'deja-relie' ? tr('ea.lienDejaPris', { n: x.numero }) : x.refus === 'numero-ailleurs' ? tr('ea.lienVcNumeroAilleurs', { n: f.numero }) : tr('ea.lienIllisible');
    if (!x.deja) { if (M.vcPoser) M.vcPoser('vrm_vc_liens', x.liens); else M.save('vrm_vc_liens', x.liens); M.emettreClesRelues(['vrm_vc_liens']); }
    modifier({ lienVc: { productId, at: new Date().toISOString() }, posteAt: f.posteAt || new Date().toISOString() }); setLienOuvert(false); return tr('ea.lienVc');
  };
  const appliquerLien = (texteLien) => {
    const id = itemIdDuLien(texteLien);
    if (id) { modifier({ lien: { itemId: id, at: new Date().toISOString() }, posteAt: f.posteAt || new Date().toISOString() }); setLienOuvert(false); return tr('ea.lienVinted'); }
    const lbc = annonceLbcDuLien(texteLien); if (lbc) return relierLbc(lbc);
    const vc = produitVcDuLien(texteLien); if (vc) return relierVc(vc);
    return tr('ea.lienIllisible');
  };
  const collerLien = async () => { try { const t = await navigator.clipboard.readText(); if (t && t.trim()) { setLien(t); return appliquerLien(t); } } catch (_) {} return tr('ea.collerAMain'); };
  const retirer = () => { modifier({ retireeAt: new Date().toISOString() }); onFermer(); };
  // L'état sur chaque site (src/enAttente.js `etatsSitesFiche`) et les propositions d'ailleurs (photo proche, SON toucher).
  const lu = sites || {};
  const relies = { leboncoin: new Set(Object.keys(M.load('vrm_lbc_liens', {}) || {})), vestiaire: new Set(Object.keys((M.vcCarte ? M.vcCarte('vrm_vc_liens') : M.load('vrm_vc_liens', {})) || {})) };
  const props = sites ? propositionsAutresSites({ fiche: f, empreintesSites: lu.empreintes || {}, relies }) : [];
  const etats = etatsSitesFiche(f, { cle: etat.cle, vus: { vinted: etat.portesVinted.has(k), leboncoin: lu.leboncoin ? lu.leboncoin.ids : null, vestiaire: lu.vestiaire ? lu.vestiaire.ids : null, ebay: lu.ebay || null },
    aConfirmer: { vinted: aConfirmerVinted, leboncoin: props.some((x) => x.site === 'leboncoin'), vestiaire: props.some((x) => x.site === 'vestiaire') } });
  const sousSite = (s) => {
    const e = etats[s];
    if (sites === undefined && s !== 'vinted' && e !== 'en-ligne') return tr('ea.site.lecture');
    if (s === 'ebay' && e === 'poste') return tr('ea.site.ebayBrouillon');
    if (e === 'poste' && s !== 'vinted' && sites && lu[s] === null) return tr('ea.site.pasSu');
    return tr(ETAT_SITE[e]);
  };
  const prixEnr = () => { const n = Number(String(prix).replace(',', '.').trim()); const v = Number.isFinite(n) && n > 0 && n < 100000 ? Math.round(n * 100) / 100 : undefined; if (v !== f.prix) modifier({ prix: v }); };
  const envoyerEbay = async () => {
    setEbayEnvoi(true);
    let x = null; try { const m = await import('./sites.js'); x = await m.preparerEbayEnAttente(M, f); } catch (_) { x = null; }
    setEbayEnvoi(false); setEbayConf(false);
    if (!x || !x.ok) { dire(tr('ea.ebay.refus.' + ((x && x.raison) || 'ebayRefus')) + (x && x.detail ? ' · ' + x.detail : '')); return; }
    modifier({ ebay: { brouillonId: x.brouillonId, at: new Date().toISOString() } });
    dire(x.manque && x.manque.length ? tr('ea.ebay.preteManque', { l: x.manque.join(', ') }) : tr('ea.ebay.prete'));
  };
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
      <Groupe titre={tr('ea.sites')} attrs={{ 'data-ea-sites': sites === undefined ? 'lecture' : '' }}>
        {SITES_EA.map((s) => <Rangee key={s} titre={NOM_SITE[s]} sousTitre={sousSite(s)} icone={<LogoSite site={s} taille={20} nom={NOM_SITE[s]}/>} ton={etats[s] === 'a-confirmer' ? 'ambre' : 'neutre'}
          attrs={{ 'data-ea-site': s, 'data-ea-site-etat': etats[s] }}/>)}
      </Groupe>
      {props.length ? <Groupe titre={tr('ea.ailleurs.titre')} pied={tr('ea.ailleurs.pied')} attrs={{ 'data-ea-ailleurs': String(props.length) }}>
        {props.slice(0, 8).map((x) => <Rangee key={x.site + x.id} titre={(lu[x.site] && lu[x.site].titres && lu[x.site].titres[x.id]) || tr('ea.ailleurs.annonce', { site: NOM_SITE[x.site], id: x.id })}
          sousTitre={[NOM_SITE[x.site], x.distance <= 13 ? tr('ea.conf.photoProche') : tr('ea.ailleurs.ressemble')].join(' · ')} icone={<LogoSite site={x.site} taille={20}/>} ton="ambre" fin="chevron"
          onClick={() => { dire(x.site === 'leboncoin' ? relierLbc(x.id) : relierVc(x.id)); setTic((t) => t + 1); }} attrs={{ 'data-ea-ailleurs-oui': x.site + ':' + x.id }}/>)}
      </Groupe> : null}
      <Groupe titre={tr('ea.etapes')}>
        <Rangee titre={tr('ea.etape.photos')} sousTitre={f.marquees ? tr('ea.etape.photosMarquees') : tr('ea.etape.photosSous')} fin="chevron" onClick={enregistrer} attrs={{ 'data-ea-enregistrer': '' }}/>
        <Rangee titre={tr('ea.etape.copier')} sousTitre={texteReference(f.numero)} fin="chevron" onClick={copier} attrs={{ 'data-ea-copier': '' }}/>
        {ordinateur ? <Rangee titre={tr('ea.etape.extension')} sousTitre={tr('ea.etape.extensionSous')} pied={<BoutonExtension action="creerVinted" ids={[String(f.numero)]} attrs={{ 'data-ea-extension': f.numero }}/>}/> : null}
        {ordinateur ? <Rangee titre={tr('ea.etape.vestiaire')} sousTitre={tr('ea.etape.vestiaireSous')} pied={<BoutonExtension action="publier" site="vestiaire" ids={[String(f.numero)]} attrs={{ 'data-ea-extension-vc': f.numero }}/>}/> : null}
        <Rangee titre={f.ebay && f.ebay.brouillonId ? tr('ea.ebay.dejaPrete') : tr('ea.ebay.preparer')} sousTitre={f.prix ? tr('ea.ebay.sous', { prix: eur(f.prix), n: f.numero }) : tr('ea.ebay.sansPrix')}
          fin={f.ebay && f.ebay.brouillonId ? null : 'chevron'} onClick={f.ebay && f.ebay.brouillonId ? undefined : () => { if (!f.prix) { dire(tr('ea.ebay.refus.prix')); return; } setEbayConf(true); }} attrs={{ 'data-ea-ebay': f.ebay && f.ebay.brouillonId ? 'prete' : '' }}/>
      </Groupe>
      {ebayConf ? <Groupe titre={tr('ea.ebay.confTitre')} pied={tr('ea.ebay.confPied')} attrs={{ 'data-ea-ebay-conf': '' }}>
        <Rangee titre={ebayEnvoi ? tr('ea.ebay.envoi') : tr('ea.ebay.confirmer', { prix: eur(f.prix) })} fin={ebayEnvoi ? null : 'chevron'} onClick={ebayEnvoi ? undefined : envoyerEbay} attrs={{ 'data-ea-ebay-confirmer': String(f.prix) }}/>
        <Rangee titre={tr('ea.ebay.annuler')} onClick={() => setEbayConf(false)} attrs={{ 'data-ea-ebay-annuler': '' }}/>
      </Groupe> : null}
      <Groupe titre={tr('ea.prix.titre')} pied={tr('ea.prix.pied')}>
        <Champ libelle={tr('ea.champ.prix')} valeur={prix} onChange={(x) => setPrix(typeof x === 'string' ? x : (x && x.target ? x.target.value : ''))} inputMode="decimal" suffixe="€" attrs={{ 'data-ea-prix': '', onBlur: prixEnr }}/>
      </Groupe>
      {dit ? <pre className="ea-texte" data-ea-texte="">{dit}</pre> : null}
      {lienOuvert && !reconnue ? <Groupe titre={tr('ea.lienTitre')} pied={tr('ea.lienPied')} attrs={{ 'data-ea-lien': '' }}>
        <Rangee titre={tr('ea.collerPressePapiers')} fin="chevron" onClick={collerLien} attrs={{ 'data-ea-coller': '' }}/>
        <Champ libelle={tr('ea.lienChamp')} valeur={lien} onChange={(x) => setLien(typeof x === 'string' ? x : (x && x.target ? x.target.value : ''))} attrs={{ 'data-ea-lien-champ': '' }}/>
        <Rangee titre={tr('ea.lienValider')} onClick={() => dire(appliquerLien(lien))} attrs={{ 'data-ea-lien-valider': '' }}/>
        <Rangee titre={tr('ea.sansLien')} sousTitre={tr('ea.sansLienSous')} onClick={() => setLienOuvert(false)} attrs={{ 'data-ea-sans-lien': '' }}/>
      </Groupe> : null}
      <Groupe>
        {f.posteAt && !reconnue ? <Rangee titre={tr('ea.pasEncorePoste')} onClick={() => modifier({ posteAt: undefined, lien: undefined })} attrs={{ 'data-ea-depos': '' }}/> : null}
        <Bouton variante="destructif" ton="ambre" confirmation={tr('ea.retirerConfirmer', { n: f.numero })} onClick={retirer} attrs={{ 'data-ea-retirer': f.numero }}>{tr('ea.retirer')}</Bouton>
      </Groupe>
      <p className="ea-note">{tr('ea.retirerNote')}</p>
      {msg ? <Toast key={msg.id} message={msg.message} onFin={() => setMsg(null)}/> : null}
    </Feuille>
  );
}
