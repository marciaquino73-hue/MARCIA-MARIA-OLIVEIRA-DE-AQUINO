/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Student, AttendanceData, AttendanceStatus } from './types';
import { INITIAL_STUDENTS } from './data';
import {
  getLocalDateString,
  formatFullPortugueseDate,
  calculateStats,
  downloadAttendanceCSV
} from './utils';
import ManageStudentsModal from './components/ManageStudentsModal';
import StatsDashboard from './components/StatsDashboard';
import MobileSyncModal from './components/MobileSyncModal';
import {
  Calendar,
  Search,
  CheckCircle2,
  XCircle,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  Users,
  Settings,
  BarChart3,
  RefreshCw,
  Info,
  Check,
  AlertCircle,
  Smartphone,
  LogOut
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { collection, doc, onSnapshot, setDoc, deleteDoc, writeBatch, getDocs } from 'firebase/firestore';
import { db, auth } from './lib/firebase';
import { OperationType, handleFirestoreError } from './lib/firebaseError';
import LoginScreen from './components/LoginScreen';

export default function App() {
  // --- STATE ---
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [students, setStudents] = useState<Student[]>([]);
  const [attendanceData, setAttendanceData] = useState<AttendanceData>({});
  const [isLoading, setIsLoading] = useState(true);

  const [selectedDate, setSelectedDate] = useState<string>(() => getLocalDateString());
  const [currentTab, setCurrentTab] = useState<'roll' | 'stats'>('roll');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'present' | 'absent' | 'excused' | 'unmarked'>('all');
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [isMobileSyncOpen, setIsMobileSyncOpen] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showNotification = (message: string, type: 'success' | 'info' | 'error') => {
    setNotification({ message, type });
  };

  // --- AUTH STATE LISTENER ---
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setIsAuthLoading(false);
    });
    return () => unsubscribeAuth();
  }, []);

  // --- REAL-TIME FIRESTORE SYNCHRONIZATION ---
  useEffect(() => {
    if (!user) {
      setStudents([]);
      setAttendanceData({});
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    // 1. Listen to students collection in real-time
    const studentsCollectionRef = collection(db, 'users', user.uid, 'students');
    const unsubscribeStudents = onSnapshot(studentsCollectionRef, async (snapshot) => {
      let studentList: Student[] = [];
      snapshot.forEach(docSnapshot => {
        studentList.push(docSnapshot.data() as Student);
      });

      // Seed if database is completely empty (first run ever for this user)
      if (studentList.length === 0) {
        console.log(`Seeding initial student list from 1º C to Firestore for user ${user.uid}...`);
        try {
          const batch = writeBatch(db);
          INITIAL_STUDENTS.forEach(student => {
            const studentRef = doc(db, 'users', user.uid, 'students', student.id);
            batch.set(studentRef, student);
          });
          await batch.commit();
        } catch (error) {
          console.error('Error seeding initial students to Firestore:', error);
          handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/students`);
        }
      } else {
        // Sort students by rollNumber
        studentList.sort((a, b) => a.rollNumber - b.rollNumber);
        setStudents(studentList);
      }
      setIsLoading(false);
    }, (error) => {
      console.error('Students subscription error:', error);
      setIsLoading(false);
      showNotification('Erro de conexão ao carregar os alunos.', 'error');
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/students`);
    });

    // 2. Listen to attendance collection in real-time
    const attendanceCollectionRef = collection(db, 'users', user.uid, 'attendance');
    const unsubscribeAttendance = onSnapshot(attendanceCollectionRef, (snapshot) => {
      const attendanceMap: AttendanceData = {};
      snapshot.forEach(docSnapshot => {
        const data = docSnapshot.data();
        if (data && data.records) {
          attendanceMap[docSnapshot.id] = data.records;
        }
      });
      setAttendanceData(attendanceMap);
    }, (error) => {
      console.error('Attendance subscription error:', error);
      showNotification('Erro de conexão ao carregar as presenças.', 'error');
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/attendance`);
    });

    return () => {
      unsubscribeStudents();
      unsubscribeAttendance();
    };
  }, [user]);

  // --- AUTO-NOTIFICATION DISMISS ---
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // --- REBUILD ROLL NUMBERS (Alphabetical ordering helper) ---
  const rebuildRollNumbers = (studentList: Student[]): Student[] => {
    return [...studentList]
      .sort((a, b) => a.name.localeCompare(b.name, 'pt', { sensitivity: 'base' }))
      .map((student, index) => ({
        ...student,
        rollNumber: index + 1
      }));
  };

  // --- HANDLERS FOR STUDENTS ---
  const handleAddStudent = async (name: string) => {
    if (!user) return;
    const newId = `stud-${Date.now()}`;
    const tempStudent: Student = {
      id: newId,
      name,
      rollNumber: students.length + 1,
      active: true,
      status: 'active'
    };

    const updatedList = rebuildRollNumbers([...students, tempStudent]);

    try {
      const batch = writeBatch(db);
      updatedList.forEach(s => {
        batch.set(doc(db, 'users', user.uid, 'students', s.id), s);
      });
      await batch.commit();
      showNotification(`Aluno "${name}" adicionado com sucesso!`, 'success');
    } catch (err) {
      console.error('Error adding student:', err);
      showNotification('Erro ao salvar novo aluno no servidor.', 'error');
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/students`);
    }
  };

  const handleUpdateStudent = async (id: string, name: string) => {
    if (!user) return;
    const updatedList = students.map(s => s.id === id ? { ...s, name } : s);
    const rebuiltList = rebuildRollNumbers(updatedList);

    try {
      const batch = writeBatch(db);
      rebuiltList.forEach(s => {
        batch.set(doc(db, 'users', user.uid, 'students', s.id), s);
      });
      await batch.commit();
      showNotification('Nome do aluno atualizado com sucesso!', 'success');
    } catch (err) {
      console.error('Error updating student:', err);
      showNotification('Erro ao atualizar aluno no servidor.', 'error');
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/students`);
    }
  };

  const handleDeleteStudent = async (id: string) => {
    if (!user) return;
    const student = students.find(s => s.id === id);
    const remainingStudents = students.filter(s => s.id !== id);
    const rebuiltList = rebuildRollNumbers(remainingStudents);

    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', user.uid, 'students', id));
      rebuiltList.forEach(s => {
        batch.set(doc(db, 'users', user.uid, 'students', s.id), s);
      });
      await batch.commit();
      showNotification(`Aluno "${student?.name || ''}" removido da turma.`, 'info');
    } catch (err) {
      console.error('Error deleting student:', err);
      showNotification('Erro ao remover aluno no servidor.', 'error');
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/students`);
    }
  };

  // --- ATTENDANCE MODIFIERS ---
  const handleMarkStatus = async (studentId: string, status: AttendanceStatus) => {
    if (!user) return;
    const currentDayRecord = attendanceData[selectedDate] ? { ...attendanceData[selectedDate] } : {};

    if (currentDayRecord[studentId] === status) {
      delete currentDayRecord[studentId];
    } else {
      currentDayRecord[studentId] = status;
    }

    try {
      await setDoc(doc(db, 'users', user.uid, 'attendance', selectedDate), {
        date: selectedDate,
        records: currentDayRecord
      });
    } catch (err) {
      console.error('Error updating attendance:', err);
      showNotification('Erro ao salvar presença no servidor.', 'error');
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/attendance/${selectedDate}`);
    }
  };

  const handleMarkAll = async (status: AttendanceStatus) => {
    if (!user) return;
    const activeStudents = students.filter(s => s.active);
    const currentDayRecord = attendanceData[selectedDate] ? { ...attendanceData[selectedDate] } : {};

    activeStudents.forEach(student => {
      currentDayRecord[student.id] = status;
    });

    try {
      await setDoc(doc(db, 'users', user.uid, 'attendance', selectedDate), {
        date: selectedDate,
        records: currentDayRecord
      });
      showNotification(
        `Todos os alunos ativos foram marcados como ${
          status === 'present' ? 'Presentes' : status === 'absent' ? 'Ausentes' : 'Justificados'
        }.`,
        'success'
      );
    } catch (err) {
      console.error('Error marking all:', err);
      showNotification('Erro ao salvar presença coletiva no servidor.', 'error');
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/attendance/${selectedDate}`);
    }
  };

  const handleClearDayRecords = async () => {
    if (!user) return;
    if (confirm('Tem certeza que deseja limpar todos os registros de presença deste dia?')) {
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'attendance', selectedDate));
        showNotification('Presenças do dia limpas com sucesso.', 'info');
      } catch (err) {
        console.error('Error clearing attendance for date:', err);
        showNotification('Erro ao limpar presenças no servidor.', 'error');
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/attendance/${selectedDate}`);
      }
    }
  };

  const handleResetApp = async () => {
    if (!user) return;
    if (confirm('ATENÇÃO: Isso apagará TODOS os alunos e histórico de chamadas e restaurará as configurações originais da turma na nuvem. Deseja continuar?')) {
      try {
        const batch = writeBatch(db);

        // Delete existing student documents in batch
        let studentsSnapshot;
        try {
          studentsSnapshot = await getDocs(collection(db, 'users', user.uid, 'students'));
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/students`);
          return;
        }

        studentsSnapshot.forEach(studentDoc => {
          batch.delete(studentDoc.ref);
        });

        // Delete existing attendance records in batch
        let attendanceSnapshot;
        try {
          attendanceSnapshot = await getDocs(collection(db, 'users', user.uid, 'attendance'));
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, `users/${user.uid}/attendance`);
          return;
        }

        attendanceSnapshot.forEach(attDoc => {
          batch.delete(attDoc.ref);
        });

        // Seed with initial students again
        INITIAL_STUDENTS.forEach(student => {
          batch.set(doc(db, 'users', user.uid, 'students', student.id), student);
        });

        await batch.commit();

        setSelectedDate(getLocalDateString());
        setCurrentTab('roll');
        setSearchQuery('');
        setStatusFilter('all');
        showNotification('Diário de Classe redefinido para o padrão com sucesso!', 'success');
      } catch (err) {
        console.error('Error resetting cloud app data:', err);
        showNotification('Erro ao redefinir os dados no servidor.', 'error');
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/students`);
      }
    }
  };

  // --- DATE NAVIGATION ---
  const changeDateByDays = (days: number) => {
    const [year, month, day] = selectedDate.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    date.setDate(date.getDate() + days);
    setSelectedDate(getLocalDateString(date));
  };

  const jumpToToday = () => {
    setSelectedDate(getLocalDateString());
  };

  // --- STATS FOR SELECTED DATE ---
  const currentDayStats = useMemo(() => {
    return calculateStats(students, attendanceData[selectedDate] || {});
  }, [students, attendanceData, selectedDate]);

  // --- FILTERED STUDENTS FOR THE CURRENT ROW ---
  const filteredStudents = useMemo(() => {
    const dayRecord = attendanceData[selectedDate] || {};

    return students
      .filter(student => {
        // Apply search query filter
        const matchesSearch = student.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                             student.rollNumber.toString() === searchQuery.trim();
        if (!matchesSearch) return false;

        // Apply status filter
        const status = dayRecord[student.id];
        if (statusFilter === 'all') return true;
        if (statusFilter === 'present') return status === 'present';
        if (statusFilter === 'absent') return status === 'absent';
        if (statusFilter === 'excused') return status === 'excused';
        if (statusFilter === 'unmarked') return student.active && !status;

        return true;
      })
      .sort((a, b) => a.rollNumber - b.rollNumber);
  }, [students, attendanceData, selectedDate, searchQuery, statusFilter]);

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
        <p className="mt-4 text-xs font-semibold text-zinc-500">Iniciando ambiente seguro...</p>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans antialiased pb-16">
      
      {/* Header Bar */}
      <header className="bg-white border-b border-zinc-200 sticky top-0 z-40 shadow-xs">
        <div className="max-w-5xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Logo / Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm">
              <Check className="w-6 h-6 stroke-[3]" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-zinc-900 tracking-tight leading-none">
                Diário de Classe • 1º C
              </h1>
              <p className="text-xs text-zinc-500 font-medium mt-1">
                Controle de Chamada & Estatísticas • Junho
              </p>
            </div>
          </div>

          {/* Navigation Tabs (Single-view switches) */}
          <div className="flex bg-zinc-100 p-1 rounded-xl w-full sm:w-auto">
            <button
              id="tab_roll"
              onClick={() => setCurrentTab('roll')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                currentTab === 'roll'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <Users className="w-4 h-4" />
              Fazer Chamada
            </button>
            <button
              id="tab_stats"
              onClick={() => setCurrentTab('stats')}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                currentTab === 'stats'
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Estatísticas
            </button>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              id="btn_mobile_sync"
              onClick={() => setIsMobileSyncOpen(true)}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 hover:text-indigo-800 text-xs font-bold rounded-lg transition-colors cursor-pointer border border-indigo-150 shadow-2xs"
              title="Sincronizar chamada em tempo real com o celular"
            >
              <Smartphone className="w-4 h-4 text-indigo-600 shrink-0" />
              Sincronizar Celular
            </button>
            <button
              id="btn_export_csv"
              onClick={() => downloadAttendanceCSV(students, attendanceData)}
              disabled={Object.keys(attendanceData).length === 0}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-3 py-2 border border-zinc-200 hover:border-zinc-300 disabled:opacity-50 disabled:cursor-not-allowed bg-white text-zinc-700 hover:text-zinc-900 text-xs font-semibold rounded-lg transition-colors cursor-pointer shadow-2xs"
              title="Exportar dados consolidados em planilha Excel/CSV"
            >
              <Download className="w-4 h-4" />
              Exportar Excel
            </button>
             <button
              id="btn_manage_students"
              onClick={() => setIsManageModalOpen(true)}
              className="flex items-center justify-center gap-2 px-3 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer shadow-sm shrink-0"
            >
              <Settings className="w-4 h-4" />
              Turma
            </button>

            {/* User Profile Info & Logout */}
            <div className="flex items-center gap-2 sm:gap-3 pl-2 sm:pl-3 border-l border-zinc-200 shrink-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Usuário'}
                  className="w-8 h-8 rounded-full border border-zinc-200"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-600 font-bold text-xs border border-zinc-200">
                  {user.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
                </div>
              )}
              <div className="hidden lg:block text-left">
                <p className="text-xs font-bold text-zinc-900 leading-none">
                  {user.displayName || 'Professor(a)'}
                </p>
                <p className="text-[10px] text-zinc-400 font-semibold leading-none mt-0.5">
                  {user.email}
                </p>
              </div>
              <button
                id="btn_sign_out"
                onClick={() => signOut(auth)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                title="Sair do Diário"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-5xl mx-auto px-4 mt-6">
        
        {/* Toast Notification Banner */}
        <AnimatePresence>
          {notification && (
            <motion.div
              id="toast_notification"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className={`mb-6 p-4 rounded-xl shadow-md border flex items-center gap-3 ${
                notification.type === 'success'
                  ? 'bg-emerald-50 border-emerald-100 text-emerald-800'
                  : notification.type === 'error'
                  ? 'bg-rose-50 border-rose-100 text-rose-800'
                  : 'bg-indigo-50 border-indigo-100 text-indigo-800'
              }`}
            >
              <CheckCircle2 className={`w-5 h-5 shrink-0 ${notification.type === 'success' ? 'text-emerald-600' : 'text-indigo-600'}`} />
              <span className="text-sm font-semibold">{notification.message}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* View Router */}
        {currentTab === 'stats' ? (
          <StatsDashboard
            students={students}
            attendanceData={attendanceData}
            onBack={() => setCurrentTab('roll')}
          />
        ) : (
          <div className="space-y-6">

            {/* Date Picker Bar & Summary Indicator */}
            <div className="bg-white rounded-2xl border border-zinc-150 p-4 md:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              
              {/* Date Nav Controls */}
              <div className="space-y-1">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                  Dia Selecionado
                </span>
                <div className="flex items-center gap-2">
                  <button
                    id="btn_prev_day"
                    onClick={() => changeDateByDays(-1)}
                    className="p-2 rounded-xl border border-zinc-200 hover:bg-zinc-50 transition-colors cursor-pointer"
                    title="Dia Anterior"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  
                  <div className="relative">
                    <input
                      id="input_date_picker"
                      type="date"
                      value={selectedDate}
                      onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                      className="bg-zinc-50 border border-zinc-200 font-semibold text-zinc-800 rounded-xl px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer pr-8"
                    />
                  </div>

                  <button
                    id="btn_next_day"
                    onClick={() => changeDateByDays(1)}
                    className="p-2 rounded-xl border border-zinc-200 hover:bg-zinc-50 transition-colors cursor-pointer"
                    title="Próximo Dia"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  {selectedDate !== getLocalDateString() && (
                    <button
                      id="btn_jump_today"
                      onClick={jumpToToday}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 px-2 py-1 rounded-md hover:bg-indigo-50 transition-colors cursor-pointer"
                    >
                      Ir para Hoje
                    </button>
                  )}
                </div>
                <p className="text-xs font-semibold text-zinc-500 mt-1 pl-1">
                  {formatFullPortugueseDate(selectedDate)}
                </p>
              </div>

              {/* Day Metrics Quick Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-zinc-50 p-3 rounded-xl border border-zinc-100">
                <div className="text-center px-3 py-1.5 border-r border-zinc-200/50 last:border-0">
                  <p className="text-xs text-zinc-500 font-medium">Presentes</p>
                  <p className="text-lg font-bold text-emerald-600">{currentDayStats.presentCount}</p>
                </div>
                <div className="text-center px-3 py-1.5 border-r border-zinc-200/50 last:border-0">
                  <p className="text-xs text-zinc-500 font-medium">Faltas</p>
                  <p className="text-lg font-bold text-rose-600">{currentDayStats.absentCount}</p>
                </div>
                <div className="text-center px-3 py-1.5 border-r border-zinc-200/50 last:border-0">
                  <p className="text-xs text-zinc-500 font-medium">Justificados</p>
                  <p className="text-lg font-bold text-amber-600">{currentDayStats.excusedCount}</p>
                </div>
                <div className="text-center px-3 py-1.5">
                  <p className="text-xs text-zinc-500 font-medium">Pendente</p>
                  <p className={`text-lg font-bold ${currentDayStats.unmarkedCount > 0 ? 'text-indigo-600' : 'text-zinc-400'}`}>
                    {currentDayStats.unmarkedCount}
                  </p>
                </div>
              </div>

              {/* Attendance dial indicator */}
              <div className="flex items-center gap-3.5 pl-2">
                <div className="relative w-14 h-14 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center">
                  <span className="text-sm font-bold text-indigo-700">{currentDayStats.attendanceRate}%</span>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-zinc-800 uppercase tracking-wider">Frequência Diária</h4>
                  <p className="text-xs text-zinc-500 font-medium mt-0.5">Excluindo justificativas</p>
                </div>
              </div>

            </div>

            {/* Incomplete Day Callout Notification */}
            {currentDayStats.unmarkedCount > 0 && (
              <div className="bg-indigo-50/50 border border-indigo-100/70 p-3.5 rounded-xl flex items-center justify-between gap-3 text-indigo-800">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <AlertCircle className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>A chamada de hoje possui {currentDayStats.unmarkedCount} alunos sem registro.</span>
                </div>
                <button
                  id="btn_auto_present"
                  onClick={() => handleMarkAll('present')}
                  className="text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg shadow-2xs transition-colors cursor-pointer shrink-0"
                >
                  Marcar restantes como Presentes
                </button>
              </div>
            )}

            {/* List and Search/Filters Panel */}
            <div className="bg-white rounded-2xl border border-zinc-150 shadow-sm overflow-hidden">
              
              {/* Toolbar */}
              <div className="p-4 md:p-6 border-b border-zinc-150 bg-zinc-50/50 flex flex-col md:flex-row items-center justify-between gap-4">
                
                {/* Search Bar */}
                <div className="relative w-full md:w-72">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="input_search_student"
                    type="text"
                    placeholder="Buscar por nome ou Nº..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-white border border-zinc-200 rounded-xl pl-9 pr-4 py-2 text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder-zinc-400 text-zinc-800"
                  />
                  {searchQuery && (
                    <button
                      id="btn_clear_search"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-400 hover:text-zinc-600 cursor-pointer"
                    >
                      Limpar
                    </button>
                  )}
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto justify-start md:justify-end">
                  <span className="text-xs font-bold text-zinc-400 mr-1.5 uppercase hidden sm:inline">Exibir:</span>
                  {[
                    { id: 'all', label: 'Todos' },
                    { id: 'present', label: 'Presentes' },
                    { id: 'absent', label: 'Ausentes' },
                    { id: 'excused', label: 'Justificados' },
                    { id: 'unmarked', label: 'Pendentes' }
                  ].map(f => (
                    <button
                      key={f.id}
                      id={`btn_filter_${f.id}`}
                      onClick={() => setStatusFilter(f.id as any)}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                        statusFilter === f.id
                          ? 'bg-zinc-900 text-white shadow-2xs'
                          : 'bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

              </div>

              {/* Bulk operations row */}
              <div className="px-4 md:px-6 py-3 border-b border-zinc-150 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-zinc-500">
                <div className="flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-zinc-400 shrink-0" />
                  <span>Dica: Clique no botão ativo para remover a marcação.</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400">Atalhos:</span>
                  <button
                    id="btn_bulk_present"
                    onClick={() => handleMarkAll('present')}
                    className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 px-2 py-1 rounded-md transition-all cursor-pointer"
                  >
                    Todos Presentes
                  </button>
                  <span className="text-zinc-200">|</span>
                  <button
                    id="btn_bulk_absent"
                    onClick={() => handleMarkAll('absent')}
                    className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2 py-1 rounded-md transition-all cursor-pointer"
                  >
                    Todos Ausentes
                  </button>
                  <span className="text-zinc-200">|</span>
                  <button
                    id="btn_clear_day"
                    onClick={handleClearDayRecords}
                    className="text-zinc-600 hover:text-zinc-800 hover:bg-zinc-100 px-2 py-1 rounded-md transition-all cursor-pointer"
                  >
                    Limpar Dia
                  </button>
                </div>
              </div>

              {/* Student Rows List */}
              <div className="divide-y divide-zinc-100">
                {isLoading ? (
                  <div className="text-center py-20 text-zinc-500">
                    <div className="flex flex-col items-center justify-center">
                      <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mb-3" />
                      <p className="text-sm font-semibold text-zinc-700">Sincronizando com a Nuvem...</p>
                      <p className="text-xs text-zinc-400 mt-1">Carregando lista de chamada em tempo real</p>
                    </div>
                  </div>
                ) : filteredStudents.length === 0 ? (
                  <div className="text-center py-16 text-zinc-500">
                    <div className="max-w-xs mx-auto">
                      <HelpCircle className="w-10 h-10 text-zinc-300 mx-auto mb-3" />
                      <p className="text-sm font-semibold text-zinc-700">Nenhum aluno encontrado</p>
                      <p className="text-xs text-zinc-400 mt-1">
                        Não encontramos resultados que correspondam à busca ou filtro de exibição selecionado.
                      </p>
                      {statusFilter !== 'all' || searchQuery ? (
                        <button
                          id="btn_reset_filters"
                          onClick={() => { setStatusFilter('all'); setSearchQuery(''); }}
                          className="mt-4 text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                        >
                          Limpar todos os filtros
                        </button>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  filteredStudents.map((student) => {
                    const status = attendanceData[selectedDate]?.[student.id];
                    const isInactive = !student.active;

                    return (
                      <div
                        key={student.id}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between px-4 md:px-6 py-3.5 gap-3 hover:bg-zinc-50/50 transition-colors ${
                          isInactive
                            ? 'bg-zinc-50/50 opacity-65 select-none'
                            : status === 'present'
                            ? 'bg-emerald-50/10'
                            : status === 'absent'
                            ? 'bg-rose-50/10'
                            : status === 'excused'
                            ? 'bg-amber-50/10'
                            : ''
                        }`}
                      >
                        {/* Student Roll Number & Name */}
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          <span className="font-mono text-xs text-zinc-400 font-bold w-6 shrink-0 text-center bg-zinc-100 py-1 px-1.5 rounded-md">
                            {student.rollNumber}
                          </span>
                          <span className={`text-sm font-bold truncate ${isInactive ? 'text-zinc-400 line-through' : 'text-zinc-800'}`}>
                            {student.name}
                          </span>
                          
                          {/* Inactive Badges */}
                          {isInactive && (
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                              student.status === 'transferred'
                                ? 'bg-zinc-150 text-zinc-600'
                                : student.status === 'canceled'
                                ? 'bg-rose-100 text-rose-700'
                                : student.status === 'reallocated'
                                ? 'bg-purple-100 text-purple-700'
                                : 'bg-zinc-100 text-zinc-500'
                            }`}>
                              {student.status === 'transferred' && 'Transferido(a)'}
                              {student.status === 'canceled' && 'Cancelado'}
                              {student.status === 'reallocated' && 'Remanejado(a)'}
                              {!student.status && 'Inativo'}
                            </span>
                          )}
                        </div>

                        {/* Attendance Toggle Buttons */}
                        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                          {isInactive ? (
                            <span className="text-xs font-semibold text-zinc-400 italic flex items-center gap-1 bg-zinc-100 px-3 py-1.5 rounded-lg border border-zinc-200">
                              <AlertCircle className="w-3.5 h-3.5 text-zinc-400" />
                              Lançamentos Suspensos
                            </span>
                          ) : (
                            <>
                              {/* Presente */}
                              <button
                                id={`btn_attendance_${student.id}_present`}
                                onClick={() => handleMarkStatus(student.id, 'present')}
                                className={`flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                                  status === 'present'
                                    ? 'bg-emerald-500 text-white shadow-sm ring-2 ring-emerald-500/20'
                                    : 'bg-zinc-50 border border-zinc-200 text-zinc-500 hover:border-emerald-200 hover:text-emerald-600 hover:bg-emerald-50/30'
                                }`}
                              >
                                <CheckCircle2 className="w-4 h-4 shrink-0" />
                                <span>Presença</span>
                              </button>

                              {/* Ausente */}
                              <button
                                id={`btn_attendance_${student.id}_absent`}
                                onClick={() => handleMarkStatus(student.id, 'absent')}
                                className={`flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                                  status === 'absent'
                                    ? 'bg-rose-500 text-white shadow-sm ring-2 ring-rose-500/20'
                                    : 'bg-zinc-50 border border-zinc-200 text-zinc-500 hover:border-rose-200 hover:text-rose-600 hover:bg-rose-50/30'
                                }`}
                              >
                                <XCircle className="w-4 h-4 shrink-0" />
                                <span>Falta</span>
                              </button>

                              {/* Justificado */}
                              <button
                                id={`btn_attendance_${student.id}_excused`}
                                onClick={() => handleMarkStatus(student.id, 'excused')}
                                className={`flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                                  status === 'excused'
                                    ? 'bg-amber-500 text-white shadow-sm ring-2 ring-amber-500/20'
                                    : 'bg-zinc-50 border border-zinc-200 text-zinc-500 hover:border-amber-200 hover:text-amber-600 hover:bg-amber-50/30'
                                }`}
                              >
                                <HelpCircle className="w-4 h-4 shrink-0" />
                                <span className="hidden sm:inline">Justificada</span>
                                <span className="sm:hidden">Justif.</span>
                              </button>
                            </>
                          )}
                        </div>

                      </div>
                    );
                  })
                )}
              </div>

              {/* List Footer Count */}
              <div className="p-4 md:p-6 bg-zinc-50 border-t border-zinc-150 text-xs font-medium text-zinc-500 flex items-center justify-between">
                <span>Exibindo {filteredStudents.length} de {students.length} alunos cadastrados</span>
                <span>Turma: 1º Ano C (Ensino Médio)</span>
              </div>

            </div>

            {/* Quick Tips and Recovery Settings Panel */}
            <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-zinc-900">Configurações Locais de Salvamento</h4>
                  <p className="text-xs text-zinc-500 mt-1 max-w-xl">
                    Todos os seus lançamentos e alterações da turma são salvos instantaneamente no navegador. Você pode redefinir o sistema para limpar todo o histórico e iniciar do zero se desejar.
                  </p>
                </div>
              </div>
              <button
                id="btn_reset_all"
                onClick={handleResetApp}
                className="flex items-center justify-center gap-1.5 px-3.5 py-2 border border-rose-200 hover:border-rose-300 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-bold cursor-pointer transition-all shrink-0 shadow-2xs"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Limpar Aplicativo
              </button>
            </div>

          </div>
        )}

      </main>

      {/* Overlay Modal: Manage Students */}
      <ManageStudentsModal
        isOpen={isManageModalOpen}
        onClose={() => setIsManageModalOpen(false)}
        students={students}
        onAddStudent={handleAddStudent}
        onUpdateStudent={handleUpdateStudent}
        onDeleteStudent={handleDeleteStudent}
      />

      {/* Overlay Modal: Mobile Sync */}
      <MobileSyncModal
        isOpen={isMobileSyncOpen}
        onClose={() => setIsMobileSyncOpen(false)}
      />

    </div>
  );
}
