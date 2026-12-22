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
    path: 'employees/new',
    title: 'Add employee',
    loadComponent: () =>
      import('./employees/add-employee-page.component').then((m) => m.AddEmployeePageComponent),
  },
  {
    path: 'employees/:id',
    title: 'Employee details',
    loadComponent: () =>
      import('./employees/employee-details-page.component').then(
        (m) => m.EmployeeDetailsPageComponent,
      ),
  },
  {
    path: 'employees/:id/edit',
    title: 'Edit employee',
    loadComponent: () =>
      import('./employees/edit-employee-page.component').then((m) => m.EditEmployeePageComponent),
  },
  {
    path: '**',
    title: 'Page not found',
    loadComponent: () =>
      import('./not-found/not-found-page.component').then((m) => m.NotFoundPageComponent),
  },
];
