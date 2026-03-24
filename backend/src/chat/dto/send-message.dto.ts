import { IsString, IsNumber, MinLength, MaxLength } from 'class-validator';
import { MAX_MESSAGE_LENGTH } from '../../common/constants';

export class SendMessageDto {
  @IsNumber()
  roomId: number;

  @IsString()
  @MinLength(1)
  @MaxLength(MAX_MESSAGE_LENGTH)
  content: string;
}
