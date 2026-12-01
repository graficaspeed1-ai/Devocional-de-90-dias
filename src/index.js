const cors = (origin) => ({
  "Access-Control-Allow-Origin": origin || "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
  "Access-Control-Allow-Headers": "Content-Type, X-App-Token",
  "Vary": "Origin"
});
const json = (data, status=200, origin="*") => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type":"application/json; charset=utf-8", ...cors(origin) }
});
export default {
 async fetch(request, env) {
  const origin = env.ALLOWED_ORIGIN || "*";
  if (request.method === "OPTIONS") return new Response(null,{status:204,headers:cors(origin)});
  const url = new URL(request.url);
  if (request.method === "GET" && url.pathname === "/health") return json({ok:true,service:"devocional-ai"},200,origin);
  if (request.method !== "POST" || url.pathname !== "/api/devotional") return json({error:"Rota não encontrada."},404,origin);
  if (!env.APP_TOKEN || request.headers.get("X-App-Token") !== env.APP_TOKEN) return json({error:"Acesso não autorizado. Confira o token do aplicativo."},401,origin);
  let input;
  try { input = await request.json(); } catch { return json({error:"JSON inválido."},400,origin); }
  const mode = input.mode === "plan" ? "plan" : "daily";
  const days = Math.max(1,Math.min(30,Number(input.days)||7));
  const provider = ["openai","gemini","anthropic"].includes(input.provider) ? input.provider : "openai";
  const theme = String(input.theme||"formação espiritual cristã").slice(0,180);
  const passage = String(input.passage||"").slice(0,180);
  const level = String(input.level||"devocional").slice(0,50);
  const audience = String(input.audience||"cristãos em geral").slice(0,100);
  const schema = mode === "plan"
   ? `Crie exatamente ${days} estudos diários em português brasileiro. Retorne SOMENTE JSON válido, sem markdown, no formato {"title":"...","days":[{"title":"...","passage":"referência bíblica precisa","context":"contexto histórico-literário, indicando incertezas quando houver","study":"explicação cuidadosa e fiel ao texto, sem inventar citações","questions":["pergunta 1","pergunta 2","pergunta 3"],"application":"aplicação prática","prayer":"oração breve"}]}. Cada dia deve ter conteúdo distinto e progressão coerente. `
   : `Crie um estudo bíblico diário em português brasileiro. Organize em: Título; Texto bíblico (referência, não invente tradução literal); Contexto histórico e literário; Explicação do trecho; Ensinamentos centrais; Referências bíblicas relacionadas; 3 perguntas para reflexão; Aplicação prática; Oração. Diferencie claramente fatos do texto e interpretações. Não invente autor, data ou contexto quando forem debatidos.`;
  const prompt = `Você é um assistente de estudo bíblico cuidadoso, respeitoso e não sectário. Use linguagem ${level}, adequada a ${audience}. Tema: ${theme}. Passagem/livro: ${passage||"escolha uma passagem adequada ao tema"}. Data: ${String(input.date||"").slice(0,10)}. ${schema} Não apresente paráfrases como citações bíblicas literais. Incentive a leitura do texto numa tradução bíblica confiável. Evite afirmar como certo o que é objeto de debate acadêmico ou denominacional.`;
  try {
   let content="";
   if (provider === "openai") {
    if (!env.OPENAI_API_KEY) throw new Error("Falta configurar OPENAI_API_KEY no Cloudflare.");
    const model=env.OPENAI_MODEL||"gpt-4o-mini";
    const r=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{"Authorization":"Bearer "+env.OPENAI_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({model,messages:[{role:"system",content:"Produza conteúdo bíblico rigoroso e claro."},{role:"user",content:prompt}],temperature:0.7})});
    const d=await r.json(); if(!r.ok)throw new Error(d.error?.message||"Falha na API OpenAI."); content=d.choices?.[0]?.message?.content||"";
   } else if (provider === "gemini") {
    if (!env.GEMINI_API_KEY) throw new Error("Falta configurar GEMINI_API_KEY no Cloudflare.");
    const model=env.GEMINI_MODEL||"gemini-2.5-flash";
    const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model)+":generateContent?key="+encodeURIComponent(env.GEMINI_API_KEY),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.7}})});
    const d=await r.json();if(!r.ok)throw new Error(d.error?.message||"Falha na API Gemini.");content=d.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("")||"";
   } else {
    if (!env.ANTHROPIC_API_KEY) throw new Error("Falta configurar ANTHROPIC_API_KEY no Cloudflare.");
    const model=env.ANTHROPIC_MODEL||"claude-haiku-4-5-20251001";
    const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"x-api-key":env.ANTHROPIC_API_KEY,"anthropic-version":"2023-06-01","content-type":"application/json"},body:JSON.stringify({model,max_tokens:mode==="plan"?12000:5000,messages:[{role:"user",content:prompt}]})});
    const d=await r.json();if(!r.ok)throw new Error(d.error?.message||"Falha na API Claude.");content=d.content?.map(p=>p.text||"").join("")||"";
   }
   if(!content)throw new Error("O provedor não retornou conteúdo.");
   return json({provider,content},200,origin);
  } catch(e) { return json({error:e.message||"Erro interno ao gerar conteúdo."},500,origin); }
 }
};
