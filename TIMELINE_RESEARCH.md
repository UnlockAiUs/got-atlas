# Timeline & Visualization UX Research
## For Game of Thrones Atlas Rebuild

---

## 1. BEST INTERACTIVE TIMELINES EVER BUILT

### A. Landmark Timeline Projects

**Histography.io** - https://histography.io/
- Spans 14 billion years from the Big Bang to 2015
- Every dot represents a historic event; data pulled from Wikipedia and self-updates daily
- Adaptive time scale: years close to present move one at a time, further back moves by thousands/millions
- Created by Matan Stauber at Bezalel Academy of Arts and Design
- System scans Wikipedia for historic events, indexes them, determines importance, then fetches images from Google, videos from YouTube, articles from Wikipedia
- KEY INSIGHT: Time scale adapts based on event density, not uniform intervals
- Interview with creator: https://www.smashingmagazine.com/2016/09/interview-with-matan-stauber/

**TimelineJS (Knight Lab)** - https://timeline.knightlab.com/
- Open-source, most widely used timeline tool
- Can be driven by a Google Spreadsheet (low barrier to entry)
- Pulls media from Twitter, Flickr, YouTube, Vimeo, Google Maps, Wikipedia, SoundCloud
- Horizontal layout with headline above and scrolling timeline below
- Good for linear narratives, limited for multi-track/parallel stories

**Time.Graphics** - https://time.graphics/
- 500,000+ community-created timelines
- Interactive, zoomable, supports multiple event types
- Good reference for how people naturally structure historical timelines

### B. GOT-Specific Timelines & Visualizations

**Quartermaester.info** - https://quartermaester.info/
- THE definitive GOT interactive map with spoiler control
- Built with: Google Maps API, jQuery, jQuery Mobile
- Slider control to set episode/chapter progress; arrow buttons animate character paths
- Spoiler control hides details beyond your progress point
- Links to Westeros.org wiki for deeper info
- Source code: https://github.com/carpiediem/game-of-thrones-map

**SerMountainGoat Animated Timeline** - http://sermountaingoat.co.uk/timeline/
- Day-by-day animated timeline map of ASOIAF events
- Tracks character locations calculated from book data (journey times, map measurements)
- Originally Flash, migrating to HTML5
- Dual-pane: date timeline pane + map animation pane controlled simultaneously
- So thorough it impressed George R.R. Martin himself
- FAQ: https://www.sermountaingoat.co.uk/timeline/faq.php

**Jeffrey Lancaster's 32+ GoT Visualizations** - https://jeffreylancaster.com/game-of-thrones/
- Built with D3.js v4
- Narrative chart (xkcd-style) showing all character storylines across all seasons
- Screen time accumulation per character, per season, per episode
- Location tracking, wordcount distributions, opening sequence analysis
- Character death marked with pulsing red circles; filterable by gender, house, name, title
- Open-source dataset: https://github.com/jeffreylancaster/game-of-thrones
- Medium writeup: https://medium.com/@jeffrey.lancaster/32-game-of-thrones-data-visualizations-f4ab6bc978d8

**A Viz of Ice and Fire** - https://fredhohman.com/a-viz-of-ice-and-fire/
- Processes 60+ hours of video data and subtitles
- Converts to nominal/quantitative variables of color and text frequencies
- Visual and textual component separation per episode

**Washington Post GoT Deaths** - https://www.washingtonpost.com/graphics/entertainment/game-of-thrones/
- Illustrated guide to all 6,887 on-screen deaths
- Complete database: who, how, why, where for every death
- Open data: https://github.com/washingtonpost/data-game-of-thrones-deaths

**GoT Death Timeline** - https://deathtimeline.com/
- Dedicated death tracker visualization

**Flourish GoT Battle Map** - https://public.flourish.studio/visualisation/361261/
- War of the Five Kings battles mapped using Chris Albon's dataset
- Combined with data from AWOIAF wiki

**Omniatlas GoT Maps** - https://omniatlas.com/blogs/stray-maps/game-of-thrones-mapped-by-season/
- Step-by-step territory control maps by season
- Interactive atlas format with event-by-event progression

