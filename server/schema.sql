-- Runs automatically the first time the MySQL container starts (empty data volume).
SET NAMES utf8mb4;

CREATE TABLE profiles (
  id CHAR(36) PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL DEFAULT '',
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  role ENUM('participant','admin') NOT NULL DEFAULT 'participant',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
);
CREATE TABLE topics (
  id CHAR(36) PRIMARY KEY,
  slug VARCHAR(120) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  description TEXT NOT NULL
);
CREATE TABLE games (
  id CHAR(36) PRIMARY KEY,
  topic_id CHAR(36) NOT NULL,
  slug VARCHAR(160) NOT NULL UNIQUE,
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  type ENUM('memory_match','whats_missing','odd_one_out','bingo','scenario_cards','cluster_builder','yaml_builder','traffic_router','deploy_commander') NOT NULL,
  difficulty ENUM('Beginner','Intermediate','Advanced') NOT NULL DEFAULT 'Beginner',
  duration_min INT NOT NULL DEFAULT 5,
  status ENUM('available','coming_soon') NOT NULL DEFAULT 'coming_soon',
  config JSON NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE
);
CREATE TABLE questions (
  id CHAR(36) PRIMARY KEY,
  game_id CHAR(36) NOT NULL,
  prompt TEXT NOT NULL,
  options JSON NOT NULL,
  correct_index INT NOT NULL DEFAULT 0,
  explanation TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  level VARCHAR(20) NOT NULL DEFAULT 'sesi1',
  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);
CREATE TABLE game_sessions (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  game_id CHAR(36) NOT NULL,
  topic_id CHAR(36) NOT NULL,
  difficulty VARCHAR(20),
  started_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  completed_at DATETIME(3) NULL,
  duration_seconds INT NULL,
  score INT NOT NULL DEFAULT 0,
  correct_count INT NOT NULL DEFAULT 0,
  incorrect_count INT NOT NULL DEFAULT 0,
  moves INT NULL,
  status ENUM('in_progress','completed','abandoned') NOT NULL DEFAULT 'in_progress',
  details JSON NOT NULL,
  INDEX (user_id, started_at),
  INDEX (game_id, score),
  FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE,
  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE
);
CREATE TABLE game_answers (
  id CHAR(36) PRIMARY KEY,
  session_id CHAR(36) NOT NULL,
  question_id CHAR(36) NULL,
  answer JSON NOT NULL,
  is_correct BOOLEAN NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  seq INT NOT NULL DEFAULT 0,
  INDEX (session_id, seq),
  FOREIGN KEY (session_id) REFERENCES game_sessions(id) ON DELETE CASCADE
);

-- Seed: Docker Fundamentals
SET @t = UUID();
INSERT INTO topics (id, slug, name, description) VALUES (@t, 'docker-fundamentals', 'Docker Fundamentals', 'Containers, images, networks, volumes and Compose.');
INSERT INTO games (id, topic_id, slug, title, description, type, difficulty, duration_min, status, sort_order, config) VALUES
 (UUID(), @t, 'docker-memory-match', 'Docker Memory Match', 'Flip cards and pair each Docker term with its meaning.', 'memory_match', 'Beginner', 5, 'available', 1,
  '{"pairs":[{"id":"p1","term":"Bridge","match":"Network"},{"id":"p2","term":"Volume","match":"Persistent Storage"},{"id":"p3","term":"Image","match":"Application Template"},{"id":"p4","term":"Container","match":"Running Instance"},{"id":"p5","term":"Dockerfile","match":"Build Instructions"},{"id":"p6","term":"Registry","match":"Image Repository"},{"id":"p7","term":"Port Mapping","match":"External Access"},{"id":"p8","term":"Docker Compose","match":"Multi-container Application"}]}'),
 (UUID(), @t, 'whats-missing', 'What''s Missing?', 'Spot the Docker term that disappeared from a sequence.', 'whats_missing', 'Beginner', 5, 'coming_soon', 2, '{}'),
 (UUID(), @t, 'odd-one-out', 'Find the Odd One Out', 'Pick the term that does not belong with the other three.', 'odd_one_out', 'Beginner', 5, 'coming_soon', 3, '{}'),
 (UUID(), @t, 'docker-bingo', 'Docker Bingo', 'Mark concepts on your card as the instructor reads descriptions.', 'bingo', 'Intermediate', 15, 'coming_soon', 4, '{}'),
 (UUID(), @t, 'scenario-cards', 'Docker Scenario Cards', 'Choose the best Docker solution for a real-world situation.', 'scenario_cards', 'Intermediate', 10, 'coming_soon', 5, '{}');
