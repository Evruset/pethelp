import {designTokens as canonical} from './design-tokens.generated';

/** Owner app brand layer. Shared platform tokens and semantic status colors remain canonical. */
export const ownerBrand=Object.freeze({name:'Vetora',navy:'#204088',cyan:'#0098b8',deep:'#084878',text:'#006b80',mist:'#edf7f9'});
export const designTokens={
 ...canonical,
 color:{...canonical.color,primary:ownerBrand.navy,focus:ownerBrand.text,selected:'#e8f2f7',info:ownerBrand.deep,infoSurface:ownerBrand.mist,canvas:'#f6f9fc'},
 radius:{...canonical.radius,control:14,card:20,panel:28},
} as const;