**Datasaurus-Rex GoT Dashboard** - https://datasaurus-rex.com/inspiration/dsrgallery/gotviz-mkiii
- Tableau-based interactive dashboard
- Every on-screen death tracked across all seasons

### C. Museum/Exhibition Digital Timelines

**American Battlefield Trust** - https://www.battlefields.org/learn/maps/animated-battle-maps
- Used kiosks to enhance 150+ battlefield sites
- Touchscreen experiences with maps, reenactments, first-person stories
- Visitors spend more time at exhibits and report better understanding
- Gettysburg Museum specifically uses animated battle maps in kiosk format

**Intuiface (Museum Platform)** - https://www.intuiface.com/museums-digital-signage
- No-code platform for museum digital timelines and artifact exploration
- Multilingual wayfinding tools
- Timeline kiosks with videos, audio, animations, text, slideshows

**Key Museum UX Patterns:**
- Large projection displays set the scene for a historical period
- Nearby touchscreens allow exploring specific aspects via interactive timelines
- 3D models and multimedia presentations supplement timeline navigation
- Progressive disclosure: overview first, detail on demand

---

## 2. TIMELINE INTERACTION PATTERNS

### A. Horizontal vs. Vertical Timelines

**When to use Horizontal:**
- Duration/sequence tasks (scheduling, Gantt charts)
- Presentations or wide-format visuals
- When comparing parallel events side-by-side
- Quick decisions based on visual clues
- Scrubber/playback metaphor (like video timelines)

**When to use Vertical:**
- Activity feeds, logs, chronological stories
- Mobile-first (scrolling down is natural)
- Long content (natural web scrolling direction)
- When events have rich detail/description to show alongside

**For GOT Atlas recommendation:** Hybrid approach
- Horizontal mini-timeline at top/bottom for scrubbing through time
- Vertical scrollytelling for narrative exploration of events
- Map view synced to both

### B. Zoomable Timeline Patterns

**Research source:** https://journals.sagepub.com/doi/10.1177/21695067231192451

**Key Patterns Identified:**

1. **Multiple Granularity** - Enable zooming so users switch between overview (eras/ages) and moment-level detail (individual scenes)
2. **Overview + Detail** - Mini-map at top with draggable window controlling zoomed detail below (like video editors)
3. **Temporal Compression** - Represent long spans compactly; allow expansion for detail on demand
4. **Progressive Disclosure** - Summary info by default; details on hover/click/expand
5. **Consistent Time Anchors** - Ticks, gridlines, labeled separators for orientation

**Mobiscroll Timeline Zoom Example** - https://demo.mobiscroll.com/timeline/calendar-zoom
- Dynamic zoom between day/week/month/year views
- React, Angular, Vue implementations available

**Cushion App Journal** - https://cushionapp.com/journal/zooming-in-on-the-timeline
- Detailed writeup on designing zoomable timeline UX

**For GOT: Proposed Zoom Levels:**
- Level 1: Ages/Eras (Age of Heroes, Targaryen Dynasty, Baratheon Era)
- Level 2: Years (298 AC, 299 AC, 300 AC)
- Level 3: Seasons/Story arcs (War of Five Kings, Battle for the Wall)
- Level 4: Episodes
- Level 5: Individual scenes

### C. Multi-Track / Parallel Storyline Timelines

**xkcd Narrative Charts** - https://xkcd.com/657/
- THE seminal inspiration for storyline visualization
- Horizontal axis = time, vertical grouping = characters together
- Inspired an entire field of research in digital humanities

**D3 Narrative Layout** - https://github.com/abcnews/d3-layout-narrative
- D3 layout module for creating xkcd-style narrative charts
- API takes list of characters + scenes they appear in
- Optimization problem: minimize character line crossings

**StoryExplorer (Academic)** - https://arxiv.org/html/2411.05435v1
- Visualization framework for storyline generation from textual narratives

**Aeon Timeline** - https://www.aeontimeline.com/
- Visualize stories chronologically, by narrative, or by character arc
- Coordinate subplots and track dependencies
- Multi-layer: main plot, character arcs, world events, backstory

