# Navigation flow

This page describes the navigation in `feat/proposed-navigation-flow` as implemented after `edc1345`. Routes come from `src/App.tsx`. Who can open a module comes from `canAccess` and `MATRIX` in `src/data/access.ts` and `src/data/roles.ts`. Ticket buttons come from `ticketVisible` and `ticketBlock`. Service BOM buttons come from `BomDetailPage` and `bomCatalog`. Sample people come from `src/data/users.ts`.

There is no backend. Catalog changes last for the browser session. Document and firmware publish toggles are component state on the open detail page; they are not written back to the seed.

The shell is `AppShell`. A path with no route renders Not found. A signed-in role that fails `canAccess` for that module renders Not authorized. `/` redirects to `homeFor(role, user)`.

## Sign in and role switch

`/sign-in` is outside the shell. The role menu lists R1–R9 by their Chinese names. Sign in selects the first Active user in `users.ts` whose `primaryRole` is that role, stores the user and role, and opens `homeFor`.

| Selected role | User signed in | Lands on |
| --- | --- | --- |
| R1 申請人 | Chris Yeh | `/tickets` |
| R2 服務營運 | Elena Wu | `/tickets` |
| R3 BOM 負責人 | Iris Chang | `/bom` |
| R4 品保審查 | Nina Kuo | `/tickets?type=claim` |
| R5 核准者 | Kevin Huang | `/bom` |
| R6 財務 | Amy Chen | `/tickets?type=claim` |
| R7 零件與物流 | Mars Lin | `/tickets?type=swap` |
| R8 內容負責人 | Leo Huang | `/docs` |
| R9 管理員 | Pat Yuan | `/admin/users` |

Kevin Huang is the first user with primary role R5, and his approval scope is only `bom-revision`, so his home is Service BOM. Other R5 users are reached by signing in as their primary role and switching.

The sidebar account opens the roles assigned to the signed-in user. `switchRole` changes the current role only; it does not change the user. Sign out clears the session and returns to `/sign-in`.

R5 can view or approve a module only when the user's approval scopes include it: `bom-revision` for Service BOM, `ticket-credit` for Quality Claim, `ticket-swap` for Spare part swap. Approve and change-quantity are also blocked when the ticket amount is above the user's limit, or the currency differs. R9 skips those blocks.

```mermaid
flowchart TD
  signIn["/sign-in"] --> home["/ via homeFor"]
  home --> bom["/bom"]
  home --> tickets["/tickets"]
  home --> claim["/tickets?type=claim"]
  home --> swap["/tickets?type=swap"]
  home --> parts["/parts"]
  home --> docs["/docs"]
  home --> firmware["/firmware"]
  home --> users["/admin/users"]
  home --> denied["/not-authorized"]
```

## Modules in the sidebar

The sidebar shows a group only when the current role can access at least one item in it.

| Group | Item | Route | Who sees it |
| --- | --- | --- | --- |
| Service operations | Service BOM | `/bom` | R2 view, R3 view/create/edit, R5 view/approve if scope includes `bom-revision`, R9 |
| Service operations | Service Tickets | `/tickets` | Anyone who can view Quality Claim or Spare part swap |
| Inventory and documents | Spare Part Management | `/parts` | R7 view, R9 view |
| Inventory and documents | Technical Documents | `/docs` | R8, R9 |
| Inventory and documents | Firmware Library | `/firmware` | R8, R9 |
| Administration | Users | `/admin/users` | R9 |
| Administration | Roles | `/admin/roles` | R9 |

The sidebar has one Service Tickets item. Quality Claim and Spare part swap are not separate items. On the list, 全部 / Claim / Swap writes `type` in the URL. 全部 omits `type`. R4 and R6 only see Claim, and R7 only sees Swap; opening the other type, or the list with no type, is replaced with the type they can view.

Old addresses redirect and do not render their own screens. `/work-orders` goes to `/tickets?type=swap`, `/claims` to `/tickets?type=claim`, and `/:id` to `/tickets/:id`. `/claims/new` and `/work-orders/new` open the list with Create Ticket already on that type. `/parts/new` redirects to `/parts`.

## Service BOM

List `/bom`, create `/bom/new`, update `/bom/:bomId/edit`, detail `/bom/:bomId`. Create and update require `bomWrite` (create or edit): R3 and R9. R2 and a scoped R5 can open the list and detail only.

From the list, a row opens the detail. Create BOM is on the list for roles that can write. Update on the detail opens the editor. Saving a draft or in-review record updates that record. Saving a released, superseded, or obsolete record creates a new draft id and leaves the source record in place.

```mermaid
stateDiagram-v2
  [*] --> Draft: Create BOM
  Draft --> InReview: Submit for review
  InReview --> Draft: Return for revision
  InReview --> Released: Release
  Released --> Superseded: A later revision of the same product and assembly is released
```

