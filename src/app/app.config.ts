import { ApplicationConfig } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideRouter, TitleStrategy } from '@angular/router';
import { routes } from './app.routes';
import { PageTitleStrategy } from './core/page-title.strategy';
import { EmployeeService } from './core/employees/employee.service';
import { InMemoryEmployeeService } from './core/employees/in-memory-employee.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideAnimations(),
    { provide: TitleStrategy, useClass: PageTitleStrategy },
    { provide: EmployeeService, useClass: InMemoryEmployeeService },
  ],
};
