// ══════════════════════════════════════════════════════════════════════════════
//  LES CINQ IDÉES — LES PIÈCES D'ÉCRAN (22 déc. 2026, lot ia-cinq-idees)
// ══════════════════════════════════════════════════════════════════════════════
//  Chaque pièce ne fait que MONTRER une règle pure de src/iaCinq/ et appeler le geste qu'on lui donne (SON toucher) :
//  aucune lecture, aucune écriture, aucun envoi d'ici. Montées :
//   · `ReglageFormatColis` : Paramètres → Ventes → Colis (src/ecrans/Reglages.jsx, rangée `format-colis`) ;
//   · `FormatPropose`, `VerifierAvantPublier` : points d'entrée de la publication (branche `claude/annonce-complete-22dec`) ;
//   · `RelancerAnnonces`, `DoublonsAnnonces`, `LotsProposes` : points d'entrée du robot (le regroupement du jour).
//  Banc : scripts/bancs/ia-cinq-idees.cjs (outils/ia-cinq-idees/), 390 et 1512 px, clair et sombre.
// ══════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Groupe, Rangee, Segmente, Actions, Pourquoi, Bouton, Glyphe } from '../natif/index.js';
import { lireReglageFormat, reglageFormat, MODES_FORMAT } from './formatColis.js';
import { verifierAnnonce, appliquerCorrection, peutPublier } from './verifierAnnonce.js';
import { nomsDuGroupe } from './doublonsAnnonces.js';
import { euros, remiseLotApprise } from './lotsPossibles.js';
import './ia-cinq.css';

// ── 1. Le réglage du format de colis : UN choix, posé une fois (aucune question par annonce). ──
export function ReglageFormatColis({ lire, ecrire }) {
  useLangue();
  const [mode, setMode] = React.useState(() => { try { return lireReglageFormat(lire && lire()); } catch (_) { return MODES_FORMAT.plusPetit; } });
  const choisir = (m) => { setMode(m); try { if (ecrire) ecrire(reglageFormat(m)); } catch (_) {} };
  return (
    <div className="ia5 ia5-reglage" data-ia5-format-reglage={mode}>
      <Segmente className="rv20-empile" libelle={tr('ia5.fc.choix')} valeur={mode} onChange={choisir}
        options={[{ cle: MODES_FORMAT.plusPetit, libelle: tr('ia5.fc.plusPetit'), attrs: { 'data-ia5-format-mode': MODES_FORMAT.plusPetit } },
          { cle: MODES_FORMAT.moi, libelle: tr('ia5.fc.moi'), attrs: { 'data-ia5-format-mode': MODES_FORMAT.moi } }]}/>
      <p className="ia5-doux" data-ia5-format-etat={mode}>{tr(mode === MODES_FORMAT.moi ? 'ia5.fc.etatMoi' : 'ia5.fc.etatPlusPetit')}</p>
      <Pourquoi attrs={{ 'data-ia5-format-pourquoi': '' }}>{tr('ia5.fc.pourquoi')}</Pourquoi>
    </div>
  );
}

// ── Le format proposé dans la publication : un champ PROPOSÉ (jamais une question) ; `proposition` = `proposerFormat(...)`. ──
export function FormatPropose({ proposition }) {
  useLangue();
  if (!proposition || !proposition.format) return null;
  const libelle = tr('ia5.fc.' + proposition.format);
  return (
    <div className="ia5 ia5-format" data-ia5-format={proposition.format} data-ia5-certitude={proposition.certitude}>
      <span className="ia5-format-nom">{tr('ia5.fc.propose', { format: libelle })}</span>
      <span className="ia5-doux">{tr(proposition.certitude === 'preuve' ? 'ia5.fc.preuve' : proposition.certitude === 'doute' ? 'ia5.fc.doute' : 'ia5.fc.table')}</span>
      {proposition.certitude === 'doute' ? <Pourquoi attrs={{ 'data-ia5-format-doute': '' }}>{tr('ia5.fc.pourquoi')}</Pourquoi> : null}
    </div>
  );
}

// ── 3. Avant « Publier » : une ligne par problème, la correction d'un toucher. `onChange(annonce)` reçoit l'annonce corrigée. ──
const texteProbleme = (p) => {
  if (p.code === 'champ_manquant') return tr('ia5.va.champ_manquant.' + p.vars.champ);
  return tr('ia5.va.' + p.code, p.vars || {});
};
export function VerifierAvantPublier({ annonce, onChange = null, opts = {} }) {
  useLangue();
  const problemes = verifierAnnonce(annonce, opts);
  const bloque = !peutPublier(problemes);
  return (
    <div className="ia5 ia5-verifier" data-ia5-verifier={problemes.length} data-ia5-bloque={bloque ? '1' : '0'}>
      <Groupe titre={tr(bloque ? 'ia5.va.bloque' : 'ia5.va.titre')} niveau={3}>
        {problemes.length ? problemes.map((p, i) => (
          <Rangee key={p.code + ':' + p.champ + ':' + i} titre={texteProbleme(p)} lignes={2}
            attrs={{ 'data-ia5-probleme': p.code, 'data-ia5-niveau': p.niveau, 'data-ia5-champ': p.champ }}
            fin={p.correction && onChange ? (
              <Bouton variante="teinte" taille="normal" onClick={() => onChange(appliquerCorrection(annonce, p))} attrs={{ 'data-ia5-corriger': p.code }}>{tr('ia5.va.corriger')}</Bouton>
            ) : null}/>
        )) : <Rangee titre={tr('ia5.va.ok')} attrs={{ 'data-ia5-verifier-ok': '' }}/>}
      </Groupe>
      {problemes.length ? <Pourquoi attrs={{ 'data-ia5-verifier-pourquoi': '' }}>{tr('ia5.va.pourquoi')}</Pourquoi> : null}
    </div>
  );
}

