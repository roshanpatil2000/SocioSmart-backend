-- AlterTable
ALTER TABLE `residents` ADD COLUMN `owner_name` VARCHAR(120) NULL,
    ADD COLUMN `owner_phone` VARCHAR(30) NULL,
    ADD COLUMN `tenant_email` VARCHAR(191) NULL,
    ADD COLUMN `tenant_name` VARCHAR(120) NULL,
    ADD COLUMN `tenant_phone` VARCHAR(30) NULL;
