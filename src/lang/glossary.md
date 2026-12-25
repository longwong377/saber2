# Words of Wolfnote, for whoever writes another language

## How to write one

1. `node tools/words.mjs --list > words.txt` prints every English string with a number, under the file it is from.
2. Write `src/lang/de.js` like `fr.js`: `opts` at the top, then one object, English on the left, yours on the right. Or write lines `number|translation` and run `node tools/words.mjs --merge de FILE`. Parts are fine. Numbers move when the English changes, so merge soon.
3. Add `de: 'Deutsch'` to `LANGS` in `src/lang.js`. Nothing else needs a change.
4. `node tools/words.mjs --check de` says what is missing. `npm test` asks the same.
5. Play it: `?lang=de&words`. A text without a translation is written to the console and kept in `WORDS`.

## What may stand in a translation

- `{0}`: what was in that slot, already translated if there is a word for it. Every slot of the English must be used, in any order.
- `{0|echo|echoes}`: the word for the number in slot 0, one form for each plural of your language, in the order zero, one, two, few, many, other (only those your language has).
- `{^0}` with a capital, `{_0}` without.
- `{de 0}`: any small word before the number of a slot goes to `opts.join(word, x)` of your file, for articles and cases that melt together.
- `opts.tidy(s)` is run once on every translation (quotes, spaces). `opts.colon` is what a colon looks like. `opts.fix(s)` is run on a filled pattern.
- CAPITALS and lower case are found by themselves. Write `SET OUT` only if the list has it.
- The game sometimes shows one sentence of a longer line alone. Keep as many sentences as the English where you can.
- `\n` stays where it is.

## Voice

Plain, short, a little wry. Small words. Nobody explains the joke. Full stops, few commas, no exclamation marks except for the cook and the trader. The game says "you" to one person, as a friend would. Do not make it grander than it is. If a line is funny because it is short, keep it short. Do not say more than the English says.

Buttons and signs have little room. Up to a fifth longer than English is safe.

## People

- **Marrow**, the cook. Warm, loud, says more than he meant to. His daughter **Issa** went away. (fr Moelle, de Mark)
- **Tolla**, the smith. A woman. Short, rude, kind by accident.
- **Penny-for-it**, the trader. Talks in prices. (fr Trois-Sous, de Groschen)
- **Auntie**, who mends. Dry, tired, tender. (fr Tantine, de Tantchen)
- **Haro**, the old master. One arm. Says half of a thing.
- **Oren**, the Conductor. Very polite. Once his name is known he lives at the Camp.
- Brede, Tam Oddy, Edric, Nell and Una, Liss: friends of Haro who became the giants. Names stay.

## Names

| English | What it is | French | German |
|---|---|---|---|
| Wolfnote | the game. Stays in every language | Wolfnote | Wolfnote |
| the Quiet | the silence that took all sound | le Silence | die Stille |
| the Mute | the enemy, those without a voice | les Muets | die Stummen |
| the Hollow | rivals who sold their voice, once wolf-sworn | les Creux | die Hohlen, einer der Hohlen |
| the Unsung | the last form of the Conductor | le Sans-Chant | das Unbesungene |
| the Conductor | conducts an orchestra, not a train | le Maestro | der Dirigent |
| wolf-sworn | the order you belong to, sworn to a wolf | juré du loup | Wolfsgeschworene |
| the Camp | home between hunts | le Camp | das Lager |
| the Long Hunt, hunt, field | ten fields in a row; one battle | la Longue Chasse, chasse, champ | die Lange Jagd, Jagd, Feld |
| winter | how hard a hunt is | hiver | Winter |
| verse | a power you learn. A verse of a song | couplet | Strophe |
| note, bar | the places in your song, three notes to a bar | note, mesure | Note, Takt |
| howl | ends the song, everything at once | hurlement | Geheul, heulen |
| Harmony | the song you are building | Harmonie | Harmonie |
| breath | what guarding and voices cost | souffle | Atem |
| echoes | the money | échos | Echos |
| pack, beasts, call | who fights with you | meute, bêtes, appel | Rudel, Tiere, Ruf |
| relic, vow | what you wear; what you swear | relique, vœu | Relikt, Schwur |
| parry, returned shot, dash | | parade, tir renvoyé, élan | Parade (parieren), zurückgeschickter Schuss, Spurt |
| stagger, reeling | | ébranlé | taumeln |
| the Rope, the Stones | games at the Camp | la Corde, les Pierres | das Seil, die Steine |

Blades: the Fang (one hand) le Croc, the Twins les Jumelles, the Longjaw (two ends) la Longue-Gueule, the Maul (heavy) la Masse, Open Hand Main ouverte.

