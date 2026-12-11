// ════════════════════════════════════════════════════════════════════════════
//  eBAY › RÉGLAGES DE VENTE : SES RÈGLES D'EXPÉDITION (11 déc. 2026, lot ebay-tout-dans-vrm)
// ════════════════════════════════════════════════════════════════════════════
// Lire, modifier (nom, délai, prix de chaque service), créer une copie — sur SON toucher, confirmé, relu chez eBay
// (serveur : api/_lib/ebay-expedition.js). La lecture est celle de la publication (src/ebay/livraisonEbay.js).
// §2.8 : « offert » n'existe ici que si le serveur le permet pour CE compte (jamais sur celui du propriétaire), se
// choisit service par service, et demande une SECONDE confirmation. Composants v4 standard, textes par tr() (eexp.*).
// ════════════════════════════════════════════════════════════════════════════
import React, { useEffect, useState } from 'react';
import { tr, monnaie } from '../i18n/index.js';
import { appelerEbay } from '../ebayRequetes.js';
import { Groupe, Rangee, Bouton, Feuille } from '../natif/index.js';
import { issueDe } from './GestesApresVenteEbay.jsx';

const corps = (compte) => (compte && compte !== 'principal' ? { compte } : {});
const cle = (s) => (s.international ? 'I:' : 'D:') + s.code;
const prixTxt = (s) => (s.offert ? tr('eexp.offert') : s.prixC == null ? tr('eexp.calcule') : monnaie(s.prixC / 100, 'EUR'));
const enCentimes = (t) => { const s = String(t || '').trim().replace(',', '.'); return /^\d{1,4}(\.\d{1,2})?$/.test(s) ? Math.round(Number(s) * 100) : null; };
const resume = (r) => [r.delai != null ? tr('eexp.delai', { n: r.delai }) : '', r.services.slice(0, 3).map((s) => `${s.nom} ${prixTxt(s)}`).join(' · ')].filter(Boolean).join(' · ');
const avantVu = (r) => ({ nom: r.nom, delai: r.delai, services: r.services.map((s) => ({ code: s.code, international: s.international, prixC: s.prixC, offert: s.offert })) });

export default function ReglesExpeditionEbay({ compte = 'principal', headers, confirm }) {
  const [l, setL] = useState(undefined), [raison, setRaison] = useState(''), [offertPermis, setOffertPermis] = useState(false), [ouverte, setOuverte] = useState(null), [dit, setDit] = useState('');
  const lire = async () => {
    setL(undefined);
    try { const j = await appelerEbay('expeditionlire', corps(compte), headers); setL(Array.isArray(j.regles) ? j.regles : null); setOffertPermis(j.offertPermis === true); setRaison(''); }
    catch (e) { setL(null); setRaison(issueDe(e)); }
  };
  useEffect(() => { lire(); }, [compte]);
  return (
    <>
      <Groupe titre={tr('eexp.titre')} pied={dit || tr('eexp.pied')} action={<Bouton variante="texte" onClick={lire} chargement={l === undefined}>{tr('etv.actualiser')}</Bouton>}
        attrs={{ 'data-eexp': l === undefined ? 'en-cours' : l === null ? 'pas-su' : String(l.length) }}>
        {l === undefined && <Rangee titre={tr('etv.lecture')}/>}
        {l === null && <Rangee titre={tr('eexp.passu')} sousTitre={raison} sousLignes={2}/>}
        {Array.isArray(l) && !l.length && <Rangee titre={tr('eexp.aucune')} sousTitre={tr('eexp.aucuneSous')} sousLignes={2} attrs={{ 'data-eexp-aucune': '' }}/>}
        {(l || []).map((r) => <Rangee key={r.id} titre={r.nom || r.id} sousTitre={resume(r)} sousLignes={2} fin="chevron" onClick={() => { setDit(''); setOuverte(r); }} attrs={{ 'data-eexp-regle': r.id, 'data-eexp-offert': r.portOffert ? '1' : '0' }}/>)}
      </Groupe>
      {ouverte ? <FeuilleRegle regle={ouverte} compte={compte} headers={headers} confirm={confirm} offertPermis={offertPermis}
        onFermer={() => setOuverte(null)} onFait={async (texte) => { setOuverte(null); setDit(texte); await lire(); }}/> : null}
    </>
  );
}

