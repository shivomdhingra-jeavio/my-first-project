import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NotFoundPageComponent } from './not-found-page.component';

describe('NotFoundPageComponent', () => {
  it('shows the message and a link back to Employees', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(NotFoundPageComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('h1')?.textContent).toBe('Page not found');
    expect(el.textContent).toContain("The page you're looking for doesn't exist.");
    const link = el.querySelector('a');
    expect(link?.textContent).toBe('Go to Employees');
    expect(link?.getAttribute('href')).toBe('/employees');
  });
});
