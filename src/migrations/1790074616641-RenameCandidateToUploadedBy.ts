import { MigrationInterface, QueryRunner } from "typeorm";

export class RenameCandidateToUploadedBy1790074616641 implements MigrationInterface {
    name = 'RenameCandidateToUploadedBy1790074616641'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "resume" DROP CONSTRAINT "FK_cc0af80f2cf175db6d9fd93ec0e"`);
        await queryRunner.query(`ALTER TABLE "resume" DROP COLUMN "candidateId"`);
        await queryRunner.query(`CREATE TYPE "public"."resume_source_enum" AS ENUM('candidate_self', 'recruiter_sourced')`);
        await queryRunner.query(`ALTER TABLE "resume" ADD "source" "public"."resume_source_enum" NOT NULL DEFAULT 'candidate_self'`);
        await queryRunner.query(`ALTER TABLE "resume" ADD "uploadedById" uuid`);
        await queryRunner.query(`ALTER TABLE "resume" ADD CONSTRAINT "FK_71a295c2fc9d437ee1042ffcc49" FOREIGN KEY ("uploadedById") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "resume" DROP CONSTRAINT "FK_71a295c2fc9d437ee1042ffcc49"`);
        await queryRunner.query(`ALTER TABLE "resume" DROP COLUMN "uploadedById"`);
        await queryRunner.query(`ALTER TABLE "resume" DROP COLUMN "source"`);
        await queryRunner.query(`DROP TYPE "public"."resume_source_enum"`);
        await queryRunner.query(`ALTER TABLE "resume" ADD "candidateId" uuid`);
        await queryRunner.query(`ALTER TABLE "resume" ADD CONSTRAINT "FK_cc0af80f2cf175db6d9fd93ec0e" FOREIGN KEY ("candidateId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

}
