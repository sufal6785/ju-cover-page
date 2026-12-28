import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  GraduationCap,
  Info,
  Link2,
  Moon,
  Printer,
  Share2,
  Sun,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import { type ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createDefaultCoverDocument,
  formatDesignation,
  formatUnitHeader,
  JU_UNITS,
} from './core/defaults';
import {
  COVER_TYPES,
  type CoverDocument,
  type CoverLanguage,
  type CoverType,
  type FontFamilyChoice,
  type LogoMode,
  type PrintMode,
  sanitizeText,
  type TemplateId,
  type UnitEntry,
  type UnitId,
} from './core/schema';
import { applySharePayload, decodeShareLink, encodeShareLink } from './core/share-link';
import { SITE_LOGO_DATA_URL } from './core/site-logo';
import { validateCoverDocument } from './core/validation';
import {
  deleteProfile,
  exportWorkspaceJson,
  importWorkspaceJson,
  loadWorkspace,
  recordCourseHistory,
  recordRecentCover,
  saveWorkspace,
  upsertProfile,
} from './storage/db';
import { createEmptyWorkspace, type LocalWorkspaceV1 } from './storage/migrations';
import { ACCENT_SWATCHES, TEMPLATE_DEFINITIONS } from './templates/registry';
import { AboutModal } from './ui/AboutModal';
import { CoverPreview } from './ui/CoverPreview';
import { SelectField, type SelectGroup } from './ui/SelectField';
import { TeacherPicker } from './ui/TeacherPicker';
import {
  isInAppBrowser,
  readImageFileAsDataUrl,
  triggerBlobDownload,
  tryShareFile,
} from './ui/utils';
import { YearSemesterPicker } from './ui/YearSemesterPicker';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type EditorTab = 'student' | 'course' | 'teacher' | 'options';

const COVER_TYPE_LABELS: Record<CoverType, string> = {
  assignment: 'Assignment',
  'lab-report': 'Lab Report',
  report: 'Report',
  'thesis-project': 'Thesis / Project',
};

