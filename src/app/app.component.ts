import { Component, OnInit } from '@angular/core';
import { NoticeService } from './services/notice.service';
import { ApiService } from './services/api.service';
import { SiteContentService } from './services/site-content.service';
import { CategoryService } from './services/category.service';
import { CurrencyRates, CurrencyService } from './services/currency.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  title = 'frontend';

  constructor(
    public notice: NoticeService,
    private api: ApiService,
    private currencyService: CurrencyService,
    private content: SiteContentService,
    private categories: CategoryService
  ) {}

  ngOnInit(): void {
    this.content.load();
    this.categories.load();

    // Mêmes taux à l'affichage qu'au paiement ; les taux par défaut servent en cas d'échec
    this.api.get<{ currencies: CurrencyRates }>('currencies').subscribe({
      next: res => this.currencyService.setRates(res.currencies),
      error: () => {}
    });
  }
}