**PenCraft** - https://www.pencraft.im/features/timeline-planner
- Dynamic, zoomable timelines with drag-and-drop
- Rearrange events and see impact on story structure
- Multiple timeline layers in synchronization

**For GOT:** The xkcd/narrative chart approach is PERFECT for showing:
- Where characters are at any point
- When storylines converge (Red Wedding, Battle of Winterfell)
- Character deaths (lines ending)
- Alliance shifts (lines grouping/separating)

### D. Timeline + Map Synchronization

**StoryMapJS (Knight Lab)** - https://storymap.knightlab.com/
- Links slides to specific map points
- Text, images, multimedia per location
- Red dotted line connects locations showing journey
- Moving timeline follows map across locations

**Esri StoryMap Tour** - https://github.com/Esri/storymap-tour
- Linear, place-based narrative with images/videos
- Immersive features for guided exploration

**For GOT:** Sync pattern should be:
- Selecting a time point updates the map (who is where)
- Clicking a map location shows what happened there at current time
- Character paths animate on map as timeline progresses
- Bidirectional: map drives timeline, timeline drives map

### E. Scrubbing/Playback Controls

**Key patterns from research:**
- Video-style transport controls (play, pause, speed control)
- Scrubber bar with handles for time range selection
- Keyboard shortcuts (arrow keys for step, space for play/pause)
- Speed controls: 1x, 2x, 5x, 10x for different exploration modes

**Gettysburg Animated Battle Map** - https://gettysburganimated.com/
- 675 individual maps at 5-minute "Tick" intervals
- 600-700 historical placements per tick
- 430,000+ positioned units in database
- Software animates movement between ticks as user advances
- Users can zoom, toggle landmarks, hover for unit details (order of battle, manpower, casualties)
- 7+ years, 14,000 manhours, 8,000 footnotes
- THE gold standard for battle playback visualization

### F. "Story Mode" / Auto-Play

**Flourish "Talkies"** - https://flourish.studio/blog/audio-talkie-visualisation-data-stories/
- Autoplay story option progresses through slides at specified times
- Optional voiceover MP3 per slide
- Can loop at the end for kiosk/event displays
- Breaks distinction between data explanation and data exploration

**Mapme Autoplay** - https://mapme.com/support/knowledgebase/story-map-autoplay/
- Map-based story auto-plays through points

**Implementation pattern:**
- Guided narrated walkthrough (voiced or text)
- Auto-advance with pause on interaction
- "Take the wheel" option to switch from story mode to exploration
- Chapters/bookmarks to jump to specific story beats

---

## 3. BATTLE & EVENT VISUALIZATION

### A. Battle Visualization (Before/During/After)

**Gettysburg Animated** - https://gettysburganimated.com/
- Best-in-class battle animation with 5-minute granularity
- Zoom in/out to different altitude views
- Toggle landmarks on/off
- Hover over units for: Order of Battle, manpower, casualties, current state
- Individual infantry/cavalry regiments, artillery batteries positioned precisely
- APPROACH: Database of unit positions at each time tick + interpolated animation between ticks

**American Battlefield Trust Animated Maps** - https://www.battlefields.org/learn/maps/animated-battle-maps
- Story-driven graphics with live-action video integration
- Cover Civil War and Revolutionary War battles
- Narrated with troop movement overlays

**Battle of the Bulge Interactive** - https://the-battle-of-the-bulge.com/map
- Time-slider driven troop movements
- Strategic locations and key battle sites highlighted
- Dec 1944 - Jan 1945 timeline

**For GOT Battles:**
- Before state: army positions, political situation, stakes
- During state: animated troop movements, key moments, turning points
- After state: casualties, territory changes, political consequences
- Each battle as a "mini-experience" within the timeline

### B. Troop Movements & Army Compositions

**Map.army** - https://www.map.army/
- Modern web app for military map overlays
- NATO standard symbology
- Draw, save, export, exchange operational pictures
- Could inspire GOT army visualization symbology

