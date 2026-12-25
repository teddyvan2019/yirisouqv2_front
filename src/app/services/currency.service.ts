import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type CurrencyCode = 'USD' | 'EUR' | 'XOF' | 'CNY';
export type CurrencyRates = Partial<Record<CurrencyCode, { rate: number; decimals: number }>>;

@Injectable({
  providedIn: 'root'
})
export class CurrencyService {
  private currentCurrencySubject = new BehaviorSubject<CurrencyCode>('USD');
  public currentCurrency$ = this.currentCurrencySubject.asObservable();

  private rates: Record<CurrencyCode, { rate: number; symbol: string; decimals: number }> = {
    USD: { rate: 1.0, symbol: '$', decimals: 2 },
    EUR: { rate: 0.92, symbol: '€', decimals: 2 },
    XOF: { rate: 600.0, symbol: 'FCFA', decimals: 0 },
    CNY: { rate: 7.23, symbol: '¥', decimals: 2 },
  };

  constructor() {
    const saved = localStorage.getItem('yiri_currency') as CurrencyCode;
    if (saved && this.rates[saved]) {
      this.currentCurrencySubject.next(saved);
    }
  }

  public get currentCurrency(): CurrencyCode {
    return this.currentCurrencySubject.value;
  }

  public setCurrency(currency: CurrencyCode): void {
    if (this.rates[currency]) {
      this.currentCurrencySubject.next(currency);
      localStorage.setItem('yiri_currency', currency);
    }
  }

  public readonly codes = Object.keys(this.rates) as CurrencyCode[];

  public symbol(currency: string): string {
    return this.rates[currency as CurrencyCode]?.symbol || currency;
  }

  public decimals(currency: CurrencyCode): number {
    return this.rates[currency].decimals;
  }

  public setRates(rates: CurrencyRates): void {
    (Object.keys(this.rates) as CurrencyCode[]).forEach(code => {
      const rate = Number(rates?.[code]?.rate);
      if (rate > 0) this.rates[code].rate = rate;
    });
  }

  public convert(usdAmount: number): number {
    const config = this.rates[this.currentCurrency];
    const converted = usdAmount * config.rate;
    return config.decimals === 0 ? Math.round(converted) : Math.round(converted * 100) / 100;
  }

  /** Montant USD (catalogue, panier, statistiques) affiché dans la devise choisie. */
  public format(usdAmount: number): string {
    return this.formatIn(this.convert(usdAmount), this.currentCurrency);
  }

  /** Montant déjà exprimé dans `currency` (commande passée) : aucune conversion. */
  public formatIn(amount: number | string, currency: string): string {
    const config = this.rates[currency as CurrencyCode];
    const value = Number(amount);
    if (!config) return `${currency} ${value.toLocaleString('en-US')}`;

    const text = value.toLocaleString('en-US', {
      minimumFractionDigits: config.decimals,
      maximumFractionDigits: config.decimals
    });
    return currency === 'XOF' ? `${text} ${config.symbol}` : `${config.symbol}${text}`;
  }
}
