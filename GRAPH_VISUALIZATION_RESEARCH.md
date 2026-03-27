# Graph Visualization & Family Tree UX Research
## For Game of Thrones Atlas Rebuild (2,504 characters / 444 houses / 5,121 edges)

---

## 1. BEST INTERACTIVE FAMILY TREES -- Reference Examples

### 1A. GOT-Specific Family Tree Visualizations

**Jeffrey Lancaster's 32+ GOT Visualizations**
- URL: https://jeffreylancaster.github.io/game-of-thrones/
- GitHub: https://github.com/jeffreylancaster/game-of-thrones
- Tech: D3.js v4
- Includes: Force-directed relationship graphs, chord diagrams (screen-time connections), character timelines, geographic path tracking
- Relationship types: parent-child (solid gray), spouse (dashed blue), killed-by (solid black arrows)
- Key insight: Clustered networks align closely with geographic character locations -- suggests a map-graph hybrid would be powerful

**Web of Westeros**
- GitHub: https://github.com/lukephelan/web-of-westeros
- Tech: Neo4j (graph database) + D3.js force-directed layout
- Features: Zoom/pan, click-drag nodes, force-directed drawing
- Key insight: Using a graph database (Neo4j) proved the natural fit for GOT family data -- relationships are first-class citizens

**Game of Thrones Family Tree (Vercel)**
- URL: https://game-of-thrones-tree.vercel.app/
- Features: 90+ characters, spoiler shield, relationship finder, house-based navigation
- Key insight: Spoiler control is a critical UX feature for story-driven data

**GOT Force-Directed Graph (D3)**
- URL: https://gist.github.com/mohdsanadzakirizvi/6fc325042ce110e1afc1a7124d087130
- Technique: Characters as nodes, edges weighted by co-occurrence (within 15 words in text), node size = PageRank importance

**Pratt Institute GOT Network Visualization**
- URL: https://studentwork.prattsi.org/infovis/visualization/game-of-thrones-network-visualization/
- Technique: Node size represents influence (incoming/outgoing interactions), link thickness = relationship weight

**GenogramAI -- Lannister Family**
- URL: https://genogramai.com/genogram-examples/game-of-thrones
- Technique: Genogram notation (standardized symbols for complex family dynamics, forbidden relationships, power patterns)
- Key insight: Genogram symbols offer richer visual encoding than simple lines (shows emotional bonds, conflicts, marital status)

### 1B. Lord of the Rings / Fantasy Family Trees

**LotrProject**
- URL: http://lotrproject.com/
- Creator: Emil Johansson
- Features: Comprehensive genealogy of Middle-Earth, filter by race (elves, hobbits, dwarves, orcs), highlight specific races, interactive maps, timelines, statistics
- Key insight: Race/faction filtering is critical for large fictional universes -- analogous to house filtering in GOT
- The "gold standard" for fictional universe family trees

**Monarchy Charts -- Middle-Earth**
- URL: https://monarchycharts.com/middle-earth
- Creator: M_F_Gervais
- Features: Downloadable genealogy charts in multiple formats, covers Tolkien family trees comprehensively
- Key insight: High-quality static chart design can inform node card design in interactive versions

### 1C. Historical Dynasty / Royal Family Trees

**Royal Constellations (Nadieh Bremer / Visual Cinnamon)** -- MUST STUDY
- URL: https://royalconstellations.visualcinnamon.com/
- Portfolio: https://www.visualcinnamon.com/portfolio/royal-constellations/
- Tech: D3.js, custom constellation metaphor
- Features: 3,000 "stars" (people), hover/click reveals connections, 6-degrees-of-separation pathfinding between any two royals, goes back to ~1100 AD
- Shortlisted for Kantar Information is Beautiful Awards 2017
- KEY DESIGN INSIGHT: Dark theme with "constellation" metaphor transforms a dense graph into something beautiful and explorable. Each person is a star; clicking two stars shows the shortest connection path between them
- DIRECTLY APPLICABLE: This is essentially what we want for GOT houses -- click Stark, click Lannister, see the chain of marriages/relationships connecting them

**Britroyals.com**
- URL: https://www.britroyals.com/royaltree.asp
- Features: British Royal family tree from Alfred the Great to Charles III (849-present), timeline, line of succession
- Key insight: Multi-dynasty spanning visualization with era-based segmentation

**Information is Beautiful Awards -- British Royal Family Tree**
- URL: https://www.informationisbeautifulawards.com/showcase/4315-british-royal-family-tree
- Features: Interactive genealogy showing connections with other European Houses, marriages between houses visible (unlike static trees)
- Key insight: Inter-house marriage visualization is the differentiator from static family trees

### 1D. Genealogy Software with Great Visualization

