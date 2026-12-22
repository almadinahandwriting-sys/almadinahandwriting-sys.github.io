/**
 * Al Madina Handwriting Academy — Automatic Google Sheets + Gmail Sync
 * Supports BOTH:
 *   1. Course Enrollments (Tab: "কোর্স ভর্তি")
 *   2. Book Orders — 100 BDT each / 400 BDT 5-book package (Tab: "বই অর্ডার")
 */

const ADMIN_GMAIL = 'almadinahandwriting@gmail.com';
const ENROLL_SHEET_NAME = 'কোর্স ভর্তি';
const BOOK_SHEET_NAME = 'বই অর্ডার';

const ENROLL_STATUSES = ['নতুন', 'কল করা হয়েছে', 'কনফার্মড', 'বই পাঠানো হয়েছে', 'বাতিল'];
const BOOK_STATUSES = ['নতুন অর্ডার', 'কল করা হয়েছে', 'কনফার্মড', 'প্যাকেজিং হয়েছে', 'কুরিয়ারে পাঠানো হয়েছে', 'ডেলিভারি সম্পন্ন', 'বাতিল'];

function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const enrollHeaders = [
    'রেজিস্ট্রেশন আইডি', 'তারিখ ও সময়', 'অভিভাবকের নাম', 'মোবাইল নম্বর',
    'শ্রেণি', 'নির্বাচিত ব্যাচ', 'পূর্ণ ঠিকানা', 'কোর্স ফি', 'স্ট্যাটাস'
  ];
  const enrollSheet = ensureTab(ss, ENROLL_SHEET_NAME, enrollHeaders, ENROLL_STATUSES, 9);
  enrollSheet.setColumnWidths(1, 9, 165);
  enrollSheet.setColumnWidth(7, 260);

  const bookHeaders = [
    'অর্ডার আইডি', 'তারিখ ও সময়', 'ক্রেতার নাম', 'মোবাইল নম্বর',
    'অর্ডারের ধরন', 'নির্বাচিত বইসমূহ', 'বই সংখ্যা', 'মোট মূল্য',
    'পূর্ণ ঠিকানা', 'নোট', 'স্ট্যাটাস'
  ];
  const bookSheet = ensureTab(ss, BOOK_SHEET_NAME, bookHeaders, BOOK_STATUSES, 11);
  bookSheet.setColumnWidths(1, 11, 155);
  bookSheet.setColumnWidth(6, 280);
  bookSheet.setColumnWidth(9, 250);
}

function ensureTab(ss, name, headers, statusOptions, statusColIndex) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange
      .setBackground('#0B3D24')
      .setFontColor('#FFFFFF')
      .setFontWeight('bold')
      .setHorizontalAlignment('center')
      .setVerticalAlignment('middle');
    sheet.setRowHeight(1, 34);
    sheet.setFrozenRows(1);
  }

  const rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(statusOptions, true)
    .setAllowInvalid(false)
    .build();
  sheet.getRange(2, statusColIndex, 999, 1).setDataValidation(rule);
  return sheet;
}

