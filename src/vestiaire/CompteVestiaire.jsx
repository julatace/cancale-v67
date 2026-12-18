// ── src/vestiaire/CompteVestiaire.jsx — LE COMPTE VESTIAIRE EN UN COUP D'ŒIL (11 déc. 2026) ───────────────────────────────────
// Julien : « quand je me connecte sur Vestiaire Collective, je veux tout voir dans VRM » — le compte (photo + pseudo, comme un
// compte Vinted), ses infos, puis une rangée par chose à voir (messages, offres, ventes en cours, annulées, achats) qui ouvre
// l'écran où elle vit. Aucune écriture, aucune requête à Vestiaire : des projections de la base (§4.4, jamais `select=data`).
// La règle : src/vestiaire/compteVc.js (pure, audit-vestiaire-tout). Un chiffre pas su s'écrit « — », jamais 0.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Groupe, Rangee, Attente, poserIcone, iconePosee } from '../natif/index.js';
import { CompteV4 } from '../natif/CompteV4.jsx';
import { resumeCompteVc } from './compteVc.js';
import { Icon, SUPABASE_URL, lireBaseRelue } from '../App.jsx';

const B = () => `${SUPABASE_URL}/rest/v1/app_data?`;
// Une ligne : [] (absente) ⇒ `absente` ; null ⇒ null (pas su) ; sinon la projection.
const une = (r, cle, absente = {}) => (!Array.isArray(r) ? null : r[0] ? (r[0][cle] == null ? absente : r[0][cle]) : absente);

export async function lireCompteVc() {
  const q = (s) => lireBaseRelue(B() + s).catch(() => null);
  const [ses, prof, san, msg, off, ven, ach] = await Promise.all([
    q('id=eq.vc_session&select=id:data->>id,comptes:data->comptes'),
    q('id=eq.profils_sites&select=v:data->vestiaire'),
    q('id=eq.sante_sites&select=v:data->vestiaire'),
    q('id=eq.vc_messages&select=c:data->compteurs'),
    q('id=eq.vc_offres&select=o:data->offres'),
    q('id=eq.vc_ventes&select=v:data->ventes'),
    q('id=eq.vc_achats&select=a:data->achats,l:data->lecture'),
  ]);
  if (!Array.isArray(ses)) return null;
  const s = ses[0] || {};
  const ids = new Set(Object.keys(s.comptes && typeof s.comptes === 'object' ? s.comptes : {}).filter((x) => /^\d{1,15}$/.test(x)));
  if (/^\d{1,15}$/.test(String(s.id || ''))) ids.add(String(s.id));
  const lu = { profils: une(prof, 'v'), sante: une(san, 'v'), messages: une(msg, 'c'), offres: une(off, 'o'), ventes: une(ven, 'v'),
    achats: !Array.isArray(ach) ? null : ach[0] ? { achats: ach[0].a || {}, lecture: ach[0].l || null } : false };
  // Le compte ouvert en dernier d'abord (`vc_session.id`), puis les autres.
  const ordre = [...ids].sort((a, b) => (a === String(s.id) ? -1 : b === String(s.id) ? 1 : 0));
  return ordre.map((id) => resumeCompteVc(id, lu, ids.size));
}

function useCompteVc() {
  const [d, setD] = React.useState(undefined);   // undefined en cours · null pas su · [comptes]
  React.useEffect(() => {
    let vivant = true;
    const lire = () => lireCompteVc().then((r) => { if (vivant) setD(r); }, () => { if (vivant) setD(null); });
    lire();
    const f = (e) => { const x = e && e.detail; if (x && x.type === 'maj' && /vestiaire|vc|avatars|sante/.test(String(x.quoi || ''))) lire(); };
    window.addEventListener('vrm:ext', f);
    return () => { vivant = false; window.removeEventListener('vrm:ext', f); };
  }, []);
  return d;
}

// L'adresse où « Ouvrir sur Vestiaire » MÈNE (une navigation, jamais une ressource chargée par l'app).
const SITE_VC = 'https://fr.vestiairecollective.com/';
const nombre = (n) => (n == null ? '—' : Number(n).toLocaleString(localeCourante()));

