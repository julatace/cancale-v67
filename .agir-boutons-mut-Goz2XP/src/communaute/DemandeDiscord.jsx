// ════════════════════════════════════════════════════════════════════════════
//  « VEUX-TU M'AJOUTER SUR DISCORD ? » (18 déc., brouillon 066)
//  Julien : « les gens pouvaient se parler. Évite de faire ça. Mets simplement
//  des messages genre "veux-tu m'ajouter sur Discord ?". Et après la personne
//  dit oui ou non. Et après ça propose de s'ajouter sur Discord, si elles
//  habitent à côté. »
//  UN geste vers une personne de la carte (la phrase, aucun texte tapé) ; celle
//  qui la reçoit répond Oui ou Non ; après le Oui, CHACUN voit le Discord de
//  l'autre (« Ouvrir dans Discord » si l'autre a relié son compte Discord, sinon
//  son pseudo à copier). Avant le Oui : pseudo et ville de la carte, rien d'autre.
//  « ⋯ » sur une personne : bloquer, signaler (raison choisie, aucun texte).
//  Sans le 066 : « bientôt », jamais de repli vers un message.
// ════════════════════════════════════════════════════════════════════════════
import React, { useState } from 'react';
import { tr } from '../i18n/index.js';
import { profilDiscord } from './coucou.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const MOTIFS = ['insulte', 'spam', 'arnaque', 'autre'];

// La forme lue de la route : `null` si ce n'est pas la bonne (« pas su »).
export function demandesDiscordLues(x) {
  if (!x || typeof x !== 'object' || !Array.isArray(x.recues) || !Array.isArray(x.contacts) || !Array.isArray(x.envoyees)) return null;
  const ok = (r) => r && UUID_RE.test(String(r.id)) && UUID_RE.test(String(r.pid));
  const recues = x.recues.filter(ok), envoyees = x.envoyees.filter(ok), contacts = x.contacts.filter(ok);
  return {
    plafond: Number(x.plafond) || 10, envoyees24h: Math.max(0, Number(x.envoyees24h) || 0),
    recues, envoyees, contacts,
    bloques: (Array.isArray(x.bloques) ? x.bloques : []).filter((b) => b && UUID_RE.test(String(b.pid))),
    // Par pid : ce qui s'est passé avec cette personne (une seule règle pour tous les boutons).
    parPid: new Map([
      ...envoyees.map((r) => [r.pid, r.etat === 'non' ? 'non' : 'demande']),
      ...recues.map((r) => [r.pid, 'recue']),
      ...contacts.map((r) => [r.pid, 'contact']),
    ]),
  };
}

// L'état du bouton d'une personne : une seule règle (§11).
export function etatBouton(dd, pid) {
  if (dd === 'non-installe') return 'bientot';
  if (!dd || typeof dd !== 'object') return 'charge';
  const e = dd.parPid.get(pid);
  if (e) return e;
  return dd.envoyees24h >= dd.plafond ? 'plafond' : 'pret';
}

// Le bouton d'une personne de la carte : la phrase, un toucher, aucun champ.
export function BoutonDemandeDiscord({ p, dd, onDemander, onPlus }) {
  const e = etatBouton(dd, p.pid);
  const plus = onPlus ? <button type="button" className="vrm-dd-plus" onClick={() => onPlus(p)} aria-label={tr('dd.plusAria', { nom: p.pseudo })} data-dd-plus={p.pid}>⋯</button> : null;
  if (e === 'bientot') return <small className="vrm-cm-note" data-dd-bouton={p.pid} data-etat="bientot">{tr('dd.bientotCourt')}</small>;
  if (e === 'pret') return <>{plus}<button type="button" className="vrm-dd-demander" onClick={() => onDemander(p)} data-dd-bouton={p.pid} data-etat="pret"
    aria-label={tr('dd.demanderAria', { nom: p.pseudo })}><span aria-hidden="true" className="vrm-dd-logo" />{tr('dd.demanderCourt')}</button></>;
  const libelle = { charge: 'dd.lecture', demande: 'dd.demande', non: 'dd.pasPourLinstant', recue: 'dd.aRepondre', contact: 'dd.contact', plafond: 'dd.plafondCourt' }[e];
  return <>{plus}<span className="vrm-dd-etat" data-dd-bouton={p.pid} data-etat={e}>{tr(libelle)}</span></>;
}

function Contact({ c, onCopie }) {
  const url = profilDiscord(c.profil);
  return <li className="vrm-dd-contact" data-dd-contact={c.pid} data-ouvrir={url ? 'profil' : c.discord ? 'pseudo' : 'aucun'}>
    <div><b>{c.pseudo}</b><small>{c.ville}</small>
      {c.discord ? <span className="vrm-dd-pseudo" data-dd-discord={c.discord}>@{c.discord}</span> : <small className="vrm-cm-note">{tr('dd.pasEncoreDiscord')}</small>}</div>
    <div className="vrm-cm-ligne-boutons">
      {url ? <a className="vrm-dd-ouvrir" href={url} target="_blank" rel="noopener noreferrer" data-dd-ouvrir="profil">{tr('dd.ouvrir')}</a>
        : c.discord ? <button type="button" className="vrm-dd-ouvrir" onClick={() => onCopie(c.discord)} data-dd-ouvrir="copier">{tr('dd.copierOuvrir')}</button> : null}
    </div>
  </li>;
}

