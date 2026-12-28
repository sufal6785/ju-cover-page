import {
  CheckCircle2,
  Download,
  ExternalLink,
  Laptop,
  Lock,
  ShieldCheck,
  Smartphone,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { SITE_LOGO_DATA_URL } from '../core/site-logo';

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
  canInstall: boolean;
  onInstall: () => void;
}

export function AboutModal({ open, onClose, canInstall, onInstall }: AboutModalProps) {
  const [isOnline, setIsOnline] = useState(
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );

  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white p-0.5 ring-1 ring-slate-200">
              <img
                src={SITE_LOGO_DATA_URL}
                alt="Jahangirnagar University emblem"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <h2
                id="about-modal-title"
                className="text-base font-bold text-slate-900 dark:text-slate-100"
              >
                About &amp; Offline Guide
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                JU Cover Page Generator · v0.1.0
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close About dialog"
            onClick={onClose}
            className="cursor-pointer rounded-full p-1.5 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-5 py-5 text-sm text-slate-700 dark:text-slate-300">
          {/* Status badge */}
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 text-xs ${
              isOnline
                ? 'border-teal-200 bg-teal-50 text-teal-950 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-100'
                : 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-100'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {isOnline ? (
                <Wifi className="h-4 w-4 text-teal-700 dark:text-teal-400" />
              ) : (
                <WifiOff className="h-4 w-4" />
              )}
              <span>
                {isOnline
                  ? 'Online — app & all 736 JU faculty cache automatically for offline use.'
                  : 'Offline — PDF, DOCX, profiles, and all 736 faculty work normally.'}
              </span>
            </div>
            {canInstall ? (
              <button
                type="button"
                onClick={onInstall}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-teal-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-700 dark:hover:bg-teal-600"
              >
                <Download className="h-3.5 w-3.5" />
                Install App
              </button>
            ) : null}
          </div>

          {/* About */}
          <section className="space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">What is this?</h3>
            <p className="leading-relaxed">
              <strong>JU Cover Page Generator</strong> is a free, open-source Progressive Web App
              (PWA) built for Jahangirnagar University students to create clean, single-page A4
              academic cover pages (Assignment, Lab Report, Report, Thesis/Project) in both{' '}
              <strong>PDF</strong> and editable <strong>.docx</strong> formats — directly in the
              browser with zero login.
            </p>
            <ul className="mt-2 grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2">
              {[
                'All 38 JU departments & institutes',
                '736 faculty members from juniv.edu',
                'Non-departmental & external faculty support',
                'Guaranteed 1-page A4 auto-fit PDF',
                'Editable Microsoft Word (.docx) export',
                'Zero-PII CR shareable class links',
              ].map((item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* How to use offline */}
          <section className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
              <WifiOff className="h-4 w-4 text-teal-800 dark:text-teal-400" />
              How to Use in Offline Mode
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Open this page once with internet so your browser saves the app, emblem, and all 736
              faculty entries. After that, it works completely offline — even in airplane mode or
              flaky hostel Wi-Fi.
            </p>
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
              <div className="rounded-lg bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
                <p className="mb-1 flex items-center gap-1 font-bold text-slate-900 dark:text-slate-100">
                  <Smartphone className="h-3.5 w-3.5 text-teal-800 dark:text-teal-400" />
                  Android (Chrome)
                </p>
                <ol className="list-decimal space-y-1 pl-4 text-slate-600 dark:text-slate-300">
                  <li>Open the site in Chrome.</li>
                  <li>
                    Tap menu (⋮) → <strong>Add to Home screen</strong> /{' '}
                    <strong>Install app</strong>.
                  </li>
                  <li>Launch from your home screen anytime offline.</li>
                </ol>
              </div>
              <div className="rounded-lg bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
                <p className="mb-1 flex items-center gap-1 font-bold text-slate-900 dark:text-slate-100">
                  <Smartphone className="h-3.5 w-3.5 text-teal-800 dark:text-teal-400" />
                  iPhone / iPad (Safari)
                </p>
                <ol className="list-decimal space-y-1 pl-4 text-slate-600 dark:text-slate-300">
                  <li>Open the site in Safari.</li>
                  <li>
                    Tap the <strong>Share</strong> icon (□↑).
                  </li>
                  <li>
                    Choose <strong>Add to Home Screen</strong>.
                  </li>
                </ol>
              </div>
              <div className="rounded-lg bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
                <p className="mb-1 flex items-center gap-1 font-bold text-slate-900 dark:text-slate-100">
                  <Laptop className="h-3.5 w-3.5 text-teal-800 dark:text-teal-400" />
                  Desktop (Chrome / Edge)
                </p>
                <ol className="list-decimal space-y-1 pl-4 text-slate-600 dark:text-slate-300">
                  <li>Look for the install icon in the address bar.</li>
                  <li>
                    Click <strong>Install</strong>.
                  </li>
                  <li>Use it like a standalone offline app.</li>
                </ol>
              </div>
            </div>
            <p className="text-[11px] text-amber-800 dark:text-amber-300">
              Tip: If you opened this link from Messenger, Facebook, or Instagram, tap ⋮ and choose{' '}
              <strong>Open in Chrome / Safari</strong> first so downloads and offline install work.
            </p>
          </section>

          {/* Privacy */}
          <section className="space-y-1.5">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
              <Lock className="h-4 w-4 text-teal-800 dark:text-teal-400" />
              Privacy &amp; Security
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              There is no backend server, no database, no analytics, and no ads. Your name, roll,
              registration number, profiles, course history, and uploaded logo never leave your
              browser — everything is stored locally in IndexedDB and cleared whenever you clear
              site data. Shared class links encode only non-personal fields (course, title, teacher,
              and dates) inside the URL fragment (<code>#d=...</code>).
            </p>
          </section>

          {/* Disclaimer */}
          <section className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-700 dark:bg-slate-800/60">
            <p className="flex items-start gap-2 font-semibold text-slate-900 dark:text-slate-100">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-700 dark:text-slate-300" />
              <span>
                Unofficial student-built tool. Not affiliated with or endorsed by Jahangirnagar
                University.
              </span>
            </p>
            <p className="mt-1.5 pl-6 text-slate-600 dark:text-slate-300">
              Faculty names and designations are sourced from public pages on <code>juniv.edu</code>
              . Found an outdated entry or bug? Please open an issue or pull request on GitHub.
            </p>
          </section>

          {/* Source & credit */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>MIT License · Clean-room build</span>
            <a
              href="https://github.com/sufal6785/ju-cover-page"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-teal-900 hover:underline dark:text-teal-400"
            >
              View on GitHub
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
