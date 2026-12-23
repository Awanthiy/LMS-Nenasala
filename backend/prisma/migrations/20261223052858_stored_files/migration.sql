-- CreateTable
CREATE TABLE `StoredFile` (
    `name` VARCHAR(40) NOT NULL,
    `mime` VARCHAR(40) NOT NULL,
    `data` MEDIUMBLOB NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`name`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
