# Responsive task layouts
Canonical breakpoints: mobile<768; tablet768–1023; desktop≥1024. Preserve immutable historical1121 evidence as compatibility mapping, not a second active breakpoint. Widths apply **after** navigation/workspace boundary: reading/form720/480; detail1040; standard1240; wide registry/dashboard1600. Consumer sidebar224, tablet rail88; Clinic sidebar264 with existing mobile/rail navigation. At1920 a registry uses available workspace, not a tiny centered card. Use minmax(0,1fr), min-width0, wrapping identity fields; no negative-margin compensations or duplicated interactive copies.

| Template | Mobile | Tablet | Desktop/task width |
|---|---|---|---|
| Public Marketplace Home | Value/discovery then optional account; bottomnav | Rail + balanced sections | Standard two columns after sidebar |
| Clinic Catalog | Search/compact cards, price facts | Two columns when labels fit | Standard/wide grid, no giant stretched cards |
| Service Discovery | Search then real service rows | Rail + contextual aside | Standard primary/aside |
| Clinic Detail | Identity/address then services | Service/detail columns | Detail/standard side identity; full price labels |
| Booking Wizard | One step/context + fixed primary action | Form + summary if readable | Reading/form plus contextual summary |
| Confirmation/Pending | Distinct state→facts→next action | Status/facts + optional account | Detail columns; status never decorative KPI |
| Pet Profile | Explicit selected identity→facts | Identity + protected sections | Detail columns; unavailable fields omitted |
| Medical Timeline | Source/time rows + detail | Balanced chronology/context | Reading content + provenance aside |
| Clinic Dashboard | Today + actionable queues and links | Stacked task areas/rail | Wide operational priorities after sidebar |
| Administrative Registry | Labeled compact rows or scrollable named table region | Dense table/filters | Wide workspace, status/action columns |
| Booking Journal | Date/branch/queue then appointments | Operational grouping | Wide journal; no client FIFO reorder |
| Schedule/Calendar | Accessible date/slot section | Calendar plus detail | Wide calendar; role existing actions only |
| Vet Visit Workspace | Patient/time, clinical vs owner-source sections | Stacked consequential content | Wide list; detail1040–1240 plus provenance column |

Spacing:16mobile/32wide outside;24sections;16component;8label/content. Interaction target≥44, comfortable48. Sticky actions remain in normal flex/grid geometry with safe-area inset, not absolute overlap. In a short200% viewport scroll content independently while keeping actions reachable. Tables may scroll internally with accessible region name and keyboard focus; no outer horizontal scroll. Modal/sheet scroll internally with escape, focus trap and return.

Geometry evidence:390/430/768/1024/1440/1920 and genuine browser zoom200%. Measure content/sidebar boundary, padding/grid balance, labels/clipping, inner vs outer scrolling and sticky reachability. Compare source hierarchy/density, not merely overflow/checksum. Mobile-only Atlas wide references must be explicitly marked; do not invent authored desktop screens.
