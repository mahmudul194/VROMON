import { Body, Controller, Get, Post, Put, UseGuards } from '@nestjs/common';
import { AdminRoleGuard, JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CmsService } from './cms.service';

@Controller('cms')
export class CmsPublicController {
  constructor(private readonly cmsService: CmsService) {}

  @Get()
  getPublicContent() {
    return this.cmsService.getContent();
  }
}

@Controller('admin/cms')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
export class CmsAdminController {
  constructor(private readonly cmsService: CmsService) {}

  @Get()
  getAdminContent() {
    return this.cmsService.getContent();
  }

  @Put()
  updateContent(@Body() body: unknown) {
    return this.cmsService.updateContent(body);
  }

  @Post('reset')
  resetContent(@Body() body?: { section?: string }) {
    return this.cmsService.resetContent(body?.section);
  }
}
