CREATE TABLE IF NOT EXISTS requests (
 ref TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, payload TEXT,
 state TEXT NOT NULL, due INTEGER NOT NULL, expires INTEGER NOT NULL,
 attempts INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS due_requests ON requests(state,due);
CREATE INDEX IF NOT EXISTS expiry ON requests(expires);
