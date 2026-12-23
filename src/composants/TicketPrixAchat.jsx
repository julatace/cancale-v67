// ═══════════════════════════════════════════════════════════════════════════
// « PHOTO DU TICKET » — la feuille (22 déc. 2026, idée validée par Julien)
// Règles : src/ticketPrixAchat.js · lecture : src/ticketLecture.js.
// Ouverte depuis la saisie en série (« Prix d'achat à compléter », que « Coût d'achat · N/M renseigné » ouvre).
// ═══════════════════════════════════════════════════════════════════════════
// Il photographie le ticket ⇒ la photo est lue SUR L'APPAREIL (jamais envoyée, jamais gardée) ⇒ chaque ligne lue
// est une PROPOSITION avec l'article suggéré et « Relier » (SON toucher) ⇒ RIEN n'est écrit avant « Enregistrer ».
// Un lot n'est jamais divisé ; un prix déjà posé n'est jamais remplacé ; un écart de total est dit.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { comparerTotal, suggestionsLigne, ecrituresTicket, texteCentimes } from '../ticketPrixAchat.js';
import { lireTicket } from '../ticketLecture.js';
import '../argent-choix.css';

const eur = (c) => `${texteCentimes(c)}\u00a0€`;
const PROPOSES_MAX = 40;
export const dateCourteTicket = (iso) => {
  if (!iso) return '';
  try { return new Date(iso + 'T12:00:00').toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }); } catch (_) { return iso; }
};
export const sourceTicket = (date) => (date ? tr('tk.source', { date: dateCourteTicket(date) }) : tr('tk.sourceSansDate'));