**BALKAN FamilyTreeJS** -- TOP COMMERCIAL OPTION
- URL: https://balkan.app/FamilyTreeJS
- GitHub: https://github.com/BALKANGraph/FamilyTreeJS
- Features: Zoom, expand/collapse nodes, mini-map navigation, multiple partner support, customizable nodes, search/filter, PDF/PNG/SVG/XML/JSON export, undo/redo, lazy loading for performance
- Key insight: Lazy loading is essential for 2,500+ nodes -- load on demand as user explores
- Has FamilyTreeJS 2 (preview) with likely improvements

**Family Chart (donatso)** -- TOP OPEN SOURCE OPTION
- URL: https://github.com/donatso/family-chart
- Docs: https://donatso.github.io/family-chart/
- Tech: D3.js-based
- Features: Interactive zoom/pan/navigation, customizable styling, code generation for React/Vue/HTML, WikiData integration (millions of historical figures), real historical family trees (British Royal Family, Einstein, da Vinci)
- Key insight: WikiData integration pattern could be extended to ASOIAF wiki data

**MyHeritage Relationship Diagram**
- Features: Visualize relationship between any two people in a tree, color-coded branches, now supports very large family trees (announced July 2024)
- Key insight: Two-person relationship pathfinding is one of the most-requested features in genealogy software

**react-family-tree + relatives-tree**
- NPM: https://www.npmjs.com/package/react-family-tree
- Companion: https://www.npmjs.com/package/relatives-tree (layout engine)
- Features: Automatic family arrangement, divorce/shared-kids support, generation alignment, color-coded family edges, non-colliding edges with offset, portrait support

**yFiles FamilyTreeLayout** -- ENTERPRISE GOLD STANDARD
- Docs: https://docs.yworks.com/yfiles-html/dguide/layout/family_tree_layout.html
- Features: Purpose-built genealogical layout algorithm, nodes = individuals + family-nodes, generation layers, supports adoptions and multiple marriages, 25 years of graph drawing expertise
- Pricing: Commercial license (expensive)
- Key insight: The "family node" concept (a node representing a marriage/union rather than a person) is the key data modeling insight for proper family tree layout

---

## 2. FAMILY TREE INTERACTION PATTERNS

### 2A. Handling Massive Multi-Generational Trees

**Progressive Disclosure (Most Important Pattern)**
- Start with dynasty-level overview (444 houses as clusters)
- Click a house to expand to key members
- Click a member to see their immediate family
- Never show all 2,504 characters at once

**Level-of-Detail (LOD) Zooming**
- Zoom level 1: Houses as colored circles/shields (444 nodes)
- Zoom level 2: Major characters within expanded house (top 5-10 per house by importance)
- Zoom level 3: Full family detail for selected branch
- Semantic zoom: Node visual changes at each level (shield -> name -> full card with portrait)

**Lazy Loading**
- Load character data on demand as branches are expanded
- Pre-fetch adjacent house data for smooth transitions
- Cache recently viewed branches

**GeneaQuilts Matrix Approach (Alternative for Power Users)**
- URL: https://aviz.fr/geneaquilts/
- Diagonally-filled matrix: rows = individuals, columns = nuclear families
- Can display several thousand individuals simultaneously
- Includes Bring & Slide interaction for fluid navigation
- Has been adopted by Gramps genealogy software
- Key insight: Matrix view as an alternative/complement to tree view for expert users exploring relationships at scale

### 2B. Collapse/Expand Mechanics

**G6 AntV CollapseExpand Behavior**
- URL: https://g6.antv.antgroup.com/en/manual/behavior/collapse-expand
- Double-click or single-click to toggle expand/collapse
- Manages hierarchy and reduces visual complexity
- "Combo" styles group nodes visually

**yWorks Subtree Collapsing**
- URL: https://www.yworks.com/pages/collapsing-subtrees-in-diagrams
- Hiding parts of data, showing on demand (drill-down)
- For tree-like data: expanding/collapsing subtrees is the most natural and powerful technique
- Zoom buttons (+/-) on every cluster for interactive navigation

**Best Practice: Animated Transitions**
- Smooth animations when expanding/collapsing prevent disorientation
- New nodes should "grow" from the parent node
- Collapsed nodes should "shrink" back

### 2C. Zooming from Dynasty-Level to Individual-Level

**Semantic Zoom Implementation:**
1. At full zoom-out: Show house sigils/shields as nodes with house name and member count
2. At medium zoom: Show top characters per house with names and relationship lines
3. At full zoom-in: Show detailed character cards with portraits, titles, status (alive/dead), and all relationships

