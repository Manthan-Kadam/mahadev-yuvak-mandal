import React, { useState, useEffect, useRef } from 'react';
import { Phone, Mail, Sparkles } from 'lucide-react';
import { Header } from './components/Header';
import { StatsOverview } from './components/StatsOverview';
import { MembersMatrix } from './components/MembersMatrix';
import { PaymentModal } from './components/PaymentModal';
import { AddMemberModal } from './components/AddMemberModal';
import { WhatsAppAutomationModal } from './components/WhatsAppAutomationModal';
import { ExpensesTracker } from './components/ExpensesTracker';
import { MemberPassbookView } from './components/MemberPassbookView';
import { UpiSettingsModal } from './components/UpiSettingsModal';
import { MonthlyReminderBanner } from './components/MonthlyReminderBanner';
import { AutoReminderQueueModal } from './components/AutoReminderQueueModal';
import { WhatsAppBotModal } from './components/WhatsAppBotModal';
import { SelfJoinModal } from './components/SelfJoinModal';
import { ArchivedMembersModal } from './components/ArchivedMembersModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { AdminLoginModal } from './components/AdminLoginModal';
import { 
  loadStoredData, 
  saveToStorage, 
  exportToJsonFile, 
  exportToCsv 
} from './utils/storage';
import { getApiUrl, getStoredAdminPin, clearStoredAdminPin, setStoredAdminPin, getAdminHeaders } from './utils/api';
import { INITIAL_MEMBERS, INITIAL_EXPENSES, INITIAL_SETTINGS, DEFAULT_MONTHS } from './data/initialData';

