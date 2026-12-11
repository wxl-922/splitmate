# Offline MVP Plan

## Goal

Build a first version of Splitmate that works fully offline on iOS and Android, without accounts and without network access.

## Product assumptions

- A bill group exists only on the current device in v1.
- Not every person in a bill group needs an account because there are no accounts in v1.
- Every bill has one or more payer contributions.
  Without payer amounts, we cannot compute the final transfer suggestions shown on the group screen.
- Money is stored as integer cents, never floating-point dollars.

## Recommended mobile architecture

- React Native with Expo and TypeScript
- Expo Router for navigation
- SQLite for persistent local storage
- Zustand for local UI state
- React Query only when we add the backend later

## Screens

1. Bill-group list
2. Create/edit a bill group, with either manually added members or members copied from a reusable group
3. Bill-group details
4. Create/edit bill-group members
5. Create/edit bills
6. Settlement summary
7. Reusable group list and member management
8. Settings, including a persisted language preference
9. AI-assisted bill creation from a natural-language description, available when a Qwen API key is configured

## Local data model

### groups

- `id`
- `name`
- `created_at`
- `updated_at`

`groups` are the app's primary bill groups: they own members, bills, balances, and settlement history.

### saved_groups

- `id`
- `name`
- `created_at`
- `updated_at`

### saved_group_members

- `id`
- `saved_group_id`
- `name`
- `avatar`
- `sort_order`
- `created_at`
- `updated_at`

Saved groups are reusable member-list templates. Choosing one while creating a bill group copies its members; there is no ongoing link, so later template edits do not alter bill history.

### members

- `id`
- `group_id`
- `name`
- `avatar_uri`
- `sort_order`
- `created_at`
- `updated_at`

### bills

- `id`
- `group_id`
- `name`
- `total_cents`
- `created_at`
- `updated_at`

### bill_payments

- `id`
- `bill_id`
- `member_id`
- `amount_cents`
- `included`
- `is_manual`
- `sort_order`

### bill_shares

- `id`
- `bill_id`
- `member_id`
- `amount_cents`
- `is_manual`
- `included`

## Bill creation rules

When a new bill is created:

- user enters `name`
- user enters `total amount`
- user enters one or more payer amounts
- sum of payer amounts must equal the bill total
- all current group members are included by default
- selected payers are split evenly by default
- each included member gets an even split by default

Users can also start from a natural-language description. The app asks AI to produce a bill draft with title, date, total, payers, and participants, then opens the normal bill editor so the user can review and save it. Manual bill creation remains the offline path; AI-assisted creation requires network access and an AI service the user sets up in Settings: the API key, base URL and model of any OpenAI-compatible provider. The key is kept in the device's secure storage and sent only to that base URL. The AI bill screen checks the connection before the user writes a description.

## Editing rules

Users can:

- remove a member from the bill
- add a member back into the bill
- type a custom amount for any member
- edit how much each payer contributed

When a member amount is manually edited:

- mark that member share as `is_manual = true`
- recompute the remaining amount
- split the remainder evenly across all included members with `is_manual = false`
- if no auto members remain, manual amounts must equal the bill total before save

When a payer amount is manually edited:

- mark that payer contribution as `is_manual = true`
- recompute the remaining amount
- split the remainder evenly across all included payers with `is_manual = false`
- if no auto payers remain, manual payer amounts must still equal the bill total before save

## Exact-total rule

We must always keep:

`sum(included member share amounts) == bill total`

We must also keep:

`sum(payer contribution amounts) == bill total`

Implementation detail:

- compute everything in cents
- for auto-split members, use integer division
- distribute any leftover cents one-by-one in a stable order such as `sort_order`

Example:

- total = `1000` cents
- manual shares = `333` cents
- remaining = `667` cents
- 2 auto members receive `334` and `333` cents

This guarantees the total always matches exactly.

## Bill-group balance calculation

For each member in a bill group:

- `paid_cents` = sum of this member's payer contributions across all bills
- `owed_cents` = sum of this member's bill shares across all bills
- `net_cents = paid_cents - owed_cents`

Interpretation:

- positive net: member should receive money
- negative net: member should send money

## Minimized transfer algorithm

Goal: minimize the number of transfers while settling all balances exactly.

Approach:

1. Build two lists:
   - debtors: members with negative net
   - creditors: members with positive net
2. Sort both lists by remaining absolute amount descending
3. Repeatedly match the current largest debtor with the current largest creditor
4. Transfer `min(debtor_owes, creditor_receives)`
5. Reduce both balances and continue until all balances reach zero

This greedy settlement produces a small number of transfers and works well for the MVP.

## Example from the requirement

Group members: A, B, C

Bills:

- Bill 1: payer contributions are A = 9, split evenly => each owes 3
- Bill 2: payer contributions are B = 12, split evenly => each owes 4

Net:

- A: paid 9, owes 7, net `+2`
- B: paid 12, owes 7, net `+5`
- C: paid 0, owes 7, net `-7`

One valid minimized settlement:

- C sends A 2
- C sends B 5

## Delivery phases

### Phase 1

- scaffold React Native app
- set up navigation
- add local SQLite database
- create group/member/bill CRUD

### Phase 2

- implement exact-total split editor
- implement group balance summary
- implement minimized settlement suggestions

### Phase 3

- polish mobile UX
- add local export/import
- prepare FastAPI/PostgreSQL integration path

## Backend path for v2

When we add accounts and sync later:

- FastAPI becomes the API layer
- PostgreSQL becomes the source of truth
- local mobile storage can remain as a cache/offline layer
- current entities map directly to backend tables