**Fisheye Lens Approach**
- Research: https://www.academia.edu/17360835/Fisheye_Tree_Views_and_Lenses_for_Graph_Visualization
- Focus+context: Show selected area in detail while keeping surrounding context visible but compressed
- Smooth transition between focus and context regions
- Research shows focus+context display allows users to complete tasks significantly faster than zooming alone or overview+detail

### 2D. Highlighting Lineage Paths

**Shortest Path Highlighting (Royal Constellations Model)**
- Click person A, click person B
- BFS/Dijkstra finds shortest path
- Path edges highlight in distinct color (blue)
- Window lists all individuals on the path
- Animate the path discovery (edges light up sequentially)

**Ancestor/Descendant Highlighting**
- Click a character, option to "Show all ancestors" or "Show all descendants"
- Color-code by lineage: e.g., Sosa lineage in green, others dimmed
- Common ancestors get special treatment (gray boxes with darker outlines)
- Multiple paths to common ancestors shown simultaneously

**Ancestris Graph Tool**
- URL: https://docs.ancestris.org/books/user-guide/page/graph
- Shortest Path mode between any two individuals
- Path shown in blue with individual listing
- Can highlight multiple lineage paths simultaneously

### 2E. Cross-House Marriages (Inter-House Links)

**The Core Challenge:**
Standard tree layouts break when marriages cross between different family branches. This is THE key problem for GOT visualization (Starks marrying Tullys marrying Lannisters, etc.)

**Solutions:**
1. **Family Node Pattern (yFiles approach):** Create an intermediate "union" node between spouses. Both spouse nodes connect to the union node, and children descend from it. This keeps the tree structure clean even with cross-house marriages.

2. **Dual-Tree Layout (McGuffin & Balakrishnan research):** Display two trees (e.g., two houses) side by side with marriage links drawn as curved arcs between them. Interactive: select a person to see their tree rooted on them.

3. **Arc Diagram for Cross-Links:** Draw family trees normally, but render cross-house marriages as arcs above/below the tree. Different arc colors = different relationship types.

4. **Genogram Symbols:** Use standardized genogram notation where specific line styles indicate relationship types (solid = blood, dashed = marriage, zigzag = conflict, wavy = emotional bond).

### 2F. Color-Coding by House Affiliation

**Best Practices from Data Visualization Research:**
- Use qualitative (categorical) color palettes -- each house gets a distinct hue
- Limit to 7-10 primary house colors; group minor houses under their liege lord's color
- Maintain color consistency across all views
- Use the canonical GOT house colors where possible (Stark = gray, Lannister = gold, Targaryen = red/black, etc.)
- When a character changes allegiance, show dual-coloring (split node or border vs fill)
- Use desaturation/dimming for non-focused houses
- Ensure accessibility: pair colors with house sigil icons, not color alone

**Recommended Palette Strategy for 444 Houses:**
- Major houses (9 Great Houses): Distinct saturated colors
- Vassal houses: Lighter tints of their liege lord's color
- Minor/unknown houses: Neutral gray
- Night's Watch, Wildlings, etc.: Special category colors

---

## 3. RELATIONSHIP NETWORK VISUALIZATION

### 3A. Force-Directed Graph Best Practices for Large Datasets

**Cambridge Intelligence Guide (Must Read)**
- URL: https://cambridge-intelligence.com/visualize-large-networks/
- URL: https://cambridge-intelligence.com/big-graph-data-visualization/
- Five-step "data funnel": filter early, aggregate/remodel, choose visual models, declutter with filters/grouping, apply graph layouts

**Key Principles for 5,121 Edges:**
1. Never render all edges simultaneously -- filter by type, importance, or context
2. Use edge transparency (alpha) for dense regions
3. Consider edge weight thresholds -- only show strongest connections initially
4. Progressive disclosure: show more edges as user zooms in

### 3B. Handling 5,000+ Edges Without Visual Clutter

**Edge Bundling**
- Reference: https://www.data-to-viz.com/graph/edge_bundling.html
- Groups similar edges into polylines or spline curves
- Analogy: bundling electrical wires together, fanning them out at termini
- Reduces small-angle edge crossings and total drawing area
- Main algorithms: Force-Directed Edge Bundling, Hierarchical Edge Bundling, Multi-scale Edge Bundling
- G6 has a built-in edge bundling plugin: https://g6.antv.antgroup.com/en/manual/plugin/edge-bundling

**Edge Filtering Strategies:**
1. Filter by relationship type (show only marriages, only parent-child, only political alliances)
2. Filter by strength/weight (show only strong connections)
3. Filter by time period (only show relationships from specific book/season)
4. Show edges only for selected node's neighborhood (ego-network view)

**Visual Encoding for Edge Types:**
- Parent-child: Solid lines, downward direction
- Marriage: Dashed or double lines, horizontal
- Political alliance: Dotted lines
- Rivalry/conflict: Red lines or zigzag
- Killed by: Solid lines with arrowhead, red
- Use line style + color + thickness for multi-dimensional encoding

