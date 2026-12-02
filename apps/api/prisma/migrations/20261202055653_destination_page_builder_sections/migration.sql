-- AlterTable
ALTER TABLE "destinations" ADD COLUMN     "pageSections" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "showRecommendedDuration" BOOLEAN NOT NULL DEFAULT true;

-- Backfill pageSections from existing seeded attractions and travelTips without altering legacy columns
UPDATE "destinations" d
SET "pageSections" = (
  COALESCE(
    (
      SELECT jsonb_build_array(
        jsonb_build_object(
          'id', 'sec-attractions-' || d."id",
          'sectionType', 'attractions',
          'title', 'Featured Sightseeing & Attractions',
          'subtitle', 'What might your journey include?',
          'showSubtitle', true,
          'description', '',
          'imageId', NULL,
          'layout', 'grid',
          'visible', true,
          'order', 1,
          'items', (
            SELECT COALESCE(
              jsonb_agg(
                jsonb_build_object(
                  'id', COALESCE(elem->>'id', 'att-' || ord::text),
                  'title', COALESCE(elem->>'name', ''),
                  'description', COALESCE(elem->>'description', ''),
                  'imageId', NULL,
                  'location', '',
                  'websiteUrl', '',
                  'category', '',
                  'startDate', '',
                  'endDate', '',
                  'timing', '',
                  'visible', true,
                  'fieldVisibility', jsonb_build_object(
                    'location', true,
                    'websiteUrl', true,
                    'category', true
                  ),
                  'customFields', '[]'::jsonb
                )
              ),
              '[]'::jsonb
            )
            FROM jsonb_array_elements(d."attractions"::jsonb) WITH ORDINALITY AS t(elem, ord)
          )
        )
      )
      WHERE jsonb_typeof(d."attractions"::jsonb) = 'array' AND jsonb_array_length(d."attractions"::jsonb) > 0
    ),
    '[]'::jsonb
  )
  ||
  COALESCE(
    (
      SELECT jsonb_build_array(
        jsonb_build_object(
          'id', 'sec-tips-' || d."id",
          'sectionType', 'travel_tips',
          'title', 'Travel Tips & Practical Advice',
          'subtitle', 'Helpful notes before you go',
          'showSubtitle', true,
          'description', '',
          'imageId', NULL,
          'layout', 'list',
          'visible', true,
          'order', 2,
          'items', (
            SELECT COALESCE(
              jsonb_agg(
                jsonb_build_object(
                  'id', COALESCE(elem->>'id', 'tip-' || ord::text),
                  'title', COALESCE(elem->>'text', ''),
                  'description', '',
                  'imageId', NULL,
                  'location', '',
                  'websiteUrl', '',
                  'category', '',
                  'startDate', '',
                  'endDate', '',
                  'timing', '',
                  'visible', true,
                  'fieldVisibility', jsonb_build_object(
                    'location', true,
                    'category', true,
                    'timing', true,
                    'websiteUrl', true
                  ),
                  'customFields', '[]'::jsonb
                )
              ),
              '[]'::jsonb
            )
            FROM jsonb_array_elements(d."travelTips"::jsonb) WITH ORDINALITY AS t(elem, ord)
          )
        )
      )
      WHERE jsonb_typeof(d."travelTips"::jsonb) = 'array' AND jsonb_array_length(d."travelTips"::jsonb) > 0
    ),
    '[]'::jsonb
  )
);
