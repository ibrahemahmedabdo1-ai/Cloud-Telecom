# Company Gateway Android

This is the company-owned Android client. It stores the Company ID locally and is intended to exchange a one-time pairing code with the Cloud Telecom API.

The current build is a device-pairing/readiness shell. It does not intercept or stream cellular SIM call audio. Android's public third-party APIs do not provide raw two-way audio from ordinary cellular calls. Production SIM bridging remains disabled until an approved OEM/carrier integration is validated.