### 3C. Clustering and Community Detection

**Approaches:**
- Pre-compute house-based clustering (natural community structure)
- Use Louvain Method for algorithmic community detection (identify sub-communities within houses)
- Infomap algorithm: most reliable community detection
- Visualize clusters as convex hulls, background shading, or "combo" nodes

**Visual Techniques:**
- Background colored regions (swim lanes) for each house
- Force-directed layout with house-based gravity wells
- Clustered layout: pack intra-house members tightly, place inter-house links as bridges

### 3D. Graph Exploration UX

**Core Interactions (Cambridge Intelligence research):**
- URL: https://cambridge-intelligence.com/graph-visualization-ux-how-to-avoid-wrecking-your-graph-visualization/
- Start with 20-50 relevant nodes (not the full graph)
- Expand neighbors on demand (click node, show its connections)
- Filter by node type (character, house, event) and edge type
- Tooltips on hover for immediate context
- Contextual menus on right-click for deeper actions
- Search functionality with auto-expand to found nodes

**Preventing Visual Overload:**
1. Limit initial expansion depth
2. Group less important nodes
3. Remove central node and show connections through glyphs/styling
4. Use progressive disclosure consistently

---

## 4. TECHNICAL LIBRARIES -- COMPARISON AND RECOMMENDATIONS

### 4A. Library Performance Comparison (2,500 nodes / 5,000 edges)

| Library | Renderer | Max Comfortable Nodes | Layout Engine | Family Tree Support | Open Source |
|---------|----------|----------------------|---------------|--------------------|----|
| **Sigma.js** | WebGL | 50,000+ | Graphology | No built-in | Yes |
| **Cytoscape.js** | Canvas | ~10,000 | Built-in (multiple) | Via extensions | Yes |
| **D3-force** | SVG/Canvas | ~5,000 (SVG), ~20,000 (Canvas) | Force-directed | Manual | Yes |
| **G6 (AntV)** | Canvas/WebGL | 50,000+ | Built-in (many) + WASM/GPU | Built-in combo/tree | Yes |
| **Cosmograph/cosmos** | WebGL (GPU compute) | 1,000,000+ | GPU force-directed | No | Yes |
| **Ogma (Linkurious)** | WebGL | 100,000+ | Built-in (many) | Via grouping | Commercial |
| **yFiles** | SVG/Canvas/WebGL | 100,000+ | 15+ algorithms incl. FamilyTree | Purpose-built | Commercial |
| **React Flow** | SVG | ~5,000 | Via dagre/ELK.js | Via community libs | Yes |
| **vis.js** | Canvas | ~5,000 | Force-directed | No built-in | Yes |

### 4B. WebGL Graph Renderers (For Maximum Performance)

**Cosmograph (cosmos.gl)** -- Best for Raw Performance
- URL: https://cosmograph.app/
- GitHub: https://github.com/cosmosgl/graph
- All computation AND rendering on GPU (WebGL shaders)
- No CPU-GPU memory transfers -- major performance advantage
- Can handle 1M+ nodes in real-time on a laptop
- Joined OpenJS Foundation
- Limitation: Force-directed only; no hierarchical family tree layout

**G6 5.0 (AntV)** -- Best All-Rounder for This Project
- URL: https://github.com/antvis/G6
- Canvas + WebGL + SVG rendering (switchable at runtime)
- WASM + WebGPU acceleration for layouts
- Rust-implemented layouts for speed
- Built-in: CollapseExpand, edge bundling, combos (node grouping), multiple layout algorithms
- Has tree layouts, force layouts, and dagre-style hierarchical layouts
- Active development, good documentation

**Ogma (Linkurious)** -- Best Commercial Option
- URL: https://doc.linkurious.com/ogma/latest/
- WebGL-first rendering
- 100K+ nodes smooth performance
- Built-in: node grouping, edge grouping, transformations, filtering, visual clustering, LOD zooming
- Dedicated enterprise support
- Used by major fraud detection and intelligence platforms

**Graphistry** -- Best for Server-Side GPU Rendering
- URL: https://www.graphistry.com/
- Server-side GPU computation + WebGL client rendering
- 8M+ elements in browser, larger graphs on server
- Built-in: drilldowns, timebars, filtering
- Python integration (PyGraphistry) with Apache Arrow and RAPIDS
- Best for: Analysis/exploration mode, not for a public-facing website

### 4C. Hierarchical Layout Libraries

**dagre** (Simple, Popular)
- GitHub: https://github.com/dagrejs/dagre
- Directed graph layout -- hierarchical/tree-like
- Fast but limited configuration
- Good for: Quick org charts, simple trees
- Limitation: Not designed for family trees with cross-links; each generation may not align properly
- Known issue: https://github.com/dagrejs/dagre/issues/130 (family tree alignment problem)

