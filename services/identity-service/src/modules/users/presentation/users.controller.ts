import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import type { UserRole } from '@shivvilon/shared-types';
import { indianPhoneSchema, paginationQuerySchema } from '@shivvilon/validation';
import { z } from 'zod';
import { ZodValidationPipe } from '../../../common/zod-validation.pipe.js';
import { UsersService } from '../application/users.service.js';

const createUserSchema = z.object({
  email: z.string().trim().email(),
  fullName: z.string().trim().min(2).max(100),
  phone: indianPhoneSchema.optional(),
  password: z.string().min(8).max(128),
  schoolId: z.string().uuid().optional(),
  campusId: z.string().uuid().optional(),
  role: z.enum([
    'SCHOOL_OWNER',
    'PRINCIPAL',
    'ADMINISTRATOR',
    'ADMISSION_OFFICER',
    'ACCOUNTANT',
    'HR_MANAGER',
    'TEACHER',
    'CLASS_TEACHER',
    'LIBRARIAN',
    'TRANSPORT_MANAGER',
    'SECURITY_STAFF',
    'PARENT',
    'STUDENT',
  ]),
});

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  create(
    @Headers('x-tenant-id') tenantId: string,
    @Body(new ZodValidationPipe(createUserSchema)) body: z.infer<typeof createUserSchema>,
  ) {
    return this.usersService.createTenantUser({
      tenantId,
      schoolId: body.schoolId,
      campusId: body.campusId,
      email: body.email,
      fullName: body.fullName,
      phone: body.phone,
      password: body.password,
      role: body.role as UserRole,
    });
  }

  @Get()
  list(
    @Headers('x-tenant-id') tenantId: string,
    @Query(new ZodValidationPipe(paginationQuerySchema))
    query: z.infer<typeof paginationQuerySchema>,
  ) {
    return this.usersService.listTenantUsers(tenantId, query.page, query.limit);
  }

  @Patch(':id')
  update(
    @Headers('x-tenant-id') tenantId: string,
    @Param('id') userId: string,
    @Body()
    body: {
      fullName?: string;
      phone?: string;
      role?: UserRole;
      newPassword?: string;
    },
  ) {
    return this.usersService.updateTenantUser({
      tenantId,
      userId,
      fullName: body.fullName,
      phone: body.phone,
      role: body.role,
      newPassword: body.newPassword,
    });
  }

  @Delete(':id')
  remove(@Headers('x-tenant-id') tenantId: string, @Param('id') userId: string) {
    return this.usersService.removeTenantUser(tenantId, userId);
  }
}
