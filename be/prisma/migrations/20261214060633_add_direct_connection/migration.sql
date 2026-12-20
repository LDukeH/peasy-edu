-- CreateEnum
CREATE TYPE "LoaiNguoiGuiKetNoi" AS ENUM ('PHU_HUYNH', 'HOC_VIEN');

-- CreateEnum
CREATE TYPE "TrangThaiLoiMoiKetNoi" AS ENUM ('DA_GUI', 'DONG_Y', 'TU_CHOI', 'HET_HAN', 'DA_HUY');

-- AlterTable
ALTER TABLE "GiaSu" ADD COLUMN     "choPhepTuKetNoi" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "zalo" TEXT;

-- AlterTable
ALTER TABLE "HocVien" ADD COLUMN     "zalo" TEXT;

-- CreateTable
CREATE TABLE "LoiMoiKetNoi" (
    "id" SERIAL NOT NULL,
    "ma" TEXT NOT NULL,
    "nguoiGuiTaiKhoanId" INTEGER NOT NULL,
    "loaiNguoiGui" "LoaiNguoiGuiKetNoi" NOT NULL,
    "phuHuynhId" INTEGER,
    "hocVienId" INTEGER,
    "giaSuId" INTEGER NOT NULL,
    "monHocId" INTEGER NOT NULL,
    "capLop" TEXT NOT NULL,
    "hinhThuc" "HinhThucHoc" NOT NULL,
    "khungGioMongMuon" TEXT NOT NULL,
    "loiNhan" TEXT,
    "trangThai" "TrangThaiLoiMoiKetNoi" NOT NULL DEFAULT 'DA_GUI',
    "thoiDiemGui" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "hanPhanHoi" TIMESTAMPTZ(3) NOT NULL,
    "thoiDiemPhanHoi" TIMESTAMPTZ(3),
    "thoiDiemMoKhoa" TIMESTAMPTZ(3),
    "lyDoTuChoi" TEXT,
    "phiMoKhoa" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "LoiMoiKetNoi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LoiMoiKetNoi_ma_key" ON "LoiMoiKetNoi"("ma");

-- CreateIndex
CREATE INDEX "LoiMoiKetNoi_nguoiGuiTaiKhoanId_trangThai_thoiDiemGui_idx" ON "LoiMoiKetNoi"("nguoiGuiTaiKhoanId", "trangThai", "thoiDiemGui");

-- CreateIndex
CREATE INDEX "LoiMoiKetNoi_giaSuId_trangThai_thoiDiemGui_idx" ON "LoiMoiKetNoi"("giaSuId", "trangThai", "thoiDiemGui");

-- CreateIndex
CREATE INDEX "LoiMoiKetNoi_trangThai_hanPhanHoi_idx" ON "LoiMoiKetNoi"("trangThai", "hanPhanHoi");

-- CreateIndex
CREATE INDEX "LoiMoiKetNoi_trangThai_thoiDiemMoKhoa_idx" ON "LoiMoiKetNoi"("trangThai", "thoiDiemMoKhoa");

-- CreateIndex
CREATE INDEX "LoiMoiKetNoi_phuHuynhId_idx" ON "LoiMoiKetNoi"("phuHuynhId");

-- CreateIndex
CREATE INDEX "LoiMoiKetNoi_hocVienId_idx" ON "LoiMoiKetNoi"("hocVienId");

-- CreateIndex
CREATE INDEX "LoiMoiKetNoi_monHocId_idx" ON "LoiMoiKetNoi"("monHocId");

-- CreateIndex
CREATE INDEX "GiaSu_trangThai_choPhepTuKetNoi_idx" ON "GiaSu"("trangThai", "choPhepTuKetNoi");

-- AddForeignKey
ALTER TABLE "LoiMoiKetNoi" ADD CONSTRAINT "LoiMoiKetNoi_nguoiGuiTaiKhoanId_fkey" FOREIGN KEY ("nguoiGuiTaiKhoanId") REFERENCES "TaiKhoan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoiMoiKetNoi" ADD CONSTRAINT "LoiMoiKetNoi_phuHuynhId_fkey" FOREIGN KEY ("phuHuynhId") REFERENCES "PhuHuynh"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoiMoiKetNoi" ADD CONSTRAINT "LoiMoiKetNoi_hocVienId_fkey" FOREIGN KEY ("hocVienId") REFERENCES "HocVien"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoiMoiKetNoi" ADD CONSTRAINT "LoiMoiKetNoi_giaSuId_fkey" FOREIGN KEY ("giaSuId") REFERENCES "GiaSu"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoiMoiKetNoi" ADD CONSTRAINT "LoiMoiKetNoi_monHocId_fkey" FOREIGN KEY ("monHocId") REFERENCES "MonHoc"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 1. Chống spam cấp DB: tối đa 1 lời mời DA_GUI cho mỗi cặp (nguoiGuiTaiKhoanId, giaSuId)
CREATE UNIQUE INDEX "LoiMoiKetNoi_unique_active_pair_idx"
  ON "LoiMoiKetNoi" ("nguoiGuiTaiKhoanId", "giaSuId")
  WHERE "trangThai" = 'DA_GUI';

-- 2. Toàn vẹn loại người gửi: đúng 1 trong 2 FK (phuHuynhId hoặc hocVienId) khác NULL
ALTER TABLE "LoiMoiKetNoi"
  ADD CONSTRAINT "LoiMoiKetNoi_sender_profile_chk"
  CHECK (
    ("loaiNguoiGui" = 'PHU_HUYNH' AND "phuHuynhId" IS NOT NULL AND "hocVienId" IS NULL)
    OR
    ("loaiNguoiGui" = 'HOC_VIEN' AND "hocVienId" IS NOT NULL AND "phuHuynhId" IS NULL)
  );
