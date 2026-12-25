import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { buildSystemPrompt } from "./prompt";
import type { TutorProvider } from "./types";

export function anthropicProvider(apiKey: string): TutorProvider {
  const client = new Anthropic({ apiKey, timeout: 60_000, maxRetries: 1 });
  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-6";
  const effort = process.env.ANTHROPIC_EFFORT || "low";

  return {
    id: "anthropic",
    mode: "live",
    async *stream(request, signal) {
      const stream = client.messages.stream(
        {
          model,
          // Includes any thinking the model does, so leave headroom.
          max_tokens: 4000,
          system: buildSystemPrompt(request),
          messages: request.messages,
          ...(effort !== "none" && { output_config: { effort: effort as "low" | "medium" | "high" } }),
        },
        { signal },
      );

      let sawText = false;
      for await (const event of stream) {
        if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
          sawText = true;
          yield event.delta.text;
        }
      }
      const final = await stream.finalMessage();
      if (final.stop_reason === "refusal") {
        yield `${sawText ? "\n\n" : ""}I can't help with that one. Ask me something about the lesson instead.`;
      } else if (final.stop_reason === "max_tokens") {
        yield sawText ? " … (I ran out of room. Ask me to continue.)" : "That took too long to work out. Try a narrower question.";
      }
    },
  };
}
