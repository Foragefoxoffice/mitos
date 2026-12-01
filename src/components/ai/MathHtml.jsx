import { MathJax, MathJaxContext } from "better-react-mathjax";
import DOMPurify from "dompurify";

const CONFIG = {
  loader: { load: ["input/tex", "output/chtml"] },
  tex: {
    packages: { "[+]": ["color", "mhchem"] },
    inlineMath: [["$", "$"], ["\\(", "\\)"]],
    displayMath: [["$$", "$$"], ["\\[", "\\]"]],
  },
};

// Sanitised HTML + MathJax. Keeps class/data-* so AI term spans stay clickable.
export default function MathHtml({ html, className = "" }) {
  return (
    <MathJaxContext config={CONFIG}>
      <MathJax inline dynamic>
        <div className={className} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html || "") }} />
      </MathJax>
    </MathJaxContext>
  );
}
