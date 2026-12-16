# NU Connect implementation plan

Start with P01 and P02 for a local demo. P03 and P04 enable real student discovery. P05 adds contact. G01 can proceed independently. P06 uses a standalone list of public meeting places. P08 gates real location sharing.

Each row opens a separate ticket. Dependencies govern implementation order. Live service checks require an approved staging project. No production changes have been made. Use Thai mobile-first controls, run npm test and npm run build, and record verification before closing each ticket.

| Ticket | Work | Requires | Status |
|---|---|---|---|
| [P01](P01.md) | Discovery profile and visibility | None | Implemented locally |
| [P02](P02.md) | Find people by shared interests | P01 | Implemented locally |
| [P03](P03.md) | Verified campus identity and stored preferences | P01 | Local SQL and UI · hosted Auth pending |
| [P04](P04.md) | Live online discovery | P02, P03 | Local SQL and UI · two devices pending |
| [P05](P05.md) | Mutual invitations | P04 | Local SQL and UI · staging pending |
| [P06](P06.md) | Manual campus check-in | P04 | Demo and gated server flow · P08 pending |
| [P07](P07.md) | Activity finder | P05, P06 schema | Local demo and SQL · staging pending |
| [P08](P08.md) | Location privacy review | P03 | Review drafted · university sign-off required |
| [P09](P09.md) | Optional GPS zone suggestion | P06, P08 | Resolver tested · disabled pending approval and boundaries |
| [G01](G01.md) | Quick-create board game template | None | Implemented locally |
| [G02](G02.md) | Quick game of three in a row | G01 | Implemented locally |
| [G03](G03.md) | Quick four-in-a-row game | G01 | Implemented locally |
| [G04](G04.md) | Quick memory pairs game | G01 | Implemented locally |
| [G05](G05.md) | Instant game rooms | G01, G02, P05 | Local three-in-a-row lobby · two devices pending |

## Source checks

- [Browser geolocation](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/getCurrentPosition) and [Thai PDPA translation](https://mdes.go.th/uploads/tinymce/source/%E0%B8%AA%E0%B8%84%E0%B8%AA/Personal%20Data%20Protection%20Act%202019.pdf) inform the location review.

## Verification and handoff

- Run `npm ci`, `npm test` and `npm run build` from `nu-connect-web`. Tests use disposable PGlite databases with simulated Auth identities. UI tests mock network calls.
- In the Thai interface, use Quick Match for demo search. The menu offers โต๊ะเกม for local games, กิจกรรม for simulated check-in and events, and เพื่อนออนไลน์ for authenticated features.
- [Staging setup](P03.md) requires an isolated Supabase project and email OTP configuration. Keep the public client key separate from privileged credentials. The local discovery switch and a second confirmation are both required to publish.
- Use two verified accounts to check search, invitations, revocation, last-seat contention, game reconnect and expiry. Keep all location sharing disabled until the [privacy review](../location-privacy.md) is approved.
- [Execution blueprint](../../plans/roadmap.md)

## Local verification record

All 69 tests in 13 files passed. Overall line coverage measured 58.49%. The strict TypeScript and production build passed. Edge at 390 and 1280 CSS pixels passed the Quick Match result and empty states, local games, check-in, withdrawal and unconfigured online panel. A separate production build with a loopback placeholder passed university email form checks at both widths. No email was sent. These checks do not demonstrate hosted sign-in, university approval, or real device synchronization.
