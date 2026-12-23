-- AlterTable
ALTER TABLE `quiz` ADD COLUMN `closesAt` DATETIME(3) NULL,
    ADD COLUMN `opensAt` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `student` ADD COLUMN `photo` VARCHAR(255) NULL;
