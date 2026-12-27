// Le détail d'un retour ou d'un litige d'achat (27 déc.), chargé au toucher seulement : les cartes complètes d'avant, aucune fonction perdue.
import React from 'react';
import { CarteRenvoyer } from '../../RetoursLitiges.jsx';
import { FeuilleLitige } from '../../litiges/LitigesSite.jsx';
export default function RetoursDetail({ x, gestes = {}, Photo = null, Icon = null, onFermer = null }) {
  return x.carte && !x.perime ? <CarteRenvoyer c={x.carte} onImprimer={gestes.imprimer} onPreparer={gestes.preparer} onDepose={gestes.depose} Photo={Photo} principal/>
    : x.fiche ? <FeuilleLitige f={x.fiche} onFermer={onFermer} Icon={Icon} Photo={Photo} onBordereau={gestes.imprimer}/> : null;
}
