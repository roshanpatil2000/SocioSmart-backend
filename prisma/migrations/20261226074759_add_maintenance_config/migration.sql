-- AlterTable
ALTER TABLE `bhk_rules` ADD COLUMN `tenant_amount` DECIMAL(10, 2) NULL;

-- CreateTable
CREATE TABLE `maintenance_configs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `society_id` INTEGER NOT NULL,
    `mode` VARCHAR(30) NOT NULL DEFAULT 'bhk_type',
    `flat_owner_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `flat_tenant_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `rate_per_sqft` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `tenant_surcharge_type` VARCHAR(20) NOT NULL DEFAULT 'none',
    `tenant_surcharge_value` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `late_penalty_enabled` BOOLEAN NOT NULL DEFAULT false,
    `late_penalty_type` VARCHAR(20) NOT NULL DEFAULT 'fixed',
    `late_penalty_value` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `grace_period_days` INTEGER NOT NULL DEFAULT 10,
    `extra_charges_json` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `maintenance_configs_society_id_key`(`society_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `maintenance_configs` ADD CONSTRAINT `maintenance_configs_society_id_fkey` FOREIGN KEY (`society_id`) REFERENCES `societies`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
