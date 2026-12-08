import { NotImplementedException } from '@nestjs/common';
import type { AuthUser } from '../../common/auth/auth-user.js';
import { VaiTro } from '../../common/enums/tai-khoan.enum.js';
import { ConfirmSessionDto } from './dto/confirm-session.dto.js';
import { CreateMakeupSessionDto } from './dto/create-makeup-session.dto.js';
import { RecordAttendanceDto } from './dto/record-attendance.dto.js';
import { ReportLeaveDto } from './dto/report-leave.dto.js';
import { ResolveDisputeDto } from './dto/resolve-dispute.dto.js';
import { ListSessionsQueryDto } from './dto/session.dto.js';
import { UpdateSessionStatusDto } from './dto/update-session-status.dto.js';
import { SessionsController } from './sessions.controller.js';

const USER_MAU: AuthUser = {
  id: 2,
  tenDangNhap: 'dieuphoi01',
  vaiTro: VaiTro.DIEU_PHOI,
};

const THONG_DIEP_501 = 'Chưa cài đặt – logic thuộc task W4-BE1';

describe('SessionsController (stub 501 — W4-C1)', () => {
  const controller = new SessionsController();

  it('mọi handler đều ném NotImplementedException đúng thông điệp W4-BE1', () => {
    const calls: Array<() => unknown> = [
      () => controller.findAll(new ListSessionsQueryDto(), USER_MAU),
      () => controller.findOne(201, USER_MAU),
      () =>
        controller.recordAttendance(201, new RecordAttendanceDto(), USER_MAU),
      () => controller.confirm(201, new ConfirmSessionDto(), USER_MAU),
      () => controller.reportLeave(201, new ReportLeaveDto(), USER_MAU),
      () => controller.createMakeup(201, new CreateMakeupSessionDto(), USER_MAU),
      () => controller.updateStatus(201, new UpdateSessionStatusDto(), USER_MAU),
      () =>
        controller.resolveDispute(201, 7, new ResolveDisputeDto(), USER_MAU),
    ];

    for (const call of calls) {
      expect(call).toThrow(NotImplementedException);
      expect(call).toThrow(THONG_DIEP_501);
    }
  });
});
