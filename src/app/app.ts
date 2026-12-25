import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterLink, RouterOutlet],
  selector: 'app-root',
  template: `
    <h1>Angular Cornerstone3D</h1>
    <nav><a routerLink="/cornerstone-viewport">Cornerstone Viewport</a></nav>
    <router-outlet />
  `,
})
export class App {}
