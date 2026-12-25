-- CreateTable
CREATE TABLE `buildings` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `society_id` INTEGER NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `total_floors` INTEGER NOT NULL DEFAULT 1,
    `description` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `idx_buildings_society`(`society_id`),
    UNIQUE INDEX `idx_society_building_name`(`society_id`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `wings` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `society_id` INTEGER NOT NULL,
    `building_id` INTEGER NOT NULL,
    `name` VARCHAR(50) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `idx_wings_society`(`society_id`),
    UNIQUE INDEX `idx_building_wing_name`(`building_id`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `units` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `society_id` INTEGER NOT NULL,
    `building_id` INTEGER NOT NULL,
    `wing_id` INTEGER NULL,
    `unit_number` VARCHAR(50) NOT NULL,
    `floor` INTEGER NOT NULL DEFAULT 1,
    `type` VARCHAR(50) NOT NULL DEFAULT '2BHK',
    `square_feet` INTEGER NULL,
    `monthly_maintenance` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `status` ENUM('vacant', 'occupied', 'maintenance') NOT NULL DEFAULT 'vacant',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `idx_units_building`(`building_id`),
    INDEX `idx_units_wing`(`wing_id`),
    UNIQUE INDEX `idx_society_unit_number`(`society_id`, `unit_number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `buildings` ADD CONSTRAINT `buildings_society_id_fkey` FOREIGN KEY (`society_id`) REFERENCES `societies`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `wings` ADD CONSTRAINT `wings_society_id_fkey` FOREIGN KEY (`society_id`) REFERENCES `societies`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `wings` ADD CONSTRAINT `wings_building_id_fkey` FOREIGN KEY (`building_id`) REFERENCES `buildings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `units` ADD CONSTRAINT `units_society_id_fkey` FOREIGN KEY (`society_id`) REFERENCES `societies`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `units` ADD CONSTRAINT `units_building_id_fkey` FOREIGN KEY (`building_id`) REFERENCES `buildings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `units` ADD CONSTRAINT `units_wing_id_fkey` FOREIGN KEY (`wing_id`) REFERENCES `wings`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
