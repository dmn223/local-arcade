# Patri Plays

Aplicație web progresivă (PWA), fără conturi și fără server de date. Toate jocurile și progresul sunt pe dispozitivul pe care se rulează.

## Jocuri
- **Maze**: hărți de 25 × 31 până la 29 × 37, generate determinist. Mișcare obligatorie în linie până la zid. Colorează toate celulele. Nivelurile își cresc dimensiunile și sunt verificabile automat: toate celulele sunt accesibile, iar fiecare poziție de oprire poate reveni la start.
- **Avioane & Vapoare**: 2 jucatori pe acelasi telefon, tabla 12 x 12, 2 avioane si 3 barci (4, 3 si 2 celule) per jucator. Cabina doboara avionul; barcile sunt scufundate dupa ce toate celulele au fost lovite.
- Fiecare jucator isi amplaseaza piesele pe ascuns, prin tragere cu degetul sau atingerea tablei. Piesele se pot muta si roti pana cand jucatorul confirma flota. O mutare invalida nu schimba amplasarea. Dupa amplasarea secreta, ambele table de atac apar simultan, orientate catre cei doi jucatori. O lovitura reusita permite o noua incercare; tura trece la adversar numai la ratare, fara predarea telefonului.

## Publicare pe GitHub Pages

1. Creează un repository GitHub (de exemplu local-arcade). Pentru un cont gratuit, folosește un repository public.
2. Încarcă **conținutul** acestui folder (nu folderul exterior), inclusiv .github/workflows/pages.yml.
3. În Settings → Pages, alege GitHub Actions ca Source.
4. După executarea workflow-ului, aplicația va fi disponibilă la URL-ul indicat de GitHub Pages (de obicei https://UTILIZATOR.github.io/local-arcade/).

Dacă folosești terminalul:

    git init
    git add .
    git commit -m "Initial Patri Plays PWA"
    git branch -M main
    git remote add origin https://github.com/UTILIZATOR/local-arcade.git
    git push -u origin main

## Instalare pe iPhone

1. Deschide URL-ul GitHub Pages în Safari cât timp telefonul are internet.
2. Apasă Share (Partajare), apoi Add to Home Screen (Adaugă la ecranul principal).
3. Deschide aplicația de pe ecranul principal cel puțin o dată online ca să se finalizeze salvarea fișierelor offline.
4. Ulterior, jocurile trebuie să poată fi jucate inclusiv în modul Avion.

Aplicația folosește Service Worker pentru fișierele offline și localStorage numai pentru progres, nume și partide. Numele și scorurile nu sunt trimise pe GitHub. Datele locale pot fi pierdute dacă iOS elimină stocarea site-ului sau dacă utilizatorul șterge datele browserului; nu există sincronizare între dispozitive și nici backup online. GitHub Pages găzduiește doar fișierele statice.

## Dezvoltare și testare

    python -m http.server 8000

Deschide http://localhost:8000. Pentru testele algoritmice, cu Node.js instalat:

    node --test tests/*.test.js

## Arhitectură

- index.html: încărcarea PWA
- styles.css: interfață, adaptată pentru iPhone
- src/app.js: navigare și ecranele jocurilor
- src/maze.js: generare, verificare și mecanica labirintului
- src/fleet.js: amplasare, validate forme și lupte
- src/storage.js: salvare locală
- manifest.webmanifest: metadate instalare
- sw.js: cache offline
- tests/games.test.js: teste automate
- .github/workflows/pages.yml: publicare statică și teste

La fiecare versiune nouă care schimbă fișierele aplicației, actualizează numele cache-ului din sw.js (de exemplu local-arcade-v2) pentru a permite actualizarea fișierelor offline.

