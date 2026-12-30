-- AlterTable
ALTER TABLE `wings` ADD COLUMN `code` VARCHAR(30) NULL,
    ADD COLUMN `description` VARCHAR(255) NULL,
    ADD COLUMN `status` VARCHAR(20) NOT NULL DEFAULT 'active';
