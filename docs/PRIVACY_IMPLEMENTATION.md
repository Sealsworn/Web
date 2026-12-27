# PRIV-01 — Privacy implementation specification
Status: proposed, not implemented. Target: SEALSWORN 0.25, subject to owner approval.

## P01 Consent
Audit existing client and receiver before editing. Separate optional telemetry from reports and Discord. Default off for new installations; migrate existing settings without assuming consent. Record policy version and affirmative choice locally; withdrawal stops collection and queued transmission. Test offline, restart, migration, withdrawal and failed network.

## P02 Minors
Do not collect full birth dates or identity documents by default. Design an age-appropriate flow; where consent is required and user cannot validly consent, keep optional processing disabled unless a verified guardian mechanism is approved. Spain threshold 14; assess other jurisdictions. Game remains playable. Do not equate Discord eligibility with data consent.

## P03 Reports
Preview text, screenshot and technical categories before explicit submission; allow removal of screenshot. Minimise identifiers, redact local paths and secrets from traces; avoid linking to telemetry when disabled unless separately justified and disclosed. Determine legal basis before enabling. Test cancel, retry, offline and disabled telemetry.

## P04 Retention
Proposed maximums: 180 days telemetry/crashes/reports, 90 days screenshots, 365 days correspondence, subject to justified exceptions. Inventory every sheet, JSON, image, duplicate, backup and derived dataset. Use server receipt date, UTC, dry-run, bounded batches, idempotent scheduled cleanup, restricted execution and aggregate audit logs. Verify permanent deletion or documented backup expiry; trash alone is not sufficient. Do not delete unknown-date records silently. Test boundary dates, partial failures and linked files. Irreversible anonymous aggregates may remain.

## P05 Rights
Provide contact and locally accessible installation identifier if needed. Privately define proportionate verification, access/export, deletion, correction and restriction workflows; avoid requesting unnecessary identity data. Track statutory response deadlines and exceptions. Test with synthetic records only.

## P06 Discord
Use an independent opt-in, platform-neutral interface and no-op implementation on unsupported platforms. Publish only approved activity labels, never installation IDs, report text, seeds or personal data. Clear presence on disable and exit; handle Discord absent, reconnect and errors without affecting gameplay. Link Discord policies and respect age eligibility. Verify library licence.

## P07 Security
Audit receiver authentication, quotas, payload sizes, schema validation, deduplication, spreadsheet formula injection, access controls and secret rotation. A key shipped in a client is not a confidential credential. Do not log raw personal data or secrets. Review provider agreements, transfer safeguards and hosting configuration privately.

## P08 Acceptance
Document actual code paths and data inventory in private project documentation. Add automated tests using synthetic data, manual PC/Android checks and evidence of cleanup. No real user data in tests. No production deployment or destructive migration without owner approval. Update public policy to reflect verified behavior, not planned behavior. Obtain legal review and owner sign-off before merging Web PR #1.

## Deliverables
Implementation plan with exact files and dependencies, ADR for consent/retention design, tests, migration and rollback plan, verification report, and revised policy facts. Keep sensitive operational details out of public repositories.