| Action | From | Who | Notes |
| --- | --- | --- | --- |
| Update | Any status, button on detail | R3, R9 | Released, superseded, and obsolete saves become a new draft |
| Submit for review | Draft | R3, R9 | Reason required |
| Release | In review | R5 with `bom-revision`, R9 | Sets effective date. The previous released record for the same product and assembly becomes superseded |
| Return for revision | In review | R5 with `bom-revision`, R9 | Back to draft. Reason required |

Release is disabled when the current user's name is the actor on the latest `Submit for review` audit entry. R9 is not disabled. There is no screen control that sets Obsolete; that status exists on seed records and is treated like released for editing.

The list keeps search, product, revision, status, and effective-date filters in the query string. The detail links back to the list, including that query when the row was opened from it.

## Service Tickets

One list, two types. `/tickets` shows both types the role may view. `?type=claim` is Quality Claim. `?type=swap` is Spare part swap. A role that opens the other type gets Not authorized. R1 only sees rows whose `createdBy` is their user id, on the list, the detail, and in the assistant.

Create is one Create Ticket button, shown only when the role can create a claim or a swap: R1 and R9. The button asks Quality Claim or Spare part swap, then opens `/tickets/new?type=claim` or `type=swap`. Save draft opens `/tickets/:id`.

Quality Claim create chooses Product or Assembly, plus Warranty, Quality, or Damage. Spare part swap create requires a released Service BOM. That choice fills Product or Assembly. Lines are parts on that BOM that are not obsolete. Duplicate part ids are rejected. Quantity must be a positive number. Serial number, dealer, and the failure description are required.

Detail `/tickets/:ticketId` shows the record, lines, requested versus approved quantity and amount, then Posted for a claim or Shipped, Delivered, and Returned for a swap. Returned has no seed value, so the screen shows an em dash. Attachments come from the work-order seed. Internal notes and applicant messages are separate. R1 sees only applicant messages. Other roles that can open the ticket see both.

```mermaid
stateDiagram-v2
  [*] --> Draft: Save draft
  Draft --> Submitted: Submit
  Submitted --> InReview: Assign for review
  InReview --> Awaiting: Await information
  Awaiting --> InReview: Assign for review
  InReview --> Approved: Approve
  InReview --> Resolved: Reject
  Approved --> InFulfillment: Fulfill replacement or Post credit
  InFulfillment --> Resolved: Replacement delivered or Credit posted
  Resolved --> Closed: Close
  Resolved --> InReview: Reopen
  Closed --> InReview: Reopen
  Draft --> Cancelled: Cancel
  Submitted --> Cancelled: Cancel
  InReview --> Cancelled: Cancel
  Awaiting --> Cancelled: Cancel
```

Buttons appear only when the status matches. R9 can use every button the status allows, and is not stopped by the creator or amount checks.

| Action | Status | Who, besides R9 | Result |
| --- | --- | --- | --- |
| Submit | Draft | R1, and only the user who created it | Submitted |
| Cancel | Draft | R1, own draft | Cancelled. Reason required |
| Cancel | Draft, Submitted, In review, Awaiting information | R2 | Cancelled. Reason required |
| Assign for review | Submitted, Awaiting information | R2 | In review |
| Await information | In review | R2 for either type. R4 for a claim | Awaiting information |
| Approve | In review | R5 with that type's scope, inside the amount and currency limit, and not the creator | Approved. Requested quantity is copied to approved quantity |
| Reject | In review | Same R5 rules | Resolved. Reason required |
| Change approved quantity or amount | Approved, In fulfillment | Same R5 rules | Status stays. Requested quantity is left as entered |
| Reassign | Not Draft, Resolved, Closed, or Cancelled | R2 | Owner changes. Status stays. Reason required |
| Fulfill replacement | Approved, swap | R7 | In fulfillment |
| Post credit | Approved, claim | R6 | In fulfillment |
| Replacement delivered | In fulfillment, swap | R7 | Resolved |
| Credit posted | In fulfillment, claim | R6 | Resolved |
| Close | Resolved | R2 | Closed |
| Reopen | Resolved, Closed | R2 | In review. Reason required |

The list row and the Ticket ID open the detail. The detail crumb returns to Service Tickets, keeping the list query that was stored when the row was opened.

## Spare parts, documents, firmware

Spare Part Management is a list at `/parts` and a detail at `/parts/:partId`. The list is the inventory screen: search, serviceability chart, and a location map. There is no create or edit route.

Technical Documents is `/docs` and `/docs/:docId`. The list searches product, title, or type. The detail has Publish and Withdraw for a role with publish (R8, R9). The toggle updates the status tag on that page only.

Firmware Library is `/firmware` and `/firmware/:versionId`. Seed status is Released or Draft. The list and detail hide a Draft from a role that cannot edit firmware. R8 and R9 can edit, so they see drafts. Publish and Withdraw on the detail flip the local status between Draft and Released. The package link is shown when the status on screen is Released.

