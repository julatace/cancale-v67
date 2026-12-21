// ── src/kops/MessagesKops.jsx — « Kops » dans Messages : ses comptes d'achat et leurs conversations (18 déc., ext. 5.700) ──
// Julien (18 déc.) : « dans les messages, je veux retrouver la partie Kops avec les différents comptes ». Les conversations
// sont celles que la page de l'outil a reçues (src/kopsMessages.js) : lues seulement — VRM n'écrit rien dans Kops.
// Une pilule par compte (« Tous » d'abord) ; le plus récent d'abord ; pas su ⇒ « — » et la raison, jamais « aucune ».
// `lireTout` est donné par la coque (pas d'import d'App.jsx : ce fichier se rend seul dans un banc).
import React from 'react';
import { tr, date as dateLoc, heure as heureLoc } from '../i18n/index.js';
import { Groupe, Rangee, Puce } from '../natif/index.js';
import { Vignette } from '../natif/Rangee.jsx';
import { MOTIF_MESSAGES_TIERS, SELECT_MESSAGES_TIERS, conversationsParCompte } from '../kopsMessages.js';

const NOM = { kops: 'Kops', vtools: 'V-Tools' };
const quand = (iso) => {
  if (!iso) return '';
  const d = new Date(iso), j = new Date();
  return d.toDateString() === j.toDateString() ? heureLoc(d) : dateLoc(d, { day: 'numeric', month: 'short' });
};

export function MessagesKops({ lireTout, lignes: lignesDonnees }) {
  const [lignes, setLignes] = React.useState(lignesDonnees !== undefined ? lignesDonnees : undefined);
  React.useEffect(() => {
    if (lignesDonnees !== undefined || typeof lireTout !== 'function') return undefined;
    let vivant = true;
    lireTout(`id=like.${MOTIF_MESSAGES_TIERS}&select=${SELECT_MESSAGES_TIERS}`)
      .then((l) => {
        if (vivant) setLignes(Array.isArray(l) ? l : null);
        // (21 déc., arrivées) Les conversations nouvelles ou relancées depuis la dernière lecture sur CET appareil.
        if (Array.isArray(l)) import('../arrivees/arrivees.js').then((m) => m.noterKops({ messages: l })).catch(() => {});
      }, () => { if (vivant) setLignes(null); });
    return () => { vivant = false; };
  }, [lireTout, lignesDonnees]);
  const r = React.useMemo(() => (lignes === undefined ? undefined : conversationsParCompte(lignes)), [lignes]);
  if (r === undefined) return null;
  if (r === null) return <GroupeOutil r={null} via="kops"/>;
  // Un groupe par outil (Kops, V-Tools) ; rien lu d'un outil ⇒ son groupe se tait.
  return <>{['kops', 'vtools'].map((via) => {
    const comptes = r.comptes.filter((g) => g.via === via);
    if (!comptes.length) return null;
    const rv = { comptes, total: comptes.reduce((n, g) => n + g.n, 0), nonLus: comptes.reduce((n, g) => n + g.nonLus, 0), maj: r.maj };
    return <GroupeOutil key={via} r={rv} via={via}/>;
  })}</>;
}

function GroupeOutil({ r, via }) {
  const [choix, setChoix] = React.useState([]);   // (18 déc.) un, plusieurs ou tous ses comptes ([] = tous)
  const [ouvert, setOuvert] = React.useState(true);
  const titre = NOM[via] || NOM.kops;
  const groupes = r ? r.comptes.filter((g) => !choix.length || choix.includes(g.via + ':' + g.compte)) : [];
  const convs = groupes.flatMap((g) => g.conversations).sort((a, b) => String(b.maj || '').localeCompare(String(a.maj || ''))).slice(0, 60);
  return (
    <Groupe titre={titre} repli={{ ouvert, onBascule: () => setOuvert((v) => !v), n: r ? String(r.total) : '—' }}
      attrs={{ 'data-messages-kops': r == null ? 'passu' : 'lu', 'data-messages-outil': via, 'data-kops-conversations': r ? String(r.total) : '', 'data-kops-comptes': r ? String(r.comptes.length) : '' }}>
      {r == null ? <Rangee titre="—" sousTitre={tr('kmsg.passu')} attrs={{ 'data-kops-passu': '' }}/> : (
        <>
          <div className="n-kmsg-puces" role="group" aria-label={tr('kmsg.comptes')} style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '6px 12px' }}>
            <Puce presse={!choix.length} onClick={() => setChoix([])} attrs={{ 'data-kops-compte-choix': '' }}>{tr('kmsg.tous', { n: r.total })}</Puce>
            {r.comptes.map((g) => {
              const k = g.via + ':' + g.compte;
              return <Puce key={k} presse={choix.includes(k)} onClick={() => setChoix(choix.includes(k) ? choix.filter((x) => x !== k) : [...choix, k])} attrs={{ 'data-kops-compte-choix': g.compte }}>
                {g.compte} · {g.n}{g.nonLus ? ' •' : ''}</Puce>;
            })}
          </div>
          {convs.map((c) => (
            <Rangee key={c.via + c.id} vignette={c.photo ? <Vignette src={c.photo} taille={44}/> : null}
              titre={c.autre || '—'} sousTitre={c.texte || ''} valeur={quand(c.maj)} valeurForte={!!c.nonLu}
              detailValeur={choix.length === 1 ? '' : c.compte}
              attrs={{ 'data-kops-conv': c.id, 'data-kops-conv-compte': c.compte, 'data-kops-nonlu': c.nonLu ? '1' : '0' }}/>
          ))}
          {r.maj ? <Rangee titre={tr('kmsg.lu', { o: titre, quand: quand(r.maj) })} attrs={{ 'data-kops-maj': '' }}/> : null}
        </>
      )}
    </Groupe>
  );
}
export default MessagesKops;
