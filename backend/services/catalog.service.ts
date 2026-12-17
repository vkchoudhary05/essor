import { records } from '../repositories/mysql-record.repository';
import { AuditLogService } from './auditLog.service';
import { ServiceItem, TrainingCourse, User } from '../types';
import { INITIAL_COURSES, INITIAL_SERVICES } from '../data/initialData';

export class CatalogService {
  static async getAllServices(): Promise<ServiceItem[]> {
    const existing = await records.services.list();
    if (existing.length) return existing;
    await Promise.all(INITIAL_SERVICES.map((service) => records.services.save(service, { status: service.status })));
    return INITIAL_SERVICES;
  }
  static async upsertService(service: ServiceItem, actor: User): Promise<ServiceItem> {
    if (!service.id || !service.title || !service.slug) throw Object.assign(new Error('Service id, title, and slug are required'), { status: 400 });
    const updated = { ...service, updatedAt: new Date().toISOString() };
    await records.services.save(updated, { status: updated.status });
    await AuditLogService.log(actor, 'UPSERT', 'SERVICE', updated.id, `Saved service "${updated.title}"`);
    return updated;
  }
  static async getAllCourses(): Promise<TrainingCourse[]> {
    const existing = await records.courses.list();
    // Add any seed course that is not stored yet (e.g. a newly launched course) without touching admin edits.
    const known = new Set(existing.map((course) => course.id));
    const missing = INITIAL_COURSES.filter((course) => !known.has(course.id));
    if (!missing.length) return existing;
    await Promise.all(missing.map((course) => records.courses.save(course, { status: course.status })));
    return [...existing, ...missing].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  }
  static async upsertCourse(course: TrainingCourse, actor: User): Promise<TrainingCourse> {
    if (!course.id || !course.title || !course.slug) throw Object.assign(new Error('Course id, title, and slug are required'), { status: 400 });
    const updated = { ...course, updatedAt: new Date().toISOString() };
    await records.courses.save(updated, { status: updated.status });
    await AuditLogService.log(actor, 'UPSERT', 'TRAINING', updated.id, `Saved course "${updated.title}"`);
    return updated;
  }
}
