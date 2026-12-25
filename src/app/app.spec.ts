import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { CornerstoneViewport } from './cornerstone-viewport/cornerstone-viewport';

describe('App', () => {
  it('opens the viewport page at the root', async () => {
    // jsdom has no WebGL and no workers, so nothing is drawn here.
    const setup = vi.spyOn(CornerstoneViewport.prototype, 'setup').mockResolvedValue();
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });

    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/');
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;
    expect(router.url).toBe('/cornerstone-viewport');
    expect(page.querySelector('nav a')?.getAttribute('href')).toBe('/cornerstone-viewport');
    expect(page.querySelector('app-cornerstone-viewport')).not.toBeNull();
    expect(setup).toHaveBeenCalledOnce();
  });
});
