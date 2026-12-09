import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Renders extracted markdown. Raw HTML in the source is never rendered and
 * unsafe link protocols are stripped, so page scripts cannot run here.
 */
export function MarkdownView({ markdown }: { markdown: string }) {
  return (
    <div data-testid="markdown-view" className="markdown-view">
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          // eslint-disable-next-line @typescript-eslint/no-unused-vars -- drop the mdast node prop
          a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
        }}
      >
        {markdown}
      </Markdown>
    </div>
  );
}
