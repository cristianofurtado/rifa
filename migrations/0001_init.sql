-- Schema Cloudflare D1 (SQLite) para Rifa Beneficente Bate Papo Nerd
-- Banco D1 ID: 3a2c9475-dd3d-4040-bcfe-5ec3fad1c544

CREATE TABLE IF NOT EXISTS raffle_reservations (
  id TEXT PRIMARY KEY,
  txid TEXT NOT NULL,
  numbers_json TEXT NOT NULL,
  total_amount REAL NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('reserved', 'paid', 'cancelled')),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  nick TEXT,
  contact TEXT NOT NULL,
  public_label TEXT NOT NULL,
  pix_payload TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_raffle_reservations_status
  ON raffle_reservations(status, updated_at);

CREATE TABLE IF NOT EXISTS raffle_occupied_numbers (
  ticket_number INTEGER PRIMARY KEY CHECK (ticket_number >= 0 AND ticket_number < 100),
  reservation_id TEXT NOT NULL
);
