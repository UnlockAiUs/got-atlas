# Game of Thrones Atlas: Additional Data Sources & Content Research

## Current Project Data Sources

The GOT Atlas currently integrates:
- **An API of Ice and Fire** (anapioficeandfire.com) -- characters, houses, books
- **Quartermaester Interactive Map** (quartermaester.info) -- places, travel paths, overlays
- **TVMaze** (api.tvmaze.com) -- character portraits / cast images
- **jeffreylancaster/game-of-thrones** (GitHub) -- TV show characters, episodes, scenes, opening locations
- **A Wiki of Ice and Fire** (awoiaf.westeros.org) -- lore links

---

## 1. Additional Data Sources

### 1A. Battle & War Datasets

| Source | URL | What It Provides |
|--------|-----|-------------------|
| Chris Albon - War of the Five Kings | https://github.com/chrisalbon/war_of_the_five_kings_dataset | CSV with 38 battles: attacker/defender kings, battle type (pitched/ambush/siege/razing), outcome, region, commander names, army sizes, summer/winter flag |
| Kaggle - GOT Battles | https://www.kaggle.com/datasets/mylesoneill/game-of-thrones | battles.csv with location, attacker/defender sizes, commanders, outcome; part of a larger bundle |
| Flourish - Battles Mapped | https://flourish.studio/blog/game-of-thrones-data-maps-visualisation/ | Visual data of every major battle in the War of the Five Kings plotted on a map |
| Sinclert/SATD-BattlesMap | https://github.com/Sinclert/SATD-BattlesMap | Battle map visualization project with geo-located battle data |

### 1B. Character Death Data

| Source | URL | What It Provides |
|--------|-----|-------------------|
| **Washington Post - Every On-Screen Death** | https://github.com/washingtonpost/data-game-of-thrones-deaths | **6,887 deaths** in CSV: season, episode, character killed, killer, method, method category, reason, location, allegiance, importance level. Includes extras and animals. |
| TheMLGuy character-deaths.csv | https://github.com/TheMLGuy/Game-of-Thrones-Dataset/blob/master/character-deaths.csv | Book-based death data: name, allegiance, death year, book of death, gender, nobility |
| Kaggle - Deaths (MakeoverMonday) | https://data.world/makeovermonday/2019w27 | Curated death dataset used for visualization challenges |
| Memgraph GOT Deaths | https://memgraph.com/docs/querying/exploring-datasets/got-deaths | Graph database of deaths with Character, Death, Episode, Season, Location, Allegiance nodes |
| valar-morghulis (death prediction) | https://github.com/stkeky/valar-morghulis | ML death prediction model with structured character survival data |

### 1C. Dialogue & Quote Databases

| Source | URL | What It Provides |
|--------|-----|-------------------|
| **Kaggle - GOT Script All Seasons** | https://www.kaggle.com/datasets/albenft/game-of-thrones-script-all-seasons | 22,300 lines of dialogue: release date, season, episode, episode title, character name, sentence |
| **GOT Quotes API** | https://gameofthronesquotes.xyz/ | REST API: random quotes, quotes by character. Endpoint: `api.gameofthronesquotes.xyz/v1/random` |
| shevabam/game-of-thrones-quotes-api | https://github.com/shevabam/game-of-thrones-quotes-api | Self-hostable quotes API with character-indexed quotes |
| GOT Transcript Database | https://gameofthronesscripts.wordpress.com/ | Full episode transcripts searchable by keyword |
| Jeffrey Lancaster Script Search | https://jeffreylancaster.com/game-of-thrones/ | Search across all dialogue for text, phrases, characters, or constructed languages (Dothraki, High Valyrian) |
| Fun Translations API | https://funtranslations.com/game-of-thrones | Dothraki translator API |
| Dothraki.org Vocabulary | https://wiki.dothraki.org/High_Valyrian_Vocabulary | 3,163+ word Dothraki dictionary; High Valyrian vocabulary |

