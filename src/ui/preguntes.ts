/** Quiz questions in Catalan. The first option is always the right one; the game shuffles them. */
import type { Zone } from '../worlds/terrain.ts';

export type Opcio =
  | string
  | { img: string; t: string }
  | { color: string; t: string }
  | { forma: 'cercle' | 'quadrat' | 'triangle' | 'estrella' | 'cor'; t: string }
  | { n: number; img: string; t: string };
export interface Pregunta { q: string; o: [Opcio, Opcio, Opcio]; be: string }

const img = (i: string, t: string): Opcio => ({ img: i, t });
const col = (color: string, t: string): Opcio => ({ color, t });
const f = (forma: 'cercle' | 'quadrat' | 'triangle' | 'estrella' | 'cor', t: string): Opcio => ({ forma, t });
const n = (k: number, i: string, t: string): Opcio => ({ n: k, img: i, t });

type Banc = Record<Exclude<Zone, 'placa' | 'andorra'>, Pregunta[]>;

/** Five-year-olds: read aloud, answered with pictures. */
export const MARTINA: Banc = {
  platja: [
    { q: 'Quin és el cranc?', o: [img('cranc', 'Cranc'), img('tortuga', 'Tortuga'), img('gavina', 'Gavina')], be: 'Sí, camina de costat!' },
    { q: 'On és la palmera?', o: [img('palmera', 'Palmera'), img('pi', 'Pi'), img('bolet', 'Bolet')], be: 'Fa molta ombra a la platja!' },
    { q: 'On hi ha tres petxines?', o: [n(3, 'petxina', 'Tres'), n(1, 'petxina', 'Una'), n(5, 'petxina', 'Cinc')], be: 'Una, dues i tres!' },
    { q: 'De quin color és la sorra?', o: [col('#F3D59A', 'Groga'), col('#3FA7E8', 'Blava'), col('#52C46A', 'Verda')], be: 'Groga com el sol!' },
    { q: 'Quina forma és rodona?', o: [f('cercle', 'Cercle'), f('quadrat', 'Quadrat'), f('triangle', 'Triangle')], be: 'El cercle, com una pilota!' },
    { q: 'Quin animal sap volar?', o: [img('gavina', 'Gavina'), img('cranc', 'Cranc'), img('tortuga', 'Tortuga')], be: 'La gavina vola sobre el mar!' },
    { q: 'Amb què anem pel mar?', o: [img('barca', 'Barca'), img('cabana', 'Cabana'), img('banc', 'Banc')], be: 'Tots a la barca!' },
    { q: 'Què ens tapa del sol a la platja?', o: [img('parasol', 'Para-sol'), img('pilota', 'Pilota'), img('castell', 'Castell')], be: 'A l’ombra s’hi està bé!' },
  ],
  pirineu: [
    { q: 'On és la marmota?', o: [img('marmota', 'Marmota'), img('gat', 'Gat'), img('mussol', 'Mussol')], be: 'Li agrada molt dormir!' },
    { q: 'Quin animal fa «miau»?', o: [img('gat', 'Gat'), img('isard', 'Isard'), img('granota', 'Granota')], be: 'Miau!' },
    { q: 'De quin color és la neu?', o: [col('#FFFFFF', 'Blanca'), col('#E8434A', 'Vermella'), col('#8D6BE0', 'Lila')], be: 'Blanca i ben freda!' },
    { q: 'On hi ha quatre flors?', o: [n(4, 'flor', 'Quatre'), n(2, 'flor', 'Dues'), n(6, 'flor', 'Sis')], be: 'Una, dues, tres i quatre!' },
    { q: 'Quina és la caseta de fusta?', o: [img('cabana', 'Cabana'), img('far', 'Far'), img('castell', 'Castell')], be: 'Quina caseta més bonica!' },
    { q: 'Quina forma té tres costats?', o: [f('triangle', 'Triangle'), f('cercle', 'Cercle'), f('quadrat', 'Quadrat')], be: 'El triangle, com una muntanya!' },
    { q: 'Quin d’aquests és un arbre?', o: [img('pi', 'Pi'), img('caixa', 'Caixa'), img('fanal', 'Fanal')], be: 'És un pi!' },
    { q: 'Quin animal té els ulls molt grossos i surt de nit?', o: [img('mussol', 'Mussol'), img('gavina', 'Gavina'), img('cranc', 'Cranc')], be: 'Uh, uh! El mussol!' },
  ],
  illes: [
    { q: 'Quin animal fa «croac»?', o: [img('granota', 'Granota'), img('lloro', 'Lloro'), img('marmota', 'Marmota')], be: 'Croac, croac!' },
    { q: 'On és el lloro?', o: [img('lloro', 'Lloro'), img('mussol', 'Mussol'), img('gavina', 'Gavina')], be: 'Té moltes plomes de colors!' },
    { q: 'Amb què anem de viatge?', o: [img('furgoneta', 'Furgoneta'), img('totem', 'Tòtem'), img('bolet', 'Bolet')], be: 'Tots a la furgoneta!' },
    { q: 'De quin color és el cel quan fa sol?', o: [col('#3FA7E8', 'Blau'), col('#52C46A', 'Verd'), col('#8A5A34', 'Marró')], be: 'Blau, blau!' },
    { q: 'On hi ha cinc estrelles?', o: [n(5, 'estrella', 'Cinc'), n(3, 'estrella', 'Tres'), n(2, 'estrella', 'Dues')], be: 'Una per a cada dit de la mà!' },
    { q: 'On és el cor?', o: [f('cor', 'Cor'), f('estrella', 'Estrella'), f('quadrat', 'Quadrat')], be: 'Un cor per a tu!' },
    { q: 'Què vola pel cel?', o: [img('globus', 'Globus'), img('tanca', 'Tanca'), img('banc', 'Banc')], be: 'Amunt, amunt!' },
    { q: 'Un, dos, tres… Quin nombre ve després?', o: ['4', '2', '7'], be: 'Quatre! Molt ben comptat!' },
  ],
};

