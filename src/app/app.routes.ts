import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'cornerstone-viewport',
    // Loaded with the page that shows it, because Cornerstone3D is large.
    loadComponent: () =>
      import('./cornerstone-viewport/cornerstone-viewport').then((m) => m.CornerstoneViewport),
  },
  { path: '', redirectTo: '/cornerstone-viewport', pathMatch: 'full' },
];
