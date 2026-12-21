import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { BottomNavigation } from './BottomNavigation';
import { SplitApprovalModal } from './SplitApprovalModal';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { toast, pendingSplitForCurrentUser, pendingMemberInviteForCurrentUser } = useApp();
  const [splitModalOpen, setSplitModalOpen] = useState(false);

  useEffect(() => {
    if (pendingSplitForCurrentUser || pendingMemberInviteForCurrentUser) {
      setSplitModalOpen(true);
    }
  }, [pendingSplitForCurrentUser?.splitId, pendingMemberInviteForCurrentUser?.inviteId]);

  return (
    <div className="min-h-screen bg-white text-gray-900 pb-20 transition-colors dark:bg-[#0f0f10] dark:text-gray-100 lg:pb-12">
      <Navbar onOpenSplitApproval={() => setSplitModalOpen(true)} />
      <div className="mx-auto flex max-w-7xl gap-8 px-6 py-8 md:px-10 md:py-10">
        <Sidebar />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
      <BottomNavigation />
      <SplitApprovalModal
        open={splitModalOpen}
        onClose={() => setSplitModalOpen(false)}
      />

      {/* Floating Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-20 right-4 z-50 flex items-center gap-2.5 rounded-2xl bg-gray-900 px-4 py-3 text-sm font-semibold text-white shadow-xl lg:bottom-6 lg:right-6"
          >
            {toast.type === 'success' && <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400" />}
            {toast.type === 'error' && <XCircle className="h-4.5 w-4.5 text-red-400" />}
            {toast.type === 'info' && <Info className="h-4.5 w-4.5 text-swiggy-orange" />}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
