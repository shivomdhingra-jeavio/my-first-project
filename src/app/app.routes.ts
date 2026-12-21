import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'employees' },
  {
    path: 'employees',
    title: 'Employees',
    loadComponent: () =>
      import('./employees/employees-page.component').then((m) => m.EmployeesPageComponent),
  },
  {
    path: '**',
    title: 'Page not found',
    loadComponent: () =>
      import('./not-found/not-found-page.component').then((m) => m.NotFoundPageComponent),
  },
];