// ── 2. Relancer : `lignes` = [{ cle, jours, vues, raison, annonce, proposition (validée) | null, couverture | null }].
//    `porte(ligne)` : { ok } ou { ok: false, raison } (src/agir/peutAgir.js) ; `onValider(ligne)` envoie la commande (SON toucher). ──
// Le diagnostic « prix ou photos ? » (`diagnosticAnnonce`) en une phrase : la cause DÉMONTRÉE, sinon « pas de cause claire ».
export function texteDiagnostic(d) {
  if (!d || !Array.isArray(d.causes)) return '';
  const l = [];
  if (d.causes.includes('prix') && d.prix) l.push(d.prix.n ? tr('ia5.dg.prix', { pct: d.prix.ecart, n: d.prix.n }) : tr('ia5.dg.prixDepart', { pct: d.prix.ecart }));
  if (d.causes.includes('photos')) l.push(tr('ia5.dg.photos'));
  return l.length ? l.join(' · ') : tr('ia5.dg.aucune');
}
export function RelancerAnnonces({ lignes = [], porte = null, onValider = null, onNonMerci = null, onAjusterPrix = null }) {
  useLangue();
  const L = Array.isArray(lignes) ? lignes : [];
  if (!L.length) return null;
  return (
    <div className="ia5 ia5-relancer" data-ia5-relancer={L.length}>
      <Groupe titre={L.length === 1 ? tr('ia5.rl.titre1') : tr('ia5.rl.titre', { n: L.length })} niveau={3}>
        {L.map((l) => {
          const p = porte ? porte(l) : { ok: true };
          const sous = l.raison === 'vues_sans_favori' && l.vues != null ? tr('ia5.rl.sousVues', { j: l.jours, v: l.vues }) : tr('ia5.rl.sous', { j: l.jours });
          return (
            <div key={l.cle} className="ia5-ligne" data-ia5-relance={l.cle}>
              <Rangee titre={l.proposition ? l.proposition.titre : (l.annonce && l.annonce.titre) || ''} sousTitre={sous} lignes={2}
                attrs={{ 'data-ia5-relance-titre': l.proposition ? 'propose' : 'aucun' }}/>
              {l.proposition && l.proposition.motsCles.length ? <p className="ia5-doux" data-ia5-mots>{tr('ia5.rl.motsCles', { mots: l.proposition.motsCles.join(', ') })}</p> : null}
              {!l.proposition ? <p className="ia5-doux" data-ia5-relance-aucune>{tr('ia5.rl.aucune')}</p> : null}
              {l.diagnostic ? <p className="ia5-doux" data-ia5-diagnostic={l.diagnostic.causes.join(',') || 'aucune'}>{texteDiagnostic(l.diagnostic)}</p> : null}
              {l.couverture ? <p className="ia5-doux" data-ia5-couverture={l.couverture.index}>{tr('ia5.rl.photo')}</p> : null}
              <Actions elements={[
                l.proposition && { cle: 'valider', plein: false, icone: <Glyphe nom="check" taille={18}/>, libelle: tr('ia5.rl.valider'), indisponible: !p.ok, raison: p.ok ? '' : p.raison || '', onClick: () => onValider && onValider(l), attrs: { 'data-ia5-valider': l.cle } },
                l.diagnostic && l.diagnostic.geste === 'ajuster_prix' && onAjusterPrix && { cle: 'prix', icone: <Glyphe nom="pencil" taille={18}/>, libelle: tr('ia5.dg.ajuster'), indisponible: !p.ok, raison: p.ok ? '' : p.raison || '', onClick: () => onAjusterPrix(l), attrs: { 'data-ia5-ajuster': l.cle } },
                { cle: 'non', icone: <Glyphe nom="close" taille={18}/>, libelle: tr('ia5.rl.non'), onClick: () => onNonMerci && onNonMerci(l), attrs: { 'data-ia5-non': l.cle } },
              ]}/>
            </div>
          );
        })}
      </Groupe>
      <Pourquoi attrs={{ 'data-ia5-relancer-pourquoi': '' }}>{tr('ia5.rl.pourquoi')}</Pourquoi>
    </div>
  );
}

