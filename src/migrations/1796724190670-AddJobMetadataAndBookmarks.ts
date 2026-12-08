import { MigrationInterface, QueryRunner } from "typeorm";

export class AddJobMetadataAndBookmarks1796724190670 implements MigrationInterface {
    name = 'AddJobMetadataAndBookmarks1796724190670'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "saved_job" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "userId" uuid, "jobDescriptionId" uuid, CONSTRAINT "UQ_f3827a4fb76844228fd55de0381" UNIQUE ("userId", "jobDescriptionId"), CONSTRAINT "PK_eec7a26a4f0a651ab3d63c2a4a6" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "job_description" ADD "location" character varying`);
        await queryRunner.query(`ALTER TABLE "job_description" ADD "workMode" character varying`);
        await queryRunner.query(`ALTER TABLE "job_description" ADD "employmentType" character varying`);
        await queryRunner.query(`ALTER TABLE "job_description" ADD "experienceLevel" character varying`);
        await queryRunner.query(`ALTER TABLE "job_description" ADD "salaryRange" character varying`);
        await queryRunner.query(`ALTER TABLE "job_description" ADD "isOpen" boolean NOT NULL DEFAULT true`);
        await queryRunner.query(`ALTER TABLE "saved_job" ADD CONSTRAINT "FK_65314280f947dd20a26faf013d2" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "saved_job" ADD CONSTRAINT "FK_dfe9524bdd9f563e4a9667e1d0f" FOREIGN KEY ("jobDescriptionId") REFERENCES "job_description"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "saved_job" DROP CONSTRAINT "FK_dfe9524bdd9f563e4a9667e1d0f"`);
        await queryRunner.query(`ALTER TABLE "saved_job" DROP CONSTRAINT "FK_65314280f947dd20a26faf013d2"`);
        await queryRunner.query(`ALTER TABLE "job_description" DROP COLUMN "isOpen"`);
        await queryRunner.query(`ALTER TABLE "job_description" DROP COLUMN "salaryRange"`);
        await queryRunner.query(`ALTER TABLE "job_description" DROP COLUMN "experienceLevel"`);
        await queryRunner.query(`ALTER TABLE "job_description" DROP COLUMN "employmentType"`);
        await queryRunner.query(`ALTER TABLE "job_description" DROP COLUMN "workMode"`);
        await queryRunner.query(`ALTER TABLE "job_description" DROP COLUMN "location"`);
        await queryRunner.query(`DROP TABLE "saved_job"`);
    }

}