### 1D. Scene-by-Scene Data (Who Appears With Whom)

| Source | URL | What It Provides |
|--------|-----|-------------------|
| **jeffreylancaster episodes.json** | https://github.com/jeffreylancaster/game-of-thrones/blob/master/data/episodes.json | Scene-by-scene metadata: characters present, location, sublocation, timing. Hand-compiled by rewatching every episode. |
| Screen time per character (GitHub Gist) | https://gist.github.com/etra0/b944280ad23715489d57f5af93db82d8 | Cumulative screen time for every character |
| **mathbeveridge/gameofthrones** | https://github.com/mathbeveridge/gameofthrones | **Per-season CSV files** (S1-S8) of character interaction edges and nodes. Weighted by number of scenes together. Ideal for network graphs. |
| melaniewalsh/sample-social-network-datasets | https://github.com/melaniewalsh/sample-social-network-datasets/tree/master/sample-datasets/game-of-thrones | 107 character nodes + 353 weighted relationship edges from the books |

### 1E. Territory / Political Control Data Over Time

| Source | URL | What It Provides |
|--------|-----|-------------------|
| **Omniatlas - GOT Mapped by Season** | https://omniatlas.com/blogs/stray-maps/game-of-thrones-mapped-by-season/ | Interactive political control maps for the start of each season (S1-S8) |
| Atlas of Ice and Fire - Political Map | https://atlasoficeandfireblog.wordpress.com/2016/03/05/a-political-map-of-the-known-world/ | Detailed political boundaries across the known world |
| MapChart - Westeros Houses Map | https://www.mapchart.net/westeros.html | Customizable political map of Westeros by house control |
| gvSIG GOT GIS Data | https://blog.gvsig.org/2017/01/26/learning-gis-with-game-of-thrones-i-adding-data-to-a-project/ | Downloadable shapefiles and GeoJSON of Westeros geography |
| Esri ArcGIS GOT Dataset | https://www.arcgis.com/home/item.html?id=43d03779288048bfb5d3c46e4bc4ccb0 | ArcGIS-compatible geographic data |
| Canadian GIS - GOT Data | https://canadiangis.com/download-game-of-thrones-gis-data.php | Shapefile + GeoJSON downloads for Westeros |

### 1F. Army / Military Strength Data

| Source | URL | What It Provides |
|--------|-----|-------------------|
| A Wiki of Ice and Fire - Military Strength | https://awoiaf.westeros.org/index.php/Military_strength | Canonical troop estimates per region from the books (e.g., The North ~45K, The Reach ~80-100K) |
| Wiki of Westeros - Military Strength | https://gameofthrones.fandom.com/wiki/Military_Strength | TV show military numbers per house and faction |
| Battles of ASOIAF (Quora Space) | https://battlesofasoiaf.quora.com/ | Detailed military breakdowns per house during War of Five Kings |
| Chris Albon battles CSV | (same as 1A above) | Includes attacker_size and defender_size fields per battle |

### 1G. Dragon Data

| Source | URL | What It Provides |
|--------|-----|-------------------|
| Nightingale - Network of the Dragon | https://nightingaledvs.com/game-of-thrones-network-of-the-dragon/ | Network visualization of dragons and their riders; dragon population over time |
| A Wiki of Ice and Fire - Dragon | https://awoiaf.westeros.org/index.php/Dragon | Comprehensive list of all 38+ named dragons, riders, fates, and battle participation |
| GOT Fanon Wiki - Dragon List | https://gameofthronesfanon.fandom.com/wiki/List_of_Dragons_and_Dragonriders_of_House_Targaryen | Complete dragon-rider pairing list for House Targaryen |
| Wiki of Westeros - Dragon articles | https://gameofthrones.fandom.com/wiki/Dragon | Individual dragon pages with structured data on size, color, rider, fate |

---

