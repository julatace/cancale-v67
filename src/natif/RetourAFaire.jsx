// ── src/natif/RetourAFaire.jsx — « RETOUR À FAIRE AVANT LE 28 DÉC. » SUR L'ACHAT (21 déc., ext. `kopsretours`) ─────────────────
// Julien (captures de Kops : « Retourne la commande avant le 28 déc. », Mondial Relay, « Télécharger ») : sur la fiche de l'achat
// relié par SON n° de transaction, une carte : la date limite LUE (jamais estimée) avec l'anneau partagé qui se remplit jusqu'à
// elle, le transporteur et le point du retour, et UN bouton qui ouvre le bordereau de retour. Le PDF n'est pas encore récupéré ⇒
// « Bordereau de retour pas encore récupéré » et le lien pour l'ouvrir dans l'outil — jamais un bouton qui laisserait croire
// qu'il est là. Le litige (« Problème après la livraison ») est dit au-dessus. AUCUNE RÈGLE ICI : `c` est une carte de
// src/retoursAchat.js (celle de CET achat), `litige` vient de src/kopsRetours.js `litigesParTx`.
import React from 'react';
import { tr } from '../i18n/index.js';
import { AnneauDelai } from './AnneauDelai.jsx';
import './retour-af.css';

const J_MS = 86400000;
const nomOutil = (via) => (via === 'kops' ? 'Kops' : via === 'souk' ? 'Souk' : tr('aa.source.outil'));

export function RetourAFaire({ c, litige = null, onOuvrir = null, onParti = null, Icon = null, attrs = null }) {
  if (!c && !(litige && litige.litige)) return null;
  const ic = (n, t = 18) => (Icon ? <Icon name={n} size={t}/> : null);
  const finMs = c && c.limiteIso ? Date.parse(c.limiteIso) : NaN;
  const debut0 = c ? Date.parse(c._recuLe || '') : NaN;
  const debutMs = Number.isFinite(debut0) && Number.isFinite(finMs) && debut0 < finMs ? debut0 : Number.isFinite(finMs) ? finMs - 7 * J_MS : null;
  // (2 janv. 2027, Julien : « j'ai déjà réexpédié l'article ») Parti ⇒ ni titre « à faire avant », ni anneau, ni bordereau à imprimer.
  const fini = !!c && c.etape !== 'a-deposer';
  const pdf = !!(c && c.pdf);
  const lien = c && c.sansPdf && c.sansPdf.lien ? c.sansPdf.lien : '';
  const titre = !c ? '' : fini ? (c.etape === 'rembourse' ? tr('lsi.cas.achat.rembourse') : tr('lit2.etape.' + c.etape)) : c.limiteTexte ? tr('retourAF.titre', { date: c.limiteTexte }) : tr('retourAF.titreSansDate');
  const lieu = c ? [c.transporteur, c.point].filter(Boolean).join(' · ') : '';
  return (
    <section className="n-retour-af" data-retour-af={c ? c.tx : ''} data-retour-af-etape={c ? c.etape : undefined} data-retour-af-pdf={c ? (pdf ? '1' : '0') : undefined}
      data-retour-af-litige={litige && litige.litige ? '1' : undefined} data-retour-af-limite={c && c.limiteIso ? c.limiteIso.slice(0, 10) : undefined} {...(attrs || {})}>
      {litige && litige.litige ? (
        <p className="n-retour-af-litige" data-retour-af-statut="">{ic('alert', 16)}<span>{litige.statut || tr('kmsg.litige')}</span></p>
      ) : null}
      {c ? (
        <div className="n-retour-af-carte">
          <div className="n-retour-af-tete">
            <span className="n-retour-af-titre">{titre}</span>
            {Number.isFinite(finMs) && !fini ? <AnneauDelai finMs={finMs} debutMs={debutMs} sorte="envoi" taille="grand" date={c.limiteTexte || ''} attrs={{ 'data-retour-af-anneau': '' }}/> : null}
          </div>
          {lieu ? <p className="n-retour-af-lieu" data-retour-af-lieu="">{ic('truck', 16)}<span>{lieu}</span></p> : null}
          {fini ? null : pdf ? (
            <button type="button" className="sb-touche n-retour-af-bouton" data-retour-af-ouvrir="" onClick={() => { if (onOuvrir) onOuvrir(c); }}>
              {ic('printer', 18)}<span>{tr('retourAF.ouvrir')}</span>
            </button>
          ) : (
            <p className="n-retour-af-sanspdf" data-retour-af-sanspdf="">
              <span>{tr('retourAF.pasRecupere')}</span>
              {lien ? <a className="sb-lien" href={lien} target="_blank" rel="noreferrer noopener" data-retour-af-lien="">{tr('retourAF.ouvrirDans', { o: nomOutil(c.via) })}</a> : null}
            </p>
          )}
          {onParti && !c.faits && (c.etape === 'a-deposer' || c.etape === 'depose') ? (
            <button type="button" className="sb-lien n-retour-af-parti" data-retour-af-parti="" aria-pressed={c.depose ? 'true' : 'false'} onClick={() => onParti(c.cle, c)}>{tr(c.depose ? 'rt.a.partiAnnuler' : 'rt.a.parti')}</button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
export default RetourAFaire;
