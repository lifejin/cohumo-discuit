import { useState } from 'react';
import StaticPage from '../components/StaticPage';

const About = () => {
  const faqItems = [
    {
      question: 'cohumo는 어떤 사이트인가요?',
      answer: (
        <>
          cohumo는 커뮤니티 유머 모음의 줄임말입니다. 여러 커뮤니티에서 볼 만한 유머와 짤을
          한곳에 모아 빠르게 둘러볼 수 있게 만든 사이트입니다.
        </>
      ),
    },
    {
      question: '누가 짤을 등록하나요?',
      answer:
        '게시물 등록은 관리자만 할 수 있습니다. 일반 사용자는 올라온 짤을 보고 댓글로 참여할 수 있습니다.',
    },
    {
      question: '왜 등록을 관리자만 하나요?',
      answer:
        'cohumo는 많은 사람이 직접 올리는 커뮤니티보다, 선별된 유머와 짤을 깔끔하게 모아 보여주는 데 초점을 둡니다.',
    },
    {
      question: '댓글은 누구나 달 수 있나요?',
      answer: (
        <>
          계정을 만들고 로그인하면 댓글로 반응하거나 이야기를 나눌 수 있습니다.
        </>
      ),
    },
    {
      question: '문의는 어디로 하나요?',
      answer: (
        <>
          이메일{' '}
          <a href={`mailto:${import.meta.env.VITE_EMAILCONTACT}`}>
            {import.meta.env.VITE_EMAILCONTACT}
          </a>
          로 연락할 수 있습니다.
        </>
      ),
    },
    {
      question: '피드백, 버그 제보, 질문은 어디에 남기나요?',
      answer: (
        <>
          사이트 안의 댓글이나 문의 이메일을 통해 알려 주세요. 좋은 짤 모음이 더 잘 보이도록
          계속 다듬어 가겠습니다.
        </>
      ),
    },
  ];
  const [faqItemOpenedIndex, _setFaqItemOpenedIndex] = useState<number | null>(null);
  const setFaqItemOpenedIndex = (index: number) => {
    _setFaqItemOpenedIndex((value) => (value === index ? null : index));
  };

  return (
    <StaticPage className="page-about" title="소개" noWrap>
      <div className="about-landing">
        <div className="wrap">
          <h1 className="about-heading heading-highlight">커뮤니티 유머와 짤을 한곳에.</h1>
          <h2 className="about-subheading">
            cohumo는 커뮤니티 유머 모음의 줄임말입니다. 관리자가 엄선한 짤을 모아 보여주고,
            사용자는 댓글로 함께 웃는 공간입니다.
          </h2>
        </div>
        <div className="squiggly-line"></div>
      </div>
      <div className="about-rest">
        <div className="wrap">
          <div className="about-section about-mission">
            <p>
              인터넷 곳곳의 유머는 흩어져 있고, 좋은 짤은 금방 지나갑니다. cohumo는 그런 순간들을
              한곳에 모아 가볍게 둘러보고 댓글로 반응할 수 있게 만든 사이트입니다.
            </p>
            <p>
              게시물 등록은 관리자만 할 수 있어 피드는 선별된 콘텐츠 중심으로 유지됩니다. 사용자는
              복잡한 등록 절차 없이 댓글로만 참여하면 됩니다.
            </p>
          </div>
          <div className="about-section about-highlights">
            <div className="about-highlight"><span className="is-bold">관리자 등록.</span> 운영자가 유머와 짤을 선별해 등록합니다.</div>
            <div className="about-highlight"><span className="is-bold">댓글 중심 참여.</span> 사용자는 게시물을 올리지 않고 댓글로 반응합니다.</div>
            <div className="about-highlight"><span className="is-bold">가벼운 탐색.</span> 복잡한 커뮤니티 운영보다 빠르게 웃긴 콘텐츠를 보는 데 집중합니다.</div>
            <div className="about-highlight"><span className="is-bold">커뮤니티별 모음.</span> 주제와 커뮤니티 단위로 짤을 모아 볼 수 있습니다.</div>
          </div>
          <div className="about-section about-faq">
            <div className="about-faq-title">자주 묻는 질문</div>
            <div className="about-faq-list">
              {faqItems.map((item, index) => {
                const isOpen = faqItemOpenedIndex === index;
                return (
                  <div className={'about-faq-item' + (isOpen ? ' is-open' : '')} key={index}>
                    <div className="about-faq-question" onClick={() => setFaqItemOpenedIndex(index)}>
                      <span>{item.question}</span>
                      <svg width="19" height="10" viewBox="0 0 19 10" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M1 1L9.5 8L17.5 1" stroke="currentColor" strokeWidth="2" />
                      </svg>
                    </div>
                    <div className="about-faq-answer">{item.answer}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </StaticPage>
  );
};

export default About;
