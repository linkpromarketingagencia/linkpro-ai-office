import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { ArrowRight, LockKeyhole, Mail, Sparkles } from "lucide-react";
import { supabase, supabaseConfigured } from "./lib/supabase";

type Props = { children: ReactNode };

export default function AuthGate({ children }: Props) {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [workspace, setWorkspace] = useState("LinkPro Marketing");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage("");
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (!data.session) {
          setMessage("Conta criada. Confirme seu e-mail e depois entre para continuar.");
        } else {
          const slug = workspace.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) + "-" + crypto.randomUUID().slice(0, 6);
          const { error: orgError } = await supabase.rpc("create_workspace", {
            workspace_name: workspace, workspace_slug: slug, first_project_name: "Projeto principal"
          });
          if (orgError) throw orgError;
        }
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Não foi possível concluir. Tente novamente.");
    } finally { setBusy(false); }
  }

  if (loading) return <div className="auth-screen"><div className="auth-card">Carregando seu escritório…</div></div>;
  if (!supabaseConfigured) return <div className="auth-screen"><div className="auth-card"><div className="auth-brand"><Sparkles/> LINKPRO AI OFFICE</div><h1>Conecte seu projeto</h1><p>Configure as variáveis VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY no ambiente de publicação. O arquivo .env.example mostra o formato.</p></div></div>;
  if (session) return <>{children}<button className="auth-logout" onClick={() => supabase?.auth.signOut()}>Sair da conta</button></>;
  return <div className="auth-screen"><form className="auth-card" onSubmit={submit}>
    <div className="auth-brand"><Sparkles/> LINKPRO AI OFFICE</div>
    <div className="auth-kicker">SEU ESCRITÓRIO DIGITAL</div>
    <h1>{mode === "login" ? "Bem-vinda de volta." : "Crie seu espaço."}</h1>
    <p>{mode === "login" ? "Entre para acessar sua equipe de especialistas." : "Cadastre sua conta e crie o primeiro espaço de trabalho."}</p>
    {mode === "signup" && <label>Nome do espaço<input value={workspace} onChange={e=>setWorkspace(e.target.value)} required minLength={2}/></label>}
    <label>E-mail<div className="auth-input"><Mail size={17}/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email"/></div></label>
    <label>Senha<div className="auth-input"><LockKeyhole size={17}/><input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"}/></div></label>
    {message && <div className="auth-message">{message}</div>}
    <button className="auth-submit" disabled={busy}>{busy ? "Aguarde…" : mode === "login" ? "Entrar" : "Criar conta"} <ArrowRight size={17}/></button>
    <button type="button" className="auth-switch" onClick={()=>{setMode(mode==="login"?"signup":"login");setMessage("");}}>{mode==="login"?"Ainda não tem conta? Criar acesso":"Já tem uma conta? Entrar"}</button>
  </form></div>;
}