## Flow button

A floating button stays at the bottom-left of the viewport, above the page, and is not a sidebar item. The list keeps extra bottom padding so the button does not cover the table. It sits clear of the AI button in the top bar and of the assistant panel on the right.

The button opens upward. The first panel lists processes from `src/data/flow.ts`: 建立並發行 Service BOM, 品質索賠折讓, 備品更換, 查閱零件庫存, 發布技術文件, 發布韌體, and 管理使用者. A process with no step for the current role is visible and cannot be opened.

Inside a process, each step is a short text note. The current role can use 前往. Other roles' steps stay visible and have no 前往. A claim step opens `/tickets?type=claim`, and a swap step opens `/tickets?type=swap`. After 前往, the same button shows the step and its process, for example 要求補件 · 品質索賠折讓, until the address no longer matches that step.

Navigation flow opens the same diagrams as this page: sign-in into each module, the Service BOM states, and the Service Ticket states, followed by the R1–R9 access table from `MATRIX`. R5 view and approve still depend on that account's approval scope.

## Administration

Users `/admin/users` lists the sample directory and opens `/admin/users/:userId`. The editor changes assigned roles, primary role, Active or Inactive, and, when R5 is assigned, approval scopes and the amount limit. Saving writes an audit entry in the session directory. Roles `/admin/roles` is the permission matrix. It does not edit the matrix.

## AI assistant

The assistant is a panel in the shell, not a route. The top-bar button is hidden on `/bom/new`. Opening it does not change the URL.

On Service BOM list and detail, the panel offers BOM questions. On a BOM detail, Ask about this record asks about that id. On Service Ticket list and detail, the questions depend on the current role. On a ticket detail, Ask about this record asks 「這張還缺什麼？」, and the panel also offers 「這張可能和哪張重複？」. Ticket create has the button and no ticket questions.

Answers are computed in the browser from the catalogs. A ticket the role cannot read produces only 「不在你的範圍」. The panel does not approve, post, ship, or change status. Switching role, signing out, or changing path clears the thread.

| Role | Ticket questions on the list |
| --- | --- |
| R1 | 我的案件現在到哪、哪些還是 Draft |
| R2, R9 | 還沒完成、In review、Awaiting information、換件已核准但還沒出貨、折讓已核准但還沒入帳 |
| R4 | 哪些折讓在 In review、哪些折讓還沒有判定 |
| R5 | 哪些待核准的金額在額度內、哪些超過額度 |
| R6 | 哪些折讓在 In review、哪些折讓已經入帳 |
| R7 | 哪些換件已核准但還沒出貨、哪些換件在 In fulfillment |

R3 and R8 have no ticket module, so they do not get these questions. On Service BOM, R3, R2, a scoped R5, and R9 see the BOM questions instead.

## What each role can see and do

The matrix is the role definition. A person only has it while that role is the current role. Combined assignments matter for R5 scopes and for which roles appear in the switcher.

| Role | Sees | Does |
| --- | --- | --- |
| R1 申請人 | Own Quality Claims and Spare part swaps. Applicant messages only | Create either type. Submit or cancel own draft. No Service BOM, parts, documents, firmware, or admin |
| R2 服務營運 | Service BOM, all claims, all swaps, both message lists | View BOM. On tickets: assign for review, await information, reassign, cancel before approval, close, reopen. No create, no approve |
| R3 BOM 負責人 | Service BOM | Create, update, submit a draft for review. No release. No tickets |
| R4 品保審查 | Quality Claims | View, and await information while a claim is in review. No swap, no approve |
| R5 核准者 | Only modules in the user's approval scopes | Approve, reject, or change approved quantity inside the limit. Release or return a BOM revision when the scope is `bom-revision`. Cannot approve a ticket they created |
| R6 財務 | Quality Claims | Post credit, then mark credit posted. No swap |
| R7 零件與物流 | Spare part swaps and Spare Part Management | Fulfill replacement, then mark replacement delivered. View parts. No claim |
| R8 內容負責人 | Technical Documents and Firmware Library, including drafts | Publish or withdraw the open document or firmware page |
| R9 管理員 | Every module, including firmware drafts and internal notes | Every ticket button the status allows, and every BOM write and release action, including a revision they submitted. Edit users. View the role matrix |

Sample R5 coverage, from `users.ts`:

| User | Also has | Scope | Limit |
| --- | --- | --- | --- |
| Roger Lo | R2, primary R2 | Ticket credit, ticket swap | TWD 5,000 |
| Kevin Huang | R3, primary R5 | BOM revision | TWD 0 |
| Brian Wu | R4, primary R5 | Ticket credit | TWD 80,000 |
| Helen Tsai | R6, primary R5 | Ticket credit | TWD 500,000 |
