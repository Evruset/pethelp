import {designTokens as canonical} from './design-tokens.generated';
import {designTokens as owner} from './owner-theme';

it('keeps brand changes inside the Owner adapter without mutating shared platform tokens',()=>{
 expect(canonical.color.primary).toBe('#2467E8');
 expect(owner.color.primary).toBe('#204088');
 expect(owner.space).toBe(canonical.space);
 expect(owner.control).toBe(canonical.control);
});
it('preserves success, warning, error and degraded state semantics across the brand change',()=>{
 for(const key of ['success','successSurface','warning','warningSurface','error','errorSurface','degraded','degradedSurface','disabled','onPrimary'] as const){
  expect(owner.color[key]).toBe(canonical.color[key]);
 }
});
