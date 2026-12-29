// <Blocks>{answer}</Blocks>, for React 18 and up. While the answer is still coming, say `live`.
import { useEffect, useRef } from "react";
import { render } from "blocks-md/browser";

export function Blocks({ children, live = false, theme = "auto", library, data = false, onSet, ...rest }) {
  const host = useRef(null), doc = useRef(null), heard = useRef(onSet), text = [children].flat().join("");
  heard.current = onSet;
  useEffect(() => {
    doc.current = render(host.current, "", { theme, library, data, onset: (e) => heard.current?.(e) });
    return () => { doc.current.close(); doc.current = null; };
  }, [theme, library, JSON.stringify(data)]);
  useEffect(() => { doc.current?.update(text, { live }); }, [text, live, theme, library, JSON.stringify(data)]);
  return <div ref={host} {...rest} />;
}
