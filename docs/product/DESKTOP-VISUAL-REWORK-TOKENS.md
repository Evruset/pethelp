# Owner Design Token Reference

Canonical authority stays packages/design-system/tokens.json; Owner density/layout adapter is src/ui/owner-design.ts. Clinic tokens are unchanged.

|Role|Size/line or value|
|---|---|
|Display|36/44|
|Screen title|28/36|
|Section/subheading|20/28|
|Body|16/24|
|Label/action|14/22|
|Metadata/caption|13/20|
|Spacing|4/8/12/16/24/32/48|
|Buttons desktop small/medium/large|36/44/48; long labels wrap instead of clipping|
|Buttons touch|minimum44; large48|
|Input desktop/touch|44/48|
|Icons|Canonical Atlas-derived14SVG-source rasters; base16/20/24|
|Control/card/panel radius|10/12/20|
|Focus|Canonical focus color, visible keyboard outline; no business handler changes|

Button variants primary,secondary,tertiary(ghostcompatibility),destructive,disabled,loading. Busy controls expose disabled/busy and block commands. Error inputs retain associated accessible labels/hints. Missing/unknown data is not translated into fabricated business facts.
