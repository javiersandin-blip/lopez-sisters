/** What the family says in every visit. */
import { SALTS, TOCS, type Familia, type FetPapis, type Papis, type Visita } from './papis.ts';

type Tres = Record<Visita, string>;
export const NOM: Record<Familia, Tres> = {
  papis: { ell: 'el papa', ella: 'la mama', tots: 'els papis' },
  tiets: { ell: 'el tiet', ella: 'la tieta', tots: 'els tiets' },
  avis: { ell: 'l’avi', ella: 'la iaia', tots: 'els avis' },
};
const CRIDA: Record<Familia, Tres> = {
  papis: { ell: 'papa', ella: 'mama', tots: 'papis' },
  tiets: { ell: 'tiet', ella: 'tieta', tots: 'tiets' },
  avis: { ell: 'avi', ella: 'iaia', tots: 'avis' },
};
/** The button that starts each game. */
export const JOC: Record<Familia, { ell: string; ella: string }> = {
  papis: { ell: 'Atrapa el papa', ella: 'Pica paret amb la mama' },
  tiets: { ell: 'Fuig del tiet', ella: 'Salta amb la tieta' },
  avis: { ell: 'Busca el tresor de l’avi', ella: 'Balla amb la iaia' },
};
const PROPOSA = { papis: { ell: 'A que no m’atrapes?', ella: 'Juguem a un, dos, tres, pica paret?' }, tiets: { ell: 'Ara us empaito jo!', ella: 'Saltes amb mi?' }, avis: { ell: 'He amagat un tresor. El busquem?', ella: 'Balles amb mi, bonica?' } };
const REGLES = {
  papis: { ell: 'Toca el papa tres vegades!', ella: 'Camina quan compta i queda’t quieta quan mira' },
  tiets: { ell: 'Corre, que el tiet et vol fer pessigolles!', ella: 'Quan digui «Ara!», salta' },
  avis: { ell: 'Camina: l’avi et dirà fred, tebi o calent!', ella: 'Quan la iaia digui «Ara!», fes un salt de ball' },
};
/** Little lights for each game: fewer when they were seen or caught, never none. */
export function premi(p: Papis): number {
  if (p.qui === 'tots') return 10;
  if (p.familia === 'avis') return p.qui === 'ell' ? 14 : 12;
  if (p.familia === 'papis') return p.qui === 'ell' ? 12 : p.n ? 8 : 15;
  return p.qui === 'ell' ? (p.n ? 10 : 15) : 12;
}
const pica = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The sentence for each event, and how long it stays. */
export function frase(p: Papis, f: FetPapis): [string, number?] | null {
  const { familia, qui, n } = p;
  const nom = NOM[familia][qui];
  const casa = { papis: 'Els papis són a casa', tiets: 'Els tiets són aquí', avis: 'Els avis són a casa' }[familia];
  const sol = qui === 'ella' ? 'ella' : 'ell';
  switch (f) {
    case 'arriba': return [qui === 'tots' ? `Mireu, venen ${nom}!` : `Mireu, ve ${nom}!`, 3000];
    case 'casa': return [`${casa}. Vés a dir-los hola!`, 3200];
    case 'amic': return [PROPOSA[familia][sol], 3200];
    case 'comença': return [REGLES[familia][sol], 3600];
    case 'pillat': return [n === TOCS - 1 ? 'L’has atrapat! Només en falta una' : 'L’has atrapat! Una altra vegada', 1700];
    case 'pessigolles': return ['Pessigolles! Torna a córrer', 2200];
    case 'cansat': return null;
    case 'salt': return n < SALTS ? [`Molt bé! ${n} de ${SALTS}`, 1200] : null;
    case 'fred': return ['Fred, fred…', 1300];
    case 'tebi': return ['Tebi! T’hi acostes', 1300];
    case 'calent': return ['Calent, calent!', 1300];
    case 'vista': return ['T’he vist! No passa res, continua', 1500];
    case 'berenar': return [{ papis: 'Els papis porten berenar!', tiets: 'Els tiets volen una foto. Somriu!', avis: 'Els avis han fet xocolata amb melindros!' }[familia], 2400];
    case 'premi': {
      const l = `${premi(p)} llumetes`;
      if (qui === 'tots') return [familia === 'tiets' ? `Quina foto més maca! ${l} i a córrer` : `Quin berenar més bo! ${l} i a córrer`, 3600];
      if (familia === 'avis') return [qui === 'ell' ? `Has trobat el tresor de l’avi! ${l}` : `Quin ball amb la iaia! ${l}`, 3600];
      if (familia === 'papis') return [qui === 'ell' ? `Has atrapat el papa! ${l}` : n ? `Has arribat a la mama! ${l}` : `Has arribat sense que et veiés! ${l}`, 3600];
      return [qui === 'ell' ? (n ? `El tiet s’ha cansat! ${l}` : `No t’ha atrapat ni un cop! ${l}`) : `Quins salts amb la tieta! ${l}`, 3600];
    }
    case 'adeu': return [`Fins després, ${CRIDA[familia][qui]}!`];
    default: return null;
  }
}
export const abraca = (p: Papis) => `Abraça ${NOM[p.familia][p.qui]}`;
export const titol = (f: Familia, v: Visita) => pica(NOM[f][v]);
