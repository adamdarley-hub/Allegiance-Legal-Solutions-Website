// Audit Metadata Migration Utility
// This utility helps migrate existing data to include comprehensive audit metadata

import { promises as fs } from 'fs';
import path from 'path';
import { AuditMetadata, AuditUser, EntityType } from '../../shared/types/audit';
import { createAuditMetadata } from './auditMiddleware';

// Default system user for migration
const SYSTEM_USER: AuditUser = {
  id: 'system-migration',
  name: 'System Migration',
  email: 'system@migration.local',
  role: 'system'
};

// Migration configuration
interface MigrationConfig {
  dataPath: string;
  entityType: EntityType;
  backupOriginal: boolean;
  dryRun: boolean;
}

// Migration result
interface MigrationResult {
  entityType: EntityType;
  totalRecords: number;
  migratedRecords: number;
  skippedRecords: number;
  errors: string[];
  backupPath?: string;
}

export class AuditMigrationService {
  
  // Migrate a single data file to include audit metadata
  async migrateDataFile(config: MigrationConfig): Promise<MigrationResult> {
    const result: MigrationResult = {
      entityType: config.entityType,
      totalRecords: 0,
      migratedRecords: 0,
      skippedRecords: 0,
      errors: []
    };

    try {
      // Read existing data
      const dataPath = path.join(process.cwd(), config.dataPath);
      const rawData = await fs.readFile(dataPath, 'utf-8');
      const entities = JSON.parse(rawData);

      if (!Array.isArray(entities)) {
        throw new Error(`Data file ${config.dataPath} does not contain an array`);
      }

      result.totalRecords = entities.length;

      // Create backup if requested
      if (config.backupOriginal) {
        const backupPath = `${dataPath}.backup.${Date.now()}`;
        await fs.writeFile(backupPath, rawData);
        result.backupPath = backupPath;
        console.log(`Created backup: ${backupPath}`);
      }

      // Migrate each entity
      const migratedEntities = entities.map((entity, index) => {
        try {
          // Check if entity already has audit metadata
          if (entity.audit && entity.audit.createdBy && entity.audit.createdAt) {
            result.skippedRecords++;
            return entity; // Skip already migrated entities
          }

          // Create audit metadata based on existing timestamps or defaults
          const createdAt = entity.createdAt || entity.created_at || new Date().toISOString();
          const updatedAt = entity.updatedAt || entity.updated_at || createdAt;

          // Try to extract creator information from existing data
          const createdBy = this.extractCreatorInfo(entity) || SYSTEM_USER;
          const updatedBy = this.extractUpdaterInfo(entity) || createdBy;

          const auditMetadata: AuditMetadata = {
            createdBy,
            createdAt,
            updatedBy,
            updatedAt,
            version: 1,
            auditTrailId: `audit_${entity.id || index}_${Date.now()}`,
            isDeleted: entity.isDeleted || entity.deleted || false
          };

          // Add soft deletion info if present
          if (entity.deletedAt || entity.deleted_at) {
            auditMetadata.deletedAt = entity.deletedAt || entity.deleted_at;
            auditMetadata.deletedBy = this.extractDeleterInfo(entity) || SYSTEM_USER;
            auditMetadata.isDeleted = true;
          }

          result.migratedRecords++;
          return {
            ...entity,
            audit: auditMetadata
          };

        } catch (error) {
          result.errors.push(`Entity ${index}: ${error.message}`);
          result.skippedRecords++;
          return entity; // Return original entity on error
        }
      });

      // Write migrated data (unless dry run)
      if (!config.dryRun) {
        await fs.writeFile(dataPath, JSON.stringify(migratedEntities, null, 2));
        console.log(`Migrated ${result.migratedRecords} entities in ${config.dataPath}`);
      } else {
        console.log(`DRY RUN: Would migrate ${result.migratedRecords} entities in ${config.dataPath}`);
      }

    } catch (error) {
      result.errors.push(`Migration failed: ${error.message}`);
      console.error(`Failed to migrate ${config.dataPath}:`, error);
    }

    return result;
  }

