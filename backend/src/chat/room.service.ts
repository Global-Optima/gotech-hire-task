import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ROOM_CHANNEL_PREFIX } from '../common/constants';
import { Room } from '../entities/room.entity';
import { CreateRoomDto } from './dto/create-room.dto';

@Injectable()
export class RoomService {
  constructor(
    @InjectRepository(Room)
    private readonly roomRepository: Repository<Room>,
  ) {}

  getRooms(): Promise<Room[]> {
    return this.roomRepository.find({
      order: {
        name: 'ASC',
      },
    });
  }

  async createRoom({ name, description }: CreateRoomDto): Promise<Room> {
    const existingRoom = await this.roomRepository.findOne({ where: { name } });
    if (existingRoom) {
      throw new ConflictException('Room name is already in use');
    }

    const room = this.roomRepository.create({ name, description });
    return this.roomRepository.save(room);
  }

  async getRoomById(id: number): Promise<Room> {
    const room = await this.roomRepository.findOne({ where: { id } });

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    return room;
  }

  getRoomChannel(roomId: number): string {
    return `${ROOM_CHANNEL_PREFIX}${roomId}`;
  }
}
