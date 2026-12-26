-- CreateTable
CREATE TABLE `platform_settings` (
    `id` INTEGER NOT NULL DEFAULT 1,
    `platform_name` VARCHAR(100) NOT NULL DEFAULT 'SocioSmart',
    `platform_tagline` VARCHAR(255) NOT NULL DEFAULT 'Smart Society Management. Simple. Secure. Connected.',
    `support_email` VARCHAR(120) NOT NULL DEFAULT 'support@sociosmart.com',
    `default_currency` VARCHAR(30) NOT NULL DEFAULT 'INR (₹)',
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
