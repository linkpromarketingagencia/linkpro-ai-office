# OpenAI agent execution

The `agent-execute` Supabase Edge Function calls the OpenAI Responses API. It requires an authenticated Supabase user, verifies organization membership and administrator role, checks that the selected project belongs to that organization, and loads an enabled agent definition. The task and result are stored in `public.tasks`.

## Required Edge Function secret
Set `OPENAI_API_KEY` in Supabase Dashboard > Edge Functions > Secrets. Never commit this value to GitHub or place it in Vite/browser environment variables.

## Model
The function currently uses `gpt-6.3-astra` through `POST https://api.openai.com/v1/responses`, with `store: false`. Change the model in the function if your API project does not have access to it.

## Important limits
This first execution endpoint runs one agent synchronously and returns a single result. It does not yet provide multi-agent orchestration, tool execution against external services, a background queue, streaming, or billing quotas. Those require separate guarded workflows and approvals.
