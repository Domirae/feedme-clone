# content-extraction

## Decisions

- 웹 페이지 본문 추출은 defuddle 라이브러리로 한다. 사용자가 정한 필수 조건이다.
- 페이지는 서버가 가져와 `defuddle/node`와 DOM 구현으로 추출한다.
- defuddle 유료 호스팅 API(defuddle.md/…)는 쓰지 않는다.

## Why

브라우저에서 다른 사이트 HTML을 직접 받으면 CORS 때문에 대부분 막힌다.

## Reconsider when

defuddle이 Node 진입점의 API나 필요한 DOM 구현을 바꾸는 릴리스를 내면 추출 방식을 다시 확인한다.
