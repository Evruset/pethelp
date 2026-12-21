# Active UX/UI foundations —1.0.0
**Only active canonical tree:** `packages/design-system/tokens.json`. Generated native TypeScript and Portal CSS/TypeScript embed its SHA256. Run `node dev/design-system-01/generate.mjs --check`. Historical V50/V51 contracts, manifests, mappings and acceptance hashes remain immutable references. Their old claim of current authority is explicitly superseded by DESIGN-SYSTEM-01, not silently edited. COMPATIBILITY.json maps runtime aliases.

Source order: explicit current PO/domain authority → supported backend contracts; final verified Owner Atlas for Owner hierarchy → V50 cross-role/adaptive evidence → adapters. Existing React Native is implementation, not visual authority. See conflict rows in MIGRATION-STATUS.

## Color and information
Primary2467E8; calm neutral surfaces. Semantic foreground/surface pairs: primary/onPrimary, ink/surface, muted/surface, info/infoSurface, success/successSurface, warning/warningSurface, error/errorSurface, degraded/degradedSurface; disabled muted/disabled, focus/focus-visible. Pending is warning with a text label; success requires authoritative confirmation. Critical action uses error with explicit verb; no color-only state. Contrast is computed for actual pairs; text target4.5:1, large text3:1, control/focus3:1. Forced-colors uses system Canvas/CanvasText/LinkText/Highlight; authored colors never override user contrast settings.

## Type and numbers
System-native family with SegoeUI/Roboto/Arial web fallback. Caption13/20, label14/22, body16/24, section20/28, title28/36, display36/44; normal400, labels600, headings700. Native allowFontScaling stays enabled. Do not use tiny prototype labels as a readability target. Essential patient/clinic/service/context text wraps; truncate only with accessible full text and explicit disclosure. Dates use existing server timezone formatters, not a new business clock. Monetary values use Intl and existing informational semantics; tabular numbers for comparable table columns, not identifiers.

## Rhythm, density, layout
Semantic spacing none0/hairline1/micro4/tight8/control12/component16/section24/page32/region48. Comfortable controls48, absolute interaction minimum44. Compact operational rows44; consumer rows64. Page padding16 mobile/32 wide; section24; grids24/32. Radius control10/card12/panel20. Do not append arbitrary per-page constants; use tokens or a justified versioned migration exception. Layout modes and breakpoints are in LAYOUT-PATTERNS; component behavior in COMPONENT-INVENTORY.

## Platform policy
Expo uses generated numeric tokens and existing native primitives; Next uses generated CSS aliases and semantic HTML. Reuse behavior/contracts, not identical JSX. CSS version names vh/v51 remain compatibility aliases, not independent active palettes. Default active presentation is light; legacy automatic dark mode is a historical reference until every active surface has a verified dark adapter. Forced/high contrast is supported through system settings. This is a documented scope decision, not a claim that dark-mode QA occurred.

## Change acceptance
Declare guideline/components/newpattern/a11y/responsive/evidence/exception/tests. Run token/generation/contrast/new-literal gates, focused platform checks, six-width geometry, actual200%, meaningful keyboard and source-bound review. Checksums prove provenance only. Human research and PO acceptance remain distinct.
