# Semantic component contracts

Version1.0.0. Shared semantics, platform-native adapters; contracts do not assert every capability exists. Existing domain components retain their guarded handlers. All controls have focus/pressed/disabled states, reduced motion and responsive wrapping; no role permissions are derived from a component.

| Component | Supported variants | Size / state | Keyboard, semantics, platform / responsive behavior |
|---|---|---|---|
| Button | primary, secondary, ghost/critical | 48comfortable/44compact; busy disables duplicate press | native Pressable / HTMLbutton; Enter+Space; visible focus/hover/pressed; danger requires explicit verb |
| Input | text, multiline, error, disabled | 48; label/hint/error IDs; body16 | native label/hint + web aria-describedby/invalid; focus error; never placeholder-only |
| Select | single-choice, disabled | 44target each option | native choice rows / HTMLselect; named value; Space/arrows; no fake unimplemented multiselect |
| Search | query, clear, loading, no-results | Input sizing; retained query | actual API/client-filter scope labelled; clear focus stays; no fake suggestions |
| Card | content, selectable, action | 16padding,12radius | section for static; explicit button/radio semantics only for interactive; Enter/Space; selection not color-only |
| ListRow | action, selection, static | 44compact/64comfortable | name+context; full long labels; explicit radio vs action; no competing nested controls |
| Table | operational, loading/empty/error | 44interactive rows | semantic headers/caption; named focusable overflow region; mobile wrapping; no duplicate responsive commands |
| Tabs | task/local sections | 44targets | selected+panel association; arrow keys/Home/End; tab focus only active tab; no route RBAC bypass |
| Status | info, success, warning, error, neutral | 13caption+text | server presentation label; color redundant; polite announcements only when status changes |
| Alert | info, warning, error | 16padding | error alert; progress status polite; no raw payload; contextual recovery |
| Dialog | confirmation, form | bounded reading width/internal scroll | focus initial safe control, trap, Escape/cancel/return; busy locks exit only if existing operation requires |
| BottomSheet | mobile dialog | same dialog contract+safe-area | native Modal/webdialog adapter; no duplicate dialog DOM; internal scroll |
| Navigation | bottom, rail, sidebar | 44targets+current state | links/buttons retain route semantics; predictable back; selected destination announced |
| PageHeader | task, detail, context | 20/28title depending viewport | single task heading, branch/patient context, quiet back/action; focus heading on route change |
| DatePicker | date input, day strip | 44targets | existing native date/input date adapter; explicit timezone/day, keyboard dates; no client business clock |
| TimeSlot | available, selected, unavailable | 44minimum | named date/time, radio selection+Space; disabled unavailable; freshness/version remains domain layer |
| Skeleton | static placeholder | neutral lines with loading text | aria-hidden geometry + status message; no fictitious clinical facts; reduced-motion static |
| EmptyState | empty data, no results | contextual text+supported action | distinguish true absence from denied/technical; do not fabricate zeros |
| ErrorState | network, denied, conflict, uncertain | explanation+safe next action | retain safe draft; sensitive payload hidden; context-specific retry/idempotency preserved |
| Toast | info/saved/error | nonessential transient only | polite live region; never sole confirmation/critical error; persistent equivalent, no auto-hiding required action |
| StickyActions | primary+quiet secondary | 44/48controls+safearea | normal flex region; no overlap at200%; tab reachable after scroller |
| Confirmation | irreversible publish/destructive action | Dialog contract | state exact object/effect/reversibility; cancel makes0commands; no confirmation for ordinary navigation |

Runtime inventory: Expo `src/ui/primitives.tsx`, `OwnerLayout.tsx`, native `DesignPatterns.tsx`; Portal `app/design-system/*`, domain QueueDialog/AlternativeSlotDrawer and existing native date/table controls. COMPONENT-REFERENCE links real runtime implementations. Advanced Owner document management/date calendar/analytics are not invented for library completeness. Migration register states which runtime adapters/templates are implemented, reused or still legacy. A documented contract is not an implementation PASS.
