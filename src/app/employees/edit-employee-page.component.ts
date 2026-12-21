import { AsyncPipe, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject } from '@angular/core';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, map, Observable, of } from 'rxjs';
import { DuplicateEmailError } from '../core/employees/employee-errors';
import { Employee, EmployeeDraft } from '../core/employees/employee.model';
import { EmployeeService } from '../core/employees/employee.service';
import { EmployeeFormComponent } from './employee-form.component';
import { parseEmployeeId } from './employee-form-rules';

type EditView =
  { status: 'loaded'; employee: Employee } | { status: 'not-found' } | { status: 'error' };

@Component({
  selector: 'app-edit-employee-page',
  standalone: true,
  imports: [NgIf, AsyncPipe, RouterLink, MatSnackBarModule, EmployeeFormComponent],
  templateUrl: './edit-employee-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditEmployeePageComponent {
  private readonly employeeService = inject(EmployeeService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly cdr = inject(ChangeDetectorRef);
  // The page is never re-entered with another id from inside the app, so the snapshot is enough.
  private readonly id = parseEmployeeId(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  isSaving = false;
  isDuplicateEmail = false;
  hasSaveError = false;

  readonly view$: Observable<EditView> =
    this.id === null
      ? of<EditView>({ status: 'not-found' })
      : this.employeeService.getById(this.id).pipe(
          map((employee): EditView =>
            employee ? { status: 'loaded', employee } : { status: 'not-found' },
          ),
          catchError(() => of<EditView>({ status: 'error' })),
        );

  onSave(draft: EmployeeDraft): void {
    if (this.id === null) {
      return;
    }
    this.isDuplicateEmail = false;
    this.hasSaveError = false;
    this.isSaving = true;
    // Render now, so a repeated duplicate on an unchanged email reaches the form as a fresh false -> true change.
    this.cdr.detectChanges();
    this.employeeService.update(this.id, draft).subscribe({
      next: (saved) => {
        this.snackBar.open('Changes saved', undefined, { duration: 4000 });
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
