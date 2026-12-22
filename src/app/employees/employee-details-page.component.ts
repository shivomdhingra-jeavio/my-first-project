import { AsyncPipe, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, map, Observable, of } from 'rxjs';
import { Employee } from '../core/employees/employee.model';
import { EmployeeService } from '../core/employees/employee.service';
import {
  ConfirmDeleteDialogComponent,
  ConfirmDeleteDialogData,
} from './confirm-delete-dialog.component';
import { formatHireDate } from './employee-details-rules';
import { parseEmployeeId } from './employee-form-rules';
import { fullName, statusLabel } from './employee-list-rules';

type DetailsView =
  { status: 'loaded'; employee: Employee } | { status: 'not-found' } | { status: 'error' };

@Component({
  selector: 'app-employee-details-page',
  standalone: true,
  imports: [NgIf, AsyncPipe, RouterLink, MatButtonModule, MatDialogModule, MatSnackBarModule],
  templateUrl: './employee-details-page.component.html',
  styleUrls: ['./employee-details-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeDetailsPageComponent {
  private readonly employeeService = inject(EmployeeService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly cdr = inject(ChangeDetectorRef);
  // The page is never re-entered with another id from inside the app, so the snapshot is enough.
  private readonly id = parseEmployeeId(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  isDeleting = false;
  hasDeleteError = false;
  readonly statusLabel = statusLabel;
  readonly formatHireDate = formatHireDate;

  readonly view$: Observable<DetailsView> =
    this.id === null
      ? of<DetailsView>({ status: 'not-found' })
      : this.employeeService.getById(this.id).pipe(
          map((employee): DetailsView =>
            employee ? { status: 'loaded', employee } : { status: 'not-found' },
          ),
          catchError(() => of<DetailsView>({ status: 'error' })),
        );

  onDelete(employee: Employee): void {
    this.dialog
      .open<ConfirmDeleteDialogComponent, ConfirmDeleteDialogData, boolean>(
        ConfirmDeleteDialogComponent,
        { data: { name: fullName(employee) } },
      )
      .afterClosed()
      .subscribe((isConfirmed) => {
        if (isConfirmed === true) {
          this.deleteEmployee(employee.id);
        }
      });
  }

  private deleteEmployee(id: number): void {
    this.hasDeleteError = false;
    this.isDeleting = true;
    this.cdr.markForCheck();
    this.employeeService.delete(id).subscribe({
      next: () => {
        this.snackBar.open('Employee deleted', undefined, { duration: 4000 });
        void this.router.navigate(['/employees']);
      },
      error: () => {
        this.isDeleting = false;
        this.hasDeleteError = true;
        this.cdr.markForCheck();
      },
    });
  }
}
