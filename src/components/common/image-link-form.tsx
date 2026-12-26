import { LinkForm } from "@/components/common/link-form.tsx";
import { NOT_AN_IMAGE_LINK, imageLinkProblem, loadsAsImage } from "@/lib/images.ts";

async function check(link: string) {
    return imageLinkProblem(link) ?? ((await loadsAsImage(link)) ? null : NOT_AN_IMAGE_LINK);
}

/** An image from a link, which has to load as an image before it's used. */
function ImageLinkForm({ onChange }: { onChange: (link: string) => void }) {
    return <LinkForm label="Link to an image" placeholder="Paste a link to one" check={check} onChange={onChange} />;
}

export { ImageLinkForm };
