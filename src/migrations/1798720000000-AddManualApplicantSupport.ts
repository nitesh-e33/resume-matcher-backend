import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddManualApplicantSupport1798720000000
  implements MigrationInterface
{
  name = 'AddManualApplicantSupport1798720000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "application" ALTER COLUMN "candidateId" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "application"
        ADD COLUMN IF NOT EXISTS "externalCandidateName" character varying,
        ADD COLUMN IF NOT EXISTS "externalCandidateEmail" character varying,
        ADD COLUMN IF NOT EXISTS "source" character varying NOT NULL DEFAULT 'portal'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "application"
        DROP COLUMN IF EXISTS "source",
        DROP COLUMN IF EXISTS "externalCandidateEmail",
        DROP COLUMN IF EXISTS "externalCandidateName"`,
    );
  }
}
