-- CreateTable
CREATE TABLE "LuaChonDoiGiaSu" (
    "id" SERIAL NOT NULL,
    "phanCongCuId" INTEGER NOT NULL,
    "giaSuMoiId" INTEGER NOT NULL,
    "phuHuynhId" INTEGER NOT NULL,
    "nguoiGhiNhanId" INTEGER NOT NULL,
    "ngayCuoi" DATE NOT NULL,
    "thoiDiem" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LuaChonDoiGiaSu_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LuaChonDoiGiaSu_phanCongCuId_id_idx" ON "LuaChonDoiGiaSu"("phanCongCuId", "id");

-- AddForeignKey
ALTER TABLE "LuaChonDoiGiaSu" ADD CONSTRAINT "LuaChonDoiGiaSu_phanCongCuId_fkey" FOREIGN KEY ("phanCongCuId") REFERENCES "PhanCong"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LuaChonDoiGiaSu" ADD CONSTRAINT "LuaChonDoiGiaSu_giaSuMoiId_fkey" FOREIGN KEY ("giaSuMoiId") REFERENCES "GiaSu"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LuaChonDoiGiaSu" ADD CONSTRAINT "LuaChonDoiGiaSu_phuHuynhId_fkey" FOREIGN KEY ("phuHuynhId") REFERENCES "PhuHuynh"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LuaChonDoiGiaSu" ADD CONSTRAINT "LuaChonDoiGiaSu_nguoiGhiNhanId_fkey" FOREIGN KEY ("nguoiGhiNhanId") REFERENCES "TaiKhoan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
