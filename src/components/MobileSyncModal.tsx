/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, Smartphone, Copy, Check, QrCode, CloudLightning, RefreshCw, SmartphoneIcon, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface MobileSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function MobileSyncModal({ isOpen, onClose }: MobileSyncModalProps) {
  const [copied, setCopied] = useState(false);
  
  // Use the actual current URL so the phone connects to this exact instance/database
  const currentUrl = window.location.href;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(currentUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) return null;

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(currentUrl)}`;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/65 backdrop-blur-xs">
        <motion.div
          id="mobile_sync_modal"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-2xl w-full max-w-xl shadow-xl border border-zinc-150 overflow-hidden flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="p-5 border-b border-zinc-150 flex items-center justify-between bg-zinc-50/50">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-zinc-900 tracking-tight">
                  Sincronizar com o Celular
                </h3>
                <p className="text-xs text-zinc-500 font-medium">
                  Use seu celular para fazer a chamada em tempo real
                </p>
              </div>
            </div>
            <button
              id="btn_close_sync"
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-6 space-y-6 overflow-y-auto">
            
            {/* Real-Time Explanation Card */}
            <div className="bg-emerald-50/70 border border-emerald-100 p-4 rounded-xl flex items-start gap-3 text-emerald-800">
              <CloudLightning className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5 animate-pulse" />
              <div className="text-xs font-semibold leading-relaxed">
                <p className="font-bold text-emerald-950 text-sm mb-0.5">Sincronização Ativa em Tempo Real</p>
                Como o aplicativo está conectado à nuvem do <strong className="text-emerald-950 font-bold">Firebase</strong>, você pode abrir esta chamada no celular e no computador simultaneamente. Qualquer presença que você marcar no celular aparecerá na tela do computador na mesma hora!
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              
              {/* QR Code Column */}
              <div className="flex flex-col items-center text-center p-4 bg-zinc-50 border border-zinc-100 rounded-2xl">
                <div className="relative p-2 bg-white rounded-xl shadow-xs border border-zinc-200">
                  <img
                    id="img_sync_qrcode"
                    src={qrCodeUrl}
                    alt="QR Code para Sincronização"
                    className="w-44 h-44 object-contain"
                    referrerPolicy="no-referrer"
                  />
                  {/* Decorative corner borders */}
                  <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-indigo-600 -translate-x-1 -translate-y-1 rounded-tl-xs"></div>
                  <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-indigo-600 translate-x-1 -translate-y-1 rounded-tr-xs"></div>
                  <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-indigo-600 -translate-x-1 translate-y-1 rounded-bl-xs"></div>
                  <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-indigo-600 translate-x-1 translate-y-1 rounded-br-xs"></div>
                </div>
                
                <span className="inline-flex items-center gap-1.5 mt-4 text-[10px] font-extrabold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-full uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-ping"></span>
                  Escaneie com a Câmera
                </span>
              </div>

              {/* Instructions Column */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                  Como Conectar em 3 Passos:
                </h4>
                
                <ol className="space-y-3.5">
                  <li className="flex items-start gap-3 text-xs text-zinc-600">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-zinc-900 text-white font-mono font-bold text-[10px] shrink-0 mt-0.5">
                      1
                    </span>
                    <div>
                      <strong className="text-zinc-800 font-bold block">Abra a câmera do celular</strong>
                      Aponte a câmera do seu smartphone (Android ou iPhone) para o QR Code ao lado.
                    </div>
                  </li>

                  <li className="flex items-start gap-3 text-xs text-zinc-600">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-zinc-900 text-white font-mono font-bold text-[10px] shrink-0 mt-0.5">
                      2
                    </span>
                    <div>
                      <strong className="text-zinc-800 font-bold block">Acesse o endereço da chamada</strong>
                      Toque no link ou na notificação que aparecer na tela do seu celular para abrir o diário.
                    </div>
                  </li>

                  <li className="flex items-start gap-3 text-xs text-zinc-600">
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-zinc-900 text-white font-mono font-bold text-[10px] shrink-0 mt-0.5">
                      3
                    </span>
                    <div>
                      <strong className="text-zinc-800 font-bold block">Fazer Chamada em Movimento</strong>
                      Pronto! Agora você pode caminhar pela sala e fazer a chamada no celular. O computador atualizará sozinho.
                    </div>
                  </li>
                </ol>
              </div>

            </div>

            {/* Copyable Link Section */}
            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3.5 space-y-2">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                Link de Acesso Direto (Envie por WhatsApp ou e-mail)
              </span>
              <div className="flex gap-2">
                <input
                  id="input_sync_url"
                  type="text"
                  readOnly
                  value={currentUrl}
                  className="flex-1 bg-white border border-zinc-200 rounded-lg px-3 py-2 text-xs font-mono text-zinc-500 focus:outline-hidden"
                />
                <button
                  id="btn_copy_sync_link"
                  onClick={handleCopyLink}
                  className={`px-3 py-2 text-xs font-bold rounded-lg cursor-pointer flex items-center gap-1.5 transition-all shadow-2xs ${
                    copied
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" />
                      Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copiar
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Cloud & Safety Badge */}
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-400 font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Conexão direta e segura criptografada SSL pelo Firebase Google Cloud</span>
            </div>

          </div>

          {/* Footer */}
          <div className="p-4 border-t border-zinc-150 bg-zinc-50 flex justify-end">
            <button
              id="btn_close_sync_footer"
              onClick={onClose}
              className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm"
            >
              Fechar Instruções
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
