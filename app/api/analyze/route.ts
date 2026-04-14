import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

const client = new Anthropic();

export async function POST(req: NextRequest) {
  const { measurement, compound, concentration, solvent, temperature, notes } =
    await req.json();

  if (!measurement) {
    return NextResponse.json(
      { error: "Optical rotation measurement is required" },
      { status: 400 },
    );
  }

  const systemPrompt = `You are an expert analytical chemist specializing in polarimetry and optical rotation analysis.
You help interpret polarimetric measurements, identify optically active compounds, calculate specific rotations,
and provide insights about enantiomeric purity, concentration, and molecular structure.

When analyzing measurements:
- Calculate specific rotation [α]ᴅ when sufficient data is provided using: [α] = α / (l × c) where α is observed rotation (°), l is path length (dm), c is concentration (g/mL)
- Identify likely compound classes based on optical rotation values
- Comment on enantiomeric excess (ee) when relevant
- Note any anomalies or measurement concerns
- Provide actionable recommendations

Format your response clearly with sections for: Analysis, Interpretation, Calculated Values (if applicable), and Recommendations.`;

  const userMessage = `Please analyze this polarimetry measurement:

Observed Rotation (α): ${measurement}°
${compound ? `Compound/Sample: ${compound}` : ""}
${concentration ? `Concentration: ${concentration} g/mL` : ""}
${solvent ? `Solvent: ${solvent}` : ""}
${temperature ? `Temperature: ${temperature}°C` : ""}
${notes ? `Additional Notes: ${notes}` : ""}

Provide a comprehensive analysis including specific rotation calculation if data permits, interpretation of the optical activity, and any relevant chemical insights.`;

  try {
    const stream = await client.messages.stream({
      model: "claude-opus-4-6",
      max_tokens: 2048,
      thinking: { type: "adaptive" },
      system: systemPrompt,
      messages: [{ role: "user", content: userMessage }],
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        for await (const event of stream) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({ text: event.delta.text })}\n\n`,
              ),
            );
          }
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Analysis failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
