import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddResumeFileData1798094970407 implements MigrationInterface {
  name = 'AddResumeFileData1798094970407';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "resume" ADD "fileData" bytea`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "resume" DROP COLUMN "fileData"`);
  }
}