  // Migrate all entity data files
  async migrateAllEntities(dryRun: boolean = false): Promise<MigrationResult[]> {
    const migrations: MigrationConfig[] = [
      { dataPath: 'data/clients.json', entityType: 'client', backupOriginal: true, dryRun },
      { dataPath: 'data/jobs.json', entityType: 'job', backupOriginal: true, dryRun },
      { dataPath: 'data/courts.json', entityType: 'court', backupOriginal: true, dryRun },
      { dataPath: 'data/users.json', entityType: 'user', backupOriginal: true, dryRun },
      { dataPath: 'data/servers.json', entityType: 'server', backupOriginal: true, dryRun }
    ];

    const results: MigrationResult[] = [];

    for (const config of migrations) {
      console.log(`\nMigrating ${config.entityType} entities...`);
      const result = await this.migrateDataFile(config);
      results.push(result);
      
      // Log summary
      console.log(`✅ ${config.entityType}: ${result.migratedRecords} migrated, ${result.skippedRecords} skipped, ${result.errors.length} errors`);
      if (result.errors.length > 0) {
        console.log('Errors:', result.errors);
      }
    }

    return results;
  }

  // Extract creator information from existing entity data
  private extractCreatorInfo(entity: any): AuditUser | null {
    // Look for common creator fields
    if (entity.createdBy) {
      return this.normalizeUser(entity.createdBy);
    }
    
    if (entity.creator) {
      return this.normalizeUser(entity.creator);
    }

    // Try to extract from user-like fields
    if (entity.userId || entity.user_id) {
      return {
        id: entity.userId || entity.user_id,
        name: entity.userName || entity.user_name || 'Unknown User',
        email: entity.userEmail || entity.user_email || 'unknown@system.local',
        role: entity.userRole || entity.user_role || 'client'
      };
    }

    // Look for owner information
    if (entity.ownerId || entity.owner_id) {
      return {
        id: entity.ownerId || entity.owner_id,
        name: entity.ownerName || entity.owner_name || 'Unknown Owner',
        email: entity.ownerEmail || entity.owner_email || 'unknown@system.local',
        role: 'client'
      };
    }

    return null;
  }

  // Extract updater information from existing entity data
  private extractUpdaterInfo(entity: any): AuditUser | null {
    // Look for common updater fields
    if (entity.updatedBy) {
      return this.normalizeUser(entity.updatedBy);
    }
    
    if (entity.lastModifiedBy) {
      return this.normalizeUser(entity.lastModifiedBy);
    }

    // Fallback to creator info
    return this.extractCreatorInfo(entity);
  }

  // Extract deleter information from existing entity data
  private extractDeleterInfo(entity: any): AuditUser | null {
    if (entity.deletedBy) {
      return this.normalizeUser(entity.deletedBy);
    }

    // Fallback to updater or creator
    return this.extractUpdaterInfo(entity) || this.extractCreatorInfo(entity);
  }

  // Normalize user information to AuditUser format
  private normalizeUser(user: any): AuditUser {
    if (typeof user === 'string') {
      return {
        id: user,
        name: user,
        email: `${user}@system.local`,
        role: 'client'
      };
    }

    return {
      id: user.id || user.userId || user.user_id || 'unknown',
      name: user.name || user.displayName || user.username || 'Unknown User',
      email: user.email || user.emailAddress || 'unknown@system.local',
      role: user.role || user.userRole || user.type || 'client'
    };
  }

