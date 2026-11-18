-- Schema for web-profile (dev DB)
-- Run once against an empty Postgres database.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Admins
CREATE TABLE IF NOT EXISTS admins (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT DEFAULT 'admin'
);

-- Home
CREATE TABLE IF NOT EXISTS home_section (
  id SERIAL PRIMARY KEY,
  badge_text TEXT,
  headline TEXT,
  subheadline TEXT,
  description TEXT,
  cv_url TEXT
);

-- About
CREATE TABLE IF NOT EXISTS about_section (
  id SERIAL PRIMARY KEY,
  headline TEXT,
  paragraphs TEXT[]
);

-- Contact
CREATE TABLE IF NOT EXISTS contact_section (
  id SERIAL PRIMARY KEY,
  headline TEXT,
  description TEXT,
  email TEXT,
  linkedin_url TEXT,
  github_url TEXT,
  instagram_url TEXT,
  twitter_url TEXT
);

-- Skill categories
CREATE TABLE IF NOT EXISTS skill_categories (
  id SERIAL PRIMARY KEY,
  icon TEXT,
  title TEXT,
  skills TEXT[],
  color_class TEXT,
  delay_class TEXT
);

-- Section orders
CREATE TABLE IF NOT EXISTS section_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key TEXT NOT NULL,
  section_label TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Projects
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  features TEXT[],
  link_url TEXT,
  link_text TEXT,
  slug TEXT,
  long_description TEXT,
  tech_stack TEXT[],
  screenshots TEXT[],
  status TEXT DEFAULT 'completed',
  date DATE,
  external_links JSONB,
  image_hash TEXT,
  categories TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Achievements
CREATE TABLE IF NOT EXISTS achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT,
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  date DATE,
  event_organizer TEXT,
  category TEXT,
  team_members TEXT[],
  tech_stack TEXT[],
  problem_statement TEXT,
  solution_overview TEXT,
  credential_url TEXT,
  image_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS achievement_slug_history (
  id SERIAL PRIMARY KEY,
  achievement_id UUID REFERENCES achievements(id) ON DELETE CASCADE,
  old_slug TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Certificates
CREATE TABLE IF NOT EXISTS certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  issuer TEXT,
  issue_date DATE,
  credential_url TEXT,
  image_url TEXT,
  image_hash TEXT,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Experiences
CREATE TABLE IF NOT EXISTS experiences (
  id SERIAL PRIMARY KEY,
  role TEXT NOT NULL,
  company TEXT NOT NULL,
  start_date DATE,
  end_date DATE,
  description TEXT[],
  tags TEXT[]
);

-- Educations
CREATE TABLE IF NOT EXISTS educations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT,
  institution TEXT NOT NULL,
  degree TEXT,
  major TEXT,
  start_date DATE,
  end_date DATE,
  is_current BOOLEAN DEFAULT FALSE,
  description TEXT,
  logo_url TEXT,
  location TEXT,
  gpa NUMERIC,
  gallery JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS education_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  education_id UUID REFERENCES educations(id) ON DELETE CASCADE,
  title TEXT,
  role TEXT,
  start_date DATE,
  end_date DATE,
  description TEXT
);

CREATE TABLE IF NOT EXISTS education_achievements (
  education_id UUID REFERENCES educations(id) ON DELETE CASCADE,
  achievement_id UUID REFERENCES achievements(id) ON DELETE CASCADE,
  PRIMARY KEY (education_id, achievement_id)
);

CREATE TABLE IF NOT EXISTS education_projects (
  education_id UUID REFERENCES educations(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  PRIMARY KEY (education_id, project_id)
);

CREATE TABLE IF NOT EXISTS education_certificates (
  education_id UUID REFERENCES educations(id) ON DELETE CASCADE,
  certificate_id UUID REFERENCES certificates(id) ON DELETE CASCADE,
  PRIMARY KEY (education_id, certificate_id)
);

-- Blogs
CREATE TABLE IF NOT EXISTS blogs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  excerpt TEXT,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  search_vector TSVECTOR
);

-- Blog images
CREATE TABLE IF NOT EXISTS blog_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blog_id TEXT REFERENCES blogs(id) ON DELETE CASCADE,
  file_path TEXT,
  storage_url TEXT,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- MCP API keys
CREATE TABLE IF NOT EXISTS mcp_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  prefix TEXT NOT NULL UNIQUE,
  token_hash TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'read_write' CHECK (scope IN ('read', 'read_write')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_used_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ
);

-- Trigger to keep blogs.search_vector updated
CREATE OR REPLACE FUNCTION blogs_search_vector_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vector := to_tsvector('english', COALESCE(NEW.title,'') || ' ' || COALESCE(NEW.excerpt,''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS blogs_search_vector_trigger ON blogs;
CREATE TRIGGER blogs_search_vector_trigger
BEFORE INSERT OR UPDATE ON blogs
FOR EACH ROW EXECUTE FUNCTION blogs_search_vector_update();

-- Indexes
CREATE INDEX IF NOT EXISTS idx_blogs_search_vector ON blogs USING GIN (search_vector);
CREATE INDEX IF NOT EXISTS idx_projects_slug ON projects(slug);
CREATE INDEX IF NOT EXISTS idx_achievements_slug ON achievements(slug);
CREATE INDEX IF NOT EXISTS idx_educations_slug ON educations(slug);
CREATE INDEX IF NOT EXISTS idx_blogs_slug ON blogs(slug);
