import type { DatabaseSync } from "node:sqlite";

export interface SelectableFrameworkVersionRow {
  id: string;
  framework_id: string;
  framework_name: string;
  version: number;
  contract_json: string;
  contract_sha256: string;
  content: string;
  status: string;
}

const selectableWhere = `f.status='active' AND fv.status='ready'
  AND fv.contract_json IS NOT NULL AND trim(fv.contract_json)<>''
  AND fv.contract_sha256 IS NOT NULL AND trim(fv.contract_sha256)<>''`;

export function listSelectableFrameworkVersions(database: DatabaseSync): SelectableFrameworkVersionRow[] {
  const rows = database.prepare(`SELECT fv.*,f.name framework_name FROM framework_versions fv
    JOIN frameworks f ON f.id=fv.framework_id WHERE ${selectableWhere}
    ORDER BY f.name COLLATE NOCASE,fv.version DESC`).all() as unknown as SelectableFrameworkVersionRow[];
  return rows.map((row) => ({ ...row }));
}

export function getSelectableFrameworkVersion(database: DatabaseSync, versionId: string): SelectableFrameworkVersionRow | undefined {
  const row = database.prepare(`SELECT fv.*,f.name framework_name FROM framework_versions fv
    JOIN frameworks f ON f.id=fv.framework_id WHERE fv.id=? AND ${selectableWhere}`).get(versionId) as unknown as SelectableFrameworkVersionRow | undefined;
  return row ? { ...row } : undefined;
}
