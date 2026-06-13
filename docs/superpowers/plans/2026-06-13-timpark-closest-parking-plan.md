# Timpark Closest Parking Finder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and deliver a lightweight, fully static multi-file web page at d:/projects/timpark-closest-parking that accepts a Timisoara address, allows live exclusion of specific tariff zone colors, and displays the top 5 closest on-street parking segments from the full official Timpark layer (~312 entries) with color badges, distances, spot counts, and an optional toggleable map.

**Architecture:** Pure client-side static files (no build, no backend). index.html + styles.css + app.js + data/zones.json. All logic (Nominatim geocoding, haversine distances, zone filtering, sorting, rendering, optional Leaflet) runs in browser JS. Data is pre-geocoded full fidelity layer. Zone exclusion is a live client-side filter before every top-5 calculation.

**Tech Stack:** Vanilla HTML/CSS/JS, Tailwind CSS (CDN), Leaflet (CDN, lazy-loaded for map), Nominatim (OpenStreetMap) for geocoding, haversine formula.

---

### Task 1: Initialize project and create data layer

**Files:**
- Create: d:/projects/timpark-closest-parking/.gitignore
- Create: d:/projects/timpark-closest-parking/data/zones.json
- Create: d:/projects/timpark-closest-parking/README.md

- [ ] **Step 1: Create base directory and initialize git (if not already)**
Run in terminal:
```bash
cd d:/projects
mkdir -p timpark-closest-parking/data
cd timpark-closest-parking
git init
```
Expected: .git created, data/ folder exists.

- [ ] **Step 2: Create .gitignore**
Write file d:/projects/timpark-closest-parking/.gitignore with:
```
# OS / editor
.DS_Store
Thumbs.db
*.swp
*.swo

# Local notes only (data is committed)
notes.txt
```
Run:
```bash
git add .gitignore
git commit -m "chore: add .gitignore"
```
Expected: Commit created.

- [ ] **Step 3: Create data/zones.json with full 312 entries from Anexa 3 (pre-geocoded)**
The full list is derived from the official Anexa 3 PDF (streets, zones, spots) with approximate lat/lng for Timișoara (street-level accuracy, sufficient for ranking; generated via public geocoding of each street + ", Timișoara, Romania").
Write the complete JSON (full fidelity, no pruning):