/** Ten-year-olds. */
export const MIREIA: Banc = {
  platja: [
    { q: 'Quin mar banya la costa catalana?', o: ['El Mediterrani', 'El Cantàbric', 'El Bàltic'], be: 'El Mediterrani, que vol dir «entre terres».' },
    { q: 'Quants braços té un pop?', o: ['Vuit', 'Sis', 'Dotze'], be: 'Vuit, i plens de ventoses.' },
    { q: 'Per què és salada l’aigua del mar?', o: ['Perquè els rius hi porten sals de les roques', 'Perquè hi viuen molts peixos', 'Perquè hi toca el sol'], be: 'Fa milions d’anys que els rius n’hi porten.' },
    { q: 'Quin d’aquests animals és un mamífer?', o: ['El dofí', 'El tauró', 'La medusa'], be: 'El dofí respira aire i alleta les cries.' },
    { q: 'Com es diu la costa que va de Blanes a Portbou?', o: ['Costa Brava', 'Costa Daurada', 'Costa del Sol'], be: 'La Costa Brava, plena de cales.' },
    { q: 'Per a què serveix un far?', o: ['Per guiar els vaixells de nit', 'Per escalfar la platja', 'Per mesurar les onades'], be: 'Cada far fa una llum diferent.' },
    { q: 'Quina d’aquestes illes és a les Balears?', o: ['Formentera', 'Sicília', 'Tenerife'], be: 'Formentera, la més petita de les quatre grans.' },
    { q: 'Una barca fa 12 km cada hora. Quants en fa en 3 hores?', o: ['36 km', '15 km', '24 km'], be: '12 × 3 = 36.' },
    { q: 'Quin és el plural de «peix»?', o: ['Peixos', 'Peixs', 'Peixes'], be: 'Un peix, molts peixos.' },
    { q: 'Què provoca sobretot les marees?', o: ['La Lluna', 'El vent', 'Els vaixells'], be: 'La Lluna atrau l’aigua del mar.' },
  ],
  pirineu: [
    { q: 'Quin animal és típic del Pirineu?', o: ['L’isard', 'El lleó', 'El cangur'], be: 'Salta per les roques sense relliscar.' },
    { q: 'Quin és el cim més alt de Catalunya?', o: ['La Pica d’Estats', 'El Pedraforca', 'El Puigmal'], be: 'Fa més de 3.100 metres.' },
    { q: 'Quin país petit hi ha enmig dels Pirineus?', o: ['Andorra', 'Mònaco', 'Malta'], be: 'I la llengua oficial és el català.' },
    { q: 'Quin d’aquests animals hiberna?', o: ['La marmota', 'L’isard', 'L’àguila'], be: 'Dorm uns sis mesos dins del cau.' },
    { q: 'A quina temperatura es glaça l’aigua?', o: ['A 0 graus', 'A 10 graus', 'A 100 graus'], be: 'I a 100 graus bull.' },
    { q: 'Un refugi té 8 lliteres de 2 llits. Quanta gent hi pot dormir?', o: ['16 persones', '10 persones', '18 persones'], be: '8 × 2 = 16.' },
    { q: 'Què necessiten les plantes per fer la fotosíntesi?', o: ['Llum, aigua i diòxid de carboni', 'Sal, sorra i vent', 'Neu i foscor'], be: 'I fabriquen oxigen!' },
    { q: 'Quina paraula és el contrari de «pujar»?', o: ['Baixar', 'Enfilar', 'Saltar'], be: 'Pujar i baixar són antònims.' },
    { q: 'En quina estació cauen les fulles dels roures i els faigs?', o: ['A la tardor', 'A l’estiu', 'A la primavera'], be: 'Com les fulles del prat de la cabana.' },
    { q: 'Quant és la meitat de 90?', o: ['45', '40', '35'], be: '45 + 45 = 90.' },
    { q: 'Quina d’aquestes roques surt d’un volcà?', o: ['El basalt', 'El guix', 'La calcària'], be: 'A la Garrotxa n’hi ha molt.' },
  ],
  illes: [
    { q: 'Quin és l’oceà més gran?', o: ['El Pacífic', 'L’Atlàntic', 'L’Índic'], be: 'Ocupa gairebé un terç de la Terra.' },
    { q: 'En quin continent és Egipte?', o: ['A l’Àfrica', 'A Oceania', 'A Amèrica'], be: 'I hi passa el riu Nil.' },
    { q: 'Quants graus té un angle recte?', o: ['90', '45', '180'], be: 'Com la cantonada d’un full.' },
    { q: 'Quin planeta és el més proper al Sol?', o: ['Mercuri', 'Mart', 'Saturn'], be: 'Un any a Mercuri dura 88 dies.' },
    { q: 'Quin estri assenyala el nord?', o: ['La brúixola', 'El termòmetre', 'El regle'], be: 'Imprescindible per a les exploradores.' },
    { q: 'L’avió surt a les 10.30 i triga 2 hores i 15 minuts. A quina hora arriba?', o: ['A les 12.45', 'A les 12.30', 'A les 13.15'], be: 'Bon viatge!' },
    { q: 'En quina ciutat hi ha el Coliseu?', o: ['A Roma', 'A Atenes', 'A París'], be: 'Té gairebé dos mil anys.' },
    { q: 'Quant fan 7 × 8?', o: ['56', '54', '63'], be: '5, 6, 7, 8: 56 = 7 × 8!' },
    { q: 'Quina d’aquestes paraules és un verb?', o: ['Saltar', 'Alt', 'Taula'], be: 'Saltar és una acció.' },
    { q: 'Quants costats té un hexàgon?', o: ['Sis', 'Cinc', 'Vuit'], be: 'Com les cel·les de les abelles.' },
  ],
};
