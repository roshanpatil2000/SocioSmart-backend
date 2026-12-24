-- CreateTable
CREATE TABLE `demo_requests` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `contact_person` VARCHAR(100) NOT NULL,
    `society_name` VARCHAR(150) NOT NULL,
    `phone` VARCHAR(25) NOT NULL,
    `email` VARCHAR(120) NOT NULL,
    `units_count` INTEGER NOT NULL DEFAULT 0,
    `city` VARCHAR(100) NULL,
    `message` TEXT NULL,
    `status` ENUM('pending', 'contacted', 'scheduled', 'closed') NOT NULL DEFAULT 'pending',
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `idx_demo_status`(`status`),
    INDEX `idx_demo_created`(`created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
