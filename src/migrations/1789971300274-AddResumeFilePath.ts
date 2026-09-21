import { MigrationInterface, QueryRunner } from "typeorm";

export class AddResumeFilePath1789971300274 implements MigrationInterface {
    name = 'AddResumeFilePath1789971300274'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "resume" ADD "filePath" character varying NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "resume" DROP COLUMN "filePath"`);
    }

}
