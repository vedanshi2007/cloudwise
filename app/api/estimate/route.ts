import { NextRequest, NextResponse } from "next/server";
import { estimateWorkload } from "@/lib/engine";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = estimateWorkload(body);
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Invalid workload." }, { status: 400 });
  }
}
