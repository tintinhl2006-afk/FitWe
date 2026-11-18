-- The reception bridge validates a QR in FitWe and then tells the Hikvision controller to open the
-- door. If the controller fails, FitWe had already recorded GRANTED and could not tell. Let the
-- bridge report the outcome. Both columns are optional and default to NULL ("no report"), so every
-- existing row is unchanged. Purely additive.

-- AlterTable
ALTER TABLE "AccessLog" ADD COLUMN "doorOpened" BOOLEAN,
ADD COLUMN "doorError" TEXT;
