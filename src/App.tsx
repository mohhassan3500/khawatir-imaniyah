import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Columns3,
  Focus,
  Folder,
  FolderPlus,
  Home,
  ListTree,
  Mic,
  MicOff,
  Moon,
  Search,
  Settings,
  Sun,
  Tag,
  X,
} from 'lucide-react';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { FolderManagerModal } from './components/FolderManagerModal';
import { OpeningTadabburBanner } from './components/OpeningTadabburBanner';
import { ReflectionCardView } from './components/ReflectionCardView';
import { SettingsModal } from './components/SettingsModal';
import { ShareReflectionModal } from './components/ShareReflectionModal';
import { TopicIndexModal } from './components/TopicIndexModal';
import { VideoReflectionSheet } from './components/VideoReflectionSheet';
import { REFLECTION_CARDS } from './data/reflections';
import { useQuranAudio } from './hooks/useQuranAudio';
import { useVoiceSearch } from './hooks/useVoiceSearch';
import { ExternalTtsConfig, FontScale, ReadingMode, ReciterId, TafsirVoiceGender, ThemeMode } from './types/reading';
import { CustomMediaAttachment, ReflectionCard, SavedFolder } from './types/reflection';
import { cardMatchesQuery } from './utils/arabicSearch';
import { getReciterOption, RECITER_OPTIONS } from './utils/reciters';
import { TOPIC_CATEGORIES, TopicFilterId, cardMatchesTopic } from './utils/topicFilters';

const SAVED_STORAGE_KEY = 'khawater_saved_ids';
const FOLDERS_STORAGE_KEY = 'khawater_saved_folders';
const MEDIA_STORAGE_KEY = 'khawater_video_attachments';
const READING_MODE_KEY = 'khawater_reading_mode';
const THEME_MODE_KEY = 'khawater_theme_mode';
const RECITER_KEY = 'khawater_reciter_id';
const FONT_SCALE_KEY = 'khawater_font_scale';
const TAFSIR_VOICE_KEY = 'khawater_tafsir_voice_gender';
const EXTERNAL_TTS_ENDPOINT_KEY = 'khawater_external_tts_endpoint';
const EXTERNAL_TTS_KEY_SESSION = 'khawater_external_tts_key';

const THEME_BG_HEX: Record<ThemeMode, string> = {
  warm: '#F5EFE3',
  sepia: '#F4E6C9',
  dark: '#091324',
};

type FilterMode = 'all' | 'saved';

