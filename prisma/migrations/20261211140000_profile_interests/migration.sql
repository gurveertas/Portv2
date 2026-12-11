ALTER TABLE "Profile"
ADD COLUMN "interests" TEXT[] NOT NULL DEFAULT ARRAY['Backend engineering', 'AI', 'Music', 'Fitness', 'Reading']::TEXT[];
