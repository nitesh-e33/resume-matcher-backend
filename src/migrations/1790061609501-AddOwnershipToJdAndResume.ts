import { MigrationInterface, QueryRunner } from "typeorm";

export class AddOwnershipToJdAndResume1790061609501 implements MigrationInterface {
    name = 'AddOwnershipToJdAndResume1790061609501'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "resume" ADD "candidateId" uuid`);
        await queryRunner.query(`ALTER TABLE "job_description" ADD "companyName" character varying`);
        await queryRunner.query(`ALTER TABLE "job_description" ADD "recruiterId" uuid`);
        await queryRunner.query(`ALTER TABLE "resume" ADD CONSTRAINT "FK_cc0af80f2cf175db6d9fd93ec0e" FOREIGN KEY ("candidateId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "job_description" ADD CONSTRAINT "FK_4dd9baaa29db86ce1f39652dd73" FOREIGN KEY ("recruiterId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "job_description" DROP CONSTRAINT "FK_4dd9baaa29db86ce1f39652dd73"`);
        await queryRunner.query(`ALTER TABLE "resume" DROP CONSTRAINT "FK_cc0af80f2cf175db6d9fd93ec0e"`);
        await queryRunner.query(`ALTER TABLE "job_description" DROP COLUMN "recruiterId"`);
        await queryRunner.query(`ALTER TABLE "job_description" DROP COLUMN "companyName"`);
        await queryRunner.query(`ALTER TABLE "resume" DROP COLUMN "candidateId"`);
    }

}
