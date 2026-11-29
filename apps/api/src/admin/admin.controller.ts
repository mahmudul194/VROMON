import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdminRoleGuard, JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminService } from './admin.service';

@Controller('admin')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stats')
  getStats() {
    return this.adminService.getStats();
  }

  @Get('analytics')
  getAnalytics(@Query('range') range?: string) {
    return this.adminService.getAnalytics(range || '24h');
  }

  @Get('interests')
  getInterests() {
    return this.adminService.getInterests();
  }

  @Get('health')
  getHealth() {
    return this.adminService.getHealth();
  }

  @Get('activity')
  listActivity(@Query('limit') limit?: string) {
    return this.adminService.listRecentActivity(Number(limit) || 200);
  }

  @Get('destinations')
  listDestinations() {
    return this.adminService.listDestinations();
  }

  @Post('destinations')
  createDestination(@Body() body: any) {
    return this.adminService.createDestination(body);
  }

  // Declared before ':id' routes so 'bulk' is never parsed as an id.
  @Post('destinations/bulk')
  bulkImport(@Body() body: { records: any[] }) {
    return this.adminService.bulkImportDestinations(Array.isArray(body?.records) ? body.records : []);
  }

  @Put('destinations/:id')
  updateDestination(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.adminService.updateDestination(id, body);
  }

  @Delete('destinations/:id')
  deleteDestination(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.deleteDestination(id);
  }

  @Get('transport')
  listTransport() {
    return this.adminService.listTransport();
  }

  @Put('transport/:id')
  updateTransport(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.adminService.updateTransport(id, body);
  }

  @Get('climate/:destinationId')
  getClimate(@Param('destinationId', ParseIntPipe) destinationId: number) {
    return this.adminService.getClimate(destinationId);
  }

  @Put('climate/:destinationId/:monthNo')
  updateClimate(
    @Param('destinationId', ParseIntPipe) destinationId: number,
    @Param('monthNo', ParseIntPipe) monthNo: number,
    @Body() body: any,
  ) {
    return this.adminService.updateClimate(destinationId, monthNo, body);
  }

  @Get('import-logs')
  listImportLogs() {
    return this.adminService.listImportLogs();
  }

  @Get('users')
  listUsers() {
    return this.adminService.listUsers();
  }
}
