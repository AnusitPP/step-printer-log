import { SourceFolder } from "@/features/printer-dashboard/infrastructure/source-folder";

/** Optional folder of monthly workbooks, e.g. a OneDrive-synced SharePoint library. */
export const sourceFolder = new SourceFolder(
  process.env.IQI_SOURCE_DIR?.trim() || null,
);
