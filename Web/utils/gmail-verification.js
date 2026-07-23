/**
 * Gmail IMAP으로 인증번호 조회
 * - Gmail 설정: IMAP 사용, 앱 비밀번호 발급 필요
 * - 환경변수: GMAIL_USER, GMAIL_APP_PASSWORD
 *
 * @param {Object} options
 * @param {number} [options.timeout=30000] - 최대 대기 시간 (ms)
 * @param {number} [options.codeLength=6] - 인증번호 자릿수 (정규식용)
 * @param {RegExp} [options.pattern] - 커스텀 인증번호 패턴
 * @param {string} [options.from] - 발신자 필터 (예: 'master@anypointmedia.com')
 * @param {string} [options.subject] - 제목 포함 필터 (예: '애드버디')
 * @param {string|string[]} [options.box='INBOX'] - 메일함/라벨 (예: '01.사이트' 또는 ['01.사이트','INBOX'])
 * @returns {Promise<string>} 인증번호
 */
function getGmailVerificationCode(options = {}) {
  const { timeout = 30000, codeLength = 6, pattern, from, subject, box = 'INBOX' } = options;
  const boxes = Array.isArray(box) ? box : [box];
  const Imap = require('imap');
  const { simpleParser } = require('mailparser');

  const user = process.env.GMAIL_USER;
  const password = process.env.GMAIL_APP_PASSWORD;

  if (!user || !password) {
    throw new Error('GMAIL_USER, GMAIL_APP_PASSWORD 환경변수를 설정하세요.');
  }

  const codeRegex = pattern || new RegExp(`\\d{${codeLength}}`);

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      imap.end();
      reject(new Error(`인증 메일을 ${timeout}ms 내에 받지 못했습니다.`));
    }, timeout);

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
      const criteria = ['UNSEEN'];
      if (from) criteria.push(['FROM', from]);
      if (subject) criteria.push(['HEADER', 'SUBJECT', subject]);

      function tryBox(idx) {
        if (idx >= boxes.length) {
          clearTimeout(timer);
          imap.end();
          return reject(new Error('새 메일이 없습니다.'));
        }
        imap.openBox(boxes[idx], false, (err) => {
          if (err) return tryBox(idx + 1);
          function doSearch(useSince) {
            const mon = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
            const d = new Date(Date.now() - (useSince ? 24 : 0) * 60 * 60 * 1000);
            const sinceStr = `${String(d.getDate()).padStart(2,'0')}-${mon[d.getMonth()]}-${d.getFullYear()}`;
            const c = useSince ? [['SINCE', sinceStr], ...(from ? [['FROM', from]] : [])] : criteria;
            imap.search(c, (err, results) => {
              if (err || !results.length) {
                if (!useSince) return doSearch(true);
                return tryBox(idx + 1);
              }
              const fetch = imap.fetch(results.slice(-1), { bodies: '' });
              fetch.on('message', (msg) => {
                const chunks = [];
                msg.on('body', (stream) => {
                  stream.on('data', (chunk) => chunks.push(chunk));
                  stream.once('end', () => {
                    const buffer = Buffer.concat(chunks);
                    simpleParser(buffer, (err, parsed) => {
                      if (err) return;
                      const text = (parsed?.text || '') + (parsed?.html || '');
                      const match = text.match(codeRegex);
                      if (match) {
                        clearTimeout(timer);
                        imap.end();
                        resolve(match[0]);
                      }
                    });
                  });
                });
              });
              fetch.once('error', (err) => {
                clearTimeout(timer);
                imap.end();
                reject(err);
              });
            });
          }
          doSearch(false);
        });
      }
      tryBox(0);
    });

    imap.once('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });

    imap.connect();
  });
}

module.exports = { getGmailVerificationCode };