export function CarteCompteVc({ c, onNav = null, totaux = null }) {
  const i = c.infos;
  const aller = (t, quoi) => (onNav ? () => onNav(t, quoi) : null);
  const ventes = c.ventes;
  return (
    <div className="vct" data-vc-compte={c.id} data-vc-pseudo={c.pseudoLu ? '1' : '0'} data-vc-photo={c.photo ? '1' : '0'}>
      <Groupe attrs={{ 'data-vct-tete': '' }}>
        <div className="vct-tete">
          <CompteV4 compte={{ uid: c.id, login: c.nom, site: 'vestiaire' }} taille={44}/>
        </div>
        <Rangee titre={tr('vct.badge')} valeur={i && i.badge ? i.badge : '—'} attrs={{ 'data-vct-badge': i && i.badge ? i.badge : '' }}/>
        <Rangee titre={tr('vct.vendus')} valeur={nombre(i ? i.vendus : null)} attrs={{ 'data-vct-vendus': i && i.vendus != null ? String(i.vendus) : '' }}/>
        <Rangee titre={tr('vct.conformite')} valeur={i && i.conformite != null ? i.conformite + ' %' : '—'} attrs={{ 'data-vct-conformite': i && i.conformite != null ? String(i.conformite) : '' }}/>
        <Rangee titre={tr('vct.vacances')} valeur={!i || i.vacances == null ? '—' : tr(i.vacances ? 'vct.oui' : 'vct.non')} attrs={{ 'data-vct-vacances': !i || i.vacances == null ? '' : String(i.vacances) }}/>
      </Groupe>
      <Groupe titre={tr('vct.toutVoir')} attrs={{ 'data-vct-tout': '' }}>
        <Rangee icone={<Icon name="chat" size={22}/>} titre={tr('vct.nonLus')} valeur={nombre(c.nonLus)} fin={onNav ? 'chevron' : null} onClick={aller('messages')} attrs={{ 'data-vct-ligne': 'messages', 'data-vct-n': c.nonLus == null ? '' : String(c.nonLus) }}/>
        <Rangee icone={<Icon name="tag" size={22}/>} titre={tr('vct.offres')} valeur={nombre(c.offres)} fin={onNav ? 'chevron' : null} onClick={aller('messages')} attrs={{ 'data-vct-ligne': 'offres', 'data-vct-n': c.offres == null ? '' : String(c.offres) }}/>
        <Rangee icone={<Icon name="box" size={22}/>} titre={tr('vct.enCours')} valeur={nombre(ventes ? ventes.cours : null)} fin={onNav ? 'chevron' : null} onClick={aller('ventes', 'envoyer')} attrs={{ 'data-vct-ligne': 'cours', 'data-vct-n': ventes ? String(ventes.cours) : '' }}/>
        <Rangee icone={<Icon name="restore" size={22}/>} titre={tr('vct.annulees')} valeur={nombre(ventes ? ventes.annulees : null)} fin={onNav ? 'chevron' : null} onClick={aller('ventes', 'annulees')} attrs={{ 'data-vct-ligne': 'annulees', 'data-vct-n': ventes ? String(ventes.annulees) : '' }}/>
        <Rangee icone={<Icon name="shop" size={22}/>} titre={tr('vct.annonces')} fin={onNav ? 'chevron' : null} onClick={aller('annonces')} attrs={{ 'data-vct-ligne': 'annonces' }}/>
        <Rangee icone={<Icon name="bag" size={22}/>} titre={tr('vct.achats')} valeur={nombre(c.achats)} sousTitre={c.achats == null ? tr('vct.achatsJamais') : ''} fin={onNav ? 'chevron' : null} onClick={aller('achats')} attrs={{ 'data-vct-ligne': 'achats', 'data-vct-n': c.achats == null ? '' : String(c.achats) }}/>
      </Groupe>
      {/* (11 déc.) Les réglages du compte en rangées simples : l'identité (pseudo, photo) n'est dite qu'une fois, en tête. */}
      <Groupe titre={tr('br.comptes.reglages')} attrs={{ 'data-vct-reglages': '' }}>
        {totaux ? <Rangee titre={tr('v4.comptes.totaux')} interrupteur={{ actif: !!totaux.actif, onChange: totaux.basculer, libelle: tr('v4.comptes.totaux'), attrs: { 'data-compte-totaux': `vestiaire:${c.id}` } }} attrs={{ 'data-vct-totaux': totaux.actif ? '1' : '0' }}/> : null}
        <Rangee icone={<Icon name="link" size={22}/>} titre={tr('vct.ouvrirSite')} fin="chevron" onClick={() => { try { window.open(SITE_VC, '_blank', 'noopener,noreferrer'); } catch (_) {} }} attrs={{ 'data-vct-ouvrir': '' }}/>
      </Groupe>
    </div>
  );
}

export default function CompteVestiaire({ onNav = null, id = '', totaux = null }) {
  if (!iconePosee()) poserIcone(Icon);
  const d = useCompteVc();
  if (d === undefined) return <Groupe attrs={{ 'data-vct-etat': 'lecture' }}><Attente forme="rangees" n={3}/></Groupe>;
  if (d === null) return <Groupe attrs={{ 'data-vct-etat': 'passu' }}><Rangee titre="—" sousTitre={tr('vct.passu')}/></Groupe>;
  if (!d.length) return <Groupe attrs={{ 'data-vct-etat': 'aucun' }}><Rangee icone={<Icon name="link" size={22}/>} titre={tr('vct.aucun')} sousTitre={tr('vct.aucunSous')} sousLignes={2}/></Groupe>;
  const l = id ? d.filter((c) => c.id === String(id)) : d;   // la page d'UN compte (Mes comptes) : celui-là seul
  if (!l.length) return null;
  return <div className="vct-liste" data-vct-etat={String(l.length)}>{l.map((c) => <CarteCompteVc key={c.id} c={c} onNav={onNav} totaux={totaux}/>)}</div>;
}
