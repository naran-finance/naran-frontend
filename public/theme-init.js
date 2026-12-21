// 첫 페인트 전에 저장된 테마를 적용해 깜빡임(FOUC)을 방지한다.
(function () {
  try {
    var t = localStorage.getItem("finmate.theme");
    if (t === "light" || t === "dark") {
      document.documentElement.setAttribute("data-theme", t);
    }
  } catch {
    // 저장소 접근이 제한된 환경에서는 시스템 테마를 따른다.
  }
})();
