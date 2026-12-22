import { Directive, ElementRef, HostBinding, HostListener, inject, Input } from '@angular/core';
import { Router } from '@angular/router';

/**
 * Mouse convenience for table rows: a plain primary click outside the row's own controls navigates.
 * Keyboard users use the link inside the row, so the host gets no tab stop or role.
 */
@Directive({ selector: '[appRowLink]', standalone: true })
export class RowLinkDirective {
  @Input() appRowLink: readonly unknown[] = [];
  @HostBinding('class.row-link') readonly hasRowLinkClass = true;

  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  @HostListener('click', ['$event'])
  onClick(event: MouseEvent): void {
    if (this.isPlainClickOutsideControls(event)) {
      void this.router.navigate([...this.appRowLink]);
    }
  }

  private isPlainClickOutsideControls(event: MouseEvent): boolean {
    const hasModifier = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
    if (event.button !== 0 || hasModifier || !(event.target instanceof Element)) {
      return false;
    }
    const control = event.target.closest('a, button, input');
    return !(control && this.host.contains(control));
  }
}
