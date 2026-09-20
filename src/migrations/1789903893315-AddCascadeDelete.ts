import { MigrationInterface, QueryRunner } from "typeorm";

export class AddCascadeDelete1789903893315 implements MigrationInterface {
    name = 'AddCascadeDelete1789903893315'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "match_result" DROP CONSTRAINT "FK_6d269240dae37ae3f7f1e3f1df3"`);
        await queryRunner.query(`ALTER TABLE "match_result" DROP CONSTRAINT "FK_38310965684cfd25ca6cfec4d23"`);
        await queryRunner.query(`ALTER TABLE "match_result" ADD CONSTRAINT "FK_6d269240dae37ae3f7f1e3f1df3" FOREIGN KEY ("resumeId") REFERENCES "resume"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "match_result" ADD CONSTRAINT "FK_38310965684cfd25ca6cfec4d23" FOREIGN KEY ("jobDescriptionId") REFERENCES "job_description"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "match_result" DROP CONSTRAINT "FK_38310965684cfd25ca6cfec4d23"`);
        await queryRunner.query(`ALTER TABLE "match_result" DROP CONSTRAINT "FK_6d269240dae37ae3f7f1e3f1df3"`);
        await queryRunner.query(`ALTER TABLE "match_result" ADD CONSTRAINT "FK_38310965684cfd25ca6cfec4d23" FOREIGN KEY ("jobDescriptionId") REFERENCES "job_description"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "match_result" ADD CONSTRAINT "FK_6d269240dae37ae3f7f1e3f1df3" FOREIGN KEY ("resumeId") REFERENCES "resume"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
