// ══════════════════════════════════════════════════════════════════════════════
// « PUBLIÉE SANS LE FILIGRANE VRM · N° 281 ? » (13 déc., lot sans-filigrane) — la feuille
// ══════════════════════════════════════════════════════════════════════════════
// Une annonce à la fois : sa photo, son titre, « Publiée sans le filigrane VRM », le N° proposé.
//   « Oui, N° 281 »  ⇒ le N° est posé (par la numérotation, s'il est encore libre) ;
//   « Non »          ⇒ un champ « Son N° » : il écrit le sien, « Attribuer » ;
//   déjà pris        ⇒ « Le N° 280 est déjà pris » et « Prendre le 281 » (un autre N° libre).
// La règle (libre, pas d'archive, le format) : src/sansFiligrane.js `verifierNumeroChoisi`, servie par l'écran (`verifier`).
// Rien n'est écrit ici : `onRepondre(id, numero)` range SA réponse (CLE_SANS_FILIGRANE) ; la numérotation la pose.
// ══════════════════════════════════════════════════════════════════════════════
import React, { useEffect, useRef, useState } from 'react';
import { tr } from './i18n/index.js';
import { Feuille, Bouton } from './natif/index.js';
import './natif/complements.css';

export default function FeuilleSansFiligrane({ ouverte, onFermer, liste = [], verifier, onRepondre, Photo = null }) {
  const [i, setI] = useState(0);
  const [autre, setAutre] = useState(false);
  const [saisie, setSaisie] = useState('');
  const [refus, setRefus] = useState(null);   // { raison, numero, propose }
  const champ = useRef(null);
  const a = liste[Math.min(i, Math.max(0, liste.length - 1))] || null;
  useEffect(() => { if (ouverte) { setI(0); setAutre(false); setSaisie(''); setRefus(null); } }, [ouverte]);
  useEffect(() => { setAutre(false); setSaisie(''); setRefus(null); }, [a && a.id]);
  useEffect(() => { if (autre && champ.current) champ.current.focus(); }, [autre]);
  useEffect(() => { if (ouverte && !liste.length && onFermer) onFermer(); }, [ouverte, liste.length, onFermer]);
  if (!a) return null;

  // Le N° proposé : celui de la numérotation, sinon (pris entre-temps) celui que la vérification propose.
  const propose = (refus && refus.propose) || a.propose || '';
  const attribuer = (brut) => {
    const v = verifier ? verifier(brut) : { ok: true, numero: String(brut) };
    if (!v.ok) { setRefus(v); return; }
    setRefus(null);
    onRepondre(a.id, v.numero);
    if (i >= liste.length - 1) setI(0);
  };
  const phraseRefus = refus ? (refus.raison === 'pris' ? tr('sf.pris', { numero: refus.numero }) : refus.raison === 'archive' ? tr('sf.archive', { numero: refus.numero }) : refus.raison === 'vide' ? tr('sf.vide') : tr('sf.format')) : '';
  const dejaRefuse = !refus && a.refuse ? tr('sf.pris', { numero: a.refuse }) : '';

  const pied = autre
    ? <Bouton variante="plein" large onClick={() => attribuer(saisie)} attrs={{ 'data-sf-attribuer': '' }}>{tr('sf.attribuer')}</Bouton>
    : <Bouton variante="plein" large onClick={() => attribuer(propose)} attrs={{ 'data-sf-oui': propose }} indisponible={!propose}>{tr('sf.oui', { numero: propose })}</Bouton>;

  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('sf.titre')} pied={pied} className="n-sf-feuille" attrs={{ 'data-sans-filigrane': a.id, 'data-sf-n': String(liste.length) }}>
      <div className="n-sf">
        {liste.length > 1 ? <p className="n-sf-compte" data-sf-rang={`${i + 1}/${liste.length}`}>{tr('sf.rang', { n: i + 1, total: liste.length })}</p> : null}
        {/* (13 déc., finition) L'article et la raison sur UNE carte : le titre de la feuille dit déjà « sans filigrane ». */}
        <div className="n-sf-article" aria-label={tr('sf.dit')}>
          <span className="n-sf-photo">{a.photo && Photo ? Photo(a.photo) : null}</span>
          <span className="n-sf-texte">
            <span className="n-sf-titre">{a.titre || '—'}</span>
            <span className="n-sf-dit" data-sf-dit="">{tr('sf.pourquoi')}</span>
          </span>
        </div>
        {!autre ? <>
          {/* Le N° en PLAQUE GRAVÉE (la matière des N°, racine §7) : ce qui s'écrira sur le carton. */}
          <p className="n-sf-propose" data-sf-propose={propose}>{tr('sf.propose')} <b className="n-sf-plaque" key={propose} translate="no">{tr('sf.num', { numero: propose })}</b></p>
          {phraseRefus || dejaRefuse ? <p className="n-sf-refus" role="alert" data-sf-refus={(refus && refus.raison) || 'pris'}>{phraseRefus || dejaRefuse}</p> : null}
          <Bouton variante="texte" large onClick={() => { setAutre(true); setRefus(null); }} attrs={{ 'data-sf-non': '' }}>{tr('sf.non')}</Bouton>
        </> : <>
          <label className="n-sf-champ">
            <span>{tr('sf.sonNumero')}</span>
            <input ref={champ} inputMode="text" autoCapitalize="characters" autoComplete="off" spellCheck={false} value={saisie} maxLength={9}
              onChange={(e) => { setSaisie(e.target.value); setRefus(null); }} onKeyDown={(e) => { if (e.key === 'Enter') attribuer(saisie); }} data-sf-saisie="" aria-invalid={refus ? 'true' : undefined}/>
          </label>
          {refus ? <div className="n-sf-refus-bloc" role="alert" data-sf-refus={refus.raison}>
            <p className="n-sf-refus">{phraseRefus}</p>
            {refus.propose ? <Bouton variante="teinte" large onClick={() => attribuer(refus.propose)} attrs={{ 'data-sf-prendre': refus.propose }}>{tr('sf.prendre', { numero: refus.propose })}</Bouton> : null}
          </div> : null}
          {/* « Prendre le N° 281 » dit déjà ce que dirait « Revenir au N° 281 » : un seul des deux. */}
          {refus && String(refus.propose || '') === String(propose) ? null : <Bouton variante="texte" large onClick={() => { setAutre(false); setRefus(null); }} attrs={{ 'data-sf-retour': '' }}>{tr('sf.retour', { numero: propose })}</Bouton>}
        </>}
        {liste.length > 1 ? <Bouton variante="texte" onClick={() => setI((x) => (x + 1) % liste.length)} attrs={{ 'data-sf-plus-tard': '' }}>{tr('sf.plusTard')}</Bouton> : null}
      </div>
    </Feuille>
  );
}
