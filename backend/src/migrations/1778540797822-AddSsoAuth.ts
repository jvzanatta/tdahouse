import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSsoAuth1778540797822 implements MigrationInterface {
    name = 'AddSsoAuth1778540797822'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "chore_completions" DROP CONSTRAINT "FK_chore_completions_choreId"`);
        await queryRunner.query(`ALTER TABLE "chore_completions" DROP CONSTRAINT "FK_chore_completions_userId"`);
        await queryRunner.query(`ALTER TABLE "user_group" DROP CONSTRAINT "FK_user_group_userId"`);
        await queryRunner.query(`ALTER TABLE "user_group" DROP CONSTRAINT "FK_user_group_groupId"`);
        await queryRunner.query(`ALTER TABLE "groups" DROP CONSTRAINT "FK_groups_creatorId"`);
        await queryRunner.query(`ALTER TABLE "chores" DROP CONSTRAINT "FK_chores_userId"`);
        await queryRunner.query(`ALTER TABLE "chores" DROP CONSTRAINT "FK_chores_groupId"`);
        await queryRunner.query(`ALTER TABLE "group_invitations" DROP CONSTRAINT "FK_group_invitations_groupId"`);
        await queryRunner.query(`ALTER TABLE "group_invitations" DROP CONSTRAINT "FK_group_invitations_invitedByUserId"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_user_group_groupId"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_group_invitations_email_status"`);
        await queryRunner.query(`ALTER TABLE "chore_completions" DROP CONSTRAINT "UQ_chore_completions_choreId_date"`);
        await queryRunner.query(`ALTER TABLE "user_group" DROP CONSTRAINT "UQ_user_group_userId_groupId"`);
        await queryRunner.query(`ALTER TABLE "groups" DROP CONSTRAINT "UQ_group_creator_name"`);
        await queryRunner.query(`CREATE TYPE "public"."users_authprovider_enum" AS ENUM('local', 'google', 'facebook', 'apple')`);
        await queryRunner.query(`ALTER TABLE "users" ADD "authProvider" "public"."users_authprovider_enum" NOT NULL DEFAULT 'local'`);
        await queryRunner.query(`ALTER TABLE "users" ADD "authProviderId" character varying`);
        await queryRunner.query(`ALTER TABLE "users" ADD "displayName" character varying`);
        await queryRunner.query(`ALTER TABLE "users" ADD "avatarUrl" character varying`);
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "passwordHash" DROP NOT NULL`);
        await queryRunner.query(`ALTER TYPE "public"."sort_preference_enum" RENAME TO "sort_preference_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."users_sortpreference_enum" AS ENUM('CREATION_ORDER', 'ALPHABETICAL')`);
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "sortPreference" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "sortPreference" TYPE "public"."users_sortpreference_enum" USING "sortPreference"::"text"::"public"."users_sortpreference_enum"`);
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "sortPreference" SET DEFAULT 'CREATION_ORDER'`);
        await queryRunner.query(`DROP TYPE "public"."sort_preference_enum_old"`);
        await queryRunner.query(`ALTER TYPE "public"."weekday_enum" RENAME TO "weekday_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."chores_recurringdays_enum" AS ENUM('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY')`);
        await queryRunner.query(`ALTER TABLE "chores" ALTER COLUMN "recurringDays" TYPE "public"."chores_recurringdays_enum"[] USING "recurringDays"::"text"::"public"."chores_recurringdays_enum"[]`);
        await queryRunner.query(`DROP TYPE "public"."weekday_enum_old"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_561c23e883cf9403ffc9782f5b" ON "users" ("authProvider", "authProviderId") WHERE "authProviderId" IS NOT NULL`);
        await queryRunner.query(`ALTER TABLE "chore_completions" ADD CONSTRAINT "UQ_7f176587170c03bb702d5c090d3" UNIQUE ("choreId", "date")`);
        await queryRunner.query(`ALTER TABLE "user_group" ADD CONSTRAINT "UQ_d9a1801971c4c66927d77560e73" UNIQUE ("userId", "groupId")`);
        await queryRunner.query(`ALTER TABLE "groups" ADD CONSTRAINT "UQ_42096158b097e8596884f4c5794" UNIQUE ("creatorId", "name")`);
        await queryRunner.query(`ALTER TABLE "chore_completions" ADD CONSTRAINT "FK_9f57dafe8dbc12c0eab31c7782c" FOREIGN KEY ("choreId") REFERENCES "chores"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "chore_completions" ADD CONSTRAINT "FK_589f0e960cadfc43b6cc5331fc4" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "user_group" ADD CONSTRAINT "FK_3d6b372788ab01be58853003c93" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "user_group" ADD CONSTRAINT "FK_31e541c93fdc0bb63cfde6549b7" FOREIGN KEY ("groupId") REFERENCES "groups"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "groups" ADD CONSTRAINT "FK_accb24ba8f4f213f33d08e2a20f" FOREIGN KEY ("creatorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "chores" ADD CONSTRAINT "FK_a8fd5d0ee560584dc59d9acde18" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "chores" ADD CONSTRAINT "FK_5800c2d82d2dbde85409354f2ed" FOREIGN KEY ("groupId") REFERENCES "groups"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "group_invitations" ADD CONSTRAINT "FK_ab934a07e81281d8da148ee641b" FOREIGN KEY ("groupId") REFERENCES "groups"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "group_invitations" ADD CONSTRAINT "FK_5744775a2e00bd587f5d2ba970f" FOREIGN KEY ("invitedByUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "group_invitations" DROP CONSTRAINT "FK_5744775a2e00bd587f5d2ba970f"`);
        await queryRunner.query(`ALTER TABLE "group_invitations" DROP CONSTRAINT "FK_ab934a07e81281d8da148ee641b"`);
        await queryRunner.query(`ALTER TABLE "chores" DROP CONSTRAINT "FK_5800c2d82d2dbde85409354f2ed"`);
        await queryRunner.query(`ALTER TABLE "chores" DROP CONSTRAINT "FK_a8fd5d0ee560584dc59d9acde18"`);
        await queryRunner.query(`ALTER TABLE "groups" DROP CONSTRAINT "FK_accb24ba8f4f213f33d08e2a20f"`);
        await queryRunner.query(`ALTER TABLE "user_group" DROP CONSTRAINT "FK_31e541c93fdc0bb63cfde6549b7"`);
        await queryRunner.query(`ALTER TABLE "user_group" DROP CONSTRAINT "FK_3d6b372788ab01be58853003c93"`);
        await queryRunner.query(`ALTER TABLE "chore_completions" DROP CONSTRAINT "FK_589f0e960cadfc43b6cc5331fc4"`);
        await queryRunner.query(`ALTER TABLE "chore_completions" DROP CONSTRAINT "FK_9f57dafe8dbc12c0eab31c7782c"`);
        await queryRunner.query(`ALTER TABLE "groups" DROP CONSTRAINT "UQ_42096158b097e8596884f4c5794"`);
        await queryRunner.query(`ALTER TABLE "user_group" DROP CONSTRAINT "UQ_d9a1801971c4c66927d77560e73"`);
        await queryRunner.query(`ALTER TABLE "chore_completions" DROP CONSTRAINT "UQ_7f176587170c03bb702d5c090d3"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_561c23e883cf9403ffc9782f5b"`);
        await queryRunner.query(`CREATE TYPE "public"."weekday_enum_old" AS ENUM('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY')`);
        await queryRunner.query(`ALTER TABLE "chores" ALTER COLUMN "recurringDays" TYPE "public"."weekday_enum_old"[] USING "recurringDays"::"text"::"public"."weekday_enum_old"[]`);
        await queryRunner.query(`DROP TYPE "public"."chores_recurringdays_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."weekday_enum_old" RENAME TO "weekday_enum"`);
        await queryRunner.query(`CREATE TYPE "public"."sort_preference_enum_old" AS ENUM('CREATION_ORDER', 'ALPHABETICAL')`);
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "sortPreference" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "sortPreference" TYPE "public"."sort_preference_enum_old" USING "sortPreference"::"text"::"public"."sort_preference_enum_old"`);
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "sortPreference" SET DEFAULT 'CREATION_ORDER'`);
        await queryRunner.query(`DROP TYPE "public"."users_sortpreference_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."sort_preference_enum_old" RENAME TO "sort_preference_enum"`);
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "passwordHash" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "avatarUrl"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "displayName"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "authProviderId"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "authProvider"`);
        await queryRunner.query(`DROP TYPE "public"."users_authprovider_enum"`);
        await queryRunner.query(`ALTER TABLE "groups" ADD CONSTRAINT "UQ_group_creator_name" UNIQUE ("name", "creatorId")`);
        await queryRunner.query(`ALTER TABLE "user_group" ADD CONSTRAINT "UQ_user_group_userId_groupId" UNIQUE ("userId", "groupId")`);
        await queryRunner.query(`ALTER TABLE "chore_completions" ADD CONSTRAINT "UQ_chore_completions_choreId_date" UNIQUE ("choreId", "date")`);
        await queryRunner.query(`CREATE INDEX "IDX_group_invitations_email_status" ON "group_invitations" ("email", "status") `);
        await queryRunner.query(`CREATE INDEX "IDX_user_group_groupId" ON "user_group" ("groupId") `);
        await queryRunner.query(`ALTER TABLE "group_invitations" ADD CONSTRAINT "FK_group_invitations_invitedByUserId" FOREIGN KEY ("invitedByUserId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "group_invitations" ADD CONSTRAINT "FK_group_invitations_groupId" FOREIGN KEY ("groupId") REFERENCES "groups"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "chores" ADD CONSTRAINT "FK_chores_groupId" FOREIGN KEY ("groupId") REFERENCES "groups"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "chores" ADD CONSTRAINT "FK_chores_userId" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "groups" ADD CONSTRAINT "FK_groups_creatorId" FOREIGN KEY ("creatorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "user_group" ADD CONSTRAINT "FK_user_group_groupId" FOREIGN KEY ("groupId") REFERENCES "groups"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "user_group" ADD CONSTRAINT "FK_user_group_userId" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "chore_completions" ADD CONSTRAINT "FK_chore_completions_userId" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "chore_completions" ADD CONSTRAINT "FK_chore_completions_choreId" FOREIGN KEY ("choreId") REFERENCES "chores"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

}
