// ═══════════════════════════════════════════════════════════════════════════
// « VU DANS TES MAILS · PAS ENCORE CONNECTÉ » — la forme (14 déc., lot comptes-par-mails)
// ═══════════════════════════════════════════════════════════════════════════
// La règle est src/comptesParMails.js (pure, l'adresse fait l'identité, le pseudo n'est qu'un nom). Ici :
//   · `useComptesMails`      ses lignes de réception marquées (`cv`), projetées, partagées 3 min entre les écrans ; le registre
//                            `vinted_account_emails`, ses adresses « acheteur » et SES décisions (`vrm_comptes_mails`, synchronisée) ;
//   · `GroupeVusParMails`    dans « Mes comptes » : une rangée par compte (rond, nom, « Achats · 3 e-mails », « Pas encore
//                            connecté ») ; un compte qui vient d'être reconnu : la diode s'allume, la coche se dessine, la rangée
//                            se replie (1,6 s) ; « Rangés pour plus tard » replié dessous ;
//   · `FeuilleCompteMail`    ses choix : l'extension, Kops, VTools (compte d'achat ou rôle pas su), « Ajouter à Mes comptes »,
//                            « C'est déjà un de mes comptes » (SON toucher relie l'adresse — le registre existant), « Plus tard »,
//                            « Ce n'est pas à moi » ;
//   · `SuggestionComptesMails` sur Aujourd'hui, EN BAS (son arrivée ne pousse rien) : UNE suggestion, une fois par compte (`vu`
//                            posé dès qu'elle est montrée), la croix la replie pour de bon. Jamais pour un compte au même nom
//                            qu'un compte déjà vu (doute ⇒ on ne pousse pas).
// Mouvement : transform et opacity, 200–300 ms ease-out ; repli en `grid-template-rows` (rien au-dessus ne bouge) ;
// `prefers-reduced-motion` ⇒ l'état final, sans mouvement.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee, Bouton, Feuille, Toast } from '../natif/index.js';
import { RangeeVerrou } from '../abonnement/ProposerOffre.jsx';   // (21 déc. nuit) Kops : Tout VRM seul, une rangée au cadenas
import { fonctionFermeeIci } from '../abonnement/plateformeOffre.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { Icon, load, save, lireTout, onCloudReady, fetchVintedAccounts } from '../App.jsx';
import { OUTILS } from '../outilSuivi.js';
import { CLE_ADRESSES_ACHETEUR, relierAdresse, comptesSansAdresse } from '../adressesSansCompte.js';
import { CLE_COMPTES_MAILS, SELECT_RECEPTIONS_MAILS, comptesVusParMails, suggestionDuJour, decider, marquerVu, adressesReconnues } from '../comptesParMails.js';
import './comptes-mails.css';

const FENETRE_MS = 180 * 864e5;
const PARTAGE_MS = 3 * 60000;
const reduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

// ── LA LECTURE : les e-mails de Vinted marqués des 180 derniers jours (scalaires), partagée entre les écrans ───────────
let _memo = null;   // { at, p }
export function lireReceptionsMarquees(force = false) {
  if (!force && _memo && Date.now() - _memo.at < PARTAGE_MS) return _memo.p;
  const depuis = new Date(Date.now() - FENETRE_MS).toISOString();
  const p = lireTout(`id=like.email_reception_*&data->cv=not.is.null&data->>at=gte.${encodeURIComponent(depuis)}&select=${SELECT_RECEPTIONS_MAILS}`, { strict: true })
    .then((l) => (Array.isArray(l) ? l : null), () => null);
  _memo = { at: Date.now(), p };
  p.then((l) => { if (l === null && _memo && _memo.p === p) _memo = null; });
  return p;
}
// « Voir » sur Aujourd'hui ⇒ « Mes comptes » s'ouvre sur CE compte (une demande, servie une fois).
let _demande = '';
export const demanderCompteMail = (adresse) => { _demande = String(adresse || ''); };
export const servirDemandeCompteMail = () => { const a = _demande; _demande = ''; return a; };

