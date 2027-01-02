# Auditoria i millores de Lopez Sisters

1 de gener de 2027. Auditoria del codi, correccions ja aplicades, eines instal·lades, comparació de motors i passos següents.

## 1. Resum

- **El joc és ara un híbrid de plataformes, karts i jocs petits.** Té 66 estrelles, 11 amics, 12 secrets, tres circuits i preguntes en català, i es juga amb dits, teclat i ratolí o comandament.
- **Va més lleuger que abans, tot i tenir més coses.** De mitjana fa un 30 % menys de crides de dibuix i un 22 % menys de temps per imatge que la versió auditada.
- **Els models s'han refet amb Blender** i les germanes ocupen menys que les d'abans.
- **Recomanació de tecnologia: continuar amb la web.** Unreal no aporta a l'iPad el que el fa famós i obliga a passar per Xcode i per Apple.
- **Falta provar-lo en un iPad de debò.** Tot el que hi ha aquí s'ha mesurat amb Chrome en un Mac M4, amb la mida i el tacte d'un iPad. Safari, un iPad i un comandament físic no s'han provat.

> Les mesures dels apartats 4 i 5 són de la primera versió publicada. Les d'avui són a l'apartat 10.

## 2. Diagnosi i què s'ha fet

### Rendiment i iPad

| Què passava | Per què importa | Estat |
|---|---|---|
| El regulador de qualitat ignorava les imatges molt lentes i el mode de baix consum | Just quan l'iPad patia, no l'ajudava | Corregit |
| Si iOS retirava la memòria gràfica, la pantalla quedava en blanc | Passa quan es canvia molt d'app | Corregit: avisa i torna sol a la portada, amb la partida desada |
| Es dibuixava a ple ritme en pausa i a 120 Hz | Gasta bateria i escalfa | Corregit |
| 27 KB de memòria brossa per imatge | Provoca petites estrebades | 13 KB |
| Els personatges eren unes trenta peces separades | Trenta crides de dibuix per germana | Una sola malla amb esquelet |
| Reptes i monedes llunyans es dibuixaven sempre | Feina invisible | Corregit |
| Alguns objectes compartien material i obligaven a canviar de programa gràfic a cada imatge | Cost de processador | Corregit, també als karts i als blocs nous |
| La partida no demanava emmagatzematge permanent ni recordava l'últim lloc | Es podia perdre progrés i sempre es tornava a la plaça | Corregit: desa l'última zona visitada |

### Física, càmera i tacte

- **La física pròpia es manté.** En un banc de proves amb els 554 sòlids del món, cada pas costa 0,9 µs. Amb Rapier en costa 55,6 i amb cannon-es, 963,6.
- **Salt:** marge en sortir d'una vora, memòria del botó, altura variable i cop a terra, que obre els blocs.
- **Palanca tàctil:** zona morta rodona, resposta suau al començament i velocitat màxima abans de la vora. Ignora el palmell.
- **Càmera:** segueix amb suavitat i mira una mica endavant. A l'última revisió va sortir un defecte: saltant al costat d'una furgoneta, la jugadora sortia del quadre un 22 % del temps. Ara la càmera puja per sobre de l'obstacle i, a la plaça, la platja i el Pirineu, no en surt mai.

### Accessibilitat per a cada germana

| | Martina | Mireia |
|---|---|---|
| Ajuda | Sempre n'hi ha una mica: fletxes i respostes amb dibuixos | Només si s'encalla |
| Karts | Acceleren sols i carreguen el turbo als revolts | Derrapatge i turbo a mà |
| Preguntes | Formes, colors, comptar i animals | Geografia, natura i càlcul |

L'ajuda s'adapta sola: puja després de dos errors seguits i baixa després de dues estrelles. No ho anuncia mai.

### Contingut i publicació

- Tot el text és en català, i no es fa cap petició a altres llocs.
- El joc s'instal·la a la pantalla d'inici i funciona sense connexió (comprovat amb la versió final).
- Falten les imatges d'arrencada per a cada mida d'iPad: ara, en obrir l'app, es veu un moment un fons llis.

