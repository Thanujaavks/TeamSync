import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, MaxLength } from 'class-validator';

export class CreateCommentDto {
  @ApiProperty({ example: 'Looks good! Just double-check the pagination edge case.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  body: string;
}
