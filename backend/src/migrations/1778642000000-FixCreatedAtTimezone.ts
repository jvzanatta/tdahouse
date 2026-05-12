import { MigrationInterface, QueryRunner } from "typeorm";

// Corrects the createdAt column type from TIMESTAMP (timezone-naive) to
// TIMESTAMP WITH TIME ZONE, as specified in data-model.md.
export class FixCreatedAtTimezone1778642000000 implements MigrationInterface {
    name = 'FixCreatedAtTimezone1778642000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "chore_completions" ALTER COLUMN "createdAt" TYPE TIMESTAMP WITH TIME ZONE USING "createdAt" AT TIME ZONE 'UTC'`
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(
            `ALTER TABLE "chore_completions" ALTER COLUMN "createdAt" TYPE TIMESTAMP WITHOUT TIME ZONE USING "createdAt" AT TIME ZONE 'UTC'`
        );
    }
}
