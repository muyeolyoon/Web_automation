/**
 * IMAP 연결 및 폴더 확인 디버그 스크립트
 * 실행: node Web/utils/debug-imap.js
 * 환경변수: GMAIL_USER, GMAIL_APP_PASSWORD
 */
const Imap = require('imap');

const user = process.env.GMAIL_USER;
const password = process.env.GMAIL_APP_PASSWORD;

if (!user || !password) {
  console.error('GMAIL_USER, GMAIL_APP_PASSWORD 설정 필요');
  process.exit(1);
}

const imap = new Imap({
  user,
  password,
  host: 'imap.gmail.com',
  port: 993,
  tls: true,
  tlsOptions: { rejectUnauthorized: false },
  authTimeout: 10000,
});

imap.once('ready', () => {
  imap.getBoxes((err, boxes) => {
    if (err) {
      console.error('getBoxes err:', err);
      imap.end();
      return;
    }
    console.log('=== 폴더 목록 ===');
    function listBoxes(boxes, prefix = '') {
      for (const [name, box] of Object.entries(boxes)) {
        console.log(prefix + name);
        if (box.children && Object.keys(box.children).length) {
          listBoxes(box.children, prefix + '  ');
        }
      }
    }
    listBoxes(boxes);

    function checkBox(name, cb) {
      imap.openBox(name, false, (err) => {
        if (err) {
          console.log(`\n${name} open err:`, err.message);
          return cb();
        }
        imap.search(['UNSEEN', ['FROM', 'master@anypointmedia.com']], (err, results) => {
          console.log(`\n${name}: UNSEEN from master =`, results?.length || 0);
          cb();
        });
      });
    }
    checkBox('INBOX', () => {
      checkBox('01.사이트', () => imap.end());
    });
  });
});

imap.once('error', (err) => console.error('IMAP error:', err));
imap.connect();