## 2. Visual Asset Sources

### 2A. House Sigils (SVGs/Images)

| Source | URL | What It Provides |
|--------|-----|-------------------|
| **A Wiki of Ice and Fire - Coat of Arms** | https://awoiaf.westeros.org/index.php/Category:Coat_of_arms_images | **346 SVG files** of house sigils. Fan-created, freely available. The single best source for comprehensive sigil coverage. |
| The Citadel - Heraldry | https://www.westeros.org/Citadel/Heraldry/ | Arms of 371 houses plus personal arms |
| SeekLogo - GOT Sigils | https://seeklogo.com/vector-logo/432440/game-of-thrones-house-sigils | SVG/PNG/AI/EPS downloads of major house sigils |
| DeviantArt - Fuzzysocks102 | https://www.deviantart.com/fuzzysocks102/art/Game-of-Thrones-House-Sigils-eps-vector-file-458338885 | High-quality vector EPS of major house sigils |
| VectorSeek | https://vectorseek.com/vector_logo/game-of-thrones-house-sigils-logo-vector/ | Free HD sigil downloads in PNG, SVG, AI |

### 2B. Map Tile Alternatives & Enhancements

| Source | URL | What It Provides |
|--------|-----|-------------------|
| **serMountainGoat Speculative World Map** | https://www.sermountaingoat.co.uk/map/ | Highest-resolution fan map of Westeros/Essos/Sothoryos. Approved by GRRM. Interactive with toggleable labels. |
| **Atlas of Thrones (triestpa)** | https://github.com/triestpa/Atlas-Of-Thrones | Open-source Leaflet + PostGIS project with custom map tiles. Full tutorial included. |
| CARTO GOT Basemap | https://carto.com/blog/making-map-game-of-thrones-trivia-vl | Custom GOT basemap tiles for Leaflet integration |
| Atlas of Ice and Fire - 25 Maps | https://atlasoficeandfireblog.wordpress.com/ | 25 detailed geographic/political maps covering the entire known world |
| gvSIG GOT GIS Data | (see 1E above) | Shapefiles for custom map rendering |
| Stamen Design / CARTO | https://stamen.com/the-world-of-ice-and-fire-in-maps/ | Cartographic design partnership; custom tile styles |

### 2C. Character Portrait Sources

| Source | URL | What It Provides |
|--------|-----|-------------------|
| TVMaze (already used) | https://api.tvmaze.com/shows/82/cast | Cast photos from HBO |
| **ThronesAPI** | https://thronesapi.com/api/v2/Characters | REST API with character data AND imagery. No auth required. |
| Wiki of Westeros (Fandom) | https://gameofthrones.fandom.com/ | High-quality promotional stills on individual character pages |
| A Wiki of Ice and Fire | https://awoiaf.westeros.org/ | Book-accurate character artwork (fan illustrations) |
| HBO Press Site | (requires credentials) | Official promotional imagery |

### 2D. Battle Artwork & Illustrations

| Source | URL | What It Provides |
|--------|-----|-------------------|
| winteriscoming.net - Warfographics | https://winteriscoming.net/2017/11/16/war-infographics-on-the-battles-of-blackwater-and-the-bastards/ | Detailed tactical infographics for Battle of Blackwater and Battle of the Bastards |
| A Wiki of Ice and Fire - Battle pages | https://awoiaf.westeros.org/index.php/Battle_of_Castle_Black | Fan-contributed battle illustrations on individual battle wiki pages |
| DeviantArt GOT tag | https://www.deviantart.com/tag/gameofthrones | Extensive fan art community (check individual licenses) |

### 2E. Weapon / Artifact Imagery