function FeuilleRegle({ regle, compte, headers, confirm, offertPermis, onFermer, onFait }) {
  const [nom, setNom] = useState(regle.nom), [delai, setDelai] = useState(regle.delai == null ? '' : String(regle.delai));
  const [prix, setPrix] = useState(() => Object.fromEntries(regle.services.map((s) => [cle(s), s.offert || s.prixC == null ? '' : (s.prixC / 100).toFixed(2).replace('.', ',')])));
  const [offert, setOffert] = useState(() => Object.fromEntries(regle.services.map((s) => [cle(s), !!s.offert])));
  const [copie, setCopie] = useState(''), [envoi, setEnvoi] = useState(false), [erreur, setErreur] = useState('');
  // Les changements, seulement ce qui diffère de la règle lue.
  const changements = () => {
    const c = { prix: {}, offert: {} };
    if (nom.trim() !== regle.nom) c.nom = nom.trim();
    const d = delai === '' ? null : Number(delai);
    if (d !== regle.delai && d != null) c.delai = d;
    for (const s of regle.services) {
      const k = cle(s);
      if (offert[k] && !s.offert) c.offert[k] = true;
      else if (!offert[k] && s.prixC != null) { const v = enCentimes(prix[k]); if (v != null && (s.offert || v !== s.prixC)) c.prix[k] = v; }
      else if (!offert[k] && s.offert) { const v = enCentimes(prix[k]); if (v != null) c.prix[k] = v; }
    }
    return c;
  };
  const envoyer = async (action) => {
    const c = changements();
    if (action === 'expeditioncreer') c.nom = copie.trim();
    const offre = Object.values(c.offert).some(Boolean);
    if (!c.nom && c.delai == null && !Object.keys(c.prix).length && !offre) { setErreur(tr('eexp.rien')); return; }
    if (!(await confirm({ title: tr(action === 'expeditioncreer' ? 'eexp.c.creer' : 'eexp.c.modifier', { nom: c.nom || regle.nom }), desc: tr('eexp.c.desc'), ok: tr(action === 'expeditioncreer' ? 'eexp.creer' : 'eexp.enregistrer'), cancel: tr('etv.non') }))) return;
    if (offre && !(await confirm({ title: tr('eexp.c.offertTitre'), desc: tr('eexp.c.offertDesc'), ok: tr('eexp.c.offertOk'), cancel: tr('etv.non'), danger: true, irreversible: true }))) return;
    setEnvoi(true); setErreur('');
    try {
      const j = await appelerEbay(action, { ...corps(compte), ...(action === 'expeditioncreer' ? { depuisId: regle.id } : { politiqueId: regle.id }), avantVu: avantVu(regle), changements: c, confirme: true, ...(offre ? { offertConfirme: true } : {}) }, headers, { write: true });
      onFait(j.fait ? tr(action === 'expeditioncreer' ? 'eexp.creee' : 'eexp.faite') : tr('etv.envoye'));
    } catch (e) { setErreur(issueDe(e)); }
    finally { setEnvoi(false); }
  };
  return (
    <Feuille ouverte onFermer={onFermer} titre={regle.nom || tr('eexp.titre')} detente="pleine" attrs={{ 'data-eexp-feuille': regle.id }}
      pied={<Bouton variante="plein" large indisponible={envoi} onClick={() => envoyer('expeditionmodifier')} attrs={{ 'data-eexp-enregistrer': '' }}>{tr('eexp.enregistrer')}</Bouton>}>
      <Groupe titre={tr('eexp.regle')}>
        <Rangee titre={tr('eexp.nom')} fin={<input className="n-champ-saisie" maxLength={64} aria-label={tr('eexp.nom')} value={nom} onChange={(e) => setNom(e.target.value)} style={{ textAlign: 'right' }} data-eexp-nom=""/>}/>
        <Rangee titre={tr('eexp.delaiTitre')} fin={<input className="n-champ-saisie" inputMode="numeric" maxLength={2} aria-label={tr('eexp.delaiTitre')} value={delai} onChange={(e) => setDelai(e.target.value.replace(/\D/g, '').slice(0, 2))} style={{ width: 56, textAlign: 'right' }} data-eexp-delai=""/>}/>
      </Groupe>
      <Groupe titre={tr('eexp.services')} pied={offertPermis ? tr('eexp.offertPied') : tr('eexp.jamaisOffert')}>
        {regle.services.map((s) => {
          const k = cle(s);
          return (
            <Rangee key={k} titre={s.nom || s.code} sousTitre={[s.international ? tr('eexp.etranger') : '', s.relais ? tr('eexp.relais') : ''].filter(Boolean).join(' · ')}
              attrs={{ 'data-eexp-service': k }}
              fin={s.prixC == null && !s.offert ? <span>{tr('eexp.calcule')}</span> : offert[k] ? <span data-eexp-est-offert="">{tr('eexp.offert')}</span>
                : <input className="n-champ-saisie" inputMode="decimal" maxLength={7} aria-label={tr('eexp.prixDe', { s: s.nom || s.code })} value={prix[k]} onChange={(e) => setPrix((p) => ({ ...p, [k]: e.target.value.replace(/[^\d.,]/g, '').slice(0, 7) }))} style={{ width: 80, textAlign: 'right' }} data-eexp-prix={k}/>}
              pied={offertPermis && s.prixC != null ? <Bouton variante="texte" onClick={() => setOffert((o) => ({ ...o, [k]: !o[k] }))} attrs={{ 'data-eexp-offrir': k }}>{offert[k] ? tr('eexp.payant') : tr('eexp.offrir')}</Bouton> : null}/>
          );
        })}
      </Groupe>
      <Groupe titre={tr('eexp.copie')} pied={tr('eexp.copiePied')}>
        {/* Le libellé AU-DESSUS du champ : à 390 px, un libellé à côté coupait « Nom de la copie ». */}
        <Rangee titre={tr('eexp.copieNom')} pied={<span className="ss-ret-gestes">
          <input className="n-champ-saisie" maxLength={64} aria-label={tr('eexp.copieNom')} value={copie} onChange={(e) => setCopie(e.target.value)} style={{ flex: '1 1 160px', minWidth: 0 }} data-eexp-copie-nom=""/>
          <Bouton variante="teinte" indisponible={envoi || !copie.trim()} onClick={() => envoyer('expeditioncreer')} attrs={{ 'data-eexp-creer': '' }}>{tr('eexp.creer')}</Bouton>
        </span>}/>
      </Groupe>
      {erreur ? <p role="status" data-eexp-erreur="">{erreur}</p> : null}
    </Feuille>
  );
}
