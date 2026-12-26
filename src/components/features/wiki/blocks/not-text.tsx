const stop = (event: React.SyntheticEvent) => event.stopPropagation();

/** Fields and buttons inside a block. What is typed there, or in what they open, is not for the page's text. */
export function NotText(props: React.ComponentProps<"div">) {
    return <div contentEditable={false} onKeyDown={stop} onPaste={stop} onCopy={stop} onCut={stop} onBeforeInput={stop} {...props} />;
}
