import { Fragment } from "react";
export default function Answer({ content }) {
  const fence = String.fromCharCode(96).repeat(3);
  return content.split(fence).map((block, i) => {
    if (i % 2) {
      const [lang, ...body] = block.split("\n");
      return (
        <pre className="snippet" key={i}>
          <small>{lang}</small>
          <code>{body.join("\n")}</code>
        </pre>
      );
    }
    return (
      <Fragment key={i}>
        {block
          .split(/(\x60[^\x60\n]+\x60|\*\*[^*\n]+\*\*)/g)
          .map((text, j) =>
            text.startsWith("**") ? (
              <strong key={j}>{text.slice(2, -2)}</strong>
            ) : text.startsWith(String.fromCharCode(96)) ? (
              <code key={j}>{text.slice(1, -1)}</code>
            ) : (
              text
            ),
          )}
      </Fragment>
    );
  });
}
