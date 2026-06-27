/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Student, AttendanceRecord, AttendanceData, ClassStats } from './types';

// Get YYYY-MM-DD string in local time to avoid timezone offsets
export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Convert YYYY-MM-DD to a standard Brazilian date string (DD/MM/YYYY)
export function formatToBrazilianDate(dateStr: string): string {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-');
  return `${day}/${month}/${year}`;
}

// Format date to a beautiful full string in Portuguese (e.g., "Sexta-feira, 26 de junho de 2026")
export function formatFullPortugueseDate(dateStr: string): string {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  
  // Construct a date in local time
  const date = new Date(year, month - 1, day);
  
  const weekdays = [
    'Domingo',
    'Segunda-feira',
    'Terça-feira',
    'Quarta-feira',
    'Quinta-feira',
    'Sexta-feira',
    'Sábado'
  ];
  
  const months = [
    'janeiro',
    'fevereiro',
    'março',
    'abril',
    'maio',
    'junho',
    'julho',
    'agosto',
    'setembro',
    'outubro',
    'novembro',
    'dezembro'
  ];
  
  const weekday = weekdays[date.getDay()];
  const monthName = months[date.getMonth()];
  
  return `${weekday}, ${day} de ${monthName} de ${year}`;
}

// Calculate attendance stats for a specific date
export function calculateStats(
  students: Student[],
  attendanceRecord: AttendanceRecord = {}
): ClassStats {
  const activeStudents = students.filter(s => s.active);
  const total = activeStudents.length;
  
  if (total === 0) {
    return {
      totalStudents: 0,
      presentCount: 0,
      absentCount: 0,
      excusedCount: 0,
      unmarkedCount: 0,
      attendanceRate: 100
    };
  }

  let present = 0;
  let absent = 0;
  let excused = 0;
  let unmarked = 0;

  activeStudents.forEach(student => {
    const status = attendanceRecord[student.id];
    if (status === 'present') {
      present++;
    } else if (status === 'absent') {
      absent++;
    } else if (status === 'excused') {
      excused++;
    } else {
      unmarked++;
    }
  });

  // Attendance rate is present / (present + absent + excused + unmarked)
  // Or we can count excused as present or omit them. In schools, justified absences often don't count against, or count neutrally.
  // Let's compute a simple standard: presentCount / total (excluding unmarked from rate, or just simple present / total)
  // Let's use: (present + excused) / total or present / total. Let's do a strict: (present / total) * 100
  // Or (present / (total - unmarked)) * 100 if we want rate of active marks.
  const markedTotal = present + absent;
  const rate = total - unmarked > 0 
    ? Math.round((present / (total - excused)) * 100) 
    : 100;
  
  // Let's ensure rate is bound between 0 and 100 and handle edge cases
  const cleanRate = isNaN(rate) || rate < 0 ? 0 : Math.min(rate, 100);

  return {
    totalStudents: total,
    presentCount: present,
    absentCount: absent,
    excusedCount: excused,
    unmarkedCount: unmarked,
    attendanceRate: total - excused > 0 ? Math.round((present / (total - excused)) * 100) : 100
  };
}

// Calculate individual student stats across all dates
export interface StudentStats {
  present: number;
  absent: number;
  excused: number;
  unmarked: number;
  rate: number;
}

export function calculateStudentStats(
  studentId: string,
  attendanceData: AttendanceData
): StudentStats {
  let present = 0;
  let absent = 0;
  let excused = 0;
  let unmarked = 0;
  
  const dates = Object.keys(attendanceData);
  
  dates.forEach(date => {
    const record = attendanceData[date];
    const status = record[studentId];
    if (status === 'present') {
      present++;
    } else if (status === 'absent') {
      absent++;
    } else if (status === 'excused') {
      excused++;
    } else {
      unmarked++;
    }
  });
  
  const totalPeriods = present + absent; // Standard denominator for rate
  const rate = totalPeriods > 0 
    ? Math.round((present / totalPeriods) * 100) 
    : 100; // If no attendance records yet, show 100% or default
    
  return {
    present,
    absent,
    excused,
    unmarked,
    rate
  };
}

// Generate and trigger download of attendance CSV report
export function downloadAttendanceCSV(
  students: Student[],
  attendanceData: AttendanceData
) {
  const activeStudents = [...students].filter(s => s.active).sort((a, b) => a.rollNumber - b.rollNumber);
  const dates = Object.keys(attendanceData).sort(); // Sort chronological
  
  if (activeStudents.length === 0) return;

  // Header row
  // Nº, Nome, [Dates...], Presenças, Faltas, Justificadas, % Frequência
  const headers = [
    'Nº',
    'Nome do Aluno',
    ...dates.map(d => formatToBrazilianDate(d)),
    'Presenças',
    'Faltas',
    'Justificadas',
    '% Frequência'
  ];

  const csvRows = [headers.join(',')];

  activeStudents.forEach(student => {
    const stats = calculateStudentStats(student.id, attendanceData);
    const row = [
      student.rollNumber,
      `"${student.name.replace(/"/g, '""')}"`, // escape quotes
      ...dates.map(date => {
        const status = attendanceData[date][student.id];
        if (status === 'present') return 'P';
        if (status === 'absent') return 'F';
        if (status === 'excused') return 'J';
        return '-';
      }),
      stats.present,
      stats.absent,
      stats.excused,
      `${stats.rate}%`
    ];
    csvRows.push(row.join(','));
  });

  const csvContent = '\uFEFF' + csvRows.join('\n'); // Add UTF-8 BOM for Excel Portuguese compatibility
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `chamada_escolar_relatorio_${getLocalDateString()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
