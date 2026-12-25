# Angular + Cornerstone3D

A small [Angular](https://angular.dev) application that shows a CT series with
[Cornerstone3D](https://www.cornerstonejs.org). Use it as a starting point, or copy the settings
below into your own application.

|               | Version |
| ------------- | ------- |
| Angular       | 22      |
| Cornerstone3D | 5.8     |
| TypeScript    | 6.0     |

You need npm and Node.js 22.22.3 or later in version 22, 24.15 or later in version 24, or 26.

## Run it

```bash
npm install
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

Angular builds with esbuild, which leaves three things to the application:

- **The decode worker.** Angular bundles the workers of an application, but not those inside a
  package. `decode-image-frame.worker.ts` imports the worker of the DICOM image loader, and the
  viewport component registers it.
- **The codec files.** The `assets` in `angular.json` copy the `.wasm` files of the codecs to
  `codecs/`, and `wasmBasePath` tells the image loader where they are.
- **Node modules.** The codecs name `fs` and `path`, but call them only in Node. In `package.json`
  both point to the empty package in `stubs/node-builtin`. `events` and `url` are the browser
  versions of these modules, for vtk.js.

The page with the viewport is loaded lazily, so that the start of the application stays small.