Voices: Shout Cri, Draw Attraction, Thunder Tonnerre, Stillness Suspens, Shell Coquille, Corkscrew Torsade, Mend Soin, Listen Écoute, Held Breath Souffle retenu, Old Word Vieux mot, Unmake Défaire, Outcry Clameur, Choir Chœur, Echo Écho, Live Wire Fil à vif.

Kinds of verse: Stone Pierre, Wind Vent, Edge Fil, Voice Voix, Wolf Loup, Sign Signe, Oath Serment, Vow Vœu.

Lands: Saffron Reach l'Étendue de safran, Glasswake Sillage-de-Verre, the Ashen Choir le Chœur de cendre, Hollow Firs les Sapins creux, the Drowned Nave la Nef noyée, the Lent City (lent, borrowed) la Cité prêtée, Redthroat Gorge-Rouge, Lantern Fen le Marais aux lanternes, the Long Rest le Long Repos, the Thousand Steps les Mille Marches, Last Harvest Dernière Moisson, the Breakers (waves) les Brisants.

Giants: the Carillon (walks on bells) le Carillon, the Long Bore (a worm that drills) la Longue Vrille, the Buried King le Roi enseveli, the Walking Organ l'Orgue qui marche, the Moth Queen la Reine des phalènes.

How well you fought: Whisper Chuchotis, Murmur Murmure, Chorus Chœur, Howl Hurlement.

The foes are named for what they do: see `foes.js` in the list. Needler Piqueur, Husk Cosse, Lancer Lancier, Bulwark Rempart, Cantor Chantre, Kite Cerf-volant, Tollman Sonneur, Headsman Bourreau.

## Spanish

Neutral Spanish, for Spain and Latin America alike: "tú", never vosotros, no slang from one place. The player has no gender: "te cansaste", not "estás cansado". "leal", "quien" and "alguien" help. `fr` above explains the words; these are the Spanish ones.

| English | Spanish |
|---|---|
| Wolfnote | Wolfnote |
| the Quiet | el Silencio |
| the Mute | los Mudos |
| the Hollow | los Huecos |
| the Unsung | el Sin Canto |
| the Conductor | el Director |
| wolf-sworn | leal al lobo |
| the Camp | el Campamento |
| the Long Hunt, hunt, field | la Larga Cacería, cacería, campo |
| winter | invierno |
| verse, note, bar | estrofa, nota, compás |
| howl, Harmony | aullido, Armonía |
| breath, echoes | aliento, ecos |
| pack, beasts, call | manada, bestias, llamada |
| relic, vow | reliquia, voto |
| parry, returned shot, dash | desvío, disparo devuelto, impulso |
| stagger, reeling | tambalearse |
| the Rope, the Stones | la Cuerda, las Piedras |

People: Marrow Tuétano, Penny-for-it Dosreales, Auntie Tía. Tolla, Haro, Oren, Issa and the rest stay.

Blades: the Fang el Colmillo, the Twins las Gemelas, the Longjaw la Quijada, the Maul la Maza, Open Hand Mano Abierta.

Voices: Shout Grito, Draw Tirón, Thunder Trueno, Stillness Quietud, Shell Coraza, Corkscrew Tirabuzón, Mend Remiendo, Listen Escucha, Held Breath Aliento contenido, Old Word Vieja palabra, Unmake Deshacer, Outcry Clamor, Choir Coro, Echo Eco, Live Wire Hilo vivo.

Kinds of verse: Stone Piedra, Wind Viento, Edge Filo, Voice Voz, Wolf Lobo, Sign Signo, Oath Juramento, Vow Voto.

Lands: Saffron Reach El Confín de Azafrán, Glasswake La Estela de Cristal, the Ashen Choir El Coro de Ceniza, Hollow Firs Los Abetos Huecos, the Drowned Nave La Nave Anegada, the Lent City La Ciudad Prestada, Redthroat Gargantarroja, Lantern Fen La Ciénaga de Faroles, the Long Rest El Largo Descanso, the Thousand Steps Los Mil Escalones, Last Harvest La Última Cosecha, the Breakers Los Rompientes.

Giants: the Carillon el Carillón, the Long Bore la Gran Barrena, the Buried King el Rey Enterrado, the Walking Organ el Órgano Andante, the Moth Queen la Reina Polilla.

How well you fought: Whisper Susurro, Murmur Murmullo, Chorus Coro, Howl Aullido.

Foes: Needler Punzador, Husk Cáscara, Lancer Lancero, Bulwark Baluarte, Cantor Cantor, Kite Cometa, Tollman Campanero, Headsman Verdugo.


