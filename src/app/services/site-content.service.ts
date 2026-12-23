import { Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ApiService } from './api.service';

/** Textes et images modifiables dans Admin > Contenus du site. */
@Injectable({ providedIn: 'root' })
export class SiteContentService {
  private readonly cacheKey = 'yiri_site_content';
  // Minimum affiché si l'API ne répond pas à la toute première visite
  private content: Record<string, string> = { brand_name: 'Yiri', brand_accent: 'Souq', site_title: 'YiriSouq' };

  constructor(private api: ApiService, private title: Title) {
    try {
      // Dernière version connue, pour ne pas afficher une page vide pendant le chargement
      this.content = JSON.parse(localStorage.getItem(this.cacheKey) || '') || this.content;
    } catch {}
    this.title.setTitle(this.get('site_title'));
  }

  load(): void {
    this.api.get<{ content: Record<string, string> }>('site-content').subscribe({
      next: res => {
        this.content = res.content;
        this.title.setTitle(this.get('site_title'));
        localStorage.setItem(this.cacheKey, JSON.stringify(res.content));
      },
      error: () => {}
    });
  }

  get(key: string): string {
    return this.content[key] || '';
  }

  lines(key: string): string[] {
    return this.get(key).split('\n').map(line => line.trim()).filter(Boolean);
  }
}