| Source | URL | What It Provides |
|--------|-----|-------------------|
| Valyrian Steel (official replica site) | https://www.valyriansteel.com/shop/ | Product images of officially licensed weapon replicas |
| A Wiki of Ice and Fire - Valyrian steel | https://awoiaf.westeros.org/index.php/Valyrian_steel | List of all 227 known Valyrian steel weapons with descriptions |
| Sketchfab - GOT 3D Models | https://sketchfab.com/alexander81408/collections/game-of-thrones-intro-0828e2b6fd634acda25e9bd4c6efed60 | 3D models inspired by the show |

---

## 3. Content That Would Create The Best Interactive Experience

### 3A. Key Battles That Should Be Visualized

1. **Battle of the Blackwater** (S2E9) -- Stannis vs. King's Landing, wildfire, naval warfare
2. **Red Wedding** (S3E9) -- Betrayal at the Twins, political assassination
3. **Battle of Castle Black** (S4E9) -- Night's Watch vs. Wildlings, defense of the Wall
4. **Massacre at Hardhome** (S5E8) -- First major Night King appearance, mass resurrection
5. **Battle of the Bastards** (S6E9, IMDb 9.9) -- Jon Snow vs. Ramsay Bolton, cavalry tactics
6. **Loot Train Attack** (S7E4) -- Daenerys + Drogon vs. Lannister army, first dragon battle in Westeros
7. **Battle of Winterfell / The Long Night** (S8E3) -- Living vs. the Dead, culmination of White Walker arc
8. **Battle of King's Landing** (S8E5) -- Destruction of the capital, Daenerys's descent

### 3B. Political Alliances & Betrayals Timeline

