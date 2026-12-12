import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login.component';
import { NotFoundComponent } from './features/not-found/not-found.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'tracks' },
  { path: 'login', component: LoginComponent },
  { path: '**', component: NotFoundComponent },
];
