import StaticPage from '../components/StaticPage';

const contactEmail = import.meta.env.VITE_EMAILCONTACT;
const reportHref = `mailto:${contactEmail}?subject=${encodeURIComponent('[Cohumo] 권리침해 신고')}`;

const RightsReport = () => {
  return (
    <StaticPage className="" title="권리침해 신고">
      <main className="document">
        <h1>권리침해 신고 안내</h1>
        <p>
          Cohumo에 게시된 정보로 저작권, 명예, 사생활 또는 개인정보 등 권리를 침해받은 경우 아래
          절차에 따라 임시조치 또는 삭제를 요청할 수 있습니다.
        </p>

        <h2>신고 대상</h2>
        <ul>
          <li>저작권 또는 기타 지식재산권 침해</li>
          <li>명예훼손 또는 사생활 침해</li>
          <li>개인정보, 신상정보 또는 불법 촬영물의 공개</li>
          <li>그 밖에 법령에 따라 신속한 차단이 필요한 정보</li>
        </ul>

        <h2>신고할 때 필요한 정보</h2>
        <ol>
          <li>신고자 이름 또는 권리자와의 관계</li>
          <li>처리 결과를 받을 이메일 주소</li>
          <li>대상 게시물의 정확한 URL</li>
          <li>침해되었다고 판단하는 권리와 구체적인 이유</li>
          <li>권리자임을 확인할 수 있는 자료</li>
          <li>요청하는 조치(임시 비공개, 삭제, 정정 등)</li>
        </ol>
        <p>
          주민등록번호, 신분증 전체 사본 등 불필요한 개인정보는 보내지 마세요. 확인에 꼭 필요한
          경우에도 주민등록번호 뒷자리와 주소 등은 가린 뒤 제출해야 합니다.
        </p>

        <h2>접수 방법</h2>
        <p>
          이메일: <a href={reportHref}>{contactEmail}</a>
        </p>
        <p>이메일 제목에 “[Cohumo] 권리침해 신고”를 기재해 주세요.</p>

        <h2>처리 절차</h2>
        <ol>
          <li>접수 후 24시간 이내 1차 검토를 목표로 합니다.</li>
          <li>
            법정 요건을 갖춘 복제·전송 중단 또는 삭제 요청은 관련 법령에 따라 지체 없이 조치합니다.
          </li>
          <li>침해 가능성이 있거나 긴급한 경우 게시물을 먼저 임시 비공개할 수 있습니다.</li>
          <li>운영자는 필요한 범위에서 신청인과 게시자에게 조치 사실을 알립니다.</li>
          <li>게시자가 정당한 권리를 소명하면 관련 법령에 따라 재검토하거나 복원을 검토합니다.</li>
          <li>
            명백한 불법 콘텐츠 또는 반복 침해 출처는 삭제하거나 수집 대상에서 제외할 수 있습니다.
          </li>
        </ol>

        <h2>주의사항</h2>
        <p>
          허위 신고나 타인의 권리행사를 방해하기 위한 신고는 처리되지 않을 수 있으며, 신고자는
          자신이 제출한 내용의 정확성에 책임을 집니다. 법적 판단이 필요한 분쟁은 관계기관 또는
          법원의 판단을 따를 수 있습니다.
        </p>

        <p>시행일: 2026년 7월 13일</p>
      </main>
    </StaticPage>
  );
};

export default RightsReport;
