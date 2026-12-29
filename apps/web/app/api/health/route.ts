import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "cloud-telecom-control-plane",
    version: "0.1.0",
    databaseConfigured: Boolean(process.env.DATABASE_URL),
    realtimeConfigured: Boolean(process.env.REALTIME_URL),
    simAudioBridge: "not-configured",
    productionCallsEnabled: false
  });
}
