import { metaData, registerDefaultProviders } from '@cornerstonejs/metadata';
import { createImageIds } from './create-image-ids';

const series = {
  wadoRsRoot: 'https://server/dicomweb',
  studyInstanceUid: '1.2',
  seriesInstanceUid: '3.4',
};

describe('createImageIds', () => {
  beforeAll(() => registerDefaultProviders());
  afterEach(() => vi.unstubAllGlobals());

  it('returns an id for each image and hands its metadata to Cornerstone3D', async () => {
    const instance = (uid: string, rows: number) => ({
      '00080018': { vr: 'UI', Value: [uid] },
      '00280010': { vr: 'US', Value: [rows] },
    });
    const fetch = vi.fn(async () => Response.json([instance('5.1', 512), instance('5.2', 256)]));
    vi.stubGlobal('fetch', fetch);

    const imageIds = await createImageIds(series);

    const url = 'https://server/dicomweb/studies/1.2/series/3.4';
    expect(fetch).toHaveBeenCalledWith(`${url}/metadata`, expect.anything());
    expect(imageIds).toEqual([
      `wadors:${url}/instances/5.1/frames/1`,
      `wadors:${url}/instances/5.2/frames/1`,
    ]);
    expect(metaData.get('imagePixelModule', imageIds[1]).rows).toBe(256);
  });

  it('fails when the server has no such series', async () => {
    vi.stubGlobal('fetch', async () => new Response('', { status: 404 }));

    await expect(createImageIds(series)).rejects.toThrow('404');
  });
});
