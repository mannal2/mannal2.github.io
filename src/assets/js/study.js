function setupCourse(root) {
  const label = root.querySelector('.study-label');
  const output = root.querySelector('pre');
  const row = `<span>0000000001</span>
<span><span class="lsTextView--wrap">컴퓨터&#x20;구조</span></span>
월&#x20;수&#x20;15&#x3a;00-16&#x3a;15&#x20;&#x28;정보과학관&#x20;203호-…`;
  const number = row.match(/>(\d{10})</)[1];
  const name = row.match(/lsTextView--wrap">(.*?)<\/span>/)[1];
  const time = row.match(/([가-힣])&#x20;([가-힣])&#x20;(\d+)&#x3a;(\d+)-(\d+)&#x3a;(\d+)&#x20;&#x28;(.*?)-/);
  const decode = value => value.replaceAll('&#x20;', ' ');
  const hours = `${time[3]}:${time[4]}-${time[5]}:${time[6]}`;
  const courseTime = [time[1], time[2]].map(day => `${day} ${hours} ${decode(time[7])}`);
  const course = { courseNum: number, courseName: decode(name), courseTime };
  const slides = [
    {
      title: 'Ajax 응답 · 가상 데이터로 재구성',
      text: `<updates> … <content><![CDATA[
  … 비고 …
${row}
  … 본인&#x20;신청 …
]]></content> … </updates>`,
      highlight: row,
      note: '‘비고’와 ‘본인 신청’ 사이에서 강의 정보가 담긴 구간을 찾습니다.',
    },
    {
      title: '정규표현식 · 강의번호와 강의명',
      text: `>(\\d{10})<\nlsTextView--wrap">(.*)</span></span>\n\n${row.split('\n').slice(0, 2).join('\n')}`,
      highlight: number,
      second: name,
      note: '10자리 숫자를 강의번호로 읽고 뒤따르는 강의명에서 태그 안의 문자열을 추출합니다.',
    },
    {
      title: '정규표현식 · 두 요일과 공통 시간',
      text: `${time[0]}\n\n요일     ${time[1]} · ${time[2]}\n시작     ${time[3]}:${time[4]}\n종료     ${time[5]}:${time[6]}\n강의실   ${time[7]}`,
      highlight: '월&#x20;수',
      note: '두 요일 패턴을 먼저 적용해 월요일과 수요일을 각각 읽고 공통 수업 시간과 강의실을 찾습니다.',
    },
    {
      title: '문자 복원과 요일 분리',
      text: `${name} → ${course.courseName}\n${time[7]} → ${decode(time[7])}\n\n${courseTime.join('\n')}`,
      highlight: courseTime.join('\n'),
      note: '공백을 복원하고 같은 시간과 강의실을 두 요일에 각각 연결합니다.',
    },
    {
      title: 'Firestore · 강의 문서의 주요 필드',
      text: JSON.stringify(course, null, 2),
      highlight: 'courseTime',
      note: '요일별 시간 두 개를 한 강의의 courseTime 목록에 담습니다.',
    },
  ];
  return slides.map(({ title, text, highlight, second, note }) => ({
    note,
    render() {
      label.textContent = title;
      output.replaceChildren();
      let start = 0;
      for (const value of [highlight, second].filter(Boolean)) {
        const index = text.indexOf(value, start);
        const mark = document.createElement('mark');
        mark.textContent = value;
        output.append(text.slice(start, index), mark);
        start = index + value.length;
      }
      output.append(text.slice(start));
    },
  }));
}

export default function study(root) {
  const steps = setupCourse(root);
  const prev = root.querySelector('[data-prev]');
  const next = root.querySelector('[data-next]');
  const caption = root.querySelector('figcaption');
  let current = 0;

  function show(index) {
    if (!steps[index]) return;
    current = index;
    steps[index].render();
    caption.textContent = `${index + 1} / ${steps.length}　${steps[index].note}`;
    prev.setAttribute('aria-disabled', String(index === 0));
    next.setAttribute('aria-disabled', String(index === steps.length - 1));
  }

  prev.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  root.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(current + (event.key === 'ArrowRight' ? 1 : -1));
  });
  show(0);
}
