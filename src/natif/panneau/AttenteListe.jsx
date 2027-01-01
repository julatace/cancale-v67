// ── src/natif/panneau/AttenteListe.jsx — LA FORME D'UN ÉCRAN DE LISTE PENDANT QU'IL SE LIT, à l'ordinateur (1er janv.) ──
// Le grand chiffre et son bouton (152), les onglets (45 + 14), la ligne d'outils (40 + 14), puis les photos ou les rangées de 76 : les
// mêmes hauteurs que l'écran vrai (HerosListe, TableauTravail, panneau.css) — la liste arrive à sa place, rien ne descend.
// Des blocs muets : aucun nombre, aucun mot.
import React from 'react';

const Os = ({ l, h, r = 8, style = null }) => <span className="n-os" style={{ display: 'block', flex: 'none', width: l, height: h, borderRadius: r, margin: 0, ...(style || {}) }}/>;
const suite = (n) => Array.from({ length: n }, (_, i) => 'os' + i);

export function AttenteListe({ photos = false, geste = 300, tete = true, chiffre = true }) {
  return (
    <div data-px-attente={photos ? 'photos' : 'rangees'} aria-hidden="true">
      {tete ? <>
      {chiffre ? <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', boxSizing: 'border-box', height: 152, padding: '24px 0 12px' }}>
        <div><Os l={150} h={14} r={7} style={{ marginBottom: 17 }}/><Os l={92} h={48} r={10} style={{ marginBottom: 17 }}/><Os l={190} h={14} r={7} style={{ marginBottom: 3 }}/></div>
        <Os l={geste} h={52} r={12} style={{ marginBottom: 4 }}/>
      </div> : null}
      <div style={{ display: 'flex', alignItems: 'center', gap: 20, height: 44, marginBottom: 14, borderBottom: '1px solid var(--ro-filet, transparent)' }}>{[78, 84, 76, 70].map((l) => <Os key={l} l={l} h={14} r={7}/>)}</div>
      <div style={{ display: 'flex', gap: 8, height: 40, marginBottom: 14 }}>{[300, 110, 99].map((l) => <Os key={l} l={l} h={40}/>)}</div>
      </> : null}
      {photos ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, marginTop: 10 }}>{suite(10).map((id) => <div key={id}><Os l="100%" h="auto" r={12} style={{ aspectRatio: '1 / 1' }}/><Os l={72} h={16} style={{ marginTop: 14 }}/><Os l="70%" h={12} r={6} style={{ marginTop: 14, marginBottom: 40 }}/></div>)}</div>
        : <div style={{ borderRadius: 12, overflow: 'hidden', background: 'var(--px-carte-fond, transparent)' }}><div style={{ height: 41 }}/>{suite(8).map((id, i) => <div key={id} style={{ display: 'flex', alignItems: 'center', gap: 12, height: 76, padding: '0 16px', boxSizing: 'border-box', borderTop: '1px solid var(--ro-filet, transparent)' }}>
          <Os l={56} h={56} r={10}/><div><Os l={[210, 240, 190, 226][i % 4]} h={14} r={7}/><Os l={80} h={11} r={6} style={{ marginTop: 9 }}/></div></div>)}</div>}
    </div>
  );
}
// (1er janv., banc attente-fixe — Messages à 1512) LA COLONNE DES CONVERSATIONS, à sa place : la recherche (36) et les trois vues (30) sous la barre de 64,
// l'en-tête du compte (36), des rangées de 88 (rond de 44, trois lignes, photo de 52) — src/natif/refonte-messages.css. Avant : des rangées de 56 sur toute
// la largeur de la page (la liste descendait de 91 px), puis des rangées de 57 sans l'en-tête du compte. `tete` : avant l'écran ; sans : sous ses vrais onglets.
export function AttenteMessages({ tete = false }) {
  const rangees = <div aria-hidden="true">
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, height: 36, padding: '0 16px', boxSizing: 'border-box' }}><Os l={16} h={16} r={4}/><Os l={110} h={11} r={5}/></div>
    {suite(7).map((id, i) => <div key={id} data-sq-repere="mrangee" style={{ display: 'flex', alignItems: 'center', gap: 12, height: 88, padding: '0 16px', boxSizing: 'border-box', borderTop: '1px solid var(--ro-filet, transparent)' }}>
      <Os l={44} h={44} r={22}/><div style={{ flex: '1 1 0', minWidth: 0 }}><Os l={[110, 132, 96, 120][i % 4]} h={13} r={6}/><Os l="88%" h={11} r={5} style={{ marginTop: 9 }}/><Os l={96} h={10} r={5} style={{ marginTop: 9 }}/></div><Os l={52} h={52} r={8}/></div>)}
  </div>;
  if (!tete) return rangees;
  return <div className="px-attente-messages" data-px-attente="messages" aria-hidden="true">
    <div style={{ height: 64 }}/>
    <div style={{ height: 66, padding: '16px 16px 0', boxSizing: 'border-box' }}><Os l="100%" h={36}/></div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 24, height: 44, padding: '2px 18px 12px', boxSizing: 'border-box' }}>{[84, 84, 84].map((l, i) => <Os key={suite(3)[i]} l={l} h={30}/>)}</div>
    {rangees}
  </div>;
}
export default AttenteListe;
