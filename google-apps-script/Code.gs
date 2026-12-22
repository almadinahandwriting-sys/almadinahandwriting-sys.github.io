/**
 * Al Madina Handwriting Academy — Automatic Dual Google Sheets + Gmail Sync
 *
 * 1. Course Enrollments -> Separate Google Sheet (COURSE_SHEET_ID)
 * 2. Book Orders (with live book cover =IMAGE() thumbnails!) -> Separate Google Sheet (BOOK_ORDER_SHEET_ID)
 * 3. Instant HTML Gmail alerts to ADMIN_GMAIL for both!
 */

const ADMIN_GMAIL = 'almadinahandwriting@gmail.com';

// Exact Google Sheet IDs created in almadinahandwriting@gmail.com Drive (Website/ folder)
const COURSE_SHEET_ID = '1eh2OvwUGtmXm5m3__CjKozQe98Ghc0qW318fZBXx7bw';
const BOOK_ORDER_SHEET_ID = '18AVaGrgiXZ2ytbQWWfAQiHmIhOikO62YdyTMlVMK7Z4';

const ENROLL_STATUSES = ['নতুন', 'কল করা হয়েছে', 'কনফার্মড', 'বই পাঠানো হয়েছে', 'বাতিল'];
const BOOK_STATUSES = [
  'নতুন অর্ডার',
  'কল করা হয়েছে',
  'কনফার্মড',
  'প্যাকেজিং হয়েছে',
  'কুরিয়ারে পাঠানো হয়েছে',
  'ডেলিভারি সম্পন্ন',
  'বাতিল',
];

function getCourseSheet() {
  const ss = COURSE_SHEET_ID && !COURSE_SHEET_ID.startsWith('PUT_')
    ? SpreadsheetApp.openById(COURSE_SHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheets()[0];
}

function getBookOrderSheet() {
  const ss = BOOK_ORDER_SHEET_ID && !BOOK_ORDER_SHEET_ID.startsWith('PUT_')
    ? SpreadsheetApp.openById(BOOK_ORDER_SHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheets()[0];
}

function setupBothSheets() {
  const courseSheet = getCourseSheet();
  const courseHeaders = [
    'রেজিস্ট্রেশন আইডি', 'তারিখ ও সময়', 'অভিভাবকের নাম', 'মোবাইল নম্বর',
    'শ্রেণি', 'নির্বাচিত ব্যাচ', 'পূর্ণ ঠিকানা', 'কোর্স ফি', 'স্ট্যাটাস'
  ];
  configureSheet(courseSheet, courseHeaders, ENROLL_STATUSES, 9);

  const bookSheet = getBookOrderSheet();
  const bookHeaders = [
    'অর্ডার আইডি', 'তারিখ ও সময়', 'বইয়ের ছবি ১', 'বইয়ের ছবি ২', 'বইয়ের ছবি ৩',
    'ক্রেতার নাম', 'মোবাইল নম্বর', 'অর্ডারের ধরন', 'নির্বাচিত বইসমূহ',
    'বই সংখ্যা', 'মোট মূল্য', 'পূর্ণ ঠিকানা', 'নোট', 'স্ট্যাটাস'
  ];
  configureSheet(bookSheet, bookHeaders, BOOK_STATUSES, 14);
  bookSheet.setColumnWidths(3, 3, 86);
  bookSheet.setColumnWidth(9, 260);
  bookSheet.setColumnWidth(12, 240);
}

function configureSheet(sheet, headers, statusOptions, statusCol) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange
      .setBackground('#0B3D24')
      .setFontColor('#FFFFFF')
      .setFontWeight('bold')
      .setHorizontalAlignment('center')
      .setVerticalAlignment('middle');
    sheet.setRowHeight(1, 36);
    sheet.setFrozenRows(1);
  }
  const rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(statusOptions, true)
    .setAllowInvalid(false)
    .build();
  sheet.getRange(2, statusCol, 999, 1).setDataValidation(rule);
}

function formatBDTime(isoStr) {
  const date = isoStr ? new Date(isoStr) : new Date();
  return Utilities.formatDate(date, 'Asia/Dhaka', 'dd-MM-yyyy hh:mm a');
}