function formatBDTime(isoStr) {
  const date = isoStr ? new Date(isoStr) : new Date();
  return Utilities.formatDate(date, 'Asia/Dhaka', 'dd-MM-yyyy hh:mm a');
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const bdTime = formatBDTime(data.createdAt);

    if (data.type === 'book_order') {
      const sheet = ensureTab(ss, BOOK_SHEET_NAME, [
        'অর্ডার আইডি', 'তারিখ ও সময়', 'ক্রেতার নাম', 'মোবাইল নম্বর',
        'অর্ডারের ধরন', 'নির্বাচিত বইসমূহ', 'বই সংখ্যা', 'মোট মূল্য',
        'পূর্ণ ঠিকানা', 'নোট', 'স্ট্যাটাস'
      ], BOOK_STATUSES, 11);

      sheet.appendRow([
        data.id || '',
        bdTime,
        data.customerName || '',
        "'" + (data.phone || ''),
        data.orderType || '',
        data.books || '',
        data.quantity || 1,
        data.totalPrice || '',
        data.address || '',
        data.note || '-',
        data.status || 'নতুন অর্ডার'
      ]);

      sendNotificationEmail({
        subject: `📚 নতুন বই অর্ডার: ${data.customerName || ''} (${data.totalPrice || ''}) — ${data.id || ''}`,
        heading: 'নতুন হস্তলিপি বই অর্ডার এসেছে!',
        rows: [
          ['অর্ডার আইডি', data.id],
          ['সময়', bdTime],
          ['ক্রেতার নাম', data.customerName],
          ['মোবাইল নম্বর', data.phone],
          ['অর্ডারের ধরন', data.orderType],
          ['বইসমূহ', data.books],
          ['মোট মূল্য', data.totalPrice + ' (ক্যাশ অন ডেলিভারি)'],
          ['ঠিকানা', data.address],
          ['নোট', data.note || '-'],
          ['স্ট্যাটাস', data.status || 'নতুন অর্ডার']
        ],
        phone: data.phone,
        sheetUrl: ss.getUrl()
      });
    } else {
      const sheet = ensureTab(ss, ENROLL_SHEET_NAME, [
        'রেজিস্ট্রেশন আইডি', 'তারিখ ও সময়', 'অভিভাবকের নাম', 'মোবাইল নম্বর',
        'শ্রেণি', 'নির্বাচিত ব্যাচ', 'পূর্ণ ঠিকানা', 'কোর্স ফি', 'স্ট্যাটাস'
      ], ENROLL_STATUSES, 9);

      sheet.appendRow([
        data.id || '',
        bdTime,
        data.guardianName || '',
        "'" + (data.phone || ''),
        data.studentClass || '',
        data.batch || '',
        data.address || '',
        data.fee || '১,৫৫০ টাকা (ক্যাশ অন ডেলিভারি)',
        data.status || 'নতুন'
      ]);

      sendNotificationEmail({
        subject: `🎓 নতুন কোর্স ভর্তি আবেদন: ${data.guardianName || ''} — ${data.id || ''}`,
        heading: 'নতুন অনলাইন কোর্স ভর্তি আবেদন এসেছে!',
        rows: [
          ['রেজিস্ট্রেশন আইডি', data.id],
          ['সময়', bdTime],
          ['অভিভাবকের নাম', data.guardianName],
          ['মোবাইল নম্বর', data.phone],
          ['শ্রেণি', data.studentClass],
          ['ব্যাচ', data.batch],
          ['ঠিকানা', data.address],
          ['কোর্স ফি', data.fee || '১,৫৫০ টাকা (ক্যাশ অন ডেলিভারি)'],
          ['স্ট্যাটাস', data.status || 'নতুন']
        ],
        phone: data.phone,
        sheetUrl: ss.getUrl()
      });
    }

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function sendNotificationEmail(opts) {
  const rowsHtml = opts.rows.map(function (r) {
    return `<tr><td style="padding:8px 12px;border:1px solid #d6e4db;background:#edf5ef;font-weight:bold;color:#0b3d24;">${r[0]}</td><td style="padding:8px 12px;border:1px solid #d6e4db;color:#14211b;">${r[1] || ''}</td></tr>`;
  }).join('');

  const waPhone = '88' + String(opts.phone || '').replace(/^88/, '');
  const htmlBody = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #d6e4db;border-radius:12px;overflow:hidden;">
      <div style="background:#0b3d24;color:#ffffff;padding:18px 20px;">
        <h2 style="margin:0;font-size:18px;">${opts.heading}</h2>
        <p style="margin:4px 0 0;font-size:13px;color:#fcd34d;">আল মদিনা হাতের লেখা প্রশিক্ষণ একাডেমি</p>
      </div>
      <div style="padding:18px 20px;">
        <table style="width:100%;border-collapse:collapse;font-size:14px;">${rowsHtml}</table>
        <div style="margin-top:18px;text-align:center;">
          <a href="tel:${opts.phone || ''}" style="display:inline-block;padding:10px 18px;background:#0b3d24;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;margin:4px;">📞 কল করুন</a>
          <a href="https://wa.me/${waPhone}" style="display:inline-block;padding:10px 18px;background:#25D366;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;margin:4px;">💬 WhatsApp</a>
          <a href="${opts.sheetUrl}" style="display:inline-block;padding:10px 18px;background:#d97706;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;margin:4px;">📊 Google Sheet খুলুন</a>
        </div>
      </div>
    </div>
  `;

  MailApp.sendEmail({
    to: ADMIN_GMAIL,
    subject: opts.subject,
    htmlBody: htmlBody
  });
}
