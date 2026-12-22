import { ApplicationRef, NgZone } from '@angular/core';
import { fakeAsync, flush, TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ConfirmDeleteDialogComponent } from './confirm-delete-dialog.component';

describe('ConfirmDeleteDialogComponent', () => {
  let closedWith: boolean | undefined | 'open';

  const container = () => document.querySelector('mat-dialog-container');
  const title = () => document.querySelector('[mat-dialog-title]') as HTMLElement;
  const buttons = () => Array.from(document.querySelectorAll('mat-dialog-container button'));
  const button = (text: string) =>
    buttons().find((b) => b.textContent?.trim() === text) as HTMLButtonElement;

  function open(name = 'Maya Patel') {
    closedWith = 'open';
    TestBed.inject(NgZone).run(() => {
      TestBed.inject(MatDialog)
        .open(ConfirmDeleteDialogComponent, { data: { name } })
        .afterClosed()
        .subscribe((result) => (closedWith = result));
    });
    TestBed.inject(ApplicationRef).tick();
    flush();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [MatDialogModule],
      providers: [provideNoopAnimations()],
    });
  });
  afterEach(() => TestBed.inject(MatDialog).closeAll());

  it('AC3: the title names the employee and the text explains the delete', fakeAsync(() => {
    open();
    expect(title().textContent?.trim()).toBe('Delete Maya Patel?');
    expect(document.querySelector('mat-dialog-content')?.textContent?.trim()).toBe(
      "This removes them from the employee list. This can't be undone.",
    );
    expect(buttons().map((b) => b.textContent?.trim())).toEqual(['Cancel', 'Delete']);
    expect(buttons().map((b) => b.getAttribute('type'))).toEqual(['button', 'button']);
    flush();
  }));
  it('is labelled by its title', fakeAsync(() => {
    open();
    expect(title().id).toBeTruthy();
    expect(container()?.getAttribute('aria-labelledby')).toBe(title().id);
    flush();
  }));
  it('puts focus on Cancel first', fakeAsync(() => {
    open();
    expect(document.activeElement?.textContent?.trim()).toBe('Cancel');
    flush();
  }));
  it('Cancel closes with false', fakeAsync(() => {
    open();
    button('Cancel').click();
    flush();
    expect(closedWith).toBeFalse();
    expect(container()).toBeNull();
  }));
  it('Delete closes with true', fakeAsync(() => {
    open();
    button('Delete').click();
    flush();
    expect(closedWith).toBeTrue();
  }));
  it('renders the name as text, never as HTML', fakeAsync(() => {
    open('<b>Maya</b> Patel');
    expect(title().textContent?.trim()).toBe('Delete <b>Maya</b> Patel?');
    expect(title().querySelector('b')).toBeNull();
    flush();
  }));
});
