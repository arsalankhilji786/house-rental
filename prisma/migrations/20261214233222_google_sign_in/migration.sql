ALTER TABLE users ADD COLUMN google_subject varchar(255);

CREATE UNIQUE INDEX users_google_subject_key ON users (google_subject);
