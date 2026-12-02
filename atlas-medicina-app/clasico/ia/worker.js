// Intermediario de IA para el Atlas de Medicina (Cloudflare Worker).
// Guarda la clave de la API de Anthropic en secreto y solo acepta pedidos de tu página.
// Variables que debes configurar en Cloudflare (Settings > Variables and Secrets):
//   ANTHROPIC_API_KEY  (secreto)  tu clave de console.anthropic.com
//   ALLOWED_ORIGIN     (texto)    la dirección de tu app, ej. https://tuusuario.github.io
//   MODEL              (opcional) modelo a usar; por defecto claude-haiku-5-5 (el más económico).
//                                 Lista de modelos: https://docs.claude.com/en/docs/about-claude/models
export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGIN || "").split(",").map(s => s.trim()).filter(Boolean);
    const ok = allowed.includes(origin);
    const cors = {
      "Access-Control-Allow-Origin": ok ? origin : "null",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "content-type",
      "Vary": "Origin"
    };
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST" || !ok) return new Response("No permitido", { status: 403, headers: cors });
    const body = await req.text();
    if (body.length > 450000) return new Response("Pedido demasiado grande", { status: 413, headers: cors });
    let data;
    try { data = JSON.parse(body); } catch { return new Response("JSON inválido", { status: 400, headers: cors }); }
    if (!Array.isArray(data.messages) || data.messages.length > 40) return new Response("Pedido inválido", { status: 400, headers: cors });
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: env.MODEL || "claude-haiku-5-5",
        max_tokens: Math.min(Number(data.max_tokens) || 1500, 2500),
        system: "Eres un asistente educativo de medicina para estudiantes de pregrado de la Universidad Nacional de Colombia. Responde en español de Colombia.",
        messages: data.messages
      })
    });
    return new Response(await r.text(), { status: r.status, headers: { ...cors, "content-type": "application/json" } });
  }
};
