import { Component, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';
import { CurrencyCode, CurrencyService } from '../../services/currency.service';
import { LangCode, LanguageService } from '../../services/language.service';
import { CategoryService } from '../../services/category.service';
import { IconName } from '../icon/icons';
import { SiteContentService } from '../../services/site-content.service';

interface Workspace { link: string; label: string; icon: IconName; }

const WORKSPACES: Record<string, Workspace> = {
  ADMIN: { link: '/admin', label: 'Administration', icon: 'settings' },
  VENDOR: { link: '/vendor', label: 'Ma boutique', icon: 'store' },
  DELIVERY_AGENT: { link: '/courier', label: 'Mes courses', icon: 'bike' },
  DELIVERY_AGENCY: { link: '/agency', label: 'Mon agence', icon: 'bike' }
};

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})
export class HeaderComponent {
  searchQuery = '';
  selectedCategory = '';
  showUserDropdown = false;
  showCategoriesMenu = false;

  constructor(
    public auth: AuthService,
    public cart: CartService,
    public currencyService: CurrencyService,
    public langService: LanguageService,
    public categoryService: CategoryService,
    public content: SiteContentService,
    private router: Router
  ) {}

  /** L'espace de travail du compte connecté, s'il en a un. */
  get workspace(): Workspace | null {
    return WORKSPACES[this.auth.currentUser?.role || ''] || null;
  }

  @HostListener('document:click')
  @HostListener('document:keydown.escape')
  closeMenus(): void {
    this.showUserDropdown = this.showCategoriesMenu = false;
  }

  onSearch(): void {
    const queryParams: any = {};
    if (this.searchQuery) queryParams.q = this.searchQuery;
    if (this.selectedCategory) queryParams.category = this.selectedCategory;
    this.router.navigate(['/'], { queryParams, fragment: 'catalogue' });
  }

  setCurrency(curr: CurrencyCode): void {
    this.currencyService.setCurrency(curr);
  }

  setLanguage(lang: LangCode): void {
    this.langService.setLanguage(lang);
  }

  logout(): void {
    this.auth.logout();
    this.showUserDropdown = false;
    this.router.navigate(['/']);
  }
}
