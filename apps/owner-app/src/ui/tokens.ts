import {designTokens as d} from './owner-theme';
export {designTokens} from './owner-theme';
// Compatibility adapter; aliases map to the single active contract, never a second palette.
export const uiTokens = Object.freeze({
 spacing:Object.freeze({xs:d.space.tight,sm:d.space.tight,md:d.space.component,lg:d.space.component,xl:d.space.section}),
 radius:Object.freeze({control:d.radius.control,card:d.radius.card}),
 typography:Object.freeze({heading:Object.freeze({fontSize:d.type.section.size,lineHeight:d.type.section.line,fontWeight:'700' as const}),action:Object.freeze({fontSize:d.type.label.size,lineHeight:d.type.label.line,fontWeight:d.type.label.weight})}),
 color:Object.freeze({primary:d.color.primary,disabled:d.color.disabled,border:d.color.controlBorder,subtleBorder:d.color.border,canvas:d.color.surface,ink:d.color.ink,muted:d.color.muted,soft:d.color.selected,critical:d.color.error,onPrimary:d.color.onPrimary})
});
