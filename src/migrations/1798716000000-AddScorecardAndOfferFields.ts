import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddScorecardAndOfferFields1798716000000
  implements MigrationInterface
{
  name = 'AddScorecardAndOfferFields1798716000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "application"
        ADD COLUMN IF NOT EXISTS "scorecardTechnical" integer,
        ADD COLUMN IF NOT EXISTS "scorecardCommunication" integer,
        ADD COLUMN IF NOT EXISTS "scorecardProblemSolving" integer,
        ADD COLUMN IF NOT EXISTS "scorecardCultureFit" integer,
        ADD COLUMN IF NOT EXISTS "scorecardRecommendation" character varying,
        ADD COLUMN IF NOT EXISTS "scorecardNotes" text,
        ADD COLUMN IF NOT EXISTS "offerStatus" character varying,
        ADD COLUMN IF NOT EXISTS "offeredCtc" character varying,
        ADD COLUMN IF NOT EXISTS "joiningDate" character varying,
        ADD COLUMN IF NOT EXISTS "offerNotes" text`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "application"
        DROP COLUMN IF EXISTS "offerNotes",
        DROP COLUMN IF EXISTS "joiningDate",
        DROP COLUMN IF EXISTS "offeredCtc",
        DROP COLUMN IF EXISTS "offerStatus",
        DROP COLUMN IF EXISTS "scorecardNotes",
        DROP COLUMN IF EXISTS "scorecardRecommendation",
        DROP COLUMN IF EXISTS "scorecardCultureFit",
        DROP COLUMN IF EXISTS "scorecardProblemSolving",
        DROP COLUMN IF EXISTS "scorecardCommunication",
        DROP COLUMN IF EXISTS "scorecardTechnical"`,
    );
  }
}
