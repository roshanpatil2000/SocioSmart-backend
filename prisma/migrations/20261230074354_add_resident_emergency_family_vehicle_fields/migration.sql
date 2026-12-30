-- AlterTable
ALTER TABLE `residents` ADD COLUMN `emergency_contact_name` VARCHAR(120) NULL,
    ADD COLUMN `emergency_contact_phone` VARCHAR(30) NULL,
    ADD COLUMN `family_count` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `vehicle_count` INTEGER NOT NULL DEFAULT 0;