// La carte « Discord » : demandes reçues (Oui / Non), contacts (après le Oui), envoyées.
export function CarteDemandesDiscord({ dd, monDiscord = '', onRepondre, onPlus, onDebloquer, onToast }) {
  const [voirBloques, setVoirBloques] = useState(false);
  if (dd === 'non-installe') return <div className="vrm-cm-carton vrm-dd" data-dd-carte="non-installe"><h3>{tr('dd.titre')}</h3><p className="vrm-cm-note">{tr('dd.bientot')}</p></div>;
  if (dd === 'pas-su') return <div className="vrm-cm-carton vrm-dd" data-dd-carte="pas-su"><h3>{tr('dd.titre')}</h3><p className="vrm-cm-note">{tr('dd.pasSu')}</p></div>;
  if (!dd || typeof dd !== 'object') return null;
  const copier = async (pseudo) => {
    try { await navigator.clipboard.writeText(pseudo); } catch (_) {}
    try { window.open('https://discord.com/app', '_blank', 'noopener'); } catch (_) {}
    onToast && onToast(tr('dd.copie', { pseudo }));
  };
  const enAttente = dd.envoyees.filter((r) => r.etat !== 'non');
  const vide = !dd.recues.length && !dd.contacts.length && !enAttente.length;
  return <div className="vrm-cm-carton vrm-dd" data-dd-carte={dd.recues.length + '/' + dd.contacts.length}>
    <h3>{tr('dd.titre')}</h3>
    {vide && <p className="vrm-cm-note" data-dd-vide>{tr('dd.vide')}</p>}
    {dd.recues.length > 0 && <ul className="vrm-cm-liste vrm-dd-recues" aria-label={tr('dd.recuesAria')}>{dd.recues.map((r) => <li key={r.id} className="vrm-dd-recue" data-dd-recue={r.id}>
      <div><b>{tr('dd.question', { nom: r.pseudo })}</b><small>{r.ville}</small></div>
      <div className="vrm-cm-ligne-boutons">
        <button type="button" className="vrm-dd-oui" onClick={() => onRepondre(r, true)} data-dd-oui={r.id}>{tr('dd.oui')}</button>
        <button type="button" className="vrm-dd-non" onClick={() => onRepondre(r, false)} data-dd-non={r.id}>{tr('dd.non')}</button>
        <button type="button" className="vrm-dd-plus" onClick={() => onPlus({ pid: r.pid, pseudo: r.pseudo })} aria-label={tr('dd.plusAria', { nom: r.pseudo })} data-dd-plus={r.pid}>⋯</button>
      </div>
    </li>)}</ul>}
    {dd.contacts.length > 0 && <>
      <h4 className="vrm-dd-sous">{tr('dd.contacts')}</h4>
      {!monDiscord && <p className="vrm-cm-note" data-dd-mon-discord="absent">{tr('dd.metsTonDiscord')}</p>}
      <ul className="vrm-cm-liste">{dd.contacts.map((c) => <Contact key={c.id} c={c} onCopie={copier} />)}</ul>
    </>}
    {enAttente.length > 0 && <p className="vrm-cm-note" data-dd-en-attente={enAttente.length}>{tr('dd.enAttente', { n: enAttente.length })}</p>}
    {dd.bloques.length > 0 && <div className="vrm-dd-bloques">
      <button type="button" className="vrm-cm-lien" onClick={() => setVoirBloques((v) => !v)} aria-expanded={voirBloques} data-dd-voir-bloques>{tr('dd.bloquesN', { n: dd.bloques.length })}</button>
      {voirBloques && <ul className="vrm-cm-liste">{dd.bloques.map((b) => <li key={b.pid} data-dd-bloque={b.pid}><div><b>{b.pseudo}</b></div>
        <button type="button" onClick={() => onDebloquer(b)} data-dd-debloquer={b.pid}>{tr('dd.debloquer')}</button></li>)}</ul>}
    </div>}
    <p className="vrm-cm-note vrm-dd-regle">{tr('dd.regle')}</p>
  </div>;
}

// « ⋯ » sur une personne : bloquer, ou signaler avec une raison de la liste.
export function FeuillePersonneDiscord({ p, onBloquer, onSignaler, onFerme, FermeAuRetour }) {
  const [signaler, setSignaler] = useState(false);
  return <div className="vrm-cm-voile" onClick={(e) => { if (e.target === e.currentTarget) onFerme(); }}>
    <FermeAuRetour fermer={onFerme} />
    <div className="vrm-cm-feuille vrm-dd-feuille" role="dialog" aria-modal="true" aria-label={p.pseudo} data-dd-feuille={p.pid}>
      <div className="vrm-cm-feuille-tete"><h3>{p.pseudo}</h3><button type="button" className="vrm-cm-x" onClick={onFerme} aria-label={tr('dd.fermer')}>×</button></div>
      {!signaler ? <>
        <p className="vrm-cm-note">{tr('dd.bloquerNote')}</p>
        <div className="vrm-dd-actions">
          <button type="button" onClick={onBloquer} data-dd-bloquer={p.pid}>{tr('dd.bloquer')}</button>
          <button type="button" onClick={() => setSignaler(true)} data-dd-signaler={p.pid}>{tr('dd.signaler')}</button>
          <button type="button" className="vrm-cm-lien" onClick={onFerme}>{tr('dd.annuler')}</button>
        </div>
      </> : <>
        <p className="vrm-cm-note">{tr('dd.signalerNote')}</p>
        <div className="vrm-dd-actions" role="group" aria-label={tr('dd.signaler')}>
          {MOTIFS.map((m) => <button key={m} type="button" onClick={() => onSignaler(m)} data-dd-motif={m}>{tr('dd.motif.' + m)}</button>)}
          <button type="button" className="vrm-cm-lien" onClick={() => setSignaler(false)}>{tr('dd.annuler')}</button>
        </div>
      </>}
    </div>
  </div>;
}
