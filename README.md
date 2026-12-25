# Angular + Cornerstone3D

A small [Angular](https://angular.dev) application that shows a CT series with
[Cornerstone3D](https://www.cornerstonejs.org). Use it as a starting point, or copy the settings
below into your own application.

|               | Version       |
| ------------- | ------------- |
| Angular       | 22            |
| Cornerstone3D | 6.0.0-beta.35 |
| TypeScript    | 6.0           |

You need npm and Node.js 22.22.3 or later in version 22, 24.15 or later in version 24, or 26.

## Run it

```bash
npm install
npm start
```

Open http://localhost:4200/. The images come from a public demo server, so you need a network
connection.

The page shows a CT in the sagittal plane. Scroll with the wheel, zoom with the right button and pan
with the middle button. The left button changes the window level or measures a length.

| Command           | What it does                                                    |
| ----------------- | --------------------------------------------------------------- |
| `npm start`       | Development server at http://localhost:4200/                    |
| `npm run build`   | Production build in `dist/angular-cornerstone3d/browser`        |
| `npm run preview` | Production build, then a local server for it at port 4201       |
| `npm test`        | Unit tests with [Vitest](https://vitest.dev)                    |
| `npm run e2e`     | Opens the production build in Chromium and looks at the picture |

Before the first `npm run e2e`, get the browser with `npx playwright install chromium`.

### Under a sub path

These commands do the same for an application that lives at `/subpath/`:

| Command                   | Open                           |
| ------------------------- | ------------------------------ |
| `npm run dev:subpath`     | http://localhost:4200/subpath/ |
| `npm run build:subpath`   |                                |
| `npm run preview:subpath` | http://localhost:4202/subpath/ |

For another path, change `baseHref` of the `subpath` configuration in `angular.json`, and `--base` in
the `preview:subpath` script. Your server has to answer unknown paths below it with `index.html`, as
for each Angular application with routes.

## The code

All of it is in `src/app/cornerstone-viewport/`:

- `cornerstone-viewport.ts` is the component. It makes the rendering engine, the viewport and the tool
  group when its element is on the page, and destroys them when the user leaves.
- `init-cornerstone.ts` prepares Cornerstone3D once.
- `create-image-ids.ts` asks a DICOMweb server for the metadata of a series. To show your own images,
  change `series` in the component.

The application runs without zone.js, as new Angular applications do. If yours has zone.js, call
Cornerstone3D outside the zone, as `afterRenderEffect` does. Otherwise each mouse move and each image
that arrives starts a change detection.

## What Cornerstone3D needs in Angular

Angular builds with esbuild, which leaves three things to the application:

- **The decode worker.** Angular bundles the workers of an application, but not those inside a
  package. `decode-image-frame.worker.ts` imports the worker of the DICOM image loader, and
  `init-cornerstone.ts` registers it. The tools package has a second worker, for segment statistics.
  If you use them, register `@cornerstonejs/tools/dist/esm/workers/computeWorker.js` in the same way,
  under the name `compute`.
- **The codec files.** The `assets` in `angular.json` copy the `.wasm` files of the codecs to
  `codecs/`, and `wasmBasePath` tells the image loader where they are.
- **Node modules.** The codecs name `fs` and `path`, but call them only in Node. In `package.json`
  both point to the empty package in `stubs/node-builtin`.

The page with the viewport is loaded lazily, so that the start of the application stays small.

## Read more

- [Upgrade from 5.x to 6.0](https://pr-3276--cornerstone-3d-docs.netlify.app/docs/migration-guides/6x/),
  in a preview of the 6.0 documentation
- [Cornerstone3D with React, Vue, Angular and others](https://www.cornerstonejs.org/docs/getting-started/vue-angular-react-etc)
