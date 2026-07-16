import StaticPage from '../components/StaticPage';

const MarkdownGuide = () => {
  return (
    <StaticPage className="page-markdown-guide" title="마크다운 안내">
      <div className="document">
        <h1>마크다운 안내</h1>
        <p>
          {`${import.meta.env.VITE_SITENAME}에서는 게시글과 댓글 서식에 `}
          <a href="https://en.wikipedia.org/wiki/Markdown" target="_blank" rel="noreferrer">
            마크다운
          </a>
          {'을 사용합니다. '}
          <a href="https://commonmark.org/" target="_blank" rel="noreferrer">
            CommonMark
          </a>
          {'와 '}
          <a href="https://github.github.com/gfm/" target="_blank" rel="noreferrer">
            GitHub Flavored Markdown
          </a>
          {'을 지원하지만, 이미지 태그와 원본 HTML은 제외됩니다.'}
        </p>
        <h2>기본 사용법</h2>
        <table>
          <tbody>
            <tr>
              <td>제목</td>
              <td># 제목</td>
            </tr>
            <tr>
              <td>굵게</td>
              <td>**굵은 글자**</td>
            </tr>
            <tr>
              <td>기울임</td>
              <td>*기울인 글자*</td>
            </tr>
            <tr>
              <td>목록</td>
              <td>
                - 항목 1 <br />- 항목 2
              </td>
            </tr>
            <tr>
              <td>번호 목록</td>
              <td>
                1. 항목 1<br />
                2. 항목 2
              </td>
            </tr>
            <tr>
              <td>인라인 코드</td>
              <td>`인라인 코드`</td>
            </tr>
            <tr>
              <td>코드 블록</td>
              <td>
                ```
                <br />
                여기에 코드 입력
                <br />
                ```
              </td>
            </tr>
            <tr>
              <td>링크</td>
              <td>[링크 텍스트](https://en.wikipedia.org)</td>
            </tr>
            <tr>
              <td>인용문</td>
              <td>{'> 인용문'}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </StaticPage>
  );
};

export default MarkdownGuide;
