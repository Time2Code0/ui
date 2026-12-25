import { docsLlms } from "@/lib/llms";

export function GET() {
  return new Response(docsLlms.index());
}
