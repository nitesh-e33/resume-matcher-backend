import { MigrationInterface, QueryRunner } from "typeorm";

export class AddOwnershipAndTimestamps1790061904006 implements MigrationInterface {
    name = 'AddOwnershipAndTimestamps1790061904006'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user" ADD "updatedAt" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "job_description" ADD "updatedAt" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "resume" ADD "updatedAt" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "match_result" ADD "updatedAt" TIMESTAMP NOT NULL DEFAULT now()`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "match_result" DROP COLUMN "updatedAt"`);
        await queryRunner.query(`ALTER TABLE "resume" DROP COLUMN "updatedAt"`);
        await queryRunner.query(`ALTER TABLE "job_description" DROP COLUMN "updatedAt"`);
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "updatedAt"`);
    }

}