Key data points that would drive a timeline visualization:
- Robert's Rebellion (backstory)
- Assassination of Jon Arryn (catalyst)
- War of the Five Kings outbreak and factional shifts
- Red Wedding (Frey/Bolton betrayal of Stark/Tully)
- Purple Wedding (Joffrey's poisoning)
- Cersei's Walk of Shame / Rise to power
- Daenerys's alliance-building in Essos
- Jon/Sansa reclamation of the North
- Great Council forming to fight the dead
- Final political resolution

**Data source for this:** The Venngage betrayal infographic catalogs every betrayal S1-S7 with perpetrator, victim, relationship type, and motive.

### 3C. The Wall & Night's Watch

Structured data available from wiki sources:
- 19 castles along the 300-mile Wall (only 3 manned: Castle Black, Shadow Tower, Eastwatch)
- Night's Watch organizational structure (rangers, stewards, builders)
- Lord Commander succession
- Key events: Great Ranging, Mutiny at Craster's Keep, Battle of Castle Black, Hardhome, Fall of the Wall

### 3D. White Walker / Night King Storyline

A complete timeline exists across wiki sources:
- Creation by the Children of the Forest (thousands of years before show)
- War for the Dawn and building of the Wall
- 8,000-year dormancy
- First appearance (S1E1 cold open)
- Craster's sacrifices
- Hardhome massacre
- Acquisition of Viserion
- Breach of the Wall
- Battle of Winterfell and destruction

### 3E. Dragon Lineage & History

Structurable data points:
- ~38 named dragons across Targaryen history
- Dragon-rider pairings (some dragons had multiple riders)
- Dragon population over time (peak of ~20 before Dance of the Dragons; down to 3 by GOT era)
- Key dragon battles (Field of Fire, Dance of the Dragons, Battle of King's Landing)
- Dragon sizes and colors
- How dragons died

### 3F. Prophecy & Magic System

Categorizable data from wiki sources:
- **Prophecies:** Azor Ahai / Prince That Was Promised, Maggy the Frog's prophecy to Cersei, House of the Undying visions, Quaithe's warnings
- **Magic types:** Greensight, warging, blood magic, shadow binding, resurrection (R'hllor), Faceless Men, dragonglass/Valyrian steel
- **Religions:** Old Gods (weirwood network), R'hllor (fire), Drowned God, Seven, Many-Faced God
- **Key practitioners:** Melisandre, Thoros of Myr, Bran Stark, the Night King, Bloodraven, Mirri Maz Duur

### 3G. Economy & Trade Routes

| Source | URL | What It Provides |
|--------|-----|-------------------|
| Atlas of Ice and Fire - Economic Map | https://atlasoficeandfireblog.wordpress.com/2018/05/03/an-economic-map-of-the-seven-kingdoms/ | Natural resources by region, trade routes, commercial highways |
| Race for the Iron Throne - Economic Series | https://racefortheironthrone.wordpress.com/2015/08/20/race-for-the-iron-throne-westerosi-economic-development-series/ | Deep analysis of Westerosi economic development |
| FreeLance Academy Press | http://www.freelanceacademypress.com/pdf/EconomyArticle.pdf | Academic article on economy and society in ASOIAF |

Key economic data:
- Gold/silver (Westerlands), marble (Vale), timber (North), grain (Reach/Riverlands), iron (Iron Islands)
- The Mander as Westeros's commercial highway
- Iron Bank of Braavos as financial power broker
- Impact of seasons on trade (winters shut down long-distance commerce)

---

## 4. Fan-Made Data Projects

### 4A. Kaggle Datasets

| Dataset | URL | Contents |
|---------|-----|----------|
| Game of Thrones (mylesoneill) | https://www.kaggle.com/datasets/mylesoneill/game-of-thrones | Battles, character deaths, character predictions -- the most downloaded GOT dataset |
| GOT Script All Seasons | https://www.kaggle.com/datasets/albenft/game-of-thrones-script-all-seasons | 22,300 dialogue lines across all seasons |
| GOT Data (mathurinache) | https://www.kaggle.com/datasets/mathurinache/game-of-thrones-data | Multi-file dataset: characters, episodes, battles |
| GOT Books (khulasasndh) | https://www.kaggle.com/datasets/khulasasndh/game-of-thrones-books | Full text of the five published novels |
| GOT Dataset (mexwell) | https://www.kaggle.com/datasets/mexwell/game-of-thrones-dataset | Characters and battles with additional attributes |
| GOT Dataset (iamsouravbanerjee) | https://www.kaggle.com/datasets/iamsouravbanerjee/game-of-thrones-dataset | Character-focused dataset with house affiliations |

### 4B. GitHub Repositories

| Repository | URL | What It Provides |
|------------|-----|-------------------|
| **jeffreylancaster/game-of-thrones** | https://github.com/jeffreylancaster/game-of-thrones | The gold standard: 32+ visualizations, episodes.json, characters.json, locations.json, opening-locations.json. D3.js-based. |
| **washingtonpost/data-game-of-thrones-deaths** | https://github.com/washingtonpost/data-game-of-thrones-deaths | 6,887 on-screen deaths with full metadata |
| **mathbeveridge/gameofthrones** | https://github.com/mathbeveridge/gameofthrones | Per-season character interaction networks (edges + nodes CSVs, S1-S8) |
| **chrisalbon/war_of_the_five_kings_dataset** | https://github.com/chrisalbon/war_of_the_five_kings_dataset | Detailed battle data with army sizes and outcomes |
| **triestpa/Atlas-Of-Thrones** | https://github.com/triestpa/Atlas-Of-Thrones | Full-stack Leaflet + PostGIS interactive map (open source) |
| **neo4j-examples/game-of-thrones** | https://github.com/neo4j-examples/game-of-thrones | Neo4j graph database: 2,091 character nodes, 352 house nodes |
| **bumbeishvili/game-of-thrones-family-tree** | https://github.com/bumbeishvili/game-of-thrones-family-tree | D3.js family tree visualization with JSON data |
| **lukephelan/web-of-westeros** | https://github.com/lukephelan/web-of-westeros | Family tree visualization with Neo4j seed data |
| **got-show** (organization) | https://github.com/got-show | Multiple repos for scraping GOT wikis into a central MongoDB database |
| **shreyagopal/Network-Analysis-of-Game-of-Thrones** | https://github.com/shreyagopal/Network-Analysis-of-Game-of-Thrones | Book-by-book network analysis using centrality measures |
| **girikuncoro/thrones** | https://github.com/girikuncoro/thrones | D3.js chord diagrams of character relationships across 5 seasons |
| **jarvismayur/Games-of-Thornes---Data-Scince-Projects** | https://github.com/jarvismayur/Games-of-Thornes---Data-Scince-Projects | NLP projects: sentiment analysis, word frequency, named entity recognition on GOT dialogues |
| Hugging Face - game-of-thrones | https://huggingface.co/datasets/Tuana/game-of-thrones | GOT dataset formatted for RAG / embedding pipelines |

### 4C. Academic / Research Projects

| Project | URL | What It Provides |
|---------|-----|-------------------|
| Beveridge & Shan - "Network of Thrones" | Published in Math Horizon Magazine | Academic network analysis of character interactions in A Storm of Swords using centrality and community detection |
| CMU Capstone - Legacy of GOT | https://www.stat.cmu.edu/capstoneresearch/fall2022/315files_f22/team26.html | Statistical analysis of IMDb ratings, viewership, and sentiment across all seasons |
| Duke University SNA Case Study | https://bigdata.duke.edu/projects/social-network-analysis-basics-case-studies-from-game-of-thrones-and-the-national-hockey-league/ | Social network analysis methods applied to GOT |
| ScienceDirect - Social Network for GOT | https://www.sciencedirect.com/org/science/article/pii/S1548771721000051 | Peer-reviewed paper on GOT social networks |
| OpenNeuro - GOT Naturalistic Viewing | https://github.com/OpenNeuroDatasets/ds004848 | fMRI brain imaging data from people watching GOT (neuroscience dataset) |

---

## 5. What Other GOT Projects Do Well

### 5A. Best Existing Fan Sites

| Site | URL | What Makes It Great |
|------|-----|---------------------|
| **Quartermaester** | https://quartermaester.info/ | Spoiler-controlled interactive map; character path tracking by episode/chapter; clean UI |
| **A Wiki of Ice and Fire** | https://awoiaf.westeros.org/ | Exhaustive lore depth; 346 SVG sigils; structured category system |
| **Wiki of Westeros (Fandom)** | https://gameofthrones.fandom.com/ | TV-show focused; great character pages with promotional images |
| **Westeros.org** | https://www.westeros.org/ | Oldest fan community; The Citadel lore archive; GRRM correspondence archive |
| **Atlas of Ice and Fire** | https://atlasoficeandfireblog.wordpress.com/ | 25 detailed maps; economic analysis; population estimates; political boundaries |
| **Jeffrey Lancaster Visualizations** | https://jeffreylancaster.com/game-of-thrones/ | 32+ data visualizations: screen time, wordcount, relationships, geography |
| **Race for the Iron Throne** | https://racefortheironthrone.wordpress.com/ | Chapter-by-chapter political/economic analysis |
| **Game of Thrones Insider** | https://gameofthronesinsider.com/ | Quotes database, relationship tracker, lore articles |

### 5B. Interactive Experiences That Have Been Built

| Project | URL | What It Does |
|---------|-----|--------------|
| **A Timeline of Ice and Fire** | https://atimelineoficeandfire.github.io/ | Zoomable visual timeline of major ASOIAF events and characters |
| **A Viz of Thrones** | https://paul-kwj.github.io/GameofThronesVis/ | Map + data viz: drill into any scene in any episode; character markers on the map |
| **Atlas of Thrones** | https://atlasofthrones.com/ | Full-stack interactive map with PostGIS, Redis, Leaflet |
| **serMountainGoat Animated Timeline** | https://www.sermountaingoat.co.uk/timeline/faq.php | Animated map showing character movements over time |
| **HBO 360 VR Opening Credits** | (HBO release, Season 6) | Interactive 360-degree exploration of the title sequence map |
| **SVG Interactive Map (Max Hermansson)** | https://medium.com/@Macksen/an-interactive-game-of-thrones-map-733727014470 | SVG-based map with town/region/house info + character timeline tracking |

### 5C. What's Missing From the Fan Ecosystem

Based on extensive research, these gaps exist:

1. **No unified "atlas" that combines ALL data layers** -- Existing projects tend to do ONE thing well (map OR network OR timeline OR deaths), but none integrate battles + deaths + character journeys + political control + dialogue + relationships into a single interactive experience.

2. **No animated political control map** -- Omniatlas has static per-season maps, but no one has built an animated visualization showing territory changing hands episode-by-episode.

3. **No battle simulator/tactical view** -- Fan infographics exist for a few battles, but no interactive battle visualization with troop movements, formations, and outcomes.

4. **No cross-continuity explorer** -- Nothing bridges book vs. show differences in a structured, explorable way.

5. **No sentiment/emotional arc visualization** -- Screen time and deaths are tracked, but the emotional arc of the series (tension, tragedy, triumph) episode-by-episode has not been visualized.

6. **No "living" relationship graph** -- Existing network graphs are static snapshots. No one has built a network that evolves as you scrub through the timeline, showing alliances forming and breaking.

7. **No integrated lore + data experience** -- Wiki sites have lore, data sites have numbers, but no project seamlessly combines narrative context with quantitative data.

8. **House of the Dragon integration** -- Very few projects bridge the GOT and HOTD timelines in a unified data model.

---

## 6. Content Strategy

### 6A. "Wow Factor" Content

These features would make the GOT Atlas stand out from everything that currently exists:

1. **Animated Political Control Timeline** -- A map layer where territory colors shift as you scrub through episodes. Data: Omniatlas political maps + hand-curated episode-by-episode territorial changes.

2. **Battle Visualizer** -- Click any battle marker on the map to see an animated tactical breakdown: army compositions, movements, key moments. Data: Chris Albon battles CSV + wiki battle descriptions.

3. **Death Map / "Valar Morghulis" Layer** -- Toggle a heatmap of deaths by location. Click any death to see who, when, how, and by whom. Data: Washington Post 6,887 deaths dataset.

4. **Living Relationship Network** -- A force-directed graph that evolves as you advance through episodes. Characters appear, connect, and disappear (die). Data: mathbeveridge per-season interaction networks + jeffreylancaster scene data.

5. **Character Journey Racing** -- Side-by-side animated paths showing multiple characters' journeys across the map simultaneously with a timeline scrubber. Data: Quartermaester paths + jeffreylancaster location data.

6. **Quote Explorer** -- Click any character to hear/read their most memorable quotes, filterable by episode. Data: Kaggle dialogue dataset + GOT Quotes API.

7. **Dragon Layer** -- A dedicated overlay showing dragon flight paths, battles, and the expansion/contraction of dragon territory over Targaryen history.

### 6B. Data That Enables The Most Compelling Visualizations

Priority data to integrate (ranked by impact-to-effort ratio):

| Priority | Data Source | Enables |
|----------|-------------|---------|
| **P0** | Washington Post deaths CSV | Death map, kill counts, "most dangerous places" heat map |
| **P0** | mathbeveridge interaction CSVs (S1-S8) | Evolving character network graph |
| **P0** | Chris Albon battles CSV | Battle markers on map with army data |
| **P1** | Kaggle dialogue dataset | Quote explorer, character voice analysis |
| **P1** | Omniatlas political maps (manual data entry) | Animated territory control |
| **P1** | AWOIAF SVG sigils (346 files) | Rich house visualization throughout the UI |
| **P2** | Wiki military strength data | Army size comparisons, force balance charts |
| **P2** | Dragon data (from wiki scraping) | Dragon timeline and flight path layer |
| **P2** | IMDb episode ratings | Episode quality overlay on timeline |
| **P3** | Neo4j family tree data | Interactive genealogy explorer |
| **P3** | Dothraki/Valyrian dictionaries | Language easter eggs, translation features |

### 6C. Story-Driven Experiences

1. **"The War of the Five Kings" Campaign Mode** -- A guided walkthrough that advances episode-by-episode through the war, showing troop movements, battles, betrayals, and deaths on the map with narrative context at each step.

2. **"The Long Night" Threat Tracker** -- Visualize the growing White Walker threat from S1E1 through S8E3: Night's Watch strength declining, wildling migration, wight army growing, Wall breach, final battle.

3. **"Fire and Blood" Dragon History** -- A standalone experience tracing 300 years of Targaryen dragon history, from Aegon's Conquest through the Dance of the Dragons to Daenerys's three dragons.

4. **"The Betrayal Web"** -- An interactive visualization of every major betrayal, showing the cascading political consequences. Click any betrayal to see what it caused downstream.

5. **"Character Autopsy"** -- Select any dead character to see their complete story arc: where they traveled, who they interacted with most, their key quotes, and the circumstances of their death.

6. **"What If" Explorer** -- Show the political map at key decision points and let users explore alternate scenarios (e.g., "What if Robb Stark hadn't broken his marriage pact?").

---

## 7. API & Data Access Summary

### Free APIs (No Auth Required)

| API | Base URL | Rate Limits |
|-----|----------|-------------|
| An API of Ice and Fire | https://anapioficeandfire.com/api | Reasonable use |
| ThronesAPI | https://thronesapi.com/api/v2/Characters | No auth |
| GOT Quotes API | https://api.gameofthronesquotes.xyz/v1/ | No auth |
| TVMaze (already used) | https://api.tvmaze.com/shows/82/cast | 20 req/10sec |

### Downloadable Datasets (One-Time Fetch)

| Dataset | Format | Size |
|---------|--------|------|
| Washington Post deaths | CSV | ~6,900 rows |
| Chris Albon battles | CSV | ~38 rows |
| mathbeveridge interactions | CSV (per season) | ~100-300 rows each |
| Kaggle dialogue | CSV | ~22,300 rows |
| AWOIAF SVG sigils | SVG files | 346 files |
| jeffreylancaster episodes | JSON | Comprehensive |
| Neo4j GOT database | Cypher/CSV | 2,091 characters |

### Scrapeable Sources

| Source | Method | Data Available |
|--------|--------|----------------|
| A Wiki of Ice and Fire | MediaWiki API | Lore text, structured categories, SVG images |
| Wiki of Westeros (Fandom) | Fandom API | TV show data, images, character pages |
| IMDb | IMDb datasets (TSV) | Episode ratings, viewer counts |

---

## 8. Recommended Integration Priority

### Phase 1: Quick Wins (Days)
- Integrate Washington Post deaths CSV (death map layer)
- Integrate Chris Albon battles CSV (battle markers)
- Pull in AWOIAF SVG sigils for house pages
- Add ThronesAPI as secondary portrait source
- Integrate GOT Quotes API for character detail panels

### Phase 2: Network & Timeline (Weeks)
- Integrate mathbeveridge per-season interaction data for evolving network graph
- Build episode-by-episode timeline scrubber
- Add IMDb ratings overlay to episode timeline
- Integrate Kaggle dialogue data for quote search

### Phase 3: Advanced Features (Months)
- Build animated political control map (requires manual data curation)
- Create battle visualizer with tactical views
- Build dragon history timeline
- Integrate family tree data for genealogy explorer
- Add "campaign mode" guided experiences

### Phase 4: Differentiators (Ongoing)
- House of the Dragon data integration
- NLP analysis of dialogue (sentiment, topic modeling)
- Community-contributed data corrections and additions
- RAG-powered natural language queries about the GOT universe
