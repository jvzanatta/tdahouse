import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { getRepositoryToken } from '@nestjs/typeorm';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ChoresModule } from '../src/chores/chores.module';
import { UsersModule } from '../src/users/users.module';
import { Chore, Weekday } from '../src/chores/chore.entity';
import { ChoreCompletion } from '../src/completions/chore-completion.entity';
import { User, SortPreference } from '../src/users/user.entity';
import { JwtAuthGuard } from '../src/common/jwt-auth.guard';
import { JwtStrategy } from '../src/common/jwt.strategy';

const userId = 'user-1';
const mockUser: User = {
  id: userId,
  email: 'test@example.com',
  passwordHash: 'hash',
  sortPreference: SortPreference.CREATION_ORDER,
  createdAt: new Date(),
  updatedAt: new Date(),
  chores: [],
  completions: [],
};
const mockChore: Chore = {
  id: 'chore-1',
  userId,
  name: 'Laundry',
  recurringDays: [Weekday.MONDAY],
  createdAt: new Date(),
  updatedAt: new Date(),
  user: mockUser,
  completions: [],
};

describe('Chores (e2e)', () => {
  let app: INestApplication;
  let token: string;

  const usersRepo = { findOne: jest.fn() };
  const choresRepo = {
    createQueryBuilder: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };
  const completionsRepo = { createQueryBuilder: jest.fn() };

  beforeAll(async () => {
    process.env['JWT_SECRET'] = 'test-secret';
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ChoresModule,
        UsersModule,
        PassportModule,
        JwtModule.register({
          secret: 'test-secret',
          signOptions: { expiresIn: '1h' },
        }),
      ],
      providers: [JwtStrategy, { provide: APP_GUARD, useClass: JwtAuthGuard }],
    })
      .overrideProvider(getRepositoryToken(User))
      .useValue(usersRepo)
      .overrideProvider(getRepositoryToken(Chore))
      .useValue(choresRepo)
      .overrideProvider(getRepositoryToken(ChoreCompletion))
      .useValue(completionsRepo)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    const reflector = app.get(Reflector);
    app.useGlobalGuards(new JwtAuthGuard(reflector));
    await app.init();

    const jwtService = moduleFixture.get<JwtService>(JwtService);
    token = jwtService.sign({ sub: userId, email: 'test@example.com' });
  });

  afterAll(() => app.close());

  beforeEach(() => {
    jest.clearAllMocks();
    usersRepo.findOne.mockResolvedValue(mockUser);
  });

  const buildChoreQb = (results: Chore[]) => ({
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    getMany: jest.fn().mockResolvedValue(results),
  });
  const buildCompQb = (results: ChoreCompletion[]) => ({
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getMany: jest.fn().mockResolvedValue(results),
  });

  describe('GET /chores?date', () => {
    it('200 with chores for matching day', async () => {
      choresRepo.createQueryBuilder.mockReturnValue(buildChoreQb([mockChore]));
      completionsRepo.createQueryBuilder.mockReturnValue(buildCompQb([]));
      const res = await request(app.getHttpServer())
        .get('/api/v1/chores?date=2026-05-04')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
    });

    it('200 with empty array for non-matching day', async () => {
      choresRepo.createQueryBuilder.mockReturnValue(buildChoreQb([]));
      const res = await request(app.getHttpServer())
        .get('/api/v1/chores?date=2026-05-05')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('401 without JWT', async () => {
      const res = await request(app.getHttpServer()).get(
        '/api/v1/chores?date=2026-05-04',
      );
      expect(res.status).toBe(401);
    });
  });

  describe('POST /chores', () => {
    it('201 with created chore', async () => {
      choresRepo.create.mockReturnValue(mockChore);
      choresRepo.save.mockResolvedValue(mockChore);
      const res = await request(app.getHttpServer())
        .post('/api/v1/chores')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Laundry', recurringDays: ['MONDAY'] });
      expect(res.status).toBe(201);
    });

    it('401 without JWT', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/chores')
        .send({ name: 'Test', recurringDays: ['MONDAY'] });
      expect(res.status).toBe(401);
    });
  });

  describe('PATCH /chores/:id', () => {
    it('200 with updated chore', async () => {
      const updated = { ...mockChore, name: 'Updated' };
      choresRepo.findOne.mockResolvedValue(mockChore);
      choresRepo.save.mockResolvedValue(updated);
      const res = await request(app.getHttpServer())
        .patch('/api/v1/chores/chore-1')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Updated' });
      expect(res.status).toBe(200);
    });

    it('403 for wrong user', async () => {
      choresRepo.findOne.mockResolvedValue({ ...mockChore, userId: 'other' });
      const res = await request(app.getHttpServer())
        .patch('/api/v1/chores/chore-1')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Updated' });
      expect(res.status).toBe(403);
    });

    it('401 without JWT', async () => {
      const res = await request(app.getHttpServer())
        .patch('/api/v1/chores/chore-1')
        .send({ name: 'Updated' });
      expect(res.status).toBe(401);
    });
  });

  describe('DELETE /chores/:id', () => {
    it('204 on successful delete', async () => {
      choresRepo.findOne.mockResolvedValue(mockChore);
      choresRepo.remove.mockResolvedValue(undefined);
      const res = await request(app.getHttpServer())
        .delete('/api/v1/chores/chore-1')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(204);
    });

    it('403 for wrong user', async () => {
      choresRepo.findOne.mockResolvedValue({ ...mockChore, userId: 'other' });
      const res = await request(app.getHttpServer())
        .delete('/api/v1/chores/chore-1')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(403);
    });

    it('401 without JWT', async () => {
      const res = await request(app.getHttpServer()).delete(
        '/api/v1/chores/chore-1',
      );
      expect(res.status).toBe(401);
    });
  });
});
