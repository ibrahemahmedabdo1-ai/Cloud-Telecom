# Cloud Telecom implementation status

Last verified: 2026-12-30

## Completed in GitHub
- Company Gateway Android app now calls `POST /v1/gateways/pair` with Company ID, one-time pairing code, device label, and stable app instance ID.
- Gateway device token is stored with AndroidX EncryptedSharedPreferences.
- Support Agent Android app now calls `POST /v1/auth/login` with Company ID, work email, and password; its JWT is stored with encrypted preferences.
- API routes added for Gateway heartbeat, company agent listing/creation, company number listing/registration, and tenant-scoped call history.
- README updated to describe implemented foundation and the SIM-audio limitation.
- AndroidX Gradle configuration fixed for both Android projects.

## Verified
- GitHub Actions API validation: PASS (`node --check server.js`).
- GitHub Actions Android build: PASS for both `android-gateway` and `android-agent` debug APKs.
- Vercel `cloud-telecom` deployment for main commit `b6b70e5828f1485fdb60f958f9e05896307d27bc`: READY.
- Dedicated Neon project `cloud-telecom-db` created in `aws-eu-central-1`; PostgreSQL schema and pairing migration applied. Verified tables: organizations, users, gateways, company_numbers, call_sessions, audit_logs, pairing_codes, device_tokens.

## Not yet production-connected
- Railway refused creation of a new isolated project because the current free plan resource provision limit has been reached. No existing OTPProvider Railway project was reused and no paid upgrade was made.
- The API deployment still needs \`DATABASE_URL\`, \`JWT_SECRET\`, and \`BOOTSTRAP_KEY\` configured in Vercel project \`cloud-telecom-api\`; environment-variable automation was blocked by the platform security check, so these must be added in the Vercel dashboard. No administrator has been bootstrapped yet.
- The web dashboard is still a starter dashboard; its displayed counts are placeholders, not live telemetry.
- Railway could not provision an isolated service under the current free-plan resource cap; no paid upgrade was made. The control API is deployed as Vercel Functions, but persistent realtime signaling and the SIP/RTP/WebRTC media plane are not deployed.
- There is no certified Android/OEM/carrier interface for two-way cellular SIM audio. Ordinary Android apps cannot universally capture and bridge SIM-call audio. Production SIM-to-VoIP routing remains disabled.

## Release gates
1. Provide a permitted always-on API/media host and configure DATABASE_URL, JWT_SECRET, BOOTSTRAP_KEY, and CORS_ORIGINS.
2. Complete API integration and tenant-isolation tests against the live database.
3. Deploy SIP/WebRTC signaling and media infrastructure on a host that supports the required real-time networking.
4. Validate a supported SIM audio integration on an actual Android device with a real two-way call.
5. Only then enable live inbound customer calls.
