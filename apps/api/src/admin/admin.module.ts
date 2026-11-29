import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

export { AdminController, AdminService };

@Module({
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