**deck.gl TripsLayer** - https://deck.gl/docs/api-reference/geo-layers/trips-layer
- Renders animated paths representing journeys
- Each geocode has timestamp; deck.gl interpolates motion
- Trail effects with configurable fade-out
- Smoothing and extrapolation between discrete points
- PERFECT for animating army marches across Westeros

**D3 + TopoJSON Animated Borders** - https://github.com/maptime-ams/animated-borders-d3js
- Animated U.S. state borders changing over time
- Uses Chroniton time slider plugin for D3
- Directly applicable to territory control changes in GOT

### C. Political Events Visualization

**Network Visualization Research** - https://arxiv.org/html/2405.05947v1
- Survey on visualization approaches for political/social factors
- Network graphs where characters = nodes, relationships = edges
- Dynamic movies reveal how networks evolve over time

**Congress Divided Visualization (Washington Post)**
- Bipartisan voting patterns as network graph
- Shows polarization over time as lines separate

**Gephi of Ice and Fire** - https://studentwork.prattsi.org/infovis/labs/a-gephi-of-ice-and-fire-visualizing-george-r-r-martins-game-of-thrones-series/
- Network analysis of ASOIAF character relationships
- Built with Gephi network visualization tool

**For GOT Political Events:**
- Alliance graph: nodes = houses, edges = alliances/marriages/conflicts
- Animate graph over time to show shifting alliances
- Color-code edges: green = alliance, red = war, gold = marriage
- Node size = power/territory controlled

### D. Death Visualization

**Washington Post GoT Deaths** - https://github.com/washingtonpost/data-game-of-thrones-deaths
- Complete database of 6,887 deaths
- Categorized by: who, how, why, where, importance
- Open dataset for building visualizations

**Lancaster's Death Markers** - https://jeffreylancaster.com/game-of-thrones/
- Pulsing red circles on narrative chart at point of death
- Filterable by gender, house, name, title, dead/alive status

**Datasaurus-Rex GoT Deaths** - https://public.tableau.com/app/profile/datasaurus.rex/viz/150412GameofThronesDeaths-FINAL/Killers
- Tableau dashboard tracking every death
- Battle of Winterfell and Burning of King's Landing = 4,000+ combined

**For GOT Deaths:**
- Deaths as timeline markers with importance weighting
- "Ripple effect" visualization: how each death changes the political landscape
- Death cause taxonomy: battle, assassination, execution, poison, dragon, etc.
- "What if" exploration: how storylines diverge after key deaths

### E. Territory/Power Control Over Time

**Animated Empire Maps (D3)** - https://source.opennews.org/articles/animating-maps-d3-and-topojson/
- D3 + TopoJSON for animating territorial changes
- GeoJSON to SVG conversion with CSS styling and D3 transitions
- Time slider controls which era's borders are displayed

**Omniatlas** - https://omniatlas.com/
- Step-by-step historical atlas
- Click to advance to next event; map updates to show new borders
- Applied to GOT with season-by-season maps

**Visual Capitalist European History** - https://www.visualcapitalist.com/2400-years-of-european-history/
- 2,400 years of European territorial changes animated

**For GOT Territory:**
- Choropleth map colored by controlling house
- Animate through time: Targaryen unified control -> fragmentation -> War of Five Kings -> Daenerys reconquest
- Territory disputed/contested shown with patterns/hatching
- Castle control as strategic points

---

## 4. NARRATIVE-DRIVEN DATA VISUALIZATION

### A. Scrollytelling Techniques

**The Pioneer: NYT "Snow Fall"** (2012) - https://en.wikipedia.org/wiki/Snow_Fall
- Won 2013 Pulitzer Prize and Peabody Award
- Pioneered scrollytelling as a web storytelling grammar
- Parallax scrolling, video, interactive graphics, character bios
- "Snowfalling" became a verb in newsrooms
- Irreversibly changed how the Times approaches storytelling

**Scrollama** - https://github.com/russellsamora/scrollama
- THE JavaScript library for scrollytelling (by Russell Goldenberg of The Pudding)
- Uses IntersectionObserver (not scroll events) for performance
- Vanilla JS, no dependencies
- Three features: step triggers, step progress (0-100%), sticky graphic
- Works with D3 or any library
- Intro: https://pudding.cool/process/introducing-scrollama/