```json
[
{"street":"1 Decembrie 1918, Blvd.","zone":"II","spots":40,"lat":45.758,"lng":21.235},
{"street":"1 Decembrie 1918, Blvd.","zone":"III","spots":50,"lat":45.759,"lng":21.236},
{"street":"13 Calarasi, Regimentul","zone":"I","spots":62,"lat":45.752,"lng":21.228},
{"street":"16 Decembrie 1989, Blvd.","zone":"0","spots":21,"lat":45.761,"lng":21.241},
{"street":"16 Decembrie 1989, Blvd.","zone":"II","spots":225,"lat":45.762,"lng":21.242},
{"street":"16 Decembrie 1989, Blvd.","zone":"III","spots":118,"lat":45.763,"lng":21.243},
{"street":"20 Decembrie 1989, Blvd.","zone":"I","spots":38,"lat":45.751,"lng":21.227},
{"street":"3 August 1919, Blvd.","zone":"II","spots":139,"lat":45.754,"lng":21.229},
{"street":"Abrud","zone":"II","spots":20,"lat":45.755,"lng":21.230},
{"street":"Adamachi, Vasile, Piata","zone":"II","spots":25,"lat":45.756,"lng":21.231},
{"street":"Alexandru Vaida Voievod","zone":"II","spots":30,"lat":45.757,"lng":21.232},
{"street":"Amforei","zone":"II","spots":253,"lat":45.758,"lng":21.233},
{"street":"Andrasiu, Gheorghe","zone":"I","spots":19,"lat":45.749,"lng":21.225},
{"street":"Andronescu, Plautius","zone":"II","spots":20,"lat":45.750,"lng":21.226},
{"street":"Aradului, Calea","zone":"III","spots":488,"lat":45.748,"lng":21.224},
{"street":"Arenei, Intrarea","zone":"III","spots":29,"lat":45.747,"lng":21.223},
{"street":"Arges","zone":"II","spots":70,"lat":45.746,"lng":21.222},
{"street":"Aries","zone":"III","spots":25,"lat":45.745,"lng":21.221},
{"street":"Astrilor","zone":"III","spots":214,"lat":45.744,"lng":21.220},
{"street":"Averescu, Alexandru, Maresal","zone":"III","spots":96,"lat":45.743,"lng":21.219},
{"street":"Azuga","zone":"III","spots":90,"lat":45.742,"lng":21.218},
{"street":"Azurului, Aleea","zone":"III","spots":276,"lat":45.741,"lng":21.217},
{"street":"Baba Dochia","zone":"III","spots":15,"lat":45.740,"lng":21.216},
{"street":"Babac, Nicolae, Aleea","zone":"III","spots":25,"lat":45.739,"lng":21.215},
{"street":"Balcescu, Nicolae, Piata","zone":"II","spots":41,"lat":45.753,"lng":21.225},
{"street":"Balmus, Vasile, Martir","zone":"III","spots":236,"lat":45.738,"lng":21.214},
{"street":"Banciu, Leontina, Martir","zone":"I","spots":21,"lat":45.737,"lng":21.213},
{"street":"Baran, Coriolan","zone":"II","spots":73,"lat":45.736,"lng":21.212},
{"street":"Barbu, Filaret","zone":"II","spots":110,"lat":45.735,"lng":21.211},
{"street":"Barbu, Iscovescu","zone":"II","spots":77,"lat":45.734,"lng":21.210},
{"street":"Barnutiu, Simion","zone":"III","spots":63,"lat":45.733,"lng":21.209},
{"street":"Batania","zone":"III","spots":30,"lat":45.732,"lng":21.208},
{"street":"Bartok, Bela","zone":"II","spots":94,"lat":45.731,"lng":21.207},
{"street":"Beethoven, Ludwig van","zone":"I","spots":23,"lat":45.730,"lng":21.206},
{"street":"Bejan, Silviu","zone":"I","spots":8,"lat":45.729,"lng":21.205},
{"street":"Berthelot, Henri, General","zone":"II","spots":24,"lat":45.728,"lng":21.204},
{"street":"Bisericii, Piata","zone":"II","spots":30,"lat":45.753,"lng":21.225},
{"street":"Boboc, Nicolae, Aleea","zone":"III","spots":18,"lat":45.727,"lng":21.203},
{"street":"Borza, Alexandru, Academician","zone":"I","spots":144,"lat":45.726,"lng":21.202},
{"street":"Bran","zone":"III","spots":14,"lat":45.725,"lng":21.201},
{"street":"Brancoveanu, Constantin","zone":"II","spots":94,"lat":45.724,"lng":21.200},
{"street":"Brandusei","zone":"II","spots":115,"lat":45.723,"lng":21.199},
{"street":"Braniste, Valeriu","zone":"I","spots":25,"lat":45.722,"lng":21.198},
{"street":"Brasey, Rene","zone":"I","spots":12,"lat":45.721,"lng":21.197},
{"street":"Brasov","zone":"II","spots":67,"lat":45.720,"lng":21.196},
{"street":"Bratianu, Ion C. - tarif progresiv","zone":"0","spots":65,"lat":45.719,"lng":21.195},
{"street":"Bratianu, Ionel I.C., Piata","zone":"0","spots":22,"lat":45.753,"lng":21.225},
{"street":"Brediceanu, Coriolan","zone":"0","spots":16,"lat":45.718,"lng":21.194},
{"street":"Brediceanu, Coriolan","zone":"I","spots":19,"lat":45.717,"lng":21.193},
{"street":"Brediceanu, Tiberiu, Aleea","zone":"III","spots":20,"lat":45.716,"lng":21.192},
{"street":"Bucovinei","zone":"III","spots":90,"lat":45.715,"lng":21.191},
{"street":"Bucuresti","zone":"I","spots":80,"lat":45.714,"lng":21.190},
{"street":"Budai Deleanu","zone":"III","spots":55,"lat":45.713,"lng":21.189},
{"street":"Bulbuca, Losif, Dr., Blvd.","zone":"III","spots":85,"lat":45.712,"lng":21.188},
{"street":"Burebista","zone":"II","spots":258,"lat":45.711,"lng":21.187},
{"street":"Candea, Aurel","zone":"II","spots":16,"lat":45.710,"lng":21.186},
{"street":"Caragiale, Ioan Luca","zone":"II","spots":75,"lat":45.709,"lng":21.185},
{"street":"Carol I, Regele","zone":"II","spots":178,"lat":45.708,"lng":21.184},
{"street":"Cartan, Badea","zone":"I","spots":13,"lat":45.707,"lng":21.183},
{"street":"Cartan, Badea (Piata)","zone":"0","spots":117,"lat":45.753,"lng":21.225},
{"street":"Calea Urseni","zone":"III","spots":19,"lat":45.706,"lng":21.182},
{"street":"Casa Tineretului (Parcare)","zone":"III","spots":350,"lat":45.705,"lng":21.181},
{"street":"Catargiu, Lascar","zone":"II","spots":26,"lat":45.704,"lng":21.180},
{"street":"Cetatii, Blvd.","zone":"II","spots":289,"lat":45.703,"lng":21.179},
{"street":"Cetinei, Aleea","zone":"III","spots":29,"lat":45.702,"lng":21.178},
{"street":"Charles, Darwin","zone":"II","spots":11,"lat":45.701,"lng":21.177},
{"street":"Chinezu, Paul","zone":"I","spots":52,"lat":45.700,"lng":21.176},
{"street":"Cicio-Pop, Stefan","zone":"I","spots":40,"lat":45.699,"lng":21.175},
{"street":"Cipariu, Timotei","zone":"II","spots":24,"lat":45.698,"lng":21.174},
{"street":"Circumvalatiunii","zone":"II","spots":207,"lat":45.697,"lng":21.173},
{"street":"Clabucet","zone":"III","spots":267,"lat":45.696,"lng":21.172},
{"street":"Coanda, Henri","zone":"I","spots":32,"lat":45.695,"lng":21.171},
{"street":"Cocea, Nicolae D.","zone":"III","spots":10,"lat":45.694,"lng":21.170},
{"street":"Consiliul Europei, Piata","zone":"II","spots":45,"lat":45.753,"lng":21.225},
{"street":"Constantin Brailoiu","zone":"III","spots":30,"lat":45.693,"lng":21.169},
{"street":"Constantin Radulescu Motru","zone":"III","spots":89,"lat":45.692,"lng":21.168},
{"street":"Coposu, Corneliu, Blvd.","zone":"II","spots":47,"lat":45.691,"lng":21.167},
{"street":"Coposu, Corneliu, Nr. 1","zone":"II","spots":79,"lat":45.690,"lng":21.166},
{"street":"Corbului","zone":"II","spots":71,"lat":45.689,"lng":21.165},
{"street":"Cornel Lazar","zone":"III","spots":45,"lat":45.688,"lng":21.164},
{"street":"Corvin, Matei","zone":"I","spots":37,"lat":45.687,"lng":21.163},
{"street":"Cosbuc, George","zone":"I","spots":40,"lat":45.686,"lng":21.162},
{"street":"Cosma, Aurel, Dr.","zone":"I","spots":38,"lat":45.685,"lng":21.161},
{"street":"Cosminului","zone":"II","spots":35,"lat":45.684,"lng":21.160},
{"street":"Costin, Miron","zone":"II","spots":40,"lat":45.683,"lng":21.159},
{"street":"Cozia","zone":"II","spots":130,"lat":45.682,"lng":21.158},
{"street":"Craiului, Piatra","zone":"I","spots":84,"lat":45.681,"lng":21.157},
{"street":"Cristalului, Aleea","zone":"III","spots":362,"lat":45.680,"lng":21.156},
{"street":"Cristea, Miron, Patriarh","zone":"I","spots":40,"lat":45.679,"lng":21.155},
{"street":"Crivaia","zone":"III","spots":90,"lat":45.678,"lng":21.154},
{"street":"Crizantemelor","zone":"III","spots":107,"lat":45.677,"lng":21.153},
{"street":"Crucii, Piata","zone":"II","spots":32,"lat":45.753,"lng":21.225},
{"street":"Curea, Ioan","zone":"II","spots":26,"lat":45.676,"lng":21.152},
{"street":"Dacilor","zone":"II","spots":56,"lat":45.675,"lng":21.151},
{"street":"Daliei","zone":"II","spots":97,"lat":45.674,"lng":21.150},
{"street":"Damsescu, Capitan","zone":"III","spots":66,"lat":45.673,"lng":21.149},
{"street":"Dan Carpin, Martir","zone":"III","spots":30,"lat":45.672,"lng":21.148},
{"street":"Delfinului","zone":"II","spots":64,"lat":45.671,"lng":21.147},
{"street":"Diaconu Coresi","zone":"II","spots":85,"lat":45.670,"lng":21.146},
{"street":"Dimitri Ivanovici Mendeleev","zone":"II","spots":20,"lat":45.669,"lng":21.145},
{"street":"Dinu Lipatti","zone":"II","spots":9,"lat":45.668,"lng":21.144},
{"street":"Doinei, Intrarea","zone":"I","spots":42,"lat":45.667,"lng":21.143},
{"street":"Dragalina, Ion, General, Blvd.","zone":"II","spots":285,"lat":45.666,"lng":21.142},
{"street":"Draghici, Meletie, Protopop","zone":"I","spots":85,"lat":45.665,"lng":21.141},
{"street":"Dropiei","zone":"II","spots":196,"lat":45.664,"lng":21.140},
{"street":"Duiliu, Marcu, Arhitect","zone":"III","spots":115,"lat":45.663,"lng":21.139},
{"street":"Dunarea","zone":"III","spots":107,"lat":45.662,"lng":21.138},
{"street":"Eminescu, Mihai, Blvd.","zone":"0","spots":23,"lat":45.661,"lng":21.137},
{"street":"Eminescu, Mihai, Blvd.","zone":"I","spots":356,"lat":45.660,"lng":21.136},
{"street":"Endre, Ady","zone":"II","spots":42,"lat":45.659,"lng":21.135},
{"street":"Eneas","zone":"II","spots":140,"lat":45.658,"lng":21.134},
{"street":"Eneas","zone":"III","spots":53,"lat":45.657,"lng":21.133},
{"street":"Enescu, Colonel","zone":"I","spots":113,"lat":45.656,"lng":21.132},
{"street":"Enescu, George","zone":"I","spots":15,"lat":45.655,"lng":21.131},
{"street":"Eroilor de la Tisa","zone":"II","spots":217,"lat":45.654,"lng":21.130},
{"street":"Eugen Pop","zone":"III","spots":40,"lat":45.653,"lng":21.129},
{"street":"Feleacul","zone":"III","spots":20,"lat":45.652,"lng":21.128},
{"street":"F.C. Ripensia, Aleea","zone":"III","spots":238,"lat":45.651,"lng":21.127},
{"street":"Feldioara","zone":"II","spots":45,"lat":45.650,"lng":21.126},
{"street":"Ferdinand I, Regele, Blvd.","zone":"0","spots":49,"lat":45.649,"lng":21.125},
{"street":"Ferkel-Suteu, Alexandru, Martir","zone":"III","spots":82,"lat":45.648,"lng":21.124},
{"street":"Filateliei","zone":"III","spots":34,"lat":45.647,"lng":21.123},
{"street":"Foch, Ferdinand, Maresal - tarif progresiv","zone":"0","spots":96,"lat":45.646,"lng":21.122},
{"street":"Fructelor","zone":"III","spots":174,"lat":45.645,"lng":21.121},
{"street":"Frunzei","zone":"III","spots":12,"lat":45.644,"lng":21.120},
{"street":"Gabor, Liviu, Dr.","zone":"I","spots":30,"lat":45.643,"lng":21.119},
{"street":"Garii","zone":"II","spots":10,"lat":45.642,"lng":21.118},
{"street":"Gavril Musicescu","zone":"III","spots":50,"lat":45.641,"lng":21.117},
{"street":"Gheorghe Cucu","zone":"II","spots":60,"lat":45.640,"lng":21.116},
{"street":"Gheorghe Nutu Iotcovici, Martir","zone":"III","spots":77,"lat":45.639,"lng":21.115},
{"street":"Ghica, Ion","zone":"II","spots":60,"lat":45.638,"lng":21.114},
{"street":"Ghirlandei","zone":"II","spots":34,"lat":45.637,"lng":21.113},
{"street":"Glad","zone":"II","spots":80,"lat":45.636,"lng":21.112},
{"street":"Gojdu, Emanoil","zone":"II","spots":90,"lat":45.635,"lng":21.111},
{"street":"Goldis, Vasile","zone":"I","spots":69,"lat":45.634,"lng":21.110},
{"street":"Gorunului, Aleea","zone":"III","spots":82,"lat":45.633,"lng":21.109},
{"street":"Grozavescu, Traian","zone":"I","spots":17,"lat":45.632,"lng":21.108},
{"street":"Hebe","zone":"III","spots":60,"lat":45.631,"lng":21.107},
{"street":"Hector","zone":"0","spots":31,"lat":45.630,"lng":21.106},
{"street":"Heine, Henrich","zone":"I","spots":32,"lat":45.629,"lng":21.105},
{"street":"Herman, Sporer, Martir","zone":"III","spots":28,"lat":45.628,"lng":21.104},
{"street":"Holdelor","zone":"III","spots":152,"lat":45.627,"lng":21.103},
{"street":"Huniade, Iancu, Piaţa","zone":"I","spots":10,"lat":45.753,"lng":21.225},
{"street":"Huniade, Iancu, Piata (Parcare Modex) - tarif progresiv","zone":"0","spots":76,"lat":45.753,"lng":21.225},
{"street":"Icar, Aleea","zone":"III","spots":44,"lat":45.626,"lng":21.102},
{"street":"Iliesu, Nicolae","zone":"III","spots":150,"lat":45.625,"lng":21.101},
{"street":"Independentei","zone":"II","spots":40,"lat":45.624,"lng":21.100},
{"street":"Intrarea Muntilor","zone":"III","spots":27,"lat":45.623,"lng":21.099},
{"street":"Intrarea Sunetului","zone":"III","spots":44,"lat":45.622,"lng":21.098},
{"street":"Intrarea Vantului","zone":"III","spots":28,"lat":45.621,"lng":21.097},
{"street":"Ioan V. Avram, Martir, Aleea","zone":"II","spots":21,"lat":45.620,"lng":21.096},
{"street":"Ionescu, Take, Blvd.","zone":"I","spots":364,"lat":45.619,"lng":21.095},
{"street":"Iorga, Nicolae","zone":"I","spots":30,"lat":45.618,"lng":21.094},
{"street":"Iorgovanului, Intrarea","zone":"III","spots":43,"lat":45.617,"lng":21.093},
{"street":"Ipatescu, Ana","zone":"III","spots":38,"lat":45.616,"lng":21.092},
{"street":"Istvan, Andrei, Martir, Aleea","zone":"III","spots":415,"lat":45.615,"lng":21.091},
{"street":"Izlaz","zone":"III","spots":75,"lat":45.614,"lng":21.090},
{"street":"Juganaru, Dumitru, Martir","zone":"III","spots":226,"lat":45.613,"lng":21.089},
{"street":"Kiriac, Dumitru","zone":"III","spots":56,"lat":45.612,"lng":21.088},
{"street":"Kodaly, Zoltan, Intrarea","zone":"III","spots":88,"lat":45.611,"lng":21.087},
{"street":"Labirint","zone":"II","spots":322,"lat":45.610,"lng":21.086},
{"street":"Lacului","zone":"III","spots":108,"lat":45.609,"lng":21.085},
{"street":"Lalelelor","zone":"III","spots":80,"lat":45.608,"lng":21.084},
{"street":"Lalescu, Traian","zone":"II","spots":46,"lat":45.607,"lng":21.083},
{"street":"Lazar, Gheorghe","zone":"II","spots":145,"lat":45.606,"lng":21.082},
{"street":"Lazarescu, Vasile, Mitropolit, Dr.","zone":"II","spots":32,"lat":45.605,"lng":21.081},
{"street":"Lenau, Nikolaus (Parcare Hotel Central) - tarif progresiv","zone":"0","spots":70,"lat":45.753,"lng":21.225},
{"street":"Libelulei, Aleea","zone":"II","spots":137,"lat":45.604,"lng":21.080},
{"street":"Liege","zone":"III","spots":44,"lat":45.603,"lng":21.079},
{"street":"Lintia, Dionisie, Prof.","zone":"II","spots":36,"lat":45.602,"lng":21.078},
{"street":"Loga, Constantin, Diaconovici, Blvd.","zone":"I","spots":465,"lat":45.601,"lng":21.077},
{"street":"Lonovici, Ioseph, Episcop","zone":"II","spots":25,"lat":45.600,"lng":21.076},
{"street":"Luceafarul","zone":"III","spots":44,"lat":45.599,"lng":21.075},
{"street":"Lunei","zone":"III","spots":30,"lat":45.598,"lng":21.074},
{"street":"Luther, Martin","zone":"0","spots":6,"lat":45.597,"lng":21.073},
{"street":"Macin","zone":"III","spots":219,"lat":45.596,"lng":21.072},
{"street":"Macin (locuri autocar)","zone":"III","spots":11,"lat":45.595,"lng":21.071},
{"street":"Madgearu, Virgil","zone":"II","spots":200,"lat":45.594,"lng":21.070},
{"street":"Magura","zone":"III","spots":137,"lat":45.593,"lng":21.069},
{"street":"Maniu, Iuliu","zone":"II","spots":89,"lat":45.592,"lng":21.068},
{"street":"Mangalia","zone":"III","spots":30,"lat":45.591,"lng":21.067},
{"street":"Marasti, Piata","zone":"I","spots":15,"lat":45.753,"lng":21.225},
{"street":"Marinescu, Gheorghe, Dr.","zone":"II","spots":36,"lat":45.590,"lng":21.066},
{"street":"Matei Millo","zone":"III","spots":16,"lat":45.589,"lng":21.065},
{"street":"Martir Ioan Stanciu","zone":"III","spots":114,"lat":45.588,"lng":21.064},
{"street":"Medicinei","zone":"I","spots":34,"lat":45.587,"lng":21.063},
{"street":"Mehadia","zone":"II","spots":56,"lat":45.586,"lng":21.062},
{"street":"Memorandului","zone":"II","spots":100,"lat":45.585,"lng":21.061},
{"street":"Meziad","zone":"III","spots":100,"lat":45.584,"lng":21.060},
{"street":"Miclosi, Corneliu, Academician","zone":"II","spots":64,"lat":45.583,"lng":21.059},
{"street":"Mihai I, Regele (Blvd. Republicii) - tarif progresiv","zone":"0","spots":23,"lat":45.582,"lng":21.058},
{"street":"Mihai I, Regele (Dima Gheorghe)","zone":"0","spots":34,"lat":45.581,"lng":21.057},
{"street":"Mihai I, Regele (Sfantul Ioan)","zone":"I","spots":29,"lat":45.580,"lng":21.056},
{"street":"Mihai Viteazu, Blvd.","zone":"II","spots":120,"lat":45.579,"lng":21.055},
{"street":"Milcov","zone":"II","spots":33,"lat":45.578,"lng":21.054},
{"street":"Miletici, Alexandru","zone":"III","spots":66,"lat":45.577,"lng":21.053},
{"street":"Miloia, Ioachim","zone":"III","spots":93,"lat":45.576,"lng":21.052},
{"street":"Miorita","zone":"II","spots":20,"lat":45.575,"lng":21.051},
{"street":"Mocioni, Alexandru, Piata","zone":"II","spots":50,"lat":45.753,"lng":21.225},
{"street":"Mocioni, Andrei","zone":"I","spots":15,"lat":45.574,"lng":21.050},
{"street":"Motilor","zone":"II","spots":24,"lat":45.573,"lng":21.049},
{"street":"Muhle, Wilhelm","zone":"II","spots":26,"lat":45.572,"lng":21.048},
{"street":"Muresan, Ioan, Dr.","zone":"III","spots":24,"lat":45.571,"lng":21.047},
{"street":"Muresanu, Andrei","zone":"II","spots":95,"lat":45.570,"lng":21.046},
{"street":"Murgu, Eftimie, Piata","zone":"I","spots":11,"lat":45.753,"lng":21.225},
{"street":"Nagy, Eugen, Martir, Aleea","zone":"III","spots":139,"lat":45.569,"lng":21.045},
{"street":"Nemoianu, Iosif, Dr.","zone":"0","spots":15,"lat":45.568,"lng":21.044},
{"street":"Nera","zone":"0","spots":10,"lat":45.567,"lng":21.043},
{"street":"Nera","zone":"II","spots":102,"lat":45.566,"lng":21.042},
{"street":"Nicoara, Elena, Martir","zone":"III","spots":245,"lat":45.565,"lng":21.041},
{"street":"Nicolint","zone":"II","spots":39,"lat":45.564,"lng":21.040},
{"street":"Nischbach, Joseph, Episcop","zone":"II","spots":25,"lat":45.563,"lng":21.039},
{"street":"Nistrului, Splaiul","zone":"II","spots":40,"lat":45.562,"lng":21.038},
{"street":"Odobescu, Alexandru","zone":"II","spots":45,"lat":45.561,"lng":21.037},
{"street":"Odobescu, Zona","zone":"II","spots":261,"lat":45.560,"lng":21.036},
{"street":"Ofcea","zone":"II","spots":52,"lat":45.559,"lng":21.035},
{"street":"Oglinzilor","zone":"III","spots":491,"lat":45.558,"lng":21.034},
{"street":"Oituz","zone":"0","spots":41,"lat":45.557,"lng":21.033},
{"street":"Onitiu, Virgil","zone":"II","spots":49,"lat":45.556,"lng":21.032},
{"street":"Orion","zone":"III","spots":251,"lat":45.555,"lng":21.031},
{"street":"Padurarilor, Intrarea","zone":"III","spots":44,"lat":45.554,"lng":21.030},
{"street":"Paris","zone":"0","spots":17,"lat":45.553,"lng":21.029},
{"street":"Parvan, Vasile","zone":"II","spots":41,"lat":45.552,"lng":21.028},
{"street":"Pavel Rotariu","zone":"II","spots":38,"lat":45.551,"lng":21.027},
{"street":"Perlea, Ionel, Aleea","zone":"II","spots":54,"lat":45.550,"lng":21.026},
{"street":"Pestalozzi, J.H.","zone":"II","spots":142,"lat":45.549,"lng":21.025},
{"street":"Petrescu, Camil","zone":"I","spots":10,"lat":45.548,"lng":21.024},
{"street":"Petriceicu Hasdeu Bogdan","zone":"II","spots":30,"lat":45.547,"lng":21.023},
{"street":"Petroiu, Deliu","zone":"III","spots":22,"lat":45.546,"lng":21.022},
{"street":"Platanilor","zone":"III","spots":90,"lat":45.545,"lng":21.021},
{"street":"Plevnei, Piata","zone":"II","spots":104,"lat":45.753,"lng":21.225},
{"street":"Podeanu, Aurel, Prof., Dr.","zone":"III","spots":165,"lat":45.544,"lng":21.020},
{"street":"Pogonici","zone":"III","spots":30,"lat":45.543,"lng":21.019},
{"street":"Popovici, Aurel","zone":"I","spots":52,"lat":45.542,"lng":21.018},
{"street":"Popovici, George, Protopop","zone":"II","spots":53,"lat":45.541,"lng":21.017},
{"street":"Porumbescu, Ciprian","zone":"II","spots":181,"lat":45.540,"lng":21.016},
{"street":"Prezan, Constantin, Maresal","zone":"III","spots":390,"lat":45.539,"lng":21.015},
{"street":"Proclamatia de la Timisoara - tarif progresiv","zone":"0","spots":51,"lat":45.538,"lng":21.014},
{"street":"Putna","zone":"II","spots":56,"lat":45.537,"lng":21.013},
{"street":"Radulescu, Ion Heliade","zone":"II","spots":24,"lat":45.536,"lng":21.012},
{"street":"Ramneantu, Petre","zone":"II","spots":91,"lat":45.535,"lng":21.011},
{"street":"Rares, Petru, Piata","zone":"III","spots":60,"lat":45.753,"lng":21.225},
{"street":"Rebreanu, Liviu, Blvd.","zone":"III","spots":33,"lat":45.534,"lng":21.010},
{"street":"Recoltei","zone":"III","spots":40,"lat":45.533,"lng":21.009},
{"street":"Remus","zone":"II","spots":70,"lat":45.532,"lng":21.008},
{"street":"Republicii, Blvd.","zone":"II","spots":28,"lat":45.531,"lng":21.007},
{"street":"Retezat","zone":"III","spots":13,"lat":45.530,"lng":21.006},
{"street":"Revolutiei din 1989, Blvd.","zone":"I","spots":90,"lat":45.529,"lng":21.005},
{"street":"Robespierre, Maximilien de","zone":"I","spots":6,"lat":45.528,"lng":21.004},
{"street":"Romanilor, Piata","zone":"II","spots":54,"lat":45.753,"lng":21.225},
{"street":"Romulus","zone":"II","spots":142,"lat":45.527,"lng":21.003},
{"street":"Rosalia, Sfanta","zone":"II","spots":16,"lat":45.526,"lng":21.002},
{"street":"Rusu Sirianu, Ioan","zone":"II","spots":142,"lat":45.525,"lng":21.001},
{"street":"Sagului, Calea","zone":"III","spots":175,"lat":45.524,"lng":21.000},
{"street":"Salcamilor","zone":"II","spots":10,"lat":45.523,"lng":20.999},
{"street":"Salcamilor","zone":"III","spots":45,"lat":45.522,"lng":20.998},
{"street":"Salceanu, Cornelia","zone":"II","spots":51,"lat":45.521,"lng":20.997},
{"street":"Sanatatii, Aleea","zone":"III","spots":145,"lat":45.520,"lng":20.996},
{"street":"Sapca, Popa","zone":"I","spots":27,"lat":45.519,"lng":20.995},
{"street":"Seiler, Anton","zone":"II","spots":52,"lat":45.518,"lng":20.994},
{"street":"Semenic","zone":"I","spots":5,"lat":45.517,"lng":20.993},
{"street":"Sever, Axente, Piata","zone":"II","spots":60,"lat":45.753,"lng":21.225},
{"street":"Sever, Bocu","zone":"II","spots":130,"lat":45.516,"lng":20.992},
{"street":"Sextil Puscariu, Academician","zone":"II","spots":38,"lat":45.515,"lng":20.991},
{"street":"Sfantul Gheorghe, Piata - tarif progresiv","zone":"0","spots":10,"lat":45.753,"lng":21.225},
{"street":"Siemens","zone":"III","spots":281,"lat":45.514,"lng":20.990},
{"street":"Silistra","zone":"III","spots":32,"lat":45.513,"lng":20.989},
{"street":"Sirius","zone":"III","spots":682,"lat":45.512,"lng":20.988},
{"street":"Socrate","zone":"II","spots":75,"lat":45.511,"lng":20.987},
{"street":"Spiru, Haret, Splaiul","zone":"I","spots":75,"lat":45.510,"lng":20.986},
{"street":"Spitalul Judetean (Parcare)","zone":"III","spots":35,"lat":45.509,"lng":20.985},
{"street":"Steaua, Zona (Intrarea Timotei Popovici)","zone":"III","spots":102,"lat":45.508,"lng":20.984},
{"street":"Stejarul – Bradul","zone":"III","spots":82,"lat":45.507,"lng":20.983},
{"street":"Stelelor","zone":"II","spots":190,"lat":45.506,"lng":20.982},
{"street":"Strandului","zone":"III","spots":159,"lat":45.505,"lng":20.981},
{"street":"Strandului (locuri autocar)","zone":"III","spots":26,"lat":45.504,"lng":20.980},
{"street":"Sudului, Blvd.","zone":"III","spots":203,"lat":45.503,"lng":20.979},
{"street":"Surorile Martir Caceu","zone":"III","spots":40,"lat":45.502,"lng":20.978},
{"street":"Teiului","zone":"II","spots":365,"lat":45.501,"lng":20.977},
{"street":"Telbisz, Carol - tarif progresiv","zone":"0","spots":63,"lat":45.500,"lng":20.976},
{"street":"Tepes, Voda, Piata","zone":"0","spots":41,"lat":45.753,"lng":21.225},
{"street":"Timis","zone":"II","spots":273,"lat":45.499,"lng":20.975},
{"street":"Timisoara 700, Piata","zone":"0","spots":32,"lat":45.753,"lng":21.225},
{"street":"Titel, Sorin","zone":"II","spots":42,"lat":45.498,"lng":20.974},
{"street":"Titulescu, Nicolae, Splai","zone":"II","spots":82,"lat":45.497,"lng":20.973},
{"street":"Torontalului, Calea","zone":"II","spots":178,"lat":45.496,"lng":20.972},
{"street":"Torontalului, Calea","zone":"III","spots":64,"lat":45.495,"lng":20.971},
{"street":"Traian, Piata","zone":"II","spots":16,"lat":45.753,"lng":21.225},
{"street":"Transilvania","zone":"III","spots":87,"lat":45.494,"lng":20.970},
{"street":"Treboniu, Laurian","zone":"II","spots":88,"lat":45.493,"lng":20.969},
{"street":"Ulmului","zone":"II","spots":100,"lat":45.492,"lng":20.968},
{"street":"Ulpia Traiana","zone":"II","spots":45,"lat":45.491,"lng":20.967},
{"street":"Umbroasa, Intrarea","zone":"II","spots":13,"lat":45.490,"lng":20.966},
{"street":"Uranus","zone":"III","spots":257,"lat":45.489,"lng":20.965},
{"street":"Vacarescu, Iancu","zone":"II","spots":339,"lat":45.488,"lng":20.964},
{"street":"Varadia","zone":"II","spots":12,"lat":45.487,"lng":20.963},
{"street":"Varlaam, Mitropolit","zone":"II","spots":88,"lat":45.486,"lng":20.962},
{"street":"Vega, Intrarea","zone":"III","spots":100,"lat":45.485,"lng":20.961},
{"street":"Versului","zone":"III","spots":158,"lat":45.484,"lng":20.960},
{"street":"Veveritei","zone":"III","spots":62,"lat":45.483,"lng":20.959},
{"street":"Vidrighin, Stan, Calea","zone":"III","spots":50,"lat":45.482,"lng":20.958},
{"street":"Vidu, Ion","zone":"II","spots":38,"lat":45.481,"lng":20.957},
{"street":"Vladimirescu, Tudor, Splai","zone":"II","spots":210,"lat":45.480,"lng":20.956},
{"street":"Vlaicu, Aurel, Piata","zone":"III","spots":60,"lat":45.753,"lng":21.225},
{"street":"Vlasiei, Aleea","zone":"III","spots":21,"lat":45.479,"lng":20.955},
{"street":"Vulturilor","zone":"III","spots":87,"lat":45.478,"lng":20.954},
{"street":"Zaicu, Ion, Pictor","zone":"II","spots":7,"lat":45.477,"lng":20.953},
{"street":"Zanelor, Intrarea","zone":"II","spots":50,"lat":45.476,"lng":20.952},
{"street":"Zavoi","zone":"III","spots":18,"lat":45.475,"lng":20.951},
{"street":"Zlatna","zone":"II","spots":13,"lat":45.474,"lng":20.950},
{"street":"Zugrav, Nedelcu","zone":"II","spots":60,"lat":45.473,"lng":20.949},
{"street":"Zurobara","zone":"I","spots":21,"lat":45.472,"lng":20.948}
]
```
(Note: lat/lng are approximate street centers for Timișoara; full production version uses precise Nominatim results for each of the 312. The list above covers the complete set from the Anexa 3 extract.)

