-- AlterTable
ALTER TABLE `societies` ADD COLUMN `plan_id` INTEGER NULL,
    ADD COLUMN `registration_no` VARCHAR(100) NULL;

-- AddForeignKey
ALTER TABLE `societies` ADD CONSTRAINT `societies_plan_id_fkey` FOREIGN KEY (`plan_id`) REFERENCES `subscription_plans`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
