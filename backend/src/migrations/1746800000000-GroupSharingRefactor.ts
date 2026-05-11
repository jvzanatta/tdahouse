import { MigrationInterface, QueryRunner } from 'typeorm';

export class GroupSharingRefactor1746800000000 implements MigrationInterface {
  name = 'GroupSharingRefactor1746800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Add creatorId column (nullable initially so we can populate it)
    await queryRunner.query(`
      ALTER TABLE "groups"
        ADD COLUMN "creatorId" uuid NULL
    `);

    // 2. Copy existing userId values into creatorId
    await queryRunner.query(`
      UPDATE "groups" SET "creatorId" = "userId"
    `);

    // 3. Set NOT NULL now that all rows are populated
    await queryRunner.query(`
      ALTER TABLE "groups"
        ALTER COLUMN "creatorId" SET NOT NULL
    `);

    // 4. Add FK for creatorId
    await queryRunner.query(`
      ALTER TABLE "groups"
        ADD CONSTRAINT "FK_groups_creatorId"
        FOREIGN KEY ("creatorId") REFERENCES "users"("id") ON DELETE CASCADE
    `);

    // 5. Drop old FK and userId column
    await queryRunner.query(`
      ALTER TABLE "groups"
        DROP CONSTRAINT "FK_groups_userId"
    `);
    await queryRunner.query(`
      ALTER TABLE "groups"
        DROP COLUMN "userId"
    `);

    // 6. Recreate unique constraint on (creatorId, name)
    // try {
    //   await queryRunner.query(`
    //   ALTER TABLE "groups"
    //     DROP CONSTRAINT "UQ_group_user_name"
    // `);
    // } catch (error) {
    //   console.warn(
    //     'Expected error dropping old unique constraint (if it exists):',
    //     error,
    //   );
    // }
    await queryRunner.query(`
      ALTER TABLE "groups"
        ADD CONSTRAINT "UQ_group_creator_name" UNIQUE ("creatorId", "name")
    `);

    // 7. Create user_group join table
    await queryRunner.query(`
      CREATE TYPE "user_group_role_enum" AS ENUM ('owner', 'member')
    `);
    await queryRunner.query(`
      CREATE TABLE "user_group" (
        "id"       uuid                      NOT NULL DEFAULT uuid_generate_v4(),
        "userId"   uuid                      NOT NULL,
        "groupId"  uuid                      NOT NULL,
        "role"     "user_group_role_enum"    NOT NULL DEFAULT 'member',
        "joinedAt" TIMESTAMP                 NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_user_group_userId_groupId" UNIQUE ("userId", "groupId"),
        CONSTRAINT "PK_user_group" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_user_group_groupId" ON "user_group" ("groupId")
    `);
    await queryRunner.query(`
      ALTER TABLE "user_group"
        ADD CONSTRAINT "FK_user_group_userId"
        FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE
    `);
    await queryRunner.query(`
      ALTER TABLE "user_group"
        ADD CONSTRAINT "FK_user_group_groupId"
        FOREIGN KEY ("groupId") REFERENCES "groups"("id") ON DELETE CASCADE
    `);

    // 8. Seed user_group: insert owner rows from existing groups
    await queryRunner.query(`
      INSERT INTO "user_group" (id, "userId", "groupId", role, "joinedAt")
      SELECT uuid_generate_v4(), g."creatorId", g.id, 'owner', g."createdAt"
      FROM "groups" g
    `);

    // 9. Create group_invitations table
    await queryRunner.query(`
      CREATE TYPE "group_invitations_status_enum" AS ENUM ('pending', 'accepted', 'cancelled', 'expired')
    `);
    await queryRunner.query(`
      CREATE TABLE "group_invitations" (
        "id"              uuid                               NOT NULL DEFAULT uuid_generate_v4(),
        "groupId"         uuid                               NOT NULL,
        "invitedByUserId" uuid                               NOT NULL,
        "email"           character varying(255)             NOT NULL,
        "tokenHash"       character varying(64)              NOT NULL,
        "status"          "group_invitations_status_enum"    NOT NULL DEFAULT 'pending',
        "expiresAt"       TIMESTAMP                          NOT NULL,
        "createdAt"       TIMESTAMP                          NOT NULL DEFAULT now(),
        "updatedAt"       TIMESTAMP                          NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_group_invitations_tokenHash" UNIQUE ("tokenHash"),
        CONSTRAINT "PK_group_invitations" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_group_invitations_email_status"
        ON "group_invitations" ("email", "status")
    `);
    await queryRunner.query(`
      ALTER TABLE "group_invitations"
        ADD CONSTRAINT "FK_group_invitations_groupId"
        FOREIGN KEY ("groupId") REFERENCES "groups"("id") ON DELETE CASCADE
    `);
    await queryRunner.query(`
      ALTER TABLE "group_invitations"
        ADD CONSTRAINT "FK_group_invitations_invitedByUserId"
        FOREIGN KEY ("invitedByUserId") REFERENCES "users"("id") ON DELETE CASCADE
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "group_invitations" DROP CONSTRAINT "FK_group_invitations_invitedByUserId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "group_invitations" DROP CONSTRAINT "FK_group_invitations_groupId"`,
    );
    await queryRunner.query(`DROP INDEX "IDX_group_invitations_email_status"`);
    await queryRunner.query(`DROP TABLE "group_invitations"`);
    await queryRunner.query(`DROP TYPE "group_invitations_status_enum"`);

    await queryRunner.query(
      `ALTER TABLE "user_group" DROP CONSTRAINT "FK_user_group_groupId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_group" DROP CONSTRAINT "FK_user_group_userId"`,
    );
    await queryRunner.query(`DROP INDEX "IDX_user_group_groupId"`);
    await queryRunner.query(`DROP TABLE "user_group"`);
    await queryRunner.query(`DROP TYPE "user_group_role_enum"`);

    await queryRunner.query(
      `ALTER TABLE "groups" DROP CONSTRAINT "UQ_group_creator_name"`,
    );
    await queryRunner.query(
      `ALTER TABLE "groups" ADD COLUMN "userId" uuid NULL`,
    );
    await queryRunner.query(`UPDATE "groups" SET "userId" = "creatorId"`);
    await queryRunner.query(
      `ALTER TABLE "groups" ALTER COLUMN "userId" SET NOT NULL`,
    );
    await queryRunner.query(`
      ALTER TABLE "groups"
        ADD CONSTRAINT "FK_groups_userId"
        FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE
    `);
    await queryRunner.query(
      `ALTER TABLE "groups" ADD CONSTRAINT "UQ_group_user_name" UNIQUE ("userId", "name")`,
    );
    await queryRunner.query(
      `ALTER TABLE "groups" DROP CONSTRAINT "FK_groups_creatorId"`,
    );
    await queryRunner.query(`ALTER TABLE "groups" DROP COLUMN "creatorId"`);
  }
}