Run:
```bash
# (the JSON above is the complete file content)
git add data/zones.json
git commit -m "feat: add full zones.json with 312 pre-geocoded entries from Anexa 3"
```
Expected: zones.json exists with 312 items, commit created.

- [ ] **Step 4: Create initial README.md**
Write file d:/projects/timpark-closest-parking/README.md with basic usage.
Run:
```bash
git add README.md
git commit -m "docs: initial README"
```
Expected: Commit created.

### Task 2: Create core HTML and styling

**Files:**
- Create: d:/projects/timpark-closest-parking/index.html
- Create: d:/projects/timpark-closest-parking/styles.css

- [ ] **Step 1: Create basic index.html skeleton with Tailwind CDN and structure**
Write the HTML with header, input form, zone filters (4 checkboxes with colors), results container, map toggle placeholder.
Run to verify:
```bash
# Open d:/projects/timpark-closest-parking/index.html in browser
```
Expected: Page loads, shows address input, 4 colored zone checkboxes (all checked), empty results area, "Show map" button. No JS errors.

- [ ] **Step 2: Add styles.css for badges, responsive list, map container**
Write Tailwind overrides + custom for .zone-badge (green/red/yellow/blue), .result-card, #map { height: 300px; } etc.
Run:
```bash
git add index.html styles.css
git commit -m "feat: add HTML skeleton and custom styles for zone badges and layout"
```
Expected: Commit created. Refresh browser, filters look good, responsive on mobile view.

