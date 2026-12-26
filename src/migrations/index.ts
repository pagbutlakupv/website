import * as migration_20260316_141145_initial from './20260316_141145_initial'
import * as migration_20260316_141257_rename_posts_to_articles from './20260316_141257_rename_posts_to_articles'
import * as migration_20260317_131609_add_article_section_field from './20260317_131609_add_article_section_field'
import * as migration_20260715_024628_add_authors from './20260715_024628_add_authors'
import * as migration_20260723_051537_add_search_published_at_and_reading_time_fields from './20260723_051537_add_search_published_at_and_reading_time_fields'
import * as migration_20260723_120033_add_articles_reading_time_field from './20260723_120033_add_articles_reading_time_field'
import * as migration_20260804_062947_add_media_prefix_field from './20260804_062947_add_media_prefix_field'
import * as migration_20260807_043333_rework_footer_nav_groups from './20260807_043333_rework_footer_nav_groups'
import * as migration_20260810_184715_add_multimedia_collection from './20260810_184715_add_multimedia_collection'
import * as migration_20260810_194922_add_search_section_field from './20260810_194922_add_search_section_field'
import * as migration_20260811_064548_restructure_multimedia_links from './20260811_064548_restructure_multimedia_links'
import * as migration_20260811_072800_add_related_multimedia from './20260811_072800_add_related_multimedia'
import * as migration_20260811_074014_add_multimedia_categories from './20260811_074014_add_multimedia_categories'
import * as migration_20260812_173450_add_issues_collection from './20260812_173450_add_issues_collection'
import * as migration_20260814_192113_add_user_roles_and_ownership from './20260814_192113_add_user_roles_and_ownership'
import * as migration_20260815_082758_add_invitations_collection from './20260815_082758_add_invitations_collection'
import * as migration_20260815_181223_add_centered_fields_and_footer_tiktok from './20260815_181223_add_centered_fields_and_footer_tiktok'
import * as migration_20261225_180501_upgrade_payload_3_97 from './20261225_180501_upgrade_payload_3_97'
import * as migration_20261225_182308_replace_authors_with_people from './20261225_182308_replace_authors_with_people'

export const migrations = [
  {
    up: migration_20260316_141145_initial.up,
    down: migration_20260316_141145_initial.down,
    name: '20260316_141145_initial',
  },
  {
    up: migration_20260316_141257_rename_posts_to_articles.up,
    down: migration_20260316_141257_rename_posts_to_articles.down,
    name: '20260316_141257_rename_posts_to_articles',
  },
  {
    up: migration_20260317_131609_add_article_section_field.up,
    down: migration_20260317_131609_add_article_section_field.down,
    name: '20260317_131609_add_article_section_field',
  },
  {
    up: migration_20260715_024628_add_authors.up,
    down: migration_20260715_024628_add_authors.down,
    name: '20260715_024628_add_authors',
  },
  {
    up: migration_20260723_051537_add_search_published_at_and_reading_time_fields.up,
    down: migration_20260723_051537_add_search_published_at_and_reading_time_fields.down,
    name: '20260723_051537_add_search_published_at_and_reading_time_fields',
  },
  {
    up: migration_20260723_120033_add_articles_reading_time_field.up,
    down: migration_20260723_120033_add_articles_reading_time_field.down,
    name: '20260723_120033_add_articles_reading_time_field',
  },
  {
    up: migration_20260804_062947_add_media_prefix_field.up,
    down: migration_20260804_062947_add_media_prefix_field.down,
    name: '20260804_062947_add_media_prefix_field',
  },
  {
    up: migration_20260807_043333_rework_footer_nav_groups.up,
    down: migration_20260807_043333_rework_footer_nav_groups.down,
    name: '20260807_043333_rework_footer_nav_groups',
  },
  {
    up: migration_20260810_184715_add_multimedia_collection.up,
    down: migration_20260810_184715_add_multimedia_collection.down,
    name: '20260810_184715_add_multimedia_collection',
  },
  {
    up: migration_20260810_194922_add_search_section_field.up,
    down: migration_20260810_194922_add_search_section_field.down,
    name: '20260810_194922_add_search_section_field',
  },
  {
    up: migration_20260811_064548_restructure_multimedia_links.up,
    down: migration_20260811_064548_restructure_multimedia_links.down,
    name: '20260811_064548_restructure_multimedia_links',
  },
  {
    up: migration_20260811_072800_add_related_multimedia.up,
    down: migration_20260811_072800_add_related_multimedia.down,
    name: '20260811_072800_add_related_multimedia',
  },
  {
    up: migration_20260811_074014_add_multimedia_categories.up,
    down: migration_20260811_074014_add_multimedia_categories.down,
    name: '20260811_074014_add_multimedia_categories',
  },
  {
    up: migration_20260812_173450_add_issues_collection.up,
    down: migration_20260812_173450_add_issues_collection.down,
    name: '20260812_173450_add_issues_collection',
  },
  {
    up: migration_20260814_192113_add_user_roles_and_ownership.up,
    down: migration_20260814_192113_add_user_roles_and_ownership.down,
    name: '20260814_192113_add_user_roles_and_ownership',
  },
  {
    up: migration_20260815_082758_add_invitations_collection.up,
    down: migration_20260815_082758_add_invitations_collection.down,
    name: '20260815_082758_add_invitations_collection',
  },
  {
    up: migration_20260815_181223_add_centered_fields_and_footer_tiktok.up,
    down: migration_20260815_181223_add_centered_fields_and_footer_tiktok.down,
    name: '20260815_181223_add_centered_fields_and_footer_tiktok',
  },
  {
    up: migration_20261225_180501_upgrade_payload_3_97.up,
    down: migration_20261225_180501_upgrade_payload_3_97.down,
    name: '20261225_180501_upgrade_payload_3_97',
  },
  {
    up: migration_20261225_182308_replace_authors_with_people.up,
    down: migration_20261225_182308_replace_authors_with_people.down,
    name: '20261225_182308_replace_authors_with_people',
  },
]
