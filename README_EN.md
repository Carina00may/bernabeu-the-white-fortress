# Bernabéu — The White Fortress

[中文](README.md)

![The silver stadium seen above the streets](screenshots/01-exterior.jpg)

[Visit the stadium](https://carina00may.github.io/bernabeu-the-white-fortress/) · [Download the showcase film (MP4)](https://github.com/Carina00may/bernabeu-the-white-fortress/releases/download/v1.0.2/White-Fortress-Landscape.mp4)

A match broadcast begins on the pitch. This visit begins outside. Circle the louvred façade, enter the west gate and follow the route from the dressing room to the stands. The stadium, its rooms and its soundscape are generated in the browser with TypeScript, Three.js, Canvas and Web Audio.

## Inside the stadium

Move the roof and the six pitch trays, descend into the growing chamber, and inspect a section through the bowl. With the turf stored, the floor can host basketball, a concert or an exhibition. The machinery and the 1947 stadium are interpretive models.

![Below the pitch](screenshots/05-engineering.jpg)

Visit the trophy gallery, try a number on a shirt, or look out of the suite in the rain. The gallery covers milestones through 2024. Matchday follows a fictional game from arrival to departure. There is a penalty challenge and a quieter late-night visit. Save a framed photograph, visitor pass or souvenir locally.

Personalise a shirt in My Madrid, then drag it to inspect the shoulders and read the name and number on the back. The dressing room, textile archive and shop share its connected garment mesh.

![Custom shirt with a printed name and number](screenshots/11-jersey.jpg)

## Visit and build

On Windows or macOS, open a terminal in the project folder with Node.js 22.12 or a compatible newer release installed.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Use `npm run build` followed by `npm run preview` to serve the production build. Upload the contents of dist to a static host, including views and licenses.

Drag to orbit, scroll to zoom, use WASD or arrow keys to walk, E to interact, M for the map, R to return home, H for a clean view and P in photo mode to export. Enable audio with a click. The settings menu provides quality levels and walking sensitivity. Low-power viewing is available from the stay menu.

The primary test environment is desktop Chrome with WebGL 2 and hardware acceleration. The interface is primarily Chinese. Narrow screens support direct destinations. Walking follows authored routes. Close-up player tracking and celebrations are disabled. Visitor data resides in browser storage and is lost when site data is cleared.

[Development](CONTRIBUTING.md) · [Asset permissions](ASSET_LICENSES.md) · [Reference sources](docs/references.md)

An independent, unofficial, AI-assisted fan artwork. There is no affiliation, endorsement, sponsorship or license from Real Madrid CF or competition organisers.

## Frame capture

With the local dev server running, use the recorder below. Set CHROME_PATH and FFMPEG if the executables are outside their default paths. Frames advance in 1/30 s steps. The recorder writes H.264 clips and the interaction panels separately. Press Escape on a capture page to return to the normal visit.

```sh
node scripts/capture-film.mjs landscape ./footage 1
node scripts/capture-film.mjs portrait ./footage 18
```