  // Generate migration report
  generateReport(results: MigrationResult[]): string {
    const totalRecords = results.reduce((sum, r) => sum + r.totalRecords, 0);
    const totalMigrated = results.reduce((sum, r) => sum + r.migratedRecords, 0);
    const totalSkipped = results.reduce((sum, r) => sum + r.skippedRecords, 0);
    const totalErrors = results.reduce((sum, r) => sum + r.errors.length, 0);

    let report = `
# Audit Metadata Migration Report
Generated: ${new Date().toISOString()}

## Summary
- Total Records: ${totalRecords}
- Successfully Migrated: ${totalMigrated}
- Skipped (Already Migrated): ${totalSkipped}
- Errors: ${totalErrors}

## Entity Breakdown
`;

    results.forEach(result => {
      report += `
### ${result.entityType.toUpperCase()}
- Total: ${result.totalRecords}
- Migrated: ${result.migratedRecords}
- Skipped: ${result.skippedRecords}
- Errors: ${result.errors.length}
`;

      if (result.backupPath) {
        report += `- Backup: ${result.backupPath}\n`;
      }

      if (result.errors.length > 0) {
        report += `- Error Details:\n`;
        result.errors.forEach(error => {
          report += `  - ${error}\n`;
        });
      }
    });

    report += `
## Next Steps
1. Verify the migrated data is correct
2. Test the application with the new audit metadata
3. Remove backup files once confirmed working
4. Update API endpoints to use the new audit middleware
5. Enable audit logging for all future operations

## Notes
- All existing entities now have comprehensive audit metadata
- Version numbers start at 1 for migrated entities
- System user is used as default for unknown creators/updaters
- Soft deletion information is preserved where available
`;

    return report;
  }

  // Verify migration integrity
  async verifyMigration(entityType: EntityType, dataPath: string): Promise<boolean> {
    try {
      const fullPath = path.join(process.cwd(), dataPath);
      const data = await fs.readFile(fullPath, 'utf-8');
      const entities = JSON.parse(data);

      if (!Array.isArray(entities)) {
        console.error(`${dataPath} is not an array`);
        return false;
      }

      let validCount = 0;
      let invalidCount = 0;

      entities.forEach((entity, index) => {
        if (this.validateAuditMetadata(entity.audit)) {
          validCount++;
        } else {
          invalidCount++;
          console.warn(`${entityType} entity ${index} has invalid audit metadata`);
        }
      });

      console.log(`${entityType} verification: ${validCount} valid, ${invalidCount} invalid`);
      return invalidCount === 0;

    } catch (error) {
      console.error(`Failed to verify ${entityType} migration:`, error);
      return false;
    }
  }

  // Validate audit metadata structure
  private validateAuditMetadata(audit: any): boolean {
    if (!audit) return false;
    
    const required = ['createdBy', 'createdAt', 'updatedBy', 'updatedAt'];
    return required.every(field => audit[field]);
  }
}

// Export singleton instance
export const auditMigrationService = new AuditMigrationService();

// CLI command for running migration
export const runMigration = async (args: string[]) => {
  const dryRun = args.includes('--dry-run');
  const entityType = args.find(arg => arg.startsWith('--entity='))?.split('=')[1] as EntityType;

  console.log('🔄 Starting Audit Metadata Migration...');
  console.log(`Mode: ${dryRun ? 'DRY RUN' : 'LIVE MIGRATION'}`);

  let results: MigrationResult[];

  if (entityType) {
    // Migrate specific entity type
    const config: MigrationConfig = {
      dataPath: `data/${entityType}s.json`,
      entityType,
      backupOriginal: true,
      dryRun
    };
    const result = await auditMigrationService.migrateDataFile(config);
    results = [result];
  } else {
    // Migrate all entities
    results = await auditMigrationService.migrateAllEntities(dryRun);
  }

  // Generate and save report
  const report = auditMigrationService.generateReport(results);
  const reportPath = path.join(process.cwd(), `audit-migration-report-${Date.now()}.md`);
  await fs.writeFile(reportPath, report);

  console.log('\n📊 Migration Complete!');
  console.log(`Report saved to: ${reportPath}`);
  console.log('\nSummary:');
  results.forEach(result => {
    console.log(`  ${result.entityType}: ${result.migratedRecords} migrated, ${result.errors.length} errors`);
  });
};
