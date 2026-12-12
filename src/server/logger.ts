/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type StructuredLogLevel = 'info' | 'warn' | 'error';

export interface StructuredLogFields {
  event: string;
  requestId?: string;
  method?: string;
  path?: string;
  statusCode?: number;
  durationMs?: number;
  commanderId?: string;
  detail?: string;
  [key: string]: unknown;
}

export function logStructured(level: StructuredLogLevel, fields: StructuredLogFields): void {
  const payload = {
    ts: new Date().toISOString(),
    level,
    service: 'voxel-realms-server',
    ...fields,
  };
  const line = JSON.stringify(payload);
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
}
