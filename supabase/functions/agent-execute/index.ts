import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.89.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function reply(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: cors });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed" });

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const openAiKey = Deno.env.get("OPENAI_API_KEY");
  if (!supabaseUrl || !anonKey) return reply(500, { error: "Supabase function environment is incomplete." });
  if (!openAiKey) return reply(503, { error: "OpenAI ainda não foi configurada. Adicione OPENAI_API_KEY nos secrets das Edge Functions." });

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return reply(401, { error: "Sessão necessária." });
  const token = authHeader.slice(7);
  const db = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: authData, error: authError } = await db.auth.getUser(token);
  if (authError || !authData.user) return reply(401, { error: "Sessão inválida ou expirada." });

  let body: { organization_id?: string; project_id?: string; agent_id?: number; title?: string; instructions?: string };
  try { body = await req.json(); } catch { return reply(400, { error: "JSON inválido." }); }
  const { organization_id, project_id, agent_id, title, instructions } = body;
  if (!organization_id || !project_id || !agent_id || !title?.trim() || !instructions?.trim()) {
    return reply(400, { error: "Informe organização, projeto, agente, título e instruções." });
  }
  if (title.length > 160 || instructions.length > 12000) return reply(400, { error: "Tarefa excede o limite permitido." });

  const { data: membership, error: memberError } = await db
    .from("memberships").select("role")
    .eq("organization_id", organization_id).eq("user_id", authData.user.id).maybeSingle();
  if (memberError || !membership) return reply(403, { error: "Você não pertence a este espaço de trabalho." });
  if (!["owner", "admin"].includes(membership.role)) return reply(403, { error: "Somente administradores podem iniciar a execução de agentes nesta versão." });

  const { data: project, error: projectError } = await db.from("projects").select("id,organization_id,name")
    .eq("id", project_id).eq("organization_id", organization_id).maybeSingle();
  if (projectError || !project) return reply(404, { error: "Projeto não encontrado neste espaço." });

  const { data: agent, error: agentError } = await db.from("agent_definitions")
    .select("id,agent_key,display_name,role,specialty,enabled").eq("id", agent_id).eq("enabled", true).maybeSingle();
  if (agentError || !agent) return reply(404, { error: "Agente não encontrado ou desativado." });

  const { data: task, error: insertError } = await db.from("tasks").insert({
    organization_id, project_id, assigned_agent_id: agent.id,
    created_by: authData.user.id, title: title.trim(), instructions: instructions.trim(), status: "working",
    started_at: new Date().toISOString(),
  }).select("id").single();
  if (insertError || !task) return reply(500, { error: "Não foi possível registrar a tarefa.", detail: insertError?.message });

  try {
    const prompt = [
      `Você é ${agent.display_name}, agente especialista do LinkPro AI Office.`,
      `Função: ${agent.role}. Especialidade: ${agent.specialty}.`,
      "Execute apenas a tarefa solicitada. Não afirme que realizou ações externas, enviou mensagens, publicou conteúdo ou alterou sistemas se isso não foi realmente feito por uma ferramenta autorizada.",
      "Se faltarem dados, declare as premissas e peça os dados necessários. Entregue uma resposta prática, organizada e em português brasileiro.",
      `Projeto: ${project.name}.`,
      `Tarefa: ${title.trim()}.`,
      `Instruções do usuário: ${instructions.trim()}`,
    ].join("\n\n");

    const aiResponse = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Authorization": `Bearer ${openAiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gpt-6.3-astra",
        input: prompt,
        store: false,
        max_output_tokens: 2200,
      }),
      signal: AbortSignal.timeout(90000),
    });
    const aiJson = await aiResponse.json();
    if (!aiResponse.ok) throw new Error(aiJson?.error?.message || `OpenAI API retornou HTTP ${aiResponse.status}`);
    const outputText = (aiJson.output || []).flatMap((item: any) => item.content || [])
      .filter((item: any) => item.type === "output_text").map((item: any) => item.text).join("\n").trim();
    if (!outputText) throw new Error("A OpenAI não retornou texto concluído.");

    const { error: updateError } = await db.from("tasks").update({
      status: "completed",
      result: { text: outputText, provider: "openai", model: "gpt-6.3-astra", response_id: aiJson.id },
      finished_at: new Date().toISOString(),
    }).eq("id", task.id).eq("organization_id", organization_id);
    if (updateError) throw new Error("A resposta foi gerada, mas não foi possível salvar o resultado: " + updateError.message);
    return reply(200, { task_id: task.id, status: "completed", agent: agent.display_name, result: outputText });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Falha desconhecida ao executar agente.";
    await db.from("tasks").update({
      status: "failed", error_message: message.slice(0, 1000), finished_at: new Date().toISOString(),
    }).eq("id", task.id).eq("organization_id", organization_id);
    return reply(502, { task_id: task.id, status: "failed", error: message });
  }
});
