// Le banc ne porte pas l'extension : « Publier avec l'extension » y est un simple bouton (le vrai : src/BoutonExtension.jsx).
import React from 'react';
import { Bouton } from '../../src/natif/index.js';
export function BoutonExtension({ attrs }) { return <Bouton attrs={attrs}>Publier avec l’extension</Bouton>; }
