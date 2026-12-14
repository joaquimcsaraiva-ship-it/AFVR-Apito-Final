BEGIN;

CREATE TABLE IF NOT EXISTS match_players (
    id BIGSERIAL PRIMARY KEY,

    match_id BIGINT NOT NULL
        REFERENCES matches(id)
        ON DELETE CASCADE,

    fpf_player_id BIGINT,

    team VARCHAR(10) NOT NULL
        CHECK (team IN ('home', 'away')),

    role VARCHAR(20) NOT NULL
        CHECK (role IN ('starter', 'substitute')),

    shirt_number INTEGER
        CHECK (
            shirt_number IS NULL
            OR shirt_number >= 0
        ),

    name VARCHAR(180) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_match_players_match
ON match_players(match_id);

CREATE INDEX IF NOT EXISTS idx_match_players_fpf_player
ON match_players(fpf_player_id);

CREATE TABLE IF NOT EXISTS match_events (
    id BIGSERIAL PRIMARY KEY,

    match_id BIGINT NOT NULL
        REFERENCES matches(id)
        ON DELETE CASCADE,

    event_type VARCHAR(30) NOT NULL
        CHECK (
            event_type IN (
                'goal',
                'yellow_card',
                'red_card',
                'substitution',
                'start',
                'end',
                'unknown'
            )
        ),

    period VARCHAR(20)
        CHECK (
            period IS NULL
            OR period IN (
                'first_half',
                'second_half'
            )
        ),

    minute INTEGER
        CHECK (
            minute IS NULL
            OR minute >= 0
        ),

    added_time INTEGER
        CHECK (
            added_time IS NULL
            OR added_time >= 0
        ),

    minute_label VARCHAR(30),

    player_name VARCHAR(180),

    player_in_name VARCHAR(180),
    player_out_name VARCHAR(180),

    home_score INTEGER
        CHECK (
            home_score IS NULL
            OR home_score >= 0
        ),

    away_score INTEGER
        CHECK (
            away_score IS NULL
            OR away_score >= 0
        ),

    raw_event_type TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_match_events_match
ON match_events(match_id);

CREATE INDEX IF NOT EXISTS idx_match_events_match_minute
ON match_events(match_id, minute, added_time);

COMMIT;