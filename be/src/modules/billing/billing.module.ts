import { Module } from '@nestjs/common';
import { BillingController } from './billing.controller.js';
import { PaymentsController } from './payments.controller.js';
import { PayrollsController } from './payrolls.controller.js';

/**
 * Tài chính (Mục 6.7): học phí, phiếu thu, thù lao chung một module vì nút
 * "Tính học phí & thù lao tháng" lập cả phiếu học phí lẫn bảng thù lao.
 */
@Module({
  controllers: [BillingController, PaymentsController, PayrollsController],
})
export class BillingModule {}
