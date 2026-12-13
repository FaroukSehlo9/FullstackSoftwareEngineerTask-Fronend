import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login.component';
import { NotFoundComponent } from './features/not-found/not-found.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'tracks' },
  {
    path: 'tracks',
    loadComponent: () =>
      import('./features/tracks/pages/tracks-page.component').then((m) => m.TracksPageComponent),
  },
  {
    path: 'tracks/:id',
    loadComponent: () =>
      import('./features/tracks/pages/track-detail-page.component').then(
        (m) => m.TrackDetailPageComponent,
      ),
  },
  { path: 'login', component: LoginComponent },
  {
    path: 'artists',
    loadComponent: () =>
      import('./features/artists/pages/artists-page.component').then((m) => m.ArtistsPageComponent),
  },
  {
    path: 'dsps',
    loadComponent: () =>
      import('./features/dsps/pages/dsps-page.component').then((m) => m.DspsPageComponent),
  },
  { path: '**', component: NotFoundComponent },
];
