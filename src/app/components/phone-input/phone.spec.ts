import { COUNTRY_LIST } from '../country-select/countries';
import { isValidPhone, parsePhone } from './phone';
import { PhoneInputComponent } from './phone-input.component';

const parsed = (value: string) => { const p = parsePhone(value); return [p.country?.code, p.number]; };

describe('Téléphone international', () => {
  it('sépare l\'indicatif du numéro', () => {
    expect(parsed('+226 70 00 00 00')).toEqual(['BF', '70 00 00 00']);
    expect(parsed('0022507 00000000')).toEqual(['CI', '07 00000000']);
    expect(parsed('+86 755 8899 0011')).toEqual(['CN', '755 8899 0011']);
    expect(parsed('+1 876 5551234')).toEqual(['JM', '5551234']);
    expect(parsed('+1 2025550100')).toEqual(['US', '2025550100']);
    expect(parsed('70000000')).toEqual([undefined, '70000000']);
  });

  it('refuse un numéro sans indicatif ou incomplet', () => {
    expect(['+226 70000000', '70000000', '+226 7', '+226 abcdef', ''].map(isValidPhone)).toEqual([true, false, false, false, false]);
  });

  it('a un indicatif valable pour chaque pays', () => {
    expect(COUNTRY_LIST.every(c => /^[1-9]\d{0,3}$/.test(c.dial))).toBeTrue();
  });

  it('suit le pays du formulaire puis garde l\'indicatif choisi', () => {
    const phone = new PhoneInputComponent();
    const emitted: string[] = [];
    phone.valueChange.subscribe(v => { emitted.push(v); phone.value = v; });
    phone.country = 'Burkina Faso';
    phone.ngOnChanges({ country: {} as any });
    phone.onNumber('70000000');
    phone.code = 'FR';
    phone.emit();
    phone.country = 'Mali';
    phone.ngOnChanges({ country: {} as any });
    expect(phone.code).toBe('FR');
    phone.onNumber('+223 60000000');
    expect(emitted).toEqual(['+226 70000000', '+33 70000000', '+223 60000000']);
  });
});
