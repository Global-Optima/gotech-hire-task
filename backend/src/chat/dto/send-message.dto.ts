import { IsString, IsNumber, IsOptional, MinLength, MaxLength } from 'class-validator';

export class SendMessageDto {
  @IsNumber()
  roomId: number;

  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  content: string;

  @IsString()
  @IsOptional()
  senderName?: string;
}

export class CreateRoomDto {
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  name: string;

  @IsString()
  @IsOptional()
  @MaxLength(200)
  description?: string;
}
