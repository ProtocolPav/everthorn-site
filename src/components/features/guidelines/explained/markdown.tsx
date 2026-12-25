import type * as React from "react";
import type { Token, Tokens } from "marked";

import { cn } from "@/lib/utils.ts";
import { CopyChip, TextLink } from "../parts";

/** Words within a sentence: bold, links, and commands to copy. */
function Inline({ tokens = [] }: { tokens?: Token[] }): React.ReactNode {
    return tokens.map((token, index) => {
        switch (token.type) {
            case "strong":
                return (
                    <strong key={index} className="text-foreground">
                        <Inline tokens={token.tokens} />
                    </strong>
                );
            case "link": {
                const [to, hash] = (token as Tokens.Link).href.split("#");
                return (
                    <TextLink key={index} to={to} hash={hash}>
                        <Inline tokens={token.tokens} />
                    </TextLink>
                );
            }
            case "codespan":
                return <CopyChip key={index} value={(token as Tokens.Codespan).text} label="Command" />;
            case "text":
                return "tokens" in token && token.tokens ? <Inline key={index} tokens={token.tokens} /> : (token as Tokens.Text).text;
            default:
                throw new Error(`docs/guidelines.md uses "${token.type}", which the page can't show yet`);
        }
    });
}

/** The paragraphs, lists and quotes of docs/guidelines.md. Anything else fails, so it can't go missing unnoticed. */
export function Blocks({ tokens }: { tokens: Token[] }): React.ReactNode {
    return tokens.map((token, index) => {
        switch (token.type) {
            case "paragraph":
                return (
                    <p key={index}>
                        <Inline tokens={token.tokens} />
                    </p>
                );
            case "list": {
                const { ordered, items } = token as Tokens.List;
                const List = ordered ? "ol" : "ul";
                return (
                    <List key={index} className={cn("grid gap-1.5 pl-5 marker:text-(--tone)", ordered ? "list-decimal marker:font-bold" : "list-disc")}>
                        {items.map((item, itemIndex) => (
                            <li key={itemIndex} className="pl-1">
                                <Inline tokens={item.tokens} />
                            </li>
                        ))}
                    </List>
                );
            }
            case "blockquote":
                return (
                    <blockquote key={index} className="text-xl leading-snug font-bold text-foreground md:text-2xl">
                        <Blocks tokens={token.tokens ?? []} />
                    </blockquote>
                );
            default:
                throw new Error(`docs/guidelines.md uses "${token.type}", which the page can't show yet`);
        }
    });
}
