// ── src/ebay/ReponsesRapidesEbay.jsx — LES RÉPONSES RAPIDES DE VINTED SUR UNE QUESTION eBAY (22 déc., ebay-plus-22dec) ──
// Julien : « réponses rapides pour les questions qui reviennent (mesures, envoi groupé) : réutilise celles de Vinted, pour
// avoir les mêmes gestes sur chaque site ». La MÊME règle (src/reponsesRapides.js, mots-clés, sans IA) et SES modèles
// (`vrm_reponses_rapides`), comme Leboncoin et Vestiaire. Un toucher REMPLIT le champ ; il envoie par SON « Envoyer ».
import React from 'react';
import { load } from '../App.jsx';
import ReponsesRapidesApp from '../ReponsesRapidesApp.jsx';

export default function ReponsesRapidesEbay({ question = '', reponses = [], acheteur = '', article = '', onChoisir }) {
  const messages = [{ deMoi: false, texte: String(question || '') }, ...(Array.isArray(reponses) ? reponses : []).map((t) => ({ deMoi: true, texte: String(t || '') }))];
  return <ReponsesRapidesApp puces site="ebay" messages={messages} vars={{ pseudo: acheteur || '', article: article || '', taille: '', prix: null, prix_mini: null }} reglage={load('vrm_reponses_rapides', null)} onChoisir={onChoisir}/>;
}
