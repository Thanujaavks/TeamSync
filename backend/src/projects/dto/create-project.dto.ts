import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, MaxLength } from 'class-validator';

export class CreateProjectDto {
  @ApiProperty({ example: 'TeamSync MVP' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  @ApiPropertyOptional({ example: 'Build the first production release of the TeamSync platform.' })
  @IsString()
  @IsOptional()
  @MaxLength(1000)
  description?: string;
}
