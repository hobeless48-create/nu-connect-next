# NU Connect execution blueprint

The [ticket index](../docs/tickets/README.md) links requirements and exit checks. P01 is the local baseline. No remote changes. Run commands from nu-connect-web. Preserve local storage, Thai UI and canvas pause. Use local tests with disposable databases.

1. P02 extends QuickMatchModal and compatibility. Test eligibility before ranking, deterministic ties and empty results. Roll back the new matcher and UI together.
2. P03 → P04 → P05 implement isolated verified identity, presence and mutual invitations. Check ownership, expiry, blocks and revocation before exposing profiles. Roll back by disabling the configured client. No production migrations.
3. P06 → P07 use the approved zone list. P08 must clear live location release. P09 also requires verified zone boundaries. Retain manual selection and fail closed.
4. G01 → G02 → G03 → G04 form an independent local game track. Test each rules module before exposing it via the hub. Remove registry entries to withdraw games.
5. G05 requires G02 and P05 for profile invitations. Validate moves, replay protection, expiry and reconnect on the server. Disable lobby entry to roll back.

For each step run focused Vitest tests then npm test and npm run build for integration. Review the diff and verify browser flows. Record outstanding live checks in the ticket. Separate local verification from external release approval.
