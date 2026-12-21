import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, TitleStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { PageTitleStrategy } from './page-title.strategy';

@Component({ standalone: true, template: '', changeDetection: ChangeDetectionStrategy.OnPush })
class DummyComponent {}

describe('PageTitleStrategy', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'a', title: 'Employees', component: DummyComponent },
          { path: 'b', component: DummyComponent },
        ]),
        { provide: TitleStrategy, useClass: PageTitleStrategy },
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  it('formats a titled route as "<title> | Employee Management"', async () => {
    await harness.navigateByUrl('/a');
    expect(TestBed.inject(Title).getTitle()).toBe('Employees | Employee Management');
  });
  it('falls back to "Employee Management" when a route has no title', async () => {
    await harness.navigateByUrl('/b');
    expect(TestBed.inject(Title).getTitle()).toBe('Employee Management');
  });
});
