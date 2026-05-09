import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddChoreGroups1778287728395 implements MigrationInterface {
  name = 'AddChoreGroups1778287728395';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "groups" (
        "id"           uuid                  NOT NULL DEFAULT uuid_generate_v4(),
        "userId"       uuid                  NOT NULL,
        "name"         character varying(50) NOT NULL,
        "displayOrder" integer               NOT NULL DEFAULT 0,
        "createdAt"    TIMESTAMP             NOT NULL DEFAULT now(),
        "updatedAt"    TIMESTAMP             NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_group_user_name" UNIQUE ("userId", "name"),
        CONSTRAINT "PK_groups" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      ALTER TABLE "groups"
        ADD CONSTRAINT "FK_groups_userId"
        FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "chores"
        ADD COLUMN "groupId" uuid NULL
    `);
    await queryRunner.query(`
      ALTER TABLE "chores"
        ADD CONSTRAINT "FK_chores_groupId"
        FOREIGN KEY ("groupId") REFERENCES "groups"("id") ON DELETE SET NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "chores" DROP CONSTRAINT "FK_chores_groupId"`,
    );
    await queryRunner.query(`ALTER TABLE "chores" DROP COLUMN "groupId"`);
    await queryRunner.query(
      `ALTER TABLE "groups" DROP CONSTRAINT "FK_groups_userId"`,
    );
    await queryRunner.query(`DROP TABLE "groups"`);
  }
}
