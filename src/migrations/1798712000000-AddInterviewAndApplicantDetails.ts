import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddInterviewAndApplicantDetails1798712000000
  implements MigrationInterface
{
  name = 'AddInterviewAndApplicantDetails1798712000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "application"
        ADD COLUMN IF NOT EXISTS "phone" character varying,
        ADD COLUMN IF NOT EXISTS "noticePeriod" character varying,
        ADD COLUMN IF NOT EXISTS "currentCtc" character varying,
        ADD COLUMN IF NOT EXISTS "expectedCtc" character varying,
        ADD COLUMN IF NOT EXISTS "portfolioUrl" character varying,
        ADD COLUMN IF NOT EXISTS "interviewScheduledAt" TIMESTAMP WITH TIME ZONE,
        ADD COLUMN IF NOT EXISTS "interviewDurationMinutes" integer,
        ADD COLUMN IF NOT EXISTS "interviewMode" character varying,
        ADD COLUMN IF NOT EXISTS "interviewMeetingLink" character varying,
        ADD COLUMN IF NOT EXISTS "interviewerName" character varying,
        ADD COLUMN IF NOT EXISTS "interviewInstructions" text`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "application"
        DROP COLUMN IF EXISTS "interviewInstructions",
        DROP COLUMN IF EXISTS "interviewerName",
        DROP COLUMN IF EXISTS "interviewMeetingLink",
        DROP COLUMN IF EXISTS "interviewMode",
        DROP COLUMN IF EXISTS "interviewDurationMinutes",
        DROP COLUMN IF EXISTS "interviewScheduledAt",
        DROP COLUMN IF EXISTS "portfolioUrl",
        DROP COLUMN IF EXISTS "expectedCtc",
        DROP COLUMN IF EXISTS "currentCtc",
        DROP COLUMN IF EXISTS "noticePeriod",
        DROP COLUMN IF EXISTS "phone"`,
    );
  }
}
