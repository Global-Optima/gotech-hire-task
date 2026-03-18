import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AuthService } from './auth.service';
import { User } from './entities/user.entity';
import { BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';

describe('AuthService', () => {
  let service: AuthService;
  let repo: any;

  const mockUserRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
      ],
    }).compile();//fuck this shit

    service = module.get<AuthService>(AuthService);
    repo = module.get(getRepositoryToken(User));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    it('should hash password and save user', async () => {
      const username = 'testuser';
      const password = 'password123';
      
      repo.findOne.mockResolvedValue(null);
      repo.create.mockReturnValue({ id: 1, username, password });
      repo.save.mockResolvedValue({ id: 1, username, password: 'hashed_password' });

      const result = await service.register(username, password);

      expect(result).toHaveProperty('token');
      expect(result.userId).toBe(1);
      
      expect(repo.findOne).toHaveBeenCalledWith({ where: { username } });
      expect(repo.save).toHaveBeenCalled();
    });

    it('should throw BadRequestException if user already exists', async () => {
      repo.findOne.mockResolvedValue({ id: 1, username: 'existing' });

      await expect(service.register('existing', 'password'))
        .rejects
        .toThrow(BadRequestException);
    });
  });
});