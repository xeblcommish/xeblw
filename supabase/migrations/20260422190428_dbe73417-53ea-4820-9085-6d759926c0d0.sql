
-- Roles enum + table
CREATE TYPE public.app_role AS ENUM ('mod', 'user');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "Users can view own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- Auto-assign mod role to mnkae123@gmail.com on signup, others get 'user'
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.email = 'mnkae123@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'mod')
    ON CONFLICT DO NOTHING;
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user')
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- News posts
CREATE TABLE public.news_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'News',
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.news_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read news" ON public.news_posts FOR SELECT USING (true);
CREATE POLICY "Mods can insert news" ON public.news_posts
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'mod'));
CREATE POLICY "Mods can update news" ON public.news_posts
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'mod'));
CREATE POLICY "Mods can delete news" ON public.news_posts
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'mod'));

-- Live scores
CREATE TABLE public.live_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  home_team TEXT NOT NULL,
  home_short TEXT NOT NULL,
  away_team TEXT NOT NULL,
  away_short TEXT NOT NULL,
  home_score INT NOT NULL DEFAULT 0,
  away_score INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'scheduled', -- scheduled | live | final
  period TEXT,
  game_time TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.live_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read scores" ON public.live_scores FOR SELECT USING (true);
CREATE POLICY "Mods can insert scores" ON public.live_scores
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'mod'));
CREATE POLICY "Mods can update scores" ON public.live_scores
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'mod'));
CREATE POLICY "Mods can delete scores" ON public.live_scores
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'mod'));

CREATE OR REPLACE FUNCTION public.touch_updated_at() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER trg_news_updated BEFORE UPDATE ON public.news_posts
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_scores_updated BEFORE UPDATE ON public.live_scores
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