function toImageFormula(url) {
  if (!url) return '';
  const safe = String(url).replace(/"/g, '');
  return `=IMAGE("${safe}", 1)`;
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);
    const bdTime = formatBDTime(data.createdAt);

    if (data.type === 'book_order') {
      const sheet = getBookOrderSheet();
      const imgs = Array.isArray(data.bookImages) ? data.bookImages : (data.primaryImageUrl ? [data.primaryImageUrl] : []);

      sheet.appendRow([
        data.id || '',
        bdTime,
        toImageFormula(imgs[0]),
        toImageFormula(imgs[1]),
        toImageFormula(imgs[2]),
        data.customerName || '',
        "'" + (data.phone || ''),
        data.orderType || '',
        data.books || '',
        data.quantity || 1,
        data.totalPrice || '',
        data.address || '',
        data.note || '-',
        data.status || 'নতুন অর্ডার',
      ]);

      const newRow = sheet.getLastRow();
      sheet.setRowHeight(newRow, 96);
      sheet.getRange(newRow, 1, 1, 14).setVerticalAlignment('middle');

      sendNotificationEmail({
        subject: `📚 নতুন বই অর্ডার: ${data.customerName || ''} (${data.totalPrice || ''}) — ${data.id || ''}`,
        heading: 'নতুন হস্তলিপি বই অর্ডার এসেছে!',
        images: imgs,
        rows: [
          ['অর্ডার আইডি', data.id],
          ['সময়', bdTime],
          ['ক্রেতার নাম', data.customerName],
          ['মোবাইল নম্বর', data.phone],
          ['অর্ডারের ধরন', data.orderType],
          ['বইসমূহ', data.books],
          ['মোট মূল্য', `${data.totalPrice || ''} (ক্যাশ অন ডেলিভারি)`],
          ['ঠিকানা', data.address],
          ['নোট', data.note || '-'],
          ['স্ট্যাটাস', data.status || 'নতুন অর্ডার'],
        ],
        phone: data.phone,
        sheetUrl: sheet.getParent().getUrl(),
      });
    } else {
      const sheet = getCourseSheet();
      sheet.appendRow([
        data.id || '',
        bdTime,
        data.guardianName || '',
        "'" + (data.phone || ''),
        data.studentClass || '',
        data.batch || '',
        data.address || '',
        data.fee || '১,৫৫০ টাকা (ক্যাশ অন ডেলিভারি)',
        data.status || 'নতুন',
      ]);

      sendNotificationEmail({
        subject: `🎓 নতুন কোর্স ভর্তি আবেদন: ${data.guardianName || ''} — ${data.id || ''}`,
        heading: 'নতুন অনলাইন কোর্স ভর্তি আবেদন এসেছে!',
        images: [],
        rows: [
          ['রেজিস্ট্রেশন আইডি', data.id],
          ['সময়', bdTime],
          ['অভিভাবকের নাম', data.guardianName],
          ['মোবাইল নম্বর', data.phone],
          ['শ্রেণি', data.studentClass],
          ['ব্যাচ', data.batch],
          ['ঠিকানা', data.address],
          ['কোর্স ফি', data.fee || '১,৫৫০ টাকা (ক্যাশ অন ডেলিভারি)'],
          ['স্ট্যাটাস', data.status || 'নতুন'],
        ],
        phone: data.phone,
        sheetUrl: sheet.getParent().getUrl(),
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

  const imgsHtml = (opts.images && opts.images.length)
    ? `<div style="margin:0 0 14px;text-align:center;">${opts.images.map(function (u) {
        return `<img src="${u}" alt="বই" width="90" style="border-radius:8px;border:1px solid #d6e4db;margin:4px;vertical-align:top;" />`;
      }).join('')}</div>`
    : '';

  const waPhone = '88' + String(opts.phone || '').replace(/^88/, '');
  const htmlBody = `
    <div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;border:1px solid #d6e4db;border-radius:12px;overflow:hidden;">
      <div style="background:#0b3d24;color:#ffffff;padding:18px 20px;">
        <h2 style="margin:0;font-size:18px;">${opts.heading}</h2>
        <p style="margin:4px 0 0;font-size:13px;color:#fcd34d;">আল মদিনা হাতের লেখা প্রশিক্ষণ একাডেমি</p>
      </div>
      <div style="padding:18px 20px;">
        ${imgsHtml}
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
    htmlBody: htmlBody,
  });
}
