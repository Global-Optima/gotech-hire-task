import { Type } from 'class-transformer';
import { IsInt, IsString, MaxLength, Min, MinLength } from 'class-validator';

export class SendMessageDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  roomId: number;

  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  content: string;
}
