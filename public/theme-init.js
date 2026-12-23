// 첫 그림이 나오기 전에 밝은 화면과 어두운 화면 가운데 하나를 정해 깜빡임을 막는다.
(function () {
  var choice = null;
  try { choice = localStorage.getItem("finmate.theme"); } catch { /* 저장소를 못 쓰면 기기 설정을 따른다 */ }
  if (choice !== "light" && choice !== "dark") {
    choice = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.documentElement.setAttribute("data-theme", choice);
})();
