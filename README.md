# Cloud Telecom

Cloud Telecom is a multi-tenant inbound contact-center platform scaffold with two Android clients:
- **Company Gateway**: pairs a company-owned Android handset and reports gateway/device readiness.
- **Support Agent**: signs in as a company agent and is the future VoIP endpoint.

## Important telephony limitation
A normal third-party Android app cannot capture and re-stream the audio of an ongoing cellular SIM call. Android's public APIs do not expose general cellular call uplink/downlink PCM audio to ordinary apps. This repository deliberately does not use root, accessibility abuse, hidden recording, or permission bypasses. A certified OEM/carrier integration or an approved carrier-side SIP handoff is required before a real SIM-to-VoIP bridge can be enabled. The Gateway app reports this integration as unavailable rather than pretending that a call is bridged.

## Repository layout
- `apps/web`: Next.js control plane and dashboards (Vercel).
- `apps/gateway-android`: Company Gateway Android app.
- `apps/agent-android`: Support Agent Android app.
- `services/realtime`: authenticated WebSocket control/signalling service (Railway).
- `database/schema.sql`: PostgreSQL schema with tenant isolation policies.
- `telephony/`: FreeSWITCH/Kamailio integration notes and configuration templates.

## Development
See `docs/DEPLOYMENT.md`. Copy `.env.example` to local env and configure a dedicated Neon database. Never commit secrets.

## Release gates
1. Build both Android APKs.
2. Deploy control plane and realtime service.
3. Run tenant-isolation tests.
4. Complete a real two-way SIM-call audio proof on an approved Android/OEM/carrier integration.
5. Only then enable production SIM gateway status and customer call routing.
