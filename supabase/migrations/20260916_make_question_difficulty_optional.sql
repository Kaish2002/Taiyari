-- Migration: Make questions.difficulty optional (nullable and no default)
-- Allows questions to be imported without an explicit difficulty rating (unrated = NULL)

ALTER TABLE public.questions ALTER COLUMN difficulty DROP NOT NULL;
ALTER TABLE public.questions ALTER COLUMN difficulty DROP DEFAULT;
