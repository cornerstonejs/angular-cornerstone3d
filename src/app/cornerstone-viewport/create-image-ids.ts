import { utilities } from '@cornerstonejs/metadata';

export interface Series {
  wadoRsRoot: string;
  studyInstanceUid: string;
  seriesInstanceUid: string;
}

const SOP_INSTANCE_UID = '00080018';

/**
 * Asks a DICOMweb server for the metadata of a series, hands it to
 * Cornerstone3D and returns one image id for each image.
 */
export async function createImageIds(series: Series, signal?: AbortSignal): Promise<string[]> {
  const url = `${series.wadoRsRoot}/studies/${series.studyInstanceUid}/series/${series.seriesInstanceUid}`;
  const response = await fetch(`${url}/metadata`, { signal });
  if (!response.ok) {
    throw new Error(`The server answered with status ${response.status}.`);
  }

  const instances: Record<string, { Value: string[] }>[] = await response.json();
  return instances.map((instance) => {
    const imageId = `wadors:${url}/instances/${instance[SOP_INSTANCE_UID].Value[0]}/frames/1`;
    utilities.addDicomWebInstance(imageId, instance);
    return imageId;
  });
}
