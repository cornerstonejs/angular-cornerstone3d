import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { CornerstoneViewport } from './cornerstone-viewport/cornerstone-viewport';

describe('App', () => {
  it('opens the viewport page at the root, and cleans up when the user leaves', async () => {
    // jsdom has no canvas, so nothing is drawn here. e2e/viewport.spec.ts looks at the picture.
    const cleanUp = vi.fn();
    const showSeries = vi.fn((element: HTMLElement) => cleanUp);
    Object.assign(CornerstoneViewport.prototype, { showSeries });
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/');
    await fixture.whenStable();

    const page: HTMLElement = fixture.nativeElement;
    expect(router.url).toBe('/cornerstone-viewport');
    expect(page.querySelector('nav a')?.getAttribute('href')).toBe('/cornerstone-viewport');
    expect(showSeries).toHaveBeenCalledExactlyOnceWith(page.querySelector('.viewport'));
    expect(cleanUp).not.toHaveBeenCalled();

    fixture.destroy();
    expect(cleanUp).toHaveBeenCalledOnce();
  });
});
