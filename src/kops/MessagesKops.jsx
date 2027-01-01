// ── src/kops/MessagesKops.jsx — « Kops » dans Messages : ses comptes d'achat et leurs conversations (18 déc., ext. 5.700) ──
// Julien (18 déc.) : « dans les messages, je veux retrouver la partie Kops avec les différents comptes ». Les conversations
// sont celles que la page de l'outil a reçues (src/kopsMessages.js) : lues seulement — VRM n'écrit rien dans Kops.
// Une pilule par compte (« Tous » d'abord) ; le plus récent d'abord ; pas su ⇒ « — » et la raison, jamais « aucune ».
// `lireTout` est donné par la coque (pas d'import d'App.jsx : ce fichier se rend seul dans un banc).
import React from 'react';
import { tr, date as dateLoc, heure as heureLoc } from '../i18n/index.js';
import { Groupe, Rangee, Puce } from '../natif/index.js';
import './messages-kops.css';
import { Vignette } from '../natif/Rangee.jsx';
import { MOTIF_MESSAGES_TIERS, SELECT_MESSAGES_TIERS, conversationsParCompte } from '../kopsMessages.js';
import { MOTIF_RETOURS_TIERS, SELECT_RETOURS_TIERS, etatsConvsOutil, categoriesDe } from '../kopsRetours.js';

const NOM = { kops: 'Kops', souk: 'Souk' };   // (21 déc., ext. 5.753) + Souk
const quand = (iso) => {
  if (!iso) return '';
  const d = new Date(iso), j = new Date();
  return d.toDateString() === j.toDateString() ? heureLoc(d) : dateLoc(d, { day: 'numeric', month: 'short' });
};

export function MessagesKops({ lireTout, lignes: lignesDonnees, retours: retoursDonnes }) {
  const [lignes, setLignes] = React.useState(lignesDonnees !== undefined ? lignesDonnees : undefined);
  // (21 déc., `kopsretours`) l'état de chaque conversation (litige, statut de la transaction), par SON n° — pas su ⇒ rien dit.
  const [retours, setRetours] = React.useState(retoursDonnes !== undefined ? retoursDonnes : undefined);
  // (1er janv. 2027) la veille annonce une conversation ou un retour lu sur l'outil ⇒ relu sans recharger ; une lecture ratée garde ce qu'on montrait.
  const [tic, setTic] = React.useState(0);
  React.useEffect(() => {
    const f = (e) => { const q = e && e.detail && Array.isArray(e.detail.quoi) ? e.detail.quoi.map((x) => x && x.quoi) : []; if (q.includes('messagestiers') || q.includes('retours')) setTimeout(() => setTic((n) => n + 1), 0); };
    window.addEventListener('vrm:neuf', f); return () => window.removeEventListener('vrm:neuf', f);
  }, []);
  React.useEffect(() => {
    if (lignesDonnees !== undefined || typeof lireTout !== 'function') return undefined;
    let vivant = true;
    lireTout(`id=like.${MOTIF_MESSAGES_TIERS}&select=${SELECT_MESSAGES_TIERS}`)
      .then((l) => { if (vivant) setLignes((av) => (Array.isArray(l) ? l : av || null)); }, () => { if (vivant) setLignes((av) => av || null); });
    return () => { vivant = false; };
  }, [lireTout, lignesDonnees, tic]);
  React.useEffect(() => {
    if (retoursDonnes !== undefined || typeof lireTout !== 'function') return undefined;
    let vivant = true;
    lireTout(`id=like.${MOTIF_RETOURS_TIERS}&select=${SELECT_RETOURS_TIERS}`)
      .then((l) => { if (vivant) setRetours((av) => (Array.isArray(l) ? l : av || null)); }, () => { if (vivant) setRetours((av) => av || null); });
    return () => { vivant = false; };
  }, [lireTout, retoursDonnes, tic]);
  const etats = React.useMemo(() => etatsConvsOutil(retours), [retours]);
  const r0 = React.useMemo(() => (lignes === undefined ? undefined : conversationsParCompte(lignes)), [lignes]);
  const r = React.useMemo(() => {
    if (!r0 || !(etats instanceof Map)) return r0;
    const avec = (c) => { const e = etats.get(c.via + ':' + c.id); return e ? { ...c, litige: !!e.litige, statutTx: e.statut || '' } : c; };
    return { ...r0, comptes: r0.comptes.map((g) => ({ ...g, conversations: g.conversations.map(avec) })) };
  }, [r0, etats]);
  if (r === undefined) return null;
  if (r === null) return <GroupeOutil r={null} via="kops"/>;
  // Un groupe par outil (Kops) ; rien lu d'un outil ⇒ son groupe se tait.
  return <>{['kops', 'souk'].map((via) => {
    const comptes = r.comptes.filter((g) => g.via === via);
    if (!comptes.length) return null;
    const rv = { comptes, total: comptes.reduce((n, g) => n + g.n, 0), nonLus: comptes.reduce((n, g) => n + g.nonLus, 0), maj: r.maj };
    return <GroupeOutil key={via} r={rv} via={via}/>;
  })}</>;
}

