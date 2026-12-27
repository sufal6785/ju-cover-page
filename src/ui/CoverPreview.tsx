import { estimateFitTier } from '../core/auto-fit';
import type { CoverDocument } from '../core/schema';
import { buildCoverViewModel, getTemplateDefinition } from '../templates/registry';

interface CoverPreviewProps {
  doc: CoverDocument;
  siteLogoDataUrl: string | null;
  customLogoDataUrl: string | null;
}

export function CoverPreview({ doc, siteLogoDataUrl, customLogoDataUrl }: CoverPreviewProps) {
  const vm = buildCoverViewModel(doc, { siteLogoDataUrl, customLogoDataUrl });
  const template = getTemplateDefinition(doc.templateId);
  const tier = estimateFitTier({
    titleLength: vm.title.length,
    courseTitleLength: vm.courseTitleLine?.length ?? 0,
    groupLines: vm.groupLines.length,
    teacherCount: vm.teachers.length,
    showAssessmentTable: vm.showAssessmentTable,
    hasLogo: Boolean(vm.resolvedLogoDataUrl),
  });

  const accent = template.accentColor;

  const submittedByNode = (
    <div
      className="flex-1 text-left"
      style={{
        border: template.boxedInfoBlocks || vm.showBorder ? `1px solid ${accent}` : undefined,
        borderTop: `1px solid ${template.boxedInfoBlocks || vm.showBorder ? accent : '#94a3b8'}`,
        padding: template.boxedInfoBlocks || vm.showBorder ? '10px' : '8px 6px',
      }}
    >
      <p
        className="mb-1.5 font-bold underline"
        style={{ color: accent, fontSize: `${Math.max(10, tier.baseFontPt)}px` }}
      >
        {vm.submittedByLabel}
      </p>
      {vm.isGroup ? (
        <div className="space-y-0.5" style={{ fontSize: `${tier.groupFontPt}px` }}>
          {vm.groupLines.length === 0 ? (
            <p className="italic text-slate-400">Group members appear here</p>
          ) : (
            vm.groupLines.map((line, i) => (
              <p key={`prev-g-${line}-${i === 0 ? 'first' : line.length}`}>{line}</p>
            ))
          )}
          {vm.studentRows.map((row) => (
            <p key={row.label} className="pt-1">
              <span className="font-bold">{row.label}: </span>
              {row.value}
            </p>
          ))}
        </div>
      ) : (
        <div
          className="space-y-0.5"
          style={{ fontSize: `${Math.max(9.5, tier.baseFontPt - 0.5)}px` }}
        >
          {vm.studentRows.length === 0 ? (
            <p className="italic text-slate-400">Student details appear here</p>
          ) : (
            vm.studentRows.map((row) => (
              <p key={row.label}>
                <span className="font-bold">{row.label}: </span>
                {row.value}
              </p>
            ))
          )}
        </div>
      )}
    </div>
  );

  const submittedToNode = (
    <div
      className="flex-1 text-left"
      style={{
        border: template.boxedInfoBlocks || vm.showBorder ? `1px solid ${accent}` : undefined,
        borderTop: `1px solid ${template.boxedInfoBlocks || vm.showBorder ? accent : '#94a3b8'}`,
        padding: template.boxedInfoBlocks || vm.showBorder ? '10px' : '8px 6px',
      }}
    >
      <p
        className="mb-1.5 font-bold underline"
        style={{ color: accent, fontSize: `${Math.max(10, tier.baseFontPt)}px` }}
      >
        {vm.submittedToLabel}
      </p>
      {vm.teachers.length === 0 ? (
        <p className="italic text-slate-400" style={{ fontSize: `${tier.baseFontPt - 0.5}px` }}>
          Select a faculty member
        </p>
      ) : (
        <div
          className="space-y-2"
          style={{ fontSize: `${Math.max(9.5, tier.baseFontPt - 0.5)}px` }}
        >
          {vm.teachers.map((t, order) => (
            <div key={`pv-${order === 0 ? 'p' : 's'}-${t.name}-${t.unitName}`}>
              {t.name ? <p className="font-bold">{t.name}</p> : null}
              {t.designation ? <p>{t.designation}</p> : null}
              {t.unitName ? <p>{t.unitName}</p> : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <section aria-label="Live A4 cover page preview" className="w-full">
      <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
        <span>
          A4 Preview · Auto-fit tier: <strong className="text-slate-700">{tier.id}</strong>
        </span>
        <span>210 × 297 mm</span>
      </div>
      <div
        className="print-only-sheet relative mx-auto aspect-[210/297] w-full max-w-[620px] overflow-hidden bg-white shadow-lg ring-1 ring-slate-200"
        style={{
          fontFamily: '"Times New Roman", Times, Georgia, serif',
          paddingTop: `${Math.round(tier.marginVerticalPt * 0.72)}px`,
          paddingBottom: `${Math.round(tier.marginVerticalPt * 0.72)}px`,
          paddingLeft: `${Math.round(tier.marginLeftPt * 0.72)}px`,
          paddingRight: `${Math.round(tier.marginRightPt * 0.72)}px`,
        }}
      >
        {vm.showWatermark && vm.resolvedLogoDataUrl ? (
          <img
            src={vm.resolvedLogoDataUrl}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute top-1/3 left-1/4 w-1/2 select-none opacity-10"
          />
        ) : null}

        <div
          className="relative flex h-full flex-col justify-between"
          style={{
            border: vm.showBorder ? `1.5px solid ${accent}` : undefined,
            padding: vm.showBorder ? `${Math.max(10, Math.round(tier.gapPt * 0.85))}px` : undefined,
          }}
        >
          <div className="flex flex-col items-center text-center">
            {vm.resolvedLogoDataUrl ? (
              <img
                src={vm.resolvedLogoDataUrl}
                alt="University emblem"
                className="mb-1.5 object-contain"
                style={{
                  width: `${Math.round(tier.logoSizePt * 0.78)}px`,
                  height: `${Math.round(tier.logoSizePt * 0.78)}px`,
                }}
              />
            ) : doc.options.logoMode !== 'none' ? (
              <div
                className="mb-1.5 flex items-center justify-center rounded-full border-2 font-bold"
                style={{
                  width: `${Math.round(tier.logoSizePt * 0.62)}px`,
                  height: `${Math.round(tier.logoSizePt * 0.62)}px`,
                  borderColor: accent,
                  color: accent,
                  fontSize: `${Math.max(12, Math.round(tier.logoSizePt * 0.22))}px`,
                }}
              >
                JU
              </div>
            ) : null}

            <h2
              className="font-bold leading-tight"
              style={{ color: accent, fontSize: `${Math.round(tier.universityFontPt * 0.92)}px` }}
            >
              {vm.universityName}
            </h2>
            <p
              className="text-slate-700"
              style={{ fontSize: `${Math.max(9, tier.baseFontPt - 1.5)}px` }}
            >
              {vm.universityLocation}
            </p>
            <p
              className="mt-1 font-bold text-slate-900"
              style={{ fontSize: `${Math.round(tier.headingFontPt * 0.92)}px` }}
            >
              {vm.unitHeader}
            </p>
            <div className="mt-2 w-3/4 border-b" style={{ borderColor: accent }} />
          </div>

          <div className="flex flex-col items-center gap-1 text-center">
            <span
              className="inline-block border px-4 py-1 font-bold tracking-wider"
              style={{
                borderColor: accent,
                color: accent,
                fontSize: `${Math.round(tier.headingFontPt * 0.88)}px`,
              }}
            >
              {vm.heading}
            </span>
            {vm.itemLine ? (
              <p className="mt-1 font-bold" style={{ fontSize: `${tier.baseFontPt - 0.5}px` }}>
                {vm.itemLine}
              </p>
            ) : null}
            {vm.leadLine ? (
              <p
                className="italic text-slate-600"
                style={{ fontSize: `${tier.baseFontPt - 0.5}px` }}
              >
                {vm.leadLine}
              </p>
            ) : null}
            {vm.courseCodeLine ? (
              <p className="font-bold" style={{ fontSize: `${tier.baseFontPt - 0.5}px` }}>
                {vm.courseCodeLine}
              </p>
            ) : null}
            {vm.courseTitleLine ? (
              <p style={{ fontSize: `${tier.baseFontPt - 0.5}px` }}>{vm.courseTitleLine}</p>
            ) : null}

            <div className="mt-1.5 w-full px-1">
              <p
                className="font-bold leading-snug text-slate-950"
                style={{ fontSize: `${Math.round(tier.titleFontPt * 0.92)}px` }}
              >
                {vm.title || (
                  <span className="italic font-normal text-slate-400">Cover page title</span>
                )}
              </p>
              {vm.subtitle ? (
                <p
                  className="mt-0.5 italic text-slate-700"
                  style={{ fontSize: `${tier.baseFontPt - 0.5}px` }}
                >
                  {vm.subtitle}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-stretch gap-3">
              {vm.isThesis ? (
                <>
                  {submittedToNode}
                  {submittedByNode}
                </>
              ) : (
                <>
                  {submittedByNode}
                  {submittedToNode}
                </>
              )}
            </div>

            {vm.showAssessmentTable ? (
              <table className="w-full border-collapse border border-slate-600 text-center">
                <thead>
                  <tr
                    className="bg-slate-50 font-bold"
                    style={{ fontSize: `${tier.tableFontPt}px` }}
                  >
                    <th className="border border-slate-600 p-1">Criteria / CO</th>
                    <th className="border border-slate-600 p-1">PO Mapping</th>
                    <th className="border border-slate-600 p-1">Max Marks</th>
                    <th className="border border-slate-600 p-1">Obtained</th>
                  </tr>
                </thead>
                <tbody>
                  {['CO1', 'CO2', 'CO3', 'CO4'].map((co, i) => (
                    <tr key={co} style={{ fontSize: `${tier.tableFontPt}px` }}>
                      <td className="border border-slate-600 p-1">{co}</td>
                      <td className="border border-slate-600 p-1">{`PO${i + 1}`}</td>
                      <td className="border border-slate-600 p-1">&nbsp;</td>
                      <td className="border border-slate-600 p-1">&nbsp;</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}

            <div
              className="text-center font-bold text-slate-900"
              style={{ fontSize: `${Math.max(9.5, tier.baseFontPt - 0.5)}px` }}
            >
              {vm.dateOfExperimentLine ? <p>{vm.dateOfExperimentLine}</p> : null}
              {vm.dateOfSubmissionLine ? <p>{vm.dateOfSubmissionLine}</p> : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
