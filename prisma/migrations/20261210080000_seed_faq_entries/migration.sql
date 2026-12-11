INSERT INTO "Entry" ("id", "kind", "title", "subtitle", "description", "url", "position", "category", "demoVideoUrl", "featured", "technologies", "codeUrl", "color")
VALUES
  ('faq-project-types', 'FAQ', 'What kind of projects do you work on?', '', 'I enjoy building web applications and backend systems, especially where thoughtful APIs, data modeling, and clear user experiences come together.', '', 0, NULL, NULL, false, ARRAY[]::TEXT[], NULL, NULL),
  ('faq-technologies', 'FAQ', 'What technologies do you work with?', '', 'My current toolkit is listed in the tech stack above. I choose tools based on the needs of each project and keep learning as the work evolves.', '', 1, NULL, NULL, false, ARRAY[]::TEXT[], NULL, NULL),
  ('faq-existing-codebase', 'FAQ', 'Can you work with an existing codebase?', '', 'Yes. I can get familiar with an existing codebase, understand how its parts fit together, and help with features, fixes, or cleanup.', '', 2, NULL, NULL, false, ARRAY[]::TEXT[], NULL, NULL),
  ('faq-contact', 'FAQ', 'What is the best way to contact you?', '', 'Use the social links, email, or resume icon in the navigation to get in touch.', '', 3, NULL, NULL, false, ARRAY[]::TEXT[], NULL, NULL)
ON CONFLICT ("id") DO NOTHING;
