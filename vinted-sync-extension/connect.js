'use strict';
const byId = id => document.getElementById(id);
const app = 'https://vrm.center/';
const login = 'popup.html?mode=onglet';
const platforms = [
  ['vinted', 'Vinted', 'https://www.vinted.fr/'],
  ['leboncoin', 'Leboncoin', 'https://www.leboncoin.fr/compte/part/mes-annonces'],
  ['vestiaire', 'Vestiaire Collective', 'https://fr.vestiairecollective.com/']
];
function row(group, name, info, href) {
  const item = document.createElement(href ? 'a' : 'div');
  item.className = 'row';
  const label = document.createElement('span');
  const title = document.createElement('b');
  title.textContent = name;
  const detail = document.createElement('small');
  detail.textContent = info;
  label.append(title,detail);
  item.append(label);
  if (href) {
    item.href = href;
    item.target = '_blank';
    item.rel = 'noopener noreferrer';
    const arrow = document.createElement('i');
    arrow.setAttribute('aria-hidden','true');
    item.append(arrow);
  }
  byId(group).append(item);
}
function display(state) {
  const link = state?.ok ? state.lien : null;
  const ready = link?.etat === 'connecte';
  const sites = ready && Array.isArray(state.sites) ? state.sites : [];
  const found = key => sites.find(s => s.site === key);
  const known = platforms.filter(([key]) => found(key)?.compte?.id && !found(key).deux);
  const conflict = sites.some(s => s.deux);
  const states = {
    deconnecte: ['Relie VRM', 'Connecte-toi à ton espace VRM pour commencer.', 'Se connecter à VRM', login],
    expiree: ['Session expirée', 'Reconnecte-toi pour reprendre les échanges.', 'Se reconnecter', login],
    pause: ['En pause', 'Vérifie les réglages de l’extension.', 'Voir la connexion', login],
    renouvellement: ['Reconnexion…', 'La session VRM se renouvelle. Réessaie dans un instant.'],
    connecte: conflict ? ['Compte à vérifier', 'Plusieurs comptes ont été repérés sur le même site. Vérifie le profil actif.', 'Vérifier dans VRM', app]
      : link?.refus ? ['Envoi refusé', 'Le dernier transfert a échoué. Vérifie ta connexion VRM.', 'Vérifier ma connexion', login]
      : known.length ? ['VRM est connecté', 'Vérifie les profils détectés ci-dessous avant de continuer.', 'Ouvrir VRM', app]
      : ['Ouvre ton site', 'Choisis un site ci-dessous et connecte-toi sur sa page officielle. Reviens ici pour vérifier le résultat.']
  };
  const [title,hint,cta,url] = Object.hasOwn(states,link?.etat) ? states[link.etat] : ['État indisponible', 'Actualise pour vérifier la connexion.'];
  byId('title').textContent = title;
  byId('hint').textContent = hint;
  for (const id of ['sites','sync','action']) byId(id).replaceChildren();
  if (url) {
    const a = document.createElement('a');
    Object.assign(a,{id:'next',href:url,target:'_blank',rel:'noopener noreferrer',textContent:cta});
    byId('action').append(a);
  }
  row('sites','VRM',ready ? link.email || 'Connecté' : title,login);
  if (ready) for (const [key,label,href] of platforms) {
    const s = found(key);
    row('sites',label,s?.deux ? 'Plusieurs comptes détectés' : s?.compte?.id ? 'Profil détecté · ' + (s.compte.nom || s.compte.id) : s?.onglets == null ? 'État inconnu' : s.onglets ? 'Compte non identifié' : 'Ouvrir le site',href);
  }
  const last = link?.dernierEnvoi;
  row('sync','Dernier envoi accepté · tous sites',ready && Number.isFinite(last) && last > 0 && last <= Date.now() ? new Date(last).toLocaleString('fr-FR') : 'Non confirmé');
  if (ready && Number.isInteger(link.attente?.captures) && link.attente.captures >= 0)
    row('sync','Captures en attente',String(link.attente.captures));
  byId('time').textContent = 'Vérification à ' + new Date().toLocaleTimeString('fr-FR');
}
function refresh() {
  const button = byId('check');
  if (button.disabled) return;
  button.disabled = true;
  button.textContent = 'Lecture…';
  let done = false;
  function finish(state) {
    if (done) return;
    done = true;
    clearTimeout(timer);
    button.disabled = false;
    button.textContent = 'Actualiser';
    display(state);
  }
  const timer = setTimeout(() => finish(null),7000);
  try {
    chrome.runtime.sendMessage({from:'cancale-popup',action:'accueilEtat'}, state => finish(chrome.runtime.lastError ? null : state));
  } catch { finish(null); }
}
byId('check').onclick = refresh;
window.addEventListener('focus',refresh);
refresh();
