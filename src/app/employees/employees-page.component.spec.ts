import { TestBed } from '@angular/core/testing';
import { EmployeesPageComponent } from './employees-page.component';

describe('EmployeesPageComponent', () => {
  it('shows the Employees heading and the placeholder line', () => {
    const fixture = TestBed.createComponent(EmployeesPageComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('h1')?.textContent).toBe('Employees');
    expect(el.textContent).toContain('Employee screens are coming in a later story.');
  });
});
