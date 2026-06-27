/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Student, AttendanceData } from '../types';
import { calculateStudentStats } from '../utils';
import { Users, AlertTriangle, CheckCircle, TrendingUp, Calendar, ArrowLeft } from 'lucide-react';
import { motion } from 'motion/react';

interface StatsDashboardProps {
  students: Student[];
  attendanceData: AttendanceData;
  onBack: () => void;
}

export default function StatsDashboard({ students, attendanceData, onBack }: StatsDashboardProps) {
  const activeStudents = students.filter(s => s.active);
  const totalStudentsCount = activeStudents.length;
  const recordedDates = Object.keys(attendanceData).sort();
  const totalClasses = recordedDates.length;

  // Calculate student-specific historical attendance rates
  const studentStatsList = activeStudents.map(student => {
    const stats = calculateStudentStats(student.id, attendanceData);
    return {
      student,
      stats
    };
  });

  // Calculate overall class attendance average
  let totalPresentCount = 0;
  let totalAbsentCount = 0;
  
  studentStatsList.forEach(({ stats }) => {
    totalPresentCount += stats.present;
    totalAbsentCount += stats.absent;
  });

  const totalActions = totalPresentCount + totalAbsentCount;
  const overallAttendanceRate = totalActions > 0 
    ? Math.round((totalPresentCount / totalActions) * 100) 
    : 100;

  // Filter students with low attendance (below 75% threshold in Brazil)
  const warningStudents = studentStatsList.filter(
    ({ stats }) => totalClasses > 0 && stats.rate < 75 && (stats.present + stats.absent) > 0
  );

  // Filter students with perfect attendance (100%)
  const perfectStudents = studentStatsList.filter(
    ({ stats }) => totalClasses > 0 && stats.rate === 100 && stats.present > 0
  );

  // Group attendance rates by date for history trend
  const dailyRates = recordedDates.map(dateStr => {
    const record = attendanceData[dateStr];
    let present = 0;
    let totalMarked = 0;
    
    activeStudents.forEach(student => {
      const status = record[student.id];
      if (status === 'present') {
        present++;
        totalMarked++;
      } else if (status === 'absent') {
        totalMarked++;
      }
    });

    const rate = totalMarked > 0 ? Math.round((present / totalMarked) * 100) : 100;
    return { dateStr, rate, present, absent: totalMarked - present };
  });

  return (
    <div id="stats_dashboard" className="space-y-6">
      {/* Top bar with back button */}
      <div className="flex items-center justify-between">
        <button
          id="btn_back_to_roll"
          onClick={onBack}
          className="flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 transition-colors cursor-pointer bg-white py-1.5 px-3 rounded-lg border border-zinc-200 shadow-xs"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para a Chamada
        </button>
        <h2 className="text-xl font-semibold text-zinc-900 tracking-tight">
          Painel de Estatísticas
        </h2>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <motion.div
          id="stat_card_rate"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-white p-5 rounded-2xl border border-zinc-150 shadow-sm flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-zinc-500">Média de Presença</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-bold text-zinc-950">{overallAttendanceRate}%</div>
            <p className="text-xs text-zinc-500 mt-1">Frequência média acumulada</p>
          </div>
        </motion.div>

        <motion.div
          id="stat_card_students"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          className="bg-white p-5 rounded-2xl border border-zinc-150 shadow-sm flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-zinc-500">Alunos Ativos</span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-bold text-zinc-950">{totalStudentsCount}</div>
            <p className="text-xs text-zinc-500 mt-1">Matriculados na turma</p>
          </div>
        </motion.div>

        <motion.div
          id="stat_card_classes"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="bg-white p-5 rounded-2xl border border-zinc-150 shadow-sm flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-zinc-500">Aulas Registradas</span>
            <div className="p-2 bg-violet-50 text-violet-600 rounded-lg">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-bold text-zinc-950">{totalClasses}</div>
            <p className="text-xs text-zinc-500 mt-1">Dias letivos com chamada</p>
          </div>
        </motion.div>

        <motion.div
          id="stat_card_warnings"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.15 }}
          className="bg-white p-5 rounded-2xl border border-zinc-150 shadow-sm flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-zinc-500">Alunos em Alerta</span>
            <div className={`p-2 rounded-lg ${warningStudents.length > 0 ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className={`text-3xl font-bold ${warningStudents.length > 0 ? 'text-amber-600' : 'text-zinc-950'}`}>
              {warningStudents.length}
            </div>
            <p className="text-xs text-zinc-500 mt-1">Frequência abaixo de 75%</p>
          </div>
        </motion.div>
      </div>

      {/* Main Content Split: Student details & Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Alerts and Perfect Attendance */}
        <div className="space-y-6">
          {/* Low Attendance Panel */}
          <div className="bg-white rounded-2xl border border-zinc-150 p-6 shadow-sm">
            <h3 className="text-base font-semibold text-zinc-900 mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Alerta de Faltas (Frequência &lt; 75%)
            </h3>
            
            {warningStudents.length === 0 ? (
              <div className="text-center py-8 border border-dashed border-zinc-200 rounded-xl bg-zinc-50/50">
                <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <p className="text-sm text-zinc-600 font-medium">Nenhum aluno em situação crítica!</p>
                <p className="text-xs text-zinc-400 mt-1">Todos os alunos estão acima do limite legal de 75%.</p>
              </div>
            ) : (
              <div className="max-h-60 overflow-y-auto pr-1 space-y-2">
                {warningStudents.map(({ student, stats }) => (
                  <div 
                    key={student.id} 
                    className="flex items-center justify-between p-3 rounded-xl border border-amber-100 bg-amber-50/30"
                  >
                    <div>
                      <p className="text-sm font-medium text-zinc-900">
                        Nº {student.rollNumber} - {student.name}
                      </p>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {stats.present} presenças, {stats.absent} faltas
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-semibold bg-amber-100 text-amber-800">
                        {stats.rate}% freq.
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Perfect Attendance Panel */}
          <div className="bg-white rounded-2xl border border-zinc-150 p-6 shadow-sm">
            <h3 className="text-base font-semibold text-zinc-900 mb-4 flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-emerald-500" />
              Presença Perfeita (100% de Frequência)
            </h3>
            
            {perfectStudents.length === 0 ? (
              <div className="text-center py-8 border border-dashed border-zinc-200 rounded-xl bg-zinc-50/50">
                <Users className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
                <p className="text-sm text-zinc-500">Nenhum aluno com 100% de frequência no momento.</p>
                <p className="text-xs text-zinc-400 mt-1">Após registrar mais chamadas, as frequências perfeitas aparecerão aqui.</p>
              </div>
            ) : (
              <div className="max-h-60 overflow-y-auto pr-1 space-y-2">
                {perfectStudents.map(({ student, stats }) => (
                  <div 
                    key={student.id} 
                    className="flex items-center justify-between p-3 rounded-xl border border-emerald-100 bg-emerald-50/20"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <p className="text-sm font-medium text-zinc-900">
                        Nº {student.rollNumber} - {student.name}
                      </p>
                    </div>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-100 text-emerald-800">
                      {stats.present} Aulas
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Attendance Trend per Date */}
        <div className="bg-white rounded-2xl border border-zinc-150 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-zinc-900 mb-1 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-500" />
              Histórico de Frequência Diária
            </h3>
            <p className="text-xs text-zinc-500 mb-4">Taxa de presença registrada em cada dia de aula</p>
          </div>
          
          {dailyRates.length === 0 ? (
            <div className="text-center py-24 border border-dashed border-zinc-200 rounded-xl bg-zinc-50/50 my-auto">
              <Calendar className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
              <p className="text-sm text-zinc-500">Nenhum registro histórico disponível.</p>
              <p className="text-xs text-zinc-400 mt-1">Complete a chamada de hoje para ver os dados históricos.</p>
            </div>
          ) : (
            <div className="space-y-4 my-auto pr-1">
              <div className="space-y-3.5 max-h-96 overflow-y-auto">
                {/* Visual Custom Mini Chart List */}
                {dailyRates.slice().reverse().map(({ dateStr, rate, present, absent }) => {
                  const [year, month, day] = dateStr.split('-');
                  const shortDate = `${day}/${month}`;
                  
                  return (
                    <div key={dateStr} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-medium text-zinc-700">
                        <span>{shortDate}</span>
                        <span className="text-zinc-500">
                          {present} presentes • {absent} faltas
                        </span>
                        <span className={`font-semibold ${rate >= 75 ? 'text-emerald-600' : 'text-amber-600'}`}>
                          {rate}%
                        </span>
                      </div>
                      <div className="w-full bg-zinc-100 h-2.5 rounded-full overflow-hidden flex">
                        <div 
                          className="bg-emerald-500 h-full transition-all duration-500" 
                          style={{ width: `${rate}%` }} 
                        />
                        <div 
                          className="bg-rose-500 h-full transition-all duration-500" 
                          style={{ width: `${100 - rate}%` }} 
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-center gap-4 text-xs font-medium text-zinc-500 border-t border-zinc-100 pt-3 mt-3">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                  <span>Presença (%)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                  <span>Falta (%)</span>
                </div>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* Complete Historical Grid Table */}
      <div className="bg-white rounded-2xl border border-zinc-150 p-6 shadow-sm">
        <h3 className="text-base font-semibold text-zinc-900 mb-4 flex items-center gap-2">
          <Users className="w-5 h-5 text-indigo-500" />
          Frequência Geral Individual
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-zinc-100 text-zinc-500 text-xs font-medium">
                <th className="py-2.5 px-3 w-16">Nº</th>
                <th className="py-2.5 px-3">Nome</th>
                <th className="py-2.5 px-3 text-center">Presenças</th>
                <th className="py-2.5 px-3 text-center">Faltas</th>
                <th className="py-2.5 px-3 text-center">Justificadas</th>
                <th className="py-2.5 px-3 text-right">Taxa Geral</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-50">
              {studentStatsList.sort((a,b) => a.student.rollNumber - b.student.rollNumber).map(({ student, stats }) => (
                <tr key={student.id} className="hover:bg-zinc-50/50 transition-colors">
                  <td className="py-3 px-3 font-mono text-xs text-zinc-500">
                    {student.rollNumber}
                  </td>
                  <td className="py-3 px-3 font-medium text-zinc-900">
                    {student.name}
                  </td>
                  <td className="py-3 px-3 text-center font-semibold text-emerald-600">
                    {stats.present}
                  </td>
                  <td className="py-3 px-3 text-center font-semibold text-rose-600">
                    {stats.absent}
                  </td>
                  <td className="py-3 px-3 text-center font-medium text-amber-600">
                    {stats.excused}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <span 
                      className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold ${
                        totalClasses === 0 
                          ? 'bg-zinc-100 text-zinc-500' 
                          : stats.rate >= 90
                          ? 'bg-emerald-100 text-emerald-800'
                          : stats.rate >= 75
                          ? 'bg-zinc-100 text-zinc-700'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {totalClasses === 0 ? '-' : `${stats.rate}%`}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
