import { Directive, ElementRef, HostListener } from '@angular/core';

/** Une photo qui ne se charge pas est remplacée par une image neutre. */
@Directive({ selector: 'img' })
export class ImageFallbackDirective {
  constructor(private el: ElementRef<HTMLImageElement>) {}

  @HostListener('error') replace(): void {
    const image = this.el.nativeElement;
    if (!image.src.endsWith('/assets/no-image.svg')) image.src = 'assets/no-image.svg';
  }
}
