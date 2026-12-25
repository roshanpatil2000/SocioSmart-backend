-- AlterTable
ALTER TABLE `subscription_plans` ADD COLUMN `offer_ends_at` DATETIME(3) NULL,
    ADD COLUMN `offer_label` VARCHAR(80) NULL,
    ADD COLUMN `offer_price_monthly` DECIMAL(10, 2) NULL,
    ADD COLUMN `offer_price_yearly` DECIMAL(10, 2) NULL,
    ADD COLUMN `offer_starts_at` DATETIME(3) NULL;
