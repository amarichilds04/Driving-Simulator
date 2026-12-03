DROP TABLE IF EXISTS driving_scores;
DROP TABLE IF EXISTS user_answers;
DROP TABLE IF EXISTS missed_questions;
DROP TABLE IF EXISTS question_options;
DROP TABLE IF EXISTS questions;
DROP TABLE IF EXISTS users;
-- user table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name varchar(255) NOT NULL,
    email varchar(255) NOT NULL UNIQUE, 
    password_hash varchar(255) NOT NULL
);

-- question table

CREATE TABLE questions (
    id TEXT PRIMARY KEY,
    question TEXT NOT NULL,
    explanation TEXT NOT NULL,
    answer TEXT NOT NULL
);

-- table for question options
CREATE TABLE question_options (
    question_id TEXT NOT NULL REFERENCES questions(id),
    value TEXT NOT NULL,
    text TEXT NOT NULL,
    sort_order INT NOT NULL,
    PRIMARY KEY (question_id, value)
);

-- table for missed questions

CREATE TABLE missed_questions(
    user_id INT NOT NULL REFERENCES users(id),
    question_id TEXT NOT NULL REFERENCES questions(id),
    selected_answer TEXT NOT NULL,
    PRIMARY KEY (user_id, question_id)
 
);

-- table for storing user answers
CREATE TABLE user_answers (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id),
     question_id TEXT NOT NULL REFERENCES questions(id),
     correct BOOLEAN NOT NULL,
     created_at TIMESTAMPTZ DEFAULT now()
);

-- table for driving game scores (one row per finished drive)
CREATE TABLE driving_scores (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id),
    mode TEXT NOT NULL,
    score INT NOT NULL,
    bonus_points INT NOT NULL,
    penalty_points INT NOT NULL,
    failed BOOLEAN NOT NULL,
    seconds INT NOT NULL,
    details JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX ON driving_scores (user_id, created_at DESC);