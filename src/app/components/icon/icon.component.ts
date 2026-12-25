import { Component, HostBinding, Input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ICONS, IconName } from './icons';

/** Icône au trait, à la taille et à la couleur du texte voisin. */
@Component({
  selector: 'app-icon',
  template: '',
  styles: [':host { display: inline-block; flex-shrink: 0; width: 1.25em; height: 1.25em; vertical-align: -0.25em; }']
})
export class IconComponent {
  @HostBinding('attr.aria-hidden') readonly hidden = 'true';
  @HostBinding('innerHTML') svg: SafeHtml = '';

  constructor(private sanitizer: DomSanitizer) {}

  @Input() set name(name: IconName) {
    // Contenu constant du fichier icons.ts, jamais une valeur saisie
    this.svg = this.sanitizer.bypassSecurityTrustHtml(`<svg viewBox="0 0 512 512" fill="currentColor" width="100%" height="100%" style="display:block">${ICONS[name] || ''}</svg>`);
  }
}
