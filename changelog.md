# Changelog

Code changes are grouped between recorded deployments and ordered by type
(features, fixes, then other code changes), with higher-impact changes first within
each type. Documentation
commits are excluded from these public release notes. Pending sections
are marked until deployment is confirmed. Deployment names increment as
**Alpha - Update 1**, **Alpha - Update 2**, and so on.

## Alpha - Update 6 — Pending

### Features

- 7f612b3 — feat: add Wide Aim, Cross-screen, Linear Aim, Fast Bursts, Accel/Decel and Iconic bounty tags with descriptions.
- 4e4289c — feat: add creator tag editing with immediate saves and all-selected-tag board filters; expand predefined tags and refine their detail layout and colors.
- 3d214da — feat: add bounty tag picker and detail display.
- 4ecb709 — feat: add bounty tag contracts and persistence.
- feat: add shared daily quest definition contracts for six quests, paired reward tiers, Spotlight identities and independent BP rewards.
- d798582 — feat: add a resumable Featured Artist pool checker for five Ranked/Approved osu!standard sets, with FA-ID searches and failure reporting.
- 254ba69 — feat: add a Featured Artist catalogue parser with configurable minimum track counts and JSON output.

### Fixes

- 3f760bf — fix: restore creation drafts and errors after session expiry and same-account re-login; clear saved drafts after successful creation or an account change.
- 9a2e4c2 — fix: preserve the creation draft after insufficient funds and handle balance refresh failures with retry feedback.
- 894404e — fix: refresh winner balance after bounty completion.
- c4823cb — fix: reject duplicate bounty tag names after trimming and ignoring case during creation and editing.
- 0505eb0 — fix: prioritize exact tag search matches so Enter selects the intended tag.

### Styles

- cdc1f57 — style: sort tags alphabetically and refine goal and accuracy badges.
- 7332b2f — style: rename tag sections to User tags across bounty details, filters and creation.
- 3bc45e2 — style: show selected tag count on picker button and simplify the creation tag section.
- a0ac1f3 — style: clarify predefined-tag actions, place empty search feedback above custom tag creation, and match tag remove buttons.
- 593a334 — style: align detail tag badges and remove buttons with the creation tool.

### Tests

- caabd2e — test: cover bounty tag creation on desktop and mobile, expanded filter choices and tag limits.

### Refactoring

- a6eb495 — refactor: extract bounty tags component.

## Alpha - Update 5 — 2026-12-06

### Features

- c73cb32 — feat: reorganize bounty details with compact requirements, separate Attempts/Activity/Funding views, full-width Comments, grouped beatmap actions and four entries per page for attempts and contributors.
- 7bc53b4 — feat: reorganize bounty creation into responsive columns with separate search and beatmap preview panels, an evenly spaced reward tier grid, a bottom-aligned create button and a pulsing search outline until a beatmap is selected.
- d51f2d6 — feat: add Hunter and Creator rankings with lifetime earnings and successful funding totals, shared ranks, completed bounty counts, profile links, locale-formatted numbers and pagination; keep results visible while loading replacements.
- 46eae90 — feat: add a Huntable only board filter for open bounties created by other players, keeping existing hunts visible regardless of available slots, with URL-backed selection and accurate filtered pagination.
- eeae136 — feat: add shared loading spinners to page and panel loading messages and pending actions, with accessible labels and reduced-motion support.
- 0b518c7 — feat: expose hunter and funder rankings through a validated, paginated API with shared response contracts and a fixed page size.
- ab677cb — feat: add frontend rankings data loading with validated responses, request cancellation, stale-response protection and retry support.
- c4a87e4 — feat: add a paginated funder ranking database query counting principal paid to other winners and distinct completed bounties, with shared competition ranks.
- b2710cc — feat: add a paginated hunter ranking database query with lifetime net bounty earnings, completed win counts and shared competition ranks.

### Fixes

