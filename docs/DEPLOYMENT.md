# Deployment plan

## Vercel
Create a dedicated Vercel project linked only to this repository. Set the root directory to the repository root. Add `DATABASE_URL` after provisioning a dedicated Neon project. Do not reuse another product's database.

## Neon
Use a dedicated PostgreSQL project. Apply `database/schema.sql` using a migration role. The API must authenticate users and set `app.organization_id` in each transaction before querying tenant tables. Never trust a Company ID supplied by the client as authorization.

## Railway
Deploy `services/realtime` as a separate service for authenticated WebSocket presence and call-control events. Do not put SIP/RTP media workloads behind a serverless HTTP function. Confirm UDP/RTP and public networking support before choosing a host for FreeSWITCH/Kamailio.

## Android
Build both apps from their Gradle project directories. Company Gateway pairing uses a one-time, short-lived pairing code and a revocable device token. Agent login uses company-scoped credentials. No secret or long-lived bearer token is embedded in either APK.

## Release gate
Do not enable customer production calls until a certified SIM audio integration has passed a real two-way audio test and applicable carrier/legal approvals are documented.