**GSAP ScrollTrigger** - https://gsap.com/scroll/
- Industry-standard animation library for scroll-driven effects
- Pin elements while content scrolls past (pin: true)
- Scrub animations to scroll position (scrub: true)
- Markers for debugging (markers: true)
- Cross-browser compatible, performance optimized
- 57 examples: https://freefrontend.com/scroll-trigger-js/

**CSS Scroll-Driven Animations (Native)** - https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll-driven_animations
- New browser API: animations tied to scroll position natively
- 120 FPS off the main thread (GPU accelerated)
- Two types: scroll() for container-based, view() for visibility-based
- Growing browser support; use with progressive enhancement
- Design.dev guide: https://design.dev/guides/scroll-timeline/

**R2D3** - https://r2d3.us/
- Gold standard for scroll-driven data explanation
- "A Visual Introduction to Machine Learning" went viral (250K visitors in 30 days)
- Parallax scrolling + animated transitions + guided narrative
- Built intuition rather than teaching formulas

### B. The Pudding's Approach

**The Pudding** - https://pudding.cool/
- Premier visual essay publication
- Process guide: https://pudding.cool/process/how-to-make-dope-shit-part-3/
- KEY PRINCIPLES:
  - Data and design carry the narrative (sparse on words)
  - Key insights supported by charts, not paragraphs
  - Story contours emerge from deep data familiarity
  - Data must provide clear, hard conclusions to be interesting
  - Interactivity draws reader into the story
- Won Bronze Impressive Individual at Information is Beautiful Awards
- Notable projects: Billboard top-5 songs timeline (plays snippets proportional to chart duration), every line in Hamilton, slang emergence maps

### C. Bloomberg & Guardian Techniques

**Bloomberg Graphics** - https://www.bloomberg.com/graphics/infographics/
- 30-person international team across NYC, DC, London, Hong Kong
- ~100 quick charts + ~35 in-depth standalone pieces per month
- In-depth pieces = full web pages with interactions and narrative
- Tech: SVG for most viz, HTML Canvas for complex/large datasets, Python + D3.js
- Amanda Cox (ex-NYT) as executive editor of data journalism
- Philosophy: visualization design is about empathy, not typography

**The Guardian Datablog**
- First major news org to formally use data journalism (2009)
- Pioneered use of free tools (Google Fusion Tables, etc.)
- Extensive data story archive

**awesome-interactive-journalism** - https://github.com/wbkd/awesome-interactive-journalism
- Curated list of interactive journalism projects (great reference)

### D. Progressive Disclosure Patterns

**NNGroup Definition** - https://www.nngroup.com/articles/progressive-disclosure/
- Show only the most relevant data at each step
- Decrease cognitive overload
- Guide users through complex environments

**For Data Visualization (Dev3lop)** - https://dev3lop.com/progressive-disclosure-in-complex-visualization-interfaces/
- Adjust complexity based on user actions/preferences
- Reveal more detailed visualizations as users zoom in
- Guided exploration with tutorials, tips, prompts
- Interactive filters, expandable panels, drill-through links

**"Choose Your Own Adventure" Pattern:**
- Users control navigation through data story
- Present decision points: "Explore Stark storyline" vs "Explore Lannister storyline"
- Each choice reveals relevant subset of data
- Can backtrack and explore alternative paths
- Like data journalism meets interactive fiction

### E. Flourish Scrollytelling (No-Code)

**Flourish** - https://flourish.studio/visualisations/scrollytelling/
- No-code scrollytelling builder
- 50+ visualization templates
- Charts revealed step-by-step as audience scrolls
- Responsive embedding
- Enterprise/Publisher plans required for scrollytelling
- Good for prototyping concepts before custom build

---

## 5. TECHNICAL LIBRARIES & TOOLS

### A. Timeline Rendering