- a17c471 — fix: limit the additional-filters disclosure click area to its label to prevent accidental toggles near the Huntable checkbox.
- b28d6d9 — fix: default completed bounties to newest completion, reset sorting when switching status filters and preserve explicit sort choices with a single browser-history entry per switch.
- 3f8a061 — fix: fall back to the base beatmap cover in bounty attempts when a higher-resolution cover is unavailable.
- de72291 — fix: remove the redundant D minimum grade choice from bounty creation and update the wiki's selectable grade list.
- b103ed0 — fix: inherit the surrounding font in the bounty sort selector and its options.
- 11e549e — fix: open beatmap card links to osu! in a new tab.

### Styles

- 178cc31 — style: use shared background-colored checkboxes with accent checkmarks, visible keyboard focus and native forced-colors support across filters and creation forms.
- 33d64f1 — style: keep ranking table headers compact at all screen sizes.
- e473766 — style: refine ranking selector buttons with compact typography, accent text and raised backgrounds for the selected ranking.
- ef24cb6 — style: replace outer panel borders with subtle shadows across the homepage, creation tool, bounty details, filters, profiles and wiki; soften navbar cards, logo and footer outlines while preserving interaction highlights.
- 02d34e3 — style: show locale-formatted bounty counts to the left of the board's top and bottom pagination, hiding counts when pagination is absent or no bounties match.
- 32042c3 — style: align the bounty board's top and bottom page controls to the right edge.
- f7ebbbe — style: arrange additional bounty filters into fixed-width grids for reward tiers, goal types and mods.
- 6ed886c — style: match bounty board pagination sizing to Rankings and add navigation above the list alongside the existing bottom controls.
- bd771e5 — style: refine the rankings table card with a subtle shadow, wider horizontal padding and no outer border.
- 7587e12 — style: align Attempts and Funding pagination to panel bottoms and standardize detail and profile pagination with labeled arrows, bold page numbers and disabled boundary controls.
- 9040b97 — style: anchor bounty board pagination at the bottom of the content area and use labeled arrow buttons with a refined page indicator.
- e37d16d — style: add a centered lighter background panel with subtle side shadows and spacing below the navbar and above the footer, excluding the homepage.
- d543b17 — style: refine bounty attempt cards with compact player and score details, official icons for recorded score mods and a No Mod badge for empty mod lists.
- 75bf2e4 — style: widen the stable combo threshold slider across mobile and desktop bounty creation layouts and highlight its threshold and required combo.
- 8ee9093 — style: widen the minimum accuracy slider across mobile and desktop bounty creation layouts and highlight its selected threshold.
- 440e112 — style: show the selected bounty sort icon inside the sorting dropdown.
- e0e116b — style: expand the bounty share action across the full row when no funding action is present.
- e326ff8 — style: outline the beatmap search button in bounty creation.
- 8e00ac2 — style: refine bounty list empty messages with bold muted typography and bracketed labels.

### Refactoring

- baa10d8 — refactor: remove the unimplemented beatmapset variant from the beatmap card's accepted props.
- f5da658 — refactor: render the beatmap card directly in bounty details and remove its redundant wrapper component.

## Alpha - Update 4 — 2026-12-02

### Features

- 84b286d — feat: search beatmaps by text, ID or URL in bounty creation, with three mapsets per page and selectable difficulties ordered easiest first.
- 163affe — feat: add a paginated beatmap search API returning eligible osu!standard difficulties.
- 974780a — feat: show recorded bounty attempts five per page, with score links, player and score details, verification status borders and automatic refresh.
- ba09d30 — feat: add a responsive side panel to bounty details for Activity, Funding and Comments, with permanent bounty information and compact funding rows.
- 508320d — feat: add frontend data access for paginated bounty attempts, with refresh, retry and request cancellation.
- a97e8a5 — feat: expose paginated bounty attempts with player identity, score details and verification results through the API.

### Styles

- f4d0eea — style: refine bounty detail requirement panels and Activity placeholders, and update shared section heading typography.
- 060a359 — style: remove page header badges from the bounty board, details, creation and profile pages while preserving screen-reader headings.

### Refactoring

- 774bb0c — refactor: remove the duplicate bookmark action from bounty details while keeping the card bookmark control.