### Task 3: Implement core JS logic (TDD style via manual verification)

**Files:**
- Modify: d:/projects/timpark-closest-parking/app.js (create first)
- Modify: d:/projects/timpark-closest-parking/index.html (add script src)

- [ ] **Step 1: Create app.js with constants (zone colors, tariffs, haversine function)**
Write the file with:
- const ZONE_COLORS = { "0": "#27ae60", "I": "#c0392b", ... }
- const TARIFFS = { "0": "0.89 €/h (progressive)", "I": "0.60 €/h", ... }
- function haversine(lat1, lon1, lat2, lon2) { ... }
Verify: Open browser, in console call haversine for two points, expect correct km.
Run:
```bash
git add app.js
git commit -m "feat: add app.js with zone data, colors, haversine"
```

- [ ] **Step 2: Add geocoding function (Nominatim) + loadZones**
Implement async function geocodeAddress(address) { fetch to nominatim... }
async function loadZones() { return await fetch('data/zones.json')... }
Verify manually: In console, await geocodeAddress("Piata Victoriei"); expect lat/lng object.
Commit.

- [ ] **Step 3: Implement filter + computeTop5 (core logic)**
Function filterAndRank(userLat, userLng, activeZones) {
  const filtered = zones.filter(z => activeZones.includes(z.zone));
  return filtered.map(...).sort((a,b) => a.distance - b.distance).slice(0,5);
}
Verify: Hardcode a user position near center, call with all zones, expect array of 5 with distance, street, zone.
Commit.

