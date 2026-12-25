import { Component, Input } from '@angular/core';
import { ProductDetails } from './product-details';

@Component({
  selector: 'app-product-details-fields',
  templateUrl: './product-details-fields.component.html'
})
export class ProductDetailsFieldsComponent {
  @Input() details!: ProductDetails;

  readonly maxSpecs = 20;
  readonly suggestions = ['Tailles disponibles', 'Couleur', 'Matière', 'Marque', 'Modèle', 'État', 'Contenu du colis', 'Garantie', 'Pays de fabrication'];
}
