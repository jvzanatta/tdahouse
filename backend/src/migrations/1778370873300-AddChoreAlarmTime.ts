import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddChoreAlarmTime1778370873300 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE chores ADD COLUMN alarm_time VARCHAR(5) NULL`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE chores DROP COLUMN alarm_time`);
  }
}
