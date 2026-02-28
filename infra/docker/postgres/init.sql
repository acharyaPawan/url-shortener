CREATE TABLE IF NOT EXISTS short_urls (
  id SERIAL PRIMARY KEY,
  alias VARCHAR(6) NOT NULL UNIQUE,
  original_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS short_urls_alias_idx ON short_urls (alias);
CREATE INDEX IF NOT EXISTS short_urls_created_at_idx ON short_urls (created_at);

CREATE TABLE IF NOT EXISTS url_clicks (
  id SERIAL PRIMARY KEY,
  short_url_id INTEGER NOT NULL REFERENCES short_urls(id) ON DELETE CASCADE,
  clicked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS url_clicks_short_url_id_idx ON url_clicks (short_url_id);
CREATE INDEX IF NOT EXISTS url_clicks_clicked_at_idx ON url_clicks (clicked_at);
