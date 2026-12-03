-- Tripta Tarunesh website: MySQL / MariaDB schema
-- Import in Hostinger hPanel > Databases > phpMyAdmin > Import. Select your database first.
-- Safe to re-run: every table uses IF NOT EXISTS.
SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE TABLE IF NOT EXISTS admin_users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name          VARCHAR(120)  NOT NULL,
  email         VARCHAR(190)  NOT NULL,
  password_hash VARCHAR(255)  NOT NULL,
  role          ENUM('owner','editor') NOT NULL DEFAULT 'editor',
  is_active     TINYINT(1)    NOT NULL DEFAULT 1,
  last_login_at DATETIME      NULL,
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admin_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS login_attempts (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  ip         VARCHAR(45)  NOT NULL,
  email      VARCHAR(190) NOT NULL DEFAULT '',
  success    TINYINT(1)   NOT NULL DEFAULT 0,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_login_ip_time (ip, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS articles (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug             VARCHAR(160)  NOT NULL,
  title            VARCHAR(255)  NOT NULL,
  excerpt          TEXT          NULL,
  body_html        MEDIUMTEXT    NULL,
  cover_image      VARCHAR(400)  NULL,
  author           VARCHAR(120)  NOT NULL DEFAULT 'Tripta Tarunesh',
  ability          VARCHAR(80)   NOT NULL DEFAULT 'big-ideas',
  ages             VARCHAR(400)  NOT NULL DEFAULT '',          -- comma separated age-guide slugs
  tags             VARCHAR(400)  NOT NULL DEFAULT '',          -- comma separated
  series           VARCHAR(80)   NULL,                         -- 'unseen-curriculum' for the series
  part_no          SMALLINT UNSIGNED NULL,                     -- order inside the series
  seo_title        VARCHAR(255)  NULL,
  seo_description  VARCHAR(400)  NULL,
  reviewed         TINYINT(1)    NOT NULL DEFAULT 1,
  status           ENUM('draft','published') NOT NULL DEFAULT 'draft',
  published_at     DATE          NULL,
  views            INT UNSIGNED  NOT NULL DEFAULT 0,
  created_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_article_slug (slug),
  KEY idx_article_status_date (status, published_at),
  KEY idx_article_series (series, part_no)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS events (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug         VARCHAR(160) NOT NULL,
  title        VARCHAR(255) NOT NULL,
  event_date   DATE         NULL,
  location     VARCHAR(255) NULL,
  summary      TEXT         NULL,
  body_html    MEDIUMTEXT   NULL,
  cover_image  VARCHAR(400) NULL,
  status       ENUM('draft','published') NOT NULL DEFAULT 'draft',
  sort_order   INT          NOT NULL DEFAULT 0,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_event_slug (slug),
  KEY idx_event_status_date (status, event_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS event_photos (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  event_id   INT UNSIGNED NOT NULL,
  image      VARCHAR(400) NOT NULL,
  caption    VARCHAR(400) NULL,
  sort_order INT          NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_photo_event (event_id, sort_order),
  CONSTRAINT fk_photo_event FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS faqs (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  question   VARCHAR(400) NOT NULL,
  answer     TEXT         NOT NULL,
  sort_order INT          NOT NULL DEFAULT 0,
  is_active  TINYINT(1)   NOT NULL DEFAULT 1,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_faq_order (is_active, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS media (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  filename    VARCHAR(190) NOT NULL,
  original    VARCHAR(255) NOT NULL DEFAULT '',
  url         VARCHAR(400) NOT NULL,
  mime        VARCHAR(80)  NOT NULL,
  size_bytes  INT UNSIGNED NOT NULL DEFAULT 0,
  width       SMALLINT UNSIGNED NULL,
  height      SMALLINT UNSIGNED NULL,
  alt_text    VARCHAR(255) NULL,
  uploaded_by INT UNSIGNED NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_media_filename (filename)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS leads (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  type        ENUM('enquiry','subscribe') NOT NULL DEFAULT 'enquiry',
  name        VARCHAR(160) NULL,
  email       VARCHAR(190) NOT NULL,
  phone       VARCHAR(40)  NULL,
  school      VARCHAR(255) NULL,
  city        VARCHAR(120) NULL,
  message     TEXT         NULL,
  source_page VARCHAR(255) NULL,
  status      ENUM('new','contacted','in_progress','won','lost','spam') NOT NULL DEFAULT 'new',
  assigned_to INT UNSIGNED NULL,
  ip          VARCHAR(45)  NULL,
  user_agent  VARCHAR(255) NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_lead_status (status, created_at),
  KEY idx_lead_type (type, created_at),
  KEY idx_lead_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS lead_notes (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  lead_id    INT UNSIGNED NOT NULL,
  user_id    INT UNSIGNED NULL,
  note       TEXT         NOT NULL,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_note_lead (lead_id, created_at),
  CONSTRAINT fk_note_lead FOREIGN KEY (lead_id) REFERENCES leads (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS settings (
  `key`      VARCHAR(80) NOT NULL,
  `value`    TEXT        NULL,
  updated_at DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS page_views (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  path       VARCHAR(255) NOT NULL,
  referrer   VARCHAR(255) NULL,
  visitor    CHAR(16)     NOT NULL,                -- daily anonymous hash, no personal data
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_view_time (created_at),
  KEY idx_view_path (path, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS activity_log (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED NULL,
  action     VARCHAR(40)  NOT NULL,
  entity     VARCHAR(40)  NOT NULL,
  entity_id  INT UNSIGNED NULL,
  label      VARCHAR(255) NULL,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_activity_time (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO settings (`key`, `value`) VALUES
  ('notify_email', ''),
  ('site_name', 'Tripta Tarunesh'),
  ('contact_phone', ''),
  ('announcement', '');

-- Generated by scripts/build-seed.mjs. Import AFTER schema.sql. Safe to re-run (uses INSERT IGNORE).
SET NAMES utf8mb4;

INSERT IGNORE INTO articles (slug,title,excerpt,body_html,cover_image,author,ability,ages,tags,series,part_no,seo_title,seo_description,reviewed,status,published_at) VALUES ('what-if-play-is-the-childs-original-curriculum','What if play is the child''s original curriculum?','Animals practise for life through play. What future capability are children rehearsing, and what happens when we replace too much of it with our own?','<p>Drawing on Peter Gray''s work, I start from a simple observation: animals practise for life through play.</p>
<p>So we can ask the same of children: <strong>what future capability are they rehearsing?</strong></p>
<p>Children today get less free, self-directed play than earlier generations did. That makes the question more urgent, not less.</p>
<blockquote>
<p>If play is nature''s curriculum for preparing children for life, what happens when we replace too much of it with our own?</p>
</blockquote>
<p><em>This is a short summary of my featured post. The full article will replace it once approved.</em></p>
',NULL,'Tripta Tarunesh','big-ideas',NULL,'Play,Foundation Years,PlayXploration',NULL,NULL,NULL,NULL,1,'published','2026-09-15');
INSERT IGNORE INTO articles (slug,title,excerpt,body_html,cover_image,author,ability,ages,tags,series,part_no,seo_title,seo_description,reviewed,status,published_at) VALUES ('ai-readiness-begins-in-the-foundation-years','AI in Education: Why AI Readiness Begins in the Foundation Years','To prepare a four-year-old for an AI world, strengthen what stays human: talking, listening, wondering, playing, negotiating and persisting.','<p><em>From The Unseen Curriculum, Part 1.</em></p>
<p>How do we prepare a four-year-old for an AI world? By strengthening what stays human: talking and listening, wondering, playing, negotiating, persisting, and asking <strong>"Why? What if? How do I know?"</strong></p>
<p>My principle is simple: <strong>AI in the teacher''s hands. Childhood in the child''s.</strong></p>
<p>I also look at a 2025 PNAS study, in which secondary students using a general AI chatbot did 48% better in practice and 17% worse once the AI was removed, alongside PISA 2025 and ASER 2024.</p>
<p><em>This is a short summary of the newsletter. The full article will replace it once approved.</em></p>
',NULL,'Tripta Tarunesh','big-ideas',NULL,'AI in Education,Anubhuti,Foundation Years','unseen-curriculum',1,NULL,NULL,1,'published','2026-10-01');
INSERT IGNORE INTO articles (slug,title,excerpt,body_html,cover_image,author,ability,ages,tags,series,part_no,seo_title,seo_description,reviewed,status,published_at) VALUES ('before-they-speak','How can I talk with my baby before they speak?','A baby''s look, sound or movement can be a turn in a conversation. Here is what happens when an adult answers, and waits.','<h2>A familiar moment</h2>
<p>You are dressing your baby. You say, "Shall we put on your blue top?" and then, without meaning to, you pause. Your baby looks at your face. A small sound comes out. Their hands move.</p>
<p>That pause is where the conversation happens. Your baby has just taken a turn.</p>
<h2>One thing to try</h2>
<p>Pick one short phrase you already say every day. Say it, then count a slow three in your head. Whatever your baby does, answer it. If they look, smile. If they make a sound, copy it or say it back with a word. If they go still, wait a little longer.</p>
<p>You do not need to say anything clever. Your face and your voice are enough.</p>
<h2>What to notice</h2>
<p>What does your baby do first when you pause? Does it change when you use a different phrase, or when someone else does it? A baby who looks, then makes a sound, then waits for you is already doing something very like talking.</p>
<h2>Further reading</h2>
<ul>
<li>Center on the Developing Child, Harvard University: "serve and return" interactions</li>
<li>Navchetana: the Government of India''s early stimulation framework for children from birth to three</li>
</ul>
<p><em>Sources to be confirmed by Tripta.</em></p>
',NULL,'Tripta Tarunesh','communication-and-language','birth-to-12-months','Babies,Talking,Serve and return',NULL,NULL,NULL,NULL,1,'published','2026-11-02');
INSERT IGNORE INTO articles (slug,title,excerpt,body_html,cover_image,author,ability,ages,tags,series,part_no,seo_title,seo_description,reviewed,status,published_at) VALUES ('baby-reaching','What does my baby''s reach tell me about what they want to explore?','A baby stretches towards a spoon, a shoe, a face. The reach is a question. Here is how to listen to it.','<h2>A familiar moment</h2>
<p>Your baby is on your lap at a meal. Their hand goes out towards your spoon, then to the cup, then back to the spoon. They are not hungry for the spoon. They are curious about it.</p>
<h2>One thing to try</h2>
<p>Offer one safe, everyday object that is large enough not to be a choking risk, such as a wooden spoon or a soft cloth. Hold it within reach, and then wait. Let your baby decide whether to touch it, grasp it or push it away.</p>
<p>Stay close, and keep watching. Safety always comes first, especially with young babies and anything small.</p>
<h2>What to notice</h2>
<p>Which object does your baby reach for again and again? Do they look at it, mouth it, bang it or drop it and look down? Each of these is a different kind of exploring, and a baby will often choose the same kind of exploring for days.</p>
<p>When you say, "You wanted the spoon", you give them the words for what their hand already knew.</p>
<h2>Further reading</h2>
<ul>
<li>Navchetana: early stimulation, birth to three</li>
<li>NAEYC: resources on observing young children''s play</li>
</ul>
<p><em>Sources to be confirmed by Tripta.</em></p>
',NULL,'Tripta Tarunesh','thinking-and-problem-solving','birth-to-12-months,1-to-2','Babies,Exploring,Curiosity',NULL,NULL,NULL,NULL,1,'published','2026-11-03');
INSERT IGNORE INTO articles (slug,title,excerpt,body_html,cover_image,author,ability,ages,tags,series,part_no,seo_title,seo_description,reviewed,status,published_at) VALUES ('lid-wont-fit','What is my toddler learning when a lid won''t fit?','A lid that keeps lifting gives you a chance to see what your child tries, and how much help they need.','<h2>A familiar moment</h2>
<p>Your toddler wants to close a box. One corner of the lid keeps lifting. They press it, turn the box, and then push it towards you.</p>
<p>Your hand may already be reaching out before you notice what they have tried.</p>
<h2>One thing to try</h2>
<p>Next time, give them a little more time. Then, when they push the box towards you, ask: "Shall I hold the box while you turn the lid?" Offer help with one part only, and let them do the rest. If they need it, show one move, and then give them the next turn.</p>
<p>Two large, light containers with matching lids are enough to practise with.</p>
<h2>What to notice</h2>
<p>When they try again, watch their hands. Do they turn the lid sooner, press a different corner, or hold the box in a new way? Do they ask for help more clearly?</p>
<p>You can say what you saw: "You held the box with one hand and turned the lid with the other." It gives them words for something they have just worked out.</p>
<h2>Further reading</h2>
<ul>
<li>Navchetana: early stimulation, birth to three</li>
<li>NAEYC: observing children in familiar activities</li>
</ul>
<p><em>Sources to be confirmed by Tripta.</em></p>
',NULL,'Tripta Tarunesh','thinking-and-problem-solving','1-to-2,2-to-3','Toddlers,Problem-solving,Helping',NULL,NULL,NULL,NULL,1,'published','2026-11-04');
INSERT IGNORE INTO articles (slug,title,excerpt,body_html,cover_image,author,ability,ages,tags,series,part_no,seo_title,seo_description,reviewed,status,published_at) VALUES ('helping-at-home','What does my child learn when they help set the table?','Helping can look slow and messy. It is also one of the best ways a young child learns that they belong.','<h2>A familiar moment</h2>
<p>You are about to set the table. Your child comes over and reaches for the cups. You could do it in half the time. But they want a part in it.</p>
<h2>One thing to try</h2>
<p>Give your child one small job that sits inside the routine: carry one unbreakable cup, choose where the spoon goes, or wipe one spot. Let them finish it their own way, even if the cup ends up in the wrong place.</p>
<p>Then say what they did: "You put every cup on the table."</p>
<h2>What to notice</h2>
<p>Do they copy what you do, add a step of their own, or look to you to check? Each tells you something different. Copying shows what they are watching. Adding a step shows they have an idea. Checking shows they care how it is received.</p>
<p>Over a few days, notice what job they ask for again.</p>
<h2>Further reading</h2>
<ul>
<li>NCF for the Foundational Stage (NCERT, 2022): children''s participation in daily routines</li>
<li>Navchetana: birth to three</li>
</ul>
<p><em>Sources to be confirmed by Tripta.</em></p>
',NULL,'Tripta Tarunesh','relationships-and-participation','2-to-3','Toddlers,Routines,Belonging',NULL,NULL,NULL,NULL,1,'published','2026-11-05');
INSERT IGNORE INTO articles (slug,title,excerpt,body_html,cover_image,author,ability,ages,tags,series,part_no,seo_title,seo_description,reviewed,status,published_at) VALUES ('joining-group-play','Why does my child join games at home but hang back at school?','Watching from the edge is not the same as being left out. It is often how a child decides whether, and how, to join.','<h2>A familiar moment</h2>
<p>At home your child is the first to start a game. At school, a teacher tells you they stand at the edge and watch. You wonder if something is wrong.</p>
<p>Often nothing is. Many children need to see how a game works, who is in charge and what the rules are before they step in.</p>
<h2>One thing to try</h2>
<p>At a park or a gathering, stay close and say, in a few words, what the other children are doing: "They are filling the bucket." Then offer one small way in: "They might need someone to hold the other handle."</p>
<p>Let your child say yes, or keep watching a little longer. Both are fine.</p>
<h2>What to notice</h2>
<p>Does your child watch, copy a movement, carry a prop, or speak first? Watching closely is already a way of taking part.</p>
<p>If you can, share what helped with their teacher, so the same way in can be offered at school. This is also something I look for when I observe classrooms.</p>
<h2>Further reading</h2>
<ul>
<li>NAEYC: supporting children''s entry into play</li>
<li>NCF for the Foundational Stage (NCERT, 2022)</li>
</ul>
<p><em>Sources to be confirmed by Tripta.</em></p>
',NULL,'Tripta Tarunesh','relationships-and-participation','3-to-4,4-to-5','Preschool,Play,Belonging',NULL,NULL,NULL,NULL,1,'published','2026-11-06');
INSERT IGNORE INTO articles (slug,title,excerpt,body_html,cover_image,author,ability,ages,tags,series,part_no,seo_title,seo_description,reviewed,status,published_at) VALUES ('after-the-tower-falls','What does a child do after their block tower falls?','Some children rebuild at once. Others stop, look, or ask for help. What do you notice about their next move?','<h2>A familiar moment</h2>
<p>Your child has been building a tall tower for a while. It leans, wobbles and falls. For a moment, nobody moves.</p>
<p>What happens in the next few seconds tells you a great deal.</p>
<h2>One thing to try</h2>
<p>Before they start, ask: "What will you make first?" If the tower falls, wait. Do not rush to rebuild it for them. Then ask: "What would you like to try next?" Give them the choice of whether to rebuild, change something, or do something else.</p>
<h2>What to notice</h2>
<p>Do they rebuild exactly the same way, change one piece, or ask for a different block? Each of these is a plan changing, even if the child does not say so.</p>
<p>If you can, take a photo of the tower before it falls. Looking at it together later gives your child words for what they were planning.</p>
<h2>Further reading</h2>
<ul>
<li>NAEYC: documenting children''s play</li>
<li>Project Zero (Harvard Graduate School of Education): Making Learning Visible</li>
</ul>
<p><em>Sources to be confirmed by Tripta.</em></p>
',NULL,'Tripta Tarunesh','attention-and-persistence','4-to-5','Preschool,Persistence,Blocks',NULL,NULL,NULL,NULL,1,'published','2026-11-07');
INSERT IGNORE INTO articles (slug,title,excerpt,body_html,cover_image,author,ability,ages,tags,series,part_no,seo_title,seo_description,reviewed,status,published_at) VALUES ('playing-shop','What is my child learning while playing shop?','A pretend shop gives children a shared problem. How will everyone know whose turn it is?','<h2>A familiar moment</h2>
<p>Three children have set up a shop with a few boxes and some leaves for money. One is the shopkeeper. Two want to buy. Both reach the counter at once.</p>
<h2>One thing to try</h2>
<p>Stay nearby and wait. If the children get stuck, ask a question rather than giving the answer: "How will the shopkeeper know whose turn it is?" Let them decide, even if their rule is different from the one you would have chosen.</p>
<h2>What to notice</h2>
<p>Do they make a line, take turns by age, or let the shopkeeper choose? Do they need adult help to agree, or do they sort it out between themselves? Do they count, give change or use words like "next" and "my turn"?</p>
<p>A small shop is full of language, number and negotiation, and children are practising all three at once.</p>
<h2>Further reading</h2>
<ul>
<li>NCF for the Foundational Stage (NCERT, 2022): play-based learning</li>
<li>Project Zero (Harvard Graduate School of Education): Look, Listen, Interpret and Document</li>
</ul>
<p><em>Sources to be confirmed by Tripta.</em></p>
',NULL,'Tripta Tarunesh','relationships-and-participation','4-to-5,5-to-6','Preschool,Pretend play,Turn-taking',NULL,NULL,NULL,NULL,1,'published','2026-11-08');
INSERT IGNORE INTO articles (slug,title,excerpt,body_html,cover_image,author,ability,ages,tags,series,part_no,seo_title,seo_description,reviewed,status,published_at) VALUES ('understanding-stories','How can I tell what my child understands when we read together?','Reading aloud is about more than words on a page. A few open questions show what a child is making of the story.','<h2>A familiar moment</h2>
<p>You have just finished a short story at bedtime. Your child says, "That was good," and you wonder what they took from it.</p>
<h2>One thing to try</h2>
<p>Ask, "What happened first?" Let your child answer in whatever way suits them: telling you, pointing at the pictures, or using a few toys. Then ask what one character might have been feeling, and why.</p>
<p>Use the language your family speaks most easily. Children usually make the best sense of a story in the language they think in.</p>
<h2>What to notice</h2>
<p>Do they keep the order of events? Do they add how someone felt? Do they ask a question of their own, or link the story to something at home?</p>
<p>Any of these tells you they are doing more than listening. They are making the story their own.</p>
<h2>Further reading</h2>
<ul>
<li>NCF for the Foundational Stage (NCERT, 2022): language and literacy</li>
<li>NAEYC: reading aloud and talking about stories</li>
</ul>
<p><em>Sources to be confirmed by Tripta.</em></p>
',NULL,'Tripta Tarunesh','communication-and-language','5-to-6','Stories,Reading together,Language',NULL,NULL,NULL,NULL,1,'published','2026-11-09');
INSERT IGNORE INTO articles (slug,title,excerpt,body_html,cover_image,author,ability,ages,tags,series,part_no,seo_title,seo_description,reviewed,status,published_at) VALUES ('see-maths-thinking','My child gets the answer. How can I see their thinking?','Two children can reach the same answer in different ways. Ask them to show you what they did.','<h2>A familiar moment</h2>
<p>You ask, "What is seven plus five?" and your child says "twelve" almost straight away. It is right. But you are not sure how they got there.</p>
<h2>One thing to try</h2>
<p>Say, "Show me how you got that." Put out a few counters or buttons, or hand them a pencil. Let them move things around or draw while they explain.</p>
<p>You are not testing them. You are curious.</p>
<h2>What to notice</h2>
<p>Do they count everything from one, count on from the bigger number, or use something they already know, such as "six plus six is twelve, so this is one less"? Two children can give the same correct answer and have worked in very different ways.</p>
<p>If you can, ask a second child, or someone else at home, to try a different way, and compare. Different ways are worth talking about.</p>
<h2>Further reading</h2>
<ul>
<li>NCF for the Foundational Stage (NCERT, 2022): early numeracy</li>
<li>Project Zero (Harvard Graduate School of Education): Making Thinking Visible</li>
</ul>
<p><em>Sources to be confirmed by Tripta.</em></p>
',NULL,'Tripta Tarunesh','early-reading-writing-and-maths','6-to-7,7-to-8','Maths,Thinking,Showing',NULL,NULL,NULL,NULL,1,'published','2026-11-10');
INSERT IGNORE INTO articles (slug,title,excerpt,body_html,cover_image,author,ability,ages,tags,series,part_no,seo_title,seo_description,reviewed,status,published_at) VALUES ('try-a-different-way','How children learn to try a different way','A baby turns a toy. A toddler turns a lid. A child regroups counters. What do you notice when they get another turn?','<h2>A baby, a toddler and a child</h2>
<p>A baby turns a toy over in their hands. A toddler turns a lid. A child moves two counters to show how they worked something out.</p>
<p>These look like very different moments. In each, a child is trying something, looking at what happened, and changing how they try. That is the heart of learning to try a different way.</p>
<h2>What the adult does</h2>
<p>In each case, the most useful thing an adult can do is the same: give another turn. Not a better method, not the answer, but another go.</p>
<p>When we hurry in, we often take away the very part that was teaching them.</p>
<h2>What to look for</h2>
<p>Across the years from birth to eight, the signs change but the pattern stays the same. A baby shifts their grip. A toddler turns the lid before pressing. A six-year-old says, "Wait, I''ll do it another way."</p>
<p>When you see a change between the first try and the second, you are watching a child learn.</p>
<h2>Where to begin</h2>
<p>Pick one moment this week when your child gets stuck. Wait. Offer help with one part. Give them another turn, and look at what changes.</p>
',NULL,'Tripta Tarunesh','thinking-and-problem-solving','birth-to-12-months,1-to-2,6-to-7,7-to-8','Feature,Birth to eight,Persistence',NULL,NULL,NULL,NULL,1,'published','2026-11-11');
INSERT IGNORE INTO events (slug,title,event_date,location,summary,body_html,cover_image,status,sort_order) VALUES ('bett-asia-2026','Bett Asia 2026','2026-09-23','Mandarin Oriental, Kuala Lumpur','Tripta spoke on the strategic impact of PlayXploration to an audience of 1,950+ educators, government representatives and education leaders.','<p>Tripta spoke on the strategic impact of PlayXploration at Bett Asia 2026 (23-24 September), and appeared at the Classroom Theatre alongside Lakshmi Annapurna Chintaluri, her partner and co-speaker at Educational Mentoring India. She also joined panels and roundtables.</p>
<p><em>TODO: confirm with Tripta. Add event photos from the admin panel.</em></p>
',NULL,'published',0);
INSERT IGNORE INTO events (slug,title,event_date,location,summary,body_html,cover_image,status,sort_order) VALUES ('educator-workshop','Educator workshop',NULL,NULL,'A full room of educators, and the conversations that carry on long after a session ends.','<p>Professional learning works best when teachers leave with something they can try the very next morning.</p>
','/photos/educators.webp','published',1);
INSERT INTO event_photos (event_id,image,caption,sort_order) SELECT id,'/photos/educators.webp','Educators together after the workshop',0 FROM events WHERE slug='educator-workshop' AND NOT EXISTS (SELECT 1 FROM event_photos x WHERE x.event_id = events.id AND x.image = '/photos/educators.webp');
INSERT INTO event_photos (event_id,image,caption,sort_order) SELECT id,'/photos/moment.webp','A warm thank-you at the close of the day',1 FROM events WHERE slug='educator-workshop' AND NOT EXISTS (SELECT 1 FROM event_photos x WHERE x.event_id = events.id AND x.image = '/photos/moment.webp');
INSERT INTO event_photos (event_id,image,caption,sort_order) SELECT id,'/photos/entrance.webp','Outside the venue',2 FROM events WHERE slug='educator-workshop' AND NOT EXISTS (SELECT 1 FROM event_photos x WHERE x.event_id = events.id AND x.image = '/photos/entrance.webp');
INSERT INTO event_photos (event_id,image,caption,sort_order) SELECT id,'/photos/campus.webp','On campus',3 FROM events WHERE slug='educator-workshop' AND NOT EXISTS (SELECT 1 FROM event_photos x WHERE x.event_id = events.id AND x.image = '/photos/campus.webp');
INSERT IGNORE INTO events (slug,title,event_date,location,summary,body_html,cover_image,status,sort_order) VALUES ('learning-centre-visit','Learning centre visit',NULL,NULL,'Walking the corridors and talking with the educators who make a learning centre work.','<p>The real picture of a school is never only in its documents. It is in the rooms, the routines and the way adults respond to children. Visits like this begin there.</p>
','/photos/leaders.webp','published',2);
INSERT INTO event_photos (event_id,image,caption,sort_order) SELECT id,'/photos/walkthrough.webp','Walking the centre with the team',0 FROM events WHERE slug='learning-centre-visit' AND NOT EXISTS (SELECT 1 FROM event_photos x WHERE x.event_id = events.id AND x.image = '/photos/walkthrough.webp');
INSERT INTO event_photos (event_id,image,caption,sort_order) SELECT id,'/photos/leaders.webp','A conversation with the centre''s leaders',1 FROM events WHERE slug='learning-centre-visit' AND NOT EXISTS (SELECT 1 FROM event_photos x WHERE x.event_id = events.id AND x.image = '/photos/leaders.webp');
INSERT INTO event_photos (event_id,image,caption,sort_order) SELECT id,'/photos/centre.webp','Between rooms',2 FROM events WHERE slug='learning-centre-visit' AND NOT EXISTS (SELECT 1 FROM event_photos x WHERE x.event_id = events.id AND x.image = '/photos/centre.webp');
INSERT INTO event_photos (event_id,image,caption,sort_order) SELECT id,'/photos/library.webp','Reflection and planning in the library',3 FROM events WHERE slug='learning-centre-visit' AND NOT EXISTS (SELECT 1 FROM event_photos x WHERE x.event_id = events.id AND x.image = '/photos/library.webp');
INSERT INTO faqs (question,answer,sort_order,is_active) SELECT 'Who do you work with?','School leaders who are serious about strengthening the Foundation Years: owners, principals, academic leaders, coordinators and teachers. I also write for families and educators through Foundation Years First.',1,1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'Who do you work with?');
INSERT INTO faqs (question,answer,sort_order,is_active) SELECT 'What does working with a school look like?','We start with the questions your team is already facing, look at what children actually experience across the day, agree a change you can put into practice, and plan how to see what happens next.',2,1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'What does working with a school look like?');
INSERT INTO faqs (question,answer,sort_order,is_active) SELECT 'What kind of support do you offer?','Curriculum design, teacher development, school audits, leadership mentoring, classroom observation, assessment frameworks, documentation practices, inclusion support and school improvement planning, aligned with NEP 2020, ECCE policy and NCF-FS.',3,1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'What kind of support do you offer?');
INSERT INTO faqs (question,answer,sort_order,is_active) SELECT 'What is PlayXploration?','PlayXploration is the initiative I founded to help schools reimagine play-based learning as one of the deepest ways children build school readiness. It makes visible executive function, emotional regulation, curiosity, persistence, collaboration, language and problem-solving.',4,1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'What is PlayXploration?');
INSERT INTO faqs (question,answer,sort_order,is_active) SELECT 'What is Foundation Years First?','It is an initiative of Educational Mentoring India, launched on 3 October 2026. It brings together child development, research, policy, pedagogy, family perspectives and classroom reality, with age guides and articles for families and educators.',5,1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'What is Foundation Years First?');
INSERT INTO faqs (question,answer,sort_order,is_active) SELECT 'Do you work outside India?','Yes. I have worked in Early Childhood Education across India and the Gulf, and I have designed curricula for 10 national and 2 international organisations.',6,1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'Do you work outside India?');
INSERT INTO faqs (question,answer,sort_order,is_active) SELECT 'Is the advice on this site medical advice?','No. The age guides and articles are about noticing and supporting everyday learning. If you are worried about a child''s development, please speak to a paediatrician or another qualified specialist.',7,1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'Is the advice on this site medical advice?');
INSERT INTO faqs (question,answer,sort_order,is_active) SELECT 'How do I get in touch?','Use the contact form and tell me about your school or event, the age group and what you would like to work on.',8,1 FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question = 'How do I get in touch?');
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/campus-800.webp','campus-800.webp','/photos/campus-800.webp','image/webp',125968);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/campus.webp','campus.webp','/photos/campus.webp','image/webp',499972);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/centre-800.webp','centre-800.webp','/photos/centre-800.webp','image/webp',98616);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/centre.webp','centre.webp','/photos/centre.webp','image/webp',269434);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/educators-800.webp','educators-800.webp','/photos/educators-800.webp','image/webp',103480);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/educators.webp','educators.webp','/photos/educators.webp','image/webp',338950);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/entrance-800.webp','entrance-800.webp','/photos/entrance-800.webp','image/webp',79610);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/entrance.webp','entrance.webp','/photos/entrance.webp','image/webp',253592);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/kid-age-0-800.webp','kid-age-0-800.webp','/photos/kid-age-0-800.webp','image/webp',66766);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/kid-age-0.webp','kid-age-0.webp','/photos/kid-age-0.webp','image/webp',202596);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/kid-age-1-800.webp','kid-age-1-800.webp','/photos/kid-age-1-800.webp','image/webp',62654);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/kid-age-1.webp','kid-age-1.webp','/photos/kid-age-1.webp','image/webp',242018);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/kid-age-2-800.webp','kid-age-2-800.webp','/photos/kid-age-2-800.webp','image/webp',144190);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/kid-age-2.webp','kid-age-2.webp','/photos/kid-age-2.webp','image/webp',449896);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/kid-age-3-800.webp','kid-age-3-800.webp','/photos/kid-age-3-800.webp','image/webp',84128);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/kid-age-3.webp','kid-age-3.webp','/photos/kid-age-3.webp','image/webp',344776);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/kid-age-4-800.webp','kid-age-4-800.webp','/photos/kid-age-4-800.webp','image/webp',84238);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/kid-age-4.webp','kid-age-4.webp','/photos/kid-age-4.webp','image/webp',250936);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/kid-age-5-800.webp','kid-age-5-800.webp','/photos/kid-age-5-800.webp','image/webp',89942);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/kid-age-5.webp','kid-age-5.webp','/photos/kid-age-5.webp','image/webp',267718);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/kid-age-6-800.webp','kid-age-6-800.webp','/photos/kid-age-6-800.webp','image/webp',54746);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/kid-age-6.webp','kid-age-6.webp','/photos/kid-age-6.webp','image/webp',131552);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/kid-age-7-800.webp','kid-age-7-800.webp','/photos/kid-age-7-800.webp','image/webp',76352);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/kid-age-7.webp','kid-age-7.webp','/photos/kid-age-7.webp','image/webp',222480);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/kid-rug-800.webp','kid-rug-800.webp','/photos/kid-rug-800.webp','image/webp',52608);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/kid-rug.webp','kid-rug.webp','/photos/kid-rug.webp','image/webp',273244);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/kid-swing-800.webp','kid-swing-800.webp','/photos/kid-swing-800.webp','image/webp',118556);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/kid-swing.webp','kid-swing.webp','/photos/kid-swing.webp','image/webp',467236);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/leaders-800.webp','leaders-800.webp','/photos/leaders-800.webp','image/webp',93098);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/leaders.webp','leaders.webp','/photos/leaders.webp','image/webp',249390);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/library-800.webp','library-800.webp','/photos/library-800.webp','image/webp',79314);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/library.webp','library.webp','/photos/library.webp','image/webp',207500);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/moment-800.webp','moment-800.webp','/photos/moment-800.webp','image/webp',66304);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/moment.webp','moment.webp','/photos/moment.webp','image/webp',221158);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/walkthrough-800.webp','walkthrough-800.webp','/photos/walkthrough-800.webp','image/webp',101046);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('photos/walkthrough.webp','walkthrough.webp','/photos/walkthrough.webp','image/webp',267280);
INSERT IGNORE INTO media (filename,original,url,mime,size_bytes) VALUES ('uploads/tripta.png','tripta.png','/uploads/tripta.png','image/png',218726);