## German names

The player is "du". Articles and cases come from `opts.join` in `de.js`: `{der 0}`, `{den 0}`, `{dem 0}`, `{von 0}`, `{zu 0}`, `{in 0}`, `{ein 0}`; `{~0}` gives a noun its capital back. A new foe, land or giant needs its gender in the lists at the top of that file.

Blades: der Reißzahn, die Zwillinge, das Langmaul, der Spalter, die offene Hand.

Voices: Schrei, Sog, Donner, Stillstand, Schale, Schraube, Flicken, Lauschen, Atem anhalten, Altes Wort, Zerlegen, Aufschrei, Chor, Echo, Unter Strom.

Kinds of verse: Stein, Wind, Schneide, Stimme, Wolf, Sturm, Zeichen, Eid, Schwur.

Lands: Safranweite, Glaswoge, der Aschenchor, die Hohlen Tannen, der Versunkene Dom, die Geliehene Stadt, Rotkehle, Laternenmoor, die Lange Ruhe, die Tausend Stufen, die Letzte Ernte, die Brandung.

Giants: das Glockenspiel, der Lange Bohrer, der Begrabene König, die Wandernde Orgel, die Mottenkönigin.

How well you fought: Flüstern, Murmeln, Chor, Geheul.

Foes: Needler Nadler, Husk Hülse, Lancer Pikenier, Bulwark Bollwerk, Cantor Kantor, Kite Drachen, Tollman Glöckner, Headsman Henker, Hush Pst.

## Names that stay

Biscuit, the names of the people above, the made-up names of wolf-sworn (Aska, Tova…), Hallow.

## Brazilian Portuguese (`pt.js`)

The player is "você", and nothing gives the player a gender: "Não se mexa", not "Fique quieto". Marrow, Tolla, Penny and the pack talk loosely (tá, pra, "Senta"). Haro and Auntie are plain (está, para). Oren is formal ("Olhe", "Traga"). Buttons and signs use the "você" imperative (Corte, Segure). Lands and giants are written with their article (O Brejo das Lanternas), so that `{em 0}` can make "no Brejo".

World: the Quiet o Silêncio, the Mute os Mudos, the Hollow os Ocos, the Unsung o Sem-Canto, the Conductor o Maestro, wolf-sworn jurado do lobo, the Camp o Acampamento, the Long Hunt a Longa Caçada, hunt caçada, field campo, winter inverno, verse verso, note nota, bar compasso, howl uivo, Harmony Harmonia, breath fôlego, echoes ecos, pack alcateia, beasts feras, call chamado, relic relíquia, vow voto, parry aparar, returned shot tiro devolvido, dash arrancada, reeling cambaleando, ties laços, chain sequência, the Rope a Corda, the Stones as Pedras, Sandbox Caixa de Areia.

People: Marrow Tutano, Penny-for-it Vintém, Auntie Tia, the Duke o Duque. The rest stay.

Blades: the Fang a Presa, the Twins as Gêmeas, the Longjaw a Queixada, the Maul a Marreta, Open Hand Mão Aberta.

Voices: Shout Grito, Draw Puxão, Thunder Trovão, Stillness Calmaria, Shell Concha, Corkscrew Parafuso, Mend Cura, Listen Escuta, Held Breath Fôlego Preso, Old Word Palavra Velha, Unmake Desmanche, Outcry Clamor, Choir Coro, Echo Eco, Live Wire Fio Desencapado.

Kinds of verse: Stone Pedra, Wind Vento, Edge Fio, Voice Voz, Wolf Lobo, Sign Sinal, Oath Jura, Vow Voto.

Lands: Saffron Reach A Lonjura do Açafrão, Glasswake O Mar de Vidro, the Ashen Choir O Coro de Cinzas, Hollow Firs Os Pinheiros Ocos, the Drowned Nave A Igreja Afogada, the Lent City A Cidade Emprestada, Redthroat A Garganta Vermelha, Lantern Fen O Brejo das Lanternas, the Long Rest O Longo Descanso, the Thousand Steps Os Mil Degraus, Last Harvest A Última Colheita, the Breakers A Rebentação.

Giants: the Carillon O Carrilhão, the Long Bore A Longa Broca, the Buried King O Rei Enterrado, the Walking Organ O Órgão Andante, the Moth Queen A Rainha das Mariposas.

How well you fought: Whisper Sussurro, Murmur Murmúrio, Chorus Coro, Howl Uivo.

Foes: Needler Agulheiro, Husk Casca, Lancer Lanceiro, Bulwark Baluarte, Cantor Cantor, Kite Pipa, Tollman Sineiro, Headsman Carrasco.
