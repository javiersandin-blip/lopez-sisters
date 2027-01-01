/** Where the hidden surprises are. Data only, so that it can be tested. */
export type SecretId = 'unicorn' | 'tio' | 'ampolla' | 'ieti' | 'balena' | 'aneguet' | 'bolets' | 'campana' | 'drac' | 'gegants' | 'castellers' | 'minairons';
/** pic: portrait for the album · s: scale */
export interface Secret { id: SecretId; nom: string; pic: string; x: number; y: number; z: number; yaw: number; s: number }
export const SECRETS: readonly Secret[] = [
  { id: 'unicorn', nom: 'L’unicorn', pic: 'uni_cap', x: -61, y: 25.7, z: -96, yaw: 0.6, s: 1 },
  { id: 'tio', nom: 'El tió', pic: 'cagatio', x: -26, y: 9, z: -66, yaw: 0.5, s: 1.15 },
  { id: 'ampolla', nom: 'El missatge', pic: 'ampolla', x: 30, y: 1.6, z: 49, yaw: 0.8, s: 1 },
  { id: 'ieti', nom: 'El ieti', pic: 'ieti', x: 36, y: 28.7, z: -89, yaw: 0, s: 1 },
  { id: 'balena', nom: 'La balena', pic: 'balena', x: -44, y: -0.25, z: 122, yaw: 1.2, s: 1 },
  { id: 'aneguet', nom: 'L’ànec gegant', pic: 'aneguet', x: 57, y: -0.1, z: 125, yaw: -2.4, s: 11 },
  { id: 'bolets', nom: 'El ball dels bolets', pic: 'bolet', x: 17, y: 3.7, z: -26, yaw: 0, s: 0.36 },
  { id: 'campana', nom: 'La campana del volcà', pic: 'campana', x: -188, y: 14.2, z: -61, yaw: 0, s: 1 },
  { id: 'drac', nom: 'El drac de trencadís', pic: 'drac', x: -126.5, y: 4.6, z: 62.6, yaw: Math.PI, s: 1 },
  { id: 'gegants', nom: 'Els gegants', pic: 'gegant', x: -166, y: 3.65, z: 58, yaw: Math.PI, s: 1 },
  { id: 'castellers', nom: 'El castell', pic: 'casteller', x: -172, y: 3.6, z: 20, yaw: 0, s: 1 },
  { id: 'minairons', nom: 'Els minairons', pic: 'minairo', x: -74, y: 11.8, z: -56, yaw: 0.5, s: 1 },
];
