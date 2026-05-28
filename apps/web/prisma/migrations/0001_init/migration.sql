-- Fotiva v2 — migration inicial
-- Cria extensão unaccent, tabela users, RLS e trigger de sincronização
-- com auth.users do Supabase.

-- ============================================================
-- Extensões
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "unaccent";

-- ============================================================
-- Tabela users (espelha auth.users do Supabase)
-- ============================================================
CREATE TABLE "users" (
    "id"                      UUID NOT NULL,
    "email"                   TEXT NOT NULL,
    "name"                    TEXT NOT NULL,
    "studio_name"             TEXT,
    "phone"                   TEXT,
    "profile_image_url"       TEXT,
    "studio_logo_url"         TEXT,
    "document"                TEXT,
    "contract_counter"        INTEGER NOT NULL DEFAULT 0,
    "is_admin"                BOOLEAN NOT NULL DEFAULT false,
    "consent_version"         TEXT,
    "consent_accepted_at"     TIMESTAMPTZ,
    "deletion_requested_at"   TIMESTAMPTZ,
    "deletion_scheduled_for"  TIMESTAMPTZ,
    "created_at"              TIMESTAMPTZ NOT NULL DEFAULT now(),
    "updated_at"              TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "users_deletion_idx" ON "users"("deletion_requested_at", "deletion_scheduled_for");

-- ============================================================
-- RLS — Row Level Security
-- Política: cada User só vê/edita a si mesmo.
-- ============================================================
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_select_own"
    ON "users" FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "users_update_own"
    ON "users" FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- INSERT é feito apenas pelo trigger abaixo (com SECURITY DEFINER).
-- DELETE só pela service role (operações administrativas).

-- ============================================================
-- Trigger: criar linha em public.users quando auth.users cria
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.users (id, email, name, consent_version, consent_accepted_at)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
        NEW.raw_user_meta_data->>'consent_version',
        CASE
            WHEN NEW.raw_user_meta_data->>'consent_accepted_at' IS NOT NULL
            THEN (NEW.raw_user_meta_data->>'consent_accepted_at')::timestamptz
            ELSE NULL
        END
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- Trigger: updated_at automático
-- ============================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

CREATE TRIGGER users_set_updated_at
    BEFORE UPDATE ON "users"
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();
