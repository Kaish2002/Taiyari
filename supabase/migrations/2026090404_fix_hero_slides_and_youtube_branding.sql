-- Migration: Fix home hero slides scheduling and YouTube branding
-- Ensures all published slides are immediately active and visible
-- Updates YouTube channel display handle to @taiyaribook while maintaining official channel URL

UPDATE public.home_hero_slides
SET 
  start_time = NULL,
  end_time = NULL
WHERE status = 'published';

UPDATE public.home_hero_slides
SET
  title = 'Latest Exam Preparation',
  subtitle = 'Videos & Analysis',
  badge_text = 'CHANNEL: @taiyaribook',
  extra_data = jsonb_set(
    jsonb_set(
      extra_data,
      '{channelName}',
      '"@taiyaribook"'
    ),
    '{rightCard,channelTag}',
    '"@taiyaribook"'
  )
WHERE slide_type = 'youtube';