**ELK.js** (Advanced, Flexible)
- React Flow integration: https://reactflow.dev/examples/layout/elkjs
- More layout algorithms than dagre (hierarchical, force-directed, circular, radial)
- Better handling of complex constraints
- Good for: Complex hierarchical structures with customization needs

**yFiles FamilyTreeLayout** (Purpose-Built)
- Best solution for pure family tree layout
- Handles generations, multiple marriages, adoptions natively
- Individual nodes + family union nodes arranged in generational layers
- Commercial license required

### 4D. Recommended Architecture for This Project

**Primary Recommendation: G6 5.0 (AntV)**
Rationale:
- Handles 2,500 nodes and 5,000 edges comfortably with WebGL
- Built-in combo/grouping for house-based clustering
- Built-in collapse/expand behavior
- Built-in edge bundling plugin
- Multiple layout algorithms (tree, force, dagre-style) in one library
- Active community, TypeScript support, React integration
- Free and open source

**Alternative: Sigma.js + Graphology (for pure network exploration)**
Rationale:
- Gephi Lite is built on this stack (proven at scale)
- Graphology provides graph algorithms (community detection, shortest path, centrality)
- Sigma.js handles rendering efficiently via WebGL
- Good for: A "network exploration" view alongside a separate family tree view

**Hybrid Approach (Best UX):**
- Family Tree View: Use `family-chart` (donatso) or custom D3-based layout for clean genealogy display
- Network Exploration View: Use G6 or Sigma.js for force-directed graph with filtering/clustering
- Toggle between views for same data

---

## 5. INNOVATIVE GRAPH UI PATTERNS

### 5A. Character Constellation Views

**Royal Constellations (THE Reference Implementation)**
- URL: https://royalconstellations.visualcinnamon.com/
- 3,000 "stars" representing people on a dark background
- Hover reveals name; click selects a person
- Click two people: animated shortest-path discovery between them
- Multiple shortest paths may exist; algorithm shows one
- Goes back to 1100 AD covering all European royalty
- DIRECT APPLICATION: Replace European royals with GOT characters. "Click Daenerys Targaryen, click Jon Snow -- watch the path light up showing their connection through Rhaegar"

**Netflix Dark Series -- Graph Analysis**
- Medium: https://meysamraz.medium.com/graph-analysis-and-relationship-extraction-from-dark-tv-series-a8b61dd45da9
- NLP-based relationship extraction from script/text
- Graph analysis revealing hidden connections across time periods
- Key insight: Temporal layers (past/present/future in Dark; different books/seasons in GOT) add a powerful dimension

### 5B. Six Degrees of Separation Pathfinding

**Implementation Approach:**
- BFS traversal: average social graph path is ~4.57 hops
- For GOT: "Find the shortest connection between Hodor and Cersei Lannister"
- Animate the BFS exploration (ripple effect from source node)
- Show the final path highlighted in a distinct color
- Display the chain: "Hodor -> Bran Stark -> Catelyn Stark -> [marriage] Eddard Stark -> [ward] Robert Baratheon -> [marriage] Cersei Lannister"

**UI Pattern:**
- Two search boxes: "From" and "To"
- "Find Connection" button
- Animated exploration ripple from source
- Path highlight with step-by-step breakdown
- Optional: Show ALL paths up to N hops (not just shortest)

### 5C. Animated Relationship Discovery

**Hover Highlighting:**
- Hover on a node: Immediately highlight all directly connected nodes and edges
- Dim all other nodes to ~20% opacity
- Different edge colors for different relationship types become visible
- Show edge labels on hover (relationship description)

**Click Expansion Animation:**
- Click node: Smooth animation expanding to show 1-hop neighbors
- New nodes "fly in" from the parent node position
- Edges draw from parent to children with a line-drawing animation
- Second click: Expand to 2-hop neighbors (with different visual treatment)

**Relationship Type Reveal:**
- Start with all relationships as thin gray lines
- Activate a relationship filter (e.g., "Show marriages")
- Marriage edges animate to their styled appearance (dashed, colored)
- Other edges fade out smoothly

### 5D. Graph + Timeline Combination

**Cambridge Intelligence Time Bar**
- URL: https://cambridge-intelligence.com/time/
- Time range slider filters the graph to show only activity in the chosen range
- Graph visualization automatically updates

**For GOT Application:**
- Timeline of books/seasons/events along the bottom
- Drag slider to a specific point: Graph shows only characters alive at that time
- Dead characters fade to ghost state or disappear
- New characters appear as they're introduced
- Relationships that form/break are animated
- "Play" button to watch the network evolve through the entire story

