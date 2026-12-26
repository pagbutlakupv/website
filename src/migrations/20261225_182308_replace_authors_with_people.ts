import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_articles_credits_role" AS ENUM('writer', 'editor', 'researcher', 'photographer', 'videographer', 'video-editor', 'presenter', 'illustrator', 'graphic-artist', 'layout-artist');
  CREATE TYPE "public"."enum__articles_v_version_credits_role" AS ENUM('writer', 'editor', 'researcher', 'photographer', 'videographer', 'video-editor', 'presenter', 'illustrator', 'graphic-artist', 'layout-artist');
  CREATE TYPE "public"."enum_people_specializations" AS ENUM('writing', 'editing', 'photography', 'videography', 'illustration', 'graphic-design', 'layout', 'research');
  CREATE TYPE "public"."enum_people_affiliation" AS ENUM('staff', 'contributor');
  CREATE TYPE "public"."enum_people_position" AS ENUM('editor-in-chief', 'associate-editor', 'managing-editor', 'news-editor', 'features-editor', 'opinion-editor', 'kultura-editor', 'multimedia-editor', 'creative-director', 'staff-writer', 'staff-photographer', 'staff-videographer', 'staff-artist', 'layout-artist');
  CREATE TYPE "public"."enum_multimedia_credits_role" AS ENUM('writer', 'editor', 'researcher', 'photographer', 'videographer', 'video-editor', 'presenter', 'illustrator', 'graphic-artist', 'layout-artist');
  CREATE TYPE "public"."enum__multimedia_v_version_credits_role" AS ENUM('writer', 'editor', 'researcher', 'photographer', 'videographer', 'video-editor', 'presenter', 'illustrator', 'graphic-artist', 'layout-artist');
  CREATE TYPE "public"."enum_issues_credits_role" AS ENUM('writer', 'editor', 'researcher', 'photographer', 'videographer', 'video-editor', 'presenter', 'illustrator', 'graphic-artist', 'layout-artist');
  CREATE TYPE "public"."enum__issues_v_version_credits_role" AS ENUM('writer', 'editor', 'researcher', 'photographer', 'videographer', 'video-editor', 'presenter', 'illustrator', 'graphic-artist', 'layout-artist');
  CREATE TYPE "public"."enum_search_credits_role" AS ENUM('writer', 'editor', 'researcher', 'photographer', 'videographer', 'video-editor', 'presenter', 'illustrator', 'graphic-artist', 'layout-artist');
  CREATE TABLE "articles_credits" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"person_id" integer,
  	"role" "enum_articles_credits_role"
  );
  
  CREATE TABLE "_articles_v_version_credits" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"person_id" integer,
  	"role" "enum__articles_v_version_credits_role",
  	"_uuid" varchar
  );
  
  CREATE TABLE "people_specializations" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_people_specializations",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "people" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"affiliation" "enum_people_affiliation" DEFAULT 'staff' NOT NULL,
  	"position" "enum_people_position",
  	"organization" varchar,
  	"is_active" boolean DEFAULT true,
  	"bio" varchar,
  	"avatar_id" integer,
  	"social_links_website" varchar,
  	"social_links_facebook" varchar,
  	"social_links_x" varchar,
  	"social_links_instagram" varchar,
  	"social_links_linkedin" varchar,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "multimedia_credits" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"person_id" integer,
  	"role" "enum_multimedia_credits_role"
  );
  
  CREATE TABLE "_multimedia_v_version_credits" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"person_id" integer,
  	"role" "enum__multimedia_v_version_credits_role",
  	"_uuid" varchar
  );
  
  CREATE TABLE "issues_credits" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"person_id" integer,
  	"role" "enum_issues_credits_role"
  );
  
  CREATE TABLE "_issues_v_version_credits" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"person_id" integer,
  	"role" "enum__issues_v_version_credits_role",
  	"_uuid" varchar
  );
  
  CREATE TABLE "search_credits" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"person_id" integer,
  	"role" "enum_search_credits_role" NOT NULL
  );
  
  ALTER TABLE "authors" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "authors" CASCADE;
  ALTER TABLE "articles_rels" DROP CONSTRAINT IF EXISTS "articles_rels_authors_fk";
  
  ALTER TABLE "_articles_v_rels" DROP CONSTRAINT IF EXISTS "_articles_v_rels_authors_fk";
  
  ALTER TABLE "users" DROP CONSTRAINT IF EXISTS "users_author_id_authors_id_fk";
  
  ALTER TABLE "search_rels" DROP CONSTRAINT IF EXISTS "search_rels_authors_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_authors_fk";
  
  DROP INDEX "articles_rels_authors_id_idx";
  DROP INDEX "_articles_v_rels_authors_id_idx";
  DROP INDEX "users_author_idx";
  DROP INDEX "search_rels_authors_id_idx";
  DROP INDEX "payload_locked_documents_rels_authors_id_idx";
  ALTER TABLE "users" ADD COLUMN "person_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "people_id" integer;
  ALTER TABLE "articles_credits" ADD CONSTRAINT "articles_credits_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "articles_credits" ADD CONSTRAINT "articles_credits_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_articles_v_version_credits" ADD CONSTRAINT "_articles_v_version_credits_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v_version_credits" ADD CONSTRAINT "_articles_v_version_credits_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_articles_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "people_specializations" ADD CONSTRAINT "people_specializations_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "people" ADD CONSTRAINT "people_avatar_id_media_id_fk" FOREIGN KEY ("avatar_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "multimedia_credits" ADD CONSTRAINT "multimedia_credits_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "multimedia_credits" ADD CONSTRAINT "multimedia_credits_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."multimedia"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_multimedia_v_version_credits" ADD CONSTRAINT "_multimedia_v_version_credits_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_multimedia_v_version_credits" ADD CONSTRAINT "_multimedia_v_version_credits_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_multimedia_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "issues_credits" ADD CONSTRAINT "issues_credits_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "issues_credits" ADD CONSTRAINT "issues_credits_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."issues"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_issues_v_version_credits" ADD CONSTRAINT "_issues_v_version_credits_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_issues_v_version_credits" ADD CONSTRAINT "_issues_v_version_credits_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_issues_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "search_credits" ADD CONSTRAINT "search_credits_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "search_credits" ADD CONSTRAINT "search_credits_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."search"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "articles_credits_order_idx" ON "articles_credits" USING btree ("_order");
  CREATE INDEX "articles_credits_parent_id_idx" ON "articles_credits" USING btree ("_parent_id");
  CREATE INDEX "articles_credits_person_idx" ON "articles_credits" USING btree ("person_id");
  CREATE INDEX "_articles_v_version_credits_order_idx" ON "_articles_v_version_credits" USING btree ("_order");
  CREATE INDEX "_articles_v_version_credits_parent_id_idx" ON "_articles_v_version_credits" USING btree ("_parent_id");
  CREATE INDEX "_articles_v_version_credits_person_idx" ON "_articles_v_version_credits" USING btree ("person_id");
  CREATE INDEX "people_specializations_order_idx" ON "people_specializations" USING btree ("order");
  CREATE INDEX "people_specializations_parent_idx" ON "people_specializations" USING btree ("parent_id");
  CREATE INDEX "people_avatar_idx" ON "people" USING btree ("avatar_id");
  CREATE UNIQUE INDEX "people_slug_idx" ON "people" USING btree ("slug");
  CREATE INDEX "people_updated_at_idx" ON "people" USING btree ("updated_at");
  CREATE INDEX "people_created_at_idx" ON "people" USING btree ("created_at");
  CREATE INDEX "multimedia_credits_order_idx" ON "multimedia_credits" USING btree ("_order");
  CREATE INDEX "multimedia_credits_parent_id_idx" ON "multimedia_credits" USING btree ("_parent_id");
  CREATE INDEX "multimedia_credits_person_idx" ON "multimedia_credits" USING btree ("person_id");
  CREATE INDEX "_multimedia_v_version_credits_order_idx" ON "_multimedia_v_version_credits" USING btree ("_order");
  CREATE INDEX "_multimedia_v_version_credits_parent_id_idx" ON "_multimedia_v_version_credits" USING btree ("_parent_id");
  CREATE INDEX "_multimedia_v_version_credits_person_idx" ON "_multimedia_v_version_credits" USING btree ("person_id");
  CREATE INDEX "issues_credits_order_idx" ON "issues_credits" USING btree ("_order");
  CREATE INDEX "issues_credits_parent_id_idx" ON "issues_credits" USING btree ("_parent_id");
  CREATE INDEX "issues_credits_person_idx" ON "issues_credits" USING btree ("person_id");
  CREATE INDEX "_issues_v_version_credits_order_idx" ON "_issues_v_version_credits" USING btree ("_order");
  CREATE INDEX "_issues_v_version_credits_parent_id_idx" ON "_issues_v_version_credits" USING btree ("_parent_id");
  CREATE INDEX "_issues_v_version_credits_person_idx" ON "_issues_v_version_credits" USING btree ("person_id");
  CREATE INDEX "search_credits_order_idx" ON "search_credits" USING btree ("_order");
  CREATE INDEX "search_credits_parent_id_idx" ON "search_credits" USING btree ("_parent_id");
  CREATE INDEX "search_credits_person_idx" ON "search_credits" USING btree ("person_id");
  ALTER TABLE "users" ADD CONSTRAINT "users_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_people_fk" FOREIGN KEY ("people_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "users_person_idx" ON "users" USING btree ("person_id");
  CREATE INDEX "payload_locked_documents_rels_people_id_idx" ON "payload_locked_documents_rels" USING btree ("people_id");
  ALTER TABLE "articles_rels" DROP COLUMN "authors_id";
  ALTER TABLE "_articles_v_rels" DROP COLUMN "authors_id";
  ALTER TABLE "users" DROP COLUMN "author_id";
  ALTER TABLE "search_rels" DROP COLUMN "authors_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "authors_id";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "authors" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"role" varchar NOT NULL,
  	"bio" varchar,
  	"avatar_id" integer,
  	"social_links_website" varchar,
  	"social_links_facebook" varchar,
  	"social_links_x" varchar,
  	"social_links_instagram" varchar,
  	"social_links_linkedin" varchar,
  	"generate_slug" boolean DEFAULT true,
  	"slug" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "articles_credits" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_articles_v_version_credits" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "people_specializations" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "people" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "multimedia_credits" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_multimedia_v_version_credits" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "issues_credits" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_issues_v_version_credits" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "search_credits" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "articles_credits" CASCADE;
  DROP TABLE "_articles_v_version_credits" CASCADE;
  DROP TABLE "people_specializations" CASCADE;
  DROP TABLE "people" CASCADE;
  DROP TABLE "multimedia_credits" CASCADE;
  DROP TABLE "_multimedia_v_version_credits" CASCADE;
  DROP TABLE "issues_credits" CASCADE;
  DROP TABLE "_issues_v_version_credits" CASCADE;
  DROP TABLE "search_credits" CASCADE;
  ALTER TABLE "users" DROP CONSTRAINT IF EXISTS "users_person_id_people_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_people_fk";
  
  DROP INDEX "users_person_idx";
  DROP INDEX "payload_locked_documents_rels_people_id_idx";
  ALTER TABLE "articles_rels" ADD COLUMN "authors_id" integer;
  ALTER TABLE "_articles_v_rels" ADD COLUMN "authors_id" integer;
  ALTER TABLE "users" ADD COLUMN "author_id" integer;
  ALTER TABLE "search_rels" ADD COLUMN "authors_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "authors_id" integer;
  ALTER TABLE "authors" ADD CONSTRAINT "authors_avatar_id_media_id_fk" FOREIGN KEY ("avatar_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "authors_avatar_idx" ON "authors" USING btree ("avatar_id");
  CREATE UNIQUE INDEX "authors_slug_idx" ON "authors" USING btree ("slug");
  CREATE INDEX "authors_updated_at_idx" ON "authors" USING btree ("updated_at");
  CREATE INDEX "authors_created_at_idx" ON "authors" USING btree ("created_at");
  ALTER TABLE "articles_rels" ADD CONSTRAINT "articles_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "public"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_articles_v_rels" ADD CONSTRAINT "_articles_v_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "public"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users" ADD CONSTRAINT "users_author_id_authors_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."authors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "search_rels" ADD CONSTRAINT "search_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "public"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "public"."authors"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "articles_rels_authors_id_idx" ON "articles_rels" USING btree ("authors_id");
  CREATE INDEX "_articles_v_rels_authors_id_idx" ON "_articles_v_rels" USING btree ("authors_id");
  CREATE INDEX "users_author_idx" ON "users" USING btree ("author_id");
  CREATE INDEX "search_rels_authors_id_idx" ON "search_rels" USING btree ("authors_id");
  CREATE INDEX "payload_locked_documents_rels_authors_id_idx" ON "payload_locked_documents_rels" USING btree ("authors_id");
  ALTER TABLE "users" DROP COLUMN "person_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "people_id";
  DROP TYPE "public"."enum_articles_credits_role";
  DROP TYPE "public"."enum__articles_v_version_credits_role";
  DROP TYPE "public"."enum_people_specializations";
  DROP TYPE "public"."enum_people_affiliation";
  DROP TYPE "public"."enum_people_position";
  DROP TYPE "public"."enum_multimedia_credits_role";
  DROP TYPE "public"."enum__multimedia_v_version_credits_role";
  DROP TYPE "public"."enum_issues_credits_role";
  DROP TYPE "public"."enum__issues_v_version_credits_role";
  DROP TYPE "public"."enum_search_credits_role";`)
}
