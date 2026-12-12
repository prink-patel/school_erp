import { Module } from '@nestjs/common';
import { PrismaService } from './database/prisma.service.js';
import { HealthController } from './health/health.controller.js';
import { AcademicsController } from './modules/academics/academics.controller.js';
import { AcademicsService } from './modules/academics/academics.service.js';
import { CurriculumTimetableService } from './modules/academics/curriculum-timetable.service.js';
import { HomeworkService } from './modules/academics/homework.service.js';
import { Phase3AcademicsController } from './modules/academics/phase3-academics.controller.js';
import { LectureComplaintService } from './modules/academics/lecture-complaint.service.js';
import { TeacherTaskService } from './modules/academics/teacher-task.service.js';

@Module({
  controllers: [HealthController, AcademicsController, Phase3AcademicsController],
  providers: [
    PrismaService,
    AcademicsService,
    CurriculumTimetableService,
    HomeworkService,
    TeacherTaskService,
    LectureComplaintService,
  ],
})
export class AppModule {}