// ── 4. Publié deux fois : `groupes` = `doublonsAnnonces(...)`. Le geste : OUVRIR chaque annonce (supprimer reste le sien). ──
export function DoublonsAnnonces({ groupes = [], onOuvrir = null }) {
  useLangue();
  const G = Array.isArray(groupes) ? groupes : [];
  if (!G.length) return null;
  return (
    <div className="ia5 ia5-doublons" data-ia5-doublons={G.length}>
      {G.map((g) => {
        const noms = nomsDuGroupe(g);
        const preuve = g.preuves.includes('photo') ? 'ia5.db.sur' : g.preuves.includes('marque') ? 'ia5.db.marque' : 'ia5.db.empreinte';
        return (
          <Groupe key={g.cle} titre={tr('ia5.db.titre', { n: g.annonces.length })} niveau={3} pied={tr(preuve)} attrs={{ 'data-ia5-doublon': g.cle, 'data-ia5-sur': g.sur ? '1' : '0' }}>
            <Rangee titre={noms.length >= 2 ? tr('ia5.db.comptes', { a: noms.slice(0, -1).join(', '), b: noms[noms.length - 1] }) : (noms[0] || '')} attrs={{ 'data-ia5-doublon-comptes': noms.length }}/>
            <Actions elements={g.annonces.map((a, i) => ({ cle: 'o' + i, icone: <Glyphe nom="link" taille={18}/>, libelle: a.compteNom || a.compte || tr('ia5.db.ouvrir'), onClick: () => onOuvrir && onOuvrir(a), attrs: { 'data-ia5-ouvrir': a.site + ':' + a.id, 'aria-label': tr('ia5.db.ouvrir') + ' · ' + (a.compteNom || a.compte || '') } }))}/>
          </Groupe>
        );
      })}
      <Pourquoi attrs={{ 'data-ia5-doublons-pourquoi': '' }}>{tr('ia5.db.pourquoi')}</Pourquoi>
    </div>
  );
}

// ── 5. Les lots : `lots` = `lotsPossibles(...).lots`. `onProposer(lot)` part par le chemin existant (SON toucher). ──
export function LotsProposes({ lots = [], porte = null, onProposer = null }) {
  useLangue();
  const L = Array.isArray(lots) ? lots : [];
  if (!L.length) return null;
  return (
    <div className="ia5 ia5-lots" data-ia5-lots={L.length}>
      {L.map((l) => {
        const p = porte ? porte(l) : { ok: true };
        return (
          <div key={l.cle} className="ia5-ligne" data-ia5-lot={l.cle} data-ia5-lot-prix={String(l.prix)}>
            <p className="ia5-phrase">{tr('ia5.lot.phrase', { pseudo: l.pseudo || '—', n: l.n, prix: euros(l.prix) })}</p>
            <Actions elements={[{ cle: 'proposer', icone: <Glyphe nom="cadeau" taille={18}/>, libelle: tr('ia5.lot.proposer'), indisponible: !p.ok, raison: p.ok ? '' : p.raison || '', onClick: () => onProposer && onProposer(l), attrs: { 'data-ia5-proposer': l.cle } }]}/>
          </div>
        );
      })}
      <Pourquoi attrs={{ 'data-ia5-lots-pourquoi': '' }}>{tr('ia5.lot.pourquoi')}</Pourquoi>
    </div>
  );
}

// ── La remise de lot qui s'ajuste (option éteinte par défaut) et SA preuve. `reglage` : la section `lotFavoris` ;
//    `ecrire(reglage)` range SON toucher ; `historique` : les lots envoyés et leur résultat lu. ──
export function ReglageRemiseApprise({ reglage = null, historique = [], ecrire = null }) {
  useLangue();
  const r = reglage && typeof reglage === 'object' ? reglage : {};
  const a = remiseLotApprise(historique, r);
  return (
    <div className="ia5 ia5-remise" data-ia5-remise={a.de} data-ia5-remise-taux={String(a.taux)}>
      <Groupe niveau={3}>
        <Rangee titre={tr('ia5.lot.ajuster')} interrupteur={{ actif: r.ajuster === true, onChange: (v) => ecrire && ecrire({ ...r, ajuster: !!v }), attrs: { 'data-ia5-remise-ajuster': r.ajuster === true ? '1' : '0' } }}/>
        {a.preuves.map((p) => <Rangee key={p.taux} titre={tr('ia5.lot.preuve', { taux: p.taux, v: p.vendus, n: p.n })} attrs={{ 'data-ia5-remise-preuve': p.taux }}/>)}
        {r.ajuster === true ? <Rangee titre={a.de === 'appris' ? tr('ia5.lot.suffit', { taux: a.taux }) : tr('ia5.lot.pasAssez')} sousTitre={a.de === 'appris' ? '' : tr('ia5.lot.regle', { taux: a.taux })} attrs={{ 'data-ia5-remise-choix': a.de }}/> : null}
      </Groupe>
    </div>
  );
}
