import { MigrationInterface, QueryRunner } from "typeorm";

// This migration runs AFTER AddSsoAuth1778540797822, which renamed FK/unique constraints
// on chore_completions to auto-generated names. The new names are referenced below.
export class AddHistorySnapshots1778551586168 implements MigrationInterface {
    name = 'AddHistorySnapshots1778551586168'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add snapshot columns
        await queryRunner.query(`ALTER TABLE "chore_completions" ADD "choreName" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "chore_completions" ADD "completerName" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "chore_completions" ADD "createdAt" TIMESTAMP NOT NULL DEFAULT now()`);

        // Best-effort backfill: populate snapshots for existing rows where chore/user still exist
        await queryRunner.query(`UPDATE "chore_completions" cc SET "choreName" = c.name, "completerName" = COALESCE(u."displayName", u.email) FROM "chores" c, "users" u WHERE cc."choreId" = c.id AND cc."userId" = u.id`);

        // Make choreId nullable so history survives chore deletion
        await queryRunner.query(`ALTER TABLE "chore_completions" ALTER COLUMN "choreId" DROP NOT NULL`);

        // Change choreId FK from CASCADE to SET NULL
        // AddSsoAuth renamed the FK to FK_9f57dafe8dbc12c0eab31c7782c
        await queryRunner.query(`ALTER TABLE "chore_completions" DROP CONSTRAINT "FK_9f57dafe8dbc12c0eab31c7782c"`);
        await queryRunner.query(`ALTER TABLE "chore_completions" ADD CONSTRAINT "FK_chore_completions_choreId_setnull" FOREIGN KEY ("choreId") REFERENCES "chores"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);

        // Replace unique constraint with partial index (allows NULL choreIds from deleted chores)
        // AddSsoAuth renamed the constraint to UQ_7f176587170c03bb702d5c090d3
        await queryRunner.query(`ALTER TABLE "chore_completions" DROP CONSTRAINT "UQ_7f176587170c03bb702d5c090d3"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_chore_completions_choreId_date" ON "chore_completions" ("choreId", date) WHERE "choreId" IS NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX IF EXISTS "public"."IDX_chore_completions_choreId_date"`);
        await queryRunner.query(`ALTER TABLE "chore_completions" DROP CONSTRAINT "FK_chore_completions_choreId_setnull"`);
        await queryRunner.query(`ALTER TABLE "chore_completions" ADD CONSTRAINT "FK_9f57dafe8dbc12c0eab31c7782c" FOREIGN KEY ("choreId") REFERENCES "chores"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "chore_completions" ADD CONSTRAINT "UQ_7f176587170c03bb702d5c090d3" UNIQUE ("choreId", "date")`);
        await queryRunner.query(`ALTER TABLE "chore_completions" ALTER COLUMN "choreId" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "chore_completions" DROP COLUMN "createdAt"`);
        await queryRunner.query(`ALTER TABLE "chore_completions" DROP COLUMN "completerName"`);
        await queryRunner.query(`ALTER TABLE "chore_completions" DROP COLUMN "choreName"`);
    }
}
