-- AlterTable
ALTER TABLE `subscription_plans` ADD COLUMN `is_enabled` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `price_yearly` DECIMAL(10, 2) NOT NULL DEFAULT 0.00;

-- CreateTable
CREATE TABLE `subscriptions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `society_id` INTEGER NOT NULL,
    `plan_id` INTEGER NOT NULL,
    `start_date` DATE NOT NULL,
    `end_date` DATE NOT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'active',
    `billing_cycle` VARCHAR(20) NOT NULL DEFAULT 'yearly',
    `custom_months` INTEGER NOT NULL DEFAULT 12,
    `price` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `idx_subscriptions_society_status`(`society_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `subscription_history` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `society_id` INTEGER NOT NULL,
    `previous_plan_id` INTEGER NULL,
    `new_plan_id` INTEGER NOT NULL,
    `previous_start_date` DATE NULL,
    `previous_end_date` DATE NULL,
    `new_start_date` DATE NOT NULL,
    `new_end_date` DATE NOT NULL,
    `duration_months` INTEGER NOT NULL DEFAULT 12,
    `price_applied` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `billing_cycle` VARCHAR(20) NOT NULL DEFAULT 'yearly',
    `change_type` VARCHAR(30) NOT NULL DEFAULT 'initial',
    `performed_by_user_id` INTEGER NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_sub_history_society_created`(`society_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `subscriptions` ADD CONSTRAINT `subscriptions_society_id_fkey` FOREIGN KEY (`society_id`) REFERENCES `societies`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `subscriptions` ADD CONSTRAINT `subscriptions_plan_id_fkey` FOREIGN KEY (`plan_id`) REFERENCES `subscription_plans`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `subscription_history` ADD CONSTRAINT `subscription_history_society_id_fkey` FOREIGN KEY (`society_id`) REFERENCES `societies`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `subscription_history` ADD CONSTRAINT `subscription_history_previous_plan_id_fkey` FOREIGN KEY (`previous_plan_id`) REFERENCES `subscription_plans`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `subscription_history` ADD CONSTRAINT `subscription_history_new_plan_id_fkey` FOREIGN KEY (`new_plan_id`) REFERENCES `subscription_plans`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `subscription_history` ADD CONSTRAINT `subscription_history_performed_by_user_id_fkey` FOREIGN KEY (`performed_by_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
