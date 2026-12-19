import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { ensureScenarioTable } from "@/lib/db";
import { estimateWorkload } from "@/lib/engine";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sql = await ensureScenarioTable();
    const rows = await sql`SELECT id, name, created_at, payload FROM scenarios ORDER BY created_at DESC LIMIT 50`;
    return NextResponse.json({ success: true, scenarios: rows });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Database unavailable." },
      { status: 503 }
    );
  }
}

export async function POST(request: NextRequest) {
  let body: any;
  let result: ReturnType<typeof estimateWorkload>;

  try {
    body = await request.json();
    result = estimateWorkload(body);
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Invalid workload." },
      { status: 400 }
    );
  }

  try {
    const id = randomUUID().replaceAll("-", "").slice(0, 12);
    const name = String(body.name || "Untitled scenario").slice(0, 80);
    const sql = await ensureScenarioTable();
    await sql`INSERT INTO scenarios (id, name, payload) VALUES (${id}, ${name}, ${JSON.stringify(result)}::jsonb)`;
    return NextResponse.json({ success: true, id, url: `/scenario/${id}`, scenario: result }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Database unavailable." },
      { status: 503 }
    );
  }
}
