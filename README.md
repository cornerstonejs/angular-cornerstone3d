# Angular + Cornerstone3D

A small [Angular](https://angular.dev) application that shows a sagittal CT view with
[Cornerstone3D](https://www.cornerstonejs.org). Use it as a starting point, or copy the settings
below into your own application.

|               | Version       |
| ------------- | ------------- |
| Angular       | 22            |
| Cornerstone3D | 6.0.0-beta.38 |
| TypeScript    | 6.0           |

You need npm and Node.js 22.22.3 or later in version 22, 24.15 or later in version 24, or 26.

## Run it

```bash
npm ci
npm start
```

Open http://localhost:4200/. The images come from a public demo server, so you need a network
connection.

| Command           | What it does                                              |
| ----------------- | --------------------------------------------------------- |
| `npm start`       | Development server at http://localhost:4200/              |
| `npm run build`   | Production build in `dist/angular-cornerstone3d/browser`  |
| `npm run preview` | Production build, then a local server for it at port 4201 |
| `npm test`        | Unit tests with [Vitest](https://vitest.dev)              |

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

## What Cornerstone3D needs in Angular

The [viewport component](src/app/cornerstone-viewport/cornerstone-viewport.ts) initializes
Cornerstone once, when the route first opens. It registers each DICOMweb instance with
`@cornerstonejs/metadata` and adds one display set for the series. The planar viewport mounts it
with `await viewport.setDisplaySets(...)` and requests a sagittal reconstruction. When the
component closes, it destroys the rendering engine and removes the display set. The app keeps
the demo series metadata so a return visit can reuse it.

Angular's esbuild setup needs a few extra steps for Cornerstone.

- **The decode worker.** Angular bundles workers referenced in application code. After image
  loader initialization and before loading any images, replace the default worker with
  `decode-image-frame.worker.ts`. The image loader has no public worker export in this version,
  so check the file path in this entry when upgrading.
- **The compute worker.** `compute.worker.ts` imports `@cornerstonejs/tools/workers/compute`.
  The factory passed to tools starts this worker on demand for operations such as segment
  statistics and can recreate it after an idle timeout.
- **The codec files.** The assets in `angular.json` copy the five decoder `.wasm` files to
  `codecs/`. Resolving `wasmBasePath` against `document.baseURI` also supports `/subpath/`.
- **Node modules.** The codecs name `fs` and `path`, but call them only in Node. In `package.json`
  both point to the empty package in `stubs/node-builtin`. `events` and `url` are the browser
  versions of these modules, for vtk.js.

The page with the viewport is loaded lazily, so that the start of the application stays small.
