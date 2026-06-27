/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Student {
  id: string;
  name: string;
  rollNumber: number; // Class number (e.g. 1, 2, 3...)
  active: boolean;
  status?: 'active' | 'transferred' | 'canceled' | 'reallocated';
}

export type AttendanceStatus = 'present' | 'absent' | 'excused';

export interface AttendanceRecord {
  [studentId: string]: AttendanceStatus;
}

export interface AttendanceData {
  [dateStr: string]: AttendanceRecord;
}

export interface ClassStats {
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  excusedCount: number;
  unmarkedCount: number;
  attendanceRate: number; // percentage
}