**TempoVis Pattern:**
- Node-link diagram + time-slider
- Navigate through time to see network snapshots
- Timeline graph linked to slider shows event density

**Small Multiples:**
- Side-by-side network snapshots at key story moments
- Enhanced with animation showing nodes/links joining or leaving
- Great for comparing "before and after" major events (Red Wedding, etc.)

### 5E. Focus and Context -- Detail + Overview

**Fisheye Distortion (D3)**
- Mike Bostock's implementation: https://bost.ocks.org/mike/fisheye/
- Selected area magnified, surrounding area compressed
- Smooth continuous transition (no jarring boundaries)
- Research finding: Focus+context allows significantly faster task completion vs. zoom+overview separately

**Minimap Pattern:**
- Small overview map in corner showing entire graph
- Rectangle indicator showing current viewport
- Click minimap to jump to area
- Essential for large graphs where zooming loses global context

**Compound Fisheye + Treemap**
- Research: https://www2.cs.arizona.edu/~kobourov/cfv-gd04.pdf
- Combines fisheye distortion with treemap for compound graphs
- Shows hierarchical structure (houses) while allowing detailed exploration of selected areas

**Recommended Implementation:**
- Primary: Semantic zoom (different content at different zoom levels)
- Secondary: Minimap for global orientation
- Tertiary: Optional fisheye lens mode for power users
- Essential: Smooth animated transitions between zoom levels

---

## 6. REFERENCE EXAMPLES -- AWARD-WINNING AND NOTABLE

### 6A. Information is Beautiful Award Winners

**Zoonotic Web (2024 Gold)**
- By Liuhuaying Yang
- Network visualization of pathogens and hosts
- Communities of zoonotic sources sharing similar agents
- Icons added to nodes for general audience accessibility
- Won Gold in Science, Technology & Health AND Gold for Impressive Individual
- Key takeaway: Even dense scientific networks can be made accessible with good icon/glyph design on nodes

**Cosmograph (Featured)**
- URL: https://www.informationisbeautifulawards.com/showcase/5231-cosmograph
- GPU-accelerated graph visualization tool
- Featured in the awards for its technical achievement

### 6B. Social Network Analysis Tools

**Gephi + Gephi Lite**
- URL: https://gephi.org/ (desktop) / https://github.com/gephi/gephi-lite (web)
- Gephi Lite v1.0 released October 2025
- Built on Sigma.js + Graphology
- Features: Community detection, centrality, layout algorithms
- Key insight: Export-to-web pipeline (Gephi desktop for analysis, Sigma.js for web publishing) is a proven pattern

**SocNetV**
- URL: https://socnetv.org/
- Community detection, hierarchical clustering, force-directed layouts (Kamada-Kawai, Fruchterman-Reingold)

**NodeXL**
- Web-based, shareable interactive data visualization
- Community clustering capabilities
- Useful for: Analyzing the GOT dataset offline, then exporting for web visualization

### 6C. Knowledge Graph Exploration Tools

**Neo4j Bloom**
- URL: https://neo4j.com/product/bloom/
- Natural language queries (no Cypher needed)
- GPU-powered physics and rendering
- Direct interaction: explore connections, inspect record details, edit data
- Hosted in browser or standalone
- Key insight: Natural language search ("Show me all Starks who married into other houses") is the ultimate UX for non-technical users

**AWS Graph Explorer**
- GitHub: https://github.com/aws/graph-explorer
- React-based, no graph query writing required
- Visualizes property graph and RDF data
- Key insight: The "explore connections without queries" pattern is now the expected baseline

**Flourish Network Charts**
- URL: https://flourish.studio/visualisations/network-charts/
- No-code interactive network graphs
- Hover, click, zoom, filter
- Good for: Quick prototyping and inspiration

### 6D. GOT-Specific Relationship Visualizations

**32 Game of Thrones Data Visualizations (Jeffrey Lancaster)**
- URL: https://medium.com/@jeffrey.lancaster/32-game-of-thrones-data-visualizations-f4ab6bc978d8
- Types: Force-directed character networks, chord diagrams, timelines, geographic maps, character screen time, word counts, kill counts
- All built with D3.js v4, all update dynamically with new data
- DIRECTLY RELEVANT: This is the most comprehensive existing GOT visualization project

**Game of Nodes (Social Network Analysis of GOT)**
- URL: https://gameofnodes.wordpress.com/2015/05/06/game-of-nodes-a-social-network-analysis-of-game-of-thrones/
- Academic-style network analysis: centrality measures, community detection, character importance ranking
- Key insight: PageRank and betweenness centrality effectively identify the "most important" characters for initial display

