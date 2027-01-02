// ── src/natif/ArriveAFiche.jsx — « ARRIVE À » DANS LA FICHE D'UN ACHAT (19 déc.) ───────────────────────────────────────────
// Posé UNE fois sous la liste d'Achats (comme `MentorRecuFiche`) : quand la fiche d'un achat est ouverte depuis sa ligne, la case
// « Arrive à » de CET achat va DANS la fiche (sa place « contexte », src/DansFiche.jsx). La ligne est retrouvée par SA clé
// (`b` + n° de transaction, `cleLigne`) — une identité, jamais un titre. Seule la ligne ouverte se redessine.
import React from 'react';
import DansFiche, { useFicheOuverte } from '../DansFiche.jsx';
import { cleLigne } from '../ficheLigne.js';
import { ArriveA } from './ArriveA.jsx';
import { RetourAFaire } from './RetourAFaire.jsx';
import { ConfirmerAchat, achatAConfirmerIci } from '../agir/ConfirmerAchat.jsx';
import { tr } from '../i18n/index.js';
import { lienSignaler } from '../achatsAVerifier.js';

const cleDe = (x) => cleLigne({ contexte: 'achat', site: 'vinted', cle: 'b' + x.cle });

export function ArriveAFiche({ lignes, Icon = null }) {
  const { l } = useFicheOuverte();
  const ligne = React.useMemo(() => {
    if (!l || !Array.isArray(lignes)) return null;
    return lignes.find((x) => x && x.cle && cleDe(x) === l.cle) || null;
  }, [l, lignes]);
  if (!ligne || !('destination' in ligne)) return null;
  const retour = ligne.retourAF || ligne.litigeOutil ? <RetourAFaire c={ligne.retourAF || null} litige={ligne.litigeOutil || null} onOuvrir={ligne.ouvrirRetour && ligne.ouvrirRetour.current ? (c) => ligne.ouvrirRetour.current(c) : null} onParti={(ligne.ouvrirRetour && ligne.ouvrirRetour.parti) || null} Icon={Icon} attrs={{ 'data-fd-retour-af': String(ligne.cle) }}/> : null;
  const t = ligne.transporteur && !ligne.transporteur.raison ? ligne.transporteur : null;
  return (
    <DansFiche cle={cleDe(ligne)} place="contexte" seulementFiche>
      {retour}
      <ArriveA d={ligne.destination} geste={ligne.gesteDest || null}
        Icon={Icon} logo={t && t.logo ? t.logo : null} nomTransporteur={t ? (t.nom || '') : ''} attrs={{ 'data-fd-arrive-a': String(ligne.cle) }} via={ligne.via || ''} infos={ligne.outilInfos || null}/>
      {achatAConfirmerIci(ligne) ? <ConfirmerAchat key={String(ligne.cle)} l={ligne}/> : null}
      {/* (27 déc., Julien : « tu m'enlèves Signaler un problème » de la liste) Il vit ici : reçu, pas encore validé ⇒ SA conversation Vinted. */}
      {ligne.o && ligne.etape && ligne.etape.step === 4 && !ligne.etape.valide ? <a className="sb-touche vrm-signaler" data-signaler={String(ligne.cle)} href={lienSignaler(ligne.o)} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>{tr('ap.verif.signaler')}</a> : null}
    </DansFiche>
  );
}
export default ArriveAFiche;