| Library | Type | Best For | Notes |
|---------|------|----------|-------|
| **vis.js Timeline** | Ready-made | Quick interactive timelines | Drag, zoom, millisecond to year scale. https://visjs.github.io/vis-timeline/ |
| **D3.js** | Low-level | Custom, complex timelines | Most powerful, steepest learning curve. Modular. https://d3js.org/ |
| **d3-milestones** | D3 plugin | Simple milestone timelines | https://github.com/walterra/d3-milestones |
| **d3-layout-narrative** | D3 plugin | xkcd-style narrative charts | https://github.com/abcnews/d3-layout-narrative |
| **TimelineJS** | No-code | Simple linear timelines | Google Sheets driven. https://timeline.knightlab.com/ |
| **Flourish** | No-code | Quick prototypes | 50+ templates, embed anywhere. https://flourish.studio/ |
| **SVAR React Gantt** | React | Gantt/timeline hybrid | Open source MIT, TypeScript. https://svar.dev/react/gantt/ |
| **React Vertical Timeline** | React | Vertical event feeds | Simple, clean, responsive. |

**Recommendation for GOT Atlas:** Custom D3.js build for the narrative chart + vis.js or custom for the scrubber timeline + Leaflet/MapLibre for map integration.

### B. Animated Transitions

| Library | Best For | Performance |
|---------|----------|-------------|
| **GSAP** | Complex scroll-driven animation, timeline sequencing | Best-in-class, GPU accelerated |
| **Framer Motion / Motion** | React scroll animations, layout transitions | Hardware-accelerated ScrollTimeline |
| **D3 Transitions** | Data-driven enter/update/exit animations | Good for SVG, limited for Canvas |
| **CSS Scroll-Driven** | Native scroll animations (no JS) | 120 FPS off main thread |
| **anime.js** | Lightweight keyframe animations | Good for UI micro-interactions |

**Framer Motion specifics:**
- useScroll hook for scroll-linked animations
- useSpring for smooth scroll value changes
- useTransform to map scroll progress to CSS values
- Official docs: https://motion.dev/docs
- React tutorial: https://medium.com/@daxgama/scroll-linked-timeline-animation-with-framer-motion-d868b6b72f99

**GSAP specifics:**
- ScrollTrigger plugin: pin, scrub, markers, callbacks
- Can control any GSAP Tween or Timeline with scroll
- Works with any framework or vanilla JS
- Docs: https://gsap.com/docs/v3/Plugins/ScrollTrigger/

### C. Scrollytelling Libraries

| Library | Approach | Dependencies |
|---------|----------|-------------|
| **Scrollama** | IntersectionObserver | Vanilla JS, none |
| **GSAP ScrollTrigger** | requestAnimationFrame | GSAP core |
| **CSS Scroll Timeline** | Native browser API | None (progressive enhancement) |
| **Scrollmagic** | Legacy scroll events | jQuery (legacy) |

**Recommendation:** Scrollama for step-based triggers + GSAP ScrollTrigger for smooth scrubbed animations.

### D. Map Libraries

| Library | Type | Best For |
|---------|------|----------|
| **Leaflet** | Raster tiles | Simple custom tile maps, wide plugin ecosystem |
| **MapLibre GL JS** | Vector tiles | GPU-accelerated, 3D terrain, custom styling |
| **deck.gl** | WebGL overlay | Large datasets, animated paths (TripsLayer), 3D |
| **Mapbox GL JS** | Vector tiles (commercial) | Premium features, terrain, globe view |
| **D3-geo** | SVG/Canvas | Custom projections, small-scale maps |

**deck.gl TripsLayer** - https://deck.gl/docs/api-reference/geo-layers/trips-layer
- PERFECT for animating character journeys
- Timestamp-based path animation with trail effects
- Smoothing between discrete waypoints
- currentTime property controls playhead
- trailLength controls fade-out duration

**MapLibre GL JS** - https://maplibre.org/
- Open-source fork of Mapbox GL (BSD-3 license)
- GPU-accelerated vector tile rendering
- Custom tile support for fantasy maps
- Style customization via Maputnik editor

### E. Performance (WebGL/Canvas for Many Events)

