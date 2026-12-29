# Cloud Telecom implementation status

Last verified: 2026-12-30

## Completed in GitHub
- Company Gateway Android app calls `POST /v1/gateways/pair` with Company ID, one-time pairing code, device label, and app instance ID.
- Gateway device token is stored with AndroidX EncryptedSharedPreferences.
- Support Agent Android app calls `POST /v1/auth/login` with Company ID, work email, and password; its JWT is stored with encrypted preferences.
- API routes exist for Gateway heartbeat, company agent listing/creation, company number listing/registration, and tenant-scoped call history.
- AndroidX Gradle configuration is enabled for both Android projects.

## Verified
- GitHub Actions API validation: PASS (`node --check server.js`).
- GitHub Actions Android build: PASS for both `android-gateway` and `android-agent` debug APKs on the verified build run.
- Vercel web project `cloud-telecom`: READY at https://cloud-telecom-otpprovider.vercel.app.
- Vercel API project `cloud-telecom-api`: READY at https://cloud-telecom-api.vercel.app; API routes are mounted under `/api`.
- Dedicated Neon project `cloud-telecom-db` created in `aws-eu-central-1`; PostgreSQL schema and pairing migration applied. Verified tables: organizations, users, gateways, company_numbers, call_sessions, audit_logs, pairing_codes, device_tokens.

## Not yet production-connected
- The API deployment still needs `DATABASE_URL`, `JWT_SECRET`, and `BOOTSTRAP_KEY` configured in Vercel project `cloud-telecom-api`. The platform blocked automated environment-variable writing, so these values must be added in the Vercel dashboard. No administrator has been bootstrapped yet.
- Railway refused creation of an isolated Cloud Telecom project because the current free-plan resource provision limit has been reached. No OTPProvider Railway resources were reused and no paid upgrade was made.
- The web dashboard is still a starter dashboard; displayed counts are placeholders, not live telemetry.
- Persistent realtime signaling and the SIP/RTP/WebRTC media plane are not deployed.
- There is no certified Android/OEM/carrier interface for two-way cellular SIM audio. Ordinary Android apps cannot universally capture and bridge SIM-call audio. Production SIM-to-VoIP routing remains disabled.

## Release gates
1. Add the required API environment variables in Vercel and bootstrap the first administrator.
2. Complete API integration and tenant-isolation tests against the live Neon database.
3. Deploy SIP/WebRTC signaling and media infrastructure on a host that supports the required real-time networking.
4. Validate a supported SIM audio integration on an actual Android device with a real two-way call.
5. Only then enable live inbound customer calls.