**A Song of Nodes and Edges**
- URL: https://www.dataskunkworks.com/latest-posts/blog-post-title-two-nkadc
- Network analysis of GOT with Gephi
- Community detection reveals geographic clusters

**Network Analysis of GOT Family Ties (R-based)**
- URL: https://shiring.github.io/networks/2017/05/15/got_final
- Family tie network analysis with R
- Visualization of family connections across houses

### 6E. GOT Interactive Maps (Related Reference)

**QuarterMaester**
- URL: https://quartermaester.info/
- Character path animation with timeline slider
- Spoiler control by chapter/episode
- Filter by house/region
- Key insight: The timeline slider + animation pattern should apply to the relationship graph too

**Atlas of Thrones**
- URL: https://atlasofthrones.com/
- GitHub: https://github.com/triestpa/Atlas-Of-Thrones
- Leaflet.js + PostGIS + Redis
- Google Maps-style UX applied to Westeros

---

## 7. ARCHITECTURAL RECOMMENDATIONS FOR THE GOT ATLAS REBUILD

### 7A. Recommended View Modes

1. **Dynasty View** (Default)
   - 444 houses as clusters/combo-nodes
   - Edges between houses represent total inter-house relationships
   - Edge thickness = number of connections
   - Click to expand a house
   - Layout: Force-directed with house-based gravity

2. **Family Tree View** (Per House)
   - Traditional genealogy layout for selected house
   - Generations in horizontal layers
   - Cross-house marriages shown as arcs to external nodes
   - Uses family-chart or custom dagre/ELK layout
   - Supports collapse/expand of branches

3. **Constellation View** (Exploration)
   - All characters as "stars" on dark background
   - Color = house affiliation
   - Brightness = importance (PageRank)
   - Click two characters: Animated pathfinding between them
   - Inspired by Royal Constellations

4. **Timeline View** (Temporal)
   - Graph + timeline slider
   - See relationships form/break over story time
   - Characters appear/disappear (births/deaths)
   - Events highlighted on timeline

5. **Ego-Network View** (Character Focus)
   - Select a character: See their complete relationship network
   - Concentric circles: 1-hop, 2-hop, 3-hop connections
   - Filter by relationship type
   - Radial layout centered on selected character

### 7B. Technical Stack Recommendation

```
PRIMARY LIBRARY: G6 5.0 (AntV)
  - Main rendering engine
  - Force-directed + hierarchical + tree layouts
  - Combo nodes for house grouping
  - CollapseExpand behavior
  - Edge bundling plugin
  - WebGL rendering for performance

LAYOUT SUPPLEMENT: ELK.js
  - For clean family tree hierarchical layout
  - Better generation alignment than dagre
  - Used in Family Tree View mode

GRAPH ALGORITHMS: Graphology
  - Shortest path (BFS/Dijkstra)
  - Community detection (Louvain)
  - Centrality measures (PageRank, betweenness)
  - Used for data preprocessing and pathfinding

ALTERNATIVE CONSIDERATION: Sigma.js v3 + Graphology
  - If pure WebGL performance is needed
  - Gephi Lite ecosystem proven at scale
  - Good for Network Exploration View

DATA LAYER: Consider Neo4j or a graph data structure in-memory
  - Graph queries are natural for relationship data
  - Web of Westeros already proved Neo4j works well for GOT data
```

### 7C. Key UX Features to Implement (Priority Order)

1. **House-based clustering with expand/collapse** -- The most critical feature for managing 444 houses
2. **Relationship type filtering** -- Toggle parent-child, marriage, political, rival, etc.
3. **Two-person pathfinding** -- "How is X connected to Y?" with animated path
4. **Semantic zoom** -- Different visual detail at different zoom levels
5. **Character search with auto-navigate** -- Type a name, graph pans and highlights
6. **Color-coding by house** -- Consistent, accessible color palette
7. **Spoiler controls** -- Filter by book/season to hide future events
8. **Minimap** -- Overview for orientation in the full graph
9. **Timeline integration** -- See the network at different story points
10. **Edge bundling** -- Reduce visual clutter in dense regions

### 7D. Performance Targets

For 2,504 nodes and 5,121 edges:
- G6 with WebGL: Should handle this comfortably (designed for 50K+)
- Sigma.js: Also comfortable at this scale
- Initial render: < 2 seconds
- Interaction response: < 100ms
- Layout computation: < 3 seconds for force-directed on full graph
- Use Web Workers for layout computation to avoid blocking UI
- Lazy-load character detail data (portraits, bios) on demand

---

## SOURCES

