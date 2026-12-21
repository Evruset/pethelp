/** Presentation filter only: it never grants access or changes server authority. */
export type CatalogRegion='all'|'moscow'|'mo';
export function matchesCatalogRegion(address:string,region:CatalogRegion){
 if(region==='all')return true;
 const text=address.toLocaleLowerCase('ru').replace(/ё/g,'е').trim();
 if(/московская область|московская обл\.?|(?:^|[,\s])мо[,\s]|красногорск|мытищи/.test(text))return region==='mo';
 if(/^(?:г(?:ород)?\.?\s*)?москва(?:[,\s]|$)/.test(text))return region==='moscow';
 // Unknown city is not silently classified as Moscow.
 return false;
}
