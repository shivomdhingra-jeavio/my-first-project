import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RowLinkDirective } from './row-link.directive';

@Component({
  selector: 'app-row-link-host',
  standalone: true,
  imports: [RowLinkDirective],
  template: `
    <table>
      <tbody>
        <tr [appRowLink]="['/employees', 7]">
          <td class="cell">Cell</td>
          <td>
            <a class="inner-link">Link</a>
            <button type="button"><span class="inner-span">Button</span></button>
            <input aria-label="Box" />
          </td>
        </tr>
      </tbody>
    </table>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class RowLinkHostComponent {}

describe('RowLinkDirective', () => {
  let fixture: ComponentFixture<RowLinkHostComponent>;
  let navigate: jasmine.Spy;

  const find = (selector: string) =>
    (fixture.nativeElement as HTMLElement).querySelector(selector) as HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RowLinkHostComponent],
      providers: [provideRouter([])],
    });
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    fixture = TestBed.createComponent(RowLinkHostComponent);
    fixture.detectChanges();
  });

  it('navigates to the commands on a primary click on a cell', () => {
    find('.cell').click();
    expect(navigate).toHaveBeenCalledOnceWith(['/employees', 7]);
  });
  it('ignores clicks on a link, a button, an element inside a button, or an input in the row', () => {
    for (const selector of ['.inner-link', 'button', '.inner-span', 'input']) {
      find(selector).click();
      expect(navigate).withContext(selector).not.toHaveBeenCalled();
    }
  });
  it('ignores Ctrl, Meta, Shift and Alt clicks and a middle click', () => {
    const variants: MouseEventInit[] = [
      { ctrlKey: true },
      { metaKey: true },
      { shiftKey: true },
      { altKey: true },
      { button: 1 },
    ];
    for (const init of variants) {
      find('.cell').dispatchEvent(new MouseEvent('click', { bubbles: true, ...init }));
      expect(navigate).withContext(JSON.stringify(init)).not.toHaveBeenCalled();
    }
  });
  it('marks the row for the pointer cursor without making it a tab stop', () => {
    const row = find('tr');
    expect(row.classList).toContain('row-link');
    expect(row.hasAttribute('tabindex')).toBeFalse();
    expect(row.hasAttribute('role')).toBeFalse();
  });
});
