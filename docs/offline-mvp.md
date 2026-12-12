# Offline MVP Plan

English · [简体中文](offline-mvp.zh-CN.md)

## Goal

Splitmate works fully offline on iOS and Android, without accounts and without network access. This is the whole product, not a first step: there is no server, account system, or cloud sync planned.

## Product assumptions

- A bill group exists only on the current device.
- Members are just names on the device; nobody in a bill group needs an account, because there are no accounts.
- Every bill has one or more payer contributions.
  Without payer amounts, we cannot compute the final transfer suggestions shown on the group screen.
- Money is stored as integer cents, never floating-point dollars.

## Recommended mobile architecture

- React Native with Expo and TypeScript
- React Navigation (stack + bottom tabs) for navigation
- SQLite (`expo-sqlite`) for persistent local storage
- React context (`SplitmateProvider`, `ThemeProvider`) for app state
- `expo-secure-store` for the optional AI service settings

## Screens

1. Bill-group list
2. Create/edit a bill group, with either manually added members or members copied from a reusable group
3. Bill-group details
4. Create/edit bill-group members
5. Member spending details
6. Create/edit bills
7. Settlement summary and recorded transfers
8. Reusable group list and member management
9. Settings, including persisted theme and language preferences
10. AI service settings
11. AI-assisted bill creation from a natural-language description, available when the user has set up an AI service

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

`avatar` is stored as text: either an emoji, or `letter:<color>` for a colored first letter of the member's name.

Saved groups are reusable member-list templates. Choosing one while creating a bill group copies its members; there is no ongoing link, so later template edits do not alter bill history.

### members

- `id`
- `group_id`
- `name`
- `avatar`
- `sort_order`
- `created_at`
- `updated_at`

### bills

- `id`
- `group_id`
- `name`
- `total_cents`
- `bill_date`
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
- `included`
- `is_manual`
- `sort_order`

Each bill has at most one payment row and one share row per member.

### transfers

- `id`
- `group_id`
- `from_member_id`
- `to_member_id`
- `amount_cents`
- `transferred_at`
- `created_at`

Transfers are money members have already paid each other back. They count toward the group balance.

### app_settings

- `key`
- `value`

Local preferences such as `theme` and `language`. The AI service settings are not stored here; they live in the device's secure storage.

## Bill creation rules

When a new bill is created:

- user enters `name`
- user picks a date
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
- `sent_cents` = sum of recorded transfers this member sent
- `received_cents` = sum of recorded transfers this member received
- `net_cents = paid_cents - owed_cents + sent_cents - received_cents`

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

This greedy settlement produces a small number of transfers and works well in practice.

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

## Possible next steps

All of these stay on the device:

- local export/import of data (for example to move to a new phone)
- further mobile UX polish
