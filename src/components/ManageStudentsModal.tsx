/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Student } from '../types';
import { X, Plus, Trash2, Edit2, Check, UserPlus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ManageStudentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  onAddStudent: (name: string) => void;
  onUpdateStudent: (id: string, name: string) => void;
  onDeleteStudent: (id: string) => void;
}

export default function ManageStudentsModal({
  isOpen,
  onClose,
  students,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent
}: ManageStudentsModalProps) {
  const [newStudentName, setNewStudentName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentName.trim()) return;
    onAddStudent(newStudentName.trim());
    setNewStudentName('');
  };

  const startEditing = (student: Student) => {
    setEditingId(student.id);
    setEditingName(student.name);
  };

  const handleSaveEdit = (id: string) => {
    if (!editingName.trim()) return;
    onUpdateStudent(id, editingName.trim());
    setEditingId(null);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/60 backdrop-blur-xs">
        <motion.div
          id="student_manager_modal"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-2xl w-full max-w-lg shadow-xl border border-zinc-150 overflow-hidden flex flex-col max-h-[85vh]"
        >
          {/* Header */}
          <div className="p-5 border-b border-zinc-150 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-zinc-900 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-indigo-600" />
                Gerenciar Alunos da Turma
              </h3>
              <p className="text-xs text-zinc-500 mt-1">
                Adicione, edite ou remova alunos cadastrados na lista.
              </p>
            </div>
            <button
              id="btn_close_manager"
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Add Student Form */}
          <form onSubmit={handleAdd} className="p-5 bg-zinc-50/50 border-b border-zinc-150 flex gap-2">
            <input
              id="input_add_student"
              type="text"
              placeholder="Nome completo do aluno"
              value={newStudentName}
              onChange={(e) => setNewStudentName(e.target.value)}
              className="flex-1 bg-white border border-zinc-200 rounded-xl px-4 py-2.5 text-sm font-medium placeholder-zinc-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
            />
            <button
              id="btn_add_student"
              type="submit"
              disabled={!newStudentName.trim()}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl px-4 py-2.5 flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Adicionar
            </button>
          </form>

          {/* Student List */}
          <div className="flex-1 overflow-y-auto p-5 space-y-2">
            <div className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
              Lista de Alunos ({students.length})
            </div>
            
            {students.length === 0 ? (
              <div className="text-center py-12 text-zinc-500">
                <p className="text-sm">Nenhum aluno cadastrado nesta turma.</p>
                <p className="text-xs text-zinc-400 mt-1">Use o campo acima para adicionar o primeiro aluno.</p>
              </div>
            ) : (
              [...students]
                .sort((a, b) => a.rollNumber - b.rollNumber)
                .map((student) => (
                  <div
                    key={student.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-zinc-100 bg-white hover:border-zinc-200 transition-all"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0 mr-4">
                      <span className="font-mono text-xs text-zinc-400 font-semibold w-6 shrink-0">
                        {student.rollNumber}
                      </span>
                      {editingId === student.id ? (
                        <input
                          id={`input_edit_${student.id}`}
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveEdit(student.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          className="flex-1 bg-zinc-50 border border-zinc-200 rounded-lg px-2.5 py-1 text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                          autoFocus
                        />
                      ) : (
                        <span className="text-sm font-semibold text-zinc-800 truncate">
                          {student.name}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {editingId === student.id ? (
                        <>
                          <button
                            id={`btn_save_edit_${student.id}`}
                            onClick={() => handleSaveEdit(student.id)}
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                            title="Salvar alteração"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            id={`btn_cancel_edit_${student.id}`}
                            onClick={() => setEditingId(null)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-100 transition-colors cursor-pointer"
                            title="Cancelar"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            id={`btn_edit_${student.id}`}
                            onClick={() => startEditing(student)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                            title="Editar nome"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            id={`btn_delete_${student.id}`}
                            onClick={() => {
                              if (confirm(`Tem certeza que deseja remover ${student.name} da turma?`)) {
                                onDeleteStudent(student.id);
                              }
                            }}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Remover aluno"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
            )}
          </div>

          {/* Footer info */}
          <div className="p-4 bg-zinc-50 border-t border-zinc-150 text-center text-xs text-zinc-400 font-medium">
            Os números de chamada são ordenados alfabeticamente de forma automática.
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
