import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitSchema1746619200000 implements MigrationInterface {
  name = 'InitSchema1746619200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."sort_preference_enum" AS ENUM('CREATION_ORDER', 'ALPHABETICAL')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."weekday_enum" AS ENUM('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY')`,
    );

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id"              uuid              NOT NULL DEFAULT uuid_generate_v4(),
        "email"           character varying NOT NULL,
        "passwordHash"    character varying NOT NULL,
        "sortPreference"  "public"."sort_preference_enum" NOT NULL DEFAULT 'CREATION_ORDER',
        "createdAt"       TIMESTAMP         NOT NULL DEFAULT now(),
        "updatedAt"       TIMESTAMP         NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "PK_users" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "chores" (
        "id"            uuid              NOT NULL DEFAULT uuid_generate_v4(),
        "userId"        uuid              NOT NULL,
        "name"          character varying(100) NOT NULL,
        "recurringDays" "public"."weekday_enum"[] NOT NULL,
        "createdAt"     TIMESTAMP         NOT NULL DEFAULT now(),
        "updatedAt"     TIMESTAMP         NOT NULL DEFAULT now(),
        CONSTRAINT "PK_chores" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      ALTER TABLE "chores"
        ADD CONSTRAINT "FK_chores_userId"
        FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE
    `);

    await queryRunner.query(`
      CREATE TABLE "chore_completions" (
        "id"         uuid      NOT NULL DEFAULT uuid_generate_v4(),
        "choreId"    uuid      NOT NULL,
        "userId"     uuid      NOT NULL,
        "date"       date      NOT NULL,
        "completed"  boolean   NOT NULL DEFAULT true,
        "recordedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_chore_completions_choreId_date" UNIQUE ("choreId", "date"),
        CONSTRAINT "PK_chore_completions" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      ALTER TABLE "chore_completions"
        ADD CONSTRAINT "FK_chore_completions_choreId"
        FOREIGN KEY ("choreId") REFERENCES "chores"("id") ON DELETE CASCADE
    `);
    await queryRunner.query(`
      ALTER TABLE "chore_completions"
        ADD CONSTRAINT "FK_chore_completions_userId"
        FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "chore_completions" DROP CONSTRAINT "FK_chore_completions_userId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_completions" DROP CONSTRAINT "FK_chore_completions_choreId"`,
    );
    await queryRunner.query(`DROP TABLE "chore_completions"`);
    await queryRunner.query(
      `ALTER TABLE "chores" DROP CONSTRAINT "FK_chores_userId"`,
    );
    await queryRunner.query(`DROP TABLE "chores"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "public"."weekday_enum"`);
    await queryRunner.query(`DROP TYPE "public"."sort_preference_enum"`);
  }
}
