-- SPEC-24: destinos, objetivo personalizado e histórico do assistente financeiro (por usuário).
-- Coluna na tabela settings (já com RLS por user_id); nenhuma tabela nova.
alter table public.settings add column if not exists income_assistant jsonb not null default '{}'::jsonb;
