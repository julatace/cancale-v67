// ── src/litiges/LitigesSite.jsx — « RETOURS ET LITIGES » D'UN SITE, CÔTÉ VENTES OU CÔTÉ ACHATS (24 déc. 2026, lot litiges-sites) ──
// Julien : « Pour les ventes ET les achats, il faut un côté litiges, à chaque fois, dans chaque plateforme » ; « pour un achat, il
// n'y a pas forcément besoin d'un dossier de preuves ; il faut que tout soit adapté au cas ».
// UNE liste (une rangée par identité : photo, titre, ce qui se passe · la date limite LUE, sinon « — ») ; la rangée ouvre SA feuille,
// qui ne montre QUE les champs de SON cas (src/litiges/litigesSite.js `CHAMPS_DU_CAS`) et SES gestes :
//   vente : la réclamation, la date limite pour répondre, le retour à recevoir, les preuves rangées, « Dossier PDF », le lien du site
//           (eBay : « Répondre dans VRM » quand VRM sait le faire) ;
//   achat : où en est le retour, « Bordereau de retour » (son PDF : e-mail de Vinted ou page de Kops, le chemin des
//           bordereaux de vente — tamponné RETOUR), la date limite pour renvoyer, où déposer, le suivi, le montant à récupérer ; un
//           litige qu'IL a ouvert dit « tes photos de l'article reçu » (pas de dossier PDF : il est fait pour un vendeur).
// AUCUNE RÈGLE ICI. « Nouveau » : le registre unique (src/vu/nouveaute.js), genre `litiges_{site}_{sens}` — la pastille de l'onglet
// Ventes (ou Commandes · Retours) ou Achats de CE site.
import React from 'react';
import { usePublierMontrees } from './montresVentes.js';
import { tr } from '../i18n/index.js';
import { localeCourante } from '../i18n/index.js';
import { Groupe, Rangee, Vignette, Feuille, Faits, Fait, Actions, TIRET } from '../natif/index.js';
import { useNouveautes, MarqueNouveau } from '../vu/Nouveaute.jsx';
import { genreLitige } from '../vu/nouveaute.js';
import { itemsNouveaute } from './litigesSite.js';
import { IconeCompte } from '../natif/RangeeArticle.jsx';
import { gesteDansVrm, clicGeste } from '../ebay/gesteLitige.js';
import './litiges-site.css';