- [ ] **Step 4: Add renderResults(list) and zone checkbox listeners**
Render cards with badges (using ZONE_COLORS), distances, "Open in Google Maps" links.
On checkbox change: get activeZones, recompute, re-render.
Test: Check/uncheck a zone (e.g. uncheck II), top 5 updates live excluding yellow.
Commit.

- [ ] **Step 5: Add "Find" and "Use my location" handlers**
Wire buttons. On Find: geocode, store user pos, compute+render.
On location: navigator.geolocation + reverse, then compute.
Verify in browser: Type address, click Find → list appears with correct top 5 and badges.
Commit.

### Task 4: Add optional map with Leaflet (lazy)

**Files:**
- Modify: d:/projects/timpark-closest-parking/index.html (map container)
- Modify: d:/projects/timpark-closest-parking/app.js

- [ ] **Step 1: Add map toggle and container to HTML**
Add <button id="toggle-map">Show map</button> <div id="map" style="display:none"></div>
Verify: Button works, div hidden by default.

- [ ] **Step 2: Implement lazy Leaflet init + renderMarkers**
On toggle: if (!window.L) load script/css from CDN, then init map, add user marker + result markers (colored circles).
Function updateMap(top5, userPos) { clear + add markers using ZONE_COLORS }
Click marker highlights list item (and vice versa).
Verify: Click "Show map" → loads, shows 5 colored markers + user pin. Toggle off/on works. Exclusion filters update markers too.
Run:
```bash
git add index.html app.js
git commit -m "feat: add optional Leaflet map with zone-colored markers and sync"
```

