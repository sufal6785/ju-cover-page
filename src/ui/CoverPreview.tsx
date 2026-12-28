import { useEffect, useRef, useState } from 'react';
import { estimateFitTier } from '../core/auto-fit';
import type { CoverDocument } from '../core/schema';
import { buildCoverViewModel, getTemplateDefinition } from '../templates/registry';

interface CoverPreviewProps {
  doc: CoverDocument;
  siteLogoDataUrl: string | null;
  customLogoDataUrl: string | null;
}

// Canonical A4 size in PDF points (1pt = 1px in the scaled canvas).
const A4_WIDTH_PX = 595;
const A4_HEIGHT_PX = 842;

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

  const frameRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setScale(Math.min(1.05, width / A4_WIDTH_PX));
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const accent = vm.accentColor;
  const isBw = vm.printMode === 'bw';
  const sheetFontFamily =
    vm.fontFamily === 'sans'
      ? 'ui-sans-serif, system-ui, -apple-system, sans-serif'
      : '"Times New Roman", Times, Georgia, serif';

  const renderAcceptedJuLayout = () => {
    const logoDim = Math.round(tier.logoSizePt * 1.12);
    const navy = isBw ? '#111827' : '#1e3a5f';
    const teal = vm.accentColor;
    const ruleBlue = isBw ? '#111827' : vm.accentColor;

    return (
      <div
        className="relative flex h-full flex-col justify-between"
        style={{
          border: vm.showBorder ? `1.25px solid ${teal}` : undefined,
          padding: vm.showBorder ? `${Math.max(12, tier.gapPt + 4)}px` : undefined,
        }}
      >
        <div className="flex flex-col items-center text-center">
          <div className="space-y-1">
            <p className="font-bold text-slate-950" style={{ fontSize: `${tier.headingFontPt}px` }}>
              {vm.compactItemHeading}
            </p>
            <p
              className="font-bold text-slate-950 leading-snug"
              style={{ fontSize: `${tier.titleFontPt - 1}px` }}
            >
              {vm.title ? `${vm.titleLabelText}: ${vm.title}` : `${vm.titleLabelText}:`}
            </p>
            {vm.subtitle ? (
              <p className="italic text-slate-700" style={{ fontSize: `${tier.baseFontPt}px` }}>
                {vm.subtitle}
              </p>
            ) : null}
          </div>

          <div
            className="italic text-slate-900"
            style={{
              marginTop: `${Math.max(12, tier.gapPt * 2)}px`,
              fontSize: `${tier.baseFontPt}px`,
            }}
          >
            {vm.courseTitleLine ? <p>{vm.courseTitleLine}</p> : null}
            {vm.courseCodeLine ? <p>{vm.courseCodeLine}</p> : null}
            {vm.yearSemesterLine ? <p>{vm.yearSemesterLine}</p> : null}
          </div>

          <div
            className="flex flex-col items-center gap-2"
            style={{ marginTop: `${Math.max(14, tier.gapPt * 1.9)}px` }}
          >
            {vm.dateOfExperimentLine ? (
              <p className="font-bold text-slate-950" style={{ fontSize: `${tier.baseFontPt}px` }}>
                {vm.dateOfExperimentLine}
              </p>
            ) : null}
            {vm.dateOfSubmissionLine ? (
              <p className="font-bold text-slate-950" style={{ fontSize: `${tier.baseFontPt}px` }}>
                {vm.dateOfSubmissionLine}
              </p>
            ) : null}
            {vm.resolvedLogoDataUrl ? (
              <img
                src={vm.resolvedLogoDataUrl}
                alt="University emblem"
                className="mt-1 object-contain"
                style={{ width: `${logoDim}px`, height: `${logoDim}px` }}
              />
            ) : doc.options.logoMode !== 'none' ? (
              <div
                className="mt-1 flex items-center justify-center rounded-full border-[1.5px] font-bold"
                style={{
                  width: `${Math.round(tier.logoSizePt * 0.72)}px`,
                  height: `${Math.round(tier.logoSizePt * 0.72)}px`,
                  borderColor: teal,
                  color: teal,
                  fontSize: `${Math.max(12, Math.round(tier.logoSizePt * 0.25))}px`,
                }}
              >
                JU
              </div>
            ) : null}
          </div>

          <div
            className="flex flex-col items-center text-center"
            style={{ marginTop: `${Math.max(12, tier.gapPt * 1.5)}px` }}
          >
            <p
              className="mb-2 font-bold text-slate-950"
              style={{ fontSize: `${tier.baseFontPt + 0.5}px` }}
            >
              {vm.submittedToHeadingCompact}
            </p>
            {vm.teachers.length === 0 ? (
              <p className="italic text-slate-400" style={{ fontSize: `${tier.baseFontPt}px` }}>
                Select a faculty member
              </p>
            ) : (
              vm.teachers.map((t, order) => (
                <div
                  key={`acc-t-${order === 0 ? 'p' : 's'}-${t.name}-${t.unitName}`}
                  className="flex flex-col items-center"
                >
                  {order > 0 ? (
                    <p
                      className="my-1.5 font-bold text-slate-950"
                      style={{ fontSize: `${tier.baseFontPt + 1}px` }}
                    >
                      &amp;
                    </p>
                  ) : null}
                  {t.name ? (
                    <p
                      className="font-bold"
                      style={{ color: navy, fontSize: `${tier.baseFontPt + 0.5}px` }}
                    >
                      {t.name}
                    </p>
                  ) : null}
                  {t.designation ? (
                    <p
                      className="italic"
                      style={{ color: navy, fontSize: `${Math.max(9, tier.baseFontPt - 0.5)}px` }}
                    >
                      {t.designation}
                    </p>
                  ) : null}
                  {t.unitName ? (
                    <p
                      className="italic"
                      style={{ color: navy, fontSize: `${Math.max(9, tier.baseFontPt - 0.5)}px` }}
                    >
                      {t.unitName}
                    </p>
                  ) : null}
                  <p
                    className="italic"
                    style={{ color: navy, fontSize: `${Math.max(9, tier.baseFontPt - 0.5)}px` }}
                  >
                    {vm.universityName}, {vm.universityLocation}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-3">
          <table className="w-full border-collapse border border-slate-800 text-center">
            <thead>
              <tr style={{ fontSize: `${Math.max(9, tier.baseFontPt - 1)}px` }}>
                <th
                  className="w-[10%] border border-slate-800 font-bold text-white"
                  style={{ backgroundColor: '#0b1215', padding: '6px 4px' }}
                >
                  {vm.tableHeaders.sl}
                </th>
                <th
                  className={`border border-slate-800 font-bold ${isBw ? 'text-white' : 'text-slate-950'}`}
                  style={{ backgroundColor: teal, padding: '6px 6px' }}
                >
                  {vm.tableHeaders.roll}
                </th>
                {vm.showRegColumn ? (
                  <th
                    className={`border border-slate-800 font-bold ${isBw ? 'text-white' : 'text-slate-950'}`}
                    style={{ backgroundColor: teal, padding: '6px 6px' }}
                  >
                    {vm.tableHeaders.regNo}
                  </th>
                ) : null}
                {vm.showSessionColumn ? (
                  <th
                    className={`border border-slate-800 font-bold ${isBw ? 'text-white' : 'text-slate-950'}`}
                    style={{ backgroundColor: teal, padding: '6px 6px' }}
                  >
                    {vm.tableHeaders.session}
                  </th>
                ) : null}
                <th
                  className={`border border-slate-800 font-bold ${isBw ? 'text-white' : 'text-slate-950'}`}
                  style={{ backgroundColor: teal, padding: '6px 6px' }}
                >
                  {vm.tableHeaders.name}
                </th>
              </tr>
            </thead>
            <tbody>
              {vm.studentTableRows.map((row, idx) => (
                <tr
                  key={`acc-r-${row.sl}-${row.roll}-${idx === 0 ? 'first' : row.name}`}
                  style={{
                    fontSize: `${Math.max(9, tier.groupFontPt)}px`,
                    backgroundColor: isBw ? '#ffffff' : '#f3fafa',
                  }}
                >
                  <td
                    className="border border-slate-800 font-bold text-slate-950"
                    style={{ backgroundColor: isBw ? '#e5e7eb' : teal, padding: '6px 4px' }}
                  >
                    {row.sl}
                  </td>
                  <td className="border border-slate-800" style={{ padding: '6px 6px' }}>
                    {row.roll || '\u00a0'}
                  </td>
                  {vm.showRegColumn ? (
                    <td className="border border-slate-800" style={{ padding: '6px 6px' }}>
                      {row.registrationNo || '\u00a0'}
                    </td>
                  ) : null}
                  {vm.showSessionColumn ? (
                    <td className="border border-slate-800" style={{ padding: '6px 6px' }}>
                      {row.session || '\u00a0'}
                    </td>
                  ) : null}
                  <td className="border border-slate-800" style={{ padding: '6px 6px' }}>
                    {row.name || '\u00a0'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {vm.showAssessmentTable ? (
            <table className="w-full border-collapse border border-slate-600 text-center">
              <thead>
                <tr className="bg-slate-50 font-bold" style={{ fontSize: `${tier.tableFontPt}px` }}>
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

          <div className="pt-2 text-center">
            <div className="mb-1.5 w-full" style={{ borderTop: `2px solid ${ruleBlue}` }} />
            <p
              className="leading-snug text-slate-900"
              style={{ fontSize: `${Math.max(8.5, tier.baseFontPt - 1.5)}px` }}
            >
              {vm.unitHeader}
            </p>
            <p
              className="leading-snug text-slate-900"
              style={{ fontSize: `${Math.max(8.5, tier.baseFontPt - 1.5)}px` }}
            >
              {vm.universityName}
            </p>
            <p
              className="leading-snug text-slate-900"
              style={{ fontSize: `${Math.max(8.5, tier.baseFontPt - 1.5)}px` }}
            >
              {vm.universityAddressLine}
            </p>
          </div>
        </div>
      </div>
    );
  };

  const submittedByNode = (
    <div
      className="flex-1 text-left"
      style={{
        border: template.boxedInfoBlocks || vm.showBorder ? `1px solid ${accent}` : undefined,
        borderTop: `1px solid ${template.boxedInfoBlocks || vm.showBorder ? accent : '#94a3b8'}`,
        padding:
          template.boxedInfoBlocks || vm.showBorder
            ? `${Math.max(7, Math.round(tier.gapPt * 0.7))}px`
            : '6px',
      }}
    >
      <p
        className="mb-1 font-bold underline"
        style={{ color: accent, fontSize: `${Math.max(9.5, tier.baseFontPt)}px` }}
      >
        {vm.submittedByLabel}
      </p>
      {vm.isGroup ? (
        <div
          className="space-y-0.5"
          style={{ fontSize: `${tier.groupFontPt}px`, lineHeight: 1.26 }}
        >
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
          style={{ fontSize: `${Math.max(8.5, tier.baseFontPt - 0.5)}px`, lineHeight: 1.32 }}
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
        padding:
          template.boxedInfoBlocks || vm.showBorder
            ? `${Math.max(7, Math.round(tier.gapPt * 0.7))}px`
            : '6px',
      }}
    >
      <p
        className="mb-1 font-bold underline"
        style={{ color: accent, fontSize: `${Math.max(9.5, tier.baseFontPt)}px` }}
      >
        {vm.submittedToLabel}
      </p>
      {vm.teachers.length === 0 ? (
        <p className="italic text-slate-400" style={{ fontSize: `${tier.baseFontPt - 0.5}px` }}>
          Select a faculty member
        </p>
      ) : (
        <div
          className="space-y-1.5"
          style={{ fontSize: `${Math.max(8.5, tier.baseFontPt - 0.5)}px`, lineHeight: 1.32 }}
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
      <div className="mb-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>
          A4 Preview · Auto-fit tier:{' '}
          <strong className="text-slate-700 dark:text-slate-200">{tier.id}</strong>
        </span>
        <span>210 × 297 mm</span>
      </div>

      {/* Responsive outer wrapper matching scaled A4 height — zero clipping at any screen width */}
      <div
        ref={frameRef}
        className="print-wrapper-reset mx-auto w-full max-w-[620px] overflow-hidden bg-white shadow-lg ring-1 ring-slate-200 dark:shadow-slate-950/60 dark:ring-slate-700"
        style={{ height: `${Math.round(A4_HEIGHT_PX * scale)}px` }}
      >
        <div
          className={`print-only-sheet relative bg-white ${isBw ? 'cover-sheet-bw' : ''}`}
          style={{
            width: `${A4_WIDTH_PX}px`,
            height: `${A4_HEIGHT_PX}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            fontFamily: sheetFontFamily,
            paddingTop: `${tier.marginVerticalPt}px`,
            paddingBottom: `${
              doc.templateId === 'ju-accepted'
                ? Math.max(24, Math.round(tier.marginVerticalPt * 0.7))
                : tier.marginVerticalPt
            }px`,
            paddingLeft: `${tier.marginLeftPt}px`,
            paddingRight: `${tier.marginRightPt}px`,
            color: '#111827',
          }}
        >
          {vm.showWatermark && vm.resolvedLogoDataUrl ? (
            <img
              src={vm.resolvedLogoDataUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute top-[34%] left-[25%] w-1/2 select-none opacity-[0.07]"
            />
          ) : null}

          {doc.templateId === 'ju-accepted' ? (
            renderAcceptedJuLayout()
          ) : (
            <div
              className="relative flex h-full flex-col justify-between"
              style={{
                border: vm.showBorder ? `1.5px solid ${accent}` : undefined,
                padding: vm.showBorder ? `${Math.max(12, tier.gapPt + 6)}px` : undefined,
              }}
            >
              <div className="flex flex-col items-center text-center">
                {vm.resolvedLogoDataUrl ? (
                  <img
                    src={vm.resolvedLogoDataUrl}
                    alt="University emblem"
                    className="mb-1.5 object-contain"
                    style={{ width: `${tier.logoSizePt}px`, height: `${tier.logoSizePt}px` }}
                  />
                ) : doc.options.logoMode !== 'none' ? (
                  <div
                    className="mb-1.5 flex items-center justify-center rounded-full border-[1.5px] font-bold"
                    style={{
                      width: `${Math.round(tier.logoSizePt * 0.72)}px`,
                      height: `${Math.round(tier.logoSizePt * 0.72)}px`,
                      borderColor: accent,
                      color: accent,
                      fontSize: `${Math.max(12, Math.round(tier.logoSizePt * 0.25))}px`,
                    }}
                  >
                    JU
                  </div>
                ) : null}

                <h2
                  className="font-bold leading-tight"
                  style={{
                    color: accent,
                    fontSize: `${tier.universityFontPt}px`,
                    letterSpacing: 0.3,
                  }}
                >
                  {vm.universityName}
                </h2>
                <p
                  className="text-slate-700"
                  style={{ fontSize: `${Math.max(8.5, tier.baseFontPt - 1)}px` }}
                >
                  {vm.universityLocation}
                </p>
                <p
                  className="mt-1 font-bold text-slate-900"
                  style={{ fontSize: `${tier.headingFontPt}px` }}
                >
                  {vm.unitHeader}
                </p>
                <div className="mt-2.5 w-[72%] border-b" style={{ borderColor: accent }} />
              </div>

              <div className="flex flex-col items-center gap-1.5 text-center">
                <span
                  className="inline-block border px-[18px] py-1 font-bold tracking-widest"
                  style={{
                    borderColor: accent,
                    color: accent,
                    fontSize: `${tier.headingFontPt}px`,
                  }}
                >
                  {vm.heading}
                </span>
                {vm.itemLine ? (
                  <p className="mt-1 font-bold" style={{ fontSize: `${tier.baseFontPt}px` }}>
                    {vm.itemLine}
                  </p>
                ) : null}
                {vm.leadLine ? (
                  <p className="italic text-slate-600" style={{ fontSize: `${tier.baseFontPt}px` }}>
                    {vm.leadLine}
                  </p>
                ) : null}
                {vm.courseCodeLine ? (
                  <p className="font-bold" style={{ fontSize: `${tier.baseFontPt}px` }}>
                    {vm.courseCodeLine}
                  </p>
                ) : null}
                {vm.courseTitleLine ? (
                  <p style={{ fontSize: `${tier.baseFontPt}px` }}>{vm.courseTitleLine}</p>
                ) : null}

                <div className="mt-2 w-full px-1.5">
                  <p
                    className="font-bold leading-snug text-slate-950"
                    style={{ fontSize: `${tier.titleFontPt}px` }}
                  >
                    {vm.title || (
                      <span className="italic font-normal text-slate-400">Cover page title</span>
                    )}
                  </p>
                  {vm.subtitle ? (
                    <p
                      className="mt-1 italic text-slate-700"
                      style={{ fontSize: `${tier.baseFontPt}px` }}
                    >
                      {vm.subtitle}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-3">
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
                        <th
                          className="border border-slate-600"
                          style={{ padding: `${tier.tableCellPadPt}px` }}
                        >
                          Criteria / CO
                        </th>
                        <th
                          className="border border-slate-600"
                          style={{ padding: `${tier.tableCellPadPt}px` }}
                        >
                          PO Mapping
                        </th>
                        <th
                          className="border border-slate-600"
                          style={{ padding: `${tier.tableCellPadPt}px` }}
                        >
                          Max Marks
                        </th>
                        <th
                          className="border border-slate-600"
                          style={{ padding: `${tier.tableCellPadPt}px` }}
                        >
                          Obtained
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {['CO1', 'CO2', 'CO3', 'CO4'].map((co, i) => (
                        <tr key={co} style={{ fontSize: `${tier.tableFontPt}px` }}>
                          <td
                            className="border border-slate-600"
                            style={{ padding: `${tier.tableCellPadPt}px` }}
                          >
                            {co}
                          </td>
                          <td
                            className="border border-slate-600"
                            style={{ padding: `${tier.tableCellPadPt}px` }}
                          >
                            {`PO${i + 1}`}
                          </td>
                          <td
                            className="border border-slate-600"
                            style={{ padding: `${tier.tableCellPadPt}px` }}
                          >
                            &nbsp;
                          </td>
                          <td
                            className="border border-slate-600"
                            style={{ padding: `${tier.tableCellPadPt}px` }}
                          >
                            &nbsp;
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : null}

                <div
                  className="text-center font-bold text-slate-900"
                  style={{ fontSize: `${tier.baseFontPt}px` }}
                >
                  {vm.dateOfExperimentLine ? <p>{vm.dateOfExperimentLine}</p> : null}
                  {vm.dateOfSubmissionLine ? <p>{vm.dateOfSubmissionLine}</p> : null}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