// `articles` : les articles SANS prix ni achat relié (`articlesSansPrix`) ; `ficheDe(clé)` / `prixDe(fiche)` : la fiche LUE et
// son prix par la règle de l'app ; `onEnregistrer(ecritures)` → { prix, lots, changees } ou null (rien écrit).
export function TicketPrixAchatFeuille({ onClose, onEnregistrer, articles, ficheDe, prixDe, lu, Feuille, Bouton, lire = lireTicket }) {
  const [etape, setEtape] = React.useState('photo');     // photo · lecture · lu · impossible · fait
  const [res, setRes] = React.useState(null);            // { moteur, lecture, raison }
  const [liaisons, setLiaisons] = React.useState({});    // { [n]: [clés] } — SES touchers
  const [choix, setChoix] = React.useState(null);        // la ligne dont la liste d'articles est ouverte
  const [selLot, setSelLot] = React.useState([]);
  const [filtre, setFiltre] = React.useState('');
  const [fait, setFait] = React.useState(null);
  const champ = React.useRef(null);
  const L = res && res.lecture;
  const parCle = React.useMemo(() => new Map((articles || []).map((a) => [a.key, a])), [articles]);
  const pris = React.useMemo(() => new Set(Object.values(liaisons).flat()), [liaisons]);
  const total = L ? comparerTotal(L) : null;

  const choisirPhoto = async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    setEtape('lecture'); setLiaisons({}); setChoix(null); setRes(null);
    let image = f;
    try { if (typeof createImageBitmap === 'function') image = await createImageBitmap(f); } catch (_) { image = f; }
    let r;
    try { r = await lire(image); } catch (_) { r = { moteur: null, lecture: null, raison: 'impossible' }; }
    try { if (image && image !== f && typeof image.close === 'function') image.close(); } catch (_) {}
    setRes(r);
    setEtape(r && r.lecture ? 'lu' : 'impossible');
  };
  const relier = (n, cles) => { setLiaisons((p) => ({ ...p, [n]: cles })); setChoix(null); setSelLot([]); setFiltre(''); };
  const delier = (n) => setLiaisons((p) => { const u = { ...p }; delete u[n]; return u; });
  const ouvrirChoix = (n) => { setChoix(choix === n ? null : n); setSelLot([]); setFiltre(''); };
  const nRelies = Object.values(liaisons).filter((x) => x && x.length).length;
  const enregistrer = () => {
    if (!L || !lu || !nRelies) return;
    const w = ecrituresTicket({ lecture: L, liaisons, ficheDe, prixDe });
    const r = w.ecritures.length ? onEnregistrer(w.ecritures) : { prix: 0, lots: 0, changees: 0 };
    if (r) setFait({ ...r, refus: w.refus.length });
    if (r) setEtape('fait');
  };
  const titreArticle = (a) => (a ? `N°${a.numero}${a.titre ? ' · ' + a.titre : ''}` : '');

  return (
    <Feuille onClose={onClose} titre={tr('tk.titre')} sousTitre={tr('tk.sous')} maxWidth={620} z={2100} data-ticket-feuille={etape} data-ticket-moteur={res && res.moteur ? res.moteur : ''}>
      <div className="vrm-ac-coller vrm-tk">
        {etape === 'photo' || etape === 'impossible' ? (
          <>
            {etape === 'impossible' ? (
              <div className="vrm-tk-impossible" data-ticket-impossible={res ? res.raison || 'impossible' : 'impossible'} role="status">
                <p className="vrm-tk-fort">{tr('tk.impossible')}</p>
                <p className="vrm-ac-note">{tr(res && res.raison === 'rien' ? 'tk.impossible.rien' : res && res.raison === 'delai' ? 'tk.impossible.delai' : 'tk.impossible.ici')}</p>
              </div>
            ) : <p className="vrm-ac-note" data-ticket-garde="">{tr('tk.photoReste')}</p>}
            <input ref={champ} type="file" accept="image/*" capture="environment" className="vrm-tk-champ" data-ticket-fichier="" aria-label={tr('tk.prendre')} onChange={choisirPhoto}/>
          </>
        ) : null}
        {etape === 'lecture' ? <p className="vrm-ac-note" role="status" aria-live="polite" data-ticket-lecture="">{tr('tk.lecture')}</p> : null}
        {etape === 'lu' && L ? (
          <>
            <div className="vrm-tk-entete" data-ticket-magasin={L.magasin || ''} data-ticket-date={L.date || ''}>
              <span className="vrm-ac-titre-ligne">{L.magasin || tr('tk.magasinInconnu')}</span>
              <span className="vrm-ac-sous">{sourceTicket(L.date)}</span>
            </div>
            <div className={'vrm-tk-total' + (total.etat === 'ecart' ? ' is-ecart' : '')} data-ticket-total={total.etat} data-ticket-somme={total.somme == null ? '' : String(total.somme)} data-ticket-total-lu={total.total == null ? '' : String(total.total)} role={total.etat === 'ecart' ? 'alert' : undefined}>
              {total.etat === 'juste' ? tr('tk.total.juste', { total: eur(total.total) })
                : total.etat === 'ecart' ? <><b>{tr('tk.total.ecart')}</b> {tr('tk.total.ecartDetail', { somme: eur(total.somme), total: eur(total.total) })}</>
                : tr('tk.total.sans', { somme: eur(total.somme) })}
            </div>
            {L.illisibles > 0 ? <p className="vrm-ac-note" data-ticket-illisibles={L.illisibles}>{tr('tk.illisibles', { n: L.illisibles })}</p> : null}
            <ul className="vrm-ac-lignes vrm-tk-lignes" data-ticket-lignes={L.lignes.length}>
              {L.lignes.map((l) => {
                const cles = liaisons[l.n] || [];
                const relie = cles.length > 0;
                const autresPris = new Set([...pris].filter((k) => !cles.includes(k)));
                const sug = relie || l.remise || l.lot ? [] : suggestionsLigne({ ligne: l, articles, dateTicket: L.date, pris: autresPris, max: 1 });
                const s0 = sug[0] ? parCle.get(sug[0].key) : null;
                const liste = choix === l.n ? (articles || []).filter((a) => !autresPris.has(a.key) && (!filtre.trim() || (a.numero + ' ' + a.titre).toLowerCase().includes(filtre.trim().toLowerCase()))).slice(0, PROPOSES_MAX) : null;
                return (
                  <li key={l.n} className={'vrm-tk-ligne' + (relie ? ' is-relie' : '')} data-ticket-ligne={l.n} data-ticket-prix={l.centimes} data-ticket-lot={l.lot ? (l.nombre || 'oui') : ''} data-ticket-relie={cles.join(',')} data-ticket-suggere={s0 ? s0.key : ''}>
                    <div className="vrm-tk-haut">
                      <span className="vrm-ac-corps">
                        <span className="vrm-ac-titre">{l.libelle}</span>
                        <span className="vrm-ac-sous">
                          {l.remise ? tr('tk.remise') : l.lot ? (l.nombre ? tr('tk.lot', { n: l.nombre }) : tr('tk.lotSansNombre')) : relie ? sourceTicket(L.date) : tr('tk.proposition')}
                        </span>
                      </span>
                      <span className="vrm-ac-prix">{eur(l.centimes)}</span>
                    </div>
                    {l.remise ? null : relie ? (
                      <div className="vrm-tk-relie" data-ticket-relie-a={cles.join(',')}>
                        <span className="vrm-ac-sous vrm-tk-cible">{l.lot ? tr('tk.relieLot', { n: cles.length }) : tr('tk.relieA', { article: titreArticle(parCle.get(cles[0])) })}</span>
                        <Bouton variante="discret" data-ticket-delier={l.n} onClick={() => delier(l.n)}>{tr('tk.delier')}</Bouton>
                      </div>
                    ) : (
                      <div className="vrm-tk-gestes">
                        {s0 && !l.lot ? <Bouton variante="secondaire" icone="link" data-ticket-relier={l.n} data-ticket-relier-cle={s0.key} onClick={() => relier(l.n, [s0.key])} title={titreArticle(s0)}>{tr('tk.relierN', { numero: s0.numero })}</Bouton> : null}
                        <Bouton variante={s0 && !l.lot ? 'discret' : 'secondaire'} icone={l.lot ? 'link' : 'search'} data-ticket-choisir={l.n} aria-expanded={choix === l.n} onClick={() => ouvrirChoix(l.n)}>{l.lot ? tr('tk.relierLot') : s0 ? tr('tk.autre') : tr('tk.choisir')}</Bouton>
                        {s0 && !l.lot ? <span className="vrm-ac-sous vrm-tk-cible" data-ticket-suggestion-titre="">{s0.titre}</span> : null}
                      </div>
                    )}
                    {liste ? (
                      <div className="vrm-tk-choix" data-ticket-choix={l.n}>
                        <input type="search" className="vrm-tk-filtre" value={filtre} onChange={(e) => setFiltre(e.target.value)} placeholder={tr('tk.filtre')} aria-label={tr('tk.filtre')} data-ticket-filtre=""/>
                        {!liste.length ? <p className="vrm-ac-note" data-ticket-aucun="">{tr('tk.aucunArticle')}</p> : null}
                        <ul className="vrm-tk-articles">
                          {liste.map((a) => l.lot ? (
                            <li key={a.key}>
                              <label className="vrm-ac-case" data-ticket-article={a.key}>
                                <input type="checkbox" checked={selLot.includes(a.key)} onChange={(e) => setSelLot((p) => (e.target.checked ? [...p, a.key] : p.filter((k) => k !== a.key)))}/>
                                <span className="vrm-ac-num">N°{a.numero}</span><span className="vrm-ac-titre">{a.titre}</span>
                              </label>
                            </li>
                          ) : (
                            <li key={a.key}>
                              <Bouton variante="discret" className="vrm-tk-article" data-ticket-article={a.key} onClick={() => relier(l.n, [a.key])}>
                                <span className="vrm-ac-num">N°{a.numero}</span><span className="vrm-ac-titre">{a.titre}</span>
                              </Bouton>
                            </li>
                          ))}
                        </ul>
                        {l.lot ? <Bouton variante="secondaire" icone="check" disabled={!selLot.length} data-ticket-relier-lot={l.n} onClick={() => relier(l.n, selLot)}>{tr('tk.relierLotN', { n: selLot.length })}</Bouton> : null}
                        {l.lot ? <p className="vrm-ac-note">{tr('tk.lotJamaisDivise')}</p> : null}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            {!lu ? <p className="vrm-ac-note" data-ticket-pas-lu="">{tr('ac.coller.pasLu')}</p> : null}
          </>
        ) : null}
        {etape === 'fait' && fait ? (
          <div className="vrm-ac-fait" data-ticket-fait="" data-ticket-ecrits={fait.prix} data-ticket-lots={fait.lots} data-ticket-refus={fait.refus + (fait.changees || 0)}>
            <p className="vrm-ac-affiche">{fait.prix}</p>
            <p className="vrm-ac-libelle">{tr('tk.ecrits', { n: fait.prix })} · {sourceTicket(L && L.date)}</p>
            {fait.lots > 0 ? <p className="vrm-ac-note">{tr('tk.lotsNotes', { n: fait.lots })}</p> : null}
            {fait.refus + (fait.changees || 0) > 0 ? <p className="vrm-ac-note vrm-tk-fort" data-ticket-refus-texte="">{tr('tk.refus', { n: fait.refus + (fait.changees || 0) })}</p> : null}
          </div>
        ) : null}
      </div>
      <div className="vrm-fs-pied vrm-ac-pied">
        {etape === 'photo' || etape === 'impossible'
          ? <>
              {etape === 'impossible' ? <Bouton variante="secondaire" data-ticket-saisir="" onClick={onClose}>{tr('tk.saisir')}</Bouton> : null}
              <Bouton variante="primaire" plein icone="camera" data-ticket-prendre="" onClick={() => { if (champ.current) champ.current.click(); }}>{etape === 'impossible' ? tr('tk.autrePhoto') : tr('tk.prendre')}</Bouton>
            </>
          : etape === 'lu'
            ? <Bouton variante="primaire" plein disabled={!lu || !nRelies} onClick={enregistrer} data-ticket-enregistrer={nRelies}>{nRelies ? tr('tk.enregistrer', { n: nRelies }) : tr('tk.rienRelie')}</Bouton>
            : etape === 'fait' ? <Bouton variante="primaire" plein onClick={onClose} data-ticket-fermer="">{tr('ac.coller.fermer')}</Bouton> : null}
      </div>
    </Feuille>
  );
}
export default TicketPrixAchatFeuille;
