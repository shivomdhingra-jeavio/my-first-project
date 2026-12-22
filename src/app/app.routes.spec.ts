import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { filter, firstValueFrom } from 'rxjs';
import { appConfig } from './app.config';

describe('routes', () => {
  let harness: RouterTestingHarness;
  const heading = () => harness.routeNativeElement?.querySelector('h1')?.textContent;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    harness = await RouterTestingHarness.create();
  });

  it('redirects "" to /employees and shows the Employees page', async () => {
    await harness.navigateByUrl('/');
    expect(TestBed.inject(Router).url).toBe('/employees');
    expect(heading()).toBe('Employees');
  });
  it('shows Page not found with a link back for an unknown path', async () => {
    await harness.navigateByUrl('/does-not-exist');
    expect(heading()).toBe('Page not found');
    const link = harness.routeNativeElement?.querySelector('a');
    expect(link?.getAttribute('href')).toBe('/employees');
  });
  it('treats /employees/ (trailing slash) as the Employees page', async () => {
    // The browser Location service drops a trailing slash before the router sees the address
    // (checked in a real browser); do the same here, because navigateByUrl bypasses Location.
    await harness.navigateByUrl(TestBed.inject(Location).normalize('/employees/'));
    expect(heading()).toBe('Employees');
  });
  it('shows Page not found for nested unknown paths, with a query string and fragment', async () => {
    for (const url of ['/foo/bar/baz', '/nope?x=1#y']) {
      await harness.navigateByUrl(url);
      expect(heading()).toBe('Page not found');
    }
    expect(TestBed.inject(Title).getTitle()).toBe('Page not found | Employee Management');
  });
  it('the "Go to Employees" link opens the Employees page', async () => {
    await harness.navigateByUrl('/nope');
    const done = firstValueFrom(
      TestBed.inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd)),
    );
    harness.routeNativeElement?.querySelector('a')?.click();
    await done;
    expect(TestBed.inject(Router).url).toBe('/employees');
  });
  it('shows the Add employee page at /employees/new with its title', async () => {
    await harness.navigateByUrl('/employees/new');
    expect(heading()).toBe('Add employee');
    expect(TestBed.inject(Title).getTitle()).toBe('Add employee | Employee Management');
  });
  it('shows the Edit employee page at /employees/1/edit with its title', async () => {
    await harness.navigateByUrl('/employees/1/edit');
    expect(heading()).toBe('Edit employee');
    expect(TestBed.inject(Title).getTitle()).toBe('Edit employee | Employee Management');
  });
  it('still shows Page not found for /employees/1/edit/extra', async () => {
    await harness.navigateByUrl('/employees/1/edit/extra');
    expect(heading()).toBe('Page not found');
  });
  it('shows the Employee details page at /employees/1 with a title that has no name in it', async () => {
    await harness.navigateByUrl('/employees/1');
    expect(heading()?.trim()).toBe('Maya Patel');
    const title = TestBed.inject(Title).getTitle();
    expect(title).toBe('Employee details | Employee Management');
    expect(title).not.toContain('Maya');
  });
  it('shows "Employee not found" on the details page for /employees/123', async () => {
    await harness.navigateByUrl('/employees/123');
    expect(heading()?.trim()).toBe('Employee details');
    expect(harness.routeNativeElement?.textContent).toContain('Employee not found');
  });
});
