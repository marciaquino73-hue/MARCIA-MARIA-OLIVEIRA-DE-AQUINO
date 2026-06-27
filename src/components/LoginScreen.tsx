/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { LogIn, GraduationCap, CheckCircle2, Shield, AlertCircle, Calendar } from 'lucide-react';
import { motion } from 'motion/react';

interface LoginScreenProps {
  onLoginSuccess?: () => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [error, setError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleGoogleSignIn = async () => {
    setIsLoggingIn(true);
    setError(null);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({
      prompt: 'select_account',
    });

    try {
      await signInWithPopup(auth, provider);
      if (onLoginSuccess) {
        onLoginSuccess();
      }
    } catch (err: any) {
      console.error('Google Auth Error:', err);
      // Friendly, non-technical errors
      if (err.code === 'auth/popup-blocked') {
        setError('O pop-up de login foi bloqueado pelo navegador. Por favor, permita pop-ups para este site.');
      } else if (err.code === 'auth/cancelled-popup-request') {
        setError('O login foi cancelado. Tente novamente.');
      } else if (err.code === 'auth/popup-closed-by-user') {
        setError('A janela de login foi fechada antes de concluir o acesso.');
      } else {
        setError('Não foi possível conectar com o Google. Verifique sua conexão e tente novamente.');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col justify-between p-4 sm:p-6 md:p-8 select-none">
      {/* Top Header branding (subtle) */}
      <div className="flex items-center gap-2 max-w-7xl mx-auto w-full py-2">
        <div className="w-8 h-8 rounded-lg bg-zinc-900 flex items-center justify-center text-white">
          <GraduationCap className="w-5 h-5" />
        </div>
        <span className="font-sans font-bold text-sm text-zinc-900 tracking-tight">Diário de Classe</span>
      </div>

      {/* Main Section */}
      <div className="flex-1 flex items-center justify-center py-12">
        <motion.div
          id="login_card"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md bg-white border border-zinc-150 rounded-2xl shadow-xl overflow-hidden flex flex-col"
        >
          {/* Header Visual */}
          <div className="p-8 text-center bg-zinc-50/50 border-b border-zinc-100 flex flex-col items-center">
            <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mb-4 border border-indigo-100 shadow-2xs">
              <GraduationCap className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-extrabold text-zinc-900 tracking-tight">
              Diário 1º Ano C
            </h1>
            <p className="text-zinc-500 text-xs font-semibold mt-1.5 max-w-xs">
              Sistema Multiusuário de Gestão Escolar e Histórico de Presenças em Tempo Real
            </p>
          </div>

          {/* Body Content */}
          <div className="p-8 space-y-6">
            
            {/* Value Propositions */}
            <div className="space-y-4">
              <div className="flex gap-3">
                <CheckCircle2 className="w-4.5 h-4.5 text-indigo-600 shrink-0 mt-0.5" />
                <div className="text-xs text-zinc-600">
                  <strong className="text-zinc-800 font-bold block">Banco de Dados Dedicado</strong>
                  Salve a chamada na nuvem automaticamente. Volte a qualquer momento exatamente de onde parou.
                </div>
              </div>

              <div className="flex gap-3">
                <CheckCircle2 className="w-4.5 h-4.5 text-indigo-600 shrink-0 mt-0.5" />
                <div className="text-xs text-zinc-600">
                  <strong className="text-zinc-800 font-bold block">Suporte Multiusuário Individual</strong>
                  Cada professor acessa apenas a sua própria lista de alunos, histórico e estatísticas de forma isolada.
                </div>
              </div>

              <div className="flex gap-3">
                <CheckCircle2 className="w-4.5 h-4.5 text-indigo-600 shrink-0 mt-0.5" />
                <div className="text-xs text-zinc-600">
                  <strong className="text-zinc-800 font-bold block">Sincronização com o Celular</strong>
                  Escaneie o QR Code e faça a chamada andando pela sala de aula usando seu smartphone em tempo real.
                </div>
              </div>
            </div>

            {/* Error Display */}
            {error && (
              <motion.div
                id="login_error"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="bg-rose-50 border border-rose-100 p-3 rounded-lg flex gap-2.5 text-rose-800 text-xs"
              >
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="font-medium leading-relaxed">{error}</span>
              </motion.div>
            )}

            {/* Google Sign-in Button */}
            <button
              id="btn_google_sign_in"
              onClick={handleGoogleSignIn}
              disabled={isLoggingIn}
              className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-sm rounded-xl cursor-pointer transition-all active:scale-[0.98] shadow-sm disabled:opacity-50"
            >
              {isLoggingIn ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  {/* Styled minimalist Google icon using vector path */}
                  <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
                  </svg>
                  <span>Entrar com o Google</span>
                </>
              )}
            </button>

          </div>

          {/* Secure Footer Badge */}
          <div className="p-4 bg-zinc-50 border-t border-zinc-100 flex items-center justify-center gap-1.5 text-[10px] text-zinc-400 font-semibold tracking-wide uppercase">
            <Shield className="w-3.5 h-3.5 text-zinc-400" />
            <span>Acesso Seguro via Google Accounts</span>
          </div>
        </motion.div>
      </div>

      {/* Footer copyright / info */}
      <div className="text-center py-2 text-[10px] text-zinc-400 font-medium max-w-7xl mx-auto w-full">
        Desenvolvido com tecnologia de nuvem em tempo real e segurança de ponta.
      </div>
    </div>
  );
}