export default function App() {
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [selectedScholar, setSelectedScholar] = useState<string>('all');
  const [selectedTopic, setSelectedTopic] = useState<TopicFilterId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [readingMode, setReadingMode] = useState<ReadingMode>(() => {
    try {
      const saved = localStorage.getItem(READING_MODE_KEY);
      if (saved === 'card' || saved === 'list' || saved === 'focus') return saved;
    } catch {}
    return 'card';
  });

  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_MODE_KEY);
      if (saved === 'warm' || saved === 'sepia' || saved === 'dark') return saved;
    } catch {}
    return 'warm';
  });

  const [reciterId, setReciterId] = useState<ReciterId>(() => {
    try {
      const saved = localStorage.getItem(RECITER_KEY);
      if (saved === 'maher' || saved === 'tablawi' || saved === 'ajamy') return saved;
    } catch {}
    return 'maher';
  });

  const [tafsirVoiceGender, setTafsirVoiceGender] = useState<TafsirVoiceGender>(() => {
    try {
      const saved = localStorage.getItem(TAFSIR_VOICE_KEY);
      if (saved === 'male' || saved === 'female') return saved;
    } catch {}
    return 'male';
  });

  const [externalTts, setExternalTts] = useState<ExternalTtsConfig>(() => {
    let endpoint = '';
    let apiKey = '';
    try {
      endpoint = localStorage.getItem(EXTERNAL_TTS_ENDPOINT_KEY) || '';
    } catch {}
    try {
      apiKey = sessionStorage.getItem(EXTERNAL_TTS_KEY_SESSION) || '';
    } catch {}
    return { endpoint, apiKey };
  });

  const [fontScale, setFontScale] = useState<FontScale>(() => {
    try {
      const saved = localStorage.getItem(FONT_SCALE_KEY);
      if (saved === 'normal' || saved === 'large' || saved === 'xlarge') return saved;
    } catch {}
    return 'normal';
  });

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [folders, setFolders] = useState<SavedFolder[]>(() => {
    try {
      const raw = localStorage.getItem(FOLDERS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as SavedFolder[]) : [];
    } catch {
      return [];
    }
  });

  const [selectedFolderId, setSelectedFolderId] = useState<string>('all');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [activeIndex, setActiveIndex] = useState(0);
  const [videoCard, setVideoCard] = useState<ReflectionCard | null>(null);
  const [shareCard, setShareCard] = useState<ReflectionCard | null>(null);
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [folderTargetCard, setFolderTargetCard] = useState<ReflectionCard | null>(null);
  const [isIndexOpen, setIsIndexOpen] = useState(false);
  const [openingStopSignal, setOpeningStopSignal] = useState(0);
  const pendingJumpCardIdRef = useRef<string | null>(null);

  const [attachments, setAttachments] = useState<Record<string, CustomMediaAttachment>>(() => {
    try {
      const raw = localStorage.getItem(MEDIA_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, CustomMediaAttachment>) : {};
    } catch {
      return {};
    }
  });

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [oneTapToast, setOneTapToast] = useState<string | null>(null);
  const firstTouchHandledRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);
  const currentCardRef = useRef<ReflectionCard | undefined>(undefined);
  const feedRef = useRef<HTMLDivElement | null>(null);
  const scrollAnimRef = useRef<number | null>(null);

  const {
    playingId,
    loadingAudioId,
    audioProgress,
    audioMode,
    audioError,
    volume,
    setVolume,
    togglePlay,
    playCardRecitationSync,
    toggleExplanation,
    preloadCardAudio,
    stopSpeech,
    stopAll,
  } = useQuranAudio(reciterId, tafsirVoiceGender);

  const handleChangeTafsirVoice = useCallback(
    (next: TafsirVoiceGender) => {
      setTafsirVoiceGender(next);
      stopSpeech();
      try {
        localStorage.setItem(TAFSIR_VOICE_KEY, next);
      } catch {}
    },
    [stopSpeech]
  );

  const handleSaveExternalTts = useCallback((next: ExternalTtsConfig) => {
    setExternalTts(next);
    try {
      if (next.endpoint) {
        localStorage.setItem(EXTERNAL_TTS_ENDPOINT_KEY, next.endpoint);
      } else {
        localStorage.removeItem(EXTERNAL_TTS_ENDPOINT_KEY);
      }
    } catch {}
    try {
      if (next.apiKey) {
        sessionStorage.setItem(EXTERNAL_TTS_KEY_SESSION, next.apiKey);
      } else {
        sessionStorage.removeItem(EXTERNAL_TTS_KEY_SESSION);
      }
    } catch {}
  }, []);

  const showOneTapToast = useCallback((message: string) => {
    setOneTapToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setOneTapToast(null);
      toastTimerRef.current = null;
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const {
    isListening: isVoiceListening,
    voiceError,
    setVoiceError,
    toggleListening: toggleVoiceSearch,
  } = useVoiceSearch(
    useCallback((transcript: string) => {
      setSearchQuery(transcript);
    }, [])
  );

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {}
  }, [savedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(folders));
    } catch {}
  }, [folders]);

  useEffect(() => {
    if (filterMode !== 'saved') {
      setSelectedFolderId('all');
    }
  }, [filterMode]);

  useEffect(() => {
    try {
      localStorage.setItem(READING_MODE_KEY, readingMode);
    } catch {}
  }, [readingMode]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_MODE_KEY, themeMode);
    } catch {}
    document.documentElement.classList.toggle('dark', themeMode === 'dark');
    document.body.style.backgroundColor = THEME_BG_HEX[themeMode];
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', THEME_BG_HEX[themeMode]);
    }
  }, [themeMode]);

  useEffect(() => {
    try {
      localStorage.setItem(RECITER_KEY, reciterId);
    } catch {}
  }, [reciterId]);

  useEffect(() => {
    try {
      localStorage.setItem(FONT_SCALE_KEY, fontScale);
    } catch {}
  }, [fontScale]);

  useEffect(() => {
    try {
      const persistable: Record<string, CustomMediaAttachment> = {};
      for (const [key, val] of Object.entries(attachments)) {
        if (val.videoUrl && !val.videoUrl.startsWith('blob:')) {
          persistable[key] = val;
        }
      }
      localStorage.setItem(MEDIA_STORAGE_KEY, JSON.stringify(persistable));
    } catch {}
  }, [attachments]);

  const scholarOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const card of REFLECTION_CARDS) {
      const name = card.scholarName || 'خواطر الشعراوي';
      counts.set(name, (counts.get(name) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, []);

  const cardFolderCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const folder of folders) {
      for (const cardId of folder.cardIds) {
        map.set(cardId, (map.get(cardId) || 0) + 1);
      }
    }
    return map;
  }, [folders]);

  const unassignedSavedCount = useMemo(() => {
    return savedIds.filter((id) => !cardFolderCountMap.has(id)).length;
  }, [savedIds, cardFolderCountMap]);

  const activeFolder = useMemo(() => {
    if (selectedFolderId === 'all' || selectedFolderId === 'unassigned') return null;
    return folders.find((f) => f.id === selectedFolderId) || null;
  }, [folders, selectedFolderId]);

  const baseFilteredCards = useMemo(() => {
    return REFLECTION_CARDS.filter((card) => {
      if (filterMode === 'saved') {
        if (!savedIds.includes(card.id)) return false;
        if (selectedFolderId === 'unassigned') {
          if (cardFolderCountMap.has(card.id)) return false;
        } else if (activeFolder && !activeFolder.cardIds.includes(card.id)) {
          return false;
        }
      }
      if (selectedScholar !== 'all' && (card.scholarName || 'خواطر الشعراوي') !== selectedScholar) {
        return false;
      }
      if (searchQuery.trim() && !cardMatchesQuery(card, searchQuery)) {
        return false;
      }
      return true;
    });
  }, [
    filterMode,
    savedIds,
    selectedFolderId,
    cardFolderCountMap,
    activeFolder,
    selectedScholar,
    searchQuery,
  ]);

  const topicCounts = useMemo(() => {
    const counts: Record<TopicFilterId, number> = {
      all: baseFilteredCards.length,
      serenity: 0,
      patience: 0,
      trust: 0,
      dua: 0,
      mercy: 0,
      provision: 0,
      character: 0,
    };
    for (const card of baseFilteredCards) {
      for (const cat of TOPIC_CATEGORIES) {
        if (cat.id !== 'all' && cardMatchesTopic(card, cat.id)) {
          counts[cat.id] += 1;
        }
      }
    }
    return counts;
  }, [baseFilteredCards]);

  const visibleCards = useMemo(() => {
    if (selectedTopic === 'all') return baseFilteredCards;
    return baseFilteredCards.filter((card) => cardMatchesTopic(card, selectedTopic));
  }, [baseFilteredCards, selectedTopic]);

  useEffect(() => {
    if (pendingJumpCardIdRef.current) return;
    setActiveIndex(0);
    if (feedRef.current) {
      feedRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [filterMode, readingMode, selectedScholar, selectedTopic, selectedFolderId, searchQuery]);

  const currentDisplayedCard = visibleCards[activeIndex] || visibleCards[0];
  currentCardRef.current = currentDisplayedCard;

  // Preload the next Ayah audio whenever the active card or reciter changes
  useEffect(() => {
    const nextCard = visibleCards[activeIndex + 1];
    preloadCardAudio(nextCard);
  }, [activeIndex, preloadCardAudio, reciterId, visibleCards]);

  // Stop Tafsir speech automatically when changing Ayah or changing Tafsir source
  useEffect(() => {
    stopSpeech();
  }, [activeIndex, selectedScholar, stopSpeech]);

  // Global one-time first-interaction listener (pointerdown, touchstart, click)
  // Calls audio.play() synchronously inside the user gesture handler once only.
  useEffect(() => {
    const removeListeners = () => {
      document.removeEventListener('pointerdown', handleFirstInteraction, true);
      document.removeEventListener('touchstart', handleFirstInteraction, true);
      document.removeEventListener('click', handleFirstInteraction, true);
    };

    const handleFirstInteraction = (e: Event) => {
      if (firstTouchHandledRef.current) {
        removeListeners();
        return;
      }

      firstTouchHandledRef.current = true;
      removeListeners();

      showOneTapToast('تم تفعيل التشغيل بلمسة واحدة');

      const target = e.target instanceof HTMLElement ? e.target : null;
      // Avoid overriding an explicit banner or playback control click
      if (target?.closest('[data-opening-control="true"]')) {
        return;
      }

      const card = currentCardRef.current;
      if (card) {
        setOpeningStopSignal((n) => n + 1);
        void playCardRecitationSync(card);
      }
    };

    document.addEventListener('pointerdown', handleFirstInteraction, { capture: true });
    document.addEventListener('touchstart', handleFirstInteraction, { capture: true });
    document.addEventListener('click', handleFirstInteraction, { capture: true });

    return () => {
      removeListeners();
    };
  }, [playCardRecitationSync, showOneTapToast]);

  const handleToggleCardAudio = useCallback(
    (card: ReflectionCard) => {
      setOpeningStopSignal((n) => n + 1);
      togglePlay(card);
    },
    [togglePlay]
  );

  const handleToggleCardExplanation = useCallback(
    (card: ReflectionCard) => {
      setOpeningStopSignal((n) => n + 1);
      void toggleExplanation(card);
    },
    [toggleExplanation]
  );

  const handleToggleSave = useCallback((cardId: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(cardId);
      if (exists) {
        // Removing from saved also cleans up folder memberships
        setFolders((prevFolders) =>
          prevFolders.map((folder) =>
            folder.cardIds.includes(cardId)
              ? { ...folder, cardIds: folder.cardIds.filter((id) => id !== cardId) }
              : folder
          )
        );
        return prev.filter((id) => id !== cardId);
      }
      return [...prev, cardId];
    });
  }, []);

  const handleOpenFoldersForCard = useCallback((card: ReflectionCard) => {
    setFolderTargetCard(card);
    setIsFolderModalOpen(true);
  }, []);

  const handleOpenFolderManager = useCallback(() => {
    setFolderTargetCard(null);
    setIsFolderModalOpen(true);
  }, []);

  const handleCreateFolder = useCallback((name: string, assignCardId?: string) => {
    const newFolder: SavedFolder = {
      id: `folder-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      cardIds: assignCardId ? [assignCardId] : [],
      createdAt: Date.now(),
    };
    setFolders((prev) => [...prev, newFolder]);
    if (assignCardId) {
      setSavedIds((prev) => (prev.includes(assignCardId) ? prev : [...prev, assignCardId]));
    }
  }, []);

  const handleRenameFolder = useCallback((folderId: string, newName: string) => {
    setFolders((prev) =>
      prev.map((folder) => (folder.id === folderId ? { ...folder, name: newName } : folder))
    );
  }, []);

  const handleDeleteFolder = useCallback((folderId: string) => {
    setFolders((prev) => prev.filter((folder) => folder.id !== folderId));
    setSelectedFolderId((prev) => (prev === folderId ? 'all' : prev));
  }, []);

  const handleToggleCardInFolder = useCallback((folderId: string, cardId: string) => {
    let added = false;
    setFolders((prev) =>
      prev.map((folder) => {
        if (folder.id !== folderId) return folder;
        if (folder.cardIds.includes(cardId)) {
          return { ...folder, cardIds: folder.cardIds.filter((id) => id !== cardId) };
        }
        added = true;
        return { ...folder, cardIds: [...folder.cardIds, cardId] };
      })
    );
    if (added) {
      setSavedIds((prev) => (prev.includes(cardId) ? prev : [...prev, cardId]));
    }
  }, []);

  const handleToggleReveal = useCallback((cardId: string) => {
    setRevealedIds((prev) => ({
      ...prev,
      [cardId]: !prev[cardId],
    }));
  }, []);

  const handleAttachVideo = useCallback(
    (cardId: string, media: CustomMediaAttachment) => {
      setAttachments((prev) => ({
        ...prev,
        [cardId]: media,
      }));
    },
    []
  );

  const handleRemoveVideo = useCallback((cardId: string) => {
    setAttachments((prev) => {
      const next = { ...prev };
      const existing = next[cardId];
      if (existing?.videoUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(existing.videoUrl);
      }
      delete next[cardId];
      return next;
    });
  }, []);

  const cancelScrollAnim = useCallback(() => {
    if (scrollAnimRef.current !== null) {
      window.cancelAnimationFrame(scrollAnimRef.current);
      scrollAnimRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cancelScrollAnim();
    };
  }, [cancelScrollAnim]);

  const animateScrollTo = useCallback(
    (container: HTMLDivElement, targetTop: number, durationMs = 750) => {
      cancelScrollAnim();
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const clampedTarget = Math.max(
        0,
        Math.min(targetTop, container.scrollHeight - container.clientHeight)
      );
      if (prefersReduced || Math.abs(clampedTarget - container.scrollTop) < 2) {
        container.scrollTop = clampedTarget;
        return;
      }

      const startTop = container.scrollTop;
      const distance = clampedTarget - startTop;
      const startTime = performance.now();

      const easeInOutCubic = (t: number) =>
        t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      const step = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        container.scrollTop = startTop + distance * easeInOutCubic(progress);
        if (progress < 1) {
          scrollAnimRef.current = window.requestAnimationFrame(step);
        } else {
          scrollAnimRef.current = null;
        }
      };

      scrollAnimRef.current = window.requestAnimationFrame(step);
    },
    [cancelScrollAnim]
  );

  const scrollToCard = useCallback(
    (index: number) => {
      const container = feedRef.current;
      if (!container) return;
      const clamped = Math.max(0, Math.min(index, visibleCards.length - 1));
      setActiveIndex(clamped);

      const targetEl = container.querySelector<HTMLElement>(
        `[data-card-index="${clamped}"]`
      );
      if (!targetEl) return;
      const containerRect = container.getBoundingClientRect();
      const elRect = targetEl.getBoundingClientRect();
      const offsetTop = elRect.top - containerRect.top + container.scrollTop;
      const centeredTop =
        elRect.height < container.clientHeight
          ? offsetTop - (container.clientHeight - elRect.height) / 2
          : offsetTop - 12;

      animateScrollTo(container, centeredTop, 750);
    },
    [animateScrollTo, visibleCards.length]
  );

  const handleFeedScroll = useCallback(() => {
    const container = feedRef.current;
    if (!container || container.clientHeight === 0 || readingMode !== 'card') return;
    if (scrollAnimRef.current !== null) return;

    const cards = container.querySelectorAll<HTMLElement>('[data-card-index]');
    if (cards.length === 0) return;

    const viewportCenter = container.getBoundingClientRect().top + container.clientHeight / 2;
    let closestIndex = activeIndex;
    let closestDist = Infinity;

    cards.forEach((el) => {
      const idx = Number(el.dataset.cardIndex);
      if (Number.isNaN(idx)) return;
      const rect = el.getBoundingClientRect();
      const dist = Math.abs(rect.top + rect.height / 2 - viewportCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closestIndex = idx;
      }
    });

    if (closestIndex !== activeIndex && closestIndex >= 0 && closestIndex < visibleCards.length) {
      setActiveIndex(closestIndex);
    }
  }, [activeIndex, readingMode, visibleCards.length]);

  const handleGoHome = useCallback(() => {
    setFilterMode('all');
    setSelectedScholar('all');
    setSelectedTopic('all');
    setSelectedFolderId('all');
    setSearchQuery('');
    setVoiceError(null);
    setActiveIndex(0);
    if (feedRef.current) {
      animateScrollTo(feedRef.current, 0, 700);
    }
  }, [animateScrollTo, setVoiceError]);

  const handleJumpToCard = useCallback(
    (cardId: string) => {
      const targetIndex = REFLECTION_CARDS.findIndex((c) => c.id === cardId);
      if (targetIndex < 0) return;
      pendingJumpCardIdRef.current = cardId;
      setFilterMode('all');
      setSelectedScholar('all');
      setSelectedTopic('all');
      setSelectedFolderId('all');
      setSearchQuery('');
      setVoiceError(null);
      if (readingMode === 'list') {
        setReadingMode('card');
      }
      setActiveIndex(targetIndex);
      window.setTimeout(() => {
        scrollToCard(targetIndex);
        pendingJumpCardIdRef.current = null;
      }, 60);
    },
    [readingMode, scrollToCard, setVoiceError]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        videoCard ||
        shareCard ||
        isIndexOpen ||
        isFolderModalOpen ||
        isSettingsOpen ||
        readingMode !== 'card'
      ) {
        return;
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToCard(activeIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToCard(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeIndex,
    isFolderModalOpen,
    isIndexOpen,
    isSettingsOpen,
    readingMode,
    scrollToCard,
    shareCard,
    videoCard,
  ]);

  // Complete theme palette for outer shell, header, toolbar, and controls
  const shellTheme = {
    warm: {
      bg: 'bg-[#F5EFE3]',
      text: 'text-[#231C15]',
      headerBg: 'bg-[#FAF5EA]/95 border-[#E3D7C3]',
      homeBtn: 'bg-[#EDE4D2] hover:bg-[#E2D6BE] text-[#231C15] border-[#DFD2BA]',
      homeIcon: 'text-[#9A7020]',
      segmentBg: 'bg-[#EDE4D2] border-[#E0D4BD]',
      segmentActive: 'bg-[#FCF9F2] text-[#231C15] shadow-xs',
      segmentIdle: 'text-[#6B5D4D] hover:text-[#231C15]',
      modeActive: 'bg-[#9A7020] text-white shadow-xs',
      modeIdle: 'text-[#5C4E3F] hover:text-[#231C15]',
      nightToggle: 'bg-[#2B2219] hover:bg-[#3A2E22] text-[#FBF7EE] border-[#2B2219]',
      sidebarBg: 'bg-[#F7F1E5] border-[#E3D7C3]',
      sidebarItemActive: 'bg-[#FCF9F2] border-[#D8C5A0] text-[#231C15]',
      sidebarItemIdle: 'hover:bg-[#EFE7D6] text-[#5C4E3F]',
      sideArrow: 'bg-[#FCF9F2]/95 border-[#DFD2BA] text-[#4B3E30] hover:bg-[#EFE7D6]',
      emptyIcon: 'bg-[#EDE4D2] border-[#DDD0BA] text-[#8A651D]',
      primaryBtn: 'bg-[#2B2219] text-[#FBF7EE] hover:bg-[#3B2F23]',
    },
    sepia: {
      bg: 'bg-[#F4E6C9]',
      text: 'text-[#302213]',
      headerBg: 'bg-[#EBD8B2]/95 border-[#D2B98A]',
      homeBtn: 'bg-[#E2CB9E] hover:bg-[#D7BC88] text-[#302213] border-[#CCA96F]',
      homeIcon: 'text-[#805510]',
      segmentBg: 'bg-[#DEC89E] border-[#C8B084]',
      segmentActive: 'bg-[#FBF0D9] text-[#302213] shadow-xs',
      segmentIdle: 'text-[#5C4529] hover:text-[#302213]',
      modeActive: 'bg-[#805510] text-[#FDF8EE] shadow-xs',
      modeIdle: 'text-[#5C4529] hover:text-[#302213]',
      nightToggle: 'bg-[#2B1C0B] hover:bg-[#3C2812] text-[#FDF8EE] border-[#2B1C0B]',
      sidebarBg: 'bg-[#ECE0C2] border-[#D2B98A]',
      sidebarItemActive: 'bg-[#FBF0D9] border-[#C5A76E] text-[#302213]',
      sidebarItemIdle: 'hover:bg-[#E2CEAB] text-[#523C22]',
      sideArrow: 'bg-[#FBF0D9]/95 border-[#CEB380] text-[#302213] hover:bg-[#EAD4AB]',
      emptyIcon: 'bg-[#E6CFA0] border-[#CBB07B] text-[#7A5010]',
      primaryBtn: 'bg-[#2B1C0B] text-[#FDF8EE] hover:bg-[#3D2912]',
    },
    dark: {
      bg: 'bg-[#091324]',
      text: 'text-[#EED282]',
      headerBg: 'bg-[#0E1B33]/95 border-[#1F3356]',
      homeBtn: 'bg-[#142544] hover:bg-[#1B3158] text-[#EED282] border-[#294370]',
      homeIcon: 'text-[#E6C05E]',
      segmentBg: 'bg-[#101F3A] border-[#243C66]',
      segmentActive: 'bg-[#1B3158] text-[#F5DE98] shadow-xs',
      segmentIdle: 'text-[#C8A656] hover:text-[#F5DE98]',
      modeActive: 'bg-[#E2BC59] text-[#091324] shadow-xs',
      modeIdle: 'text-[#C8A656] hover:text-[#F5DE98]',
      nightToggle: 'bg-[#E2BC59] hover:bg-[#D4AD4A] text-[#091324] border-[#E2BC59]',
      sidebarBg: 'bg-[#0C172B] border-[#1F3356]',
      sidebarItemActive: 'bg-[#15284A] border-[#8E6F2D] text-[#F5DE98]',
      sidebarItemIdle: 'hover:bg-[#132340] text-[#D1B268]',
      sideArrow: 'bg-[#10203B]/95 border-[#294370] text-[#EED282] hover:bg-[#182E52]',
      emptyIcon: 'bg-[#142544] border-[#294370] text-[#E6C05E]',
      primaryBtn: 'bg-[#E2BC59] text-[#091324] hover:bg-[#D4AD4A]',
    },
  }[themeMode];

  const isDark = themeMode === 'dark';

  return (
    <div className={`min-h-dvh h-dvh flex flex-col ${shellTheme.bg} ${shellTheme.text} overflow-hidden transition-colors duration-200`}>
      {/* Compact Top Bar — clear, uncrowded on mobile */}
      <header className={`h-13 shrink-0 border-b ${shellTheme.headerBg} backdrop-blur-md z-30`}>
        <div className="h-full max-w-6xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={handleGoHome}
              className={`min-h-[38px] px-2.5 sm:px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${shellTheme.homeBtn}`}
              aria-label="العودة للرئيسية"
              title="الرئيسية"
            >
              <Home className={`w-4 h-4 shrink-0 ${shellTheme.homeIcon}`} />
              <span className="hidden sm:inline">الرئيسية</span>
            </button>
            <button
              type="button"
              onClick={handleGoHome}
              className="hover:opacity-85 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
              title="العودة للرئيسية"
            >
              <h1 className="font-quran text-lg sm:text-2xl font-bold whitespace-nowrap leading-none">
                خواطر إيمانية
              </h1>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Full Topic Index Button — visible on mobile & desktop */}
            <button
              type="button"
              onClick={() => setIsIndexOpen(true)}
              aria-label="فتح فهرس المواضيع"
              title="فهرس المواضيع"
              className={`min-h-[36px] px-2.5 sm:px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${shellTheme.homeBtn}`}
            >
              <ListTree className={`w-3.5 h-3.5 shrink-0 ${shellTheme.homeIcon}`} />
              <span className="hidden sm:inline">الفهرس</span>
            </button>

            {/* Audio & TTS Settings Button */}
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              aria-label="إعدادات الصوت"
              title="الإعدادات"
              className={`min-w-[36px] min-h-[36px] px-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${shellTheme.homeBtn}`}
            >
              <Settings className={`w-3.5 h-3.5 shrink-0 ${shellTheme.homeIcon}`} />
              <span className="hidden md:inline">الإعدادات</span>
            </button>

            {/* Quick Night Reading Mode Toggle — always visible in header */}
            <button
              type="button"
              onClick={() => setThemeMode((prev) => (prev === 'dark' ? 'warm' : 'dark'))}
              aria-label={isDark ? 'التبديل إلى الوضع النهاري الدافئ' : 'تفعيل وضع القراءة الليلية'}
              aria-pressed={isDark}
              className={`min-h-[36px] px-2.5 sm:px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${shellTheme.nightToggle}`}
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 shrink-0" />
                  <span>نهاري</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 shrink-0" />
                  <span>ليلي</span>
                </>
              )}
            </button>

            {/* Saved filter button on mobile / segmented tabs on sm+ */}
            <div
              className={`hidden sm:flex items-center gap-1 p-1 rounded-xl border ${shellTheme.segmentBg}`}
              role="tablist"
              aria-label="تصفية البطاقات"
            >
              <button
                type="button"
                role="tab"
                aria-selected={filterMode === 'all'}
                onClick={() => setFilterMode('all')}
                className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterMode === 'all' ? shellTheme.segmentActive : shellTheme.segmentIdle
                }`}
              >
                الخواطر ({REFLECTION_CARDS.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filterMode === 'saved'}
                onClick={() => setFilterMode('saved')}
                className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  filterMode === 'saved' ? shellTheme.segmentActive : shellTheme.segmentIdle
                }`}
              >
                <Bookmark className="w-3.5 h-3.5 shrink-0" />
                <span>المحفوظات ({savedIds.length})</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setFilterMode((prev) => (prev === 'saved' ? 'all' : 'saved'))}
              aria-label={filterMode === 'saved' ? 'عرض جميع الخواطر' : 'عرض المحفوظات'}
              aria-pressed={filterMode === 'saved'}
              className={`sm:hidden min-h-[36px] px-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                filterMode === 'saved'
                  ? shellTheme.modeActive
                  : `${shellTheme.segmentBg} ${shellTheme.segmentIdle}`
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 shrink-0 ${filterMode === 'saved' ? 'fill-current' : ''}`} />
              <span>{savedIds.length}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Reading Modes & Eye-Comfort Themes Toolbar — wraps cleanly so nothing is clipped on mobile */}
      <div className={`shrink-0 border-b ${shellTheme.headerBg} z-20`}>
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-1.5 flex flex-wrap items-center justify-center sm:justify-between gap-2 text-[11px] sm:text-xs">
          {/* Reading View Modes */}
          <div className="flex items-center gap-1.5">
            <span className="font-bold opacity-80 hidden md:inline">طريقة القراءة:</span>
            <div
              className={`flex items-center gap-0.5 p-0.5 rounded-xl border ${shellTheme.segmentBg}`}
              role="group"
              aria-label="طريقة العرض"
            >
              <button
                type="button"
                onClick={() => setReadingMode('card')}
                aria-pressed={readingMode === 'card'}
                className={`min-h-[32px] px-2.5 sm:px-3 rounded-lg font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  readingMode === 'card' ? shellTheme.modeActive : shellTheme.modeIdle
                }`}
              >
                <Columns3 className="w-3.5 h-3.5 shrink-0" />
                <span>بطاقات</span>
              </button>
              <button
                type="button"
                onClick={() => setReadingMode('list')}
                aria-pressed={readingMode === 'list'}
                className={`min-h-[32px] px-2.5 sm:px-3 rounded-lg font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  readingMode === 'list' ? shellTheme.modeActive : shellTheme.modeIdle
                }`}
              >
                <ListTree className="w-3.5 h-3.5 shrink-0" />
                <span>قائمة</span>
              </button>
              <button
                type="button"
                onClick={() => setReadingMode('focus')}
                aria-pressed={readingMode === 'focus'}
                className={`min-h-[32px] px-2.5 sm:px-3 rounded-lg font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  readingMode === 'focus' ? shellTheme.modeActive : shellTheme.modeIdle
                }`}
              >
                <Focus className="w-3.5 h-3.5 shrink-0" />
                <span>تركيز</span>
              </button>
            </div>
          </div>

          {/* Eye-Comfort Themes */}
          <div className="flex items-center gap-1.5">
            <span className="font-bold opacity-80 hidden md:inline">الإضاءة:</span>
            <div
              className={`flex items-center gap-0.5 p-0.5 rounded-xl border ${shellTheme.segmentBg}`}
              role="group"
              aria-label="ألوان القراءة المريحة"
            >
              <button
                type="button"
                onClick={() => setThemeMode('warm')}
                aria-pressed={themeMode === 'warm'}
                className={`min-h-[32px] px-2.5 sm:px-3 rounded-lg font-semibold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                  themeMode === 'warm'
                    ? 'bg-[#FCF9F2] text-[#231C15] border border-[#D8C5A0] shadow-xs'
                    : shellTheme.modeIdle
                }`}
              >
                <Sun className="w-3.5 h-3.5 shrink-0" />
                <span>دافئ</span>
              </button>
              <button
                type="button"
                onClick={() => setThemeMode('sepia')}
                aria-pressed={themeMode === 'sepia'}
                className={`min-h-[32px] px-2.5 sm:px-3 rounded-lg font-semibold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                  themeMode === 'sepia'
                    ? 'bg-[#FBF0D9] text-[#302213] border border-[#C5A76E] shadow-xs'
                    : shellTheme.modeIdle
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>سيبيا</span>
              </button>
              <button
                type="button"
                onClick={() => setThemeMode('dark')}
                aria-pressed={themeMode === 'dark'}
                className={`min-h-[32px] px-2.5 sm:px-3 rounded-lg font-semibold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                  themeMode === 'dark'
                    ? 'bg-[#0E1B33] text-[#F5DE98] border border-[#8E6F2D] shadow-xs'
                    : shellTheme.modeIdle
                }`}
              >
                <Moon className="w-3.5 h-3.5 shrink-0" />
                <span>ليلي</span>
              </button>
            </div>
          </div>

          {/* Scholar Filter */}
          <div className="flex items-center gap-1.5">
            <label htmlFor="scholar-filter" className="font-bold opacity-80 hidden md:inline">
              العالم:
            </label>
            <select
              id="scholar-filter"
              value={selectedScholar}
              onChange={(e) => setSelectedScholar(e.target.value)}
              aria-label="تصفية حسب العالم"
              className={`min-h-[34px] max-w-[165px] sm:max-w-[205px] px-2.5 rounded-xl border text-[11px] sm:text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2953E] ${shellTheme.segmentBg} ${shellTheme.text}`}
            >
              <option value="all">جميع العلماء ({REFLECTION_CARDS.length})</option>
              {scholarOptions.map((opt) => (
                <option key={opt.name} value={opt.name}>
                  {opt.name} ({opt.count})
                </option>
              ))}
            </select>
          </div>

          {/* Reciter Switcher */}
          <div className="flex items-center gap-1.5">
            <label htmlFor="reciter-filter" className="font-bold opacity-80 hidden md:inline">
              القارئ:
            </label>
            <select
              id="reciter-filter"
              value={reciterId}
              onChange={(e) => setReciterId(e.target.value as ReciterId)}
              aria-label="اختيار القارئ"
              className={`min-h-[34px] px-2 rounded-xl border text-[11px] sm:text-xs font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2953E] ${shellTheme.segmentBg} ${shellTheme.text}`}
            >
              {RECITER_OPTIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.shortName}
                </option>
              ))}
            </select>
          </div>

          {/* Comfortable Font Scale Switcher */}
          <div
            className={`flex items-center gap-0.5 p-0.5 rounded-xl border ${shellTheme.segmentBg}`}
            role="group"
            aria-label="حجم الخط"
          >
            {(
              [
                { id: 'normal', label: 'أ' },
                { id: 'large', label: 'أ+' },
                { id: 'xlarge', label: 'أ++' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFontScale(opt.id)}
                aria-pressed={fontScale === opt.id}
                aria-label={`حجم الخط ${opt.id === 'normal' ? 'العادي' : opt.id === 'large' ? 'الكبير' : 'الأكبر'}`}
                className={`min-h-[30px] px-2 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                  fontScale === opt.id ? shellTheme.modeActive : shellTheme.modeIdle
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Verse & Voice Search Row */}
        <div className="max-w-6xl mx-auto px-3 sm:px-6 pb-2 space-y-1">
          <div className="flex items-center gap-2">
            <div
              className={`flex-1 flex items-center gap-2 px-3 rounded-xl border transition-colors focus-within:ring-2 focus-within:ring-[#C2953E]/50 ${shellTheme.segmentBg}`}
            >
              <Search className={`w-4 h-4 shrink-0 opacity-70 ${shellTheme.homeIcon}`} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (voiceError) setVoiceError(null);
                }}
                placeholder="ابحث بالآية أو السورة أو الموضوع أو العالم..."
                aria-label="البحث في الآيات والخواطر"
                className="w-full min-h-[36px] bg-transparent text-xs sm:text-sm outline-none placeholder:opacity-60"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setVoiceError(null);
                  }}
                  aria-label="مسح البحث"
                  className="p-1 rounded-lg opacity-70 hover:opacity-100 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={toggleVoiceSearch}
              aria-label={isVoiceListening ? 'إيقاف البحث الصوتي' : 'البحث بالصوت'}
              aria-pressed={isVoiceListening}
              title={isVoiceListening ? 'إيقاف الاستماع' : 'ابحث بالصوت'}
              className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isVoiceListening ? shellTheme.modeActive : shellTheme.homeBtn
              }`}
            >
              {isVoiceListening ? (
                <>
                  <MicOff className="w-4 h-4 shrink-0 animate-pulse" />
                  <span className="hidden sm:inline">إيقاف</span>
                </>
              ) : (
                <>
                  <Mic className={`w-4 h-4 shrink-0 ${shellTheme.homeIcon}`} />
                  <span className="hidden sm:inline">بالصوت</span>
                </>
              )}
            </button>
          </div>

          {(isVoiceListening || voiceError || searchQuery.trim()) && (
            <div className="flex items-center justify-between gap-2 px-1 text-[11px]">
              <span className={voiceError ? (isDark ? 'text-[#F5DE98]' : 'text-[#8C3A22]') : 'opacity-80'}>
                {isVoiceListening
                  ? 'جاري الاستماع... انطق الآية أو اسم السورة الآن'
                  : voiceError
                  ? voiceError
                  : `نتائج البحث: ${visibleCards.length} خاطرة`}
              </span>
              {searchQuery.trim() && !isVoiceListening && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setVoiceError(null);
                  }}
                  className="font-semibold underline cursor-pointer shrink-0"
                >
                  إظهار الكل
                </button>
              )}
            </div>
          )}

          {/* Quick Topic Filter Buttons */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5 pb-0.5"
            role="group"
            aria-label="التصفية السريعة بالموضوع"
          >
            <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-bold opacity-80 shrink-0 pl-1">
              <Tag className={`w-3.5 h-3.5 shrink-0 ${shellTheme.homeIcon}`} />
              <span>الموضوع:</span>
            </span>
            {TOPIC_CATEGORIES.map((category) => {
              const isSelected = selectedTopic === category.id;
              const count = topicCounts[category.id];
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setSelectedTopic(category.id)}
                  aria-pressed={isSelected}
                  className={`min-h-[30px] px-2.5 sm:px-3 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? `${shellTheme.modeActive} border-transparent`
                      : `${shellTheme.segmentBg} ${shellTheme.segmentIdle}`
                  }`}
                >
                  <span>{category.label}</span>
                  <span className="text-[10px] opacity-75 tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>

          {/* Custom Saved Folders Bar (visible when viewing Saved tab) */}
          {filterMode === 'saved' && (
            <div
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 pb-0.5 border-t border-current/10"
              role="group"
              aria-label="مجلدات المحفوظات"
            >
              <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-bold opacity-80 shrink-0 pl-1">
                <Folder className={`w-3.5 h-3.5 shrink-0 ${shellTheme.homeIcon}`} />
                <span>مجلداتي:</span>
              </span>

              <button
                type="button"
                onClick={() => setSelectedFolderId('all')}
                aria-pressed={selectedFolderId === 'all'}
                className={`min-h-[30px] px-2.5 sm:px-3 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedFolderId === 'all'
                    ? `${shellTheme.modeActive} border-transparent`
                    : `${shellTheme.segmentBg} ${shellTheme.segmentIdle}`
                }`}
              >
                <span>كل المحفوظات</span>
                <span className="text-[10px] opacity-75 tabular-nums">{savedIds.length}</span>
              </button>

              {folders.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedFolderId('unassigned')}
                  aria-pressed={selectedFolderId === 'unassigned'}
                  className={`min-h-[30px] px-2.5 sm:px-3 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedFolderId === 'unassigned'
                      ? `${shellTheme.modeActive} border-transparent`
                      : `${shellTheme.segmentBg} ${shellTheme.segmentIdle}`
                  }`}
                >
                  <span>بدون مجلد</span>
                  <span className="text-[10px] opacity-75 tabular-nums">{unassignedSavedCount}</span>
                </button>
              )}

              {folders.map((folder) => {
                const isSelected = selectedFolderId === folder.id;
                return (
                  <button
                    key={folder.id}
                    type="button"
                    onClick={() => setSelectedFolderId(folder.id)}
                    aria-pressed={isSelected}
                    className={`min-h-[30px] px-2.5 sm:px-3 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isSelected
                        ? `${shellTheme.modeActive} border-transparent`
                        : `${shellTheme.segmentBg} ${shellTheme.segmentIdle}`
                    }`}
                  >
                    <Folder className="w-3 h-3 shrink-0" />
                    <span>{folder.name}</span>
                    <span className="text-[10px] opacity-75 tabular-nums">
                      {folder.cardIds.length}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={handleOpenFolderManager}
                className={`min-h-[30px] px-2.5 sm:px-3 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${shellTheme.homeBtn}`}
              >
                <FolderPlus className={`w-3.5 h-3.5 shrink-0 ${shellTheme.homeIcon}`} />
                <span>إدارة المجلدات</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Opening Tadabbur Verses Banner (An-Nisa 82 & Muhammad 24) — auto-plays on open */}
      <OpeningTadabburBanner
        themeMode={themeMode}
        reciterId={reciterId}
        onChangeReciter={setReciterId}
        onBeforePlay={stopAll}
        onJumpToCard={handleJumpToCard}
        stopSignal={openingStopSignal}
      />

      {/* Main Content Area */}
      <main className="flex-1 min-h-0 max-w-6xl w-full mx-auto flex">
        {/* Desktop Sidebar Index (visible lg+ in card or focus mode) */}
        {readingMode !== 'list' && (
          <aside
            className={`hidden lg:flex lg:w-80 xl:w-88 shrink-0 flex-col border-l ${shellTheme.sidebarBg} p-5 gap-4 overflow-y-auto`}
            aria-label="فهرس الخواطر"
          >
            <div className="space-y-1.5 pb-3 border-b border-current/10">
              <p className="text-sm font-bold">تأمل يومي في آيات القرآن</p>
              <p className="text-xs leading-relaxed opacity-75">
                آية قرآنية، تأملات من الشعراوي وطنطاوي والغزالي وابن القيم وابن تيمية وغيرهم، تبسيط قريب للقلب، وخطوة عملية تظهر عند النقر على البطاقة.
              </p>
            </div>

            {visibleCards.length > 0 ? (
              <nav className="space-y-1.5 flex-1 overflow-y-auto no-scrollbar">
                {visibleCards.map((card, idx) => {
                  const isActive = idx === activeIndex;
                  const isCardSaved = savedIds.includes(card.id);
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => {
                        if (readingMode === 'card') {
                          scrollToCard(idx);
                        } else {
                          setActiveIndex(idx);
                        }
                      }}
                      className={`w-full text-right px-3.5 py-3 rounded-2xl transition-colors flex items-center justify-between gap-2 cursor-pointer border ${
                        isActive
                          ? shellTheme.sidebarItemActive
                          : `border-transparent ${shellTheme.sidebarItemIdle}`
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">
                          {card.surahName} · {card.ayahLabel}
                        </div>
                        <div className="text-[11px] opacity-70 truncate mt-0.5">
                          {card.scholarName || card.topic}
                        </div>
                      </div>
                      {isCardSaved && (
                        <Bookmark className={`w-3.5 h-3.5 fill-current shrink-0 ${shellTheme.homeIcon}`} />
                      )}
                    </button>
                  );
                })}
              </nav>
            ) : (
              <div className="text-xs opacity-70 py-6 text-center">
                لا توجد خواطر محفوظة حالياً.
              </div>
            )}

            <div className="pt-3 border-t border-current/15 text-[11px] opacity-75 flex items-center justify-between">
              <span>{readingMode === 'card' ? 'مرر عمودياً أو استخدم الأسهم' : 'وضع التركيز المفرد'}</span>
              <span className="tabular-nums">
                {visibleCards.length > 0 ? `${activeIndex + 1} / ${visibleCards.length}` : '0 / 0'}
              </span>
            </div>
          </aside>
        )}

        {/* Content Container */}
        <div className="relative flex-1 min-w-0 h-full flex flex-col">
          {visibleCards.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
              <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center ${shellTheme.emptyIcon}`}>
                <Bookmark className="w-6 h-6" />
              </div>
              <div className="space-y-1.5 max-w-xs">
                <h2 className="text-base font-bold">
                  {searchQuery.trim()
                    ? 'لم نعثر على آية أو خاطرة مطابقة'
                    : filterMode === 'saved'
                    ? 'لا توجد بطاقات محفوظة مطابقة'
                    : 'لا توجد بطاقات مطابقة'}
                </h2>
                <p className="text-xs leading-relaxed opacity-75">
                  {searchQuery.trim()
                    ? `جرّب البحث بكلمة أخرى أو اسم السورة بدلاً من «${searchQuery.trim()}».`
                    : filterMode === 'saved' && activeFolder
                    ? `مجلد «${activeFolder.name}» فارغ حالياً. اضغط على أيقونة المجلد في أي بطاقة لإضافتها هنا.`
                    : filterMode === 'saved' && selectedFolderId === 'unassigned'
                    ? 'جميع خواطرك المحفوظة منظمة داخل مجلداتك.'
                    : selectedTopic !== 'all'
                    ? 'لا توجد خواطر تطابق هذا الموضوع مع التصفية الحالية. جرّب اختيار موضوع آخر أو عرض الكل.'
                    : filterMode === 'saved' && selectedScholar !== 'all'
                    ? `لا توجد خواطر محفوظة حالياً لـ ${selectedScholar}.`
                    : 'اضغط على أيقونة الحفظ أو المجلد في أعلى أي بطاقة لتعود إليها وتنظمها بسهولة لاحقاً.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFilterMode('all');
                  setSelectedScholar('all');
                  setSelectedTopic('all');
                  setSelectedFolderId('all');
                  setSearchQuery('');
                  setVoiceError(null);
                }}
                className={`min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${shellTheme.primaryBtn}`}
              >
                عرض جميع الخواطر
              </button>
            </div>
          ) : readingMode === 'card' ? (
            <>
              <div
                ref={feedRef}
                onScroll={handleFeedScroll}
                onWheel={cancelScrollAnim}
                onTouchStart={cancelScrollAnim}
                onPointerDown={cancelScrollAnim}
                className="flex-1 h-full overflow-y-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6 overscroll-contain"
              >
                {visibleCards.map((card, idx) => (
                  <ReflectionCardView
                    key={card.id}
                    card={card}
                    index={idx}
                    total={visibleCards.length}
                    isSaved={savedIds.includes(card.id)}
                    isRevealed={Boolean(revealedIds[card.id])}
                    isPlayingAudio={playingId === card.id}
                    isLoadingAudio={loadingAudioId === card.id}
                    audioProgress={playingId === card.id ? audioProgress : 0}
                    audioMode={playingId === card.id || loadingAudioId === card.id ? audioMode : null}
                    hasCustomVideo={Boolean(attachments[card.id]?.videoUrl || card.videoUrl)}
                    customAttachment={attachments[card.id]}
                    readingMode="card"
                    themeMode={themeMode}
                    fontScale={fontScale}
                    reciterLabel={getReciterOption(reciterId).fullName}
                    folderCount={cardFolderCountMap.get(card.id) || 0}
                    onToggleSave={handleToggleSave}
                    onToggleReveal={handleToggleReveal}
                    onToggleAudio={handleToggleCardAudio}
                    onToggleExplanation={handleToggleCardExplanation}
                    onShare={setShareCard}
                    onOpenFolders={handleOpenFoldersForCard}
                    onOpenVideo={setVideoCard}
                    onNext={() => scrollToCard(idx + 1)}
                    onPrev={() => scrollToCard(idx - 1)}
                  />
                ))}
              </div>

              {/* Desktop Up/Down Navigation Controls */}
              {visibleCards.length > 1 && (
                <div className="hidden md:flex flex-col gap-2 absolute left-4 top-1/2 -translate-y-1/2 z-20">
                  <button
                    type="button"
                    onClick={() => scrollToCard(activeIndex - 1)}
                    disabled={activeIndex === 0}
                    aria-label="البطاقة السابقة"
                    className={`min-w-[44px] min-h-[44px] rounded-full border flex items-center justify-center shadow-xs disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer ${shellTheme.sideArrow}`}
                  >
                    <ChevronUp className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToCard(activeIndex + 1)}
                    disabled={activeIndex >= visibleCards.length - 1}
                    aria-label="البطاقة التالية"
                    className={`min-w-[44px] min-h-[44px] rounded-full border flex items-center justify-center shadow-xs disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer ${shellTheme.sideArrow}`}
                  >
                    <ChevronDown className="w-5 h-5" />
                  </button>
                </div>
              )}
            </>
          ) : readingMode === 'focus' ? (
            <div className="flex-1 h-full overflow-y-auto p-3 sm:p-6 flex items-center justify-center">
              <ReflectionCardView
                key={visibleCards[activeIndex]?.id}
                card={visibleCards[activeIndex]}
                index={activeIndex}
                total={visibleCards.length}
                isSaved={savedIds.includes(visibleCards[activeIndex]?.id)}
                isRevealed={Boolean(revealedIds[visibleCards[activeIndex]?.id])}
                isPlayingAudio={playingId === visibleCards[activeIndex]?.id}
                isLoadingAudio={loadingAudioId === visibleCards[activeIndex]?.id}
                audioProgress={playingId === visibleCards[activeIndex]?.id ? audioProgress : 0}
                audioMode={
                  playingId === visibleCards[activeIndex]?.id ||
                  loadingAudioId === visibleCards[activeIndex]?.id
                    ? audioMode
                    : null
                }
                hasCustomVideo={Boolean(
                  attachments[visibleCards[activeIndex]?.id]?.videoUrl ||
                    visibleCards[activeIndex]?.videoUrl
                )}
                customAttachment={attachments[visibleCards[activeIndex]?.id]}
                readingMode="focus"
                themeMode={themeMode}
                fontScale={fontScale}
                reciterLabel={getReciterOption(reciterId).fullName}
                folderCount={
                  visibleCards[activeIndex]
                    ? cardFolderCountMap.get(visibleCards[activeIndex].id) || 0
                    : 0
                }
                onToggleSave={handleToggleSave}
                onToggleReveal={handleToggleReveal}
                onToggleAudio={handleToggleCardAudio}
                onToggleExplanation={handleToggleCardExplanation}
                onShare={setShareCard}
                onOpenFolders={handleOpenFoldersForCard}
                onOpenVideo={setVideoCard}
                onNext={() => setActiveIndex((prev) => Math.min(visibleCards.length - 1, prev + 1))}
                onPrev={() => setActiveIndex((prev) => Math.max(0, prev - 1))}
              />
            </div>
          ) : (
            <div className="flex-1 h-full overflow-y-auto p-3 sm:p-6">
              <div className="max-w-2xl mx-auto space-y-5 pb-12">
                <div className="text-center pb-2 border-b border-current/10 space-y-1">
                  <h2 className="text-base sm:text-lg font-bold">وضع القائمة المتسلسلة</h2>
                  <p className="text-xs opacity-75">
                    تصفح جميع البطاقات تباعاً بقراءة هادئة ومستمرة.
                  </p>
                </div>
                {visibleCards.map((card, idx) => (
                  <ReflectionCardView
                    key={card.id}
                    card={card}
                    index={idx}
                    total={visibleCards.length}
                    isSaved={savedIds.includes(card.id)}
                    isRevealed={Boolean(revealedIds[card.id])}
                    isPlayingAudio={playingId === card.id}
                    isLoadingAudio={loadingAudioId === card.id}
                    audioProgress={playingId === card.id ? audioProgress : 0}
                    audioMode={playingId === card.id || loadingAudioId === card.id ? audioMode : null}
                    hasCustomVideo={Boolean(attachments[card.id]?.videoUrl || card.videoUrl)}
                    customAttachment={attachments[card.id]}
                    readingMode="list"
                    themeMode={themeMode}
                    fontScale={fontScale}
                    reciterLabel={getReciterOption(reciterId).fullName}
                    folderCount={cardFolderCountMap.get(card.id) || 0}
                    onToggleSave={handleToggleSave}
                    onToggleReveal={handleToggleReveal}
                    onToggleAudio={handleToggleCardAudio}
                    onToggleExplanation={handleToggleCardExplanation}
                    onShare={setShareCard}
                    onOpenFolders={handleOpenFoldersForCard}
                    onOpenVideo={setVideoCard}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Persistent Bottom Audio Player Bar */}
      <AudioPlayerBar
        currentCard={currentDisplayedCard}
        reciterFullName={getReciterOption(reciterId).fullName}
        tafsirVoiceGender={tafsirVoiceGender}
        isPlaying={Boolean(playingId)}
        isLoading={Boolean(loadingAudioId)}
        audioMode={audioMode}
        progress={audioProgress}
        error={audioError}
        volume={volume}
        hasPrev={activeIndex > 0}
        hasNext={activeIndex < visibleCards.length - 1}
        themeMode={themeMode}
        onTogglePlay={() => {
          if (currentDisplayedCard) {
            handleToggleCardAudio(currentDisplayedCard);
          }
        }}
        onToggleTafsir={() => {
          if (currentDisplayedCard) {
            handleToggleCardExplanation(currentDisplayedCard);
          }
        }}
        onStopTafsir={stopSpeech}
        onChangeTafsirVoice={handleChangeTafsirVoice}
        onPrev={() => {
          const prevIdx = Math.max(0, activeIndex - 1);
          if (readingMode === 'card') {
            scrollToCard(prevIdx);
          } else {
            setActiveIndex(prevIdx);
          }
        }}
        onNext={() => {
          const nextIdx = Math.min(visibleCards.length - 1, activeIndex + 1);
          if (readingMode === 'card') {
            scrollToCard(nextIdx);
          } else {
            setActiveIndex(nextIdx);
          }
        }}
        onVolumeChange={setVolume}
      />

      {/* One-Tap Activation Toast */}
      {oneTapToast && (
        <div
          className={`fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl border shadow-lg text-xs font-bold whitespace-nowrap pointer-events-none ${shellTheme.headerBg} ${shellTheme.text}`}
          role="status"
          aria-live="polite"
        >
          {oneTapToast}
        </div>
      )}

      {/* Video Reflection Bottom Sheet / Modal */}
      <VideoReflectionSheet
        card={videoCard}
        attachment={videoCard ? attachments[videoCard.id] : undefined}
        isPlayingAudio={Boolean(videoCard && playingId === videoCard.id && audioMode !== 'explanation')}
        themeMode={themeMode}
        onToggleAudio={handleToggleCardAudio}
        onAttachVideo={handleAttachVideo}
        onRemoveVideo={handleRemoveVideo}
        onClose={() => setVideoCard(null)}
      />

      {/* Share Reflection Card Modal (Copy Text / Share or Download Image) */}
      <ShareReflectionModal
        card={shareCard}
        themeMode={themeMode}
        onClose={() => setShareCard(null)}
      />

      {/* Custom Saved Folders Manager Modal */}
      <FolderManagerModal
        isOpen={isFolderModalOpen}
        card={folderTargetCard}
        folders={folders}
        themeMode={themeMode}
        onCreateFolder={handleCreateFolder}
        onRenameFolder={handleRenameFolder}
        onDeleteFolder={handleDeleteFolder}
        onToggleCardInFolder={handleToggleCardInFolder}
        onClose={() => {
          setIsFolderModalOpen(false);
          setFolderTargetCard(null);
        }}
      />

      {/* Audio & Optional External TTS Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        tafsirVoiceGender={tafsirVoiceGender}
        externalTts={externalTts}
        themeMode={themeMode}
        onChangeTafsirVoice={handleChangeTafsirVoice}
        onSaveExternalTts={handleSaveExternalTts}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* Full Topics Index Modal */}
      <TopicIndexModal
        isOpen={isIndexOpen}
        cards={REFLECTION_CARDS}
        themeMode={themeMode}
        onSelectCard={handleJumpToCard}
        onSelectTopic={(topicId) => {
          setFilterMode('all');
          setSelectedScholar('all');
          setSelectedFolderId('all');
          setSearchQuery('');
          setVoiceError(null);
          setSelectedTopic(topicId);
        }}
        onClose={() => setIsIndexOpen(false)}
      />
    </div>
  );
}
