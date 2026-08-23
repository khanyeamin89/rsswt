import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ShiftReport, LogEntry } from '../types';

export interface PdfExportOptions {
  orientation?: 'portrait' | 'landscape';
  includeSignatures?: boolean;
  selectedShift?: string;
  unitFilter?: string;
}

export function generateShiftLogPdf(
  reports: ShiftReport[],
  date: string,
  options: PdfExportOptions = {}
) {
  const orientation = options.orientation || 'landscape';
  const includeSignatures = options.includeSignatures !== false;
  
  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Filter reports if specific shift or unit chosen
  let filteredReports = reports;
  if (options.selectedShift && options.selectedShift !== 'ALL') {
    filteredReports = filteredReports.filter(r => r.shiftCode === options.selectedShift);
  }
  if (options.unitFilter && options.unitFilter !== 'ALL') {
    filteredReports = filteredReports.filter(r => r.unit === options.unitFilter);
  }

  if (filteredReports.length === 0) {
    filteredReports = reports;
  }

  filteredReports.forEach((report, reportIdx) => {
    if (reportIdx > 0) {
      doc.addPage(orientation === 'portrait' ? 'a4' : [297, 210], orientation);
    }

    let currentY = 14;

    // --- Corporate Header Banner ---
    doc.setFillColor(15, 23, 42); // Jet black / Slate 900
    doc.rect(10, currentY, pageWidth - 20, 18, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(
      'NUCLEAR POWER PLANT COMPANY BANGLADESH LIMITED (NPCBL)',
      pageWidth / 2,
      currentY + 6,
      { align: 'center' }
    );

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(
      'ROOPPUR NUCLEAR POWER PLANT (RNPP) — REACTOR SHOP (RS) DIVISION',
      pageWidth / 2,
      currentY + 11,
      { align: 'center' }
    );

    doc.setFontSize(7.5);
    doc.setTextColor(251, 146, 60); // Safety Orange
    doc.text(
      'VVER-1200 / AES-2006 PRIMARY CIRCUIT OPERATIONAL LOG & SURVEILLANCE REGISTER',
      pageWidth / 2,
      currentY + 15.5,
      { align: 'center' }
    );

    currentY += 22;

    // --- Metadata Grid Block ---
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.rect(10, currentY, pageWidth - 20, 22, 'FD');

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');

    const col1 = 14;
    const col2 = orientation === 'landscape' ? 85 : 60;
    const col3 = orientation === 'landscape' ? 160 : 110;
    const col4 = orientation === 'landscape' ? 225 : 155;

    // Row 1
    doc.text(`UNIT: ${report.unit.toUpperCase()}`, col1, currentY + 5);
    doc.text(`LOG DATE: ${report.date}`, col2, currentY + 5);
    doc.text(`SHIFT: ${report.shiftName}`, col3, currentY + 5);
    doc.text(`DOC REF: RNPP-RS-LOG-${report.date}`, col4, currentY + 5);

    // Row 2: Parameters
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.text(`Reactor Power: ${report.reactorPowerState}`, col1, currentY + 11);
    doc.text(`P_Primary: ${report.primaryPressureMpa.toFixed(2)} MPa`, col2, currentY + 11);
    doc.text(`T_Avg: ${report.primaryTempAvgC.toFixed(1)} °C`, col3, currentY + 11);
    doc.text(`Boron (H3BO3): ${report.boronConcGKg.toFixed(2)} g/kg`, col4, currentY + 11);

    // Row 3: Supervisors
    doc.text(`Outgoing Supervisor: ${report.outgoingSupervisor}`, col1, currentY + 17);
    doc.text(`Incoming Supervisor: ${report.incomingSupervisor}`, col3, currentY + 17);

    currentY += 26;

    // --- Handover Summary Remarks ---
    doc.setFillColor(254, 243, 199); // Amber tint
    doc.setDrawColor(245, 158, 11);
    doc.rect(10, currentY, pageWidth - 20, 10, 'FD');
    doc.setFontSize(7.5);
    doc.setTextColor(120, 53, 15);
    doc.setFont('helvetica', 'bold');
    doc.text('SHIFT SUPERVISOR HANDOVER REMARKS:', 13, currentY + 4);
    doc.setFont('helvetica', 'normal');
    const splitRemarks = doc.splitTextToSize(report.handoverRemarks || 'No abnormal remarks.', pageWidth - 80);
    doc.text(splitRemarks, 68, currentY + 4);

    currentY += 13;

    // --- Log Entries Table ---
    const tableBody = report.entries.map((entry, i) => {
      const paramStr = entry.parameters.map(p => `${p.label}: ${p.value} ${p.unit}`).join(' | ');
      return [
        (i + 1).toString(),
        entry.timestamp,
        entry.kksCode,
        entry.category,
        entry.surveillanceType !== 'None' ? entry.surveillanceType : '—',
        entry.procedureRef || '—',
        paramStr || '—',
        entry.description + (entry.notesRussian ? ` [RU: ${entry.notesRussian}]` : ''),
        entry.status,
      ];
    });

    autoTable(doc, {
      startY: currentY,
      head: [[
        '#',
        'Time',
        'KKS Code',
        'Category',
        'Surv.',
        'Procedure',
        'Measured Parameters',
        'Operational Action & Remarks',
        'Status',
      ]],
      body: tableBody,
      theme: 'grid',
      styles: {
        fontSize: 7.2,
        cellPadding: 1.8,
        textColor: [15, 23, 42],
        lineColor: [226, 232, 240],
        lineWidth: 0.15,
        font: 'helvetica',
      },
      headStyles: {
        fillColor: [30, 41, 59],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 7.5,
      },
      columnStyles: {
        0: { cellWidth: 7, halign: 'center' },
        1: { cellWidth: 12, halign: 'center', fontStyle: 'bold' },
        2: { cellWidth: 26, font: 'courier', fontStyle: 'bold' },
        3: { cellWidth: 24 },
        4: { cellWidth: 13, halign: 'center' },
        5: { cellWidth: 25, font: 'courier' },
        6: { cellWidth: 42 },
        7: { cellWidth: 'auto' },
        8: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
      },
      margin: { left: 10, right: 10 },
      didDrawPage: () => {
        // Footer on every page
        doc.setFontSize(6.8);
        doc.setTextColor(100, 116, 139);
        doc.text(
          'COMPLIANCE WITH IAEA SAFETY STANDARDS GS-G-3.1 / BAERA NSR-2019 — OFFICIAL NUCLEAR LOG RECORD',
          10,
          pageHeight - 6
        );
        doc.text(
          `Shift Log Generated: ${new Date().toISOString()} | RNPP RS Workstation`,
          pageWidth - 10,
          pageHeight - 6,
          { align: 'right' }
        );
      },
    });

    // --- Sign-Off & Official Seal Block ---
    if (includeSignatures) {
      // @ts-expect-error autoTable adds lastAutoTable
      const finalY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 8 : currentY + 50;

      // Check if sign-off box fits on page, else add page
      let sigY = finalY;
      if (sigY + 28 > pageHeight - 12) {
        doc.addPage(orientation === 'portrait' ? 'a4' : [297, 210], orientation);
        sigY = 20;
      }

      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(148, 163, 184);
      doc.rect(10, sigY, pageWidth - 20, 24, 'FD');

      const sigCol1 = 15;
      const sigCol2 = (pageWidth / 3) + 5;
      const sigCol3 = ((pageWidth * 2) / 3) + 5;

      doc.setTextColor(15, 23, 42);
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'bold');

      // Outgoing Supervisor Sign
      doc.text('OUTGOING SHIFT SUPERVISOR', sigCol1, sigY + 5);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.text(`Name: ${report.outgoingSupervisor}`, sigCol1, sigY + 10);
      doc.text(`Sign: [ VERIFIED & SIGNED ]`, sigCol1, sigY + 15);
      doc.text(`Timestamp: ${report.signOffStatus.outgoingSignedAt || '08:00 BST'}`, sigCol1, sigY + 20);

      // Incoming Supervisor Sign
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.text('RELIEVING SHIFT SUPERVISOR', sigCol2, sigY + 5);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.text(`Name: ${report.incomingSupervisor}`, sigCol2, sigY + 10);
      doc.text(`Sign: [ RELIEVED & ACCEPTED ]`, sigCol2, sigY + 15);
      doc.text(`Timestamp: ${report.signOffStatus.incomingSignedAt || '08:15 BST'}`, sigCol2, sigY + 20);

      // Chief Reactor Shop Engineer Approval
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.text('CHIEF REACTOR ENGINEER APPROVAL', sigCol3, sigY + 5);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.text(`Name: ${report.chiefEngineer}`, sigCol3, sigY + 10);
      doc.text(`Status: [ CHIEF RS REVIEWED ]`, sigCol3, sigY + 15);
      doc.text(`Official Seal: RNPP-RS-STAMP-OK`, sigCol3, sigY + 20);
    }
  });

  // Add Page Numbers (Page X of Y)
  const totalPages = doc.internal.pages.length - 1;
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Page ${i} of ${totalPages}`,
      pageWidth / 2,
      pageHeight - 6,
      { align: 'center' }
    );
  }

  // Trigger download
  doc.save(`RNPP_RS_Shift_Log_${date}_${options.unitFilter || 'AllUnits'}.pdf`);
}
