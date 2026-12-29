# Cloud Telecom

Cloud Telecom is a multi-tenant inbound contact-center platform with two Android clients:
- **Company Gateway** pairs a company-owned Android handset using a one-time pairing code and stores its issued device token using Android encrypted preferences.
- **Support Agent** authenticates using Company ID, work email, and password against the Cloud Telecom API.

## Implemented foundation
- Next.js control-plane starter in `apps/web`.
- Node.js API with administrator bootstrap, company creation, one-time Gateway pairing, and company-scoped agent login in `services/api`.
- PostgreSQL tenant schema and pairing/token migrations in `database`.
- Android Gateway and Support Agent projects in `apps/android-gateway` and `apps/android-agent`.
- GitHub Actions workflows for web/API validation and Android debug APK artifacts.

## Critical telephony limitation
A normal third-party Android app cannot capture and re-stream the audio of an ongoing cellular SIM call. Android's public APIs do not expose general cellular-call uplink/downlink audio to ordinary apps. This repository deliberately does not use root, hidden recording, accessibility abuse, or permission bypasses. A certified OEM/carrier integration or approved carrier-side SIP handoff is required before a real SIM-to-VoIP bridge can be enabled. The Gateway reports this integration as unavailable rather than pretending that a call is bridged.

## Production release gates
1. Build both Android APKs.
2. Deploy the control plane and API with dedicated Neon credentials.
3. Run tenant-isolation and authentication tests.
4. Deploy an authenticated SIP/WebRTC media service on a host supporting required networking.
5. Complete a real two-way SIM-call audio proof on an approved Android/OEM/carrier integration.
6. Only then enable production customer call routing.

Never commit secrets. Do not reuse another product's database or production resources.