## 3. Plataformes i karts

- **Circuits:** la platja, el circuit de la neu i el dels núvols, amb rampes, plaques de turbo, monedes i punts de control. Tres voltes duren entre 32 i 52 segons.
- **Caixes sorpresa:** turbo d'estrelles, bombolla protectora, imant de monedes i ruixat (aigua o neu segons el circuit).
- **Derrapatge** amb dos nivells de miniturbo.
- **Pujar i baixar:** hi ha karts aparcats al món. S'hi puja amb el botó groc, i la germana seu al darrere.
- **Plataformes:** blocs amb interrogant, plataformes mòbils i el camí del cel com a ruta alternativa.

### Controls

| Acció | iPad | Teclat |
|---|---|---|
| Caminar o conduir | Dit a l'esquerra | WASD o fletxes |
| Saltar o derrapar | Botó gran | Espai |
| Acció, objecte o turbo | Botó groc | E o majúscules |
| Canviar de germana, o baixar del kart | Botó amb la cara | Q o tabulador |
| Mirar | Arrossegar a la dreta | Ratolí |

El joc detecta com s'està jugant, i a *Ajustos* es pot fixar un mode.

## 4. Models refets amb Blender

Tot surt de scripts (`tools/blender/`), executats en segon pla. La tècnica nova fon les peces en una sola superfície suau, com de plastilina, i després la redueix a pocs triangles.

- **Germanes:** cap, orelles i nas d'una peça, cabell amb flocs, mans amb dits, i colzes i genolls que es dobleguen sense tall.
- **Karts:** tres temes, amb planxa de surf, esquís o ales, i seient doble als aparcats.
- **Animals:** els nou amics.
- **Decorat:** arbres, pins, palmeres, roques, núvols, la furgoneta i la casa de l'arbre.

| Fitxer | Abans | Ara |
|---|---|---|
| `personatges.glb` | 174.000 triangles, 543 KB | 141.000 triangles, 503 KB |
| `mon.glb` (ara amb els karts) | 203.000 triangles, 703 KB | 205.000 triangles, 817 KB |

Els pesos són comprimits, tal com es descarreguen.

## 5. Mesures

Chrome sense finestra, Mac M4, 1180 × 820 a doble resolució. Serveixen per comparar versions, no per predir un iPad. «Refet» és el codi corregit, abans d'afegir karts i models.

| Mitjana de nou zones | Auditat | Refet | Final |
|---|---|---|---|
| Crides de dibuix | 216 | 129 | 150 |
| Crides, pitjor vista de cada zona | 312 | 205 | 236 |
| Milers de triangles | 634 | 520 | 566 |
| Temps per imatge (ms) | 2,29 | 1,81 | 1,79 |
| Memòria brossa per imatge (KB) | 27,4 | 1,1 | 12,8 |
| Geometria a la targeta gràfica (MB) | 29,4 | 30,0 | 28,5 |

Els karts i els blocs han tornat a pujar una part de les crides i de la brossa. El temps per imatge no se n'ha ressentit.

### Proves

- 106 proves automàtiques de física, món i karts: totes passen.
- Un robot juga totes les estrelles, les tres curses i els tres jocs de preguntes: tot passa, sense errors de consola.
- Versió final: manifest, icones, joc sense connexió i pèrdua del context gràfic, correctes.
- Captures en format iPad tàctil i en format d'escriptori.

## 6. Eines

| Eina | Decisió | Motiu |
|---|---|---|
| glTF-Transform, meshoptimizer, sharp | Instal·lades | Comprimeixen models i icones i avisen si superen el pressupost |
| stats-gl, lil-gui | Instal·lades | Monitor que s'obre afegint `?perf` a l'adreça. Un joc normal no el carrega |
| Playwright | Instal·lada | El robot de proves |
| Rapier, cannon-es | Descartades | Més lentes aquí, i Rapier afegeix 1,1 MB |
| Howler | Descartada | El so ja es genera amb codi, sense fitxers |
| Draco, KTX2 | Descartades | El descodificador pesa més que l'estalvi, i no hi ha textures |

