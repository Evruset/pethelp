import {ownerBrand,designTokens as d} from './owner-theme';
// Owner-specific density and layout adapter; palette/spacing/type authority stays canonical.
export const ownerDesign={
 color:d.color,space:d.space,radius:d.radius,type:d.type,
 control:{small:36,medium:44,large:48,icon:20},
 layout:{rail:228,compactRail:88,workspace:1600,summary:360,search:560},
} as const;

export type OwnerButtonVariant='primary'|'secondary'|'tertiary'|'ghost'|'destructive';
export function ownerButtonPalette(variant:OwnerButtonVariant,locked:boolean){
 return {background:locked?d.color.disabled:variant==='primary'?d.color.primary:variant==='secondary'?ownerBrand.mist:variant==='destructive'?d.color.surface:'transparent',foreground:locked?d.color.muted:variant==='destructive'?d.color.error:variant==='primary'?d.color.onPrimary:d.color.primary,spinner:locked?d.color.muted:variant==='primary'?d.color.onPrimary:d.color.primary};
}