### Interactive Family Trees
- [Jeffrey Lancaster GOT Visualizations](https://jeffreylancaster.github.io/game-of-thrones/)
- [Web of Westeros (GitHub)](https://github.com/lukephelan/web-of-westeros)
- [GOT Family Tree on Vercel](https://game-of-thrones-tree.vercel.app/)
- [LotrProject](http://lotrproject.com/)
- [Monarchy Charts Middle-Earth](https://monarchycharts.com/middle-earth)
- [Royal Constellations](https://royalconstellations.visualcinnamon.com/)
- [Britroyals](https://www.britroyals.com/royaltree.asp)
- [British Royal Family Tree (IIB Awards)](https://www.informationisbeautifulawards.com/showcase/4315-british-royal-family-tree)

### Technical Libraries
- [G6 5.0 (AntV)](https://github.com/antvis/G6)
- [Sigma.js](https://www.sigmajs.org/)
- [Cosmograph](https://cosmograph.app/)
- [Ogma (Linkurious)](https://doc.linkurious.com/ogma/latest/)
- [yFiles Family Tree Layout](https://docs.yworks.com/yfiles-html/dguide/layout/family_tree_layout.html)
- [BALKAN FamilyTreeJS](https://balkan.app/FamilyTreeJS)
- [family-chart (donatso)](https://github.com/donatso/family-chart)
- [react-family-tree](https://www.npmjs.com/package/react-family-tree)
- [dagre](https://github.com/dagrejs/dagre)
- [ELK.js](https://reactflow.dev/examples/layout/elkjs)
- [Gephi Lite](https://github.com/gephi/gephi-lite)

### Graph Visualization Best Practices
- [Cambridge Intelligence: Visualize Large Networks](https://cambridge-intelligence.com/visualize-large-networks/)
- [Cambridge Intelligence: Graph Visualization UX](https://cambridge-intelligence.com/graph-visualization-ux-how-to-avoid-wrecking-your-graph-visualization/)
- [Cambridge Intelligence: Big Graph Data](https://cambridge-intelligence.com/big-graph-data-visualization/)
- [Cambridge Intelligence: Dynamic Networks](https://cambridge-intelligence.com/methods-visualizing-dynamic-networks/)
- [How to Visualize a Graph with a Million Nodes (Nightingale)](https://nightingaledvs.com/how-to-visualize-a-graph-with-a-million-nodes/)
- [Edge Bundling (data-to-viz)](https://www.data-to-viz.com/graph/edge_bundling.html)
- [Fisheye Views for Graph Visualization](https://www.academia.edu/17360835/Fisheye_Tree_Views_and_Lenses_for_Graph_Visualization)

### Research Papers & Analysis
- [GeneaQuilts](https://aviz.fr/geneaquilts/)
- [Interactive Visualization of Genealogical Graphs (McGuffin)](https://www.dgp.toronto.edu/~mjmcguff/research/genealogyVis/genealogyVis.pdf)
- [Gramps New Visualization Techniques](https://www.gramps-project.org/wiki/index.php/GEPS_030:_New_Visualization_Techniques)
- [Graph Visualization Efficiency (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC12061801/)
- [JS Library Comparison (Cylynx)](https://www.cylynx.io/blog/a-comparison-of-javascript-graph-network-visualisation-libraries/)

### GOT Data & Network Analysis
- [Jeffrey Lancaster GOT Datasets (GitHub)](https://github.com/jeffreylancaster/game-of-thrones)
- [Game of Nodes](https://gameofnodes.wordpress.com/2015/05/06/game-of-nodes-a-social-network-analysis-of-game-of-thrones/)
- [A Song of Nodes and Edges](https://www.dataskunkworks.com/latest-posts/blog-post-title-two-nkadc)
- [GOT Network Analysis (R)](https://shiring.github.io/networks/2017/05/15/got_final)
- [GOT Force-Directed Graph (D3 Gist)](https://gist.github.com/mohdsanadzakirizvi/6fc325042ce110e1afc1a7124d087130)

### Knowledge Graph & Exploration Tools
- [Neo4j Bloom](https://neo4j.com/product/bloom/)
- [AWS Graph Explorer](https://github.com/aws/graph-explorer)
- [Graphistry](https://www.graphistry.com/)
- [Flourish Network Charts](https://flourish.studio/visualisations/network-charts/)

### GOT Interactive Maps (Related)
- [QuarterMaester](https://quartermaester.info/)
- [Atlas of Thrones](https://atlasofthrones.com/)
- [The Game of Thrones Map](https://thegameofthronesmap.com/)

### Color & Design
- [Datawrapper Color Guide](https://www.datawrapper.de/blog/colors-for-data-vis-style-guides)
- [8 Rules for Color in Data Visualization](https://towardsdatascience.com/8-rules-for-optimal-use-of-color-in-data-visualization-b283ae1fc1e2/)
- [Information is Beautiful Awards 2024](https://www.informationisbeautifulawards.com/awards/2024)
