import { CanActivate, ExecutionContext, INestApplication, UnauthorizedException } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { CompletionsController } from './completions.controller';
import { CompletionsService } from './completions.service';
import type { HistoryPage } from '@shared/history';

const mockHistoryPage: HistoryPage = {
  items: [
    {
      id: 'cc-1',
      choreName: 'Laundry',
      completedBy: 'Alice',
      date: '2026-05-04',
      createdAt: '2026-05-04T10:00:00.000Z',
    },
  ],
  nextCursor: null,
};

const mockService = {
  upsert: jest.fn(),
  getHistory: jest.fn(),
};

function makeReq(userId: string) {
  return { user: { sub: userId, email: 'user@test.com' } };
}

describe('CompletionsController', () => {
  let controller: CompletionsController;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CompletionsController],
      providers: [{ provide: CompletionsService, useValue: mockService }],
    }).compile();
    controller = module.get<CompletionsController>(CompletionsController);
  });

  describe('getHistory', () => {
    it('returns HistoryPage from service with default limit', async () => {
      mockService.getHistory.mockResolvedValue(mockHistoryPage);
      const result = await controller.getHistory(makeReq('user-1') as never, undefined, undefined);
      expect(result).toEqual(mockHistoryPage);
      expect(mockService.getHistory).toHaveBeenCalledWith('user-1', undefined, 20);
    });

    it('forwards cursor query param to service', async () => {
      mockService.getHistory.mockResolvedValue(mockHistoryPage);
      const cursor = Buffer.from(JSON.stringify({ createdAt: '2026-05-04T10:00:00.000Z', id: 'cc-1' })).toString('base64');
      await controller.getHistory(makeReq('user-1') as never, cursor, undefined);
      expect(mockService.getHistory).toHaveBeenCalledWith('user-1', cursor, 20);
    });

    it('parses limit query param and forwards to service', async () => {
      mockService.getHistory.mockResolvedValue(mockHistoryPage);
      await controller.getHistory(makeReq('user-1') as never, undefined, '10');
      expect(mockService.getHistory).toHaveBeenCalledWith('user-1', undefined, 10);
    });

    it('clamps limit to minimum 1', async () => {
      mockService.getHistory.mockResolvedValue(mockHistoryPage);
      await controller.getHistory(makeReq('user-1') as never, undefined, '0');
      expect(mockService.getHistory).toHaveBeenCalledWith('user-1', undefined, 1);
    });

    it('clamps limit to maximum 50', async () => {
      mockService.getHistory.mockResolvedValue(mockHistoryPage);
      await controller.getHistory(makeReq('user-1') as never, undefined, '999');
      expect(mockService.getHistory).toHaveBeenCalledWith('user-1', undefined, 50);
    });

    it('falls back to default limit 20 for non-numeric limit string', async () => {
      mockService.getHistory.mockResolvedValue(mockHistoryPage);
      await controller.getHistory(makeReq('user-1') as never, undefined, 'abc');
      expect(mockService.getHistory).toHaveBeenCalledWith('user-1', undefined, 20);
    });
  });

  describe('authentication guard', () => {
    let guardedApp: INestApplication;

    class BlockingGuard implements CanActivate {
      canActivate(_ctx: ExecutionContext): never {
        throw new UnauthorizedException();
      }
    }

    beforeAll(async () => {
      jest.clearAllMocks();
      const guardedModule: TestingModule = await Test.createTestingModule({
        controllers: [CompletionsController],
        providers: [
          { provide: CompletionsService, useValue: mockService },
          { provide: APP_GUARD, useClass: BlockingGuard },
        ],
      }).compile();
      guardedApp = guardedModule.createNestApplication();
      await guardedApp.init();
    });

    afterAll(() => guardedApp.close());

    it('returns 401 when no valid JWT is present', async () => {
      await request(guardedApp.getHttpServer())
        .get('/completions/history')
        .expect(401);
    });
  });
});