// Une tuile de choix (Puce `tuile` : le dessin de l'écran, pas la pilule) : la diode de 6 px dit le choisi.
function Tuile({ choisi, fort = false, onClick, attrs = null, children }) {
  return (
    <Puce tuile presse={choisi} className={'n-kmsg-tuile' + (fort ? ' is-fort' : '')} onClick={onClick} attrs={attrs}>
      {choisi ? <span className="n-kmsg-diode" aria-hidden="true" data-kops-diode=""/> : null}
      <span>{children}</span>
    </Puce>
  );
}
function GroupeOutil({ r, via }) {
  const [choix, setChoix] = React.useState([]);   // (18 déc.) un, plusieurs ou tous ses comptes ([] = tous)
  const [ouvert, setOuvert] = React.useState(true);
  const [cat, setCat] = React.useState('');   // (21 déc.) '' = toutes · une catégorie de l'outil · 'masquees'
  const titre = NOM[via] || NOM.kops;
  const groupes = r ? r.comptes.filter((g) => !choix.length || choix.includes(g.via + ':' + g.compte)) : [];
  const toutes = groupes.flatMap((g) => g.conversations);
  const cats = categoriesDe(toutes);
  const nMasquees = toutes.filter((c) => c.masquee).length;
  const convs = toutes.filter((c) => (cat === 'masquees' ? c.masquee : !c.masquee && (!cat || (c.etape || 'other') === cat)))
    .sort((a, b) => String(b.maj || '').localeCompare(String(a.maj || ''))).slice(0, 60);
  const nomCat = (k) => { const t = tr('kmsg.cat.' + k); return t === 'kmsg.cat.' + k ? k.replace(/_/g, ' ') : t; };
  return (
    <Groupe titre={titre} repli={{ ouvert, onBascule: () => setOuvert((v) => !v), n: r ? String(r.total) : '—' }}
      attrs={{ 'data-messages-kops': r == null ? 'passu' : 'lu', 'data-messages-outil': via, 'data-kops-conversations': r ? String(r.total) : '', 'data-kops-comptes': r ? String(r.comptes.length) : '' }}>
      {r == null ? <Rangee titre="—" sousTitre={tr('kmsg.passu')} attrs={{ 'data-kops-passu': '' }}/> : (
        <>
          {/* (21 déc., kops-retours-design) Les choix (comptes, catégories) sont des TUILES, pas des capsules : le choisi = une tuile un peu
              plus claire (rayon 10) et UNE diode de 6 px, aucune piste derrière la rangée ; les deux rangées se ressemblent. « Tous » sans
              nombre : le total est déjà dans l'en-tête du groupe (un même nombre n'est jamais écrit deux fois). */}
          <div className="n-kmsg-filtres" role="group" aria-label={tr('kmsg.comptes')} data-kops-comptes-rangee="">
            <Tuile choisi={!choix.length} onClick={() => setChoix([])} attrs={{ 'data-kops-compte-choix': '' }}>{tr('kmsg.tous')}</Tuile>
            {r.comptes.map((g) => {
              const k = g.via + ':' + g.compte;
              return <Tuile key={k} choisi={choix.includes(k)} fort={!!g.nonLus} onClick={() => setChoix(choix.includes(k) ? choix.filter((x) => x !== k) : [...choix, k])} attrs={{ 'data-kops-compte-choix': g.compte, 'data-kops-compte-nonlus': g.nonLus ? String(g.nonLus) : undefined }}>
                {g.compte} · {g.n}</Tuile>;
            })}
          </div>
          {cats.length || nMasquees ? (
            <div className="n-kmsg-filtres" role="group" aria-label={tr('kmsg.categories')} data-kops-categories="">
              <Tuile choisi={!cat} onClick={() => setCat('')} attrs={{ 'data-kops-cat': '' }}>{tr('kmsg.toutesCat', { n: toutes.length - nMasquees })}</Tuile>
              {cats.map((x) => <Tuile key={x.cle} choisi={cat === x.cle} onClick={() => setCat(cat === x.cle ? '' : x.cle)} attrs={{ 'data-kops-cat': x.cle, 'data-kops-cat-n': String(x.n) }}>{nomCat(x.cle)} · {x.n}</Tuile>)}
              {nMasquees ? <Tuile choisi={cat === 'masquees'} onClick={() => setCat(cat === 'masquees' ? '' : 'masquees')} attrs={{ 'data-kops-cat': 'masquees', 'data-kops-cat-n': String(nMasquees) }}>{tr('kmsg.masquees', { n: nMasquees })}</Tuile> : null}
            </div>
          ) : null}
          {convs.map((c) => (
            <Rangee key={c.via + c.id} vignette={c.photo ? <Vignette src={c.photo} taille={44}/> : null}
              titre={c.autre || '—'}
              sousTitre={<>{c.litige ? <span className="n-kmsg-litige" data-kops-litige-badge="" style={{ fontWeight: 700 }}>{c.statutTx || tr('kmsg.litige')} · </span> : null}{c.etape ? <span data-kops-cat-ligne={c.etape}>{nomCat(c.etape)} · </span> : null}{c.texte || ''}</>}
              valeur={quand(c.maj)} valeurForte={!!c.nonLu}
              detailValeur={choix.length === 1 ? '' : c.compte}
              attrs={{ 'data-kops-conv': c.id, 'data-kops-conv-compte': c.compte, 'data-kops-nonlu': c.nonLu ? '1' : '0', 'data-kops-etape': c.etape || '', 'data-kops-masquee': c.masquee ? '1' : undefined, 'data-kops-litige': c.litige ? '1' : undefined }}/>
          ))}
          {r.maj ? <p className="n-kmsg-maj" data-kops-maj="">{tr('kmsg.lu', { o: titre, quand: quand(r.maj) })}</p> : null}
        </>
      )}
    </Groupe>
  );
}
export default MessagesKops;