export function App() {
  const [initial] = useState(() => loadStoredData());

  const [members, setMembers] = useState(() => {
    return Array.isArray(initial.members) ? initial.members : INITIAL_MEMBERS;
  });
  const [archivedMembers, setArchivedMembers] = useState(() => {
    return (initial.archivedMembers && Array.isArray(initial.archivedMembers)) ? initial.archivedMembers : [];
  });
  const [expenses, setExpenses] = useState(() => {
    return (initial.expenses && initial.expenses.length > 0) ? initial.expenses : INITIAL_EXPENSES;
  });
  const [settings, setSettings] = useState(initial.settings);
  const [months, setMonths] = useState(initial.months);
  const [lang, setLang] = useState(initial.lang || 'gu');
  
  // Default active month: 'm2' (November 2026 - current cycle month)
  const [activeMonth, setActiveMonth] = useState('m2');
  const [activeTab, setActiveTab] = useState('matrix'); // 'matrix', 'expenses', 'members'

  // Modals state
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);

  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [paymentModalData, setPaymentModalData] = useState({ member: null, month: null });

  const [isWhatsAppOpen, setIsWhatsAppOpen] = useState(false);
  const [isUpiSettingsOpen, setIsUpiSettingsOpen] = useState(false);
  const [isAutoReminderOpen, setIsAutoReminderOpen] = useState(false);
  const [isBotModalOpen, setIsBotModalOpen] = useState(false);
  const [isSelfJoinOpen, setIsSelfJoinOpen] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(() => Boolean(getStoredAdminPin()));
  const [isAdminLoginOpen, setIsAdminLoginOpen] = useState(false);
  const [adminPromptReason, setAdminPromptReason] = useState('');
  const [deleteModalState, setDeleteModalState] = useState({
    isOpen: false,
    mode: 'single',
    member: null,
    totalPaid: 0
  });
  const [isDeletingMember, setIsDeletingMember] = useState(false);

  // Sync guard refs to prevent stale background polls from overwriting local deletions/edits
  const mutationSeqRef = useRef(0);
  const lastMutationTimeRef = useRef(0);
  const isSyncingMutationRef = useRef(false);
  const hasLocalMutationRef = useRef(false);
  const pendingAdminActionRef = useRef(null);

  const markLocalMutation = () => {
    mutationSeqRef.current += 1;
    lastMutationTimeRef.current = Date.now();
    hasLocalMutationRef.current = true;
  };

  const requireAdminAction = (reason, onSuccessAction = null) => {
    if (isAdmin) {
      if (onSuccessAction) onSuccessAction();
      return true;
    }
    pendingAdminActionRef.current = onSuccessAction || null;
    setAdminPromptReason(reason || '');
    setIsAdminLoginOpen(true);
    return false;
  };

  const syncDatabaseNow = async (payload, customHeaders = null) => {
    const headers = customHeaders || getAdminHeaders();
    if (!headers['x-admin-pin']) return;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      await fetch(getApiUrl('/api/sync-data'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
    } catch (e) {
      // Local state + localStorage remain preserved if offline
    } finally {
      clearTimeout(timeoutId);
    }
  };

  // Auto-sync with backend so all devices & users see the exact same real-time members
  const fetchServerData = async (forceRefresh = false) => {
    if (!forceRefresh && (isSyncingMutationRef.current || (Date.now() - lastMutationTimeRef.current < 10000))) {
      return;
    }
    const seqAtStart = mutationSeqRef.current;
    try {
      const res = await fetch(getApiUrl('/api/data'), {
        headers: getAdminHeaders()
      });
      if (res.ok) {
        const data = await res.json();
        if (
          !forceRefresh && (
            isSyncingMutationRef.current ||
            mutationSeqRef.current !== seqAtStart ||
            (Date.now() - lastMutationTimeRef.current < 10000)
          )
        ) {
          return;
        }
        if (data) {
          const hasValidServerDb = data.settings && Object.keys(data.settings).length > 0;
          if (Array.isArray(data.members) && (data.members.length > 0 || hasValidServerDb)) {
            setMembers(data.members);
          }
          if (Array.isArray(data.archivedMembers)) {
            setArchivedMembers(data.archivedMembers);
          }
          if (Array.isArray(data.expenses) && (data.expenses.length > 0 || hasValidServerDb)) {
            setExpenses(data.expenses);
          }
          if (data.settings && Object.keys(data.settings).length > 0) {
            setSettings(prev => ({ ...prev, ...data.settings }));
          }
        }
      }
    } catch (e) {
      // Fallback to local storage if offline
    }
  };

  useEffect(() => {
    let isMounted = true;
    const poll = () => {
      if (isMounted) fetchServerData(false);
    };

    poll();
    const interval = setInterval(poll, 8000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleAdminUnlock = async () => {
    setIsAdmin(true);
    setAdminPromptReason('');
    await fetchServerData(true);
    const pendingAction = pendingAdminActionRef.current;
    pendingAdminActionRef.current = null;
    if (typeof pendingAction === 'function') {
      pendingAction();
    }
  };

  const handleLockAdmin = () => {
    clearStoredAdminPin();
    setIsAdmin(false);
    setIsAddMemberOpen(false);
    setIsPaymentOpen(false);
    setIsWhatsAppOpen(false);
    setIsAutoReminderOpen(false);
    setIsBotModalOpen(false);
    setIsArchiveOpen(false);
    setDeleteModalState({ isOpen: false, mode: 'single', member: null, totalPaid: 0 });
    fetchServerData(true);
  };

  // Sync state changes to localStorage
  useEffect(() => {
    saveToStorage('MEMBERS', members);
  }, [members]);

  useEffect(() => {
    saveToStorage('ARCHIVED_MEMBERS', archivedMembers);
  }, [archivedMembers]);

  useEffect(() => {
    saveToStorage('EXPENSES', expenses);
  }, [expenses]);

  useEffect(() => {
    saveToStorage('SETTINGS', settings);
  }, [settings]);

  useEffect(() => {
    saveToStorage('MONTHS', months);
  }, [months]);

  useEffect(() => {
    saveToStorage('LANG', lang);
  }, [lang]);

  // Sync state to backend database only after real Admin user mutations (debounced)
  useEffect(() => {
    if (!hasLocalMutationRef.current || !getStoredAdminPin()) return;
    const timer = setTimeout(async () => {
      isSyncingMutationRef.current = true;
      try {
        await fetch(getApiUrl('/api/sync-data'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getAdminHeaders() },
          body: JSON.stringify({ members, archivedMembers, settings, months, expenses, activeMonth })
        });
        lastMutationTimeRef.current = Date.now();
      } catch (e) {
        // Fallback to localStorage when offline
      } finally {
        isSyncingMutationRef.current = false;
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [members, archivedMembers, settings, months, expenses, activeMonth]);

  const isGu = lang === 'gu';

  // Compute total collections
  let totalCollections = 0;
  members.forEach(m => {
    const target = m.monthlyTarget || settings.monthlyAmount || 500;
    months.forEach(month => {
      const p = m.payments?.[month.id];
      if (p && p.paid) {
        totalCollections += (p.amount || target);
      }
    });
  });

  // Handlers
  const handleSaveMember = (memberData, id) => {
    markLocalMutation();
    if (id) {
      // Editing
      setMembers(prev => prev.map(m => m.id === id ? { ...m, ...memberData } : m));
    } else {
      // Adding new
      const newMember = {
        ...memberData,
        id: `mem_${Date.now()}`,
        joinedDate: new Date().toISOString().split('T')[0],
        payments: {}
      };
      setMembers(prev => [...prev, newMember]);
    }
  };

  const handleBulkAddMembers = (newMembersList) => {
    markLocalMutation();
    const formatted = newMembersList.map((m, idx) => ({
      id: `mem_${Date.now()}_${idx}`,
      name: m.name,
      phone: m.phone || '',
      role: m.role || (isGu ? 'સભ્ય' : 'Member'),
      monthlyTarget: m.monthlyTarget || settings.monthlyAmount || 500,
      joinedDate: new Date().toISOString().split('T')[0],
      payments: {}
    }));
    setMembers(prev => [...prev, ...formatted]);
  };

  const handleSelfJoinMember = async (memberData) => {
    markLocalMutation();
    const newMember = {
      ...memberData,
      id: `mem_${Date.now()}`,
      joinedDate: new Date().toISOString().split('T')[0],
      payments: {}
    };

    setMembers(prev => [...prev, newMember]);

    try {
      const res = await fetch(getApiUrl('/api/members/join'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(memberData)
      });
      if (res.ok) {
        const data = await res.json();
        if (data.allMembers) {
          hasLocalMutationRef.current = false;
          setMembers(data.allMembers);
        }
      } else {
        const errData = await res.json();
        if (errData.error) throw new Error(errData.error);
      }
    } catch (err) {
      if (err.message && !err.message.includes('fetch')) throw err;
    } finally {
      lastMutationTimeRef.current = Date.now();
    }
  };

  const computeMemberTotalPaid = (member) => {
    if (!member || !member.payments) return 0;
    let total = 0;
    const target = member.monthlyTarget || settings.monthlyAmount || 500;
    months.forEach(month => {
      const p = member.payments[month.id];
      if (p && p.paid) {
        total += (Number(p.amount) || target);
      }
    });
    return total;
  };

  const handleClearMembers = () => {
    const openClear = () => setDeleteModalState({
      isOpen: true,
      mode: 'clear',
      member: null,
      totalPaid: 0
    });
    if (!requireAdminAction(isGu ? 'ફક્ત એડમિન જ યાદી સાફ કરી શકે છે.' : 'Admin only action.', openClear)) return;
  };

  const handleConfirmClearAll = async () => {
    setIsDeletingMember(true);
    markLocalMutation();
    isSyncingMutationRef.current = true;

    const toArchive = [];
    members.forEach(m => {
      const totalPaid = computeMemberTotalPaid(m);
      if (totalPaid > 0) {
        toArchive.push({
          ...m,
          archivedAt: new Date().toISOString(),
          totalPaidAtArchive: totalPaid
        });
      }
    });

    const nextArchivedMembers = toArchive.length > 0
      ? [...toArchive, ...archivedMembers.filter(a => !toArchive.some(t => t.id === a.id))]
      : archivedMembers;

    if (toArchive.length > 0) {
      setArchivedMembers(nextArchivedMembers);
    }
    setMembers([]);

    try {
      await syncDatabaseNow({
        members: [],
        archivedMembers: nextArchivedMembers,
        settings,
        months,
        expenses,
        activeMonth
      });
    } finally {
      lastMutationTimeRef.current = Date.now();
      isSyncingMutationRef.current = false;
      setIsDeletingMember(false);
      setDeleteModalState({ isOpen: false, mode: 'single', member: null, totalPaid: 0 });
    }
  };

  const handleDeleteMember = (id) => {
    const memberToDelete = members.find(m => m.id === id);
    if (!memberToDelete) return;
    const openDelete = () => {
      const totalPaid = computeMemberTotalPaid(memberToDelete);
      setDeleteModalState({
        isOpen: true,
        mode: 'single',
        member: memberToDelete,
        totalPaid
      });
    };
    if (!requireAdminAction(isGu ? 'ફક્ત એડમિન જ સભ્યને ડિલીટ કરી શકે છે.' : 'Only Admin can delete members.', openDelete)) return;
  };

  const handleConfirmSingleDelete = async (memberToDelete) => {
    if (!memberToDelete || !isAdmin) return;
    setIsDeletingMember(true);
    markLocalMutation();
    isSyncingMutationRef.current = true;

    const id = memberToDelete.id;
    const totalPaid = computeMemberTotalPaid(memberToDelete);
    const nextMembers = members.filter(m => m.id !== id);
    let nextArchivedMembers = archivedMembers;

    if (totalPaid > 0) {
      const archivedRecord = {
        ...memberToDelete,
        archivedAt: new Date().toISOString(),
        totalPaidAtArchive: totalPaid
      };
      nextArchivedMembers = [archivedRecord, ...archivedMembers.filter(a => a.id !== id)];
      setArchivedMembers(nextArchivedMembers);
    }

    setMembers(nextMembers);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(getApiUrl(`/api/members/${encodeURIComponent(id)}`), {
        method: 'DELETE',
        headers: getAdminHeaders(),
        signal: controller.signal
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.members)) {
          hasLocalMutationRef.current = false;
          setMembers(data.members);
        }
        if (Array.isArray(data.archivedMembers)) {
          setArchivedMembers(data.archivedMembers);
        }
      } else {
        await syncDatabaseNow({
          members: nextMembers,
          archivedMembers: nextArchivedMembers,
          settings,
          months,
          expenses,
          activeMonth
        });
      }
    } catch (err) {
      // Even if offline or request fails, local deletion is saved in localStorage
    } finally {
      clearTimeout(timeoutId);
      lastMutationTimeRef.current = Date.now();
      isSyncingMutationRef.current = false;
      setIsDeletingMember(false);
      setDeleteModalState({ isOpen: false, mode: 'single', member: null, totalPaid: 0 });
    }
  };

  const handleRestoreArchivedMember = (archivedMember) => {
    markLocalMutation();
    const { archivedAt, totalPaidAtArchive, ...restoredMember } = archivedMember;
    const nextMembers = [...members.filter(m => m.id !== restoredMember.id), restoredMember];
    const nextArchived = archivedMembers.filter(a => a.id !== archivedMember.id);
    setMembers(nextMembers);
    setArchivedMembers(nextArchived);
    syncDatabaseNow({
      members: nextMembers,
      archivedMembers: nextArchived,
      settings,
      months,
      expenses,
      activeMonth
    });
  };

  const handlePermanentlyDeleteArchivedMember = (memberId) => {
    markLocalMutation();
    const nextArchived = archivedMembers.filter(a => a.id !== memberId);
    setArchivedMembers(nextArchived);
    syncDatabaseNow({
      members,
      archivedMembers: nextArchived,
      settings,
      months,
      expenses,
      activeMonth
    });
  };

  const handleOpenEditMember = (member) => {
    const openEdit = () => {
      setEditingMember(member);
      setIsAddMemberOpen(true);
    };
    if (!requireAdminAction(isGu ? 'ફક્ત એડમિન જ સભ્યની વિગત બદલી શકે છે.' : 'Only Admin can edit members.', openEdit)) return;
  };

  const handleOpenAddMember = () => {
    const openAdd = () => {
      setEditingMember(null);
      setIsAddMemberOpen(true);
    };
    if (!requireAdminAction(isGu ? 'નવા સભ્ય ઉમેરવા એડમિન લોગિન કરો (સભ્ય જાતે "✨ જાતે જોડાઓ" બટનથી જોડાઈ શકે છે).' : 'Admin login required to add members.', openAdd)) return;
  };

  const handleOpenPaymentModal = (member, month) => {
    const openPay = () => {
      setPaymentModalData({ member, month });
      setIsPaymentOpen(true);
    };
    if (!requireAdminAction(
      isGu
        ? 'ફક્ત એડમિન (મંથન કદમ / ખજાનચી) જ ફાળો જમા કરી શકે છે અથવા પાવતી મોકલી શકે છે. જો તમે ફાળો ભરવા માંગતા હો, તો નીચે "UPI / QR" પર ક્લિક કરો.'
        : 'Only Admin can record payments or send WhatsApp receipts. Please click "UPI / QR" below to pay.',
      openPay
    )) return;
  };

  const handleSavePayment = (memberId, monthId, paymentData) => {
    markLocalMutation();
    setMembers(prev => prev.map(m => {
      if (m.id === memberId) {
        return {
          ...m,
          payments: {
            ...m.payments,
            [monthId]: paymentData
          }
        };
      }
      return m;
    }));
  };

  const handleSaveMultiMonthPayment = (memberId, monthIds, paymentData) => {
    markLocalMutation();
    setMembers(prev => prev.map(m => {
      if (m.id === memberId) {
        const updatedPayments = { ...m.payments };
        const count = monthIds.length || 1;
        const totalAmt = Number(paymentData.amount) || (count * (m.monthlyTarget || settings.monthlyAmount || 300));
        const amountPerMonth = Math.round(totalAmt / count);

        monthIds.forEach(mId => {
          updatedPayments[mId] = {
            paid: true,
            amount: amountPerMonth,
            date: paymentData.date,
            mode: paymentData.mode,
            ref: paymentData.ref
          };
        });

        return {
          ...m,
          payments: updatedPayments
        };
      }
      return m;
    }));
  };

  const handleAddExpense = (newExpense) => {
    if (!isAdmin) return;
    markLocalMutation();
    setExpenses(prev => [newExpense, ...prev]);
  };

  const handleDeleteExpense = (id) => {
    if (!requireAdminAction(isGu ? 'ફક્ત એડમિન જ ખર્ચ હટાવી શકે છે.' : 'Only Admin can delete expenses.')) return;
    const confirmMsg = isGu ? 'આ ખર્ચ કાઢી નાખવો છે?' : 'Delete this expense?';
    if (window.confirm(confirmMsg)) {
      markLocalMutation();
      setExpenses(prev => prev.filter(e => e.id !== id));
    }
  };

  const handleSaveSettings = async (newSettings, applyToAll = false) => {
    if (!requireAdminAction()) return;
    markLocalMutation();
    const prevPinHeaders = getAdminHeaders();
    const updatedMembers = (applyToAll && newSettings.monthlyAmount)
      ? members.map(m => ({ ...m, monthlyTarget: Number(newSettings.monthlyAmount) }))
      : members;

    setSettings(newSettings);
    if (applyToAll && newSettings.monthlyAmount) {
      setMembers(updatedMembers);
    }

    await syncDatabaseNow({
      members: updatedMembers,
      archivedMembers,
      settings: newSettings,
      months,
      expenses,
      activeMonth
    }, prevPinHeaders);

    if (newSettings.adminPin) {
      setStoredAdminPin(newSettings.adminPin);
    }
  };

  const handleUpdateMemberPhone = (memberId, newPhone) => {
    if (!isAdmin) return;
    markLocalMutation();
    setMembers(prev => prev.map(m => m.id === memberId ? { ...m, phone: newPhone } : m));
  };

  const handleExportBackup = () => {
    if (!requireAdminAction(isGu ? 'ફક્ત એડમિન જ બેકઅપ ડાઉનલોડ કરી શકે છે.' : 'Admin only action.')) return;
    exportToJsonFile({
      settings,
      members,
      expenses,
      months,
      exportedAt: new Date().toISOString(),
      version: '1.0'
    });
  };

  const handleImportBackup = (e) => {
    if (!requireAdminAction(isGu ? 'ફક્ત એડમિન જ બેકઅપ રિસ્ટોર કરી શકે છે.' : 'Admin only action.')) return;
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target.result);
          if (parsed.members && parsed.settings) {
            markLocalMutation();
            setMembers(parsed.members);
            setExpenses(parsed.expenses || []);
            setSettings(parsed.settings);
            if (parsed.months) setMonths(parsed.months);
            alert(isGu ? 'બેકઅપ સફળતાપૂર્વક લોડ થઈ ગયું છે!' : 'Backup restored successfully!');
          } else {
            alert(isGu ? 'અમાન્ય બેકઅપ ફાઈલ!' : 'Invalid backup file structure!');
          }
        } catch (err) {
          alert(isGu ? 'ફાઈલ વાંચવામાં ભૂલ આવી!' : 'Error parsing backup file!');
        }
      };
    }
  };

  const handleExportCsvData = () => {
    if (!requireAdminAction(isGu ? 'ફક્ત એડમિન જ CSV ડાઉનલોડ કરી શકે છે.' : 'Admin only action.')) return;
    exportToCsv(members, months, settings);
  };

  const handleResetDemoData = () => {
    if (!requireAdminAction(isGu ? 'ફક્ત એડમિન જ ડેટા રીસેટ કરી શકે છે.' : 'Admin only action.')) return;
    if (window.confirm(isGu ? 'શું તમે મૂળ ડેમો ડેટા ફરીથી લોડ કરવા માંગો છો?' : 'Reset to initial sample data?')) {
      markLocalMutation();
      setMembers(INITIAL_MEMBERS);
      setExpenses(INITIAL_EXPENSES);
      setSettings(INITIAL_SETTINGS);
      setMonths(DEFAULT_MONTHS);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col selection:bg-orange-500 selection:text-white">
      
      {/* Top Header */}
      <Header
        settings={settings}
        lang={lang}
        setLang={setLang}
        isAdmin={isAdmin}
        onOpenAdminLogin={(customReason) => {
          pendingAdminActionRef.current = null;
          setAdminPromptReason(typeof customReason === 'string' ? customReason : '');
          setIsAdminLoginOpen(true);
        }}
        onLockAdmin={handleLockAdmin}
        onOpenAddMember={handleOpenAddMember}
        onOpenSelfJoin={() => setIsSelfJoinOpen(true)}
        onOpenWhatsAppReport={() => requireAdminAction(
          isGu ? 'ફક્ત એડમિન જ વોટ્સએપ રિપોર્ટ અને રીમાઇન્ડર મેસેજ મોકલી શકે છે.' : 'Only Admin can send WhatsApp reports and reminders.',
          () => setIsWhatsAppOpen(true)
        )}
        onOpenAutoReminder={() => requireAdminAction(
          isGu ? 'ફક્ત એડમિન જ ૧ તારીખ રીમાઇન્ડર મેસેજ મોકલી શકે છે.' : 'Only Admin can open Reminder Queue and send messages.',
          () => setIsAutoReminderOpen(true)
        )}
        onOpenBotModal={() => requireAdminAction(
          isGu ? 'ફક્ત એડમિન જ ઓટો બોટથી મેસેજ મોકલી શકે છે.' : 'Only Admin can use Auto Bot Dispatch.',
          () => setIsBotModalOpen(true)
        )}
        onOpenUpiSettings={() => setIsUpiSettingsOpen(true)}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onExportCsv={handleExportCsvData}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-2.5 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-6">
        
        {/* KPI Stats & Month Selector */}
        <StatsOverview
          members={members}
          months={months}
          expenses={expenses}
          settings={settings}
          activeMonth={activeMonth}
          setActiveMonth={setActiveMonth}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          lang={lang}
        />

        {/* 1st of Month Auto-Reminder Banner (Visible to all, Admin PIN required to send) */}
        <MonthlyReminderBanner
          members={members}
          activeMonthObj={months.find(m => m.id === activeMonth) || months[0]}
          settings={settings}
          onOpenAutoReminderQueue={() => requireAdminAction(
            isGu ? 'ફક્ત એડમિન જ રીમાઇન્ડર લિસ્ટમાંથી મેસેજ મોકલી શકે છે.' : 'Only Admin can dispatch Reminder Queue messages.',
            () => setIsAutoReminderOpen(true)
          )}
          onOpenBotModal={() => requireAdminAction(
            isGu ? 'ફક્ત એડમિન જ ઓટો બોટથી મેસેજ મોકલી શકે છે.' : 'Only Admin can use Auto Bot Dispatch.',
            () => setIsBotModalOpen(true)
          )}
          lang={lang}
        />

        {/* Tab 1: 12-Month Matrix */}
        {activeTab === 'matrix' && (
          <MembersMatrix
            members={members}
            archivedMembers={archivedMembers}
            months={months}
            settings={settings}
            activeMonth={activeMonth}
            lang={lang}
            isAdmin={isAdmin}
            onOpenPaymentModal={handleOpenPaymentModal}
            onEditMember={handleOpenEditMember}
            onDeleteMember={handleDeleteMember}
            onOpenAddMember={handleOpenAddMember}
            onOpenSelfJoin={() => setIsSelfJoinOpen(true)}
            onOpenArchive={() => requireAdminAction(
              isGu ? 'ફક્ત એડમિન જ આર્કાઇવ હિસાબ જોઈ શકે છે.' : 'Only Admin can view Archive.',
              () => setIsArchiveOpen(true)
            )}
            onClearMembers={handleClearMembers}
            onRequireAdminMessage={(member) => requireAdminAction(
              isGu
                ? `ફક્ત એડમિન (મંથન કદમ) જ ${member?.name || 'સભ્ય'} ને WhatsApp રીમાઇન્ડર મેસેજ મોકલી શકે છે.`
                : 'Only Admin can send WhatsApp reminder messages.'
            )}
          />
        )}

        {/* Tab 2: Expenses Tracker */}
        {activeTab === 'expenses' && (
          <ExpensesTracker
            expenses={expenses}
            onAddExpense={handleAddExpense}
            onDeleteExpense={handleDeleteExpense}
            totalCollections={totalCollections}
            isAdmin={isAdmin}
            onRequireAdmin={requireAdminAction}
            lang={lang}
          />
        )}

        {/* Tab 3: Member Passbook View */}
        {activeTab === 'members' && (
          <MemberPassbookView
            members={members}
            months={months}
            settings={settings}
            activeMonth={activeMonth}
            lang={lang}
            isAdmin={isAdmin}
            onOpenPaymentModal={handleOpenPaymentModal}
            onDeleteMember={handleDeleteMember}
            onRequireAdminMessage={(member) => requireAdminAction(
              isGu
                ? `ફક્ત એડમિન (મંથન કદમ) જ ${member?.name || 'સભ્ય'} ને WhatsApp મેસેજ મોકલી શકે છે.`
                : 'Only Admin can send WhatsApp messages.'
            )}
          />
        )}

      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 text-xs pt-8 sm:pt-10 pb-6 sm:pb-8 px-3 sm:px-4 mt-10 sm:mt-14 border-t border-slate-800 no-print">
        <div className="max-w-7xl mx-auto space-y-6 sm:space-y-7">
          
          {/* Top Row: Mandal Info & Quick Links */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-3 sm:gap-4 text-center md:text-left">
            <div>
              <p className="text-slate-200 font-bold text-sm flex items-center justify-center md:justify-start gap-2">
                <span className="text-base">🚩</span>
                <span>{settings.mandalName}</span>
                <span className="text-orange-400 font-normal bg-orange-950/80 px-2 py-0.5 rounded-full text-xs border border-orange-800/40">• {settings.year}</span>
              </p>
              <p className="text-slate-500 mt-1 text-xs max-w-xl">
                {isGu 
                  ? 'ગણેશ ચતુર્થી ૧૨ મહિનાનો માસિક ફાળો, ખર્ચ અને ઓટોમેટિક WhatsApp રીમાઇન્ડર/પાવતી સિસ્ટમ' 
                  : '12-Month Ganesh Festival Fund Tracker with WhatsApp Automation & Digital Receipts'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 text-xs">
              <button
                onClick={() => setIsUpiSettingsOpen(true)}
                className="hover:text-orange-400 transition cursor-pointer text-slate-400"
              >
                {isGu ? 'QR કોડ જુઓ' : 'View QR Code'}
              </button>
              {isAdmin ? (
                <>
                  <span className="text-slate-700">•</span>
                  <button
                    onClick={handleExportBackup}
                    className="hover:text-orange-400 transition cursor-pointer text-slate-400"
                  >
                    {isGu ? 'બેકઅપ ડાઉનલોડ' : 'Download Backup'}
                  </button>
                  <span className="text-slate-700">•</span>
                  <button
                    onClick={handleResetDemoData}
                    className="text-slate-500 hover:text-rose-400 transition cursor-pointer text-[11px]"
                    title="Reset to sample data"
                  >
                    {isGu ? 'ડેમો ડેટા રીસેટ' : 'Reset Sample Data'}
                  </button>
                </>
              ) : (
                <>
                  <span className="text-slate-700">•</span>
                  <button
                    onClick={() => {
                      setAdminPromptReason('');
                      setIsAdminLoginOpen(true);
                    }}
                    className="hover:text-orange-400 transition cursor-pointer text-slate-400"
                  >
                    {isGu ? '🔐 એડમિન લોગિન' : '🔐 Admin Login'}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Developer Credit & Contact Card: Manthan Kadam (Display only - no direct dialer) */}
          <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border border-slate-800/90 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left shadow-lg">
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-orange-600 via-amber-500 to-yellow-500 text-white flex items-center justify-center text-base sm:text-lg shadow-md font-extrabold flex-shrink-0">
                MK
              </div>
              <div>
                <div className="flex items-center justify-center md:justify-start gap-1.5 sm:gap-2 flex-wrap">
                  <span className="text-slate-400 text-xs">
                    {isGu ? 'તૈયાર કરનાર (Developed by):' : 'Designed & Developed by:'}
                  </span>
                  <span className="text-white font-extrabold text-sm sm:text-base tracking-wide bg-gradient-to-r from-orange-400 via-amber-300 to-yellow-200 bg-clip-text text-transparent">
                    Manthan Kadam
                  </span>
                  <span className="text-[10px] bg-orange-500/15 text-orange-300 px-2 py-0.5 rounded-full border border-orange-500/30 font-medium">
                    Creator
                  </span>
                </div>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  {isGu 
                    ? 'તમારા મંડળ, ટ્રસ્ટ અથવા સંસ્થા માટે આવા કસ્ટમ સોફ્ટવેર/પોર્ટલ બનાવવા માટે સંપર્ક કરી શકો છો' 
                    : 'Custom web portals & automated software solutions for groups and communities'}
                </p>
              </div>
            </div>

            {/* Contact Details */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {/* Mobile Number - Display only (not direct click to call) */}
              <div
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold border border-slate-700/80 shadow-xs select-all"
                title="Mobile: 9016991020"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                <span className="text-slate-400 font-normal">{isGu ? 'મોબાઇલ:' : 'Mobile:'}</span>
                <span className="text-white font-bold tracking-wide">9016991020</span>
              </div>

              {/* Clickable WhatsApp Chat */}
              <a
                href="https://wa.me/919016991020?text=Hello%20Manthan,%20I%20saw%20your%20Ganesh%20Mandal%20Portal!"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 hover:text-emerald-100 transition text-xs font-semibold border border-emerald-800/60 shadow-xs cursor-pointer"
                title="WhatsApp Manthan Kadam"
              >
                <span>💬 WhatsApp</span>
              </a>

              {/* Clickable Email */}
              <a
                href="mailto:mannkadam20@gmail.com"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white transition text-xs font-semibold border border-slate-700/80 shadow-xs cursor-pointer"
                title="Email Manthan Kadam"
              >
                <Mail className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <span>mannkadam20@gmail.com</span>
              </a>
            </div>
          </div>

          <p className="text-center text-slate-600 text-[11px]">
            © {new Date().getFullYear()} {settings.mandalName} • Built with devotion for Ganesh Mahotsav 🙏
          </p>
        </div>
      </footer>

      {/* Modals */}
      {isAdmin && isPaymentOpen && (
        <PaymentModal
          isOpen={isPaymentOpen}
          onClose={() => setIsPaymentOpen(false)}
          member={paymentModalData.member}
          month={paymentModalData.month}
          months={months}
          settings={settings}
          lang={lang}
          onSavePayment={handleSavePayment}
          onSaveMultiPayment={handleSaveMultiMonthPayment}
          onUpdateMemberPhone={handleUpdateMemberPhone}
        />
      )}

      {isAdmin && isAddMemberOpen && (
        <AddMemberModal
          isOpen={isAddMemberOpen}
          onClose={() => setIsAddMemberOpen(false)}
          onSaveMember={handleSaveMember}
          onBulkAddMembers={handleBulkAddMembers}
          editingMember={editingMember}
          defaultMonthlyAmount={settings.monthlyAmount}
          lang={lang}
        />
      )}

      {isAdmin && isWhatsAppOpen && (
        <WhatsAppAutomationModal
          isOpen={isWhatsAppOpen}
          onClose={() => setIsWhatsAppOpen(false)}
          members={members}
          months={months}
          expenses={expenses}
          settings={settings}
          activeMonth={activeMonth}
          lang={lang}
        />
      )}

      {isUpiSettingsOpen && (
        <UpiSettingsModal
          isOpen={isUpiSettingsOpen}
          onClose={() => setIsUpiSettingsOpen(false)}
          settings={settings}
          onSaveSettings={handleSaveSettings}
          isAdmin={isAdmin}
          onAdminUnlock={handleAdminUnlock}
          lang={lang}
        />
      )}

      {isAdmin && isAutoReminderOpen && (
        <AutoReminderQueueModal
          isOpen={isAutoReminderOpen}
          onClose={() => setIsAutoReminderOpen(false)}
          members={members}
          activeMonthObj={months.find(m => m.id === activeMonth) || months[0]}
          settings={settings}
          lang={lang}
        />
      )}

      {isAdmin && isBotModalOpen && (
        <WhatsAppBotModal
          isOpen={isBotModalOpen}
          onClose={() => setIsBotModalOpen(false)}
          members={members}
          activeMonthObj={months.find(m => m.id === activeMonth) || months[0]}
          settings={settings}
          isAdmin={isAdmin}
          onAdminUnlock={handleAdminUnlock}
          lang={lang}
        />
      )}

      <SelfJoinModal
        isOpen={isSelfJoinOpen}
        onClose={() => setIsSelfJoinOpen(false)}
        onRegisterMember={handleSelfJoinMember}
        defaultMonthlyAmount={settings.monthlyAmount || 300}
        settings={settings}
        lang={lang}
      />

      {isAdmin && isArchiveOpen && (
        <ArchivedMembersModal
          isOpen={isArchiveOpen}
          onClose={() => setIsArchiveOpen(false)}
          archivedMembers={archivedMembers}
          onRestoreMember={handleRestoreArchivedMember}
          onPermanentlyDeleteMember={handlePermanentlyDeleteArchivedMember}
          months={months}
          settings={settings}
          lang={lang}
        />
      )}

      {isAdmin && deleteModalState.isOpen && (
        <DeleteConfirmModal
          isOpen={deleteModalState.isOpen}
          onClose={() => !isDeletingMember && setDeleteModalState({ isOpen: false, mode: 'single', member: null, totalPaid: 0 })}
          mode={deleteModalState.mode}
          member={deleteModalState.member}
          totalPaid={deleteModalState.totalPaid}
          totalMembersCount={members.length}
          adminPin={settings.adminPin || '1020'}
          isProcessing={isDeletingMember}
          onConfirmSingleDelete={handleConfirmSingleDelete}
          onConfirmClearAll={handleConfirmClearAll}
          lang={lang}
        />
      )}

      <AdminLoginModal
        isOpen={isAdminLoginOpen}
        onClose={() => {
          setIsAdminLoginOpen(false);
          setAdminPromptReason('');
          pendingAdminActionRef.current = null;
        }}
        onLoginSuccess={handleAdminUnlock}
        onOpenUpiQr={() => setIsUpiSettingsOpen(true)}
        reasonText={adminPromptReason}
        fallbackPin={settings.adminPin || '1020'}
        lang={lang}
      />

    </div>
  );
}

export default App;
