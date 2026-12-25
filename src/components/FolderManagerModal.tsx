import React, { useEffect, useState } from 'react';
import { Check, Folder, FolderPlus, Pencil, Trash2, X } from 'lucide-react';
import { ThemeMode } from '../types/reading';
import { ReflectionCard, SavedFolder } from '../types/reflection';

interface FolderManagerModalProps {
  isOpen: boolean;
  /** When provided, lets the user assign/unassign this specific card to folders. */
  card: ReflectionCard | null;
  folders: SavedFolder[];
  themeMode: ThemeMode;
  onCreateFolder: (name: string, assignCardId?: string) => void;
  onRenameFolder: (folderId: string, newName: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onToggleCardInFolder: (folderId: string, cardId: string) => void;
  onClose: () => void;
}

export const FolderManagerModal: React.FC<FolderManagerModalProps> = ({
  isOpen,
  card,
  folders,
  themeMode,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onToggleCardInFolder,
  onClose,
}) => {
  const [newName, setNewName] = useState('');
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setNewName('');
    setError('');
    setEditingId(null);
    setEditingName('');
    setConfirmDeleteId(null);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const modalTheme = {
    warm: {
      panel: 'bg-[#FCF9F2] text-[#231C15] border-[#E2D6C1]',
      divider: 'border-[#EAE0CE]',
      muted: 'text-[#6E5F4E]',
      closeBtn: 'text-[#5E5040] hover:bg-[#EFE7D6]',
      input: 'bg-white border-[#D8C9AE] text-[#231C15] placeholder:text-[#9D8E7A]',
      row: 'bg-[#F6F0E4] border-[#E6DAC4] hover:bg-[#EFE4CE]',
      rowActive: 'bg-[#EFE3C8] border-[#C9A65E]',
      checkIdle: 'border-[#C5B18C] bg-white',
      checkActive: 'border-[#9A7020] bg-[#9A7020] text-white',
      primaryBtn: 'bg-[#2B2219] hover:bg-[#3B2F23] text-[#FBF7EE]',
      iconBtn: 'text-[#6B5D4D] hover:bg-[#E7DAC1] hover:text-[#231C15]',
      dangerText: 'text-[#8C3A22]',
      dangerBtn: 'bg-[#8C3A22] hover:bg-[#732E1A] text-white',
      accent: 'text-[#9A7020]',
    },
    sepia: {
      panel: 'bg-[#FBF0D9] text-[#302213] border-[#D9C29A]',
      divider: 'border-[#DEC498]',
      muted: 'text-[#664D31]',
      closeBtn: 'text-[#5C4529] hover:bg-[#EBD7B0]',
      input: 'bg-[#FFF8EA] border-[#CEB380] text-[#302213] placeholder:text-[#8F7657]',
      row: 'bg-[#F3E2BD] border-[#DEC498] hover:bg-[#EAD4A8]',
      rowActive: 'bg-[#E6CFA0] border-[#B28C47]',
      checkIdle: 'border-[#BA9B62] bg-[#FFF8EA]',
      checkActive: 'border-[#805510] bg-[#805510] text-[#FDF8EE]',
      primaryBtn: 'bg-[#2B1C0B] hover:bg-[#3D2912] text-[#FDF8EE]',
      iconBtn: 'text-[#5C4529] hover:bg-[#E2C894] hover:text-[#302213]',
      dangerText: 'text-[#8A3B1E]',
      dangerBtn: 'bg-[#8A3B1E] hover:bg-[#6E2E16] text-[#FDF8EE]',
      accent: 'text-[#805510]',
    },
    dark: {
      panel: 'bg-[#0F1F3A] text-[#EED282] border-[#294370]',
      divider: 'border-[#1F3459]',
      muted: 'text-[#C8A656]',
      closeBtn: 'text-[#D4B466] hover:bg-[#1A3156]',
      input: 'bg-[#091324] border-[#2C4775] text-[#F5DE98] placeholder:text-[#8E7743]',
      row: 'bg-[#132544] border-[#253D66] hover:bg-[#1A3158]',
      rowActive: 'bg-[#1C355E] border-[#C9A243]',
      checkIdle: 'border-[#3C5C8F] bg-[#0B172B]',
      checkActive: 'border-[#E2BC59] bg-[#E2BC59] text-[#091324]',
      primaryBtn: 'bg-[#E2BC59] hover:bg-[#D4AD4A] text-[#091324]',
      iconBtn: 'text-[#C8A656] hover:bg-[#213B66] hover:text-[#F5DE98]',
      dangerText: 'text-[#F09A7A]',
      dangerBtn: 'bg-[#A84A2F] hover:bg-[#8E3C25] text-white',
      accent: 'text-[#E6C05E]',
    },
  }[themeMode];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setError('يرجى كتابة اسم للمجلد أولاً.');
      return;
    }
    if (trimmed.length > 40) {
      setError('اسم المجلد طويل جداً (بحد أقصى 40 حرفاً).');
      return;
    }
    if (folders.some((f) => f.name.trim().toLowerCase() === trimmed.toLowerCase())) {
      setError('يوجد مجلد بهذا الاسم بالفعل.');
      return;
    }
    onCreateFolder(trimmed, card?.id);
    setNewName('');
    setError('');
  };

  const handleStartRename = (folder: SavedFolder) => {
    setConfirmDeleteId(null);
    setEditingId(folder.id);
    setEditingName(folder.name);
    setError('');
  };

  const handleSaveRename = (e: React.FormEvent, folderId: string) => {
    e.preventDefault();
    const trimmed = editingName.trim();
    if (!trimmed) {
      setError('اسم المجلد لا يمكن أن يكون فارغاً.');
      return;
    }
    if (
      folders.some(
        (f) => f.id !== folderId && f.name.trim().toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setError('يوجد مجلد آخر بهذا الاسم.');
      return;
    }
    onRenameFolder(folderId, trimmed);
    setEditingId(null);
    setEditingName('');
    setError('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#090C12]/65 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="folder-modal-title"
      onClick={onClose}
    >
      <div
        className={`w-full sm:max-w-md max-h-[86dvh] rounded-t-3xl sm:rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${modalTheme.panel}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`px-5 py-3.5 border-b ${modalTheme.divider} flex items-center justify-between gap-3 shrink-0`}>
          <div className="min-w-0">
            <h2 id="folder-modal-title" className="text-base font-bold flex items-center gap-2">
              <FolderPlus className={`w-4.5 h-4.5 shrink-0 ${modalTheme.accent}`} />
              <span>{card ? 'حفظ الخاطرة في مجلد' : 'إدارة مجلدات المحفوظات'}</span>
            </h2>
            {card ? (
              <p className={`text-xs ${modalTheme.muted} truncate mt-0.5`}>
                {card.surahName} · {card.ayahLabel} · {card.topic}
              </p>
            ) : (
              <p className={`text-xs ${modalTheme.muted} mt-0.5`}>
                أنشئ مجلداتك الخاصة لتنظيم خواطرك المحفوظة
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة المجلدات"
            className={`min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center cursor-pointer transition-colors shrink-0 ${modalTheme.closeBtn}`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Create new folder form */}
          <form onSubmit={handleCreate} className="space-y-2">
            <label htmlFor="new-folder-name" className={`text-xs font-bold block ${modalTheme.muted}`}>
              إنشاء مجلد جديد
            </label>
            <div className="flex items-center gap-2">
              <input
                id="new-folder-name"
                type="text"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="مثال: آيات الطمأنينة، للدعاء، صباحي..."
                maxLength={40}
                className={`flex-1 min-h-[40px] px-3 rounded-xl border text-xs sm:text-sm outline-none focus:ring-2 focus:ring-[#C2953E]/50 ${modalTheme.input}`}
              />
              <button
                type="submit"
                className={`min-h-[40px] px-4 rounded-xl text-xs font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${modalTheme.primaryBtn}`}
              >
                إضافة
              </button>
            </div>
            {error && (
              <p className={`text-xs ${modalTheme.dangerText}`} role="alert">
                {error}
              </p>
            )}
          </form>

          {/* Existing folders list */}
          <div className={`pt-3 border-t ${modalTheme.divider} space-y-2`}>
            <p className={`text-xs font-bold ${modalTheme.muted}`}>
              مجلداتي ({folders.length})
            </p>

            {folders.length === 0 ? (
              <div className={`text-center py-6 text-xs ${modalTheme.muted} space-y-1`}>
                <Folder className="w-7 h-7 mx-auto opacity-50" />
                <p>لا توجد مجلدات بعد. أنشئ أول مجلد بالأعلى لتنظيم محفوظاتك.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {folders.map((folder) => {
                  const isAssigned = card ? folder.cardIds.includes(card.id) : false;
                  const isEditing = editingId === folder.id;
                  const isConfirmingDelete = confirmDeleteId === folder.id;

                  return (
                    <div
                      key={folder.id}
                      className={`rounded-xl border p-2.5 transition-colors ${
                        isAssigned ? modalTheme.rowActive : modalTheme.row
                      }`}
                    >
                      {isEditing ? (
                        <form
                          onSubmit={(e) => handleSaveRename(e, folder.id)}
                          className="flex items-center gap-2"
                        >
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            maxLength={40}
                            autoFocus
                            className={`flex-1 min-h-[34px] px-2.5 rounded-lg border text-xs outline-none ${modalTheme.input}`}
                          />
                          <button
                            type="submit"
                            className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${modalTheme.primaryBtn}`}
                          >
                            حفظ
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className={`min-h-[34px] px-2 rounded-lg text-[11px] cursor-pointer ${modalTheme.muted}`}
                          >
                            إلغاء
                          </button>
                        </form>
                      ) : isConfirmingDelete ? (
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-semibold">
                            حذف «{folder.name}»؟
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteFolder(folder.id);
                                setConfirmDeleteId(null);
                              }}
                              className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-bold cursor-pointer ${modalTheme.dangerBtn}`}
                            >
                              تأكيد
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className={`min-h-[30px] px-2 rounded-lg text-[11px] cursor-pointer ${modalTheme.muted}`}
                            >
                              إلغاء
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          {card ? (
                            <button
                              type="button"
                              onClick={() => onToggleCardInFolder(folder.id, card.id)}
                              className="flex-1 min-w-0 flex items-center gap-2.5 text-right cursor-pointer"
                            >
                              <span
                                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                  isAssigned ? modalTheme.checkActive : modalTheme.checkIdle
                                }`}
                              >
                                {isAssigned && <Check className="w-3.5 h-3.5" />}
                              </span>
                              <span className="text-xs font-bold truncate">{folder.name}</span>
                              <span className={`text-[11px] ${modalTheme.muted} tabular-nums shrink-0`}>
                                ({folder.cardIds.length})
                              </span>
                            </button>
                          ) : (
                            <div className="flex-1 min-w-0 flex items-center gap-2">
                              <Folder className={`w-4 h-4 shrink-0 ${modalTheme.accent}`} />
                              <span className="text-xs font-bold truncate">{folder.name}</span>
                              <span className={`text-[11px] ${modalTheme.muted} tabular-nums shrink-0`}>
                                ({folder.cardIds.length})
                              </span>
                            </div>
                          )}

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleStartRename(folder)}
                              aria-label={`إعادة تسمية ${folder.name}`}
                              title="إعادة تسمية"
                              className={`min-w-[30px] min-h-[30px] rounded-lg flex items-center justify-center cursor-pointer transition-colors ${modalTheme.iconBtn}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setConfirmDeleteId(folder.id);
                              }}
                              aria-label={`حذف ${folder.name}`}
                              title="حذف المجلد"
                              className={`min-w-[30px] min-h-[30px] rounded-lg flex items-center justify-center cursor-pointer transition-colors ${modalTheme.dangerText} hover:opacity-80`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className={`px-5 py-3 border-t ${modalTheme.divider} flex justify-end shrink-0`}>
          <button
            type="button"
            onClick={onClose}
            className={`min-h-[38px] px-5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${modalTheme.primaryBtn}`}
          >
            تم
          </button>
        </div>
      </div>
    </div>
  );
};
