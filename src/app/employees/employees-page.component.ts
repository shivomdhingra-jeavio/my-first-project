import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-employees-page',
  standalone: true,
  templateUrl: './employees-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeesPageComponent {}
