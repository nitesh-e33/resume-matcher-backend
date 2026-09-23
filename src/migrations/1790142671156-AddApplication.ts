import { MigrationInterface, QueryRunner } from "typeorm";

export class AddApplication1790142671156 implements MigrationInterface {
    name = 'AddApplication1790142671156'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."application_status_enum" AS ENUM('applied', 'shortlisted', 'interview', 'rejected', 'hired')`);
        await queryRunner.query(`CREATE TABLE "application" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "status" "public"."application_status_enum" NOT NULL DEFAULT 'applied', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "candidateId" uuid, "jobDescriptionId" uuid, "resumeId" uuid, "matchResultId" uuid, CONSTRAINT "UQ_dc2229a52b26b1c33b9ab52c8e1" UNIQUE ("candidateId", "jobDescriptionId"), CONSTRAINT "PK_569e0c3e863ebdf5f2408ee1670" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "application" ADD CONSTRAINT "FK_56bd5315980a6bcd995a54df8fe" FOREIGN KEY ("candidateId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "application" ADD CONSTRAINT "FK_8a1e899aa57ca63f203057da34a" FOREIGN KEY ("jobDescriptionId") REFERENCES "job_description"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "application" ADD CONSTRAINT "FK_d766061b6c7f8c34bccd454f4f8" FOREIGN KEY ("resumeId") REFERENCES "resume"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "application" ADD CONSTRAINT "FK_11d8a815de4895350578fb97a38" FOREIGN KEY ("matchResultId") REFERENCES "match_result"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "application" DROP CONSTRAINT "FK_11d8a815de4895350578fb97a38"`);
        await queryRunner.query(`ALTER TABLE "application" DROP CONSTRAINT "FK_d766061b6c7f8c34bccd454f4f8"`);
        await queryRunner.query(`ALTER TABLE "application" DROP CONSTRAINT "FK_8a1e899aa57ca63f203057da34a"`);
        await queryRunner.query(`ALTER TABLE "application" DROP CONSTRAINT "FK_56bd5315980a6bcd995a54df8fe"`);
        await queryRunner.query(`DROP TABLE "application"`);
        await queryRunner.query(`DROP TYPE "public"."application_status_enum"`);
    }

}