const NOM_SITE = { vinted: 'Vinted', ebay: 'eBay', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire' };
const nomOutil = (via) => (via === 'kops' ? 'Kops' : via === 'souk' ? 'Souk' : '');
const euros = (v) => { try { return Number(v).toLocaleString(localeCourante(), { style: 'currency', currency: 'EUR' }); } catch (_) { return String(v) + ' €'; } };

// La phrase de la date limite (LUE) ou « — ».
export const phraseLimiteSite = (f) => (f && f.limite ? tr('lsi.lim.' + (f.limite.sorte || 'agir'), { d: f.limite.texte }) : tr('lsi.lim.nonLue'));
const libCas = (f) => tr(`lsi.cas.${f.sens}.${f.cas}`);
// Ce que la rangée dit sous le titre : le cas, puis l'étape (achat : « À déposer », vente : l'étape du retour), puis la date.
function sousTitre(f) {
  const etape = f.sens === 'achat' && f.cas === 'retour' ? (f.etatRetour ? tr('lit2.etape.' + f.etatRetour) : '') : f.sens === 'vente' && f.retourARecevoir && f.retourARecevoir.etape ? f.retourARecevoir.etape : '';
  const conf = f.sens === 'vente' && f.reclamation && f.reclamation.aConfirmer ? tr('lsi.aConfirmer') : '';
  return [libCas(f), etape, conf, f.cas === 'rembourse' || !f.limite ? '' : phraseLimiteSite(f)].filter(Boolean).join(' · ');
}

// (31 déc., v19-ventes — « il faudrait afficher le compte ») Le compte de la vente, dessiné comme sur les rangées de Ventes.
const CompteFiche = ({ nom }) => <span className="n-tt-article-qui lsi-compte" data-lsi-compte={nom}><IconeCompte/><span className="n-tt-article-qui-nom">{nom}</span></span>;

// Les champs d'une feuille, CEUX DU CAS seulement, dans l'ordre du cas.
function Champs({ f }) {
  const L = [];
  for (const k of f.champs || []) {
    if (k === 'reclamation') {
      L.push(<Fait key="rec" libelle={tr('lsi.f.reclamation')} valeur={libCas(f)} attrs={{ 'data-lsi-champ': 'reclamation' }}/>);
      if (f.reclamation && f.reclamation.raison) L.push(<Fait key="raison" libelle={tr('lsi.f.raison')} valeur={f.reclamation.raison} attrs={{ 'data-lsi-champ': 'raison' }}/>);
    } else if (k === 'limite') {
      L.push(<Fait key="lim" libelle={tr('lsi.f.limite.' + ((f.limite && f.limite.sorte) || (f.sens === 'achat' ? 'renvoyer' : 'repondre')))} valeur={f.limite ? f.limite.texte : TIRET}
        detail={f.limite ? '' : tr('lsi.lim.pasLue')} ton={f.presse ? 'ambre' : 'neutre'} attrs={{ 'data-lsi-champ': 'limite', 'data-lsi-limite': f.limite ? f.limite.iso.slice(0, 10) : '' }}/>);
    } else if (k === 'retourARecevoir') {
      L.push(<Fait key="ret" libelle={tr('lsi.f.retourARecevoir')} valeur={(f.retourARecevoir && f.retourARecevoir.etape) || TIRET} detail={(f.retourARecevoir && f.retourARecevoir.etape) ? '' : tr('lsi.retour.pasLu')} attrs={{ 'data-lsi-champ': 'retourARecevoir' }}/>);
    } else if (k === 'preuves') {
      const p = f.preuves || [];
      const n = p.filter((x) => x.etat === 'ok').length;
      L.push(<Fait key="pr" libelle={tr('lsi.f.preuves')} valeur={p.length ? tr('lsi.preuves.n', { n, t: p.length }) : TIRET}
        detail={p.filter((x) => x.etat === 'ok').map((x) => tr('lsi.preuve.' + x.cle)).join(', ')} attrs={{ 'data-lsi-champ': 'preuves', 'data-lsi-preuves': String(n) }}/>);
    } else if (k === 'etat') {
      L.push(<Fait key="etat" libelle={tr('lsi.f.etat')} valeur={libCas(f)} attrs={{ 'data-lsi-champ': 'etat' }}/>);
    } else if (k === 'etatRetour') {
      L.push(<Fait key="er" libelle={tr('lsi.f.etatRetour')} valeur={f.etatRetour === 'rembourse' ? tr('lsi.etape.rembourse') : tr('lit2.etape.' + f.etatRetour)} attrs={{ 'data-lsi-champ': 'etatRetour', 'data-lsi-etape': f.etatRetour }}/>);
    } else if (k === 'bordereau') {
      const b = f.bordereau || { etat: 'aucun' };
      L.push(<Fait key="bd" libelle={tr('lsi.f.bordereau')} valeur={tr('lsi.bord.' + b.etat)} detail={b.via && b.via !== 'email' ? tr('lsi.bord.lu', { o: nomOutil(b.via) }) : ''}
        attrs={{ 'data-lsi-champ': 'bordereau', 'data-lsi-bord': b.etat }}/>);
    } else if (k === 'point') {
      const lieu = [f.transporteur, f.point].filter(Boolean).join(' · ');
      L.push(<Fait key="pt" libelle={tr('lsi.f.point')} valeur={lieu || TIRET} detail={lieu ? '' : tr('lsi.point.pasLu')} attrs={{ 'data-lsi-champ': 'point' }}/>);
    } else if (k === 'suivi') {
      L.push(<Fait key="sv" libelle={tr('lsi.f.suivi')} valeur={f.suivi ? (f.suivi.libelle || f.suivi.n) : TIRET} detail={f.suivi ? (f.suivi.libelle ? f.suivi.n : f.suivi.etat === 'passu' ? tr('lsi.suivi.passu') : '') : tr('lsi.suivi.aucun')}
        attrs={{ 'data-lsi-champ': 'suivi', 'data-lsi-suivi': f.suivi ? f.suivi.n : '' }}/>);
    } else if (k === 'montant') {
      const m = f.montant || { etat: 'passu' };
      const v = m.etat === 'rembourse' ? (m.valeur != null ? tr('lsi.montant.rembourse', { m: euros(m.valeur) }) : tr('lsi.montant.rembourseSans')) : m.etat === 'attendu' ? euros(m.valeur) : TIRET;
      L.push(<Fait key="mt" libelle={tr(m.etat === 'rembourse' ? 'lsi.f.montantRevenu' : 'lsi.f.montant')} valeur={v} detail={m.etat === 'passu' ? tr('lsi.montant.passu') : m.partiel ? tr('lsi.montant.partiel') : ''}
        attrs={{ 'data-lsi-champ': 'montant', 'data-lsi-montant': m.etat }}/>);
    } else if (k === 'photosAchat') {
      L.push(<Fait key="ph" libelle={tr('lsi.f.photosAchat')} valeur={tr('lsi.photosAchat')} attrs={{ 'data-lsi-champ': 'photosAchat' }}/>);
    }
  }
  return <Faits colonnes={2}>{L}</Faits>;
}

// Le lien du site (son clic) : par cas et par site ; eBay que VRM sait traiter ⇒ « Répondre dans VRM ».
function gesteSite(f, Icon) {
  const g = f.geste; if (!g || (!g.url && !g.vrm)) return null;
  const site = NOM_SITE[f.site] || f.site;
  if (gesteDansVrm(g)) return { cle: 'geste', libelle: tr('elit.repondreVrm'), icone: Icon ? <Icon name="chat" size={18}/> : null, onClick: clicGeste(g), attrs: { 'data-lsi-geste': 'vrm' } };
  return { cle: 'geste', libelle: tr(`lsi.g.${f.sens}.${f.cas}`, { site }), icone: Icon ? <Icon name="ext" size={18}/> : null,
    onClick: () => { try { window.open(g.url, '_blank', 'noopener'); } catch (_) { /* bloqué : rien */ } }, attrs: { 'data-lsi-geste': 'site', 'data-lsi-url': g.url } };
}

export function FeuilleLitige({ f, onFermer, Icon, Photo, onBordereau, onDossier }) {
  const [etatB, setEtatB] = React.useState('');
  const [etatD, setEtatD] = React.useState('');
  if (!f) return null;
  const b = f.bordereau;
  const actions = [];
  if (f.sens === 'achat' && b && b.etat === 'pret' && onBordereau) {
    // (29 déc., revue) 'bouton' : le PDF est prêt mais n'a pas pu s'ouvrir dans le toucher (iPhone, Android, fenêtre bloquée) ⇒ le
    // bouton devient « Ouvrir le PDF » (le 2ᵉ toucher l'ouvre, dans le geste) — comme `Imprimer` des cartes de retour.
    actions.push({ cle: 'bord', plein: true, libelle: etatB === 'bouton' ? tr('renv.pdf.ouvrir') : tr('lsi.b.bordereau'), icone: Icon ? <Icon name="printer" size={18}/> : null,
      onClick: async () => { setEtatB('occupe'); const r = await onBordereau(f.carte); setEtatB(r === 'passu' ? 'passu' : r === 'bouton' ? 'bouton' : ''); }, indisponible: etatB === 'occupe', attrs: { 'data-lsi-bordereau': f.identite.valeur, 'data-lsi-bord-etat': etatB } });
  }
  if (f.sens === 'achat' && b && b.etat === 'pas-recupere' && b.lien) {
    actions.push({ cle: 'outil', libelle: tr('lsi.b.ouvrirDans', { o: nomOutil(b.via) || NOM_SITE[f.site] }), icone: Icon ? <Icon name="ext" size={18}/> : null,
      onClick: () => { try { window.open(b.lien, '_blank', 'noopener'); } catch (_) { /* rien */ } }, attrs: { 'data-lsi-outil': b.via } });
  }
  if (f.sens === 'vente' && f.dossier && onDossier) {
    actions.push({ cle: 'dossier', libelle: tr('lsi.b.dossier'), icone: Icon ? <Icon name="doc" size={18}/> : null,
      onClick: async () => { setEtatD('occupe'); const r = await onDossier(f.carte); setEtatD(r === 'passu' ? 'passu' : ''); }, indisponible: etatD === 'occupe', attrs: { 'data-lsi-dossier': f.identite.valeur } });
  }
  const g = gesteSite(f, Icon); if (g) actions.push(g);
  return (
    <div className="lsi-feuille" data-lsi-feuille={f.cle} data-lsi-cas={f.cas} data-lsi-sens={f.sens} data-lsi-champs={(f.champs || []).join(',')}>
      <div className="lsi-tete">
        {f.photo ? <Vignette src={f.photo} alt="" taille={64}/> : null}
        <div className="lsi-tete-corps">
          <p className="lsi-tete-titre">{f.titre || tr('lsi.sansTitre')}</p>
          {f.num ? <p className="lsi-tete-sous">{'N° ' + f.num}</p> : null}
          {f.sens === 'vente' && f.compte ? <p className="lsi-tete-sous"><CompteFiche nom={f.compte}/></p> : null}
        </div>
      </div>
      {f.litigeOutil ? <p className="lsi-outil" data-lsi-litige-outil={f.litigeOutil.via}>{Icon ? <Icon name="alert" size={16}/> : null}<span>{f.litigeOutil.statut || tr('lsi.litigeOutil', { o: nomOutil(f.litigeOutil.via) })}</span></p> : null}
      <p className="lsi-prochain" data-lsi-prochain="">{tr(`lsi.p.${f.sens}.${f.cas}`)}</p>
      {(f.champs || []).length ? <Champs f={f}/> : null}
      <Actions elements={actions} attrs={{ 'data-lsi-actions': String(actions.length) }}/>
      {etatB === 'passu' ? <p className="lsi-note" data-lsi-bord-passu="">{tr('lsi.bord.passu')}</p> : null}
      {etatB === 'bouton' ? <p className="lsi-note" role="status" data-lsi-bord-pret="">{tr('renv.pdf.pret')}</p> : null}
      {etatD === 'passu' ? <p className="lsi-note" data-lsi-dossier-passu="">{tr('lsi.dossier.passu')}</p> : null}
    </div>
  );
}

// `r` : `litigesDuSiteSens(...)` ; `site`, `sens` ; `onBordereau(carte)` (achat : 'ok' | 'bouton' | 'passu') ; `onDossier(carte)` (vente).
export default function LitigesSite({ r, site, sens, Icon = null, Photo = null, onBordereau = null, onDossier = null, ouvertDefaut = true, attrs = null, laCase = '', avecCompte = false }) {
  const [choisie, setChoisie] = React.useState(null);
  const [ouvert, setOuvert] = React.useState(!!ouvertDefaut);
  const genre = genreLitige(site, sens) || 'litiges';
  const fiches = r && Array.isArray(r.fiches) ? r.fiches : null;
  const items = React.useMemo(() => (fiches ? itemsNouveaute(fiches) : null), [fiches]);
  useNouveautes(genre, items);
  usePublierMontrees(sens === 'vente' && ouvert && fiches ? fiches.filter((x) => x.identite.sorte === 'transaction').map((x) => x.identite.valeur) : []);
  if (!r || r.etat === 'encours') return null;
  const nom = NOM_SITE[site] || site;
  const L = fiches || [];
  // Côté vente, le groupe des colis retour (« Retours et litiges ») est juste dessous : celui-ci dit ce qu'il porte — les réclamations.
  // (27 déc.) Sous l'onglet « Litiges » ou « À retourner », le groupe porte le nom de SON onglet, jamais « Retours et litiges ».
  const titre = laCase ? [laCase === 'litiges' ? tr('vq.litiges') : tr(sens === 'vente' ? 'vq.retours' : 'a3.retoursCourt'), nom].join(' · ') : tr(sens === 'vente' ? 'lsi.titreSite.vente' : 'lsi.titreSite', { site: nom });
  const base = { 'data-lsi': site + ':' + sens, 'data-lsi-etat': r.etat, 'data-lsi-n': String(L.length), ...(attrs || {}) };
  // Rien lu de CE site (aucune règle ne le lit encore, ou la lecture a raté) : une rangée le dit — jamais « aucun ».
  if (!L.length && (r.etat === 'jamais-vu' || r.etat === 'passu')) {
    return <Groupe titre={titre} attrs={base}>
      <Rangee icone={Icon ? <Icon name="undo" size={22}/> : null} titre={TIRET + ' ' + tr(r.etat === 'jamais-vu' ? 'lsi.jamaisVu' : 'lsi.passu', { site: nom })} sousTitre={r.raison || ''} sousLignes={2} attrs={{ 'data-lsi-vide': r.etat }}/>
    </Groupe>;
  }
  // Tout ce qu'il y avait est déjà montré par l'autre groupe de l'écran (les colis retour) : rien à redire, et surtout pas « aucun ».
  if (!L.length && r.nDejaMontres > 0) return null;
  if (!L.length) return <Groupe titre={titre} attrs={base}><Rangee icone={Icon ? <Icon name="check" size={22}/> : null} titre={tr('lsi.vide.' + sens)} attrs={{ 'data-lsi-vide': 'aucun' }}/></Groupe>;
  const f = choisie ? L.find((x) => x.cle === choisie) || null : null;
  return (
    <>
      <Groupe titre={titre} repli={{ ouvert, n: L.length, onBascule: () => setOuvert((v) => !v) }} attrs={base}>
        {L.map((x) => (
          <Rangee key={x.cle} vignette={x.photo ? <Vignette src={x.photo} alt="" taille={44}/> : null} icone={x.photo ? null : (Icon ? <Icon name={x.sens === 'achat' ? 'undo' : 'alert'} size={22}/> : null)}
            titre={<><MarqueNouveau genre={genre} id={x.cle} t={x.t}/>{x.titre || (x.num ? 'N° ' + x.num : tr('lsi.sansTitre'))}</>} sousTitre={avecCompte && x.compte ? <><span className="lsi-sous">{sousTitre(x)}</span><CompteFiche nom={x.compte}/></> : sousTitre(x)} sousLignes={2} fin="chevron"
            ton={x.presse ? 'ambre' : 'neutre'} onClick={() => setChoisie(x.cle)}
            attrs={{ 'data-lsi-ligne': x.cle, 'data-lsi-cas': x.cas, 'data-lsi-id': x.identite.sorte + ':' + x.identite.valeur, 'data-lsi-limite': x.limite ? x.limite.iso.slice(0, 10) : '',
              'data-lsi-bord': x.bordereau ? x.bordereau.etat : undefined, 'data-lsi-presse': x.presse ? '1' : undefined, 'aria-haspopup': 'dialog' }}/>
        ))}
      </Groupe>
      <Feuille ouverte={!!f} onFermer={() => setChoisie(null)} titre={f ? libCas(f) : ''} detente="moitie" attrs={{ 'data-lsi-feuille-hote': f ? f.cle : '' }}>
        {f ? <FeuilleLitige f={f} onFermer={() => setChoisie(null)} Icon={Icon} Photo={Photo} onBordereau={onBordereau} onDossier={onDossier}/> : null}
      </Feuille>
    </>
  );
}
