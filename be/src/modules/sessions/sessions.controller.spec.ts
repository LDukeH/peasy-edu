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
  vaiTro: VaiTro.DIEU_PHOI,
};

describe('SessionsController', () => {
  const sessionsService = {
    findAll: vi.fn().mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 }),
    findOne: vi.fn().mockResolvedValue({ id: 201 }),
    recordAttendance: vi.fn().mockResolvedValue({ id: 201 }),
    confirm: vi.fn().mockResolvedValue({ id: 201 }),
    reportLeave: vi.fn().mockResolvedValue({ id: 201 }),
    createMakeup: vi.fn().mockResolvedValue({ buoiHoc: { id: 301 }, canhBao: [] }),
    updateStatus: vi.fn().mockResolvedValue({ id: 201 }),
    resolveDispute: vi.fn().mockResolvedValue({ id: 201 }),
  };

  const controller = new SessionsController(sessionsService as never);

  beforeEach(() => vi.clearAllMocks());

  it('chuyển tiếp đủ 8 handler sang SessionsService với đúng tham số', async () => {
    const query = new ListSessionsQueryDto();
    await controller.findAll(query, USER_MAU);
    expect(sessionsService.findAll).toHaveBeenCalledWith(query, USER_MAU);

    await controller.findOne(201, USER_MAU);
    expect(sessionsService.findOne).toHaveBeenCalledWith(201, USER_MAU);

    const attendanceDto = new RecordAttendanceDto();
    await controller.recordAttendance(201, attendanceDto, USER_MAU);
    expect(sessionsService.recordAttendance).toHaveBeenCalledWith(
      201,
      attendanceDto,
      USER_MAU,
    );

    const confirmDto = new ConfirmSessionDto();
    await controller.confirm(201, confirmDto, USER_MAU);
    expect(sessionsService.confirm).toHaveBeenCalledWith(
      201,
      confirmDto,
      USER_MAU,
    );

    const leaveDto = new ReportLeaveDto();
    await controller.reportLeave(201, leaveDto, USER_MAU);
    expect(sessionsService.reportLeave).toHaveBeenCalledWith(
      201,
      leaveDto,
      USER_MAU,
    );

    const makeupDto = new CreateMakeupSessionDto();
    await controller.createMakeup(201, makeupDto, USER_MAU);
    expect(sessionsService.createMakeup).toHaveBeenCalledWith(
      201,
      makeupDto,
      USER_MAU,
    );

    const statusDto = new UpdateSessionStatusDto();
    await controller.updateStatus(201, statusDto, USER_MAU);
    expect(sessionsService.updateStatus).toHaveBeenCalledWith(
      201,
      statusDto,
      USER_MAU,
    );

    const resolveDto = new ResolveDisputeDto();
    await controller.resolveDispute(201, 7, resolveDto, USER_MAU);
    expect(sessionsService.resolveDispute).toHaveBeenCalledWith(
      201,
      7,
      resolveDto,
      USER_MAU,
    );
  });
});
