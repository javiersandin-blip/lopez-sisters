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

type Banc = Record<Exclude<Zone, 'placa' | 'andorra' | 'bigues'>, Pregunta[]>;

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
  garrotxa: [
    { q: 'On és la vaca?', o: [img('vaca', 'Vaca'), img('erico', 'Eriçó'), img('colom', 'Colom')], be: 'Muuu! Ens dona la llet!' },
    { q: 'Quin animal té punxes?', o: [img('erico', 'Eriçó'), img('vaca', 'Vaca'), img('conill', 'Conill')], be: 'L’eriçó es fa una bola!' },
    { q: 'De quin color són les fulles a la tardor?', o: [col('#E07F22', 'Taronja'), col('#3FA7E8', 'Blau'), col('#8D6BE0', 'Lila')], be: 'Taronja, groc i vermell!' },
    { q: 'Quin animal fa «bee»?', o: [img('ovella', 'Ovella'), img('senglar', 'Senglar'), img('mussol', 'Mussol')], be: 'Beee! Quina llana més tova!' },
    { q: 'On hi ha dos conills?', o: [n(2, 'conill', 'Dos'), n(4, 'conill', 'Quatre'), n(1, 'conill', 'Un')], be: 'Un i dos!' },
    { q: 'Què sona «ding, dong»?', o: [img('campana', 'Campana'), img('bolet', 'Bolet'), img('banc', 'Banc')], be: 'Ding, dong! La campana!' },
    { q: 'On hi ha quatre bolets?', o: [n(4, 'bolet', 'Quatre'), n(2, 'bolet', 'Dos'), n(5, 'bolet', 'Cinc')], be: 'Un, dos, tres i quatre!' },
    { q: 'Quin animal té les orelles més llargues?', o: [img('conill', 'Conill'), img('granota', 'Granota'), img('marmota', 'Marmota')], be: 'I amb elles ho sent tot!' },
  ],
  barcelona: [
    { q: 'On és el drac?', o: [img('drac', 'Drac'), img('gat', 'Gat'), img('tortuga', 'Tortuga')], be: 'És de trossets de colors!' },
    { q: 'Quin animal vola per la ciutat?', o: [img('colom', 'Colom'), img('vaca', 'Vaca'), img('cranc', 'Cranc')], be: 'El colom busca molletes!' },
    { q: 'On fem gol?', o: [img('porteria', 'Porteria'), img('fanal', 'Fanal'), img('caixa', 'Caixa')], be: 'Goool!' },
    { q: 'Amb què juguem a futbol?', o: [img('pilota', 'Pilota'), img('petxina', 'Petxina'), img('flor', 'Flor')], be: 'Amb una pilota ben rodona!' },
    { q: 'On hi ha tres coloms?', o: [n(3, 'colom', 'Tres'), n(1, 'colom', 'Un'), n(6, 'colom', 'Sis')], be: 'Un, dos i tres!' },
    { q: 'Quina forma té una pilota?', o: [f('cercle', 'Cercle'), f('triangle', 'Triangle'), f('quadrat', 'Quadrat')], be: 'Rodona, i per això rodola!' },
    { q: 'Quina llum ens diu que podem passar?', o: [col('#52C46A', 'Verda'), col('#F0484E', 'Vermella'), col('#3FA7E8', 'Blava')], be: 'Verd: passem, i mirant als dos costats!' },
    { q: 'Quin nombre és més gran?', o: ['8', '3', '5'], be: 'El vuit és el més gran!' },
  ],
  girona: [
    { q: 'Quin instrument té tecles blanques i negres?', o: [img('piano_cua', 'Piano'), img('campana', 'Campana'), img('pilota', 'Pilota')], be: 'El piano! Ves a tocar-lo a la plaça!' },
    { q: 'On és la catedral?', o: [img('catedral', 'Catedral'), img('cabana', 'Cabana'), img('far', 'Far')], be: 'I té moltes escales!' },
    { q: 'De quin color és el pont de ferro?', o: [col('#E8434A', 'Vermell'), col('#3FA7E8', 'Blau'), col('#52C46A', 'Verd')], be: 'Vermell! L’has travessat?' },
    { q: 'Què hi ha als rius?', o: [img('peix', 'Peixos'), img('vaca', 'Vaques'), img('mussol', 'Mussols')], be: 'Els peixos neden pel riu!' },
    { q: 'On hi ha tres flors?', o: [n(3, 'flor', 'Tres'), n(5, 'flor', 'Cinc'), n(1, 'flor', 'Una')], be: 'Una, dues i tres!' },
    { q: 'Quina forma té un graó vist de davant?', o: [f('quadrat', 'Quadrat'), f('cercle', 'Cercle'), f('cor', 'Cor')], be: 'Té els costats ben rectes!' },
    { q: 'Quin animal fa de guardià a Girona?', o: [img('lleona', 'Lleona'), img('conill', 'Conill'), img('cranc', 'Cranc')], be: 'La lleona! Fes-li un petó!' },
    { q: 'Un, dos, tres, quatre… Quin nombre ve després?', o: ['5', '3', '8'], be: 'Cinc! Molt ben comptat!' },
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
  garrotxa: [
    { q: 'Com es diu el forat que hi ha al capdamunt d’un volcà?', o: ['Cràter', 'Cova', 'Delta'], be: 'I alguns cràters avui són prats.' },
    { q: 'Com es diu la roca fosa quan surt del volcà?', o: ['Lava', 'Argila', 'Gel'], be: 'Quan es refreda es torna roca.' },
    { q: 'Com són els volcans de la Garrotxa?', o: ['Adormits', 'De gel', 'Fets per persones'], be: 'Fa milers d’anys que no fan cap erupció.' },
    { q: 'Quina forma solen tenir les columnes de basalt?', o: ['Hexagonal', 'Rodona', 'D’estrella'], be: 'El basalt s’esquerda així quan es refreda.' },
    { q: 'De quin arbre és un bosc que es diu «fageda»?', o: ['Del faig', 'Del pi', 'De la palmera'], be: 'Faig, fageda; roure, roureda.' },
    { q: 'Què menja sobretot una vaca?', o: ['Herba', 'Peix', 'Insectes'], be: 'I la rumia amb molta calma.' },
    { q: 'Què fa l’eriçó quan té por?', o: ['Es fa una bola', 'Puja a un arbre', 'Canvia de color'], be: 'Així només ensenya les punxes.' },
    { q: 'Un globus puja 25 metres cada minut. Quant puja en 4 minuts?', o: ['100 metres', '29 metres', '75 metres'], be: '25 × 4 = 100.' },
    { q: 'Per què puja un globus aerostàtic?', o: ['Perquè l’aire calent pesa menys', 'Perquè té ales', 'Perquè l’estira un ocell'], be: 'Per això porta un cremador.' },
    { q: 'Quina d’aquestes paraules és un adjectiu?', o: ['Frondós', 'Bosc', 'Caminar'], be: 'Un bosc frondós: diu com és.' },
  ],
  barcelona: [
    { q: 'Quin arquitecte va projectar la Sagrada Família tal com la coneixem?', o: ['Antoni Gaudí', 'Pablo Picasso', 'Joan Miró'], be: 'I també el Park Güell.' },
    { q: 'Com es diu l’art de fer dibuixos amb trossos de ceràmica?', o: ['Trencadís', 'Origami', 'Gravat'], be: 'Com el drac i el banc del parc.' },
    { q: 'Entre quins dos rius és Barcelona?', o: ['El Besòs i el Llobregat', 'El Ter i el Fluvià', 'L’Ebre i el Segre'], be: 'I davant té el mar.' },
    { q: 'Com es diu el nen o la nena que corona un castell?', o: ['Enxaneta', 'Capgròs', 'Grallera'], be: 'Fa l’aleta i torna a baixar.' },
    { q: 'Quin dia celebrem Sant Jordi?', o: ['El 23 d’abril', 'L’11 de setembre', 'El 24 de juny'], be: 'El dia dels llibres i les roses.' },
    { q: 'Una entrada val 3,50 €. Quant valen dues entrades?', o: ['7 €', '6,50 €', '7,50 €'], be: '3,50 + 3,50 = 7.' },
    { q: 'Quants minuts dura un partit de futbol, sense comptar el descans?', o: ['90 minuts', '60 minuts', '45 minuts'], be: 'Dues parts de 45.' },
    { q: 'Quina força fa baixar la muntanya russa?', o: ['La gravetat', 'El magnetisme', 'El vent'], be: 'Primer puja amb una cadena i després cau sola.' },
    { q: 'La sínia té 10 cabines i a cada una hi caben 4 persones. Quantes n’hi caben?', o: ['40', '14', '44'], be: '10 × 4 = 40.' },
    { q: 'Quina paraula porta accent?', o: ['Música', 'Cadira', 'Taula'], be: 'Música és esdrúixola.' },
  ],
  girona: [
    { q: 'Com es diu el riu que passa entre les cases de colors de Girona?', o: ['L’Onyar', 'L’Ebre', 'El Segre'], be: 'I a la mateixa ciutat s’ajunta amb el Ter.' },
    { q: 'Què diu la tradició que has de fer a la lleona de Girona?', o: ['Un petó', 'Una cançó', 'Una carrera'], be: 'Per tornar sempre a Girona.' },
    { q: 'Quina empresa va construir el pont de ferro vermell de Girona?', o: ['La de Gustave Eiffel', 'La d’Antoni Gaudí', 'La de Salvador Dalí'], be: 'La mateixa de la torre Eiffel de París.' },
    { q: 'Com es diu la festa en què Girona s’omple de flors?', o: ['Temps de Flors', 'La Patum', 'El Carnaval'], be: 'És al maig.' },
    { q: 'Quantes tecles té un piano normal?', o: ['88', '50', '120'], be: '52 de blanques i 36 de negres.' },
    { q: 'Quina nota ve després de «sol»?', o: ['La', 'Fa', 'Mi'], be: 'Do, re, mi, fa, sol, la, si.' },
    { q: 'Per a què servia una muralla?', o: ['Per defensar la ciutat', 'Per guardar l’aigua', 'Per fer-hi ombra'], be: 'Ara hi passegem per dalt.' },
    { q: 'Una escala té 90 graons. En puges 54. Quants en queden?', o: ['36', '46', '34'], be: '90 − 54 = 36.' },
    { q: 'Com es diu el conjunt de cinc línies on s’escriu la música?', o: ['Pentagrama', 'Hexàgon', 'Partida'], be: '«Penta» vol dir cinc.' },
    { q: 'Quin d’aquests instruments és de vent?', o: ['El clarinet', 'El violí', 'El tambor'], be: 'Sona quan hi bufes.' },
  ],
};
