import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSidenav } from '@angular/material/sidenav';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, Router } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { AppComponent } from './app.component';
import { EmployeeService } from './core/employees/employee.service';
import { routes } from './app.routes';

describe('AppComponent', () => {
  let fixture: ComponentFixture<AppComponent>;
  let el: HTMLElement;
  let handset: BehaviorSubject<BreakpointState>;

  const sidenav = () =>
    fixture.debugElement.query(By.directive(MatSidenav)).componentInstance as MatSidenav;
  const menuButton = () => el.querySelector<HTMLElement>('button[aria-label="Open navigation"]');
  const click = (target: HTMLElement | null) => {
    if (!target) throw new Error('element to click not found');
    target.click();
  };
  const setHandset = (matches: boolean) => {
    handset.next({ matches, breakpoints: {} });
    fixture.detectChanges();
  };

  beforeEach(() => {
    handset = new BehaviorSubject<BreakpointState>({ matches: false, breakpoints: {} });
    TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter(routes),
        provideNoopAnimations(),
        {
          provide: EmployeeService,
          useValue: { getAll: () => of([]), delete: jasmine.createSpy('delete') },
        },
        { provide: BreakpointObserver, useValue: { observe: () => handset.asObservable() } },
      ],
    });
    fixture = TestBed.createComponent(AppComponent);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('renders the title, a labelled nav with the Employees link, and a router outlet', () => {
    expect(el.querySelector('mat-toolbar')?.textContent).toContain('Employee Management');
    const link = el.querySelector('nav[aria-label="Main"] a[href="/employees"]');
    expect(link?.textContent?.trim()).toBe('Employees');
    expect(el.querySelector('main router-outlet')).not.toBeNull();
  });
  it('marks the active link with aria-current="page"', async () => {
    await TestBed.inject(Router).navigateByUrl('/employees');
    fixture.detectChanges();
    expect(el.querySelector('nav a[href="/employees"]')?.getAttribute('aria-current')).toBe('page');
  });
  it('on wide screens has no menu button and an open side-mode sidenav', () => {
    expect(menuButton()).toBeNull();
    expect(sidenav().mode).toBe('side');
    expect(sidenav().opened).toBeTrue();
  });
  it('on handset shows the menu button and a closed over-mode sidenav', () => {
    setHandset(true);
    expect(menuButton()).not.toBeNull();
    expect(sidenav().mode).toBe('over');
    expect(sidenav().opened).toBeFalse();
  });
  it('the menu button opens the sidenav, picking a link closes it, and it can be reopened', async () => {
    setHandset(true);
    click(menuButton());
    fixture.detectChanges();
    expect(sidenav().opened).toBeTrue();
    click(el.querySelector<HTMLElement>('nav a'));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(sidenav().opened).toBeFalse();
    click(menuButton());
    fixture.detectChanges();
    expect(sidenav().opened).toBeTrue();
  });
  it('returning to a wide screen removes the menu button and reopens the sidenav in side mode', () => {
    setHandset(true);
    setHandset(false);
    expect(menuButton()).toBeNull();
    expect(sidenav().mode).toBe('side');
    expect(sidenav().opened).toBeTrue();
  });
  it('on wide screens picking a link keeps the sidenav open', async () => {
    click(el.querySelector<HTMLElement>('nav a'));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(sidenav().opened).toBeTrue();
  });
});
