import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { getRepositoryToken } from '@nestjs/typeorm';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { AuthModule } from '../src/auth/auth.module';
import { User } from '../src/users/user.entity';
import { JwtAuthGuard } from '../src/common/jwt-auth.guard';

const mockUser = {
  id: 'user-1',
  email: 'test@example.com',
  passwordHash: '$2b$10$invalid',
  sortPreference: 'CREATION_ORDER',
  createdAt: new Date(),
  updatedAt: new Date(),
  chores: [],
  completions: [],
};

describe('Auth (e2e)', () => {
  let app: INestApplication;
  const usersRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AuthModule],
      providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }],
    })
      .overrideProvider(getRepositoryToken(User))
      .useValue(usersRepo)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    const reflector = app.get(Reflector);
    app.useGlobalGuards(new JwtAuthGuard(reflector));
    await app.init();
  });

  afterAll(() => app.close());

  beforeEach(() => jest.clearAllMocks());

  it('POST /auth/register 201 with token', async () => {
    usersRepo.findOne.mockResolvedValue(null);
    usersRepo.create.mockReturnValue(mockUser);
    usersRepo.save.mockResolvedValue(mockUser);

    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email: 'test@example.com', password: 'password123' });

    expect(res.status).toBe(201);
    expect(res.body.accessToken).toBeDefined();
  });

  it('POST /auth/register 409 on duplicate email', async () => {
    usersRepo.findOne.mockResolvedValue(mockUser);
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email: 'test@example.com', password: 'password123' });
    expect(res.status).toBe(409);
  });

  it('POST /auth/login 401 on wrong password', async () => {
    usersRepo.findOne.mockResolvedValue(mockUser);
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'test@example.com', password: 'wrongpassword' });
    expect(res.status).toBe(401);
  });
});
