import { z } from "zod";
import { hasClaudeCredentials } from "@/lib/agent";
import { loadEval, runEval } from "@/lib/eval";

export const maxDuration = 300;

export async function GET() {
  return Response.json({ rules: await loadEval("rules"), claude: await loadEval("claude") });
}

export async function POST(request: Request) {
  const body = z.object({ engine: z.enum(["rules", "claude"]) }).safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  if (body.data.engine === "claude" && !hasClaudeCredentials()) {
    return Response.json({ error: "No Claude credentials configured. Set ANTHROPIC_API_KEY in .env.local." }, { status: 400 });
  }
  return Response.json(await runEval(body.data.engine));
}
