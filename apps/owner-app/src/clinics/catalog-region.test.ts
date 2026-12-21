import {matchesCatalogRegion} from './catalog-region';
it('filters explicit cities and excludes unknown addresses from scoped regions',()=>{
 expect(matchesCatalogRegion('Москва, ул. Примерная, 1','moscow')).toBe(true);
 expect(matchesCatalogRegion('г. Москва, ул. Примерная, 1','moscow')).toBe(true);
 expect(matchesCatalogRegion('Московская область, Химки, улица 1','mo')).toBe(true);
 expect(matchesCatalogRegion('МО, Химки, улица 1','mo')).toBe(true);
 expect(matchesCatalogRegion('Мытищи, улица 1','moscow')).toBe(false);
 expect(matchesCatalogRegion('Санкт-Петербург, улица 1','moscow')).toBe(false);
 expect(matchesCatalogRegion('Адрес не указан','moscow')).toBe(false);
 expect(matchesCatalogRegion('Адрес не указан','mo')).toBe(false);
 expect(matchesCatalogRegion('Адрес не указан','all')).toBe(true);
});
