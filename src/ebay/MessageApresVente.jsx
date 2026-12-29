// ════════════════════════════════════════════════════════════════════════════
//  eBAY › AUTOMATISMES › MESSAGE APRÈS LA VENTE (9 déc. 2026, lot message-vente-source)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « Vas-y fais tout » (inspiré des concurrents). SON texte, VIDE par défaut (rien ne part tant qu'il n'a
// rien écrit), ÉTEINT par défaut, allumé sur SON toucher confirmé. Quand une commande eBay est PAYÉE : un seul
// message à l'acheteur de CETTE commande (identité = n° de commande, mémo par commande : jamais deux fois),
// {prenom} s'il est lu, {article}. Aucun lien, aucune demande d'évaluation ajoutée. Exclusions respectées.
// Le moteur est CELUI du CRM (api/_lib/ebay-crm.js `passer`, réglage `apresVente` de `ebay_crm{suffixe}`) :
// une seule règle, un seul journal — ce bloc n'en est que la porte dans Automatismes. Textes par tr() (eauto.mv.*).
// ════════════════════════════════════════════════════════════════════════════
import { avecRisques } from '../abonnement/risques.jsx';
import React from 'react';
import { tr, date as dateTr, heure as heureTr } from '../i18n/index.js';
import { Groupe, Rangee, Bouton } from '../natif/index.js';
import { appelCrm, LONGUEUR_MESSAGE } from '../crm/api.js';
import { ZoneTexte } from '../crm/FicheAcheteur.jsx';
import { lienExterne, variablesDe, VARIABLES } from '../../api/_lib/ebay-crm-regle.js';

const QUOI = 'apresVente';
const quand = (t) => (t ? dateTr(t, { day: 'numeric', month: 'short' }) + ' · ' + heureTr(t) : '');

export default function MessageApresVente({ headers, compte = 'principal', confirm }) {
  const [d, setD] = React.useState(undefined);       // undefined en cours · null pas su · la lecture
  const [texte, setTexte] = React.useState('');
  const [msg, setMsg] = React.useState('');
  const charger = React.useCallback(async () => {
    setD(undefined);
    try { const j = await appelCrm('crmreglages', {}, headers, compte); setD(j); setTexte(((j.reglages.auto[QUOI] || {}).textes || [])[0] || ''); }
    catch (e) { setD(null); setMsg(e.message || ''); }
  }, [compte, headers]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { charger(); }, [charger]);

  if (d === undefined) return <Groupe titre={tr('eauto.mv.titre')} attrs={{ 'data-mv': 'lecture' }}><Rangee titre={tr('eauto.lecture')}/></Groupe>;
  if (d === null) return <Groupe titre={tr('eauto.mv.titre')} pied={msg} attrs={{ 'data-mv': 'passu' }}><Rangee titre={tr('eauto.mv.passu')} fin="chevron" onClick={charger}/></Groupe>;
  const r = d.reglages.auto[QUOI];
  const t = texte.trim();
  const lien = lienExterne(t);
  const varOk = variablesDe(t).every((v) => VARIABLES.includes(v) && v !== 'suivi');
  const pret = !!t && !lien && varOk;
  const modifie = t !== ((r.textes || [])[0] || '');
  const ecrire = async (actif, textes) => {
    const j = await appelCrm('crmregler', { quoi: QUOI, actif, textes, sujet: r.sujet || '', confirme: actif === true ? true : undefined }, headers, compte, true);
    setD((x) => ({ ...x, reglages: j.reglages }));
  };
  const basculer = async (v) => {
    setMsg('');
    if (v && !pret) { setMsg(tr(lien ? 'eauto.mv.lien' : 'eauto.mv.vide')); return; }
    if (v && confirm && !await confirm({ title: tr('eauto.mv.conf.titre'), desc: tr('eauto.mv.conf.desc'), ok: tr('eauto.conf.ok') })) return;
    if (v && !await avecRisques(headers)) return;   // (27 déc.) le risque lié aux plateformes, accepté une fois
    try { await ecrire(!!v, t ? [t] : []); } catch (e) { setMsg(e.message || tr('eauto.erreur')); }
  };
  const enregistrer = async () => {
    try { await ecrire(r.actif && !!t, t ? [t] : []); return tr('eauto.mv.enregistre'); } catch (e) { setMsg(e.message || tr('eauto.erreur')); return ''; }
  };
  const lignes = Array.isArray(d.journal) ? d.journal.filter((x) => x && x.quoi === QUOI) : null;
  return (
    <div className="eauto-mv" data-mv="pret" data-mv-actif={r.actif ? '1' : '0'}>
      <Groupe titre={tr('eauto.mv.titre')} pied={tr('eauto.mv.pied')} attrs={{ 'data-eauto-groupe': 'message-vente' }}>
        <Rangee titre={tr('eauto.mv.lib')} sousTitre={r.actif ? tr('eauto.mv.allume', { date: quand(r.depuis) }) : tr('eauto.eteint')} sousLignes={2}
          interrupteur={{ actif: r.actif, onChange: basculer, libelle: tr('eauto.mv.lib'), attrs: { 'data-mv-interrupteur': '' } }} attrs={{ 'data-mv-moteur': '' }}/>
        <div className="eauto-choix" data-mv-texte="">
          <ZoneTexte libelle={tr('eauto.mv.texte')} valeur={texte} max={LONGUEUR_MESSAGE} lignes={4} onChange={setTexte} attrs={{ 'data-mv-zone': '', placeholder: tr('eauto.mv.exemple') }}/>
          <p className="eauto-message" data-mv-variables="">{tr(lien ? 'eauto.mv.lien' : 'eauto.mv.variables')}</p>
          {modifie ? <Bouton variante="teinte" indisponible={!!t && !pret} onClick={enregistrer} attrs={{ 'data-mv-enregistrer': '' }}>{tr('eauto.mv.enregistrer')}</Bouton> : null}
        </div>
      </Groupe>
      {msg ? <p className="eauto-message" role="status" data-mv-message="">{msg}</p> : null}
      <Groupe titre={tr('eauto.mv.journal')} attrs={{ 'data-mv-journal': lignes ? String(lignes.length) : '' }}>
        {lignes === null ? <Rangee titre={tr('eauto.mv.passu')}/> : lignes.length
          ? lignes.slice(0, 20).map((x) => <Rangee key={[x.le, x.orderId].join('|')} titre={tr('eauto.mv.j.' + (x.etat === 'envoye' ? 'envoye' : x.etat === 'refuse' ? 'refuse' : 'incertain'))}
              sousTitre={tr('eauto.mv.j.commande', { id: String(x.orderId || '—') })} valeur={quand(x.le)} attrs={{ 'data-mv-ligne': x.etat || '' }}/>)
          : <Rangee titre={tr('eauto.mv.journal.vide')}/>}
      </Groupe>
    </div>
  );
}
