import { Module } from '@nestjs/common';
import { BillingCalculationService } from './billing-calculation.service.js';
import { BillingController } from './billing.controller.js';
import { InvoicesService } from './invoices.service.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';
import { PayrollsController } from './payrolls.controller.js';
import { PayrollsService } from './payrolls.service.js';

/**
 * Tài chính (Mục 6.7): học phí, phiếu thu, thù lao chung một module vì nút
 * "Tính học phí & thù lao tháng" lập cả phiếu học phí lẫn bảng thù lao.
 */
@Module({
  controllers: [BillingController, PaymentsController, PayrollsController],
  providers: [
    BillingCalculationService,
    InvoicesService,
    PaymentsService,
    PayrollsService,
  ],
})
export class BillingModule {}
