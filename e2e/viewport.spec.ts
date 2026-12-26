import { expect, test } from '@playwright/test';

test('shows the series and measures a length', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));

  await page.goto('');

  // A black box has one gray level, the CT has all 256.
  const grayLevels = () =>
    page
      .locator('.viewport canvas')
      .first()
      .evaluate((canvas: HTMLCanvasElement) => {
        const copy = new OffscreenCanvas(canvas.width, canvas.height).getContext('2d')!;
        copy.drawImage(canvas, 0, 0);
        return new Set(copy.getImageData(0, 0, canvas.width, canvas.height).data).size;
      });
  await expect.poll(grayLevels, { timeout: 30_000 }).toBeGreaterThan(200);
  await expect(page.getByRole('status')).toBeEmpty({ timeout: 30_000 });

  await page.getByRole('button', { name: 'Length' }).click();
  const box = (await page.locator('.viewport').boundingBox())!;
  await page.mouse.move(box.x + 150, box.y + 200);
  await page.mouse.down();
  await page.mouse.move(box.x + 250, box.y + 250, { steps: 5 });
  await page.mouse.up();
  await expect(page.locator('.viewport svg text')).toHaveText(/^\d+\.\d mm$/);

  expect(errors).toEqual([]);
});

test('says when the images cannot be loaded', async ({ page }) => {
  await page.route('**/metadata', (route) => route.fulfill({ status: 503 }));
  await page.goto('');

  await expect(page.getByRole('status')).toContainText('could not be loaded');
});
