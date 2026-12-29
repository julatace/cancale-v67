// (21 déc. 2026, premier lancement) « Comptes qui ont une place » — Paramètres → Compte et abonnement → Abonnement, sous « Comptes Vinted 1/5 ».
// Chaque compte Vinted qui tient une place de l'offre, avec « Libérer cette place » (confirmé : ce qui s'arrête pour lui),
// et chaque place gelée avec la date où elle resservira. Règle : ./places.js ; serveur : api/compte.js `liberer-place`.
import React from 'react';
import { tr, date as dateLangue } from '../i18n/index.js';
import { lignesPlaces, issueLiberation, comptesSansPlace } from './places.js';

const dateCourte = (iso) => dateLangue(iso, { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' });   // (29 déc., revue abonnement) + l'heure de Paris   // (22 déc.) la langue de VRM, pas celle du navigateur

// `Groupe` / `Rangee` : les rangées iOS de l'écran (GroupeIos, RangeeIos) ; `Bouton` : le bouton de l'app (secondaire) ;
// `confirmer({ title, desc, ok, cancel })` ; `envoyer(compte)` ⇒ { status, corps } ; `dire(texte)` ; `onRelire()`.
export default function PlacesComptes({ x, comptes, Groupe, Rangee, Bouton, confirmer, envoyer, dire, onRelire }) {
  const [occupe, setOccupe] = React.useState('');
  const l = lignesPlaces(x, comptes);
  if (l === undefined) return null;
  if (l === null) return <p className="vrm-ios-groupe-pied" data-places="passu" style={{ margin: '6px 16px 0' }}>{tr('pl.places.passu')}</p>;
  if (!l.places.length && !l.gelees.length) return null;
  // (23 déc.) Les comptes reliés SANS place (toutes prises) : nommés, jamais cachés ni supprimés.
  const sans = comptesSansPlace(l, comptes, x && x.comptesVinted && x.comptesVinted.plafond);
  const liberer = async (p) => {
    const nom = p.nom || tr('pl.places.compte', { id: p.compte });
    const ok = await confirmer({ title: tr('pl.places.conf.titre', { compte: nom }), desc: tr('pl.places.conf.desc'), ok: tr('pl.places.conf.ok'), cancel: tr('pl.places.conf.non') });
    if (!ok) return;
    setOccupe(p.compte);
    let r = { issue: 'ko' };
    try { const rep = await envoyer(p.compte); r = issueLiberation(rep && rep.status, rep && rep.corps); } catch (_) { r = { issue: 'ko' }; }
    setOccupe('');
    if (r.issue === 'ok') dire(tr('pl.places.ok', { date: r.libreLe ? dateCourte(r.libreLe) : '—' }));
    else dire(tr(r.issue === 'aucune' ? 'pl.places.aucune' : 'pl.places.ko'));
    if (r.issue !== 'ko' && onRelire) onRelire();
  };
  return (<>
    <Groupe titre={tr('pl.places.groupe')} data-places="lu" data-places-n={l.places.length} data-places-gelees={l.gelees.length}>
      {l.places.map((p) => (
        <Rangee key={p.compte} titre={p.nom || tr('pl.places.compte', { id: p.compte })} data-place={p.compte} data-place-rang={p.rang}
          apres={<Bouton variante="discret" data-place-liberer={p.compte} aria-label={tr('pl.places.liberer')} disabled={!!occupe} onClick={() => liberer(p)}>{occupe === p.compte ? '…' : tr('pl.places.libererCourt')}</Bouton>}/>
      ))}
      {l.gelees.map((g) => (
        <Rangee key={'g' + g.rang} titre={tr('pl.places.gelee')} data-place-gelee={g.rang} valeur={tr('pl.places.geleeLe', { date: dateCourte(g.jusqua) })}/>
      ))}
    </Groupe>
    <p className="vrm-ios-groupe-pied" data-places-regle="" style={{ margin: '6px 16px 0' }}>{tr('pl.places.regle')}</p>
    {sans.length ? (
      <Groupe titre={tr('pl.places.sans.groupe')} data-places-sans={sans.length}>
        {sans.map((a) => <Rangee key={a.compte} titre={a.nom || tr('pl.places.compte', { id: a.compte })} data-place-sans={a.compte}/>)}
      </Groupe>
    ) : null}
    {sans.length ? <p className="vrm-ios-groupe-pied" data-places-sans-pied="" style={{ margin: '6px 16px 0' }}>{tr('pl.places.sans.pied')}</p> : null}
  </>);
}
