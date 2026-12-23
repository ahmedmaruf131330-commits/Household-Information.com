import { useMemo, useState } from 'react';
import {
  Copy,
  CreditCard,
  FileText,
  Lock,
  LogIn,
  Search,
  Trash2,
  X,
  Check,
} from 'lucide-react';
import { formatScanDateTime, getDocumentLabel, getDocumentShortLabel } from '../lib/format.ts';
import { copyTextToClipboard, formatAllDocFieldsText } from '../lib/clipboard.ts';
import type { DocumentType, ScanRecord, UserProfile } from '../types.ts';

interface HistoryPageProps {
  user: UserProfile | null;
  records: ScanRecord[];
  isLoading: boolean;
  onOpenAuth: () => void;
  onDelete: (recordId: string) => Promise<void>;
  onNavigateScanner: (type: DocumentType) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export function HistoryPage({
  user,
  records,
  isLoading,
  onOpenAuth,
  onDelete,
  onNavigateScanner,
  onToast,
}: HistoryPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | DocumentType>('all');
  const [selectedRecord, setSelectedRecord] = useState<ScanRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (filterType !== 'all' && rec.documentType !== filterType) return false;
      if (!q) return true;
      return (
        (rec.nameBn ?? '').toLowerCase().includes(q) ||
        (rec.nameEn ?? '').toLowerCase().includes(q) ||
        (rec.fatherNameBn ?? '').toLowerCase().includes(q) ||
        (rec.fatherNameEn ?? '').toLowerCase().includes(q) ||
        (rec.motherNameBn ?? '').toLowerCase().includes(q) ||
        (rec.motherNameEn ?? '').toLowerCase().includes(q) ||
        (rec.fullName ?? '').toLowerCase().includes(q) ||
        rec.documentNumber.toLowerCase().includes(q) ||
        rec.dateOfBirth.toLowerCase().includes(q) ||
        getDocumentLabel(rec.documentType).toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery, filterType]);

  const handleCopy = async (label: string, value: string) => {
    if (!value) return;
    const ok = await copyTextToClipboard(value);
    if (ok) {
      setCopiedField(label);
      window.setTimeout(() => setCopiedField(null), 1600);
      onToast('success', `${label} কপি করা হয়েছে।`);
    } else {
      onToast('error', 'কপি করা যায়নি।');
    }
  };

