import { NgFor, NgIf } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  inject,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { EmployeeDraft, EmployeeStatus } from '../core/employees/employee.model';
import { EMPLOYEE_STATUSES, statusLabel } from './employee-list-rules';
import {
  EMAIL_MAX_LENGTH,
  EMPLOYEE_DEPARTMENTS,
  FIRST_NAME_MAX_LENGTH,
  fromIsoDate,
  JOB_TITLE_MAX_LENGTH,
  LAST_NAME_MAX_LENGTH,
  toEmployeeDraft,
} from './employee-form-rules';
import { emailFormat, maxLengthAfterTrim, requiredAfterTrim } from './employee-form-validators';

@Component({
  selector: 'app-employee-form',
  standalone: true,
  imports: [
    NgIf,
    NgFor,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatButtonModule,
  ],
  templateUrl: './employee-form.component.html',
  styleUrls: ['./employee-form.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeFormComponent implements OnChanges {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** null: Add (Status Active, others empty). Set: the form is pre-filled with it. */
  @Input() employee: EmployeeDraft | null = null;
  /** Save is disabled while true. */
  @Input() isSaving = false;
  /** True: Email shows "Another employee already uses this email." */
  @Input() isDuplicateEmail = false;
  @Output() save = new EventEmitter<EmployeeDraft>();
  // eslint-disable-next-line @angular-eslint/no-output-native -- the design (D4) names this output "cancel"
  @Output() cancel = new EventEmitter<void>();

  readonly departments = EMPLOYEE_DEPARTMENTS;
  readonly statuses = EMPLOYEE_STATUSES;
  readonly statusLabel = statusLabel;

  readonly form = new FormGroup({
    firstName: new FormControl('', {
      nonNullable: true,
      validators: [requiredAfterTrim, maxLengthAfterTrim(FIRST_NAME_MAX_LENGTH)],
    }),
    lastName: new FormControl('', {
      nonNullable: true,
      validators: [requiredAfterTrim, maxLengthAfterTrim(LAST_NAME_MAX_LENGTH)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [requiredAfterTrim, emailFormat, maxLengthAfterTrim(EMAIL_MAX_LENGTH)],
    }),
    department: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    jobTitle: new FormControl('', {
      nonNullable: true,
      validators: [requiredAfterTrim, maxLengthAfterTrim(JOB_TITLE_MAX_LENGTH)],
    }),
    hireDate: new FormControl<Date | null>(null, { validators: [Validators.required] }),
    status: new FormControl<EmployeeStatus>('active', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  ngOnChanges(changes: SimpleChanges): void {
    const employee = changes['employee'];
    if (employee && this.employee) {
      this.form.reset({ ...this.employee, hireDate: fromIsoDate(this.employee.hireDate) });
    }
    if (changes['isDuplicateEmail']) {
      const email = this.form.controls.email;
      if (this.isDuplicateEmail) {
        email.markAsTouched();
        email.setErrors({ ...email.errors, duplicateEmail: true });
      } else {
        email.updateValueAndValidity({ emitEvent: false });
      }
    }
  }

  onSubmit(): void {
    if (this.isSaving) {
      return;
    }
    // A duplicate-email error comes from the last save, not from the value: Save checks the value afresh.
    if (this.form.controls.email.hasError('duplicateEmail')) {
      this.form.controls.email.updateValueAndValidity({ emitEvent: false });
    }
    const { hireDate, ...rest } = this.form.getRawValue();
    if (this.form.invalid || hireDate === null) {
      this.form.markAllAsTouched();
      this.host.nativeElement.querySelector<HTMLElement>('[formControlName].ng-invalid')?.focus();
      return;
    }
    this.save.emit(toEmployeeDraft({ ...rest, hireDate }));
  }
}
