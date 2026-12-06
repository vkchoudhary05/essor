import { records } from '../repositories/mysql-record.repository';
import { AuditLogService } from './auditLog.service';
import { CMSContent, User } from '../types';
import { INITIAL_CMS } from '../data/initialData';

export class CmsService {
  static async getCMS(): Promise<CMSContent> {
    const cms = await records.cms.find('global');
    // A fresh installation needs public copy before an administrator performs
    // its first edit. Persist the project seed once; this is not a runtime
    // fallback and subsequent reads always come from MySQL.
    if (!cms) {
      await records.cms.save({ id: 'global', ...INITIAL_CMS });
      return INITIAL_CMS;
    }
    const { id, ...content } = cms as CMSContent & { id: string };
    return content;
  }
  static async updateCMS(patch: Partial<CMSContent>, actor: User): Promise<CMSContent> {
    const current = await this.getCMS(); const updated = { ...current, ...patch };
    await records.cms.save({ id: 'global', ...updated });
    await AuditLogService.log(actor, 'UPDATE', 'CMS_CONTENT', 'global', 'Updated website CMS copy and contact settings');
    return updated;
  }
}
