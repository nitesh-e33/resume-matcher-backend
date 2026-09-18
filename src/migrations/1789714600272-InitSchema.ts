import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitSchema1789714600272 implements MigrationInterface {
  name = 'InitSchema1789714600272';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "resume" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "originalFilename" character varying NOT NULL, "extractedText" text NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_7ff05ea7599e13fac01ac812e48" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "job_description" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "title" character varying NOT NULL, "rawText" text NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_3c4ccbea6bde611d5ea3883f5bf" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "match_result" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "score" double precision NOT NULL, "reasoning" jsonb NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "resumeId" uuid, "jobDescriptionId" uuid, CONSTRAINT "PK_a4450d3f8956bd21c5c916ff273" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "match_result" ADD CONSTRAINT "FK_6d269240dae37ae3f7f1e3f1df3" FOREIGN KEY ("resumeId") REFERENCES "resume"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "match_result" ADD CONSTRAINT "FK_38310965684cfd25ca6cfec4d23" FOREIGN KEY ("jobDescriptionId") REFERENCES "job_description"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "match_result" DROP CONSTRAINT "FK_38310965684cfd25ca6cfec4d23"`,
    );
    await queryRunner.query(
      `ALTER TABLE "match_result" DROP CONSTRAINT "FK_6d269240dae37ae3f7f1e3f1df3"`,
    );
    await queryRunner.query(`DROP TABLE "match_result"`);
    await queryRunner.query(`DROP TABLE "job_description"`);
    await queryRunner.query(`DROP TABLE "resume"`);
  }
}