const lireCarte = (k) => { try { const v = load(k, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (_) { return {}; } };

export function useComptesMails({ connus = [], actif = true } = {}) {
  const [lignes, setLignes] = React.useState(undefined);
  const [cartes, setCartes] = React.useState(() => ({ emails: lireCarte('vinted_account_emails'), acheteurs: lireCarte(CLE_ADRESSES_ACHETEUR), decisions: lireCarte(CLE_COMPTES_MAILS) }));
  // (banc 390-reduit, appareil neuf) Avant que le nuage soit lu, les décisions (« vu », « pas à moi ») et le registre de CET appareil
  // peuvent être vides : `nuage` dit quand les trois cartes sont celles du compte VRM — la suggestion attend ce moment.
  const [nuage, setNuage] = React.useState(false);
  const relire = React.useCallback((force) => lireReceptionsMarquees(force).then((l) => setLignes(l)), []);
  React.useEffect(() => { if (actif) relire(false); }, [relire, actif]);
  // Un e-mail rangé pendant que l'écran est ouvert (la veille temps réel relaie chaque ligne changée, `vrm:ligne`) : relu, 2 s au
  // plus souvent — un compte que l'extension vient de faire reconnaître quitte la liste sous ses yeux (la diode s'allume).
  React.useEffect(() => {
    if (!actif) return undefined;
    let t = 0;
    const f = (e) => { const id = String((e && e.detail && e.detail.id) || ''); if (!id.startsWith('email_reception_') || t) return; t = setTimeout(() => { t = 0; relire(true); }, 2000); };
    window.addEventListener('vrm:ligne', f);
    return () => { clearTimeout(t); window.removeEventListener('vrm:ligne', f); };
  }, [relire, actif]);
  React.useEffect(() => {
    const maj = () => setCartes({ emails: lireCarte('vinted_account_emails'), acheteurs: lireCarte(CLE_ADRESSES_ACHETEUR), decisions: lireCarte(CLE_COMPTES_MAILS) });
    const off = onCloudReady(() => { maj(); setNuage(true); });
    const f = (e) => { const k = e && e.detail && e.detail.k; if (k === 'vinted_account_emails' || k === CLE_ADRESSES_ACHETEUR || k === CLE_COMPTES_MAILS) maj(); };
    window.addEventListener('vrm:save', f);
    return () => { try { off && off(); } catch (_) {} window.removeEventListener('vrm:save', f); };
  }, []);
  const liste = comptesVusParMails({ lignes, comptesEmails: cartes.emails, connus, acheteurs: cartes.acheteurs, decisions: cartes.decisions });
  const poserDecisions = (n) => { if (!n) return; save(CLE_COMPTES_MAILS, n); setCartes((c) => ({ ...c, decisions: n })); };
  const gestes = {
    decider: (adresse, d, extra) => poserDecisions(decider(lireCarte(CLE_COMPTES_MAILS), adresse, d, extra)),
    vu: (adresse) => poserDecisions(marquerVu(lireCarte(CLE_COMPTES_MAILS), adresse)),
    // « C'est déjà un de mes comptes » : SON toucher pose l'adresse sur CE compte (une adresse = un compte, rien remplacé).
    relier: (adresse, uid) => { const n = relierAdresse(lireCarte('vinted_account_emails'), uid, adresse); if (!n) return false; save('vinted_account_emails', n); setCartes((c) => ({ ...c, emails: n })); return true; },
    relire,
  };
  return { liste, lignes, decisions: cartes.decisions, emails: cartes.emails, gestes, nuage };
}

// ── LA DIODE : un point gris qui s'allume en vert (le compte vient d'être reconnu) ────────────────────────────────────
export function Diode({ allumee = false }) {
  return <span className="n-cpm-diode" data-cpm-diode={allumee ? 'allumee' : 'eteinte'} aria-hidden="true"/>;
}
function Rond({ nom }) {
  return <span className="n-cpm-rond" aria-hidden="true">{(String(nom || '').trim()[0] || '·').toUpperCase()}</span>;
}
const sousTitre = (c) => tr(c.role === 'achat' ? 'cpm.sous.achat' : c.role === 'vente' ? 'cpm.sous.vente' : 'cpm.sous.mails', { n: c.n });

// ── DANS « MES COMPTES » ──────────────────────────────────────────────────────────────────────────────────────────────
// liste : `comptesVusParMails` · lignes : ses lignes (pour voir qui vient d'être reconnu) · onOuvrir(c).
export function GroupeVusParMails({ liste, lignes, onOuvrir }) {
  const avant = React.useRef(null);
  const [sortants, setSortants] = React.useState([]);
  const actifs = Array.isArray(liste) ? liste.filter((c) => !c.plusTard) : [];
  const ranges = Array.isArray(liste) ? liste.filter((c) => c.plusTard) : [];
  // Un compte qui était là et que les e-mails reconnaissent maintenant comme l'un de SES comptes : la diode s'allume, la coche
  // se dessine, puis la rangée se replie. Pas su (lecture ratée) ⇒ rien ne « part ».
  const signature = actifs.map((c) => c.adresse).join('|');
  React.useEffect(() => {
    if (!Array.isArray(liste)) return undefined;
    const prev = avant.current; avant.current = actifs;
    if (!prev) return undefined;
    const reconnues = adressesReconnues(lignes);
    const partis = prev.filter((c) => !actifs.some((x) => x.adresse === c.adresse) && reconnues.has(c.adresse));
    if (!partis.length) return undefined;
    setSortants((s) => [...s, ...partis.filter((p) => !s.some((x) => x.adresse === p.adresse))]);
    const t = setTimeout(() => setSortants((s) => s.filter((x) => !partis.some((p) => p.adresse === x.adresse))), reduit() ? 900 : 1900);
    return () => clearTimeout(t);
  }, [signature]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!Array.isArray(liste) || (!actifs.length && !ranges.length && !sortants.length)) return null;
  const rangee = (c, etat = 'attente') => (
    <div key={c.cle} className="n-cpm-pli" data-cpm-pli={etat === 'connecte' ? 'sort' : 'la'}>
      <div className="n-cpm-pli-dedans">
        <Rangee icone={<span className="n-cpm-tete"><Rond nom={c.nom}/><Diode allumee={etat === 'connecte'}/></span>} titre={c.nom} sousTitre={sousTitre(c)}
          valeur={etat === 'connecte'
            ? <span className="n-cpm-ok"><span className="n-aj-coche" data-aj-joue="1" style={{ '--aj-t': '20px' }} aria-hidden="true"><span className="n-aj-coche-court"/><span className="n-aj-coche-long"/></span><span className="n-br-etiq" data-br-etiq="fait">{tr('cpm.connecte')}</span></span>
            : <span className="n-br-etiq" data-br-etiq="neutre" data-cpm-etiq={c.memeNom ? 'averifier' : 'attente'}>{tr(c.memeNom ? 'cpm.etiqVerifier' : 'cpm.etiq')}</span>}
          fin={etat === 'connecte' ? null : 'chevron'} onClick={etat === 'connecte' ? null : () => onOuvrir(c)}
          attrs={{ 'data-cpm-compte': c.adresse, 'data-cpm-role': c.role || 'passu', 'data-cpm-etat': etat, 'data-cpm-meme-nom': c.memeNom ? '1' : '0', 'data-cpm-relie': 'non' }}/>
      </div>
    </div>
  );
  return (
    <Groupe titre={tr('cpm.groupe')} attrs={{ 'data-cpm-groupe': String(actifs.length), 'data-cpm-ranges': String(ranges.length) }}>
      {actifs.map((c) => rangee(c))}
      {sortants.map((c) => rangee(c, 'connecte'))}
      {ranges.length ? (
        <details className="n-cpm-ranges" data-cpm-ranges-liste="">
          <summary className="n-cpm-ranges-tete">{tr('cpm.ranges', { n: ranges.length })}</summary>
          {ranges.map((c) => rangee(c))}
        </details>
      ) : null}
      <Pourquoi attrs={{ 'data-cpm-pourquoi': 'groupe' }}><p>{tr('cpm.pourquoi.vu')}</p><p>{tr('cpm.pourquoi.identite')}</p></Pourquoi>
    </Groupe>
  );
}

// ── LA FEUILLE D'UN COMPTE VU DANS TES MAILS ──────────────────────────────────────────────────────────────────────────
// comptesVinted : `vinted_accounts` (pour « C'est déjà un de mes comptes ») · emails : `vinted_account_emails`.
// onChoix(c, quoi, extra) : 'extension' · 'kops' · 'vtools' · 'ajouter' · 'relier' (extra = uid) · 'plustard' · 'pasmoi'.
export function FeuilleCompteMail({ compte: c, comptesVinted = [], emails = {}, onFermer, onChoix }) {
  const [lequel, setLequel] = React.useState(false);
  React.useEffect(() => { setLequel(false); }, [c && c.adresse]);
  const libres = c ? comptesSansAdresse(comptesVinted, emails) : [];
  const nomC = (a) => String((a && a.login) || (a && `n° ${a.vinted_user_id}`) || '');
  const p = c ? String(c.nom).toLowerCase() : '';
  const libresTries = [...libres].sort((a, b) => (nomC(b).toLowerCase() === p) - (nomC(a).toLowerCase() === p));
  const achatPossible = c && c.role !== 'vente';
  const choix = (quoi, extra) => onChoix(c, quoi, extra);
  return (
    <Feuille ouverte={!!c} onFermer={onFermer} titre={c ? c.nom : ''} attrs={{ 'data-cpm-feuille': c ? c.adresse : '', 'data-cpm-feuille-role': c ? c.role || 'passu' : '' }}
      pied={c ? <Bouton variante="plein" icone={<Icon name="link" size={18}/>} onClick={() => choix('extension')} attrs={{ 'data-cpm-choix': 'extension' }}>{tr('cpm.connecterExt')}</Bouton> : null}>
      {c ? (
        <>
          <div className="n-cpm-entete" data-cpm-entete="">
            <span className="n-cpm-entete-rond"><Rond nom={c.nom}/><Diode/></span>
            <p className="n-cpm-entete-sous">{sousTitre(c)}</p>
          </div>
          {achatPossible ? (
            <Groupe attrs={{ 'data-cpm-outils': '' }}>
              {OUTILS.map((o) => (o.via === 'kops' && fonctionFermeeIci('kops')) ? <RangeeVerrou key={o.code} raison="kops" titre={tr('cpm.kops')} attrs={{ 'data-cpm-choix': 'kops', 'data-cpm-ferme': '' }}/> : <Rangee key={o.code} icone={<Icon name="bag" size={22}/>} titre={tr(o.via === 'kops' ? 'cpm.kops' : o.via === 'souk' ? 'cpm.souk' : 'cpm.vtools')} fin="chevron"
                onClick={() => choix(o.via, o.url)} attrs={{ 'data-cpm-choix': o.via }}/>)}
            </Groupe>
          ) : null}
          <Groupe attrs={{ 'data-cpm-gestes': '' }}>
            <Rangee icone={<Icon name="plus" size={22}/>} titre={tr('cpm.ajouter')} onClick={() => choix('ajouter')} attrs={{ 'data-cpm-choix': 'ajouter' }}/>
            <Rangee icone={<Icon name="users" size={22}/>} titre={tr('cpm.deja')} fin="chevron" onClick={() => setLequel((x) => !x)} attrs={{ 'data-cpm-choix': 'deja', 'aria-expanded': lequel ? 'true' : 'false' }}/>
            {lequel ? (libresTries.length
              ? libresTries.map((a) => <Rangee key={a.vinted_user_id} titre={nomC(a)} valeur={tr('cpm.cestLui')} fin="chevron" onClick={() => choix('relier', String(a.vinted_user_id))} attrs={{ 'data-cpm-relier': String(a.vinted_user_id) }}/>)
              : <Rangee titre={tr('cpm.dejaAucun')} lignes={2} attrs={{ 'data-cpm-relier-aucun': '' }}/>) : null}
          </Groupe>
          <Groupe attrs={{ 'data-cpm-ranger': '' }}>
            <Rangee icone={<Icon name="clock" size={22}/>} titre={tr('cpm.plusTard')} onClick={() => choix('plustard')} attrs={{ 'data-cpm-choix': 'plustard' }}/>
            <Rangee icone={<Icon name="close" size={22}/>} titre={tr('cpm.pasMoi')} onClick={() => choix('pasmoi')} attrs={{ 'data-cpm-choix': 'pasmoi' }}/>
          </Groupe>
          <div className="n-aj-pourquoi">
            <Pourquoi attrs={{ 'data-cpm-pourquoi': 'feuille' }}>
              <p>{tr('cpm.pourquoi.vu')}</p>
              <p>{tr('cpm.pourquoi.identite')}</p>
              {c.role === 'achat' ? <p>{tr('cpm.pourquoi.achat')}</p> : c.role == null ? <p>{tr('cpm.pourquoi.passu')}</p> : null}
              {c.memeNom ? <p data-cpm-pourquoi-meme="">{tr('cpm.pourquoi.meme')}</p> : null}
            </Pourquoi>
          </div>
        </>
      ) : null}
    </Feuille>
  );
}

// ── SUR AUJOURD'HUI : UNE suggestion, une fois par compte, qui se replie pour de bon ─────────────────────────────────────
export function SuggestionComptesMails({ onNav }) {
  // Les comptes connus sont LUS (pas la copie de l'appareil : sur un appareil neuf elle est vide, un pseudo identique ne serait
  // pas vu comme « même nom » et pourrait être proposé — jamais). Lecture ratée (`null`) ⇒ « pas su » ⇒ aucune suggestion.
  const [connus, setConnus] = React.useState(undefined);
  React.useEffect(() => {
    let vivant = true;
    Promise.resolve().then(() => fetchVintedAccounts()).then((l) => { if (vivant) setConnus(Array.isArray(l) ? l.map((a) => ({ id: String(a && a.vinted_user_id), nom: String((a && a.login) || '') })) : null); }, () => { if (vivant) setConnus(null); });
    return () => { vivant = false; };
  }, []);
  const { liste, gestes, nuage } = useComptesMails({ connus: connus || [] });
  const [montree, setMontree] = React.useState(null);   // figée à la 1re image : écrire `vu` ne la fait pas disparaître
  const [ferme, setFerme] = React.useState(false);
  const [parti, setParti] = React.useState(false);
  React.useEffect(() => { if (!montree && nuage && Array.isArray(connus) && Array.isArray(liste)) { const s = suggestionDuJour(liste); if (s) setMontree(s); } }, [liste, montree, nuage, connus]);
  // Montrée ⇒ « vue » (une seule fois par compte), après une seconde à l'écran.
  React.useEffect(() => { if (!montree) return undefined; const t = setTimeout(() => gestes.vu(montree.adresse), 1200); return () => clearTimeout(t); }, [montree]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!montree || parti) return null;
  const fermer = () => { gestes.vu(montree.adresse); setFerme(true); setTimeout(() => setParti(true), reduit() ? 0 : 280); };
  const voir = () => { gestes.vu(montree.adresse); demanderCompteMail(montree.adresse); if (onNav) onNav('vintedaccounts'); };
  return (
    <div className="n-cpm-sugg-pli" data-cpm-sugg-pli={ferme ? 'ferme' : 'ouvert'}>
      <div className="n-cpm-sugg-dedans">
        <section className="n-cpm-sugg" data-cpm-suggestion={montree.adresse} data-cpm-sugg-role={montree.role || 'passu'} aria-label={tr('cpm.jour.titre')}>
          <button type="button" className="n-cpm-sugg-corps" onClick={voir} data-cpm-sugg-voir="">
            <span className="n-cpm-tete"><Rond nom={montree.nom}/><Diode/></span>
            <span className="n-cpm-sugg-textes">
              <span className="n-cpm-sugg-titre">{tr('cpm.jour.titre')}</span>
              <span className="n-cpm-sugg-sous">{tr('cpm.jour.sous', { nom: montree.nom })}</span>
            </span>
            <span className="n-cpm-sugg-voir">{tr('cpm.jour.voir')}</span>
          </button>
          <button type="button" className="n-cpm-sugg-fermer" onClick={fermer} aria-label={tr('cpm.jour.fermer')} data-cpm-sugg-fermer=""><Icon name="close" size={16}/></button>
        </section>
      </div>
    </div>
  );
}

// Le toast d'un choix (utilisé par « Mes comptes »).
export function ToastCpm({ t, onFin }) { return t ? <Toast key={t.id} message={t.message} duree={2500} onFin={onFin}/> : null; }
export default SuggestionComptesMails;