  const handleCopyAll = async (record: ScanRecord) => {
    const formatted = formatAllDocFieldsText(record.documentType, record);
    const ok = await copyTextToClipboard(formatted);
    if (ok) {
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 1800);
      onToast('success', 'সবগুলো তথ্য সফলভাবে কপি করা হয়েছে।');
    } else {
      onToast('error', 'কপি করা যায়নি।');
    }
  };

  const handleConfirmDelete = async (recordId: string) => {
    setIsDeleting(true);
    try {
      await onDelete(recordId);
      if (selectedRecord?.id === recordId) {
        setSelectedRecord(null);
      }
      setConfirmDeleteId(null);
      onToast('success', 'রেকর্ডটি সফলভাবে মুছে ফেলা হয়েছে।');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'রেকর্ডটি মুছে ফেলা যায়নি।';
      onToast('error', msg);
    } finally {
      setIsDeleting(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-lg mx-auto my-8 sm:my-14 rounded-3xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#1F3830] p-8 text-center">
        <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-[#EBF6F2] dark:bg-[#183028] text-[#08634E] dark:text-[#3FD0AE] flex items-center justify-center">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-bold text-[#0F241E] dark:text-[#ECF5F1] mb-2">
          স্ক্যান হিস্ট্রি দেখতে লগইন করুন
        </h1>
        <p className="text-sm text-[#4F6A62] dark:text-[#A1BCB3] leading-relaxed mb-6">
          আপনার ব্যক্তিগত গোপনীয়তা রক্ষায় সংরক্ষিত প্রতিটি NID ও জন্ম নিবন্ধন রেকর্ড শুধুমাত্র আপনার অ্যাকাউন্টেই দৃশ্যমান।
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-xl bg-[#08634E] hover:bg-[#064E3D] dark:bg-[#158468] dark:hover:bg-[#107058] text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          <span>লগইন / রেজিস্ট্রেশন করুন</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F241E] dark:text-[#ECF5F1]">স্ক্যান হিস্ট্রি</h1>
          <p className="text-sm text-[#4F6A62] dark:text-[#A1BCB3] mt-1">
            সংরক্ষিত সকল ডকুমেন্টের তথ্য খুঁজুন, বিস্তারিত দেখুন অথবা মুছে ফেলুন।
          </p>
        </div>

        {/* Interactive Segmented Filter */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#E4F0EB] dark:bg-[#162922]">
          {(
            [
              { id: 'all', label: 'সব' },
              { id: 'nid', label: 'NID' },
              { id: 'birth', label: 'জন্ম নিবন্ধন' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                filterType === tab.id
                  ? 'bg-white text-[#08634E] shadow-sm dark:bg-[#0D1A16] dark:text-[#3FD0AE]'
                  : 'text-[#4F6A62] dark:text-[#96B1A8]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#648077]" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="বাংলা/ইংরেজি নাম, পিতা-মাতার নাম বা নম্বর দিয়ে খুঁজুন..."
          className="w-full min-h-[48px] pl-11 pr-4 rounded-2xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#1F3830] text-sm text-[#0F241E] dark:text-[#ECF5F1] placeholder:text-[#78928A]"
        />
      </div>

      {/* Records List */}
      {isLoading ? (
        <div className="rounded-3xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#1F3830] p-10 text-center text-sm text-[#547067] dark:text-[#8FA99F]">
          সংরক্ষিত তথ্য লোড হচ্ছে...
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#1F3830] p-10 text-center">
          <p className="text-base font-semibold text-[#0F241E] dark:text-[#ECF5F1] mb-1.5">
            {records.length === 0
              ? 'এখনও কোনো রেকর্ড সংরক্ষণ করা হয়নি'
              : 'খুঁজে পাওয়া যায়নি'}
          </p>
          <p className="text-sm text-[#547067] dark:text-[#8FA99F] mb-6">
            {records.length === 0
              ? 'নতুন NID কার্ড বা জন্ম নিবন্ধন সনদ স্ক্যান করে এখানে সংরক্ষণ করুন।'
              : 'অন্য কোনো নাম বা নম্বর দিয়ে অনুসন্ধান করে দেখুন।'}
          </p>
          {records.length === 0 && (
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigateScanner('nid')}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#08634E] text-white text-sm font-semibold hover:bg-[#064E3D] transition-colors cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>NID স্ক্যান করুন</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateScanner('birth')}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#EBF6F2] dark:bg-[#1A3129] text-[#08634E] dark:text-[#7CE5CB] text-sm font-semibold hover:bg-[#DCEEE7] transition-colors cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>জন্ম নিবন্ধন স্ক্যান</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-3xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#1F3830] divide-y divide-[#E7F2EE] dark:divide-[#1D342C] overflow-hidden">
          {filteredRecords.map((rec) => {
            const isNid = rec.documentType === 'nid';
            const displayName = rec.nameBn || rec.nameEn || rec.fullName || 'নাম উল্লেখ নেই';
            const secondaryName = rec.nameBn && rec.nameEn ? rec.nameEn : '';
            return (
              <div
                key={rec.id}
                className="p-4 sm:p-5 flex items-center gap-4 hover:bg-[#F7FCF9] dark:hover:bg-[#162922] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setSelectedRecord(rec)}
                  className="flex items-center gap-4 flex-1 min-w-0 text-left cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-2xl bg-[#EBF6F2] dark:bg-[#183028] text-[#08634E] dark:text-[#3FD0AE] flex items-center justify-center shrink-0">
                    {isNid ? (
                      <CreditCard className="w-5 h-5" />
                    ) : (
                      <FileText className="w-5 h-5" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm sm:text-base font-bold text-[#0F241E] dark:text-[#ECF5F1] truncate">
                      {displayName}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#547067] dark:text-[#8FA99F] mt-0.5">
                      {secondaryName && (
                        <>
                          <span className="truncate max-w-[160px]">{secondaryName}</span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span>{getDocumentShortLabel(rec.documentType)}</span>
                      {rec.documentNumber && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{rec.documentNumber}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatScanDateTime(rec.createdAt)}</span>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(rec.id)}
                  className="min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center text-[#6C857D] hover:text-red-600 hover:bg-red-50 dark:hover:text-red-300 dark:hover:bg-red-950/40 transition-colors shrink-0 cursor-pointer"
                  aria-label="রেকর্ডটি মুছে ফেলুন"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Record Details Modal showing all 8 bilingual fields */}
      {selectedRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="record-detail-title"
        >
          <div className="animate-modal-enter w-full max-w-md rounded-3xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#213A31] shadow-2xl overflow-hidden">
            <div className="px-6 py-5 border-b border-[#E5F0EC] dark:border-[#1E352D] flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#08634E] dark:text-[#3FD0AE]">
                  {getDocumentLabel(selectedRecord.documentType)}
                </p>
                <h2
                  id="record-detail-title"
                  className="text-xl font-bold text-[#0F241E] dark:text-[#ECF5F1] mt-0.5"
                >
                  {selectedRecord.nameBn || selectedRecord.nameEn || selectedRecord.fullName || 'বিস্তারিত তথ্য'}
                </h2>
                <p className="text-xs text-[#547067] dark:text-[#8FA99F] mt-1 tabular-nums">
                  {formatScanDateTime(selectedRecord.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#5A756D] hover:bg-[#EFF7F4] dark:hover:bg-[#1B312A] cursor-pointer"
                aria-label="বন্ধ করুন"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-2.5 max-h-[65vh] overflow-y-auto">
              {[
                { label: 'নাম (বাংলা)', value: selectedRecord.nameBn },
                { label: 'নাম (ইংরেজি)', value: selectedRecord.nameEn },
                { label: 'পিতার নাম (বাংলা)', value: selectedRecord.fatherNameBn },
                { label: 'পিতার নাম (ইংরেজি)', value: selectedRecord.fatherNameEn },
                { label: 'মাতার নাম (বাংলা)', value: selectedRecord.motherNameBn },
                { label: 'মাতার নাম (ইংরেজি)', value: selectedRecord.motherNameEn },
                { label: 'জন্ম তারিখ', value: selectedRecord.dateOfBirth },
                {
                  label:
                    selectedRecord.documentType === 'nid'
                      ? 'জাতীয় পরিচয় পত্র নং'
                      : 'জন্ম নিবন্ধন নং',
                  value: selectedRecord.documentNumber,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 py-2 border-b border-[#EDF5F2] dark:border-[#1B3129] last:border-b-0"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-[#5A756D] dark:text-[#8FA99F]">{item.label}</p>
                    <p className="text-sm font-semibold text-[#0F241E] dark:text-[#ECF5F1] mt-0.5 break-words tabular-nums">
                      {item.value || '—'}
                    </p>
                  </div>
                  {item.value && (
                    <button
                      type="button"
                      onClick={() => handleCopy(item.label, item.value)}
                      className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-[#08634E] dark:text-[#3FD0AE] hover:bg-[#EBF6F2] dark:hover:bg-[#1A3129] shrink-0 cursor-pointer"
                      aria-label={`${item.label} কপি করুন`}
                    >
                      {copiedField === item.label ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  )}
                </div>
              ))}

              {selectedRecord.rawText && (
                <div className="pt-2">
                  <p className="text-xs text-[#5A756D] dark:text-[#8FA99F] mb-1.5">
                    সংরক্ষিত OCR টেক্সট
                  </p>
                  <pre className="p-3 rounded-xl bg-[#F4FAF7] dark:bg-[#0B1612] text-xs whitespace-pre-wrap break-words text-[#354E47] dark:text-[#B4CCC3] max-h-36 overflow-y-auto">
                    {selectedRecord.rawText}
                  </pre>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-[#E5F0EC] dark:border-[#1E352D] space-y-2.5">
              <button
                type="button"
                onClick={() => handleCopyAll(selectedRecord)}
                className="w-full min-h-[44px] rounded-xl bg-[#EBF6F2] hover:bg-[#DCEEE7] dark:bg-[#1A3129] dark:hover:bg-[#234036] text-[#08634E] dark:text-[#7CE5CB] border border-[#CBE4DA] dark:border-[#284B3E] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {copiedAll ? (
                  <>
                    <Check className="w-4 h-4 shrink-0" />
                    <span>সবগুলো তথ্য কপি হয়েছে!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 shrink-0" />
                    <span>সবগুলো তথ্য কপি করুন</span>
                  </>
                )}
              </button>
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(selectedRecord.id)}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl text-sm font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/60 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>মুছে ফেলুন</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRecord(null)}
                  className="min-h-[42px] px-5 rounded-xl text-sm font-semibold bg-[#08634E] text-white hover:bg-[#064E3D] transition-colors cursor-pointer"
                >
                  ঠিক আছে
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-confirm-title"
        >
          <div className="animate-modal-enter w-full max-w-sm rounded-3xl bg-white dark:bg-[#12211C] border border-[#DCECE6] dark:border-[#213A31] shadow-2xl p-6 text-center">
            <div className="w-12 h-12 mx-auto mb-3.5 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-300 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3
              id="delete-confirm-title"
              className="text-lg font-bold text-[#0F241E] dark:text-[#ECF5F1] mb-1.5"
            >
              রেকর্ডটি মুছে ফেলবেন?
            </h3>
            <p className="text-sm text-[#547067] dark:text-[#96B1A8] mb-6">
              এই তথ্যটি স্থায়ীভাবে মুছে যাবে এবং পরবর্তীতে আর ফিরিয়ে আনা যাবে না।
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="min-h-[44px] rounded-xl text-sm font-semibold bg-[#EFF7F4] dark:bg-[#1A3028] text-[#355249] dark:text-[#B4CCC3] hover:bg-[#E1F0EA] transition-colors cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => handleConfirmDelete(confirmDeleteId)}
                className="min-h-[44px] rounded-xl text-sm font-semibold bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white transition-colors cursor-pointer"
              >
                {isDeleting ? 'মুছে যাচ্ছে...' : 'হ্যাঁ, মুছুন'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