| Ordre | Què fa |
|---|---|
| `npm run models` | Refà els models amb Blender i els comprimeix |
| `npm run assets` | Diu si els models entren al pressupost |
| `npm run icons` | Refà les icones |
| `npm test`, `npm run e2e` | Proves automàtiques i robot |
| `npm run perf`, `npm run offline` | Rendiment i joc sense connexió |

## 7. Millores creatives

**Ja fetes:** aixafada en aterrar, pols, espurnes, confeti, vibració de càmera (desactivable), ajuda adaptativa, medalles, àlbum d'amics i regals que obren sorpreses.

**Partida nova (1 de gener de 2027):** progrés separat per a cada germana, lectura camp per camp (un valor malmès no s'emporta la resta), còpia automàtica de l'última partida bona, fitxer per desar-la o canviar de dispositiu i marxa enrere després d'esborrar o d'obrir una còpia. La partida antiga es reparteix sencera a totes dues i no s'esborra.

**Proposades, per ordre:**

1. ~~**Fantasma de la millor volta**.~~ Fet.
2. ~~**Vestidor**, per gastar les llumetes.~~ Fet: 8 peces per al cap, 2 ulleres, capa, ales i rastres. Falten els colors de kart.
3. **Preguntes que es juguen:** córrer cap a la resposta o encistellar-la, en lloc de tocar un botó.
4. **Dues jugadores alhora** a pantalla partida, amb dos comandaments. És la més cara: dibuixa el món dues vegades.

## 8. Web, Unreal, Unity o Godot

| | Web (ara) | Unreal 5.8 | Unity 6 | Godot 4 |
|---|---|---|---|---|
| Obrir amb un enllaç a Safari | Sí | No | Sí, amb avisos per a dispositius modestos | Sí, amb un sol fil |
| Instal·lar com a app nativa | No | Sí, amb Xcode | Sí, amb Xcode | Sí, amb Xcode |
| Lumen i Nanite a l'iPad | No | No | No existeixen | No existeixen |
| Cost | 0 | 0 fins a 1 milió de dòlars, després 5 % | 0 per sota de 200.000 dòlars l'any | 0 |
| Com hi pot ajudar Claude | Fa i prova tot el codi | C++ i scripts. Els *blueprints* són binaris i costen més | C#, bé | Molt bé: escenes i codi són text |

El que decideix la qüestió: segons Epic, **Lumen no funciona a iOS ni a iPadOS**, i Nanite surt com a no compatible a la taula de mòbil. A l'iPad, Unreal es veuria amb el mateix tipus d'il·luminació que altres motors.

### Què caldria per fer-ho amb Unreal

1. **Programari:** Epic Games Launcher, Unreal 5.8 i Xcode. Epic demana Xcode 26 com a mínim, en recomana el 26.1.1 i avisa que el 26.4 no és compatible.
2. **En aquest Mac:** Xcode no hi és, i queden 77 GB lliures. Caldria fer lloc abans. No he comprovat si el Xcode recomanat funciona amb el macOS 27.3 instal·lat.
3. **Apple:** amb un compte gratuït, l'app caduca als 7 dies i s'ha de tornar a instal·lar. El programa de pagament val 99 dòlars l'any.
4. **Flux:** Blender exporta els mateixos models, es munta el nivell, es programa el moviment, Xcode signa i s'instal·la per cable o TestFlight.
5. **Què s'aprofita:** models, disseny, textos i preguntes. El codi del joc s'hauria de tornar a escriure.

### Recomanació

Continuar amb la web. Si més endavant es vol una app nativa, el camí curt és embolcallar aquest mateix joc amb Capacitor. Si es vol canviar de motor per aprendre'n, Godot és el que millor encaixa amb un projecte petit fet amb Claude.

Fonts: [Lumen al mòbil](https://dev.epicgames.com/documentation/en-us/unreal-engine/using-lumen-global-illumination-on-mobile-in-unreal-engine), [funcions de mòbil d'Unreal](https://dev.epicgames.com/documentation/unreal-engine/mobile-rendering-features-in-unreal-engine), [requisits de macOS i Xcode](https://dev.epicgames.com/documentation/unreal-engine/macos-development-requirements-for-unreal-engine), [llicència d'Unreal](https://www.unrealengine.com/license), [HTML5 fora d'Unreal](https://forums.unrealengine.com/t/html5-support/1172997), [navegadors de Unity](https://docs.unity3d.com/Manual/webgl-browsercompatibility.html), [Unity Personal](https://unity.com/products/unity-personal), [Godot a la web](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html), [comptes d'Apple](https://developer.apple.com/support/compare-memberships/).

## 9. Passos següents

1. ~~**Publicar-lo** a GitHub Pages.~~ Fet el 31/12/2026: <https://javiersandin-blip.github.io/lopez-sisters/>
2. **Provar-lo a l'iPad** amb `?perf` al final de l'adreça i apuntar imatges per segon a la plaça i en una cursa.
3. **Mirar com hi juguen** quinze minuts cadascuna, sense ajudar-les. On s'encallin és el que cal canviar primer.
4. **Imatges d'arrencada** per a iPad.
5. **Vestidor**.

## 10. Afegit el 31 de desembre de 2026

- **Llocs:** la platja de Calonge, la casa de l'Ametlla, la casa de Llívia per dins i la neu d'Andorra, amb un mapa del món per viatjar-hi.
- **Jocs:** esquí, trineu i boles de neu; paddle surf, barca i castells de sorra; cavall i poni; minigolf; fitxes de colors, memory, acudits i llibre de buscar.
- **Gent i animals:** els papis, els tiets, el gatet, el gosset i el gos salsitxa. La roba canvia segons el lloc.
- **Secrets:** set sorpreses que el mapa no diu, amb la silueta a l'àlbum.

| Mesura d'avui | Valor |
|---|---|
| Crides de dibuix per zona, de mitjana | 119 a 222 |
| Temps de processador per imatge | uns 2 ms (Mac M4) |
| Geometria a la targeta gràfica | 47,5 MB |
| Memòria brossa per imatge | 21 KB |
| Proves automàtiques | 213, totes passen |

## 11. Idees per triar

Surten de mirar com treballen altres jocs. No n'hi ha cap de feta.

| Idea | D'on ve |
|---|---|
| **Poders d'un sol nivell:** un objecte que canvia com et mous només en una prova curta | [Astro Bot](https://www.techradar.com/gaming/astro-bot-review) |
| **Moltes idees petites:** proves d'un minut, i es queda la que fa riure | [L'equip d'Astro Bot](https://blog.playstation.com/2024/09/09/astro-bot-how-team-asobi-created-a-unified-vision-for-fun/) |
| **Una plaça que creix:** cada amic trobat hi fa alguna cosa i ajuda a obrir racons | [La base d'Astro Bot](https://www.powerpyx.com/astro-bot-crash-site-hub-area-bots-puzzle-pieces-locations/) |
| **Dibuixos amb pistes:** un quadre ensenya un lloc, i allà hi ha un tresor | [Mario Odyssey](https://www.mariowiki.com/Hint_Art) |
| **Flors meravella:** en tocar-ne una, el lloc canvia del tot durant mig minut | [Mario Wonder](https://www.nintendo.com/sg/interview/aqmx/03.html) |
| **Dues jugadores alhora** a la mateixa pantalla, sense que cap es quedi enrere | [Figment 2](https://gamedeveloper.com/design/deep-dive-how-one-design-decision-totally-reinvented-co-op-in-figment-2) |

## Zones noves, música i animals (1 de gener de 2027)

- **Dues zones més a ponent:** la Garrotxa i Barcelona, amb 19 estrelles, 2 amics i 5 secrets. El món fa 384 × 256 m.
- **Parc d'atraccions a Barcelona:** autos de xoc, un avió vermell, miralls i teatrets, a més de la fira que ja hi havia.
- **La Garrotxa per passejar:** bicis, cavall i poni, una ruta per la fageda, la volta al volcà, cinc cartells d'exploradores i un parc d'aventures amb tirolines, corda fluixa i circuit.
- **El golden dels tiets:** ve i marxa amb ells, i es deixa acariciar.
- **Mascotes encallades:** de vegades una mascota apareixia en un lloc d'on no podia sortir (3 de cada 1.500 visites). Ara torna a aparèixer més a prop: 0 de 12.000.
- **Fitxes de colors:** cada toc tornava a obrir tot el tauler i parpellejava. Ara les fitxes s'arrosseguen o es toquen, i el joc explica per què una jugada no val.
- **Música:** onze cançons escrites per al joc (set zones, fira, curses, cavalls i taula), amb el volum mesurat i igualat. No s'ha pogut escoltar durant el desenvolupament: només s'ha analitzat.
- **Dibuix:** el que és petit i lluny ja no es dibuixa, ni els animals que no es veuen.

| Mesura, mitjana d'una volta de càmera | Resultat |
| --- | --- |
| Crides de dibuix, segons la zona | de 124 a 320 |
| Pitjor vista | 476 (el port) |
| Geometria a la targeta gràfica | 57,7 MB |
| Memòria brossa per imatge | 41 KB |
| Proves automàtiques | 291, totes passen |

Les mesures són d'aquest ordinador, no d'un iPad.

## Girona, els avis, el fons del mar i els caramels (gener de 2027)

- **Fitxes de colors:** revisada tota la dinàmica de la partida i corregida. Les regles tenen proves pròpies.
- **Dues zones més:** Girona i Bigues i Riells, amb la casa dels avis, l'hort, les gallines, el telescopi i el quadre.
- **Música amb les mans i els peus:** un piano de cua amb set cançons, una taula de ritmes i les escales de la catedral.
- **A volar:** aeròdrom a Girona, volta a Catalunya amb avioneta, paquets amb helicòpter, ala delta des d’Andorra i vol lliure amb tots tres. De passada s’ha corregit la gorra de neu, que sortia gegant perquè es perdia la mida que porta del fitxer, i el gatet, que de vegades no arribava a petar cap bombolla.
- **Busseig:** una badia apart, amb fons, superfície vista des de sota, llum de les onades, bancs de peixos i un vaixell enfonsat. Tres jocs: perles, fotos i el peix daurat.
- **Caramels:** cinc poders d'uns segons, a totes les zones i sempre en llocs on s'arriba a peu. S'acaben en pujar a un kart, en començar una cursa o en entrar en un joc, perquè no alterin cap rècord.
- **Mapa:** té la forma de Catalunya i cada lloc hi surt a prop d'on és. El món per on es camina manté la seva distribució.
- **Moviments i superfícies:** inclinació en girar i en frenar, relliscada, pes en aterrar, herba que s'ajup, arbres que es poden sacsejar i textures de fusta, pedra, sorra i herba.
- **Acampada:** nit, foguera amb llum pròpia (sense llums de motor, que obligarien a recompilar materials), núvols de sucre, set constel·lacions calculades amb les coordenades reals dels estels i una nit a la tenda. Qui marxa del campament de nit continua de nit, i es fa de dia quan toca.
- **Escola:** edifici amb aula, pati i cinc amics inventats, amb fet i amagar, corda llarga i xarranca, amb nivells diferents per a cada germana.
- **Cases:** la dels avis i la de l'Ametlla, refetes a partir de com són.

Queda per comprovar en un iPad de debò i amb Safari. La música i els efectes només s'han analitzat, no s'han pogut escoltar.
