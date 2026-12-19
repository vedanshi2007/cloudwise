import { NextResponse } from "next/server";
import { ensureScenarioTable } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const sql = await ensureScenarioTable();
    const rows = await sql`SELECT id, name, created_at, payload FROM scenarios WHERE id = ${id} LIMIT 1`;
    if (!rows.length) return NextResponse.json({ success: false, error: "Scenario not found." }, { status: 404 });
    return NextResponse.json({ success: true, scenario: rows[0] });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Database unavailable." }, { status: 503 });
  }
}
