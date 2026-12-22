import { useTheme } from "../../context/ThemeContext";
import Icon from "../Icon";

export default function ThemeButton() {
  const { resolved, toggle } = useTheme();
  const label = resolved === "dark" ? "밝은 화면으로 바꾸기" : "어두운 화면으로 바꾸기";
  return (
    <button type="button" className="gnb-icon gnb-theme" onClick={toggle} aria-label={label} title={label}>
      <Icon name={resolved === "dark" ? "sun" : "moon"} size={20} />
    </button>
  );
}
