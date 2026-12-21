import {clinicName,serviceDisplay} from './product-display';
describe('truth-safe display adapters',()=>{
 it('separates known fixture provenance, composition and explicit from price without editing raw data',()=>{const raw='Первичный приём · СИНТЕТИКА · от 1550 ₽; Осмотр; исследования отдельно';expect(serviceDisplay(raw,'1550.00')).toEqual({name:'Первичный приём',demonstration:true,fromPrice:true,description:'Осмотр',additionalCostConditions:'исследования отдельно'});expect(raw).toContain('СИНТЕТИКА');expect(clinicName('СИНТЕТИКА · Клиника')).toBe('Клиника');});
 it('does not infer price kind or clinical detail from an ordinary name or mismatched amount',()=>{expect(serviceDisplay('Осмотр','1200.00')).toMatchObject({name:'Осмотр',fromPrice:false,description:null});expect(serviceDisplay('Осмотр · СИНТЕТИКА · от 1550 ₽; Осмотр','1700.00').fromPrice).toBe(false);});
});