export function App() {
  const [doc, setDoc] = useState<CoverDocument>(() => createDefaultCoverDocument('cse'));
  const [workspace, setWorkspace] = useState<LocalWorkspaceV1>(() => createEmptyWorkspace());
  const [activeTab, setActiveTab] = useState<EditorTab>('student');
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return window.localStorage.getItem('ju-cover-theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', darkMode);
    try {
      window.localStorage.setItem('ju-cover-theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage restrictions
    }
  }, [darkMode]);
  const [inAppBannerOpen, setInAppBannerOpen] = useState(() => isInAppBrowser());
  const [toast, setToast] = useState<{ kind: 'ok' | 'warn' | 'err'; text: string } | null>(null);
  const [busyExport, setBusyExport] = useState<'pdf' | 'docx' | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [profileLabel, setProfileLabel] = useState('My JU Profile');
  const logoInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const unitGroups: readonly SelectGroup[] = useMemo(() => {
    const groups = new Map<string, UnitEntry[]>();
    for (const unit of JU_UNITS) {
      const label = unit.faculty ?? 'Standalone Institutes';
      const list = groups.get(label) ?? [];
      list.push(unit);
      groups.set(label, list);
    }
    return Array.from(groups.entries()).map(([label, units]) => ({
      label,
      options: units.map((u) => ({ value: u.id, label: u.officialName, sublabel: u.shortName })),
    }));
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const showToast = useCallback((kind: 'ok' | 'warn' | 'err', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast((curr) => (curr?.text === text ? null : curr)), 4500);
  }, []);

  // Load IndexedDB workspace + hydrate non-PII CR share link (#d=v1...)
  useEffect(() => {
    let active = true;
    loadWorkspace().then((loaded) => {
      if (!active) return;
      setWorkspace(loaded);

      let nextDoc = createDefaultCoverDocument('cse');
      const activeProfile =
        loaded.profiles.find((p) => p.id === loaded.activeProfileId) ?? loaded.profiles[0];
      if (activeProfile) {
        nextDoc = {
          ...nextDoc,
          unitId: activeProfile.unitId,
          studentName: activeProfile.studentName,
          classRoll: activeProfile.classRoll,
          registrationNo: activeProfile.registrationNo,
          session: activeProfile.session,
          yearSemester: activeProfile.yearSemester,
          teachers: [
            { name: '', designation: '', unitName: formatUnitHeader(activeProfile.unitId) },
          ],
        };
      }
      if (loaded.customLogoDataUrl) {
        nextDoc.options.logoMode = 'upload';
      }

      const decoded = decodeShareLink(window.location.hash);
      if (decoded.status === 'ok') {
        nextDoc = applySharePayload(nextDoc, decoded.payload);
        showToast(
          'ok',
          `Loaded shared cover${decoded.payload.courseCode ? ` for ${decoded.payload.courseCode}` : ''} — your student profile was kept.`,
        );
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } else if (decoded.status === 'error') {
        showToast('err', decoded.message);
      }

      setDoc(nextDoc);
    });

    return () => {
      active = false;
    };
  }, [showToast]);

  const persistWorkspace = async (next: LocalWorkspaceV1) => {
    setWorkspace(next);
    try {
      await saveWorkspace(next);
    } catch {
      showToast('warn', 'Could not save to local browser storage.');
    }
  };

  const validation = useMemo(() => validateCoverDocument(doc), [doc]);
  const errorFor = (field: string) =>
    showErrors ? validation.errors.find((e) => e.field === field)?.message : undefined;

  const updateDoc = <K extends keyof CoverDocument>(key: K, value: CoverDocument[K]) => {
    setDoc((prev) => ({ ...prev, [key]: value }));
  };

  const handleUnitChange = (unitId: UnitId) => {
    const header = formatUnitHeader(unitId, doc.options.coverLanguage);
    setDoc((prev) => ({
      ...prev,
      unitId,
      teachers: prev.teachers.map((t, idx) =>
        idx === 0 ? { name: '', designation: '', unitName: header } : t,
      ),
    }));
  };

  const handleLanguageChange = (nextLang: CoverLanguage) => {
    setDoc((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) => ({
        ...t,
        designation: t.designation ? formatDesignation(t.designation, nextLang) : '',
        unitName:
          t.unitName === formatUnitHeader(prev.unitId, prev.options.coverLanguage)
            ? formatUnitHeader(prev.unitId, nextLang)
            : t.unitName,
      })),
      options: { ...prev.options, coverLanguage: nextLang },
    }));
  };

  const handleSaveProfile = async () => {
    const id = workspace.activeProfileId ?? `profile-${Date.now()}`;
    const next = upsertProfile(workspace, {
      id,
      label: profileLabel.trim() || 'My JU Profile',
      unitId: doc.unitId,
      studentName: doc.studentName,
      classRoll: doc.classRoll,
      registrationNo: doc.registrationNo,
      session: doc.session,
      yearSemester: doc.yearSemester,
    });
    await persistWorkspace(next);
    showToast('ok', 'Student profile saved locally in this browser.');
  };

  const handleLoadProfile = (profileId: string) => {
    const profile = workspace.profiles.find((p) => p.id === profileId);
    if (!profile) return;
    setDoc((prev) => ({
      ...prev,
      unitId: profile.unitId,
      studentName: profile.studentName,
      classRoll: profile.classRoll,
      registrationNo: profile.registrationNo,
      session: profile.session,
      yearSemester: profile.yearSemester,
    }));
    persistWorkspace({ ...workspace, activeProfileId: profile.id });
    showToast('ok', `Loaded profile "${profile.label}".`);
  };

  const handleDeleteProfile = async (profileId: string) => {
    const next = deleteProfile(workspace, profileId);
    await persistWorkspace(next);
    showToast('ok', 'Profile removed from local storage.');
  };

  const recordExportHistory = async () => {
    let next = recordCourseHistory(workspace, {
      unitId: doc.unitId,
      courseCode: doc.courseCode,
      courseTitle: doc.courseTitle,
    });
    next = recordRecentCover(next, doc);
    await persistWorkspace(next);
  };

  const handleExportPdf = async (shareInstead = false) => {
    if (!validation.isValid) {
      setShowErrors(true);
      showToast('err', 'Please fill the highlighted required fields before exporting.');
      return;
    }
    if (doc.options.coverLanguage === 'bn') {
      await recordExportHistory();
      showToast(
        'ok',
        'Opening Print / Save as PDF for crisp Bangla conjuncts (select "Save as PDF"). Or click DOCX for an editable Word file.',
      );
      window.setTimeout(() => window.print(), 250);
      return;
    }
    setBusyExport('pdf');
    try {
      const { exportCoverToPdf } = await import('./exporters/pdf-exporter');
      const res = await exportCoverToPdf(doc, {
        siteLogoDataUrl: SITE_LOGO_DATA_URL,
        customLogoDataUrl: workspace.customLogoDataUrl,
      });
      await recordExportHistory();

      if (shareInstead && (await tryShareFile(res.blob, res.filename, doc.title || 'JU Cover'))) {
        showToast('ok', `Shared ${res.filename} (${res.tier.id}, 1 page).`);
        return;
      }

      triggerBlobDownload(res.blob, res.filename);
      if (res.overflowed) {
        showToast(
          'warn',
          `Exported ${res.filename}, though extreme text length overflowed ${res.pageCount} pages. Shorten title or group list.`,
        );
      } else {
        showToast('ok', `Downloaded ${res.filename} (A4, 1 page, fit tier ${res.tier.id}).`);
      }
    } catch {
      showToast('err', 'PDF generation failed. You can also try the Print / Save as PDF button.');
    } finally {
      setBusyExport(null);
    }
  };

  const handleExportDocx = async () => {
    if (!validation.isValid) {
      setShowErrors(true);
      showToast('err', 'Please fill the highlighted required fields before exporting.');
      return;
    }
    setBusyExport('docx');
    try {
      const { exportCoverToDocx } = await import('./exporters/docx-exporter');
      const res = await exportCoverToDocx(doc, {
        siteLogoDataUrl: SITE_LOGO_DATA_URL,
        customLogoDataUrl: workspace.customLogoDataUrl,
      });
      await recordExportHistory();
      triggerBlobDownload(res.blob, res.filename);
      showToast('ok', `Downloaded editable ${res.filename}.`);
    } catch {
      showToast('err', 'DOCX generation failed. Please try again.');
    } finally {
      setBusyExport(null);
    }
  };

  const handleCopyShareLink = async () => {
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    const result = encodeShareLink(doc, baseUrl);
    if (!result.ok) {
      showToast('err', result.reason);
      return;
    }
    try {
      await navigator.clipboard.writeText(result.url);
      showToast('ok', 'Class link copied (contains zero student PII).');
    } catch {
      showToast('warn', 'Clipboard blocked. Share link length is valid and ready.');
    }
  };

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      const next = { ...workspace, customLogoDataUrl: dataUrl };
      await persistWorkspace(next);
      setDoc((prev) => ({ ...prev, options: { ...prev.options, logoMode: 'upload' } }));
      showToast('ok', 'Custom logo saved locally in this browser (never uploaded).');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Logo upload failed.');
    } finally {
      e.target.value = '';
    }
  };

  const handleExportBackup = () => {
    const json = exportWorkspaceJson(workspace);
    const blob = new Blob([json], { type: 'application/json' });
    triggerBlobDownload(blob, 'ju-cover-backup.json');
    showToast('ok', 'Local backup downloaded.');
  };

  const handleImportBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = importWorkspaceJson(text);
      await persistWorkspace(imported);
      showToast('ok', 'Backup restored successfully.');
    } catch {
      showToast('err', 'Invalid backup file. Existing local data was left unchanged.');
    } finally {
      e.target.value = '';
    }
  };

  const tabs: Array<{ id: EditorTab; label: string; icon: typeof User }> = [
    { id: 'student', label: 'Student', icon: User },
    { id: 'course', label: 'Course', icon: BookOpen },
    { id: 'teacher', label: 'Teacher', icon: GraduationCap },
    { id: 'options', label: 'Template', icon: FileText },
  ];

  const unitCourseHistory = workspace.courseHistory.filter((c) => c.unitId === doc.unitId);

  return (
    <div className="min-h-screen bg-slate-50 pb-24 transition-colors duration-150 lg:pb-8 dark:bg-slate-950">
      <header className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white p-0.5 shadow-2xs ring-1 ring-slate-200">
              <img
                src={SITE_LOGO_DATA_URL}
                alt="Jahangirnagar University emblem"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight text-slate-900 sm:text-lg dark:text-slate-100">
                JU Cover Page Generator
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Offline-ready · Zero tracking · A4 PDF &amp; DOCX
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Light mode' : 'Dark mode'}
              onClick={() => setDarkMode((prev) => !prev)}
              className="inline-flex cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white p-2 text-slate-700 hover:border-teal-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 hover:border-teal-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Info className="h-3.5 w-3.5 text-teal-800 dark:text-teal-400" />
              <span>About</span>
            </button>

            <div className="hidden items-center gap-2 lg:flex">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:border-teal-600 hover:bg-slate-50"
              >
                <Link2 className="h-3.5 w-3.5" />
                Copy Class Link
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:border-teal-600 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
              <button
                type="button"
                disabled={busyExport !== null}
                onClick={handleExportDocx}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-teal-800 bg-white px-3.5 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-50 disabled:opacity-50"
              >
                <FileText className="h-3.5 w-3.5" />
                {busyExport === 'docx' ? 'Building…' : 'Download DOCX'}
              </button>
              <button
                type="button"
                disabled={busyExport !== null}
                onClick={() => handleExportPdf(false)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-teal-900 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                {busyExport === 'pdf' ? 'Generating…' : 'Download PDF'}
              </button>
            </div>
          </div>
        </div>
      </header>

      {inAppBannerOpen ? (
        <div className="no-print mx-auto mt-3 max-w-7xl px-4">
          <div className="flex items-start justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
            <div className="flex gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p>
                You appear to be inside an in-app browser (Messenger/Facebook/Instagram). If PDF or
                DOCX downloads fail, tap the menu (⋮) and choose{' '}
                <strong>Open in Chrome / Safari</strong>.
              </p>
            </div>
            <button
              type="button"
              aria-label="Dismiss in-app browser banner"
              onClick={() => setInAppBannerOpen(false)}
              className="rounded p-1 hover:bg-amber-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div className="no-print fixed right-4 bottom-20 z-50 max-w-sm lg:bottom-6" role="status">
          <div
            className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium shadow-lg ${
              toast.kind === 'ok'
                ? 'border-teal-200 bg-teal-50 text-teal-950'
                : toast.kind === 'warn'
                  ? 'border-amber-300 bg-amber-50 text-amber-950'
                  : 'border-rose-300 bg-rose-50 text-rose-950'
            }`}
          >
            {toast.kind === 'ok' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
        </div>
      ) : null}

      <main className="mx-auto mt-4 grid max-w-7xl grid-cols-1 gap-6 px-4 lg:grid-cols-12">
        {/* Left: 4-section Editor */}
        <div className="no-print space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <SelectField
                className="sm:col-span-2"
                label="Department / Institute (All 38 JU Units)"
                name="unitId"
                value={doc.unitId}
                groups={unitGroups}
                searchable
                searchPlaceholder="Search department or institute..."
                onChange={(v) => handleUnitChange(v as UnitId)}
              />

              <fieldset className="sm:col-span-2">
                <legend className="text-xs font-semibold text-slate-700">Cover Page Type</legend>
                <div className="mt-1 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {COVER_TYPES.map((ct) => (
                    <button
                      key={ct}
                      type="button"
                      onClick={() => updateDoc('coverType', ct)}
                      className={`cursor-pointer rounded-md border px-2 py-1.5 text-xs font-medium transition ${
                        doc.coverType === ct
                          ? 'border-teal-900 bg-teal-900 text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:border-teal-600 hover:bg-slate-50'
                      }`}
                    >
                      {COVER_TYPE_LABELS[ct]}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="sm:col-span-2">
                <legend className="text-xs font-semibold text-slate-700">Cover Language</legend>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'en', label: 'English (Direct 1-Page PDF + DOCX)' },
                      { id: 'bn', label: 'বাংলা (Print-to-PDF + DOCX)' },
                    ] as Array<{ id: CoverLanguage; label: string }>
                  ).map((lang) => (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => handleLanguageChange(lang.id)}
                      className={`cursor-pointer rounded-md border px-2.5 py-1.5 text-xs font-semibold transition ${
                        doc.options.coverLanguage === lang.id
                          ? 'border-teal-900 bg-teal-900 text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:border-teal-600 hover:bg-slate-50'
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
                {doc.options.coverLanguage === 'bn' ? (
                  <p className="mt-1.5 rounded-md bg-teal-50 px-2.5 py-1.5 text-[11px] text-teal-950 ring-1 ring-teal-200">
                    Bangla mode uses self-hosted <strong>Noto Serif Bengali</strong> with HarfBuzz
                    shaping — click <strong>Download PDF</strong> to open Print / Save as PDF, or{' '}
                    <strong>DOCX</strong> for an editable Word file.
                  </p>
                ) : null}
              </fieldset>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <nav
              aria-label="Editor sections"
              className="grid grid-cols-4 border-b border-slate-200"
            >
              {tabs.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`flex flex-col items-center gap-1 px-2 py-2.5 text-[11px] font-semibold transition sm:flex-row sm:justify-center sm:gap-1.5 sm:text-xs ${
                    activeTab === id
                      ? 'border-b-2 border-teal-900 bg-teal-50/40 text-teal-900'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </nav>

            <div className="space-y-4 p-4">
              {activeTab === 'student' ? (
                <>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => updateDoc('submissionMode', 'individual')}
                      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-xs font-semibold ${
                        doc.submissionMode === 'individual'
                          ? 'border-teal-900 bg-teal-900 text-white'
                          : 'border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      <User className="h-3.5 w-3.5" />
                      Individual
                    </button>
                    <button
                      type="button"
                      onClick={() => updateDoc('submissionMode', 'group')}
                      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-xs font-semibold ${
                        doc.submissionMode === 'group'
                          ? 'border-teal-900 bg-teal-900 text-white'
                          : 'border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      <Users className="h-3.5 w-3.5" />
                      Group
                    </button>
                  </div>

                  {doc.submissionMode === 'individual' ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
                        Name *
                        <input
                          type="text"
                          maxLength={100}
                          value={doc.studentName}
                          onChange={(e) => updateDoc('studentName', sanitizeText(e.target.value))}
                          placeholder="Full name"
                          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                        />
                        {errorFor('studentName') ? (
                          <span className="mt-1 block text-xs text-rose-700">
                            {errorFor('studentName')}
                          </span>
                        ) : null}
                      </label>
                      <label className="block text-xs font-medium text-slate-700">
                        Roll *
                        <input
                          type="text"
                          maxLength={30}
                          value={doc.classRoll}
                          onChange={(e) => updateDoc('classRoll', sanitizeText(e.target.value))}
                          placeholder="e.g. 2021-101"
                          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                        />
                        {errorFor('classRoll') ? (
                          <span className="mt-1 block text-xs text-rose-700">
                            {errorFor('classRoll')}
                          </span>
                        ) : null}
                      </label>
                      <label className="block text-xs font-medium text-slate-700">
                        Registration No.
                        <input
                          type="text"
                          maxLength={30}
                          value={doc.registrationNo}
                          onChange={(e) =>
                            updateDoc('registrationNo', sanitizeText(e.target.value))
                          }
                          placeholder="Optional"
                          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                        />
                      </label>
                      <label className="block text-xs font-medium text-slate-700">
                        Session
                        <input
                          type="text"
                          maxLength={20}
                          value={doc.session}
                          onChange={(e) => updateDoc('session', sanitizeText(e.target.value))}
                          placeholder="e.g. 2021-22"
                          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                        />
                      </label>
                      <YearSemesterPicker
                        value={doc.yearSemester}
                        onChange={(combined) => updateDoc('yearSemester', combined)}
                      />
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <label className="block text-xs font-medium text-slate-700">
                        Group Members * (one per line)
                        <textarea
                          rows={5}
                          maxLength={1000}
                          value={doc.groupText}
                          onChange={(e) =>
                            updateDoc('groupText', sanitizeText(e.target.value, true))
                          }
                          placeholder={'1. Student Name (Roll 101)\n2. Student Name (Roll 102)'}
                          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                        />
                        {errorFor('groupText') ? (
                          <span className="mt-1 block text-xs text-rose-700">
                            {errorFor('groupText')}
                          </span>
                        ) : null}
                      </label>
                      <YearSemesterPicker
                        value={doc.yearSemester}
                        onChange={(combined) => updateDoc('yearSemester', combined)}
                      />
                    </div>
                  )}

                  <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="text-xs font-semibold text-slate-700">
                      Local Profile (stored only on this device)
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={60}
                        value={profileLabel}
                        onChange={(e) => setProfileLabel(e.target.value)}
                        placeholder="Profile label"
                        className="flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleSaveProfile}
                        className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Save
                      </button>
                    </div>
                    {workspace.profiles.length > 0 ? (
                      <div className="space-y-1">
                        {workspace.profiles.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between rounded bg-white px-2 py-1 text-xs ring-1 ring-slate-200"
                          >
                            <button
                              type="button"
                              onClick={() => handleLoadProfile(p.id)}
                              className="text-left font-medium text-teal-900 hover:underline"
                            >
                              {p.label} — {p.studentName || p.classRoll || p.unitId.toUpperCase()}
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete profile ${p.label}`}
                              onClick={() => handleDeleteProfile(p.id)}
                              className="text-slate-400 hover:text-rose-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </>
              ) : null}

              {activeTab === 'course' ? (
                <div className="space-y-3">
                  {unitCourseHistory.length > 0 ? (
                    <SelectField
                      label="Reuse Recent Course (saved locally)"
                      name="recent-course"
                      value=""
                      placeholder="-- Pick a recent course --"
                      options={unitCourseHistory.map((c) => ({
                        value: c.courseCode,
                        label: `${c.courseCode} — ${c.courseTitle}`,
                      }))}
                      onChange={(code) => {
                        const found = unitCourseHistory.find((c) => c.courseCode === code);
                        if (found) {
                          setDoc((prev) => ({
                            ...prev,
                            courseCode: found.courseCode,
                            courseTitle: found.courseTitle,
                          }));
                        }
                      }}
                    />
                  ) : null}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <label className="block text-xs font-medium text-slate-700">
                      {doc.options.courseLabelMode} {doc.coverType !== 'thesis-project' ? '*' : ''}
                      <input
                        type="text"
                        maxLength={30}
                        value={doc.courseCode}
                        onChange={(e) => updateDoc('courseCode', sanitizeText(e.target.value))}
                        placeholder="e.g. CSE 3102"
                        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      />
                      {errorFor('courseCode') ? (
                        <span className="mt-1 block text-xs text-rose-700">
                          {errorFor('courseCode')}
                        </span>
                      ) : null}
                    </label>
                    <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
                      Course Title {doc.coverType !== 'thesis-project' ? '*' : ''}
                      <input
                        type="text"
                        maxLength={150}
                        value={doc.courseTitle}
                        onChange={(e) => updateDoc('courseTitle', sanitizeText(e.target.value))}
                        placeholder="Type course title"
                        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      />
                      {errorFor('courseTitle') ? (
                        <span className="mt-1 block text-xs text-rose-700">
                          {errorFor('courseTitle')}
                        </span>
                      ) : null}
                    </label>
                  </div>

                  {doc.coverType !== 'thesis-project' ? (
                    <label className="block text-xs font-medium text-slate-700">
                      {doc.coverType === 'lab-report'
                        ? 'Experiment No.'
                        : doc.coverType === 'report'
                          ? 'Report No.'
                          : 'Assignment No.'}
                      <input
                        type="text"
                        maxLength={20}
                        value={doc.itemNumber}
                        onChange={(e) => updateDoc('itemNumber', sanitizeText(e.target.value))}
                        placeholder="e.g. 01"
                        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      />
                    </label>
                  ) : null}

                  <label className="block text-xs font-medium text-slate-700">
                    Title *
                    <textarea
                      rows={3}
                      maxLength={300}
                      value={doc.title}
                      onChange={(e) => updateDoc('title', sanitizeText(e.target.value, true))}
                      placeholder="Enter assignment, experiment, or thesis title"
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                    />
                    {errorFor('title') ? (
                      <span className="mt-1 block text-xs text-rose-700">{errorFor('title')}</span>
                    ) : null}
                  </label>

                  {doc.coverType === 'report' || doc.coverType === 'thesis-project' ? (
                    <label className="block text-xs font-medium text-slate-700">
                      Subtitle (optional)
                      <input
                        type="text"
                        maxLength={200}
                        value={doc.subtitle}
                        onChange={(e) => updateDoc('subtitle', sanitizeText(e.target.value))}
                        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                      />
                    </label>
                  ) : null}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {doc.coverType === 'lab-report' ? (
                      <label className="block text-xs font-medium text-slate-700">
                        Date of Experiment
                        <input
                          type="date"
                          value={doc.dateOfExperiment}
                          onChange={(e) => updateDoc('dateOfExperiment', e.target.value)}
                          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                        />
                      </label>
                    ) : null}
                    <label className="block text-xs font-medium text-slate-700">
                      Date of Submission
                      <input
                        type="date"
                        value={doc.dateOfSubmission}
                        onChange={(e) => updateDoc('dateOfSubmission', e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                      />
                    </label>
                  </div>
                </div>
              ) : null}

              {activeTab === 'teacher' ? (
                <div className="space-y-3">
                  <TeacherPicker
                    label={
                      doc.coverType === 'thesis-project' ? 'Supervisor *' : 'Primary Teacher *'
                    }
                    unitId={doc.unitId}
                    language={doc.options.coverLanguage}
                    value={
                      doc.teachers[0] ?? {
                        name: '',
                        designation: '',
                        unitName: formatUnitHeader(doc.unitId, doc.options.coverLanguage),
                      }
                    }
                    onChange={(next) => {
                      setDoc((prev) => ({
                        ...prev,
                        teachers: prev.teachers[1] ? [next, prev.teachers[1]] : [next],
                      }));
                    }}
                    error={errorFor('teachers.0.name')}
                  />

                  {doc.teachers[1] ? (
                    <TeacherPicker
                      label="Second Teacher (optional)"
                      unitId={doc.unitId}
                      language={doc.options.coverLanguage}
                      value={doc.teachers[1]}
                      onChange={(next) => {
                        setDoc((prev) => ({
                          ...prev,
                          teachers: [
                            prev.teachers[0] ?? {
                              name: '',
                              designation: '',
                              unitName: formatUnitHeader(prev.unitId),
                            },
                            next,
                          ],
                        }));
                      }}
                      onRemove={() =>
                        setDoc((prev) => ({
                          ...prev,
                          teachers: prev.teachers.slice(0, 1),
                        }))
                      }
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setDoc((prev) => ({
                          ...prev,
                          teachers: [
                            prev.teachers[0] ?? {
                              name: '',
                              designation: '',
                              unitName: formatUnitHeader(prev.unitId),
                            },
                            { name: '', designation: '', unitName: formatUnitHeader(prev.unitId) },
                          ],
                        }))
                      }
                      className="w-full rounded-md border border-dashed border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-teal-700 hover:text-teal-900"
                    >
                      + Add Second Teacher / Co-Supervisor
                    </button>
                  )}
                </div>
              ) : null}

              {activeTab === 'options' ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-slate-700">Template</span>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {TEMPLATE_DEFINITIONS.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => updateDoc('templateId', t.id as TemplateId)}
                          className={`rounded-lg border p-3 text-left transition ${
                            doc.templateId === t.id
                              ? 'border-teal-900 bg-teal-50/60 ring-1 ring-teal-900'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <p className="text-xs font-bold text-slate-900">{t.name}</p>
                          <p className="mt-0.5 text-[11px] text-slate-600">{t.description}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <fieldset>
                      <legend className="mb-1 text-xs font-semibold text-slate-700">
                        Print Style
                      </legend>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(
                          [
                            { id: 'color', label: 'Color' },
                            { id: 'bw', label: 'B&W Print' },
                          ] as Array<{ id: PrintMode; label: string }>
                        ).map((pm) => (
                          <button
                            key={pm.id}
                            type="button"
                            onClick={() =>
                              setDoc((prev) => ({
                                ...prev,
                                options: { ...prev.options, printMode: pm.id },
                              }))
                            }
                            className={`cursor-pointer rounded-md border px-2.5 py-1.5 text-xs font-semibold ${
                              doc.options.printMode === pm.id
                                ? 'border-teal-900 bg-teal-900 text-white'
                                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {pm.label}
                          </button>
                        ))}
                      </div>
                    </fieldset>

                    <fieldset>
                      <legend className="mb-1 text-xs font-semibold text-slate-700">
                        Font Family (English)
                      </legend>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(
                          [
                            { id: 'serif', label: 'Serif (Times)' },
                            { id: 'sans', label: 'Modern Sans' },
                          ] as Array<{ id: FontFamilyChoice; label: string }>
                        ).map((ff) => (
                          <button
                            key={ff.id}
                            type="button"
                            onClick={() =>
                              setDoc((prev) => ({
                                ...prev,
                                options: { ...prev.options, fontFamily: ff.id },
                              }))
                            }
                            className={`cursor-pointer rounded-md border px-2.5 py-1.5 text-xs font-semibold ${
                              doc.options.fontFamily === ff.id
                                ? 'border-teal-900 bg-teal-900 text-white'
                                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {ff.label}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  </div>

                  {doc.options.printMode === 'color' ? (
                    <fieldset className="space-y-1.5">
                      <legend className="text-xs font-semibold text-slate-700">Accent Color</legend>
                      <div className="flex flex-wrap items-center gap-2">
                        {ACCENT_SWATCHES.map((sw) => {
                          const isSelected = doc.options.accentColor === sw.hex;
                          return (
                            <button
                              key={sw.id}
                              type="button"
                              aria-label={`Accent color ${sw.label}`}
                              title={sw.label}
                              onClick={() =>
                                setDoc((prev) => ({
                                  ...prev,
                                  options: { ...prev.options, accentColor: sw.hex },
                                }))
                              }
                              className={`h-7 w-7 cursor-pointer rounded-full border-2 transition ${
                                isSelected
                                  ? 'scale-110 border-slate-900 ring-2 ring-teal-500/40'
                                  : 'border-white shadow-sm ring-1 ring-slate-300'
                              }`}
                              style={{ backgroundColor: sw.hex }}
                            />
                          );
                        })}
                        <input
                          type="color"
                          aria-label="Custom accent color"
                          value={doc.options.accentColor ?? '#007a78'}
                          onChange={(e) =>
                            setDoc((prev) => ({
                              ...prev,
                              options: { ...prev.options, accentColor: e.target.value },
                            }))
                          }
                          className="h-7 w-9 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                        />
                        {doc.options.accentColor ? (
                          <button
                            type="button"
                            onClick={() =>
                              setDoc((prev) => ({
                                ...prev,
                                options: { ...prev.options, accentColor: undefined },
                              }))
                            }
                            className="cursor-pointer text-[11px] font-medium text-slate-500 underline hover:text-slate-800"
                          >
                            Reset
                          </button>
                        ) : null}
                      </div>
                    </fieldset>
                  ) : null}

                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-slate-700">
                      University Logo Option
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'site', label: 'Site Emblem' },
                          { id: 'upload', label: 'Upload Logo' },
                          { id: 'none', label: 'No Logo' },
                        ] as Array<{ id: LogoMode; label: string }>
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            if (opt.id === 'upload' && !workspace.customLogoDataUrl) {
                              logoInputRef.current?.click();
                              return;
                            }
                            setDoc((prev) => ({
                              ...prev,
                              options: { ...prev.options, logoMode: opt.id },
                            }));
                          }}
                          className={`rounded-md border px-2 py-2 text-xs font-semibold ${
                            doc.options.logoMode === opt.id
                              ? 'border-teal-900 bg-teal-900 text-white'
                              : 'border-slate-300 bg-white text-slate-700'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="inline-flex items-center gap-1 font-medium text-teal-800 underline"
                      >
                        <Upload className="h-3 w-3" />
                        {workspace.customLogoDataUrl ? 'Replace uploaded logo' : 'Choose logo file'}
                      </button>
                      <span>PNG/JPG/WebP, stored locally only.</span>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs text-slate-700">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={doc.options.showBorder}
                        onChange={(e) =>
                          setDoc((prev) => ({
                            ...prev,
                            options: { ...prev.options, showBorder: e.target.checked },
                          }))
                        }
                      />
                      Show page border frame
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={doc.options.showWatermark}
                        onChange={(e) =>
                          setDoc((prev) => ({
                            ...prev,
                            options: { ...prev.options, showWatermark: e.target.checked },
                          }))
                        }
                      />
                      Show faint watermark (when logo image is loaded)
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={doc.options.showAssessmentTable}
                        onChange={(e) =>
                          setDoc((prev) => ({
                            ...prev,
                            options: { ...prev.options, showAssessmentTable: e.target.checked },
                          }))
                        }
                      />
                      Include CO/PO &amp; marks assessment table
                    </label>
                    <SelectField
                      label="Course label style"
                      name="course-label-mode"
                      value={doc.options.courseLabelMode}
                      buttonClassName="text-xs py-1.5"
                      options={[
                        { value: 'Course Code', label: 'Course Code' },
                        { value: 'Course No.', label: 'Course No.' },
                      ]}
                      onChange={(mode) =>
                        setDoc((prev) => ({
                          ...prev,
                          options: {
                            ...prev.options,
                            courseLabelMode: mode as 'Course Code' | 'Course No.',
                          },
                        }))
                      }
                    />
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-3">
                    <button
                      type="button"
                      onClick={handleExportBackup}
                      className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Export Backup JSON
                    </button>
                    <button
                      type="button"
                      onClick={() => backupInputRef.current?.click()}
                      className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Import Backup JSON
                    </button>
                    <input
                      ref={backupInputRef}
                      type="file"
                      accept="application/json"
                      onChange={handleImportBackup}
                      className="hidden"
                    />
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          {validation.warnings.length > 0 ? (
            <div className="space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              {validation.warnings.map((w) => (
                <p key={`${w.field}-${w.message}`} className="flex items-start gap-1.5">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                  <span>{w.message}</span>
                </p>
              ))}
            </div>
          ) : null}
        </div>

        {/* Right: Live A4 Preview */}
        <div className="hidden lg:col-span-7 lg:block">
          <div className="sticky top-20">
            <CoverPreview
              doc={doc}
              siteLogoDataUrl={SITE_LOGO_DATA_URL}
              customLogoDataUrl={workspace.customLogoDataUrl}
            />
          </div>
        </div>
      </main>

      {/* Mobile full-screen preview modal */}
      {showMobilePreview ? (
        <div className="fixed inset-0 z-40 flex flex-col bg-slate-900 p-3 lg:hidden">
          <div className="mb-2 flex items-center justify-between text-white">
            <span className="text-sm font-semibold">Live A4 Preview</span>
            <button
              type="button"
              aria-label="Close preview"
              onClick={() => setShowMobilePreview(false)}
              className="rounded-full bg-white/15 p-1.5 hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1 overflow-auto rounded-lg bg-slate-100 p-3">
            <CoverPreview
              doc={doc}
              siteLogoDataUrl={SITE_LOGO_DATA_URL}
              customLogoDataUrl={workspace.customLogoDataUrl}
            />
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 bg-slate-900 pt-1">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center justify-center gap-1 rounded-md bg-white px-2 py-2.5 text-xs font-semibold text-slate-900"
            >
              <Link2 className="h-3.5 w-3.5" />
              Class Link
            </button>
            <button
              type="button"
              disabled={busyExport !== null}
              onClick={() => handleExportPdf(true)}
              className="inline-flex items-center justify-center gap-1 rounded-md bg-teal-700 px-2 py-2.5 text-xs font-semibold text-white"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share PDF
            </button>
            <button
              type="button"
              disabled={busyExport !== null}
              onClick={handleExportDocx}
              className="inline-flex items-center justify-center gap-1 rounded-md bg-teal-900 px-2 py-2.5 text-xs font-semibold text-white"
            >
              <FileText className="h-3.5 w-3.5" />
              DOCX
            </button>
          </div>
        </div>
      ) : null}

      {/* Mobile sticky bottom action bar */}
      <div className="no-print fixed right-0 bottom-0 left-0 z-20 border-t border-slate-200 bg-white/95 px-3 py-2 backdrop-blur lg:hidden">
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setShowMobilePreview(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-2 py-2.5 text-xs font-semibold text-slate-800"
          >
            <Eye className="h-4 w-4" />
            Preview A4
          </button>
          <button
            type="button"
            disabled={busyExport !== null}
            onClick={handleExportDocx}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-teal-800 bg-white px-2 py-2.5 text-xs font-semibold text-teal-900"
          >
            <FileText className="h-4 w-4" />
            DOCX
          </button>
          <button
            type="button"
            disabled={busyExport !== null}
            onClick={() => handleExportPdf(false)}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-teal-900 px-2 py-2.5 text-xs font-semibold text-white"
          >
            <Download className="h-4 w-4" />
            {busyExport === 'pdf' ? '…' : 'PDF'}
          </button>
        </div>
      </div>

      {/* Persistent unofficial disclaimer (C-06) + About & Offline guide link */}
      <footer className="no-print mx-auto mt-8 max-w-7xl border-t border-slate-200 px-4 pt-4 text-center text-xs text-slate-500">
        <p>
          Unofficial student-built tool. Not affiliated with or endorsed by Jahangirnagar
          University. All data stays locally in your browser.
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setAboutOpen(true)}
            className="cursor-pointer font-medium text-teal-800 underline underline-offset-2 hover:text-teal-950"
          >
            About &amp; How to Use Offline
          </button>
          <span aria-hidden="true">·</span>
          <a
            href="https://github.com/sufal6785/ju-cover-page"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-slate-600 underline underline-offset-2 hover:text-slate-900"
          >
            GitHub
          </a>
        </div>
      </footer>

      <AboutModal
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        canInstall={Boolean(installPrompt)}
        onInstall={handleInstallApp}
      />
    </div>
  );
}
