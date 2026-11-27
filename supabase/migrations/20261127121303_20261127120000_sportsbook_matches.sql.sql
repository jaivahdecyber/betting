/*
# Add the version 1 sportsbook match catalog

1. New table
- `sports_matches` stores football fixtures, league labels, scheduled start times, three-way odds, publication status, and source metadata.
- `external_id` prevents the daily fixture sync from creating duplicate matches.
- `published` controls which fixtures are visible to players.

2. Security
- Row level security is enabled.
- Anonymous and signed-in players can only read published fixtures.
- Signed-in admins can read and manage all fixtures through the existing `has_role` check.
- Grants are limited to the operations used by the sportsbook.

3. Seed data
- Adds a small set of realistic fixtures so the sportsbook is useful immediately while a live feed is unavailable.
*/

CREATE TABLE IF NOT EXISTS public.sports_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_id text NOT NULL UNIQUE,
  sport text NOT NULL DEFAULT 'Football',
  league text NOT NULL,
  home_team text NOT NULL,
  away_team text NOT NULL,
  starts_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'live', 'finished', 'suspended')),
  home_odds numeric(6,2) NOT NULL DEFAULT 2.00 CHECK (home_odds >= 1.01),
  draw_odds numeric(6,2) NOT NULL DEFAULT 3.20 CHECK (draw_odds >= 1.01),
  away_odds numeric(6,2) NOT NULL DEFAULT 2.80 CHECK (away_odds >= 1.01),
  featured boolean NOT NULL DEFAULT false,
  published boolean NOT NULL DEFAULT false,
  source text NOT NULL DEFAULT 'seed',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sports_matches_public_schedule_idx ON public.sports_matches (published, starts_at);
CREATE INDEX IF NOT EXISTS sports_matches_league_idx ON public.sports_matches (league, starts_at);

ALTER TABLE public.sports_matches ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.sports_matches TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.sports_matches TO authenticated;

DROP POLICY IF EXISTS "Players can view published matches" ON public.sports_matches;
CREATE POLICY "Players can view published matches"
ON public.sports_matches FOR SELECT
TO anon, authenticated
USING (published = true OR has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Admins can insert matches" ON public.sports_matches;
CREATE POLICY "Admins can insert matches"
ON public.sports_matches FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Admins can update matches" ON public.sports_matches;
CREATE POLICY "Admins can update matches"
ON public.sports_matches FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Admins can delete matches" ON public.sports_matches;
CREATE POLICY "Admins can delete matches"
ON public.sports_matches FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

INSERT INTO public.sports_matches (external_id, league, home_team, away_team, starts_at, home_odds, draw_odds, away_odds, featured, published, source)
VALUES
  ('seed-epl-ars-che', 'Premier League', 'Arsenal', 'Chelsea', now() + interval '2 hours', 1.82, 3.70, 4.30, true, true, 'seed'),
  ('seed-ucl-bar-bay', 'UEFA Champions League', 'Barcelona', 'Bayern Munich', now() + interval '5 hours', 2.15, 3.60, 3.05, true, true, 'seed'),
  ('seed-tz-azm-sim', 'NBC Premier League', 'Azam FC', 'Simba SC', now() + interval '1 day', 2.45, 2.85, 2.60, true, true, 'seed'),
  ('seed-lal-rma-atm', 'LaLiga', 'Real Madrid', 'Atletico Madrid', now() + interval '1 day 4 hours', 1.95, 3.55, 3.90, false, true, 'seed'),
  ('seed-ser-liv-new', 'Premier League', 'Liverpool', 'Newcastle', now() + interval '1 day 7 hours', 1.55, 4.40, 5.60, false, true, 'seed'),
  ('seed-ser-inter-mil', 'Serie A', 'Inter Milan', 'AC Milan', now() + interval '2 days 3 hours', 1.78, 3.80, 4.20, false, true, 'seed')
ON CONFLICT (external_id) DO NOTHING;