## Alpha - Update 3 — 2026-11-26

### Features

- 761e76d — feat: add optional minimum grade requirements to Pass and Full-Combo bounties.
- 4df8521 — feat: choose required and forbidden mods individually, with an exact-mods option.
- cdbdd4c — feat: hunt and bookmark directly from bounty cards, with synchronized action states and viewer-specific bookmark indicators.
- c621303 — feat: require confirmation before cancelling a bounty, with a reminder of principal refunds and nonrefundable fees.
- e1907ee — feat: show remaining hunting slots and available/used target stamps beside the navbar user card.
- b4f2159 — feat: show Completed and Cancelled status badges alongside bounty card requirements.

### Fixes

- f35012e — fix: hide the extra-mod indicator when no compatible additional mods are available.
- dc0ecf1 — fix: use higher-resolution beatmap covers when available.
- 82aef4c — fix: stack Goal and Mods sections on separate rows on mobile bounty details.

### Styles

- 767bb9a — style: add icons to navbar links and bounty board status filters, with responsive navbar spacing.
- 0522726 — style: show one faint background stamp per hunter at stable scattered positions on bounty cards.
- 08a142f — style: remove the redundant status banner from bounty details.
- fa52bad — style: refine creation goal buttons and guidance, mod controls, and responsive reward layout.
- 2ac474b — style: replace bounty card tier badges with tier-colored borders and a subtle inner glow, with a rainbow treatment for Phantasm.
- 23308d0 — style: simplify bounty card requirement badges and enlarge mod and grade icons.

## Alpha - Update 2 — 2026-11-23

### Features

- 2190b6c — feat: combine bounty creation into a single page.
- 5226f9d — feat: show each player's total contribution in the bounty Funding tab.
- 769163f — feat: filter the bounty board by your ongoing hunts.
- fa4d1ec — feat: default bounty board sorting to ongoing hunts.
- 8f84abc — feat: show ongoing hunt counts on bounties.
- 41f0211 — feat: accept username aliases in profile URLs.
- 491bc78 — feat: show osu! avatars, profile covers and country flags on player cards.
- a591fe9 — feat: show hunter stamps on bounty cards.

### Fixes

- 0127b74 — fix: sort completed bounties by completion date.
- 927bf91 — fix: show profile logout button only to the profile owner.
- f69c6d2 — fix: suppress Discord embeds in achievement sharing.
- 71addd3 — fix: make the first profile hunting slot span the full row.
- 1c357c2 — fix: stretch the profile player card and group separate stats on the right.
- 626ed78 — fix: refine user card styling and image clarity.

## Alpha - Update 1 — 2026-11-21

### Features

- f89a0fb — feat: increase daily reward to 100 BP.
- ed5e688 — feat: increase hunting slots to three.
- 7c54066 — feat: shorten settlement window to ten seconds.
- 23e98f8 — feat: show contextual bounty status and winner sharing.
- 8496332 — feat: show username and BP balance in navbar profile card.
- 89b156a — feat: add copy beatmap ID action to bounty details.
- 15c8285 — feat: add osu avatar to navbar profile card.
- b9ab20e — feat: add icons to bounty board relationship filters.

### Fixes

- 9746bd0 — fix: open creation help link in a new tab.
- 9863f45 — fix: use readable source permissions during deployment.
- a36b100 — fix: wrap profile hunting slots in a responsive grid.
- 416bcfe — fix: skip wizard authentication step for signed-in users.
- 25b85b3 — fix: restore wiki anchor scrolling after access checks.
- dfa4dce — fix: align funding button with bounty actions.
- 9fd81de — fix: stretch profile summary cards on mobile.
- ec10657 — fix: center mobile navigation and stretch profile card.
- cf4b29e — fix: show blocked cursor on disabled bounty filters.

### Refactoring

- c27a2a2 — refactor: extract reusable text copy component.

## Alpha — Initial release (2026-11-20)

Deployment reported by the user through `c9d65fb`. This is the starting baseline
for this changelog; earlier commits are not enumerated here.
