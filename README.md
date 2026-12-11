# splitmate

Offline-first split-bill app for iOS and Android.

## Stack

- Mobile: React Native + TypeScript
- V1 storage: local on-device database
- V2 backend: FastAPI + PostgreSQL

## Product direction

The first draft should work entirely on a phone with:

- no account
- no network connection
- no backend dependency

That means v1 is a local-only mobile app. FastAPI and PostgreSQL stay in the repo plan for a later online/sync version.

## MVP features

- Create a bill group with friends
- Add members with name and avatar
- Create bills with a name, total amount, and one or more payers
- Create bill drafts from a natural-language description when AI is configured
- Split bills evenly by default
- Edit bill participants and per-person amounts
- Automatically rebalance remaining amount across non-manual participants
- Show minimized final transfers for the group

## Key rule

For every bill, the sum of all member shares must always equal the bill total exactly. We should store money as integer cents to avoid rounding drift.

## Docs

- See [docs/offline-mvp.md](docs/offline-mvp.md) for the first implementation plan and settlement algorithm.

## Project layout

- `apps/mobile`: React Native Expo app for the offline-first MVP
- `docs/offline-mvp.md`: product and data-model plan

## Current status

The first implementation pass is now in place for the mobile app:

- create groups locally on-device
- navigate between bill groups, reusable groups, and settings with a bottom tab bar
- create a bill group with manually added members or copy members from a reusable group
- add members with name and avatar
- create and edit multiple bills per group
- create bill drafts from natural-language descriptions with the user's own AI service (API key, base URL and model of any OpenAI-compatible provider, entered in Settings and kept in the device's secure storage)
- support multiple payers per bill
- evenly split payments and shares by default
- rebalance remaining amounts after manual edits
- compute minimized settlement transfers across the whole group
- remember the selected language across app restarts

## Run the mobile app

Expo SDK 54 expects Node `>=20.19.4`. Node 22 works.

From the repo root:

```bash
cd apps/mobile
npm install
npm run ios
```

Or:

```bash
cd apps/mobile
npm run android
```

## Verification

The mobile app passes TypeScript type-checking and native Expo bundle export for both iOS and Android.
