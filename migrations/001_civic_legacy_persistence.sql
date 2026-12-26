CREATE TABLE IF NOT EXISTS picivic_records (
  network text NOT NULL,
  kind text NOT NULL,
  id text NOT NULL,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (network, kind, id)
);

CREATE TABLE IF NOT EXISTS picivic_activity (
  id bigserial PRIMARY KEY,
  network text NOT NULL,
  at bigint NOT NULL,
  event text NOT NULL,
  uid text,
  username text,
  detail text
);

CREATE INDEX IF NOT EXISTS picivic_records_network_idx
  ON picivic_records (network);

CREATE INDEX IF NOT EXISTS picivic_activity_network_at_idx
  ON picivic_activity (network, at DESC);
