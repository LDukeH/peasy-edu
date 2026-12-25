-- CreateTable
CREATE TABLE "DanhGiaGiaSu" (
    "id" SERIAL NOT NULL,
    "ma" TEXT NOT NULL,
    "lopHocId" INTEGER NOT NULL,
    "giaSuId" INTEGER NOT NULL,
    "nguoiGuiTaiKhoanId" INTEGER NOT NULL,
    "kyThang" VARCHAR(7) NOT NULL,
    "diemChuyenMon" INTEGER NOT NULL,
    "diemPhuongPhap" INTEGER NOT NULL,
    "diemDungGio" INTEGER NOT NULL,
    "diemThaiDo" INTEGER NOT NULL,
    "nhanXet" TEXT,
    "thoiDiemGui" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "phanHoi" TEXT,
    "thoiDiemPhanHoi" TIMESTAMPTZ(3),

    CONSTRAINT "DanhGiaGiaSu_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DanhGiaGiaSu_ma_key" ON "DanhGiaGiaSu"("ma");

-- CreateIndex
CREATE UNIQUE INDEX "DanhGiaGiaSu_nguoiGuiTaiKhoanId_lopHocId_giaSuId_kyThang_key" ON "DanhGiaGiaSu"("nguoiGuiTaiKhoanId", "lopHocId", "giaSuId", "kyThang");

-- CreateIndex
CREATE INDEX "DanhGiaGiaSu_giaSuId_kyThang_idx" ON "DanhGiaGiaSu"("giaSuId", "kyThang");

-- CreateIndex
CREATE INDEX "DanhGiaGiaSu_lopHocId_idx" ON "DanhGiaGiaSu"("lopHocId");

-- AddForeignKey
ALTER TABLE "DanhGiaGiaSu" ADD CONSTRAINT "DanhGiaGiaSu_lopHocId_fkey" FOREIGN KEY ("lopHocId") REFERENCES "LopHoc"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DanhGiaGiaSu" ADD CONSTRAINT "DanhGiaGiaSu_giaSuId_fkey" FOREIGN KEY ("giaSuId") REFERENCES "GiaSu"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DanhGiaGiaSu" ADD CONSTRAINT "DanhGiaGiaSu_nguoiGuiTaiKhoanId_fkey" FOREIGN KEY ("nguoiGuiTaiKhoanId") REFERENCES "TaiKhoan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CHECK constraints: bốn điểm nằm trong 1–5, kyThang khớp YYYY-MM
ALTER TABLE "DanhGiaGiaSu" ADD CONSTRAINT "DanhGiaGiaSu_diem_check" CHECK (
    "diemChuyenMon" BETWEEN 1 AND 5
    AND "diemPhuongPhap" BETWEEN 1 AND 5
    AND "diemDungGio" BETWEEN 1 AND 5
    AND "diemThaiDo" BETWEEN 1 AND 5
);

ALTER TABLE "DanhGiaGiaSu" ADD CONSTRAINT "DanhGiaGiaSu_kyThang_check" CHECK (
    "kyThang" ~ '^\d{4}-(0[1-9]|1[0-2])$'
);