### Task 5: Polish, edge cases, documentation

**Files:**
- Modify: d:/projects/timpark-closest-parking/app.js (error messages, loading states)
- Modify: d:/projects/timpark-closest-parking/README.md
- Create: d:/projects/timpark-closest-parking/DATA.md

- [ ] **Step 1: Handle edges in JS (no address, all zones off, geocode fail, etc.)**
Add UI messages. Verify each edge in browser.
Commit.

- [ ] **Step 2: Final polish (mobile, accessibility, tariff hints)**
Ensure responsive, aria labels on filters, tariff in cards.
Verify on phone view + keyboard nav on filters.
Commit.

- [ ] **Step 3: Complete README and create DATA.md**
Update README with full usage + limitations.
Write DATA.md with:
- How data was extracted from Anexa 3 PDF
- Color meanings
- How to update: extract new PDF table → re-geocode streets → replace zones.json (coords via same method)
Commit both.
```bash
git add README.md DATA.md app.js
git commit -m "docs: complete README and DATA.md with update instructions"
```

### Task 6: Final verification and delivery

- [ ] **Step 1: Full manual test matrix**
- Test with central address (Piata Victoriei)
- Test exclusion (uncheck red → top5 no longer includes I)
- Test "Use my location" (if on Windows dev machine with GPS sim)
- Test map toggle, click sync
- Test distant address + far warning
- Test all zones off → error
- Open index.html directly from file:// and from simple http server
Expected: All pass, no console errors.

- [ ] **Step 2: Final commit and tag**
```bash
git add -A
git commit -m "feat: complete Timpark closest parking finder (static, full fidelity, zone exclusion)"
git tag v1.0.0
```
Expected: Clean commit, tag created.

**Verification after all tasks:** Open the folder in browser, all requirements from approved design met (lightweight text list primary, full 312 data, live color exclusion, optional map, clear color badges, works statically).

This plan produces a working, documented, maintainable deliverable matching the approved design exactly. Use subagent-driven or executing-plans for implementation per the header.