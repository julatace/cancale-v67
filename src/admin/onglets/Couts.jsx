// ── Onglet « Coûts » (22 déc., lot admin-stats) : SES frais (formulaire), la facture prévue du mois, le simulateur « avec N
// abonnés » (10 / 50 / 100 / 500 / 1000 : coût total, par abonné, revenu, marge) et le seuil de rentabilité.
// Règles : src/admin/statsRegles.js. Les prix des hébergeurs sont des REPÈRES (Supabase relu le 22 déc. ; Vercel et Stripe
// « à vérifier ») ; un total qui contient un repère le dit. Les frais sont rangés dans SA ligne `vrm_admin_couts`, sur SON clic.
import React from 'react';
import { tr, nombre } from '../../i18n/index.js';
import { GrandChiffre, Lab, ListeChiffres } from '../../natif/v4.jsx';
import { normaliserCouts, factureDuMois, simuler, seuilRentabilite, repartitionOffres, PALIERS_SIMULATEUR, PRIX_SERVICES, mensuelDuCout } from '../statsRegles.js';
import { euros, nb, auMoins } from './commun.jsx';
import { champ } from './sources.js';
import { parPlanLu } from './Utilisateurs.jsx';

const versCentimes = (s) => { const v = Number(String(s == null ? '' : s).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(v) && v >= 0 ? Math.round(v * 100) : null; };
const versTexte = (c) => (c == null ? '' : String(c / 100).replace('.', ','));

export default function OngletCouts({ src, magasin }) {
  const etat = magasin ? magasin.etat : undefined;
  const enregistres = normaliserCouts(etat ? etat.couts : undefined);
  const [lignes, poserLignes] = React.useState(null);           // le brouillon (null = ce qui est rangé)
  const [envoi, poserEnvoi] = React.useState(false);
  const [message, poserMessage] = React.useState('');
  const L = lignes || enregistres.map((c) => ({ ...c, texte: versTexte(c.centimes) }));
  const ins = champ(src.p, 'inscrits'), pp = parPlanLu(src.p);
  const rep = ins && pp ? repartitionOffres({ inscrits: ins.total, parPlan: pp }) : null;
  const partReelle = rep && rep.extension + rep.tout > 0 ? rep.tout / (rep.extension + rep.tout) : null;
  const [part, poserPart] = React.useState(null);
  const partTout = part != null ? part : partReelle != null ? Math.round(partReelle * 10) / 10 : 0.5;
  const couts = normaliserCouts(L.map((c) => ({ ...c, centimes: versCentimes(c.texte) })));
  const facture = factureDuMois({ couts, abonnes: rep && !rep.inconnu ? { extension: rep.extension, tout: rep.tout } : null });
  const seuil = seuilRentabilite({ partTout, couts });
  const modifie = !!lignes;

  const changer = (k, champ2, v) => poserLignes(L.map((c, i) => (i === k ? { ...c, [champ2]: v, repere: champ2 === 'texte' ? false : c.repere } : c)));
  const ajouter = () => poserLignes([...L, { id: 'c' + Date.now().toString(36).slice(-8), nom: '', texte: '', periode: 'mois', repere: false }]);
  const retirer = (k) => poserLignes(L.filter((_, i) => i !== k));
  const enregistrer = async () => {
    if (!magasin || envoi) return;
    poserEnvoi(true); poserMessage('');
    const ok = await magasin.poser({ couts });
    poserEnvoi(false);
    if (ok) { poserLignes(null); poserMessage(tr('adst.c.enregistre')); } else poserMessage(tr('adst.c.pasEnregistre'));
  };

  return (
    <div data-adst-onglet-contenu="couts">
      <GrandChiffre libelle={tr('adst.c.facture')} valeur={etat === undefined ? undefined : auMoins(euros(facture.totalCentimes), facture.auMoins)}
        sous={facture.reperes ? tr('adst.c.avecReperes', { n: Number(facture.reperes) || 0 }) : tr('adst.c.tesFrais')} attrs={{ 'data-adst-heros': facture.totalCentimes, 'data-adst-au-moins': facture.auMoins ? '1' : '0' }}/>
      <ListeChiffres attrs={{ 'data-adst-facture': '' }} lignes={[
        { cle: 'fixes', libelle: tr('adst.c.fixes'), valeur: euros(facture.fixesCentimes) },
        { cle: 'stripe', libelle: tr('adst.c.stripe'), valeur: facture.stripeCentimes == null ? null : euros(facture.stripeCentimes), attrs: { 'data-adst-stripe': facture.stripeCentimes == null ? '' : facture.stripeCentimes } },
      ]}/>

      <Lab>{tr('adst.c.tesFraisTitre')}</Lab>
      <div className="n-adst-couts" data-adst-couts={L.length}>
        {L.map((c, k) => (
          <div key={c.id} className="n-adst-cout" data-adst-cout={c.id} data-repere={c.repere ? '1' : '0'}>
            <input className="n-adst-champ" aria-label={tr('adst.c.nom')} placeholder={tr('adst.c.nom')} value={c.nom} maxLength={40} onChange={(e) => changer(k, 'nom', e.target.value)} data-adst-cout-nom=""/>
            <input className="n-adst-champ n-adst-montant" aria-label={tr('adst.c.montant')} placeholder="0" inputMode="decimal" value={c.texte} onChange={(e) => changer(k, 'texte', e.target.value)} data-adst-cout-montant=""/>
            <select className="n-adst-champ" aria-label={tr('adst.c.periode')} value={c.periode} onChange={(e) => changer(k, 'periode', e.target.value)} data-adst-cout-periode="">
              <option value="mois">{tr('adst.c.parMois')}</option><option value="an">{tr('adst.c.parAn')}</option>
            </select>
            <button type="button" className="n-adst-bouton n-adst-retirer" aria-label={tr('adst.c.retirer', { nom: c.nom || '…' })} onClick={() => retirer(k)} data-adst-cout-retirer="">×</button>
            {c.repere ? <small className="n-adst-repere">{tr('adst.c.repere')}</small> : null}
          </div>
        ))}
        <div className="n-adst-couts-actions">
          <button type="button" className="n-adst-bouton" onClick={ajouter} data-adst-cout-ajouter="">{tr('adst.c.ajouter')}</button>
          <button type="button" className="n-adst-bouton" onClick={enregistrer} disabled={!modifie || envoi || !magasin} data-adst-cout-enregistrer="">{envoi ? tr('adst.c.envoi') : tr('adst.c.enregistrer')}</button>
        </div>
        <p className="n-adst-note" role="status" data-adst-cout-message="">{message || '\u00a0'}</p>
      </div>

      <Lab>{tr('adst.c.simulateur')}</Lab>
      <label className="n-adst-curseur">
        <span>{tr('adst.c.partTout', { p: nombre(Math.round(partTout * 100)) })}</span>
        <input type="range" min="0" max="100" step="10" value={Math.round(partTout * 100)} onChange={(e) => poserPart(Number(e.target.value) / 100)} data-adst-part="" aria-label={tr('adst.c.partToutAria')}/>
      </label>
      <div className="n-adst-sim" role="table" aria-label={tr('adst.c.simulateur')} data-adst-simulateur="">
        <div role="row" className="n-adst-sim-tete">
          <span role="columnheader">{tr('adst.c.abonnes')}</span><span role="columnheader">{tr('adst.c.revenu')}</span><span role="columnheader">{tr('adst.c.cout')}</span><span role="columnheader">{tr('adst.c.parAbonne')}</span><span role="columnheader">{tr('adst.c.marge')}</span>
        </div>
        {PALIERS_SIMULATEUR.map((n) => { const s = simuler({ n, partTout, couts }); return (
          <div role="row" key={n} data-adst-sim={n} data-revenu={s.revenuCentimes} data-cout={s.coutCentimes} data-marge={s.margeCentimes}>
            <b role="cell">{nb(n)}</b><span role="cell">{euros(s.revenuCentimes)}</span><span role="cell">{euros(s.coutCentimes)}</span><span role="cell">{euros(s.parAbonneCentimes)}</span><b role="cell">{(s.margeCentimes < 0 ? '−' : '') + euros(Math.abs(s.margeCentimes))}</b>
          </div>
        ); })}
      </div>
      <p className="n-adst-seuil" data-adst-seuil={seuil == null ? '' : seuil}>{seuil == null ? tr('adst.c.jamaisRentable') : tr('adst.c.seuil', { n: nb(seuil) })}</p>

      <Lab>{tr('adst.c.prix')}</Lab>
      <ListeChiffres attrs={{ 'data-adst-prix': '' }} lignes={[
        { cle: 'sb', libelle: tr('adst.c.prixSupabase'), valeur: tr('adst.c.verifie'), attrs: { 'data-adst-verifie': '1' } },
        { cle: 'vc', libelle: tr('adst.c.prixVercel'), valeur: tr('adst.c.aVerifier'), attrs: { 'data-adst-verifie': '0' } },
        { cle: 'st', libelle: tr('adst.c.prixStripe', { p: nombre(PRIX_SERVICES.stripe.pourcent), f: nombre(PRIX_SERVICES.stripe.fixeCentimes / 100, { minimumFractionDigits: 2 }), b: nombre(PRIX_SERVICES.stripe.billingPourcent) }), valeur: tr('adst.c.aVerifier'), attrs: { 'data-adst-verifie': '0' } },
      ]}/>
      <p className="n-adst-note">{tr('adst.c.total', { v: euros(couts.reduce((s, c) => s + mensuelDuCout(c), 0)) })}</p>
    </div>
  );
}
