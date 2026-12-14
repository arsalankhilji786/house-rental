CREATE TABLE api_rate_limits (
  key_hash char(64) PRIMARY KEY,
  request_count integer NOT NULL CHECK (request_count > 0),
  reset_at timestamptz NOT NULL
);

CREATE INDEX api_rate_limits_reset_at_idx ON api_rate_limits (reset_at);
