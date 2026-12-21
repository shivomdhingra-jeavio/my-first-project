import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject } from '@angular/core';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { DuplicateEmailError } from '../core/employees/employee-errors';
import { EmployeeDraft } from '../core/employees/employee.model';
import { EmployeeService } from '../core/employees/employee.service';
import { EmployeeFormComponent } from './employee-form.component';

@Component({
  selector: 'app-add-employee-page',
  standalone: true,
  imports: [NgIf, MatSnackBarModule, EmployeeFormComponent],
  templateUrl: './add-employee-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddEmployeePageComponent {
  private readonly employeeService = inject(EmployeeService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly cdr = inject(ChangeDetectorRef);

  isSaving = false;
  isDuplicateEmail = false;
  hasSaveError = false;

  onSave(draft: EmployeeDraft): void {
    this.isDuplicateEmail = false;
    this.hasSaveError = false;
    this.isSaving = true;
    // Render now, so a repeated duplicate on an unchanged email reaches the form as a fresh false -> true change.
    this.cdr.detectChanges();
    this.employeeService.create(draft).subscribe({
      next: (saved) => {
        this.snackBar.open('Employee added', undefined, { duration: 4000 });
        void this.router.navigate(['/employees'], { state: { savedEmployeeId: saved.id } });
      },
      error: (error: unknown) => {
        this.isSaving = false;
        if (error instanceof DuplicateEmailError) {
          this.isDuplicateEmail = true;
        } else {
          this.hasSaveError = true;
        }
        this.cdr.markForCheck();
      },
    });
  }

  onCancel(): void {
    void this.router.navigate(['/employees']);
  }
}
