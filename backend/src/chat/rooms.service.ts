import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Room } from '../entities/room.entity';

@Injectable()
export class RoomsService {
  constructor(
    @InjectRepository(Room)
    private readonly roomRepository: Repository<Room>,
  ) {}

  getRooms(): Promise<Room[]> {
    return this.roomRepository.find({ order: { name: 'ASC' } });
  }

  async createRoom(name: string, description?: string): Promise<Room> {
    const existingRoom = await this.roomRepository.findOne({ where: { name } });

    if (existingRoom) {
      throw new ConflictException('Room name already exists');
    }

    const room = this.roomRepository.create({ name, description });
    return this.roomRepository.save(room);
  }

  async ensureRoomExists(roomId: number): Promise<void> {
    const room = await this.roomRepository.findOne({ where: { id: roomId } });

    if (!room) {
      throw new NotFoundException('Room not found');
    }
  }
}
