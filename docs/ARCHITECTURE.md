# Arquitetura futura

## Limite do protótipo

A interface atual usa dados estáticos. Estados de agentes não são telemetria nem execução real.

## Componentes

- Frontend React + TypeScript + Vite.
- Backend planejado: Supabase Auth, Postgres, Realtime e Edge Functions.
- Runtime de agentes: Diretor cria plano e delega subtarefas; especialistas usam apenas ferramentas autorizadas.
- Desktop Chip: aplicativo Windows (avaliar Tauri), autenticado, vinculado a uma organização e com acesso local limitado a pastas/ferramentas autorizadas.

## Modelo de dados sugerido

organizations, memberships, projects, agents, tasks, task_events, tool_connections, approvals, usage_records. Toda entidade de cliente deve conter organization_id e políticas RLS.

## Estados reais

queued, planning, working, waiting_approval, completed, failed, offline. A interface deve animar o personagem com base em eventos persistidos; nunca exibir atividade falsa como execução real.

## Fluxo

1. Usuário escolhe organização/projeto e descreve tarefa.
2. API autentica, valida limites e grava a tarefa.
3. Diretor planeja e delega.
4. Runtime executa ferramentas permitidas no tenant.
5. Operações sensíveis aguardam aprovação humana.
6. Eventos atualizam banco e Realtime.
7. UI mostra estado real, entrega, fontes, logs e custos.

## Chip instalável

Empacotar app desktop assinado, login OAuth/device flow, tokens curtos, revogação de dispositivos, atualização verificável e telemetria mínima. Não incluir chaves globais de IA no binário. Ações locais devem solicitar consentimento e gerar auditoria.