**SVG vs Canvas vs WebGL benchmarks:**
- SVG: ~1,000 data points at 60fps
- Canvas: ~10,000 data points at 60fps
- WebGL: 100,000 to 1,000,000+ data points at 60fps

**Key article:** https://blog.scottlogic.com/2020/05/01/rendering-one-million-points-with-d3.html

**Optimization strategies:**
- Level of Detail (LOD): fewer points when zoomed out, more when zoomed in
- OffscreenCanvas in Web Workers: offload rendering from main thread
- Spatial indexing for click/hover detection on large datasets
- Viewport culling: only render visible elements
- Temporal windowing: only load events near current time position

**For GOT Atlas:**
- SVG for UI elements, labels, interactive overlays
- Canvas/WebGL for the map base and large-scale battle animations
- D3 for data binding and transitions
- Virtual scrolling for the event list

---

## 6. SPECIFIC INSPIRATION PROJECTS

### A. Best Scrollytelling Sites

**The Pudding** - https://pudding.cool/
- Visual essays that explain ideas debated in culture
- Billboard interactive timeline plays song snippets
- Hamilton line-by-line visualization
- Process documented at https://pudding.cool/process/how-to-make-dope-shit-part-3/

**R2D3: Visual Intro to Machine Learning** - https://r2d3.us/visual-intro-to-machine-learning-part-1/
- Scroll-driven animated explanation
- D3.js with smooth transitions
- 250K visitors in first 30 days
- Perfect example of scroll position driving visualization state

**NYT Snow Fall** (the original)
- Six-part story with multimedia, parallax, video integration
- Won Pulitzer and Peabody

**Data Visualization Weekly Collections:**
- https://medium.com/data-visualization-weekly/best-data-visualizations-5f5a8cb375fd
- Annual roundups of best work

### B. Award-Winning Data Visualization

**Information is Beautiful Awards** - https://www.informationisbeautifulawards.com/
- Annual awards across multiple categories
- 2024 showcase: https://www.informationisbeautifulawards.com/showcase
- 1,200+ entries in 2025
- The Pudding recognized for consistently delivering innovative interactive visual storytelling

**Webby Awards** - https://www.webbyawards.com/
- "Best Immersive Storytelling" category added
- FRONTLINE won for interactive documentaries
- Trends: VR museums, AI-driven experiences

**The FWA** - https://thefwa.com/
- Daily awards for cutting-edge web design and interactivity

### C. Interactive Documentary / Storytelling Sites

**FRONTLINE (PBS)** - 300+ streaming documentaries with digital interactives
- "Drawn from Memory" - scroll-driven survivor stories
- Won multiple Webbys for interactive storytelling

**Codrops** - https://tympanus.net/codrops/
- Tutorials for cinematic 3D scroll experiences with GSAP + WebGL
- Cutting-edge web interaction patterns

**Shorthand** - https://shorthand.com/the-craft/scrollytelling-examples/
- 12 scroll-driven story examples with analysis
- Also: https://shorthand.com/the-craft/best-visual-timeline-examples-on-the-web/

### D. TV Show Chronology Approaches

**Walking Dead Wiki Timeline** - https://walkingdead.fandom.com/wiki/TV_Series_Timeline
- Day-by-day in-universe timeline with citations
- Manual tracking of time passages from dialogue

**Chronology.guru** - https://www.chronology.guru/
- Create massive interactive timelines that evolve into full wikis
- Markdown articles attached to timeline events

**Jeffrey Lancaster's Stranger Things** - https://jeffreylancaster.com/stranger-things/
- Same narrative chart approach applied to Stranger Things
- Proves the D3 narrative chart pattern works for any show

**Fandom Wikis General Pattern:**
- In-universe chronology assembled from show evidence
- Day/date tracking from character dialogue
- Organized by story arcs and major time periods
- Manual curation + community contribution

---

## 7. ARCHITECTURE RECOMMENDATIONS FOR GOT ATLAS

### Recommended Tech Stack

