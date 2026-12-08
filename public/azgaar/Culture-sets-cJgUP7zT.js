var e=`## Culture Sets\r
\r
A culture set is the pool of cultures a map can draw from. It is picked in the _Options_ tab under _Map settings_ → _Cultures set_. The number of cultures actually placed is \`min(Cultures number option, set maximum)\`, and it is lowered further on small maps that cannot host that many cultures.\r
\r
| Set          | Cultures defined     | Maximum used |\r
| ------------ | -------------------- | ------------ |\r
| All-world    | 59                   | 32           |\r
| European     | 21                   | 21           |\r
| Oriental     | 21                   | 21           |\r
| English      | 10                   | 10           |\r
| Antique      | 19                   | 10           |\r
| High Fantasy | 22                   | 21           |\r
| Dark Fantasy | 37                   | 18           |\r
| Random       | generated on the fly | 100          |\r
\r
Every culture in a set has an _odd_ — a chance to be included at all — and a _sort_ function that scores cells to pick the culture center. That is why two maps with the same set rarely get the same cultures, and why e.g. Inuk tends to appear in cold regions and Maui on tropical islands.\r
\r
The culture set also sets the world's [development](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Development): every culture has its own level, the development of its land. Most sets give a medieval world (typical level 32–36) with a few leaders at 40–53, dwarves and elves the most advanced, and a few laggards; the Antique set gives a classical one (12–24), and the Random set gives each culture 15–42.\r
\r
### All-world\r
\r
- Shwazen: It represents proto-Germanic and Germanic peoples of different times and places. Namesbase: German. [More info about Germanic culture](https://en.wikipedia.org/wiki/Germanic_culture).\r
- Angshire: It encompasses cultures of England. Namesbase: English. [More info about Angshire culture](https://en.wikipedia.org/wiki/Culture_of_England).\r
- Luari: Represents a culture of France. Namesbase: French. [More info about French culture](https://en.wikipedia.org/wiki/Culture_of_France).\r
- Tallian: A culture in Italy after the fall of the roman empire. It can be imagined as venetian or any other italian culture. Namesbase: Italian. [More info about Italian culture](https://en.wikipedia.org/wiki/Culture_of_Italy).\r
- Astellian: A culture in Spain after the fall of the roman empire. Can be [House of Trastámara](https://en.wikipedia.org/wiki/House_of_Trastámara), maybe [Habsburg Spain](https://en.wikipedia.org/wiki/Habsburg_Spain) or any other time period of Spain. Namesbase: Castillian. [More info about Spanish culture](https://en.wikipedia.org/wiki/Culture_of_Spain).\r
- Rucian: Inspired by the East Slavs of the [Kievan Rus'](https://en.wikipedia.org/wiki/Kievan_Rus%27) and later Ruthenia. Namesbase: Ruthenian. [More info about East Slavs](https://en.wikipedia.org/wiki/East_Slavs).\r
- Norse: A culture that represents Iceland, Norway, Sweden, and Viking culture. Namesbase: Nordic. [More info about Vikings](https://en.wikipedia.org/wiki/Vikings).\r
- Elladan: A culture that can represent ancient or modern Greece. Namesbase: Greek. [More info about Culture of Greece](https://en.wikipedia.org/wiki/Culture_of_Greece).\r
- Romian: Ancient Roman culture. Maybe the monarchy, republic, imperium or any other period. Namesbase: Roman. [More info about Ancient Rome](https://en.wikipedia.org/wiki/Ancient_Rome).\r
- Soumi: Represents culture of Finland. Namesbase: Finnic. [More info about culture of Finland](https://en.wikipedia.org/wiki/Culture_of_Finland).\r
- Koryo: Korean ancient culture. Can represent [Gojoseon](https://en.wikipedia.org/wiki/Gojoseon), [Goguryeo](https://en.wikipedia.org/wiki/Goguryeo), [Joseon](https://en.wikipedia.org/wiki/Joseon), [Silla](https://en.wikipedia.org/wiki/Silla) or any other period. Namesbase: Korean. [More info about Korean Culture](https://en.wikipedia.org/wiki/Culture_of_Korea).\r
- Hantzu: Chinese ancient culture. Inspired in: [Han chinese](https://en.wikipedia.org/wiki/Han_Chinese) but can be any other. Namesbase: Chinese. [More info about East Asian cultural sphere](https://en.wikipedia.org/wiki/East_Asian_cultural_sphere).\r
- Yamoto: Inspired by [Yamato people](https://en.wikipedia.org/wiki/Yamato_people) but can be any other [people from japan](https://en.wikipedia.org/wiki/Ethnic_groups_of_Japan). Namesbase: Japanese. [More info about Japanese culture](https://en.wikipedia.org/wiki/Culture_of_Japan).\r
- Portuzian: Inspired in [Portuguese people](https://en.wikipedia.org/wiki/Portuguese_people). Namesbase: Portuguese. [More info about Portuguese culture](https://en.wikipedia.org/wiki/Portuguese_people).\r
- Nawatli: Inspired by [Nahua ethnicity](https://en.wikipedia.org/wiki/Nahuas) like [Mexicas](https://en.wikipedia.org/wiki/Mexica), [Aztecs](https://en.wikipedia.org/wiki/Aztecs) and [Toltecs](https://en.wikipedia.org/wiki/Toltec). Namesbase: Nahuatl. [More info about Nahuas](https://en.wikipedia.org/wiki/Nahuas).\r
- Vengrian: Inspired by the [Hungarians](https://en.wikipedia.org/wiki/Hungarians). Namesbase: Hungarian. [More info about culture of Hungary](https://en.wikipedia.org/wiki/Culture_of_Hungary).\r
- Turchian: Inspired in the several [turkic ethnicities](https://en.wikipedia.org/wiki/Turkic_peoples). Namesbase: Turkish. [More info on Turkic dynasties and countries](https://en.wikipedia.org/wiki/List_of_Turkic_dynasties_and_countries).\r
- Amazi: inspired in [Amazigh people](https://en.wikipedia.org/wiki/Berbers). Namesbase: Amazigh. [More info about Amazigh culture](https://en.wikipedia.org/wiki/Berbers#Culture).\r
- Eurabic: It represents the [Arab states](https://en.wikipedia.org/wiki/Arab_world) and different arabic cultures. Namesbase: Arabic. [More info about Arab culture](https://en.wikipedia.org/wiki/Arab_culture).\r
- Inuk: It represents [Inuit](https://en.wikipedia.org/wiki/Inuit) and related ethnic groups. Namesbase: Inuit. [More info about Inuit culture](https://en.wikipedia.org/wiki/Inuit_culture).\r
- Euskati: Inspired in [Basque people](https://en.wikipedia.org/wiki/Basques) and related ethnic groups. Namesbase: Basque. [More info about Basque culture](https://en.wikipedia.org/wiki/Basques#Culture).\r
- Yoruba: Inspired in [Yoruba people](https://en.wikipedia.org/wiki/Yoruba_people) Namesbase: Nigerian. [More info about Yoruba culture](https://en.wikipedia.org/wiki/Yoruba_culture).\r
- Keltan: Represents the [Welsh](https://en.wikipedia.org/wiki/Welsh_people) and other Britons. Namesbase: Welsh. [More info about Celtic culture](https://en.wikipedia.org/wiki/Celtic_culture).\r
- Efratic: Represents the collection of several cultures that appeared millenia ago in [Mesopotamia] (https://en.wikipedia.org/wiki/Mesopotamia). Can be [Sumerian](https://en.wikipedia.org/wiki/Sumer), [Akkadian](https://en.wikipedia.org/wiki/Akkadian_Empire) or any other related culture. Namesbase: Mesopotamian. [More info about Mesopotamian history](https://en.wikipedia.org/wiki/History_of_Mesopotamia).\r
- Tehrani: Inspired by [Iranian peoples](https://en.wikipedia.org/wiki/Iranian_peoples) like proto-Iranians, the [Persians](https://en.wikipedia.org/wiki/Persians), the [Scythians](https://en.wikipedia.org/wiki/Scythians) and other groups in that region. Namesbase: Iranian. [More info about Iranian culture](https://en.wikipedia.org/wiki/Culture_of_Iran).\r
- Maui: This represents the [Polynesians](https://en.wikipedia.org/wiki/Polynesians) such as Samoans, Tongans, Hawaiians and other related groups. Namesbase: Hawaiian. [More info about Polynesian culture](https://en.wikipedia.org/wiki/Polynesian_culture).\r
- Carnatic: [Dravidian peoples](https://en.wikipedia.org/wiki/Dravidian_peoples) of the South of India. Kannada is a language spoken in Karnataka, India. Namesbase: Karnataka. [More info about South Indian culture](https://en.wikipedia.org/wiki/South_Indian_culture).\r
- Inqan: Inspired by the [Inca empire](https://en.wikipedia.org/wiki/Inca_Empire) and related groups of [Quechua people](https://en.wikipedia.org/wiki/Quechua_people). Namesbase: Quechua. [More info about Inca society](https://en.wikipedia.org/wiki/Inca_society).\r
- Kiswaili: [Swahili people's](https://en.wikipedia.org/wiki/Swahili_people) name for themselves is Waungwana, which means "the civilized ones." Namesbase: Swahili. [More info about Swahili culture](https://en.wikipedia.org/wiki/Swahili_culture).\r
- Vietic: Represents a [group of ethnicities](https://en.wikipedia.org/wiki/Vietic_peoples) from Southeast Asia. Namesbase: Vietnamese. [More info about Vietnamese culture](https://en.wikipedia.org/wiki/Culture_of_Vietnam).\r
- Guantzu: Inspired by [Cantonese people](https://en.wikipedia.org/wiki/Cantonese_people). Useful as an additional culture in China. Namesbase: Cantonese. [More info about Cantonese culture](https://en.wikipedia.org/wiki/Lingnan_culture).\r
- Ulus: Inspired by the [Mongolic peoples](https://en.wikipedia.org/wiki/Mongolic_peoples) like the [Mongols](https://en.wikipedia.org/wiki/Mongols). Ulus translates to "state" or "nation" in a political way. Namesbase: Mongolian. [More info about Mongolian culture](https://en.wikipedia.org/wiki/Culture_of_Mongolia).\r
- Levent: Represents the peoples of the [Levant](https://en.wikipedia.org/wiki/Levant), the eastern Mediterranean coast. Namesbase: Levantine. [More info about the Levant](https://en.wikipedia.org/wiki/Levant).\r
- Polan: Inspired by the [Polans](<https://en.wikipedia.org/wiki/Polans_(western)>) and other West Slavs. Namesbase: Polish. [More info about Polish culture](https://en.wikipedia.org/wiki/Culture_of_Poland).\r
- Gaelan: Represents the [Gaels](https://en.wikipedia.org/wiki/Gaels) of Ireland and Scotland. Namesbase: Gaelic. [More info about Gaelic Ireland](https://en.wikipedia.org/wiki/Gaelic_Ireland).\r
- Bharati: Represents the peoples of [North India](https://en.wikipedia.org/wiki/North_India). Namesbase: Hindustani. [More info about culture of India](https://en.wikipedia.org/wiki/Culture_of_India).\r
- Siyam: Inspired by the [Thai people](https://en.wikipedia.org/wiki/Thai_people) and their kingdoms. Namesbase: Thai. [More info about Thai culture](https://en.wikipedia.org/wiki/Culture_of_Thailand).\r
- Abyssini: Inspired by the [Habesha peoples](https://en.wikipedia.org/wiki/Habesha_peoples) of the Ethiopian highlands. Namesbase: Ethiopic. [More info about Ethiopian culture](https://en.wikipedia.org/wiki/Culture_of_Ethiopia).\r
- Kemeti: Inspired by [ancient Egypt](https://en.wikipedia.org/wiki/Ancient_Egypt). Namesbase: Egyptian. [More info about culture of ancient Egypt](https://en.wikipedia.org/wiki/Ancient_Egypt#Culture).\r
- Malakka: Inspired by the peoples of the [Malay Archipelago](https://en.wikipedia.org/wiki/Malay_Archipelago). Namesbase: Malay. [More info about Malay culture](https://en.wikipedia.org/wiki/Malay_culture).\r
- Kartlian: Inspired by the [Georgians](https://en.wikipedia.org/wiki/Georgians) of the Caucasus. Namesbase: Georgian. [More info about culture of Georgia](<https://en.wikipedia.org/wiki/Culture_of_Georgia_(country)>).\r
- Litvan: Represents the [Balts](https://en.wikipedia.org/wiki/Balts). Namesbase: Lithuanian. [More info about Lithuanian culture](https://en.wikipedia.org/wiki/Culture_of_Lithuania).\r
- Mayab: Inspired by the [Maya peoples](https://en.wikipedia.org/wiki/Maya_peoples). Namesbase: Maya. [More info about Maya civilization](https://en.wikipedia.org/wiki/Maya_civilization).\r
- Tibalaya: Inspired by the [Tibetan people](https://en.wikipedia.org/wiki/Tibetan_people) of the high plateau. Namesbase: Tibetan. [More info about Tibetan culture](https://en.wikipedia.org/wiki/Tibetan_culture).\r
- Ojibwata: Inspired by the [Anishinaabe](https://en.wikipedia.org/wiki/Anishinaabe) of the Great Lakes. Namesbase: Ojibwe. [More info about the Ojibwe](https://en.wikipedia.org/wiki/Ojibwe).\r
- Batavan: Represents the Dutch and Flemish of the [Low Countries](https://en.wikipedia.org/wiki/Low_Countries). Namesbase: Dutch. [More info about Dutch culture](https://en.wikipedia.org/wiki/Culture_of_the_Netherlands).\r
- Vlahian: Inspired by the [Romanians](https://en.wikipedia.org/wiki/Romanians) of Wallachia, Moldavia and Transylvania. Namesbase: Romanian. [More info about Romanian culture](https://en.wikipedia.org/wiki/Culture_of_Romania).\r
- Raskan: Represents the [South Slavs](https://en.wikipedia.org/wiki/South_Slavs). Namesbase: Serbian. [More info about Serbian culture](https://en.wikipedia.org/wiki/Culture_of_Serbia).\r
- Zulandi: Inspired by the [Zulu people](https://en.wikipedia.org/wiki/Zulu_people) and other Nguni of southern Africa. Namesbase: Zulu. [More info about the Zulu Kingdom](https://en.wikipedia.org/wiki/Zulu_Kingdom).\r
- Songhara: Inspired by the [Songhai people](https://en.wikipedia.org/wiki/Songhai_people) of the middle Niger. Namesbase: Songhai. [More info about the Songhai Empire](https://en.wikipedia.org/wiki/Songhai_Empire).\r
- Iroqana: Inspired by the [Haudenosaunee](https://en.wikipedia.org/wiki/Iroquois) and the Wyandot. Namesbase: Iroquoian. [More info about the Iroquois Confederacy](https://en.wikipedia.org/wiki/Iroquois#Haudenosaunee_Confederacy).\r
- Lakoti: Inspired by the Lakota, Dakota and Nakota of the [Oceti Sakowin](https://en.wikipedia.org/wiki/Sioux). Namesbase: Siouan. [More info about the Sioux](https://en.wikipedia.org/wiki/Sioux).\r
- Navahan: Inspired by the [Navajo](https://en.wikipedia.org/wiki/Navajo) of Dinétah. Namesbase: Navajo. [More info about Navajo culture](https://en.wikipedia.org/wiki/Navajo#Culture).\r
- Maorua: Inspired by the [Māori](https://en.wikipedia.org/wiki/M%C4%81ori_people) of Aotearoa. Namesbase: Maori. [More info about Māori culture](https://en.wikipedia.org/wiki/M%C4%81ori_culture).\r
- Tagaluz: Inspired by the [Tagalog people](https://en.wikipedia.org/wiki/Tagalog_people) of Luzon. Namesbase: Tagalog. [More info about the Tagalog people](https://en.wikipedia.org/wiki/Tagalog_people).\r
- Angkora: Inspired by the [Khmer](https://en.wikipedia.org/wiki/Khmer_people) of Cambodia and Angkor. Namesbase: Khmer. [More info about the Khmer Empire](https://en.wikipedia.org/wiki/Khmer_Empire).\r
- Sanskara: Inspired by classical India and its [Sanskrit](https://en.wikipedia.org/wiki/Sanskrit) kingdoms. Namesbase: Sanskrit. [More info about the Mahajanapadas](https://en.wikipedia.org/wiki/Mahajanapadas).\r
- Turhan: Inspired by the Kazakhs, Uzbeks, Kyrgyz, Uyghurs and other [Turkic peoples](https://en.wikipedia.org/wiki/Turkic_peoples) of the steppe and Turkestan. Namesbase: Turkic. [More info about Turkic peoples](https://en.wikipedia.org/wiki/Turkic_peoples).\r
- Ararati: Inspired by the [Armenians](https://en.wikipedia.org/wiki/Armenians) of the Armenian Highlands. Namesbase: Armenian. [More info about Armenian culture](https://en.wikipedia.org/wiki/Culture_of_Armenia).\r
\r
### European\r
\r
- Shwazen\r
- Angshire\r
- Luari\r
- Tallian\r
- Astellian\r
- Rucian\r
- Norse\r
- Elladan\r
- Romian\r
- Soumi\r
- Portuzian\r
- Vengrian\r
- Turchian\r
- Euskati\r
- Keltan\r
- Polan\r
- Gaelan\r
- Litvan\r
- Batavan\r
- Vlahian\r
- Raskan\r
\r
### Oriental\r
\r
- Koryo\r
- Hantzu\r
- Yamoto\r
- Turchian\r
- Amazi\r
- Eurabic\r
- Efratic\r
- Tehrani\r
- Maui\r
- Carnatic\r
- Vietic\r
- Guantzu\r
- Ulus\r
- Bharati\r
- Siyam\r
- Malakka\r
- Tibalaya\r
- Angkora\r
- Tagaluz\r
- Turhan\r
- Ararati\r
\r
### English\r
\r
Ten cultures that all use the English namesbase, with randomly generated names and different shield styles. Useful for making a map with a single, uniform culture.\r
\r
### Antique\r
\r
Nineteen cultures are defined, but at most 10 are placed on a map, so the selection differs between maps.\r
\r
- Roman (×4 entries, so Roman culture is likely to appear several times). Namesbase: Roman.\r
- Hellenic (×2 entries). Namesbase: Greek.\r
- Macedonian. Namesbase: Greek.\r
- Celtic. Namesbase: Gaulish.\r
- Germanic. Namesbase: Gothic.\r
- Persian. Namesbase: Iranian.\r
- Scythian. Namesbase: Iranian.\r
- Cantabrian. Namesbase: Basque.\r
- Estian. Namesbase: Finnic.\r
- Carthaginian. Namesbase: Phoenician.\r
- Hebrew. Namesbase: Levantine.\r
- Mesopotamian. Namesbase: Mesopotamian.\r
- Egyptian. Namesbase: Egyptian.\r
- Colchian. Namesbase: Georgian.\r
- Vedic. Namesbase: Sanskrit.\r
\r
### High Fantasy\r
\r
Seventeen fictional races plus five human cultures.\r
\r
**Fantasy races**\r
\r
- Quenian (Elfish): Elves of fantasy. Namesbase: Quenya.\r
- Eldar (Elfish): Another elven culture. Namesbase: Sindarin.\r
- Trow (Dark Elfish): Dark elfs of the underdark.\r
- Lothian (Dark Elfish): Another dark elf culture.\r
- Dunirr (Dwarven): Dwarves of the hills.\r
- Khazadur (Dwarven): Dwarves of the deep.\r
- Kobold (Goblin): Goblins or [Kobaloi](https://en.wikipedia.org/wiki/Kobalos) of old. This includes spirits such as the Northern English boggart, Scottish bogle, French goblin, Medieval gobelinus, German kobold, and English Puck.\r
- Uruk (Orkish): Orcish culture.\r
- Ugluk (Orkish): Another orcish culture.\r
- Yotunn (Giants): Live in places with -10C annual temperature.\r
- Rake (Drakonic): Draconic creatures. Namesbase: Dovahzul.\r
- Arago (Arachnid): Big spiders.\r
- Aj'Snaga (Serpents): Loves rainforest and tropical seasonal forests.\r
- Seraphel (Angelic): Rare angels of cool heights. Namesbase: Celestial.\r
- Cottan (Halfling): Small folk of mild farmland.\r
- Gnomkin (Gnomish): Tinkering gnomes of wooded hills. Namesbase: Gnome.\r
- Robotic (Construct): Constructs and automatons of cold heights. Namesbase: Robotic.\r
\r
**Fantasy humans**\r
\r
- Anor (Human): Generic human culture.\r
- Dail (Human): Another generic human culture.\r
- Rohand (Human): Gothic human culture.\r
- Dulandir (Human): Human nomads of the steppe. Namesbase: Dothraki.\r
- Valyr (Human): Human culture of warm lands. Namesbase: Valyrian.\r
\r
### Dark Fantasy\r
\r
Thirty-seven cultures are defined, but at most 18 are placed on a map. Real-world cultures dominate and fantasy races are rarer.\r
\r
**Common real-world English**\r
\r
- Angshire\r
- Enlandic\r
- Westen\r
- Nortumbic\r
- Mercian\r
- Kentian\r
\r
**Rare real-world western**\r
\r
- Norse\r
- Schwarzen: German.\r
- Luarian: French.\r
- Hetallian: Italian.\r
- Astellian: Castillian.\r
\r
**Rare real-world exotic**\r
\r
- Kiswaili\r
- Yoruba\r
- Koryo\r
- Hantzu\r
- Yamoto\r
- Guantzu\r
- Turan: Turkish.\r
- Amazi\r
- Eurabic\r
- Rucian\r
- Keltan\r
- Elladan\r
- Romian\r
\r
**Fantasy humans**\r
\r
- Khalasar (Human): Nomads of the steppe. Namesbase: Dothraki.\r
- Valyr (Human): Namesbase: Valyrian.\r
\r
**Fantasy races**\r
\r
- Eldar (Elfish)\r
- Trow (Dark Elfish)\r
- Durinn (Dwarven)\r
- Kobblin (Goblin)\r
- Uruk (Orkish)\r
- Yotunn (Giants)\r
- Drake (Drakonic)\r
- Rakhnid (Arachnid)\r
- Aj'Snaga (Serpents)\r
- Seraphel (Angelic): Rare angels of cool heights.\r
- Infernum (Infernal): Likes hot highlands.\r
\r
### Random\r
\r
This set does not use a predefined list. For each culture it picks a random namesbase and generates the culture name from it, so the result is different every time. The Robotic namesbase is rare here, and its cultures are called Robotica. Up to 100 cultures can be requested.\r
`;export{e as default};