import { Component } from '@angular/core';
import { SiteContentService } from '../../services/site-content.service';
import { IconName } from '../icon/icons';
import { AuthService } from '../../services/auth.service';

// Les icônes sont saisies en emoji dans l'administration : les plus courantes sont dessinées
const DRAWN: Record<string, IconName> = {
  '🛡': 'shield', '🔒': 'lock', '🏬': 'store', '🏪': 'store', '🛵': 'bike', '🚚': 'car', '📦': 'box', '💳': 'card', '🌍': 'globe', '📞': 'phone', '⭐': 'star'
};

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.css']
})
export class FooterComponent {
  constructor(public auth: AuthService, public content: SiteContentService) {}

  get advantages(): { title: string; text: string; raw: string; icon?: IconName }[] {
    return [1, 2, 3, 4].map(n => {
      const raw = this.content.get(`footer_card${n}_icon`);
      return { title: this.content.get(`footer_card${n}_title`), text: this.content.get(`footer_card${n}_text`), raw, icon: DRAWN[raw.replace('\uFE0F', '')] };
    }).filter(a => a.title);
  }

  byIndex = (index: number) => index;
}
