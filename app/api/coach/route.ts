import { coachStatus } from "@/lib/hintSource.ts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await coachStatus());
}
