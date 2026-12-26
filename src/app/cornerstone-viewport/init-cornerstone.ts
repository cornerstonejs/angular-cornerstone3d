import { getWebWorkerManager, init as initCore } from '@cornerstonejs/core';
import { init as initDicomImageLoader } from '@cornerstonejs/dicom-image-loader';
import {
  addTool,
  init as initTools,
  LengthTool,
  PanTool,
  StackScrollTool,
  WindowLevelTool,
  ZoomTool,
} from '@cornerstonejs/tools';

let initialized = false;

/** Prepares Cornerstone3D once, also when the user comes back to the page. */
export function initCornerstone() {
  if (initialized) return;
  initialized = true;

  initCore();
  initTools({
    computeWorker: {
      createWorker: () =>
        new Worker(new URL('./compute.worker', import.meta.url), { type: 'module' }),
    },
  });
  [WindowLevelTool, PanTool, ZoomTool, StackScrollTool, LengthTool].forEach(addTool);

  initDicomImageLoader({
    // esbuild does not find the codec files, so angular.json copies them.
    // document.baseURI makes this work under a sub path too.
    wasmBasePath: new URL('codecs/', document.baseURI).href,
  });

  // Angular does not bundle the worker that the image loader has just
  // registered, so replace it with the worker file of this application.
  getWebWorkerManager().registerWorker(
    'dicomImageLoader',
    () => new Worker(new URL('./decode-image-frame.worker', import.meta.url), { type: 'module' }),
    { overwrite: true, maxWorkerInstances: Math.ceil(navigator.hardwareConcurrency / 2) },
  );
}
