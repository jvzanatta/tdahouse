import { Test, TestingModule } from '@nestjs/testing';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import type { HistoryReportRow } from '@shared/report';

const mockRow: HistoryReportRow = {
  date: '2026-05-09',
  choreName: 'Dishes',
  status: 'completed',
  group: '',
};

const mockReportsService = { getHistory: jest.fn() };
const jwtReq = { user: { sub: 'user-1', email: 'u@test.com' } };

describe('ReportsController', () => {
  let controller: ReportsController;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReportsController],
      providers: [{ provide: ReportsService, useValue: mockReportsService }],
    }).compile();
    controller = module.get<ReportsController>(ReportsController);
  });

  it('delegates to ReportsService.getHistory with the user id', async () => {
    mockReportsService.getHistory.mockResolvedValue([mockRow]);
    const result = await controller.getHistory(jwtReq);
    expect(mockReportsService.getHistory).toHaveBeenCalledWith('user-1');
    expect(result).toEqual([mockRow]);
  });

  it('returns empty array when service returns no rows', async () => {
    mockReportsService.getHistory.mockResolvedValue([]);
    const result = await controller.getHistory(jwtReq);
    expect(result).toEqual([]);
  });
});