```
Rendering Layer:
  - MapLibre GL JS (custom fantasy map tiles)
  - deck.gl TripsLayer (animated character paths)
  - D3.js (narrative charts, data binding, custom viz)
  - Canvas/WebGL (large battle animations)

Animation Layer:
  - GSAP ScrollTrigger (scroll-driven animations)
  - Framer Motion (React component transitions)
  - CSS Scroll-Driven Animations (progressive enhancement)

Scrollytelling:
  - Scrollama (step-based content triggers)
  - GSAP (scrubbed/continuous animations)

Framework:
  - React/Next.js (component architecture)
  - TypeScript (type safety for complex data)

Data:
  - Jeffrey Lancaster's GoT dataset (open source)
  - Washington Post death data (open source)
  - Chris Albon's battle dataset
  - Custom enhanced datasets
```

### Key Interaction Patterns to Implement

1. **Zoomable Timeline** - Era > Year > Season > Episode > Scene
2. **Narrative Chart** - xkcd-style character storylines (D3)
3. **Synced Map + Timeline** - Bidirectional: time drives map, map drives time
4. **Battle Playback** - Gettysburg-inspired with before/during/after states
5. **Story Mode** - Auto-playing narrated walkthrough with "take the wheel" option
6. **Progressive Disclosure** - Overview first, detail on demand
7. **Spoiler Control** - Quartermaester-inspired slider for progress gating
8. **Character Path Animation** - deck.gl TripsLayer with trail effects
9. **Territory Choropleth** - Animated house control map
10. **Death Ripple Effects** - How each death reshapes the political landscape

### Data Model Requirements

```
Events {
  id, type, timestamp, location, description,
  characters_involved[], houses_involved[],
  episode, season, importance_score,
  before_state, after_state,
  media: { images[], videos[], quotes[] }
}

Characters {
  id, name, house, titles[], aliases[],
  birth, death, death_cause, death_location,
  path: [{ timestamp, location, episode }],
  relationships: [{ character_id, type, start, end }]
}

Battles {
  id, name, timestamp, location,
  attackers: [{ house, army_size, commander }],
  defenders: [{ house, army_size, commander }],
  casualties, outcome, territory_change,
  phases: [{ timestamp, description, troop_positions }]
}

Territories {
  id, name, borders_geojson,
  control_history: [{ house, start, end }]
}
```

---

## 8. KEY URLS REFERENCE

### Must-Study Projects
- https://histography.io/ - Adaptive-scale timeline across 14B years
- https://gettysburganimated.com/ - Gold standard battle animation
- https://jeffreylancaster.com/game-of-thrones/ - GoT D3 narrative charts
- https://quartermaester.info/ - GoT interactive map with spoiler control
- http://sermountaingoat.co.uk/timeline/ - Day-by-day ASOIAF timeline
- https://r2d3.us/ - Scroll-driven data explanation
- https://pudding.cool/ - Visual essay masters

### Technical Documentation
- https://gsap.com/docs/v3/Plugins/ScrollTrigger/ - GSAP ScrollTrigger
- https://github.com/russellsamora/scrollama - Scrollama
- https://deck.gl/docs/api-reference/geo-layers/trips-layer - TripsLayer
- https://maplibre.org/ - Open-source map rendering
- https://visjs.github.io/vis-timeline/ - vis.js Timeline
- https://github.com/abcnews/d3-layout-narrative - D3 narrative layout
- https://motion.dev/docs - Framer Motion/Motion
- https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll-driven_animations - CSS Scroll API

### Open Datasets
- https://github.com/jeffreylancaster/game-of-thrones - GoT scenes, characters, locations
- https://github.com/washingtonpost/data-game-of-thrones-deaths - All 6,887 deaths
- Chris Albon's War of Five Kings dataset (referenced by Flourish)

### Inspiration Collections
- https://www.informationisbeautifulawards.com/showcase - Award-winning viz
- https://github.com/wbkd/awesome-interactive-journalism - Interactive journalism
- https://shorthand.com/the-craft/scrollytelling-examples/ - Scrollytelling examples
- https://freefrontend.com/scroll-trigger-js/ - 57 GSAP ScrollTrigger examples
- https://vallandingham.me/scroll_talk/examples/ - Data viz scrolling examples
