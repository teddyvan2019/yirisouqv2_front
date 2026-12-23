import { COUNTRIES, toListedCountry } from './countries';

describe('Liste des pays', () => {
  it('reprend les anciennes saisies libres', () => {
    expect(['Burkina FASO', 'Ivory Coast', 'China', 'cote d’ivoire', 'Senegal', 'Atlantide'].map(toListedCountry))
      .toEqual(['Burkina Faso', "Côte d'Ivoire", 'Chine', "Côte d'Ivoire", 'Sénégal', 'Atlantide']);
  });

  it('ne contient ni doublon ni nom trop long pour la base', () => {
    expect(new Set(COUNTRIES).size).toBe(COUNTRIES.length);
    expect(COUNTRIES.every(c => c.length <= 100)).toBeTrue();
  });
});
