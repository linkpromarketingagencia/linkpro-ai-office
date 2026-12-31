# Configuração do LinkPro AI Office

## Frontend e autenticação
1. Configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` a partir do projeto Supabase.
2. Use somente a chave publishable no frontend. Nunca coloque secret/service_role key no navegador, GitHub ou instalador.
3. Ative confirmação de e-mail no Supabase Auth conforme a política desejada.
4. O primeiro cadastro chama a RPC `create_workspace`, que cria organização, vínculo de proprietária e projeto principal.

## Execução dos agentes
O painel atual continua sendo uma prévia visual. Para executar agentes é necessário implantar uma Edge Function autenticada, configurar nela uma chave de provedor de IA e implementar a fila/worker com limites de uso, auditoria e aprovações. Não existe chave de provedor configurada neste repositório; portanto, nenhuma tarefa é enviada a um modelo ainda.

## Desenvolvimento
```bash
npm install
cp .env.example .env
npm run dev
```

## Publicação
Build: `npm run build`. Configure as duas variáveis de ambiente no serviço de hospedagem. O cliente desktop futuro deverá autenticar cada usuário e não poderá conter segredos de servidor.
