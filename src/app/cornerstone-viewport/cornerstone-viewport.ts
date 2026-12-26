import { Component, DestroyRef, ElementRef, inject, OnInit, ViewChild } from '@angular/core';
import { api } from 'dicomweb-client';
import { init as dicomImageLoaderInit } from '@cornerstonejs/dicom-image-loader';
import { utilities as metadata } from '@cornerstonejs/metadata';
import {
  RenderingEngine,
  Enums,
  displaySetRegistry,
  getWebWorkerManager,
  init as csRenderInit,
  type PlanarViewport,
} from '@cornerstonejs/core';
import { init as csToolsInit } from '@cornerstonejs/tools';

const wadoRsRoot = 'https://d14fa38qiwhyfd.cloudfront.net/dicomweb';
const studyInstanceUID = '1.3.6.1.4.1.14519.5.2.1.7009.2403.334240657131972136850343327463';
const seriesInstanceUID = '1.3.6.1.4.1.14519.5.2.1.7009.2403.226151125820845824875394858561';

let initialized = false;

function initializeCornerstone() {
  if (initialized) {
    return;
  }

  csRenderInit();
  csToolsInit({
    computeWorker: {
      createWorker: () =>
        new Worker(new URL('./compute.worker', import.meta.url), { type: 'module' }),
    },
  });
  dicomImageLoaderInit({
    maxWebWorkers: 1,
    wasmBasePath: new URL('codecs/', document.baseURI).href,
  });
  // Replace the package worker with the one Angular bundles, before loading any images.
  getWebWorkerManager().registerWorker(
    'dicomImageLoader',
    () => new Worker(new URL('./decode-image-frame.worker', import.meta.url), { type: 'module' }),
    { maxWorkerInstances: 1, overwrite: true },
  );
  initialized = true;
}

// This application shows one study. Reuse its metadata if the route opens again.
let seriesLoad: Promise<string[]> | undefined;

function loadSeries() {
  seriesLoad ??= fetchImageIds().catch((error) => {
    seriesLoad = undefined;
    throw error;
  });
  return seriesLoad;
}

async function fetchImageIds() {
  const client = new api.DICOMwebClient({ url: wadoRsRoot, singlepart: true });
  const instances = await client.retrieveSeriesMetadata({
    studyInstanceUID,
    seriesInstanceUID,
    request: {},
  });

  return instances.map((instance) => {
    const seriesUID = instance['0020000E']?.Value?.[0];
    const sopUID = instance['00080018']?.Value?.[0];
    if (!seriesUID || !sopUID) {
      throw new Error('Missing series or SOP instance UID in DICOM metadata');
    }

    const imageId =
      `wadors:${wadoRsRoot}/studies/${studyInstanceUID}/series/${seriesUID}` +
      `/instances/${sopUID}/frames/1`;
    metadata.addDicomWebInstance(imageId, { ...instance });
    return imageId;
  });
}

@Component({
  selector: 'app-cornerstone-viewport',
  template: `
    <div
      #viewportElement
      [style.width.px]="512"
      [style.height.px]="512"
      [style.backgroundColor]="'#000'"
    ></div>
  `,
})
export class CornerstoneViewport implements OnInit {
  @ViewChild('viewportElement', { static: true }) viewportElement!: ElementRef<HTMLDivElement>;
  private readonly destroyRef = inject(DestroyRef);
  private running = false;

  ngOnInit() {
    void this.setup();
  }

  async setup() {
    if (this.running) {
      return;
    }
    this.running = true;

    initializeCornerstone();
    const imageIds = await loadSeries();
    if (this.destroyRef.destroyed) {
      return;
    }

    const renderingEngine = new RenderingEngine('myRenderingEngine');
    const viewportId = 'CT_STACK';
    const displaySetId = seriesInstanceUID;
    const release = () => {
      renderingEngine.destroy();
      displaySetRegistry.remove(displaySetId);
    };
    const unregister = this.destroyRef.onDestroy(release);

    try {
      renderingEngine.enableElement({
        viewportId,
        type: Enums.ViewportType.PLANAR,
        element: this.viewportElement.nativeElement,
      });
      const viewport = renderingEngine.getViewport<PlanarViewport>(viewportId);

      displaySetRegistry.add(displaySetId, { imageIds, volumeId: 'myVolume' });
      await viewport.setDisplaySets({
        displaySetId,
        options: { orientation: Enums.OrientationAxis.SAGITTAL },
      });
    } catch (error) {
      if (!this.destroyRef.destroyed) {
        unregister();
        release();
      } else if (error instanceof Error && error.name === 'AbortError') {
        return;
      }
      throw error;
    }
  }
}
