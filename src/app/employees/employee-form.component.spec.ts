/* eslint-disable @typescript-eslint/no-non-null-assertion -- test helpers assert elements exist */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { EmployeeDraft } from '../core/employees/employee.model';
import { EmployeeFormComponent } from './employee-form.component';
import { fromIsoDate } from './employee-form-rules';

const maya: EmployeeDraft = {
  firstName: 'Maya',
  lastName: 'Patel',
  email: 'maya.patel@example.com',
  department: 'Engineering',
  jobTitle: 'Software Engineer',
  hireDate: '2019-03-11',
  status: 'active',
};
const validValues = () => ({
  firstName: 'Zara',
  lastName: 'Young',
  email: 'zara.young@example.com',
  department: 'Finance',
  jobTitle: 'Accountant',
  hireDate: new Date(2024, 4, 6) as Date | null,
  status: 'active',
});

describe('EmployeeFormComponent', () => {
  let fixture: ComponentFixture<EmployeeFormComponent>;
  let component: EmployeeFormComponent;
  let el: HTMLElement;
  let saved: EmployeeDraft[];
  let cancelled: number;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [EmployeeFormComponent],
      providers: [provideNoopAnimations()],
    });
    fixture = TestBed.createComponent(EmployeeFormComponent);
    component = fixture.componentInstance;
    el = fixture.nativeElement as HTMLElement;
    saved = [];
    cancelled = 0;
    component.save.subscribe((d) => saved.push(d));
    component.cancel.subscribe(() => cancelled++);
    fixture.detectChanges();
  });

  const setValues = (values: Record<string, unknown>) => {
    component.form.patchValue(values);
    fixture.detectChanges();
  };
  const submit = () => {
    el.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    fixture.detectChanges();
  };
  const field = (label: string): HTMLElement => {
    const found = Array.from(el.querySelectorAll<HTMLElement>('mat-form-field')).find(
      (f) => f.querySelector('mat-label')?.textContent?.trim() === label,
    );
    if (!found) throw new Error(`No field ${label}`);
    return found;
  };
  const errorOf = (label: string) =>
    field(label).querySelector('mat-error')?.textContent?.trim() ?? '';
  const inputOf = (label: string) => field(label).querySelector('input') as HTMLInputElement;

  it('AC1: Save with every required field empty shows each error, emits nothing and focuses the first invalid field', () => {
    document.body.appendChild(el);
    setValues({
      firstName: '',
      lastName: '',
      email: '',
      department: '',
      jobTitle: '',
      hireDate: null,
    });
    submit();
    expect(errorOf('First name')).toBe('Enter a first name');
    expect(errorOf('Last name')).toBe('Enter a last name');
    expect(errorOf('Email')).toBe('Enter an email');
    expect(errorOf('Department')).toBe('Choose a department');
    expect(errorOf('Job title')).toBe('Enter a job title');
    expect(errorOf('Hire date')).toBe('Enter a hire date');
    expect(saved).toEqual([]);
    expect(document.activeElement).toBe(inputOf('First name'));
    el.remove();
  });

  it('AC2: an invalid email shows the format error and Save emits nothing', () => {
    setValues({ ...validValues(), email: 'not-an-email' });
    submit();
    expect(errorOf('Email')).toBe('Enter a valid email, like name@example.com');
    expect(saved).toEqual([]);
  });

  it('spaces-only text counts as empty', () => {
    setValues({ ...validValues(), firstName: '   ' });
    submit();
    expect(errorOf('First name')).toBe('Enter a first name');
    expect(saved).toEqual([]);
  });

  it('enforces the maximum lengths', () => {
    const cases: [string, string, number, string][] = [
      ['First name', 'firstName', 50, 'First name can be at most 50 characters'],
      ['Last name', 'lastName', 50, 'Last name can be at most 50 characters'],
      ['Job title', 'jobTitle', 100, 'Job title can be at most 100 characters'],
    ];
    for (const [label, key, max, message] of cases) {
      setValues({ ...validValues(), [key]: 'a'.repeat(max) });
      component.form.markAllAsTouched();
      fixture.detectChanges();
      expect(errorOf(label)).withContext(`${label} at limit`).toBe('');
      setValues({ ...validValues(), [key]: 'a'.repeat(max + 1) });
      expect(errorOf(label)).withContext(`${label} over limit`).toBe(message);
    }
    setValues({ ...validValues(), email: 'a'.repeat(254 - 12) + '@example.com' });
    expect(errorOf('Email')).toBe('');
    setValues({ ...validValues(), email: 'a'.repeat(255 - 12) + '@example.com' });
    expect(errorOf('Email')).toBe('Email can be at most 254 characters');
  });

  it('starts with Status Active and Department, names and email empty when employee is null', () => {
    expect(component.form.getRawValue()).toEqual({
      firstName: '',
      lastName: '',
      email: '',
      department: '',
      jobTitle: '',
      hireDate: null,
      status: 'active',
    });
  });

  it('AC4: a given employee pre-fills every field', () => {
    fixture.componentRef.setInput('employee', maya);
    fixture.detectChanges();
    const value = component.form.getRawValue();
    expect(value.firstName).toBe('Maya');
    expect(value.lastName).toBe('Patel');
    expect(value.email).toBe('maya.patel@example.com');
    expect(value.department).toBe('Engineering');
    expect(value.jobTitle).toBe('Software Engineer');
    expect(value.status).toBe('active');
    expect(value.hireDate).toEqual(fromIsoDate('2019-03-11'));
    expect(inputOf('First name').value).toBe('Maya');
    expect(inputOf('Last name').value).toBe('Patel');
    expect(inputOf('Email').value).toBe('maya.patel@example.com');
    expect(inputOf('Job title').value).toBe('Software Engineer');
  });

  it('a hire date that is not a date shows "Enter a valid date"', () => {
    setValues(validValues());
    const input = inputOf('Hire date');
    input.value = 'not a date';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    submit();
    expect(errorOf('Hire date')).toBe('Enter a valid date');
    expect(saved).toEqual([]);
  });

  it('isDuplicateEmail shows the duplicate error under Email and clears when Email changes', () => {
    setValues(validValues());
    fixture.componentRef.setInput('isDuplicateEmail', true);
    fixture.detectChanges();
    expect(errorOf('Email')).toBe('Another employee already uses this email.');
    component.form.controls['email'].setValue('other@example.com');
    fixture.detectChanges();
    expect(errorOf('Email')).toBe('');
  });

  it('a valid Save emits the trimmed draft with hireDate as YYYY-MM-DD', () => {
    setValues({
      firstName: ' Zara ',
      lastName: ' Young ',
      email: ' zara.young@example.com ',
      department: 'Finance',
      jobTitle: ' Accountant ',
      hireDate: new Date(2024, 4, 6, 23, 59),
      status: 'on-leave',
    });
    submit();
    expect(saved).toEqual([
      {
        firstName: 'Zara',
        lastName: 'Young',
        email: 'zara.young@example.com',
        department: 'Finance',
        jobTitle: 'Accountant',
        hireDate: '2024-05-06',
        status: 'on-leave',
      },
    ]);
  });

  it('Save is disabled while isSaving and a submit does nothing', () => {
    setValues(validValues());
    fixture.componentRef.setInput('isSaving', true);
    fixture.detectChanges();
    expect(el.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled).toBeTrue();
    component.onSubmit();
    expect(saved).toEqual([]);
  });

  it('Cancel emits cancel without validating', () => {
    const cancelButton = Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find(
      (b) => b.textContent?.trim() === 'Cancel',
    )!;
    cancelButton.click();
    fixture.detectChanges();
    expect(cancelled).toBe(1);
    expect(el.querySelectorAll('mat-error').length).toBe(0);
    expect(saved).toEqual([]);
  });

  it('every field has a visible label and errors are linked to their field', () => {
    const labels = Array.from(el.querySelectorAll('mat-form-field mat-label')).map((l) =>
      l.textContent?.trim(),
    );
    expect(labels).toEqual([
      'First name',
      'Last name',
      'Email',
      'Department',
      'Job title',
      'Hire date',
      'Status',
    ]);
    submit();
    const input = inputOf('First name');
    const describedBy = input.getAttribute('aria-describedby') ?? '';
    const target = describedBy
      .split(' ')
      .map((id) => document.getElementById(id) ?? el.querySelector(`[id="${id}"]`))
      .find((n) => n?.querySelector('mat-error') || n?.tagName === 'MAT-ERROR');
    expect(target).withContext(`aria-describedby="${describedBy}"`).toBeTruthy();
    expect(el.querySelector('mat-error')?.id).toBeTruthy();
    expect(describedBy).toContain(el.querySelector('mat-error')!.id);
  });

  it('Department and Status list exactly the four departments and the three status labels', () => {
    const seen = new Set<Element>();
    const optionsOf = (label: string): string[] => {
      field(label).querySelector<HTMLElement>('.mat-mdc-select-trigger')!.click();
      fixture.detectChanges();
      const fresh = Array.from(document.querySelectorAll('mat-option')).filter((o) => !seen.has(o));
      fresh.forEach((o) => seen.add(o));
      return fresh.map((o) => o.textContent?.trim() ?? '');
    };
    expect(optionsOf('Department')).toEqual(['Engineering', 'Finance', 'People', 'Sales']);
    expect(optionsOf('Status')).toEqual(['Active', 'On leave', 'Inactive']);
    expect(fixture.debugElement.query(By.css('form'))).toBeTruthy();
  });
});
