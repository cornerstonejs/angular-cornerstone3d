/// <reference lib="webworker" />

// Angular bundles the workers of the application, but not the workers inside
// packages. So the application starts the decode worker of Cornerstone here.
// The package does not export this file, so it needs the path.
import '../../../node_modules/@cornerstonejs/dicom-image-loader/dist/esm/decodeImageFrameWorker.js';
